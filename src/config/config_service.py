"""Loads, saves and resolves the active configuration.

Each Fusion hub has its own configuration (connection, workspaces, mappings, exports): the file keeps one per hub id, and the one
of the active hub is in use. Switching hub switches the configuration; ``use_hub`` says which hub is active.

The settings are the user's own, stored in their profile; a hub's Configuration File is taken into them with ``apply_hub_file``.
"""

import json
import os
import shutil
from dataclasses import replace
from typing import Callable, Dict, List, Optional

from ..core.atomic import write_atomically
from ..core.logging_setup import get_logger
from ..core.paths import data_dir
from ..core.i18n import t
from .export_models import ExportSettings
from .hub import tenant_code
from .models import AppConfig, ConnectionSettings
from .workspace_models import ITEMS_KIND, KINDS_BY_ID, PORTFOLIO_KIND, WorkspaceSettings, kind_texts

log = get_logger("config")

FILE_VERSION = 2   # the file holds one configuration per hub


class ConfigError(Exception):
    """The saved settings file exists but cannot be read."""


def config_path() -> str:
    """Per-user config file location. Raises ``DataDirError`` when ``%APPDATA%`` is not usable: the settings are never kept anywhere else."""
    folder = data_dir(roaming=True)
    os.makedirs(folder, exist_ok=True)
    return os.path.join(folder, "config.json")


