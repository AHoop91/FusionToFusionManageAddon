// Reading the mark Python puts on the message of a workspace that has lost its lineage or asset field (shared/js/setup-error.js).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load() {
  const window = vm.createContext({ console: console });
  window.window = window;
  window.MfgUi = { el: () => ({}), i18n: { t: (key) => key } };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'ui', 'web', 'shared', 'js', 'setup-error.js'), 'utf8'), window);
  return window.MfgUi.setupError;
}

test('a marked message gives its field ids and its text without the mark', () => {
  const found = load().parse('Fusion Manage search failed: [missing-fields:COMPONENT_LINEAGE_URN,COMPONENT_ASSET_URN] The Items workspace no longer has them.');
  assert.strictEqual(found.fields.join(), 'COMPONENT_LINEAGE_URN,COMPONENT_ASSET_URN');
  assert.strictEqual(found.text, 'Fusion Manage search failed: The Items workspace no longer has them.');
});

test('any other message, or none, is left alone', () => {
  const s = load();
  assert.strictEqual(s.parse('Fusion Manage search failed: HTTP 500'), null);
  assert.strictEqual(s.parse(''), null);
  assert.strictEqual(s.parse(undefined), null);
});
