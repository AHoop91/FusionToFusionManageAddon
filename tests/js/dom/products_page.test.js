// The Product Portfolio window, run in the browser against a fake Python: what the details screen shows of a product's Grid whichever answer comes
// first (browse.js), the form of a product, and the question asked when the open design is assigned to a product (products-page.js).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { englishI18n, run, WEB } = require('../helpers');

const { PageWindow } = require('../browser/window');

const PRODUCTS_HTML = path.join(WEB, 'products', 'index.html');
const STAND_INS = /\/(bridge|i18n|shell|account|auth)\.js$/;   // the page's own copies of these are replaced by the stand-ins below

/** The Products page in a window, with every script of it run except those named by ``skip`` and the stand-ins' own: the bridge records what the
 *  page sends, and ``handlers`` holds what it listens for. */
function openWindow(skip) {
  const html = fs.readFileSync(PRODUCTS_HTML, 'utf8');
  const w = new PageWindow(html).window;
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.adsk = {};
  w.MfgUi = {};
  const ns = w.MfgUi;
  const page = { w: w, ns: ns, sent: [], handlers: {}, authChanged: null };
  ns.bridge = { send: (action, payload) => page.sent.push([action, payload || {}]), on: (action, fn) => { page.handlers[action] = fn; } };
  ns.i18n = englishI18n();
  ns.shell = { mountHeader() {} };
  ns.account = { init() {} };
  ns.auth = { init() {}, refresh() {}, onChange: (fn) => { page.authChanged = fn; } };
  [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1])
    .filter((src) => !STAND_INS.test(src) && !(skip && skip.test(src)))
    .forEach((src) => run(w, src.startsWith('js/') ? '../products/' + src : src));   // ``run`` reads under publish/: the page's own scripts are beside it
  page.$ = (id) => w.document.getElementById(id);
  return page;
}

// ---- The details screen: the Grid tab ------------------------------------------------------------------------------------------

const VIEW = {
  title: 'PRD-1 Gearbox', state: 'Draft', url: 'https://fm.example/prd-1', sections: [],
  tabs: { item: { label: 'Item Details', count: 0, allowed: true }, grid: { label: 'Grid', count: 1, allowed: true } },
};
const gridOf = (note) => ({
  primary: { link: '/c/1', title: 'PN-1 - Axle' }, link_column: 'COMP',
  columns: [{ id: 'COMP', title: 'Component' }, { id: 'NOTE', title: 'Note' }],
  rows: [{ id: 'r1', cells: { COMP: 'PN-1 - Axle', NOTE: note }, link: '/c/1', title: 'PN-1 - Axle', url: 'https://fm.example/c-1' }],
});

/** The details screen on its own, asking a host that records each request: ``reply(action, item, answer)`` answers it, in the order the test wants. */
function openBrowse() {
  const page = openWindow(/\/(product-views|products-page)\.js$/);
  const asked = [];
  const host = {
    ask: (action, payload, done) => asked.push({ action: action, item: payload.item, done: done }),
    failure: (answer) => answer.message, openLightbox() {}, back() {},
  };
  page.browse = page.ns.browse.init(host);
  page.asked = asked;
  page.reply = (action, item, answer) => {
    const request = asked.filter((a) => a.action === action && a.item === item && a.done).pop();
    assert.ok(request, 'the page asked ' + action + ' for ' + item);
    const done = request.done;
    request.done = null;
    done(answer);
  };
  page.grid = () => page.$('item-grid');
  return page;
}

test('a Grid read that fails before the product is read shows why, not the balls', () => {
  const page = openBrowse();
  page.browse.show('P1');
  page.reply('products_contents', 'P1', { ok: false, message: 'Fusion Manage is not answering.' });   // before the tabs are there to show it
  page.reply('products_view', 'P1', { ok: true, result: VIEW });
  assert.match(page.grid().textContent, /Could not read this product: Fusion Manage is not answering\./);
  assert.strictEqual(page.grid().querySelector('.balls'), null, 'the tab is not left reading');
});

test('a Grid read that fails after the product is read shows why too', () => {
  const page = openBrowse();
  page.browse.show('P1');
  page.reply('products_view', 'P1', { ok: true, result: VIEW });
  assert.ok(page.grid().querySelector('.balls'), 'the Grid tab reads until the grid comes');
  page.reply('products_contents', 'P1', { ok: false, message: 'Not allowed.' });
  assert.match(page.grid().textContent, /Could not read this product: Not allowed\./);
  assert.strictEqual(page.grid().querySelector('.balls'), null);
});

test('Refresh reads the product again and forgets the failure', () => {
  const page = openBrowse();
  page.browse.show('P1');
  page.reply('products_contents', 'P1', { ok: false, message: 'Not allowed.' });
  page.reply('products_view', 'P1', { ok: true, result: VIEW });
  page.$('products-browse-refresh').click();
  page.reply('products_view', 'P1', { ok: true, result: VIEW });
  assert.ok(page.grid().querySelector('.balls'), 'the failure of the read before is gone: the grid is being read again');
  assert.doesNotMatch(page.grid().textContent, /Could not read/);
  page.reply('products_contents', 'P1', { ok: true, result: gridOf('front') });
  assert.ok(page.grid().querySelector('table'), 'the grid is drawn');
  assert.match(page.grid().textContent, /front/);
});

