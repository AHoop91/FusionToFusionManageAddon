/**
 * The form of a product, to make a new one (``products_create``) or to change one (``products_update``). It is the workspace's own: its sections and
 * fields are read from Fusion Manage each time it is opened (``products_form``), so a change to the workspace shows at once, and laid out as the
 * Item panel lays out an item: a bar for each section, a label and its control on each line, and the grids of fields as grids. The controls are
 * the shared ones (``ns.formControls``); this file lays them out and keeps what is the form's own: the filters above it, the footer that checks it
 * live, the checklist behind the footer, and the save.
 *
 * The page lends what it shares (``host``: ``ask`` and ``failure`` for requests, ``setAlert`` for an error line, ``fc`` the form controls,
 * ``show(screen)`` to put the form or the list in front, and ``saved(id, changed)`` for when Fusion Manage has the product) and opens the form
 * with ``ns.productForm.init(host).open(itemId)``.
 * Layer: UI.
 */
(function (ns) {
  'use strict';

  const $ = ns.$;
  const el = ns.el;
  const t = ns.i18n.t;

  const FORM_DEBOUNCE_MS = 150;   // the form's filters and its footer look again once the typing has paused

  let host = null;   // what the page lends: see ``init``
  let fc = null;     // the form controls the page made

  /** ``fn`` run once ``ms`` after the last call. */
  function debounced(fn, ms) {
    let timer = 0;
    return function () { clearTimeout(timer); timer = setTimeout(fn, ms); };
  }

  const MIN_MATRIX_COLUMN_PX = 150;   // a grid column is never squeezed below this: a narrow panel scrolls the grid sideways
  const LABEL_COLUMN_WIDTH = '160px';

  let formParts = [];    // [{card, rows: [record], grids: [{wrap, records}]}]: what the filters of the form show and hide
  let editing = '';      // the id of the product the form changes ('' while it makes a new one)
  let opened = 0;        // counts the openings of the form, so an answer for one that has been closed is let go

  function formShown() { return !$('products-formview').hidden; }

  function formError(message) { host.setAlert('products-form-error', message); }

  /** Does the field pass the filters above the form (``filters``: ``{text, required}``)? */
  function fieldShown(record, filters) {
    if (filters.text && record.title.toLowerCase().indexOf(filters.text) < 0) return false;
    return !filters.required || !!record.required;
  }

  /** Show the fields that pass the filters, and the sections and grids that still have one. */
  function applyFormFilters() {
    const filters = { text: $('products-fields-search').value.trim().toLowerCase(), required: $('products-fields-required').checked };
    let any = false;
    formParts.forEach(function (part) {
      let shown = 0;
      part.rows.forEach(function (record) {
        const on = fieldShown(record, filters);
        record.wrap.classList.toggle('pf-filtered', !on);
        if (on) shown++;
      });
      part.grids.forEach(function (grid) {
        const on = grid.records.some(function (record) { return fieldShown(record, filters); });
        grid.wrap.classList.toggle('pf-filtered', !on);
        if (on) shown++;
      });
      part.card.classList.toggle('pf-filtered', !shown);
      if (shown) any = true;
    });
    $('products-fields-none').hidden = any || !fc.fields.length;
  }

  function resetFormFilters() {
    $('products-fields-search').value = '';
    $('products-fields-required').checked = false;
  }

  // ---- Footer: the form checked live -------------------------------------------------------

  let sending = false;

  /** Show the form's state in the footer, and let Save be pressed only when nothing is left to fix. */
  function refreshFooter() {
    const footer = $('products-footer');
    const text = $('products-footer-text');
    if (!fc.fields.length) {
      footer.dataset.state = 'loading';
      text.textContent = formShown() && !$('products-form-body').querySelector('.form-empty') ? t('products.footer_loading') : '';
      $('products-create').disabled = true;
      return;
    }
    const now = fc.readiness();
    footer.dataset.state = now.open ? 'issues' : 'ready';
    text.textContent = now.open ? t('products.footer_issues', { n: now.open })
      : t('products.footer_ready');
    $('products-create').disabled = sending || now.open > 0;
    if (!$('products-checklist-modal').hidden) paintChecklist(now);
  }

  const scheduleFormFilters = debounced(applyFormFilters, FORM_DEBOUNCE_MS);
  const scheduleFooter = debounced(refreshFooter, FORM_DEBOUNCE_MS);   // after the control has taken the change, and the typing has paused

  /** Take the person to a field and say what is wrong with it. */
  function goTo(record, keepMessage) {
    if (!keepMessage) fc.showState(record);
    const target = record.input.control || record.input.querySelector('input, textarea, button, select') || record.input;
    target.focus();
    target.scrollIntoView({ block: 'center' });
  }

  function checklistGroup(title, items) {
    const group = el('section', 'pf-check-group');
    group.appendChild(el('h3', '', title));
    items.forEach(function (item) { group.appendChild(item); });
    return group;
  }

  function checklistItem(record, mark, text, jump) {
    const item = el(jump ? 'button' : 'div', 'pf-check-item ' + mark);
    if (jump) {
      item.type = 'button';
      item.addEventListener('click', function () { closeChecklist(); goTo(record); });
    }
    item.appendChild(el('span', 'pf-check-mark', mark === 'done' ? '✓' : '!'));
    const words = el('span', 'pf-check-text');
    words.appendChild(el('b', '', record.title));
    if (text) words.appendChild(el('span', '', text));
    item.appendChild(words);
    return item;
  }

  /** The list behind the footer: every required field, everything entered that is not right, and what Fusion Manage checks for itself. */
  function paintChecklist(now) {
    const body = $('products-checklist-body');
    body.textContent = '';
    const done = now.needed.filter(function (n) { return n.done; }).length;
    body.appendChild(checklistGroup(t('products.check_required', { done: done, total: now.needed.length }),
      now.needed.length ? now.needed.map(function (n) { return checklistItem(n.field, n.done ? 'done' : 'bad', '', !n.done); })
        : [el('p', 'muted', t('products.check_required_none'))]));
    body.appendChild(checklistGroup(t('products.check_attention', { n: now.problems.length }),
      now.problems.length ? now.problems.map(function (p) { return checklistItem(p.field, 'bad', p.message, true); })
        : [el('p', 'muted', t('products.check_attention_none'))]));
  }

  function openChecklist() {
    $('products-checklist-modal').hidden = false;
    paintChecklist(fc.readiness());
    $('products-checklist-close').focus();
  }

  function closeChecklist() { $('products-checklist-modal').hidden = true; }

  /** Saving: three bouncing balls over the form until Fusion Manage answers. */
  function setSending(on) {
    sending = on;
    $('products-sending').hidden = !on;
    $('products-form').setAttribute('aria-busy', String(on));
    $('products-form-cancel').disabled = on;
    refreshFooter();
  }

  function matrixTable(matrix, records) {
    const table = el('table', 'item-matrix');
    const cols = el('colgroup');
    for (let i = 0; i <= matrix.columns.length; i++) {   // the first is the column of row labels, a little wider
      const col = el('col');
      if (i === 0) col.style.width = LABEL_COLUMN_WIDTH;
      cols.appendChild(col);
    }
    table.appendChild(cols);
    table.style.minWidth = ((matrix.columns.length + 1) * MIN_MATRIX_COLUMN_PX) + 'px';
    const head = el('tr');
    head.appendChild(el('th'));
    matrix.columns.forEach(function (c) {
      const th = el('th', '', c);
      th.title = c;
      head.appendChild(th);
    });
    table.appendChild(head);
    matrix.rows.forEach(function (row, i) {
      const tr = el('tr');
      tr.appendChild(el('td', 'item-matrix-label', matrix.labels[i]));
      row.forEach(function (field) {
        const td = el('td', 'form-cell');
        if (field && field.kind === 'auto') {
          td.appendChild(fc.autoBox(field));
        } else if (field) {
          const record = fc.addField(field, td);
          records.push(record);
          td.appendChild(record.input);
          td.appendChild(record.error);
          if (field.required) td.title = field.title + ' *';
        }
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    const wrap = el('div', 'item-matrix-wrap');   // a wide grid scrolls sideways
    wrap.appendChild(table);
    return wrap;
  }

  function clearFormBody() {
    const body = $('products-form-body');
    body.textContent = '';
    body.classList.remove('loading');
  }

  function paintForm(form) {
    clearFormBody();
    const body = $('products-form-body');
    fc.reset();
    formParts = [];
    form.sections.forEach(function (section, index) {
      const content = el('div');
      const part = { card: null, rows: [], grids: [] };
      formParts.push(part);
      section.fields.forEach(function (field) {
        const line = fc.fieldLine(field);
        if (field.kind === 'auto' || field.kind === 'info') {   // not editable, but the filters still apply to it
          if (field.kind === 'auto') line.value.appendChild(fc.autoBox(field));
          part.rows.push({ title: field.title, required: false, wrap: line.row });
        } else {
          const record = fc.addField(field, line.row);
          part.rows.push(record);
          fc.fillLine(line, record);
        }
        line.row.appendChild(field.description ? fc.infoIcon(field.description) : el('span'));
        content.appendChild(line.row);
      });
      section.matrices.forEach(function (matrix) {
        const records = [];
        const wrap = matrixTable(matrix, records);
        part.grids.push({ wrap: wrap, records: records });
        content.appendChild(wrap);
      });
      // as the workspace has it: a section it holds folded starts folded
      part.card = ns.section.make(section.title + ' (' + (index + 1) + ' of ' + form.sections.length + ')', content, { folded: section.collapsed });
      body.appendChild(part.card);
    });
    if (!fc.fields.length) body.appendChild(el('p', 'form-empty', t('products.form_empty')));
    applyFormFilters();
    refreshFooter();
  }

  function showLoading() {
    const body = $('products-form-body');
    body.textContent = '';
    body.classList.add('loading');   // the balls are in the middle of the page, not at the top
    const loader = el('div', 'loader form-loader');
    loader.appendChild(ns.balls(t('products.loading_form')));
    loader.appendChild(el('p', 'muted', t('products.loading_form')));
    body.appendChild(loader);
  }

  /** Open the form: for a new product, or (with ``itemId``) for changing that one, filled with what it holds. */
  function openForm(itemId) {
    resetFormFilters();
    editing = itemId;
    const mine = ++opened;
    $('products-form-title').textContent = editing ? t('products.form_edit_title') : t('products.form_title');
    host.show('form');
    formError('');
    showLoading();
    refreshFooter();
    let form = null;
    let values = null;
    let failed = false;
    function arrived() {
      if (failed || mine !== opened || !form || (editing && !values)) return;
      paintForm(form);
      if (values) fc.fields.forEach(function (f) { if (f.id in values) fc.setFieldValue(f, values[f.id], function () { return mine === opened; }); });
      refreshFooter();
      const first = fc.fields.find(function (f) { return fc.aimable(f.kind, f.input) || f.kind === 'select'; });
      if (first) (first.input.control || first.input).focus();
    }
    function failedWith(answer) {
      if (failed || mine !== opened) return;
      failed = true;
      clearFormBody();
      formError(host.failure(answer));
    }
    host.ask('products_form', {}, function (answer) {
      if (!answer.ok) { failedWith(answer); return; }
      form = answer.result;
      arrived();
    });
    if (editing) {
      host.ask('products_item', { item: editing }, function (answer) {
        if (!answer.ok) { failedWith(answer); return; }
        values = answer.result;
        arrived();
      });
    }
  }

  function closeForm() {
    opened++;
    editing = '';
    host.show('list');
    clearFormBody();
    fc.reset();
    formParts = [];
    closeChecklist();
    refreshFooter();
  }

  /** Fusion Manage did not accept the product: what it said of the form, and under each field it named what it said of that. */
  function refused(answer) {
    formError(host.failure(answer));
    const first = fc.showRefusals(answer.fields);
    if (first) goTo(first, true);
  }

  function create(event) {
    event.preventDefault();
    formError('');
    const checked = fc.collect();
    const first = checked.first;
    const values = checked.values;
    if (first) {
      formError(t('products.fix_fields'));
      goTo(first);
      return;
    }
    if (sending) return;
    setSending(true);
    const changing = editing;
    host.ask(changing ? 'products_update' : 'products_create', changing ? { item: changing, values: values } : { values: values }, function (answer) {
      setSending(false);
      if (!answer.ok) { refused(answer); return; }
      closeForm();
      host.saved(answer.result.id, !!changing);
    });
  }

  /** Put away what is in front of the form (Escape): the checklist, else the form. Says whether the form was in front. Nothing is put away
   *  while a save is on its way. */
  function closeFront() {
    if (sending) return true;
    if (!$('products-checklist-modal').hidden) { closeChecklist(); return true; }
    if (formShown()) { closeForm(); return true; }
    return false;
  }

  /** Wire the form to the page. Returns ``{open, closeFront}``: ``open(itemId)`` shows the form of a new product, or of the product ``itemId``. */
  function init(lent) {
    host = lent;
    fc = lent.fc;
    ['search', 'required'].forEach(function (name) { $('products-fields-' + name).addEventListener('input', scheduleFormFilters); });
    $('products-form-cancel').addEventListener('click', closeForm);
    $('products-form').addEventListener('submit', create);
    ['input', 'change', 'click'].forEach(function (name) { $('products-form').addEventListener(name, scheduleFooter); });
    $('products-checklist').addEventListener('click', openChecklist);
    $('products-checklist-close').addEventListener('click', closeChecklist);
    $('products-checklist-modal').addEventListener('mousedown', function (event) { if (event.target === event.currentTarget) closeChecklist(); });
    return { open: openForm, closeFront: closeFront };
  }

  ns.productForm = { init: init };
})(window.MfgUi);
