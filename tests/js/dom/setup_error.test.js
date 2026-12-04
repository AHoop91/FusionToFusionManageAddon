// The dialog and the card that say an Items workspace lacks the lineage or asset field (shared/js/setup-error.js), in the browser.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { englishI18n, run } = require('../helpers');

const { PageWindow } = require('../browser/window');

const BOTH = ['COMPONENT_LINEAGE_URN', 'COMPONENT_ASSET_URN'];

function page() {
  const dom = new PageWindow('<!doctype html><html><body></body></html>');
  const w = dom.window;
  const sent = [];
  w.MfgUi = { i18n: englishI18n() };
  run(w, '../shared/js/dom.js');
  w.MfgUi.bridge = { send: (name, data) => sent.push([name, data.page]) };
  ['modal.js', 'setup-error.js'].forEach((src) => run(w, '../shared/js/' + src));
  return {
    w, sent, ns: w.MfgUi,
    dialog: () => w.document.getElementById('setup-error'),
    button: (text) => Array.from(w.document.querySelectorAll('#setup-error button, .se-card button')).find((b) => b.textContent === text),
    escape: () => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' })),
    clickOutside: () => w.document.getElementById('setup-error').dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true })),
  };
}

test('each missing field is marked, and the guide is asked for as a page of the documentation', () => {
  const p = page();
  p.ns.setupError.show(BOTH, () => {});
  assert.deepStrictEqual([...p.w.document.querySelectorAll('.se-field')].map((c) => c.textContent), BOTH);
  p.button('Open the setup guide').click();
  assert.deepStrictEqual(p.sent, [['open_help', 'configuration/#find-the-items-of-a-design']]);
  assert.ok(p.dialog(), 'the guide leaves the dialog open');
});

test('Try again closes it and retries', () => {
  const p = page();
  const calls = [];
  p.ns.setupError.show(['A'], () => calls.push('retry'));
  p.button('Try again').click();
  assert.deepStrictEqual(calls, ['retry']);
  assert.strictEqual(p.dialog(), null);
});

test('without a way to cancel it has Close, and Close, Escape and a click outside only close it', () => {
  const p = page();
  const calls = [];
  [() => p.button('Close').click(), () => p.escape(), () => p.clickOutside()].forEach((leave) => {
    p.ns.setupError.show(['A'], () => calls.push('retry'));
    assert.strictEqual(p.button('Cancel'), undefined);
    leave();
    assert.strictEqual(p.dialog(), null);
  });
  assert.deepStrictEqual(calls, []);
});

test('with a way to cancel it has Cancel, and Cancel, Escape and a click outside each cancel once, but Try again does not', () => {
  const p = page();
  const calls = [];
  const open = () => p.ns.setupError.show(['A'], () => calls.push('retry'), { onCancel: () => calls.push('cancel') });
  [() => p.button('Cancel').click(), () => p.escape(), () => p.clickOutside()].forEach((leave) => {
    open();
    assert.strictEqual(p.button('Close'), undefined);
    leave();
    assert.strictEqual(p.dialog(), null);
  });
  assert.deepStrictEqual(calls, ['cancel', 'cancel', 'cancel']);
  calls.length = 0;
  open();
  p.button('Try again').click();
  p.escape();   // the dialog is gone: nothing is left to hear it
  assert.deepStrictEqual(calls, ['retry']);
});

test('asking again while it is open does not stack a second dialog', () => {
  const p = page();
  p.ns.setupError.show(['A'], () => {});
  p.ns.setupError.show(['B'], () => {});
  assert.strictEqual(p.w.document.querySelectorAll('#setup-error').length, 1);
});

test('it says what is asked of it: the words of fields that are gone, unless it is given its own', () => {
  const p = page();
  p.ns.setupError.show(['A'], () => {});
  assert.strictEqual(p.w.document.querySelector('.se-title').textContent, 'Cannot detect the lineage and asset IDs');
  p.button('Close').click();
  p.ns.setupError.show(['A'], () => {}, { words: { title: 'T', intro: 'I', next: 'N' } });
  assert.deepStrictEqual([...p.w.document.querySelectorAll('.se-title, .se-text')].map((e) => e.textContent), ['T', 'I', 'Missing from the workspace:', 'N']);
});

test('the card says the same in place of what a page could not show, with Try again and the guide', () => {
  const p = page();
  const calls = [];
  const card = p.ns.setupError.card(BOTH, () => calls.push('retry'));
  p.w.document.body.appendChild(card);
  assert.strictEqual(card.getAttribute('role'), 'alert');
  assert.deepStrictEqual([...card.querySelectorAll('.se-field')].map((c) => c.textContent), BOTH);
  assert.strictEqual(p.button('Close'), undefined, 'a card is not closed');
  p.button('Try again').click();
  p.button('Open the setup guide').click();
  assert.deepStrictEqual(calls, ['retry']);
  assert.deepStrictEqual(p.sent, [['open_help', 'configuration/#find-the-items-of-a-design']]);
});