test('an answer for the next product is not drawn into the tabs of the one before', () => {
  const page = openBrowse();
  page.browse.show('A');
  page.reply('products_view', 'A', { ok: true, result: VIEW });
  const before = page.grid();   // A's Grid tab, still reading
  page.browse.show('B');
  page.reply('products_contents', 'B', { ok: true, result: gridOf('rear') });   // B's grid is here before B's tabs are
  page.reply('products_contents', 'A', { ok: true, result: gridOf('front') });  // and A's, late, is dropped
  assert.strictEqual(before.querySelector('table'), null, 'A\'s tabs are gone from the page: nothing is drawn into them');
  page.reply('products_view', 'B', { ok: true, result: VIEW });
  assert.notStrictEqual(page.grid(), before, 'B has tabs of its own');
  assert.match(page.grid().textContent, /rear/, 'B\'s grid is drawn once its tabs are built');
  assert.doesNotMatch(page.grid().textContent, /front/);
});

// ---- The Open Design buttons of the Grid tab ----------------------------------------------------------------------------------

/** The details screen with the Grid drawn, and the first button that opens a design pressed. ``reply`` answers the page's request for the design's id. */
function openDesignPressed() {
  const page = openBrowse();
  page.browse.show('P1');
  page.reply('products_view', 'P1', { ok: true, result: VIEW });
  page.reply('products_contents', 'P1', { ok: true, result: gridOf('front') });
  page.button = page.grid().querySelector('.pb-open');
  page.button.click();
  return page;
}

test('Open Design asks for the design of the component, then Fusion to open it, and the button shows it is under way until Fusion answers', () => {
  const page = openDesignPressed();
  const { button } = page;
  assert.ok(button.disabled && button.classList.contains('busy'), 'the button is not to be pressed again');
  assert.strictEqual(button.textContent, 'Opening...');
  assert.deepStrictEqual(page.asked.map((a) => a.action).slice(-1), ['products_design_file']);
  page.reply('products_design_file', undefined, { ok: true, result: { file: 'urn:design:1' } });
  assert.deepStrictEqual(page.sent.filter(([action]) => action === 'products_open_file'), [['products_open_file', { file: 'urn:design:1' }]]);
  assert.ok(button.disabled, 'Fusion has not answered yet');
  page.handlers.products_open_file({ ok: true });
  assert.ok(!button.disabled && !button.classList.contains('busy'));
  assert.strictEqual(button.textContent, 'Open Design');
});

test('a design that cannot be had, or that Fusion cannot open, says why in a message and gives the button back', () => {
  const page = openDesignPressed();
  const { button } = page;
  const said = () => [...page.w.document.querySelectorAll('.toast-text')].map((node) => node.textContent);
  page.reply('products_design_file', undefined, { ok: false, message: 'The component has no design.' });
  assert.deepStrictEqual(said(), ['Could not open the design in Fusion: The component has no design.']);
  assert.ok(!button.disabled && button.textContent === 'Open Design');
  button.click();
  page.reply('products_design_file', undefined, { ok: true, result: { file: 'urn:design:1' } });
  page.handlers.products_open_file({ ok: false, error: 'Fusion could not open it.' });
  assert.strictEqual(said().pop(), 'Could not open the design in Fusion: Fusion could not open it.');
  assert.ok(!button.disabled && button.textContent === 'Open Design');
});

// ---- The first screen: where the open design is used ---------------------------------------------------------------------------

/** The page opened on where the design is used, with nothing answered yet. ``reply(action, answer)`` answers the last request of that action as Python
 *  would (``answer`` is ``{result}`` for a result and ``{ok: false, message}`` for a refusal) and ``asked(action)`` is what the page sent with it. */
function openUsage() {
  const page = openWindow(null);
  const { handlers, sent, $ } = page;
  const tokenOf = (action) => sent.filter(([a]) => a === action).pop()[1].token;
  page.reply = (action, answer) => handlers[action]({ ok: true, result: Object.assign({ token: tokenOf(action), pending: false, ok: true }, answer) });
  page.asked = (action) => sent.filter(([a]) => a === action).map(([, payload]) => payload);
  $('view-app').hidden = false;   // what the sign-in shows, once there is one
  page.authChanged(true);
  handlers.palette_context({ ok: true, result: { mode: 'usage' } });
  return page;
}

const productCard = (name, number, extra) => Object.assign({ number: number, name: name, url: 'https://fm.example/' + number, picture: '' }, extra);
const DESIGN = { name: 'Axle', number: 'PN-1', thumbnail_url: '', revision: 'B', state: 'Released' };

/** Wait (a card's picture is asked for once the browser says the card is on screen, a little after it is drawn) until ``check()`` holds. */
async function until(check, what) {
  for (let n = 0; n < 80 && !check(); n++) await new Promise((resolve) => setTimeout(resolve, 25));
  assert.ok(check(), 'gave up waiting for ' + what);
}

