// Publish's section error (publish/js/ui.js, ``errorState``) when the Items workspace has lost the lineage or asset field.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { englishI18n, run } = require('../helpers');

const { PageWindow } = require('../browser/window');

const MARKED = 'Fusion Manage search failed: [missing-fields:COMPONENT_LINEAGE_URN,COMPONENT_ASSET_URN] The Items workspace no longer has the field(s) ' +
  'COMPONENT_LINEAGE_URN, COMPONENT_ASSET_URN, so the items made from this design cannot be found.';

function page() {
  const dom = new PageWindow('<!doctype html><html><body></body></html>');
  const w = dom.window;
  w.MfgUi = { i18n: englishI18n() };
  run(w, '../shared/js/dom.js');
  w.MfgUi.bridge = { send() {}, on() {} };
  ['../shared/js/modal.js', '../shared/js/setup-error.js', 'js/ui.js'].forEach((src) => run(w, src));
  return w;
}

test('a failure that says the fields are gone opens the dialog, and the section shows its words without the mark', () => {
  const w = page();
  const calls = [];
  const card = w.MfgUi.pubUi.errorState(MARKED, () => calls.push('retry'));
  assert.ok(w.document.getElementById('setup-error'), 'the dialog is open');
  assert.deepStrictEqual([...w.document.querySelectorAll('.se-field')].map((c) => c.textContent), ['COMPONENT_LINEAGE_URN', 'COMPONENT_ASSET_URN']);
  const words = card.querySelector('p.muted').textContent;
  assert.ok(!words.includes('missing-fields'), 'the mark is not shown');
  assert.match(words, /^Fusion Manage search failed: The Items workspace no longer has the field/);
  Array.from(w.document.querySelectorAll('#setup-error button')).find((b) => b.textContent === 'Try again').click();
  assert.deepStrictEqual(calls, ['retry'], 'Try again in the dialog retries the section');
  card.querySelector('.pub-retry').click();
  assert.deepStrictEqual(calls, ['retry', 'retry'], 'so does the Retry of the section');
});

test('any other failure shows its own words and opens no dialog', () => {
  const w = page();
  const card = w.MfgUi.pubUi.errorState('Fusion Manage returned 500.', () => {});
  assert.strictEqual(w.document.getElementById('setup-error'), null);
  assert.strictEqual(card.querySelector('p.muted').textContent, 'Fusion Manage returned 500.');
});
