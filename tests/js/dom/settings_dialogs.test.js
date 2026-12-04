// The two dialogs of the Items workspace tab that info.js builds (the refusal and the confirm), which close the way every dialog does (shared/js/modal.js).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { englishI18n, run } = require('../helpers');

const { PageWindow } = require('../browser/window');

function page() {
  const dom = new PageWindow('<!doctype html><html><body></body></html>');
  const w = dom.window;
  w.MfgUi = { i18n: englishI18n() };
  ['dom.js', 'modal.js'].forEach((src) => run(w, '../shared/js/' + src));
  run(w, '../settings/js/info.js');
  const doc = w.document;
  return {
    w, ns: w.MfgUi, t: w.MfgUi.i18n.t,
    overlays: () => doc.querySelectorAll('.ws-dialog-overlay').length,
    button: (text) => Array.from(doc.querySelectorAll('.ws-dialog button')).find((b) => b.textContent === text),
    escape: () => doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' })),
    clickOutside: () => doc.querySelector('.ws-dialog-overlay').dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true })),
  };
}

test('the refusal says what to check, is not stacked, and closes by its button, Escape or a click outside', () => {
  const p = page();
  p.ns.info.unauthorized();
  p.ns.info.unauthorized();
  assert.strictEqual(p.overlays(), 1);
  assert.strictEqual(p.w.document.querySelector('.ws-dialog-title').textContent, 'Unauthorized');
  assert.strictEqual(p.w.document.querySelectorAll('.ws-denied-list li').length, 4);
  p.escape();
  [() => p.button('Close').click(), () => p.escape(), () => p.clickOutside()].forEach((leave) => {
    p.ns.info.unauthorized();
    assert.strictEqual(p.overlays(), 1);
    leave();
    assert.strictEqual(p.overlays(), 0);
  });
});

test('the confirm runs its action only when it is confirmed', () => {
  const p = page();
  const calls = [];
  const open = () => p.ns.info.confirmDefaults({ title: 'Items' }, () => calls.push('yes'));
  [() => p.button('Cancel').click(), () => p.escape(), () => p.clickOutside()].forEach((leave) => {
    open();
    leave();
    assert.strictEqual(p.overlays(), 0);
  });
  assert.deepStrictEqual(calls, []);
  open();
  p.button(p.t('settings.defaults_confirm')).click();
  assert.deepStrictEqual(calls, ['yes']);
  assert.strictEqual(p.overlays(), 0);
});