test('the first screen says what the design is and lists the products it is used in, on two tabs', () => {
  const page = openUsage();
  const { $ } = page;
  assert.ok($('products-usage-body').querySelector('[role=status]'), 'grey blocks stand in for the cards while they are read');
  page.reply('products_design', { result: DESIGN });
  page.reply('products_usage', { result: { number: 'PN-1', variants_checked: true, primary: [productCard('Gearbox', 'PRD-1')], variants: [productCard('Pump', 'PRD-2', { rows: 2 })] } });
  assert.strictEqual($('products-usage-title').textContent, 'Axle');
  assert.deepStrictEqual([...$('products-design-meta').children].map((node) => node.textContent), ['PN-1', 'B', 'Released']);
  const tabs = [...$('products-usage-body').querySelectorAll('.pu-tabs .tab')];
  assert.deepStrictEqual(tabs.map((tab) => tab.textContent), ['Primary Components (1 of 1)', 'Variants (1 of 1)']);
  const panels = [...$('products-usage-body').querySelectorAll('.pu-panel')];
  assert.ok(tabs[0].getAttribute('aria-selected') === 'true' && !panels[0].hidden && panels[1].hidden, 'it opens on the tab that has cards');
  assert.match(panels[0].textContent, /Gearbox/);
  tabs[1].click();
  assert.ok(panels[0].hidden && !panels[1].hidden);
  assert.match(panels[1].textContent, /Pump[\s\S]*Held in 2 rows/);
});

test('a design that cannot be read says why in the head of the page, and the cards are still shown', () => {
  const page = openUsage();
  const { $ } = page;
  page.reply('products_design', { ok: false, message: 'Fusion Manage is not answering.' });
  page.reply('products_usage', { result: { number: 'PN-1', variants_checked: true, primary: [productCard('Gearbox', 'PRD-1')], variants: [] } });
  assert.strictEqual($('products-usage-title').textContent, 'Where this design is used', 'the plain title stands');
  assert.strictEqual($('products-design-meta').textContent, 'Could not read this design: Fusion Manage is not answering.');
  assert.ok($('products-design-meta').querySelector('.pu-bad'));
  assert.match($('products-usage-body').textContent, /Gearbox/);
});

test('a check that fails says so, and is never shown as not used', () => {
  const page = openUsage();
  const { $ } = page;
  page.reply('products_design', { result: DESIGN });
  assert.ok($('products-usage-recheck').disabled, 'Refresh waits for the check');
  page.reply('products_usage', { ok: false, message: 'Not signed in.' });
  assert.strictEqual($('products-usage-body').textContent, 'Could not check where this design is used: Not signed in.');
  assert.ok(!$('products-usage-recheck').disabled, 'and it can be tried again');
});

test('a design used nowhere says so, and says when the variants were not looked for', () => {
  const page = openUsage();
  page.reply('products_design', { result: DESIGN });
  page.reply('products_usage', { result: { number: 'PN-1', variants_checked: false, primary: [], variants: [] } });
  const said = page.$('products-usage-body').textContent;
  assert.match(said, /PN-1 is not the primary component or a variant of any product\./);
  assert.match(said, /The Variants column is not set up in Settings, so variants were not checked\./);
});

test('a design that is not published, or whose products the user may not see, is told so in place of the cards', () => {
  const unpublished = openUsage();
  unpublished.reply('products_usage', { result: { unpublished: true, message: 'Publish the design first.' } });
  assert.strictEqual(unpublished.$('products-usage-body').textContent, 'Publish the design first.');
  assert.ok(!unpublished.$('products-usage').hidden);
  const denied = openUsage();
  denied.reply('products_usage', { result: { denied: 'You may not view Portfolio Management.' } });
  assert.strictEqual(denied.$('products-usage-body').textContent, 'You may not view Portfolio Management.');
  assert.ok(denied.$('products-usage').hidden, 'the head says what the design is: not to someone who may not see the rest');
});

test('a picture of a card that cannot be read leaves the icon and says why on the card; Refresh asks again, and a picture that was read is kept', async () => {
  const page = openUsage();
  const { $ } = page;
  const used = { result: { number: 'PN-1', variants_checked: true, primary: [productCard('Gearbox', 'PRD-1', { picture: '/p/1' })], variants: [] } };
  const thumb = () => $('products-usage-body').querySelector('.pu-thumb');
  page.reply('products_usage', used);
  await until(() => page.asked('products_picture').length === 1, 'the picture to be asked for');
  page.reply('products_picture', { ok: false, message: 'No picture.' });
  assert.strictEqual(thumb().title, 'No picture.');
  assert.ok(thumb().querySelector('svg') && !thumb().querySelector('img') && !thumb().classList.contains('loading'));
  $('products-usage-recheck').click();
  page.reply('products_usage', used);
  await until(() => page.asked('products_picture').length === 2, 'the picture to be asked for again: a failure is not kept');
  page.reply('products_picture', { result: { image: 'data:image/png;base64,AAAA' } });
  assert.ok(thumb().querySelector('img'));
  $('products-usage-recheck').click();
  page.reply('products_usage', used);
  assert.ok(thumb().querySelector('img'), 'a picture that was read is drawn at once');
  assert.strictEqual(page.asked('products_picture').length, 2, 'and is not asked for again');
});

// ---- The question asked when the open design is assigned -----------------------------------------------------------------------

/** The page opened on where the design is used and taken to the list, which holds one product (P1). ``reply(action, result)`` answers the last
 *  request of that action as Python would, and ``asked(action)`` is what the page sent with it. ``beforeRows(page)`` answers what the page asked
 *  ahead of the rows: the columns of the view, which come first. ``views`` are the views to choose from (one, by default) and ``rows`` the answer
 *  for the rows (the one product, by default). */
