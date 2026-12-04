"""Palette actions for reading and saving settings."""

from typing import Any, Callable, Dict, Optional

from ...config.config_service import ConfigService
from ...config.export_models import ExportSettings
from ...core.i18n import t
from ...config.models import ConnectionSettings
from ...config.problems import problem_payload
from ...config.workspace_models import KINDS_BY_ID, WorkspaceSettings, catalog
from ..message_bridge import MessageBridge


def hub_changed() -> str:
    return t("app.settings_hub_changed")


def settings_payload(config: ConfigService) -> Dict[str, Any]:
    """Everything the panel needs to fill its forms."""
    cfg = config.config
    return {
        "local": cfg.local.to_dict(),
        "workspaces": cfg.workspaces.to_dict(),
        "exports": cfg.exports.to_dict(),
        "catalog": catalog(),
        "callback_url": cfg.local.callback_url,
        "hub": {"id": config.hub_id, "name": config.hub_name},   # the settings are those of this hub
        "hub_file": cfg.hub_file,   # the Configuration File in the Hub they were taken from, if they were
    }


def _section(payload: Dict[str, Any], key: str) -> Optional[Dict[str, Any]]:
    """The part of the request called ``key``: None when the request has none (that part is left as it is), else an object.
    Raises ``ValueError`` for anything else, rather than saving defaults in its place."""
    if key not in payload:
        return None
    if not isinstance(payload[key], dict):
        raise ValueError(t("app.settings_part_not_object", part=key))
    return payload[key]


def _keep_make_buy(workspaces: Dict[str, Any], current: WorkspaceSettings, is_member: Callable[[], bool]) -> WorkspaceSettings:
    """The workspace settings in ``workspaces`` with Make or buy as it was wherever the request does not name it (an older page does not send
    it), and a refusal (``ValueError``) when a hub member changes it: it decides the item numbers of bought items, so it is an admin's to set.
    A role that is not known is not a refusal: then only the page's own lock stands (it shows Make or buy to a member as view only)."""
    settings = WorkspaceSettings.from_dict(workspaces)
    for kind_id, cfg in settings.workspaces.items():
        sent = workspaces.get(kind_id)
        old = current.get(kind_id).make_buy
        if not isinstance(sent, dict) or "make_buy" not in sent:
            cfg.make_buy = old
        elif cfg.make_buy != old and is_member():
            raise ValueError(t("app.settings_make_buy_admin_only"))
    return settings


def save_settings(config: ConfigService, payload: Dict[str, Any], is_member: Callable[[], bool] = lambda: False) -> Dict[str, Any]:
    """Save the settings in ``payload`` as the active hub's. A part the request leaves out stays as it is. ``is_member`` says whether the user
    is known to be a plain member of the hub, who may not change Make or buy.

    Answers the settings as saved, or ``{"problems": ...}`` for the panel to mark in its fields (nothing is saved then). Raises ``ValueError``
    for a request that is not about the active hub, or is not well formed.
    """
    # The page still shows another hub's settings (or does not say which hub it shows): saving them would overwrite this one's.
    if str(payload.get("hub_id") or "") != config.hub_id:
        raise ValueError(hub_changed())
    current = config.config
    local, workspaces, exports = (_section(payload, key) for key in ("local", "workspaces", "exports"))
    problems = config.update(
        ConnectionSettings.from_dict(local) if local is not None else current.local,
        _keep_make_buy(workspaces, current.workspaces, is_member) if workspaces is not None else current.workspaces,
        ExportSettings.from_dict(exports) if exports is not None else None)   # None keeps the export settings as they are
    if problems:
        return {"problems": problem_payload(problems)}   # the panel marks the fields they are in and lists them
    return settings_payload(config)


def switch_off_workspace(config: ConfigService, payload: Dict[str, Any]) -> Dict[str, Any]:
    """Switch the workspace of kind ``payload["kind"]`` off in the saved settings, and with ``payload["clear"]`` forget its workspace too. The page asks
    when it finds the workspace lacks what the add-in needs, so the commands that depend on it are off without waiting for a Save. Nothing else is
    saved: what is typed in the other forms, and not saved, is not.

    Answers ``{"saved": True}``, or ``{"problems": ...}`` when the settings already saved are not valid (nothing is saved then). Raises ``ValueError``
    for a request that is not about the active hub or names no kind of workspace."""
    if str(payload.get("hub_id") or "") != config.hub_id:
        raise ValueError(hub_changed())
    kind_id = str(payload.get("kind") or "")
    if kind_id not in KINDS_BY_ID:
        raise ValueError(t("app.unknown_workspace_type"))
    current = config.config
    workspaces = WorkspaceSettings.from_dict(current.workspaces.to_dict())   # a copy: the settings in use are replaced whole, not edited in place
    chosen = workspaces.get(kind_id)
    chosen.enabled = False
    if payload.get("clear") is True:
        chosen.workspace_id = ""
    problems = config.update(current.local, workspaces)
    return {"problems": problem_payload(problems)} if problems else {"saved": True}


def register_settings_actions(bridge: MessageBridge, config: ConfigService, is_member: Callable[[], bool] = lambda: False) -> None:
    """Register ``get_settings``, ``save_settings`` and ``switch_off_workspace``. ``is_member``: see ``save_settings``."""
    bridge.register("get_settings", lambda _payload: settings_payload(config))
    bridge.register("save_settings", lambda payload: save_settings(config, payload, is_member))
    bridge.register("switch_off_workspace", lambda payload: switch_off_workspace(config, payload))
