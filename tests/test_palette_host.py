"""``PaletteHost``: a page asks its host what its palette was made for, and the host answers; it is not the bridge's to answer, as every palette shares the bridge."""

import importlib
import json
import sys
import types
import unittest
from pathlib import Path
from unittest import mock


palette_host = None
_patch = None


def setUpModule():
    """``palette_host`` imports ``adsk`` (only in Fusion): it is imported against a stand-in that is gone again afterwards. What another test module imported
    against another stand-in is forgotten first, or this would be given that."""
    global palette_host, _patch
    core = types.ModuleType("adsk.core")
    core.HTMLEventHandler = type("HTMLEventHandler", (), {})
    core.HTMLEventArgs = types.SimpleNamespace(cast=lambda args: args)
    core.Application = types.SimpleNamespace(get=lambda: types.SimpleNamespace(activeViewport=None))   # no viewport has been seen
    core.PaletteDockingOptions = types.SimpleNamespace(PaletteDockOptionsToVerticalOnly="vertical")
    core.PaletteDockingStates = types.SimpleNamespace(PaletteDockStateRight="right")
    adsk = types.ModuleType("adsk")
    adsk.core = core
    for name in [m for m in sys.modules if m.startswith("src.ui")]:
        del sys.modules[name]
    _patch = mock.patch.dict(sys.modules, {"adsk": adsk, "adsk.core": core})
    _patch.start()
    palette_host = importlib.import_module("src.ui.palette_host")


def tearDownModule():
    _patch.stop()   # ``adsk`` is gone, and so is what was imported against it


class _Event:
    def __init__(self):
        self.handlers = []

    def add(self, handler):
        self.handlers.append(handler)
        return True


class _Palette:
    def __init__(self, visible):
        self.isVisible = visible
        self.incomingFromHTML = _Event()
        self.sent = []   # (action, what) of what the palette was sent for its page

    def sendInfoToHTML(self, action, data):
        self.sent.append((action, json.loads(data)))


class _Palettes:
    def __init__(self):
        self.items = {}

    def itemById(self, palette_id):
        return self.items.get(palette_id)

    def add(self, palette_id, title, url, visible, *rest):
        self.items[palette_id] = _Palette(visible)
        return self.items[palette_id]


class PaletteContextTests(unittest.TestCase):
    def setUp(self):
        self.palettes = _Palettes()
        self.ui = types.SimpleNamespace(palettes=self.palettes)
        self.bridge = mock.Mock()
        self.bridge.dispatch.return_value = {"ok": True, "result": {"answered": "by the bridge"}, "error": None}

    def shown(self, palette_id, **host_args):
        """A host made as the entry file makes one, shown, and the page's side of the conversation: what the page asks, and what comes back to it."""
        palette_host.PaletteHost(self.ui, self.bridge, palette_id, "Title", "products", **host_args).show()
        palette = self.palettes.items[palette_id]
        handler = palette.incomingFromHTML.handlers[0]

        def page_asks(action, data="{}"):
            handler.notify(types.SimpleNamespace(action=action, data=data))
            return palette.sent[-1]
        return page_asks

    def test_a_page_is_told_what_its_palette_was_made_for_in_the_envelope_of_every_answer(self):
        ask = self.shown("p", context={"mode": "browse"})
        self.assertEqual(ask(palette_host.CONTEXT_ACTION), ("palette_context", {"ok": True, "result": {"mode": "browse"}, "error": None}))

    def test_the_question_is_not_the_bridges(self):
        ask = self.shown("p", context={"mode": "browse"})
        ask(palette_host.CONTEXT_ACTION)
        self.bridge.dispatch.assert_not_called()

    def test_two_palettes_of_one_page_are_told_each_their_own(self):
        view, browse = self.shown("view", context={"mode": "usage"}), self.shown("browse", context={"mode": "browse"})
        self.assertEqual((view(palette_host.CONTEXT_ACTION)[1]["result"], browse(palette_host.CONTEXT_ACTION)[1]["result"]), ({"mode": "usage"}, {"mode": "browse"}))
        self.assertEqual(self.palettes.items["view"].sent[-1][1]["result"], {"mode": "usage"}, "the answer goes to the palette that asked, not the other")
        self.assertEqual(len(self.palettes.items["browse"].sent), 1, "and the other palette heard nothing of it")

    def test_a_palette_made_for_nothing_in_particular_says_so(self):
        ask = self.shown("p")
        self.assertEqual(ask(palette_host.CONTEXT_ACTION)[1]["result"], {})

    def test_every_other_question_is_the_bridges_and_is_answered_on_the_palette_that_asked(self):
        ask = self.shown("p", context={"mode": "browse"})
        self.assertEqual(ask("products_views", '{"token": "b1"}'), ("products_views", {"ok": True, "result": {"answered": "by the bridge"}, "error": None}))
        self.bridge.dispatch.assert_called_once_with("products_views", '{"token": "b1"}')

    def test_what_the_page_asks_is_what_the_host_answers(self):
        """The page and the host name the question separately: a change on one side alone is a window that never learns what it is."""
        page = (Path(palette_host.__file__).parent / "web" / "products" / "js" / "products-page.js").read_text(encoding="utf-8")
        self.assertIn("bridge.send('%s')" % palette_host.CONTEXT_ACTION, page)
        self.assertIn("bridge.on('%s'" % palette_host.CONTEXT_ACTION, page)


if __name__ == "__main__":
    unittest.main()