function openList(beforeRows, views, rows) {
  const page = openUsage();
  page.$('products-usage-assign').click();
  page.reply('products_views', { result: { views: views || [{ id: 'v1', name: 'All products' }], can_create: true } });
  if (beforeRows) beforeRows(page);
  page.reply('products_rows', { result: rows || { columns: [{ id: 'TITLE', title: 'Title', kind: 'text' }], rows: [{ id: 'P1', cells: { TITLE: 'PRD-1 Gearbox' } }], total: 1, raw: 1 } });
  return page;
}

/** The list with the product chosen, and Assign Product pressed. ``info`` is what Python says the product holds (``products_inspect``). The dialog is
 *  open (or the design assigned at once) when this returns. */
function assignTo(info) {
  const page = openList();
  const { w, $ } = page;
  w.document.querySelector('#products-table tbody tr').click();   // choose the product
  assert.ok(!$('products-assign').disabled, 'Assign Product can be pressed once a product is chosen');
  $('products-assign').click();
  page.reply('products_inspect', { result: info });
  return page;
}

/** What Python says of a product and the design with item number PN-1 (revision B is the one to assign): ``extra`` changes it. */
const inspected = (extra) => Object.assign({
  product: 'PRD-1 Gearbox', number: 'PN-1', component: '/c/9', revision: 'B', title: 'Axle', link_column: 'COMP', columns: [],
  primary: { link: '/c/5', title: 'PN-9 - Other', revision: '', state: 'other' }, primary_state: 'other', rows: [],
}, extra);
const row = (id, revision, state) => ({ id: id, link: '/c/' + id, title: 'PN-1 - Axle', revision: revision, state: state, cells: {} });

test('a product that holds the design as its primary component offers neither card, and says why', () => {
  const primary = { link: '/c/9', title: 'PN-1 - Axle', revision: 'B', state: 'same' };
  const page = assignTo(inspected({ primary: primary, primary_state: 'same', rows: [row('r1', 'A', 'revision')] }));   // another revision of it is a variant too
  const { $, w } = page;
  assert.ok(!$('products-assign-modal').hidden, 'the question is shown');
  assert.ok($('products-assign-replace').disabled, 'Set Primary Component cannot be chosen');
  assert.ok($('products-assign-variant').disabled, 'nor can Add As Variant: the product would refuse it');
  assert.strictEqual($('products-assign-replace-sub').textContent, 'Already the primary component');
  assert.strictEqual($('products-assign-variant-sub').textContent, 'Already the primary component');
  assert.strictEqual($('products-assign-text').textContent, 'PN-1 is already the primary component of this product at this revision.');
  assert.strictEqual($('products-assign-variant').getAttribute('aria-checked'), 'false', 'nothing is chosen');
  assert.ok($('products-assign-confirm').disabled, 'so there is nothing to go on to');
  assert.ok($('products-assign-revisions').hidden, 'and no row to update, which would put the same component in the product twice');
  assert.strictEqual(w.document.activeElement, $('products-assign-cancel'), 'the way out has the focus');
  assert.strictEqual(page.asked('products_assign').length, 0, 'nothing is sent');
});

test('a product that holds the design as a variant only offers Set Primary Component', () => {
  const page = assignTo(inspected({ rows: [row('r1', 'B', 'same')] }));
  const { $ } = page;
  assert.ok(!$('products-assign-replace').disabled);
  assert.ok($('products-assign-variant').disabled);
  assert.strictEqual($('products-assign-variant-sub').textContent, 'Already a variant of this product');
  assert.strictEqual($('products-assign-text').textContent, 'The primary component is PN-9 - Other. Choose how to add PN-1.');
});

test('a product with another revision of the design as its primary offers both cards, and Add As Variant is chosen', () => {
  const primary = { link: '/c/8', title: 'PN-1 - Axle', revision: 'A', state: 'revision' };
  const page = assignTo(inspected({ primary: primary, primary_state: 'revision' }));
  const { $ } = page;
  assert.ok(!$('products-assign-replace').disabled && !$('products-assign-variant').disabled);
  assert.strictEqual($('products-assign-replace-sub').textContent, 'Change the primary component');
  assert.strictEqual($('products-assign-variant-sub').textContent, 'Add to the Variants grid');
  assert.strictEqual($('products-assign-variant').getAttribute('aria-checked'), 'true', 'the dialog opens on the one the product has most use for');
  $('products-assign-replace').click();
  $('products-assign-confirm').click();   // Next: the review
  assert.strictEqual($('products-assign-replace-note').textContent, 'PN-1 is the primary component at A. Replacing it changes the revision to B.');
});

test('another revision of the design in the Variants grid can still be updated to this one', () => {
  const page = assignTo(inspected({ rows: [row('r1', 'A', 'revision')] }));
  const { $ } = page;
  assert.ok(!$('products-assign-variant').disabled);
  assert.ok(!$('products-assign-revisions').hidden, 'the rows at another revision are listed under the cards');
  $('products-assign-revisions').querySelector('.pfa-rev-update').click();
  assert.ok($('products-assign-modal').hidden, 'the question closes');
  const sent = page.asked('products_assign');
  assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].mode, 'variant_update');
  assert.strictEqual(sent[0].row_id, 'r1');
  assert.strictEqual(sent[0].item, 'P1');
});

