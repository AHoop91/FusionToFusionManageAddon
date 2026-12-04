"""The Item panel reads an item, and answers the look-ups and uploads of the page, under the hub context the item was read under."""

import types
from concurrent.futures import Future
import unittest
from unittest import mock

from src.config.models import ConnectionSettings
from src.config.workspace_models import ITEM_ASSET_FIELD, ITEMS_KIND
from src.fm.mbom import MbomFieldsMissing
from tests.hub_fixtures import auth_of, capture, config_of, items_workspace
from tests.without_fusion import fusion_modules_stubbed

with fusion_modules_stubbed():
    from src.ui import export_panel, fusion_selection, item_panel, number_finder
    from src.ui.item_panel import ItemNotFound, ItemPanel


class _InlinePool:
    """A pool that does the work where it is asked (the tests stand in for ``threading.Thread``, which a real pool starts)."""

    def __init__(self, max_workers=1):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    @staticmethod
    def submit(work, *args):
        done = Future()
        try:
            done.set_result(work(*args))
        except Exception as exc:  # noqa: BLE001 - what a real pool does: the caller finds it in the result
            done.set_exception(exc)
        return done


class Setup(unittest.TestCase):
    def setUp(self):
        self.config = config_of()
        self.host = mock.Mock(visible=True)
        self.tasks = mock.Mock()
        self.tasks.post.side_effect = lambda task: task()
        patch = mock.patch.object(item_panel, "_SelectionHandler")   # a subclass of Fusion's handler, which is not here
        patch.start()
        self.addCleanup(patch.stop)
        self.panel = ItemPanel(mock.MagicMock(), self.tasks, self.host, mock.Mock(), self.config, auth_of(), mock.Mock())
        self.started = []   # the worker threads: run by the test when it wants them to
        patch = mock.patch("threading.Thread", side_effect=lambda target, args=(), daemon=None: types.SimpleNamespace(
            start=lambda: self.started.append(lambda: target(*args))))
        patch.start()
        self.addCleanup(patch.stop)
        self.stamp = capture(self.config).stamp

    def run_threads(self):
        while self.started:
            self.started.pop(0)()

    def change_settings(self, tenant="other", workspace="999", hub="hub2"):
        self.config.hub_id = hub
        self.config.effective_settings.return_value = ConnectionSettings(client_id="c", tenant=tenant)
        self.config.config.workspaces = {ITEMS_KIND: items_workspace(workspace)}