class ConfigService:
    """Single source of truth for configuration."""

    def __init__(self, path: Optional[str] = None, hub_aware: bool = False) -> None:
        """``hub_aware`` is True in the add-in, where nothing is saved until a hub is known; without it there is one configuration."""
        self._path = path or config_path()
        self._hub_aware = hub_aware
        self._hub = ""   # id of the active hub ("" until one is known)
        self._hub_name = ""
        self._hubs: Dict[str, AppConfig] = {}   # what is saved in this user's profile, per hub id
        self._names: Dict[str, str] = {}
        self._legacy: Optional[AppConfig] = None   # settings saved before there was one per hub: given to the first hub seen
        self._read()
        self._listeners: List[Callable[[], None]] = []

    @property
    def _stored(self) -> AppConfig:
        """The saved configuration of the active hub (the defaults for a hub with none yet)."""
        return self._hubs.get(self._hub) or AppConfig()

    @_stored.setter
    def _stored(self, value: AppConfig) -> None:
        self._hubs[self._hub] = value
        self._names[self._hub] = self._hub_name

    @property
    def hub_id(self) -> str:
        return self._hub

    @property
    def hub_name(self) -> str:
        return self._hub_name

    def use_hub(self, hub_id: str, hub_name: str = "") -> bool:
        """Make ``hub_id`` the active hub; True when that changed it (listeners are told). Call it on Fusion's main thread, where the
        active hub is read, so other threads see the answer without asking Fusion. The first hub seen takes over the settings saved
        before there was one per hub."""
        hub_id = hub_id or ""
        if hub_id == self._hub:
            self._hub_name = hub_name or self._hub_name
            return False
        if self._legacy is not None and hub_id and self._hub_aware:
            backup = self._path + ".bak"
            try:
                if os.path.exists(self._path) and not os.path.exists(backup):
                    shutil.copyfile(self._path, backup)   # the old single-configuration file, kept as it was
            except OSError:
                log.exception("Could not keep a copy of the settings file")
            self._hubs[hub_id], self._names[hub_id] = self._legacy, hub_name
            self._legacy = None
            self._hub, self._hub_name = hub_id, hub_name
            self.save()
            log.info("The settings saved so far are now those of hub %r", hub_name)
        self._hub, self._hub_name = hub_id, hub_name
        log.info("Active hub is %r (%s)", hub_name, hub_id)
        self._notify()
        return True

    @property
    def config(self) -> AppConfig:
        """The configuration in use: the saved one of the active hub."""
        return self._stored

    def on_change(self, callback: Callable[[], None]) -> None:
        """Call ``callback`` after the settings are saved or the active hub changes (from whichever thread did it)."""
        self._listeners.append(callback)

    def items_setup_problem(self) -> str:
        """Why the Items workspace cannot be used yet ("" when its settings are complete)."""
        kind = KINDS_BY_ID[ITEMS_KIND]
        return self.config.workspaces.get(kind.kind_id).setup_problem(kind_texts(kind)[0])

    def portfolio_setup_problem(self) -> str:
        """Why Portfolio Management cannot be used ("" when it is on and its workspace is set)."""
        kind = KINDS_BY_ID[PORTFOLIO_KIND]
        return self.config.workspaces.get(kind.kind_id).setup_problem(kind_texts(kind)[0], kind.mapped)

    def _read(self) -> None:
        """Read config from disk. A missing file is a first run (defaults); an unreadable one is an error, because
        starting from defaults would overwrite the user's settings on the next save."""
        if not os.path.exists(self._path):
            return
        try:
            with open(self._path, "r", encoding="utf-8") as handle:
                data = json.load(handle)
            if isinstance(data.get("hubs"), dict):
                for hub_id, entry in data["hubs"].items():
                    self._hubs[str(hub_id)] = AppConfig.from_dict(entry)
                    self._names[str(hub_id)] = str(entry.get("name", ""))
            elif self._hub_aware:
                self._legacy = AppConfig.from_dict(data)
            else:
                self._hubs[""] = AppConfig.from_dict(data)
        except (OSError, ValueError, AttributeError) as exc:
            log.exception("Config unreadable")
            raise ConfigError(t("data.config_settings_unreadable", path=self._path, reason=exc)) from exc

    def save(self) -> None:
        """Persist atomically so a crash cannot leave a half-written file."""
        if self._hub_aware:
            hubs = {hub_id: dict(config.to_dict(), name=self._names.get(hub_id, ""))
                    for hub_id, config in self._hubs.items() if hub_id}   # nothing is kept for "no hub"
            document = {"version": FILE_VERSION, "hubs": hubs}
        else:
            document = self._stored.to_dict()
        write_atomically(self._path, json.dumps(document, indent=2).encode("utf-8"))

    def update(self, local: ConnectionSettings, workspaces: WorkspaceSettings, exports: Optional[ExportSettings] = None) -> List[str]:
        """Validate and save the active hub's settings: one parameter for each group of settings on the settings page. Returns problems;
        nothing is saved if any exist. The export settings are kept as they are when ``exports`` is None."""
        if self._hub_aware and not self._hub:
            return [t("data.config_no_hub")]
        exports = exports or self._stored.exports
        problems = local.validate(require_tenant=False) + workspaces.validate() + exports.validate()
        if problems:
            return problems
        self._stored = AppConfig(local=local, workspaces=workspaces, exports=exports)
        self.save()
        self._notify()
        return []

    def apply_hub_file(self, imported: AppConfig, ref: Dict[str, str]) -> List[str]:
        """Take the active hub's settings from a Configuration File read from the Fusion Hub (``ref`` says which file). Returns problems;
        nothing is saved if any exist. The user's own sign-in details (Client ID, callback port, scopes) are kept, since another Client ID
        would sign them out and its callback address may not be registered; the tenant, workspaces, mappings and exports come from the file.
        A member who has no sign-in details of their own yet (finding the file needs none) takes the file's, Client ID with its port and scopes,
        so that they can sign in without setting up an app."""
        if self._hub_aware and not self._hub:
            return [t("data.config_no_hub")]
        if self._stored.local.client_id.strip():
            local = replace(self._stored.local, tenant=imported.local.tenant)
        elif imported.local.client_id.strip():
            local = replace(imported.local, tenant=imported.local.tenant)
        else:
            return [t("data.config_file_no_client_id")]
        problems = local.validate(require_tenant=False) + imported.workspaces.validate() + imported.exports.validate()
        if problems:
            return problems
        self._stored = AppConfig(local=local, workspaces=imported.workspaces, exports=imported.exports, hub_file=dict(ref))
        self.save()
        self._notify()
        return []

    def _notify(self) -> None:
        for callback in self._listeners:
            try:
                callback()
            except Exception:  # noqa: BLE001 - a listener must not undo a save
                log.exception("A settings listener failed")

    def effective_settings(self) -> ConnectionSettings:
        """The connection settings the rest of the add-in uses: the saved ones, with the tenant as ``tenant_code`` has it (lower case, or empty
        when it is not a plain name, so it cannot redirect a request)."""
        local = self._stored.local
        return replace(local, tenant=tenant_code(local.tenant))