test('a variant with no column of the row to fill in is confirmed where it is chosen, so the button says Confirm', () => {
  const page = assignTo(inspected({}));   // the product holds another primary component: the question opens with Add As Variant chosen
  const { $ } = page;
  assert.strictEqual($('products-assign-confirm').textContent, 'Next', 'while the columns of the row are read a step may follow');
  page.reply('products_variant_form', { result: { fields: [] } });
  assert.strictEqual($('products-assign-confirm').textContent, 'Confirm', 'a grid with nothing to fill in has no step after the choice');
  $('products-assign-confirm').click();
  assert.deepStrictEqual(page.asked('products_assign').map((payload) => [payload.mode, payload.row]), [['variant', {}]]);
});

test('a product that holds nothing of the design is assigned at once, with no question', () => {
  const page = assignTo(inspected({ primary: null, primary_state: '' }));
  assert.ok(page.$('products-assign-modal').hidden);
  const sent = page.asked('products_assign');
  assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].mode, '');
});

test('a press on the backdrop of the question closes it; a click that ends there after a press inside the card does not', () => {
  const page = assignTo(inspected({}));
  const modal = page.$('products-assign-modal');
  assert.ok(!modal.hidden, 'the question is open');
  modal.dispatchEvent(new page.w.MouseEvent('click', { bubbles: true }));   // what a drag that selects text in the card and ends outside it leaves
  assert.ok(!modal.hidden, 'a click that ends on the backdrop does not close it');
  page.$('products-assign-card').dispatchEvent(new page.w.MouseEvent('mousedown', { bubbles: true }));
  assert.ok(!modal.hidden, 'a press inside the card is not one on the backdrop');
  modal.dispatchEvent(new page.w.MouseEvent('mousedown', { bubbles: true }));
  assert.ok(modal.hidden, 'a press on the backdrop closes it');
  assert.strictEqual(page.asked('products_assign').length, 0, 'and nothing is sent');
});

// ---- The form of a product -------------------------------------------------------------------------------------------------------

/** What Python says the form of the workspace is: one section, with a required Title. */
const FORM = { sections: [{ title: 'General', collapsed: false, matrices: [], fields: [
  { id: 'TITLE', title: 'Title', kind: 'text', required: true, description: '', options: [], lookup: '', max_length: 0, validators: [] }] }] };

const titleInput = (page) => page.w.document.querySelector('#products-form-body input');

/** Type ``text`` into the Title of the form, and press Save. */
function fillAndSave(page, text) {
  const input = titleInput(page);
  input.value = text;
  input.dispatchEvent(new page.w.Event('input', { bubbles: true }));
  page.$('products-form').dispatchEvent(new page.w.Event('submit', { cancelable: true }));
}

test('Create New Product draws the form of the workspace and sends what is filled in', () => {
  const page = openList();
  const { $ } = page;
  $('products-new').click();
  assert.ok(!$('products-formview').hidden, 'the form takes the place of the list');
  assert.strictEqual(page.asked('products_form').length, 1, 'the form is read from Fusion Manage each time it is opened');
  page.reply('products_form', { result: FORM });
  assert.ok(titleInput(page), 'the field of the workspace is drawn');
  fillAndSave(page, 'Gearbox');
  assert.deepStrictEqual(page.asked('products_create').map((payload) => payload.values), [{ TITLE: 'Gearbox' }]);
  page.reply('products_create', { result: { id: 'P9' } });
  assert.ok($('products-formview').hidden, 'the form closes once the product is made');
  assert.strictEqual(page.asked('products_rows').length, 2, 'and the list is read again, from the first page');
});

test('a form with a required field left empty is not sent', () => {
  const page = openList();
  page.$('products-new').click();
  page.reply('products_form', { result: FORM });
  page.$('products-form').dispatchEvent(new page.w.Event('submit', { cancelable: true }));
  assert.strictEqual(page.asked('products_create').length, 0, 'nothing is sent');
  assert.ok(page.$('products-form-error').textContent, 'the form says to fix the fields');
});

test('a press on the backdrop of the checklist closes it and leaves the form open', () => {
  const page = openList();
  page.$('products-new').click();
  page.reply('products_form', { result: FORM });
  page.$('products-checklist').click();
  const modal = page.$('products-checklist-modal');
  assert.ok(!modal.hidden, 'the checklist is open');
  modal.dispatchEvent(new page.w.MouseEvent('click', { bubbles: true }));
  assert.ok(!modal.hidden, 'a click that ends on the backdrop does not close it');
  page.$('products-checklist-body').dispatchEvent(new page.w.MouseEvent('mousedown', { bubbles: true }));
  assert.ok(!modal.hidden, 'a press inside the card is not one on the backdrop');
  modal.dispatchEvent(new page.w.MouseEvent('mousedown', { bubbles: true }));
  assert.ok(modal.hidden, 'a press on the backdrop closes it');
  assert.ok(!page.$('products-formview').hidden, 'and the form stays');
});

test('a product Fusion Manage does not accept keeps the form open and says what it did not accept', () => {
  const page = openList();
  page.$('products-new').click();
  page.reply('products_form', { result: FORM });
  fillAndSave(page, 'Gearbox');
  page.reply('products_create', { ok: false, message: 'Fusion Manage did not accept the product.', fields: { TITLE: 'Title is too long' } });
  assert.ok(!page.$('products-formview').hidden, 'the form stays, with what was typed');
  assert.strictEqual(page.$('products-form-error').textContent, 'Fusion Manage did not accept the product.');
  assert.match(page.$('products-form-body').textContent, /Title is too long/, 'and the field it names says why');
  assert.strictEqual(titleInput(page).value, 'Gearbox');
});