class ReadTests(Setup):
    def read_with(self, outcome):
        self.panel._number = "PN-1"
        with mock.patch.object(self.panel, "_read", side_effect=outcome) as read:
            self.panel._start()
            self.run_threads()
        return read

    def test_the_item_is_read_under_the_context_taken_when_the_read_started(self):
        self.panel._number = "PN-1"
        with mock.patch.object(self.panel, "_read", return_value={"item_id": "9"}) as read:
            self.panel._start()
            self.change_settings()   # before the worker thread has run
            self.run_threads()
        self.assertEqual(read.call_args.args[2].tenant, "acme")
        self.assertEqual(read.call_args.args[2].cfg.workspace_id, "242")

    def test_the_view_and_the_answer_carry_the_stamp_the_page_sends_back(self):
        self.read_with([{"item_id": "9"}])
        state = self.panel._status({})
        self.assertEqual((state["stamp"], state["view"]["stamp"]), (self.stamp, self.stamp))

    def test_an_answer_that_is_not_an_item_carries_it_too(self):
        self.read_with(ItemNotFound("PN-1"))
        self.assertEqual((self.panel._status({})["missing"], self.panel._status({})["stamp"]), ("PN-1", self.stamp))

    def read_items(self, hits):
        """``_read`` of the component ``("ref", "PN-1")`` when the lineage and asset search finds ``hits``; ``(answer, the search, the read of the item)``."""
        context = self.panel._contexts.attempt()[0]
        with mock.patch.object(item_panel, "FmClient"), mock.patch.object(self.panel, "_held_permissions", return_value=set()),                 mock.patch.object(self.panel, "_items_of_component", return_value=hits) as search,                 mock.patch.object(item_panel, "ItemViewService") as view, mock.patch.object(item_panel, "ThreadPoolExecutor", _InlinePool):
            view.return_value.read.return_value = {}
            answer = self.panel._read(item_panel.Subject("PN-1", "PN-1", "ref"), mock.Mock(), context)
        return answer, search, view.return_value.read

    def test_the_item_is_the_one_made_from_the_component(self):
        answer, search, read = self.read_items([{"id": "9", "descriptor": "PN-1-A - Nut"}])
        self.assertEqual((answer["others"], read.call_args.args[1]), ([], "9"))
        self.assertEqual(search.call_args.args[2], item_panel.Subject("PN-1", "PN-1", "ref"))

    def test_several_items_made_from_the_component_are_a_choice_whatever_their_numbers(self):
        with self.assertRaises(item_panel.SeveralItems) as raised:
            self.read_items([{"id": "8", "descriptor": "PN-1-A - Bolt"}, {"id": "9", "descriptor": "PN-1-B - Nut"}])
        self.assertEqual([c["id"] for c in raised.exception.candidates], ["8", "9"])

    def test_choosing_among_the_items_found_does_not_search_again(self):
        context = self.panel._contexts.attempt()[0]
        hits = [{"id": "8", "descriptor": "PN-1-A - Bolt"}, {"id": "9", "descriptor": "PN-1-B - Nut"}]
        subject = item_panel.Subject("PN-1", "PN-1", "ref")
        with mock.patch.object(item_panel, "FmClient"), mock.patch.object(self.panel, "_held_permissions", return_value=set()), \
                mock.patch.object(self.panel, "_items_of_component", return_value=hits) as search, \
                mock.patch.object(item_panel, "ItemViewService") as view, mock.patch.object(item_panel, "ThreadPoolExecutor", _InlinePool):
            view.return_value.read.return_value = {}
            with self.assertRaises(item_panel.SeveralItems):
                self.panel._read(subject, mock.Mock(), context)
            self.panel._design_choices.set("242", "PN-1", "9")
            self.panel._read(subject, mock.Mock(), context)
        search.assert_called_once()
        self.assertEqual(view.return_value.read.call_args.args[1], "9")

    def test_opening_the_panel_again_asks_which_item_is_meant(self):
        self.panel._design_choices.set("242", "PN-1", "9")
        self.panel._design_choices.set("242", "PN-2", "5")
        with mock.patch.object(self.panel, "_start"), mock.patch.object(self.panel, "_session"):
            self.panel._open(item_panel.Subject("PN-1", "PN-1", "ref"), show=False)
        hits = [{"id": "8", "descriptor": "PN-1-A"}, {"id": "9", "descriptor": "PN-1-B"}]
        self.assertIsNone(self.panel._design_choices.pick("242", "PN-1", hits)[0])   # forgotten
        self.assertEqual(self.panel._design_choices.pick("242", "PN-2", [{"id": "5", "descriptor": "x"}, {"id": "6", "descriptor": "y"}])[0]["id"], "5")   # another component's pick stays

    def test_a_read_that_is_cancelled_ends_without_a_word(self):
        context = self.panel._contexts.attempt()[0]
        with mock.patch.object(self.panel, "_read", side_effect=item_panel.Cancelled()), mock.patch.object(self.panel, "_settle") as settle:
            self.panel._load(1, item_panel.Subject("PN-1", "PN-1", "ref"), mock.Mock(), context)
        settle.assert_not_called()

    def test_a_part_that_cannot_be_found_leaves_no_item_to_refresh(self):
        self.panel._number, self.panel._part = "PN-0", "PN-0"
        with mock.patch.object(self.panel, "_start") as start:
            self.panel._loading()
            self.panel._refresh({})
        self.assertEqual((self.panel._number, self.panel._part, self.panel._ref), ("", "", None))
        start.assert_not_called()   # Refresh has nothing to read: the item before is not brought back over the error

    def test_no_item_made_from_the_component_is_no_item(self):
        with self.assertRaises(ItemNotFound):
            self.read_items([])

    def test_the_item_is_read_without_its_pictures_which_the_page_asks_for_after(self):
        context = self.panel._contexts.attempt()[0]
        with mock.patch.object(item_panel, "FmClient"), mock.patch.object(self.panel, "_held_permissions", return_value=set()),                 mock.patch.object(self.panel, "_items_of_component", return_value=[{"id": "9", "descriptor": "PN-1 - Nut"}]),                 mock.patch.object(item_panel, "ItemViewService") as view, mock.patch.object(item_panel, "ThreadPoolExecutor", _InlinePool):
            view.return_value.read.return_value = {}
            self.panel._read(item_panel.Subject("PN-1", "PN-1", "ref"), mock.Mock(), context)
        self.assertIs(view.return_value.read.call_args.kwargs["pictures"], False)

    def test_a_picture_is_read_through_a_look_up_of_the_page(self):
        with mock.patch.object(self.panel, "_lookup", return_value={"started": True}) as lookup, mock.patch.object(item_panel, "TableauService") as service:
            self.panel._picture_load({"request": "r1", "workspace_id": "242", "item_id": "9", "link": "/api/v2/x"})
            lookup.call_args.args[1](mock.Mock())
        service.return_value.picture.assert_called_once_with("242", "/api/v2/x")
        self.assertEqual(lookup.call_args.args[2], "picture_result")

    def test_a_component_with_no_record_in_the_components_workspace_cannot_be_looked_for(self):
        self.panel._numbers.record_link = mock.Mock(return_value="")
        with self.assertRaisesRegex(ValueError, "no record in the Components workspace"):
            self.panel._items_of_component(mock.Mock(), mock.Mock(), item_panel.Subject("PN-1", "PN-1", "ref"), mock.Mock())
        self.panel._numbers.record_link.assert_called_once()
        self.assertEqual(self.panel._numbers.record_link.call_args.args[:2], ("ref", "PN-1"))

    def test_a_component_with_no_reference_cannot_be_looked_for(self):
        with self.assertRaises(ValueError):
            self.panel._items_of_component(mock.Mock(), mock.Mock(), item_panel.Subject("PN-1", "PN-1"), mock.Mock())

    def test_a_workspace_that_lost_a_field_keeps_the_mark_the_page_reads_in_the_search_failed_text(self):
        self.panel._numbers.record_link = mock.Mock(return_value="/api/v3/workspaces/57/items/1")
        lost = MbomFieldsMissing([ITEM_ASSET_FIELD])
        with mock.patch.object(item_panel, "MbomService") as service:
            service.return_value.of_component.side_effect = lost
            with self.assertRaises(ValueError) as caught:
                self.panel._items_of_component(mock.Mock(), mock.Mock(), item_panel.Subject("PN-1", "PN-1", "ref"), mock.Mock())
        self.assertIn(str(lost), str(caught.exception))
        self.assertIn(f"[missing-fields:{ITEM_ASSET_FIELD}] ", str(caught.exception))

    def test_settings_that_cannot_be_read_are_the_answer_and_nothing_is_read(self):
        self.config.effective_settings.side_effect = RuntimeError("settings unreadable")
        self.panel._number = "PN-1"
        self.panel._start()
        self.assertEqual(self.started, [])
        self.assertIn("settings unreadable", self.panel._status({})["message"])
        self.assertEqual(self.host.send.call_args[0][0], "get_item_view")


