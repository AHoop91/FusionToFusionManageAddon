// What the Items card in Settings does when the workspace chosen lacks the lineage or asset field (settings/js/workspaces.js), in the browser.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { run, englishI18n } = require('../helpers');

const { PageWindow } = require('../browser/window');

const BOTH = ['COMPONENT_LINEAGE_URN', 'COMPONENT_ASSET_URN'];
const LACKING = { valid: false, message: 'The workspace does not have the fields.', missing_fields: BOTH };
const RIGHT = { valid: true, message: '', fields: [], picklists: {}, grid_fields: [], grid_error: '' };

/** The Items card with workspace 5 chosen, and the checking of it asked for (as opening the tab does). */
function open(enabled) {
  const dom = new PageWindow('<!doctype html><html><body><div id="sub-workspaces" class="tab-panel active"><div class="ws-busy" hidden></div><div id="workspace-cards"></div></div>' +
    '<div id="sub-portfolio" class="tab-panel"><div class="ws-busy" hidden></div><div id="portfolio-cards"></div></div><div id="bar" hidden></div></body></html>');
  const w = dom.window;
  const handlers = {};
  const sent = [];
  const failures = [];
  w.MfgUi = { i18n: englishI18n() };
  ['dom.js', 'picker.js', 'section.js', 'modal.js', 'setup-error.js'].forEach((src) => run(w, '../shared/js/' + src));
  w.MfgUi.bridge = { on: (name, fn) => { handlers[name] = fn; }, send: (name, data) => sent.push([name, JSON.parse(JSON.stringify(data))]), expect: () => () => {} };
  w.MfgUi.settings = { roleState: () => 'admin', hubId: () => 'hub-1' };
  w.MfgUi.progress = { fail: (title, text) => failures.push([title, text]) };
  ['info.js', 'validation.js', 'make-or-buy.js', 'workspaces.js'].forEach((src) => run(w, '../settings/js/' + src));
  w.MfgUi.workspaces.init();
  const kind = { id: 'items', title: 'Items', description: 'Items.', component_lookup: 'CLOOKUP', mapped: true, default_mappings: [] };
  w.MfgUi.workspaces.render({
    catalog: { kinds: [kind], source_fields: [] },
    workspaces: { items: { workspace_id: '5', mappings: [], static_values: [], component_field: 'COMP', enabled } },
  });
  const doc = w.document;
  return {
    w, sent, failures, handlers,
    answer: (result) => handlers.validate_workspace({ ok: true, result: Object.assign({ kind: 'items', workspace_id: '5', pending: false }, result) }),
    asked: () => sent.filter(([name]) => name === 'validate_workspace').length,
    saved: () => sent.filter(([name]) => name === 'switch_off_workspace').map(([, data]) => data),
    on: () => doc.querySelector('.ws-enabled').checked,
    sends: () => w.MfgUi.workspaces.read().items,   // what the Save button would send
    greyed: () => doc.querySelector('.pf-rest').disabled,
    dialog: () => doc.getElementById('setup-error'),
    button: (text) => Array.from(doc.querySelectorAll('#setup-error button')).find((b) => b.textContent === text),
  };
}

test('a workspace without the fields switches the feature off, saves that, and the dialog names the fields', () => {
  const s = open(true);
  assert.strictEqual(s.asked(), 1, 'choosing the workspace checks it');
  s.answer(LACKING);
  assert.strictEqual(s.on(), false);
  assert.strictEqual(s.greyed(), true, 'the card is greyed out as the person\'s own switch-off does it');
  assert.deepStrictEqual(s.saved(), [{ hub_id: 'hub-1', kind: 'items', clear: false }]);
  assert.deepStrictEqual([s.sends().enabled, s.sends().workspace_id], [false, '5'], 'a Save now keeps the workspace and the switch off');
  assert.deepStrictEqual([...s.dialog().querySelectorAll('.se-field')].map((c) => c.textContent), BOTH);
  assert.strictEqual(s.dialog().querySelector('.se-title').textContent, 'Fusion Manage needs setting up');
  assert.strictEqual(s.w.document.querySelector('.ws-status').textContent, LACKING.message);
});

test('Cancel drops the chosen workspace, saves that, and leaves the feature off', () => {
  const s = open(true);
  s.answer(LACKING);
  s.button('Cancel').click();
  assert.strictEqual(s.dialog(), null);
  assert.deepStrictEqual(s.saved(), [{ hub_id: 'hub-1', kind: 'items', clear: false }, { hub_id: 'hub-1', kind: 'items', clear: true }]);
  assert.strictEqual(s.w.document.querySelector('.ws-id').value, '');
  assert.strictEqual(s.on(), false);
  assert.deepStrictEqual([s.sends().enabled, s.sends().workspace_id], [false, ''], 'a Save now sends neither the workspace nor the switch');
  assert.strictEqual(s.w.document.querySelector('.ws-status').textContent, '');
});

test('Try again checks the workspace once, and when it is right switches the feature back on without checking it again', () => {
  const s = open(true);
  s.answer(LACKING);
  s.button('Try again').click();
  assert.strictEqual(s.asked(), 2);
  s.answer(RIGHT);
  assert.strictEqual(s.on(), true);
  assert.strictEqual(s.greyed(), false);
  assert.strictEqual(s.asked(), 2, 'it was checked just now: the switch-on does not check it a third time');
  assert.strictEqual(s.saved().length, 1, 'nothing is saved until the person saves');
  assert.deepStrictEqual([s.sends().enabled, s.sends().workspace_id], [true, '5'], 'but a Save now sends the switch on: the page needs no event to know it');
});

test('Try again that still lacks a field says so again, and the feature still goes back on when it is right', () => {
  const s = open(true);
  s.answer(LACKING);
  s.button('Try again').click();
  s.answer(LACKING);
  assert.ok(s.dialog(), 'the dialog is shown again');
  assert.strictEqual(s.on(), false);
  s.button('Try again').click();
  s.answer(RIGHT);
  assert.strictEqual(s.on(), true);
});

test('a feature that was off is not switched on by Try again', () => {
  const s = open(false);
  s.answer(LACKING);
  s.button('Try again').click();
  s.answer(RIGHT);
  assert.strictEqual(s.on(), false);
});

test('a person switching the feature on has the workspace checked at once', () => {
  const s = open(false);
  s.answer(RIGHT);
  const before = s.asked();
  s.w.document.querySelector('.ws-enabled').click();
  assert.strictEqual(s.on(), true);
  assert.strictEqual(s.asked(), before + 1);
});

test('a failed save of the switch-off is said, whether Python refused it or could not answer', () => {
  const s = open(true);
  s.handlers.switch_off_workspace({ ok: true, result: { saved: true } });
  s.handlers.switch_off_workspace({ ok: true, result: { problems: [{ message: 'Disk full.' }] } });
  s.handlers.switch_off_workspace({ ok: false, error: 'No answer.' });
  assert.deepStrictEqual(s.failures, [['Could not save the change', 'Disk full.'], ['Could not save the change', 'No answer.']]);
});