test('a form that cannot be read says why, and Cancel goes back to the list', () => {
  const page = openList();
  page.$('products-new').click();
  page.reply('products_form', { ok: false, message: 'Not allowed.' });
  assert.strictEqual(page.$('products-form-error').textContent, 'Not allowed.');
  page.$('products-form-cancel').click();
  assert.ok(page.$('products-formview').hidden);
  assert.ok(!page.w.document.querySelector('.products').hidden, 'the list is shown again');
});

test('Edit Product fills the form with what the product holds and sends an update for it', () => {
  const page = openList();
  page.w.document.querySelector('#products-table tbody tr').click();
  page.$('products-edit').click();
  page.reply('products_form', { result: FORM });
  page.reply('products_item', { result: { TITLE: 'Gearbox' } });
  assert.strictEqual(titleInput(page).value, 'Gearbox');
  fillAndSave(page, 'Gearbox 2');
  assert.deepStrictEqual(page.asked('products_update'), [{ token: page.asked('products_update')[0].token, item: 'P1', values: { TITLE: 'Gearbox 2' } }]);
  assert.strictEqual(page.asked('products_create').length, 0);
});

test('an answer for a form that has been closed is dropped', () => {
  const page = openList();
  page.$('products-new').click();
  page.$('products-form-cancel').click();
  page.reply('products_form', { result: FORM });
  assert.strictEqual(titleInput(page), null, 'nothing is drawn into the closed form');
});

// ---- The pictures of a list ---------------------------------------------------------------------------------------------------------

test('a picture of a row that cannot be read says why on its cell, and is asked for again when the rows are read again', async () => {
  const photos = { columns: [{ id: 'PHOTO', title: 'Photo', kind: 'image' }], rows: [{ id: 'P1', cells: { PHOTO: '1283' } }], total: 1, raw: 1 };
  const page = openList(null, null, photos);
  const cell = () => page.w.document.querySelector('#products-table tbody tr td:last-child');
  await until(() => page.asked('products_image').length === 1, 'the picture to be asked for');
  const { item, field, number } = page.asked('products_image')[0];
  assert.deepStrictEqual([item, field, number], ['P1', 'PHOTO', '1283']);
  page.reply('products_image', { ok: false, message: 'No picture.' });
  assert.strictEqual(cell().title, 'No picture.');
  assert.strictEqual(cell().querySelector('img'), null);
  page.$('products-refresh-view').click();
  page.reply('products_rows', { result: photos });
  await until(() => page.asked('products_image').length === 2, 'the picture to be asked for again: a failure is not kept');
  page.reply('products_image', { result: { image: 'data:image/png;base64,AAAA' } });
  assert.ok(cell().querySelector('img'));
  page.$('products-refresh-view').click();
  page.reply('products_rows', { result: photos });
  assert.ok(cell().querySelector('img'), 'a picture that was read is drawn at once');
  assert.strictEqual(page.asked('products_image').length, 2, 'and is not asked for again');
});

// ---- The panel of filters and columns and the pop-up of a column ------------------------------------------------------------------

/** A column of the view that can be filtered, as Python describes it (``products_columns``), and the same as a field of the workspace (``products_fields``). */
const COLUMN = { id: 'TITLE', key: 'TITLE', title: 'Title', multiple: true, filters: [{ id: 'contains', name: 'Contains', takes_value: true }], applied: { match: 'ALL', filters: [] } };

/** The list with the columns of its view and the fields of the workspace answered. */
function openFiltered(views) {
  return openList((page) => {
    page.reply('products_columns', { result: { columns: [COLUMN] } });
    page.reply('products_fields', { result: { fields: [Object.assign({ group: 'General' }, COLUMN)] } });
  }, views);
}

