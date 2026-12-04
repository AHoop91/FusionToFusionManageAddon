"""Reading and saving the settings from the panel. Run: python -m unittest discover tests"""

import os
import tempfile
import unittest
from types import SimpleNamespace
from unittest import mock

from src.config.config_service import ConfigService
from src.config.export_models import ExportSettings
from src.config.models import AppConfig, ConnectionSettings
from src.config.workspace_models import ITEM_NUMBER_SOURCE, FieldMapping, MakeBuyConfig, WorkspaceSettings
from tests.without_fusion import fusion_modules_stubbed

# The actions package imports Fusion's modules (for its dialogs), which only Fusion has.
with fusion_modules_stubbed():
    from src.ui.actions import settings_actions
    from src.ui.actions.settings_actions import hub_changed, register_settings_actions, save_settings, settings_payload, switch_off_workspace
    from src.ui.message_bridge import MessageBridge


def config_service(stored=None, hub_id="hub-1"):
    service = mock.Mock()
    service.config = stored or AppConfig()
    service.hub_id, service.hub_name = hub_id, "Hub One"
    service.update.return_value = []
    return service


class SettingsPayloadTests(unittest.TestCase):
    def test_it_has_what_the_panel_fills_its_forms_with(self):
        stored = AppConfig(local=ConnectionSettings(client_id="cid", tenant="acme"))
        payload = settings_payload(config_service(stored))
        self.assertEqual((payload["local"]["client_id"], payload["local"]["tenant"]), ("cid", "acme"))
        self.assertEqual(payload["hub"], {"id": "hub-1", "name": "Hub One"})
        self.assertEqual(payload["callback_url"], stored.local.callback_url)
        for key in ("workspaces", "exports", "catalog", "hub_file"):
            self.assertIn(key, payload)


class MakeBuySettingsTests(unittest.TestCase):
    CHOSEN = {"field": "MAKE_BUY", "make_value": "/api/v3/lookups/M/options/1", "buy_value": "/api/v3/lookups/M/options/2", "source_field": "SRC", "suffix": "-B"}

    def setUp(self):
        self.stored = AppConfig(local=ConnectionSettings(client_id="cid", tenant="acme"))
        self.stored.workspaces.get("items").make_buy = MakeBuyConfig(**self.CHOSEN)
        self.service = config_service(self.stored)

    def request(self, items):
        return {"hub_id": "hub-1", "workspaces": {"items": dict(items, workspace_id="242")}}

    def saved(self):
        return self.service.update.call_args[0][1].get("items").make_buy

    def test_a_request_that_does_not_name_make_or_buy_keeps_what_is_set(self):
        save_settings(self.service, self.request({}), lambda: True)
        self.assertEqual(self.saved(), MakeBuyConfig(**self.CHOSEN))

    def test_a_member_who_sends_it_back_unchanged_saves_the_other_settings(self):
        save_settings(self.service, self.request({"make_buy": self.CHOSEN}), lambda: True)
        self.assertEqual(self.saved(), MakeBuyConfig(**self.CHOSEN))

    def test_a_member_may_not_change_it(self):
        with self.assertRaisesRegex(ValueError, "Hub Admin"):
            save_settings(self.service, self.request({"make_buy": dict(self.CHOSEN, suffix="-X")}), lambda: True)
        self.service.update.assert_not_called()

    def test_an_admin_or_an_unknown_role_may_change_it(self):
        save_settings(self.service, self.request({"make_buy": dict(self.CHOSEN, suffix="-X")}), lambda: False)   # admin, or a role not read yet
        self.assertEqual(self.saved().suffix, "-X")


class SaveSettingsTests(unittest.TestCase):
    def setUp(self):
        self.stored = AppConfig(local=ConnectionSettings(client_id="cid", tenant="acme"))
        self.service = config_service(self.stored)
        self.full = {"hub_id": "hub-1", "local": {"client_id": "new", "tenant": "beta"},
                     "workspaces": {"items": {"workspace_id": "242"}}, "exports": {"destinations": {}}}

    def saved(self):
        return self.service.update.call_args[0]

    def test_a_full_request_saves_each_part_and_answers_the_settings(self):
        answer = save_settings(self.service, self.full)
        local, workspaces, exports = self.saved()
        self.assertEqual((local.client_id, local.tenant), ("new", "beta"))
        self.assertEqual(workspaces.get("items").workspace_id, "242")
        self.assertIsInstance(exports, ExportSettings)
        self.assertEqual(answer["local"]["client_id"], "cid")   # the answer is the settings as the service now holds them

    def test_a_part_the_request_leaves_out_stays_as_it_is(self):
        save_settings(self.service, {"hub_id": "hub-1"})
        local, workspaces, exports = self.saved()
        self.assertIs(local, self.stored.local)
        self.assertIs(workspaces, self.stored.workspaces)
        self.assertIsNone(exports)

    def test_problems_are_answered_for_the_panel_and_the_settings_are_not(self):
        self.service.update.return_value = ["Enter a Client ID."]
        with mock.patch.object(settings_actions, "problem_payload", return_value=[{"field": "client_id"}]) as shaped:
            answer = save_settings(self.service, self.full)
        self.assertEqual(answer, {"problems": [{"field": "client_id"}]})
        shaped.assert_called_once_with(["Enter a Client ID."])

    def test_a_page_that_shows_another_hub_is_refused_and_nothing_is_saved(self):
        with self.assertRaisesRegex(ValueError, "active hub has changed"):
            save_settings(self.service, dict(self.full, hub_id="hub-2"))
        self.service.update.assert_not_called()

    def test_a_request_that_does_not_say_which_hub_is_refused(self):
        del self.full["hub_id"]
        with self.assertRaisesRegex(ValueError, hub_changed()[:30]):
            save_settings(self.service, self.full)
        self.service.update.assert_not_called()

    def test_with_no_hub_open_a_request_without_one_goes_on_to_the_service_to_say_so(self):
        service = config_service(hub_id="")
        service.update.return_value = ["No hub is active."]
        save_settings(service, {})
        service.update.assert_called_once()

    def test_a_part_that_is_not_an_object_is_refused_and_nothing_is_saved(self):
        for key in ("local", "workspaces", "exports"):
            for bad in (None, "x", ["a"], 5):
                with self.assertRaisesRegex(ValueError, f"'{key}' must be an object"):
                    save_settings(self.service, dict(self.full, **{key: bad}))
        self.service.update.assert_not_called()