class RequestTests(Setup):
    def ask(self, **extra):
        return {"request": "r1", "workspace_id": "242", "item_id": "9", "stamp": self.stamp, **extra}

    def test_a_request_under_the_stamp_of_the_item_shown_is_made_under_the_settings_active(self):
        self.assertEqual(self.panel._context_of(self.ask()).tenant, "acme")

    def test_a_request_made_before_the_hub_or_workspace_changed_is_refused(self):
        self.change_settings()
        with self.assertRaisesRegex(ValueError, "changed since this was read"):
            self.panel._context_of(self.ask())
        with self.assertRaisesRegex(ValueError, "changed since this was read"):
            self.panel._context_of({})

    def test_a_refused_look_up_is_answered_with_why_and_reads_nothing(self):
        self.change_settings()
        with mock.patch.object(item_panel, "WhereUsedService") as service:
            self.assertEqual(self.panel._where_used_load(self.ask()), {"started": True})
            self.run_threads()
        service.assert_not_called()
        answer = self.panel._lookup_result({"request": "r1"})
        self.assertFalse(answer["ok"] or answer["pending"])
        self.assertIn("changed since this was read", answer["message"])
        self.assertEqual(self.host.send.call_args[0][0], "where_used_result")   # pushed, not left for the page to ask

    def test_a_look_up_reads_under_the_context_taken_when_it_was_asked_for(self):
        with mock.patch.object(item_panel, "WhereUsedService") as service, mock.patch.object(item_panel, "FmClient") as client:
            service.return_value.read.return_value = {"rows": []}
            self.panel._where_used_load(self.ask())
            self.change_settings()   # before the worker thread has run
            self.run_threads()
        self.assertEqual(client.call_args.args[0].tenant, "acme")
        service.assert_called_once()

    def test_a_design_check_uses_the_workspace_of_the_context_not_the_one_active_now(self):
        seen = []
        check = mock.Mock(side_effect=lambda shown: seen.append(shown.cfg.workspace_id) or {"state": "ok"})
        with mock.patch.object(fusion_selection, "active_ref"), mock.patch.object(item_panel, "FmClient"), \
                mock.patch.object(item_panel, "FusionGraphQlClient"), mock.patch.object(self.panel._numbers, "model_of"):
            self.panel._design_check(self.ask(), check, "sync_check_result")
            self.change_settings()
            self.run_threads()
        self.assertEqual(seen, ["242"])

    def test_a_choice_is_kept_for_the_workspace_of_the_context(self):
        self.panel._number = "PN-1"
        with mock.patch.object(self.panel, "_start"):
            self.panel._choose_item(self.ask(item_id="9"))
        hits = [{"id": "8", "descriptor": "PN-1 - Bolt"}, {"id": "9", "descriptor": "PN-1 - Nut"}]
        self.assertEqual(self.panel._design_choices.pick("242", "PN-1", hits)[0]["id"], "9")   # kept for the workspace the item was read in
        self.assertIsNone(self.panel._design_choices.pick("999", "PN-1", hits)[0])

    def test_a_choice_made_before_the_context_changed_is_refused(self):
        self.panel._number = "PN-1"
        self.change_settings()
        with mock.patch.object(self.panel, "_start") as start, self.assertRaisesRegex(ValueError, "changed since this was read"):
            self.panel._choose_item(self.ask(item_id="9"))
        start.assert_not_called()

    def test_an_upload_is_made_under_the_context_the_item_was_read_under(self):
        self.panel._number = "PN-1"
        self.panel._uploads = mock.Mock()
        with mock.patch.object(fusion_selection, "active_selection", return_value=[]), mock.patch.object(item_panel, "pick"):
            self.panel._upload_for_item(mock.Mock(), self.ask())
        context = self.panel._uploads.from_panel.call_args.args[1]
        self.assertEqual((context.tenant, context.cfg.workspace_id), ("acme", "242"))

    def test_an_upload_asked_for_after_the_context_changed_is_refused(self):
        self.panel._number = "PN-1"
        self.panel._uploads = mock.Mock()
        self.change_settings()
        with self.assertRaisesRegex(ValueError, "changed since this was read"):
            self.panel._upload_for_item(mock.Mock(), self.ask())
        self.panel._uploads.from_panel.assert_not_called()