const pressEscape = (page) => page.w.document.body.dispatchEvent(new page.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
const openMenus = (page) => page.w.document.querySelectorAll('.pk-menu:not([hidden])').length;

test('Escape closes the panel of filters and columns', () => {
  const page = openFiltered();
  page.$('products-view-filter').click();
  assert.ok(!page.$('products-view-panel').hidden, 'the panel is open');
  pressEscape(page);
  assert.ok(page.$('products-view-panel').hidden, 'Escape puts it away');
});

test('Escape closes the pop-up of a column', () => {
  const page = openFiltered();
  page.w.document.querySelector('.products-th-filter').click();
  assert.ok(!page.$('products-filter-pop').hidden, 'the pop-up is open');
  pressEscape(page);
  assert.ok(page.$('products-filter-pop').hidden, 'Escape puts it away');
});

test('Escape closes an open drop-down of the pop-up first, and the pop-up on the next press', () => {
  const page = openFiltered();
  page.w.document.querySelector('.products-th-filter').click();
  page.w.document.querySelector('#products-filter-pop .pfl-type .pk-btn').click();
  assert.strictEqual(openMenus(page), 1, 'the list of filters is open');
  pressEscape(page);
  assert.strictEqual(openMenus(page), 0, 'Escape closes the list');
  assert.ok(!page.$('products-filter-pop').hidden, 'and only the list: the pop-up stays');
  pressEscape(page);
  assert.ok(page.$('products-filter-pop').hidden, 'the next Escape closes the pop-up');
});

test('Escape with nothing of the filters open is left to the page', () => {
  const page = openFiltered();
  page.$('products-new').click();
  assert.ok(!page.$('products-formview').hidden, 'the form is open');
  pressEscape(page);
  assert.ok(page.$('products-formview').hidden, 'Escape reaches the page, which puts the form away');
});

test('choosing another view puts the panel away, so its Save cannot write the columns of one view into another', () => {
  const page = openFiltered([{ id: 'v1', name: 'All products' }, { id: 'v2', name: 'Drafts' }]);
  const doc = page.w.document;
  page.$('products-view-filter').click();
  assert.ok(!page.$('products-view-panel').hidden, 'the panel is open');
  doc.querySelector('#products-view .pk-btn').click();   // from the keyboard: the list of views opens with no press outside the panel
  Array.from(doc.querySelectorAll('#products-view .pk-item:not(.pk-footer)')).find((item) => item.textContent === 'Drafts').click();
  assert.strictEqual(page.asked('products_columns').pop().view, 'v2', 'the other view is read');
  assert.ok(page.$('products-view-panel').hidden, 'and the panel, which is of the first, is put away');
});

test('fields that cannot be read put the panel away and say why, and it reads them again when it is opened again', () => {
  const page = openList((p) => p.reply('products_columns', { result: { columns: [COLUMN] } }));
  page.reply('products_fields', { ok: false, message: 'Not allowed.' });   // read ahead, as the columns came in
  assert.match(page.$('products-error').textContent, /Not allowed\./);
  page.$('products-view-filter').click();
  assert.ok(!page.$('products-view-panel').hidden, 'the panel is open while the fields are read');
  assert.strictEqual(page.asked('products_fields').length, 2, 'they are asked for again');
  page.reply('products_fields', { ok: false, message: 'Not allowed.' });
  assert.ok(page.$('products-view-panel').hidden, 'a panel that cannot be filled is not left reading for ever');
});

test('columns that cannot be read say why and leave Filters and Columns disabled, and the rows are still drawn', () => {
  const page = openList((p) => p.reply('products_columns', { ok: false, message: 'Fusion Manage described the view in a form this add-in does not read.' }));
  assert.match(page.$('products-error').textContent, /in a form this add-in does not read/);
  assert.ok(page.$('products-view-filter').disabled && page.$('products-view-columns').disabled, 'with no columns there is nothing to filter or to show');
  assert.match(page.w.document.querySelector('#products-table tbody').textContent, /PRD-1 Gearbox/, 'the rows are drawn all the same');
});

test('Save in the pop-up of a column sends the filters of that column and no columns, and the list is read again', () => {
  const page = openFiltered();
  const doc = page.w.document;
  doc.querySelector('.products-th-filter').click();
  doc.querySelector('#products-filter-pop .pfl-type .pk-btn').click();
  Array.from(doc.querySelectorAll('#products-filter-pop .pfl-type .pk-item')).find((item) => item.textContent === 'Contains').click();
  const value = doc.querySelector('#products-filter-pop input.form-input');
  value.value = 'abc';
  value.dispatchEvent(new page.w.Event('input', { bubbles: true }));
  page.$('products-filter-save').click();
  const sent = page.asked('products_filter');
  assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].view, 'v1');
  assert.deepStrictEqual(sent[0].changes, [{ column: 'TITLE', match: 'ALL', filters: [{ type: 'contains', value: 'abc' }] }]);
  assert.ok(!sent[0].columns, 'the columns of the view are left as they are');
  page.reply('products_filter', { result: { columns: [COLUMN] } });
  assert.strictEqual(page.asked('products_rows').length, 2, 'the rows are read again, with the filter');
});

// ---- The dialog that makes a view ----------------------------------------------------------------------------------------------------

/** The list with the dialog that makes a view open and its fields asked for (not yet answered). */
function openNewView() {
  const page = openList();
  const doc = page.w.document;
  doc.querySelector('#products-view .pk-btn').click();
  doc.querySelector('#products-view .pk-footer').click();
  assert.ok(!page.$('products-newview-modal').hidden, 'the dialog is open');
  return page;
}

test('a new view whose fields cannot be read says why, offers nothing to choose and cannot be made', () => {
  const page = openNewView();
  page.reply('products_fields', { ok: false, message: 'Not allowed.' });
  assert.match(page.$('products-newview-error').textContent, /Not allowed\./);
  assert.strictEqual(page.$('products-newview-list').textContent, '', 'the list does not say that every field is chosen: none was read');
  assert.strictEqual(page.$('products-newview-chosen').textContent, '');
  assert.ok(page.$('products-newview-create').disabled);
});

test('a press on the backdrop closes the dialog; a click that ends there after a press inside the card does not', () => {
  const page = openNewView();
  const modal = page.$('products-newview-modal');
  modal.dispatchEvent(new page.w.MouseEvent('click', { bubbles: true }));   // what a drag that selects text in the card and ends outside it leaves
  assert.ok(!modal.hidden, 'the dialog stays: the press was inside it');
  modal.dispatchEvent(new page.w.MouseEvent('mousedown', { bubbles: true }));
  assert.ok(modal.hidden, 'a press on the backdrop closes it');
});