class RegisterTests(unittest.TestCase):
    def test_the_actions_read_and_save(self):
        service = config_service()
        bridge = MessageBridge()
        register_settings_actions(bridge, service)
        self.assertEqual(bridge.dispatch("get_settings", "")["result"]["hub"]["id"], "hub-1")
        self.assertTrue(bridge.dispatch("save_settings", '{"hub_id": "hub-1"}')["ok"])
        refused = bridge.dispatch("save_settings", '{"hub_id": "other"}')
        self.assertEqual((refused["ok"], refused["error"]), (False, hub_changed()))


if __name__ == "__main__":
    unittest.main()


class SwitchOffTests(unittest.TestCase):
    def setUp(self):
        self.stored = AppConfig(local=ConnectionSettings(client_id="cid", tenant="acme"))
        self.stored.workspaces.get("items").workspace_id = "242"
        self.stored.workspaces.get("portfolio").workspace_id = "9"
        self.service = config_service(self.stored)

    def saved(self):
        return self.service.update.call_args[0][1]

    def test_the_workspace_is_switched_off_and_kept(self):
        self.assertEqual(switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "items"}), {"saved": True})
        items = self.saved().get("items")
        self.assertEqual((items.enabled, items.workspace_id), (False, "242"))
        self.assertTrue(self.saved().get("portfolio").enabled, "the other kind is left as it is")

    def test_with_clear_the_workspace_is_forgotten_too(self):
        switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "items", "clear": True})
        items = self.saved().get("items")
        self.assertEqual((items.enabled, items.workspace_id), (False, ""))
        self.assertEqual(self.saved().get("portfolio").workspace_id, "9")

    def test_only_the_workspaces_are_saved_and_the_settings_in_use_are_not_edited_in_place(self):
        switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "items", "clear": True})
        self.assertIs(self.service.update.call_args[0][0], self.stored.local)
        self.assertEqual(len(self.service.update.call_args[0]), 2)   # the export settings are kept
        self.assertTrue(self.stored.workspaces.get("items").enabled)
        self.assertEqual(self.stored.workspaces.get("items").workspace_id, "242")

    def test_problems_with_the_saved_settings_are_answered_and_nothing_is_saved(self):
        self.service.update.return_value = ["bad"]
        self.assertIn("problems", switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "items"}))

    def test_another_hub_or_an_unknown_kind_is_refused(self):
        with self.assertRaises(ValueError):
            switch_off_workspace(self.service, {"hub_id": "other", "kind": "items"})
        with self.assertRaises(ValueError):
            switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "nothing"})
        self.service.update.assert_not_called()

    def test_it_is_registered_on_the_bridge(self):
        bridge = MessageBridge()
        register_settings_actions(bridge, self.service)
        self.assertEqual(bridge.dispatch("switch_off_workspace", '{"hub_id": "hub-1", "kind": "items"}')["result"], {"saved": True})


class SwitchOffSavedTests(unittest.TestCase):
    """What ``switch_off_workspace`` asks to save is accepted by the real ``ConfigService`` and is what a restart reads (the tests above use a stand-in)."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = os.path.join(folder.name, "config.json")
        self.service = ConfigService(self.path, hub_aware=True)
        self.service.use_hub("hub-1", "Hub One")
        workspaces = WorkspaceSettings()
        items = workspaces.get("items")
        items.workspace_id, items.component_field = "242", "COMPONENT"
        items.mappings = [FieldMapping(source=ITEM_NUMBER_SOURCE, fm_field_id="NUMBER")]
        items.make_buy = MakeBuyConfig(**MakeBuySettingsTests.CHOSEN)
        self.assertEqual(self.service.update(ConnectionSettings(client_id="cid", tenant="acme"), workspaces), [])
        self.told = []
        self.service.on_change(lambda: self.told.append(True))

    def restarted(self):
        again = ConfigService(self.path, hub_aware=True)
        again.use_hub("hub-1", "Hub One")
        return again.config.workspaces.get("items")

    def test_switching_off_is_saved_and_the_commands_are_told(self):
        self.assertEqual(switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "items"}), {"saved": True})
        items = self.restarted()
        self.assertEqual((items.enabled, items.workspace_id), (False, "242"))
        self.assertTrue(self.service.items_setup_problem(), "the ribbon commands are greyed out")
        self.assertEqual(self.told, [True])

    def test_clearing_forgets_the_workspace_and_keeps_the_rest(self):
        self.assertEqual(switch_off_workspace(self.service, {"hub_id": "hub-1", "kind": "items", "clear": True}), {"saved": True})
        items = self.restarted()
        self.assertEqual((items.enabled, items.workspace_id), (False, ""))
        self.assertEqual([m.fm_field_id for m in items.mappings], ["NUMBER"])
        self.assertEqual((items.component_field, items.make_buy.suffix), ("COMPONENT", "-B"))
