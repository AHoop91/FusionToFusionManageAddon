"""Palette action for the Help button of every panel: open the documentation in the system browser, in the language in use when it has one.
A page that points at one page of it (the setup guide) names the page, not an address: where the documentation is, and in which language, is decided here."""

import re
import webbrowser
from typing import Any, Callable, Dict

from ...core import i18n
from ...core.logging_setup import get_logger
from ..message_bridge import MessageBridge

log = get_logger("help_actions")

DOCS_URL = "https://ahoop91.github.io/FusionToFusionManageAddon/"

# The languages the documentation is translated into (a folder of that name on the site). The documentation is in English until a language
# is listed here, so a language that is not listed opens the English pages.
DOCS_LANGUAGES = frozenset()


PAGE = re.compile(r"[a-z0-9-]+(?:/[a-z0-9-]+)*/?(?:#[a-z0-9-]+)?")   # a page of the site, as ``configuration/#find-the-items-of-a-design``: never an address


def help_url(code: str, page: str = "") -> str:
    """The address of the documentation for the language ``code`` (its own pages when it has them, the English ones otherwise), or of its ``page``
    ("" is the front page). Raises ``ValueError`` for a ``page`` that is not a page of the site."""
    if page and not PAGE.fullmatch(page):
        raise ValueError(f"Not a page of the documentation: {page!r}")
    matched = next((known for known in DOCS_LANGUAGES if known.lower() == (code or "").lower()), None)
    return f"{DOCS_URL}{matched}/{page}" if matched else f"{DOCS_URL}{page}"


def register_help_actions(bridge: MessageBridge, open_browser: Callable[[str], bool] = webbrowser.open) -> None:
    """Register ``open_help``, which takes the ``page`` to open (none: the front page). ``open_browser`` opens a link and is the system's, so a test
    gives its own."""
    def open_help(payload: Dict[str, Any]) -> Dict[str, Any]:
        if not open_browser(help_url(i18n.active_code(), str(payload.get("page") or ""))):
            log.warning("The system browser did not open the documentation")
        return {}

    bridge.register("open_help", open_help)