class SettingsChangedTests(Setup):
    def shown(self):
        self.panel._number = "PN-1"
        self.panel._state["stamp"] = self.stamp

    def test_an_item_read_under_other_settings_is_read_again(self):
        self.shown()
        self.change_settings()
        with mock.patch.object(self.panel, "_reload") as reload:
            self.panel._context_changed()
        reload.assert_called_once()

    def test_an_item_read_for_another_user_is_read_again(self):
        self.shown()
        self.panel._auth.session.return_value = 2
        with mock.patch.object(self.panel, "_reload") as reload:
            self.panel._context_changed()
        reload.assert_called_once()

    def test_the_panel_is_told_when_the_settings_change_or_a_user_signs_in_or_out(self):
        self.shown()
        for registered in (self.config.on_change, self.panel._auth.on_session_change):
            callback = registered.call_args.args[0]
            self.change_settings(hub="hub%d" % id(registered))   # each time another stamp than the one shown
            with mock.patch.object(self.panel, "_reload") as reload:
                callback()
            reload.assert_called_once()

    def test_an_item_read_under_the_settings_still_active_is_left_alone(self):
        self.shown()
        with mock.patch.object(self.panel, "_reload") as reload:
            self.panel._context_changed()
        reload.assert_not_called()

    def test_a_panel_that_shows_nothing_or_is_hidden_is_left_alone(self):
        self.change_settings()
        with mock.patch.object(self.panel, "_reload") as reload:
            self.panel._context_changed()   # shows no item
            self.shown()
            self.host.visible = False
            self.panel._context_changed()
        reload.assert_not_called()

    def test_settings_that_cannot_be_read_do_not_make_it_read_again_for_ever(self):
        self.shown()
        self.config.effective_settings.side_effect = RuntimeError("unreadable")
        with mock.patch.object(self.panel, "_reload") as reload:
            self.panel._context_changed()
            self.panel._state["stamp"] = ""   # what a read that could not take the settings leaves
            self.panel._context_changed()
        reload.assert_called_once()


class WarmTests(Setup):
    def test_the_workspace_that_is_prepared_is_that_of_the_context(self):
        context = capture(self.config)
        self.change_settings()
        with mock.patch.object(number_finder, "ItemViewService") as service, mock.patch.object(number_finder, "FmClient") as client:
            self.panel._finder.warm(context)
        self.assertEqual(client.call_args.args[0].tenant, "acme")
        self.run_threads()
        service.return_value.prepare.assert_called_once_with("242")

    def test_nothing_is_prepared_without_a_context_or_an_items_workspace(self):
        self.panel._finder.warm(None)
        self.config.config.workspaces = {ITEMS_KIND: items_workspace("")}
        self.panel._finder.warm(capture(self.config))
        self.assertEqual(self.started, [])


if __name__ == "__main__":
    unittest.main()