// ---- The drag of a row of a list ----------------------------------------------------------------------------------------------------

test('a drag whose grip leaves the page ends there: the list is not left marked as being sorted, and the timer that scrolls it stops', async () => {
  const page = openWindow(/\/(product-views|products-page)\.js$/);
  const { w } = page;
  const list = w.document.createElement('ul');
  list.innerHTML = '<li class="r"><span class="grip"></span></li><li class="r"></li>';
  w.document.body.appendChild(list);
  const row = list.querySelector('.r');
  const grip = row.querySelector('.grip');
  grip.setPointerCapture = () => {};   // no pointer is really down in this page
  let timer = 0;
  const cleared = [];
  const setTimer = w.setInterval.bind(w);
  const clearTimer = w.clearInterval.bind(w);
  w.setInterval = (fn, ms) => (timer = setTimer(fn, ms));
  w.clearInterval = (id) => { cleared.push(id); clearTimer(id); };
  const drops = [];
  w.MfgUi.sortable.start({ button: 0, preventDefault() {}, pointerId: 1, currentTarget: grip, clientY: 5 },
    { row: row, list: list, rowSelector: '.r', onDrop: (from, to) => drops.push([from, to]) });
  assert.ok(list.classList.contains('sort-active'), 'the drag has begun');
  grip.remove();   // the list is drawn again under the drag
  await until(() => cleared.includes(timer), 'the timer that scrolls the list to stop');
  assert.ok(!list.classList.contains('sort-active'), 'the list is not left marked as being sorted');
  assert.deepStrictEqual(drops, [], 'and nothing was dropped');
});

// ---- The two windows: View Product Portfolio and Browse Product Portfolio, a palette each, made from this page -----------------------------

/** The page signed in, its host not having said yet which window it is. ``told(mode)`` is the host's answer, ``asked(action)`` what the page sent for
 *  ``action`` and ``tokens()`` the tokens of its requests. */
function openSigned() {
  const page = openWindow(null);
  page.asked = (action) => page.sent.filter(([a]) => a === action).map(([, payload]) => payload);
  page.tokens = () => page.sent.map(([, payload]) => payload.token).filter(Boolean);
  page.signIn = () => {
    page.$('view-app').hidden = false;   // what the sign-in shows, once there is one
    page.authChanged(true);
  };
  page.told = (mode) => page.handlers.palette_context({ ok: true, result: { mode: mode } });   // what the host answers
  return page;
}

test('the page asks its host which window it is once the sign-in is known, and reads nothing until it is told', () => {
  const page = openSigned();
  assert.strictEqual(page.asked('palette_context').length, 0, 'nothing is asked before the sign-in is known');
  page.signIn();
  assert.strictEqual(page.asked('palette_context').length, 1);
  assert.deepStrictEqual(page.sent.map(([action]) => action).filter((action) => action.startsWith('products_')), [], 'and nothing is read before it is told');
});

test('the Browse window opens on the list of products and has no design to assign', () => {
  const page = openSigned();
  page.signIn();
  page.told('browse');
  assert.strictEqual(page.asked('products_views').length, 1, 'the list is read');
  assert.ok(!page.$('products-listview').hidden && page.$('products-usageview').hidden, 'the list is shown, and where a design is used is not');
  ['products-back', 'products-edit', 'products-assign'].forEach((id) => assert.ok(page.$(id).hidden, id + ' is for a design'));
  assert.ok(!page.$('products-details').hidden, 'a product can have its details shown');
});

test('the View window opens on where the open design is used', () => {
  const page = openSigned();
  page.signIn();
  page.told('usage');
  assert.ok(!page.$('products-usageview').hidden && page.$('products-listview').hidden, 'where the design is used is shown, and the list is not');
  assert.ok(page.$('products-details').hidden, 'a window for a design has no details button');
  assert.ok(page.asked('products_usage').length + page.asked('products_design').length > 0, 'Python is asked about the open design');
});

test('a window shown again asks again which it is, and starts over', () => {
  const page = openSigned();
  page.signIn();
  page.told('browse');
  page.handlers.palette_opened({});
  assert.strictEqual(page.asked('palette_context').length, 2, 'it asks again');
  page.told('browse');
  assert.ok(!page.$('products-listview').hidden, 'the list is shown again');
});

test('a window shown before the sign-in is known does not ask yet', () => {
  const page = openSigned();
  page.handlers.palette_opened({});
  assert.strictEqual(page.asked('palette_context').length, 0);
});

test('the two windows make their request tokens apart, so an answer is never read as the other window\'s', () => {
  const view = openSigned();
  const browse = openSigned();
  view.signIn();
  browse.signIn();
  view.told('usage');
  browse.told('browse');
  const [mine, theirs] = [view.tokens(), browse.tokens()];
  assert.ok(mine.length > 0 && theirs.length > 0, 'both asked for something');
  assert.deepStrictEqual(mine.filter((token) => theirs.includes(token)), [], 'no token is made by both');
  assert.ok(mine.every((token) => /^v\d+$/.test(token)), 'the View window\'s are v1, v2...: ' + mine.join(', '));
  assert.ok(theirs.every((token) => /^b\d+$/.test(token)), 'the Browse window\'s are b1, b2...: ' + theirs.join(', '));
});
