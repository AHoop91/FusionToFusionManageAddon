/**
 * The question asked when the open design is assigned to a product. Assign Product first looks at what the product holds (``products_inspect``):
 * a product that holds nothing of the design is assigned at once. Otherwise the person is asked, in steps, what to do: Set Primary Component
 * (``replace``: a review of the change and, when the primary component it replaces is to be kept, the details of its row), Add As Variant
 * (``variant``: the details of the row for the Variants grid), or, for a row that holds another revision of the design, update that row
 * (``variant_update``).
 *
 * The page lends what it shares (``host``: ``ask`` and ``failure`` for requests, ``showError`` for its error line, ``fc`` the form controls,
 * ``selected()`` the id of the product chosen, ``refresh()`` to let its buttons be pressed or not, and ``assigned()`` for when the design has
 * been assigned). ``init`` wires the Assign Product button, which starts the question: the page owns the button's ``disabled`` and ``hidden``,
 * this module its text while a request is in flight.
 * Layer: UI.
 */
(function (ns) {
  'use strict';

  const $ = ns.$;
  const el = ns.el;
  const t = ns.i18n.t;
  const blank = ns.validators.blank;

  const CHECK = 'M5 12.5l4.5 4.5L19 7.5';   // the tick in a step that is done
  const ASSIGNING_DELAY_MS = 250;   // an assign that is done sooner shows no dialog, so it does not flash

  let host = null;           // what the page lends: see ``init``
  let fc = null;             // the form controls the page made
  let assigning = false;     // the open design is being assigned to the chosen product
  let assigningTimer = 0;
  let assignChoice = '';     // 'replace', 'variant', or '' while nothing is chosen
  let assignStep = 'choose'; // where the person is in the question: choose, review (Replace) or details (the new row)
  let assignInfo = null;     // what the product holds of components, and how the design stands to it (``products_inspect``)
  let assignAsk = 0;         // numbers the times the question is asked, so an answer for an earlier one is dropped
  let variantSpecs = null;   // the columns of the Variants grid to fill in, once read
  let variantRecords = null; // the controls for them in the question: null until they are there

  /** ``checking``: the first request, that looks at what the product holds; after a choice it is the update that is named. */
  function setAssigning(on, checking) {
    assigning = on;
    clearTimeout(assigningTimer);
    $('products-assigning-title').textContent = checking ? t('products.checking_title') : t('products.assigning_title');
    $('products-assigning-text').textContent = checking ? t('products.checking_text') : t('products.assigning_text');
    if (on) assigningTimer = setTimeout(function () { $('products-assigning').hidden = false; }, ASSIGNING_DELAY_MS);
    else $('products-assigning').hidden = true;
    $('products-assign').textContent = on ? t('products.assigning') : t('products.assign');
    host.refresh();
  }

  function closeAssignAsk() { $('products-assign-modal').hidden = true; assignAsk++; }

  /** Close the question when it is open (Escape); says whether it was. */
  function closeFront() {
    if ($('products-assign-modal').hidden) return false;
    closeAssignAsk();
    return true;
  }

  /** Press Assign Product: look at what the product holds, then assign at once when nothing is in the way, else ask what to do. */
  function startAssign() {
    host.showError('');
    setAssigning(true, true);
    host.ask('products_inspect', { item: host.selected() }, function (answer) {
      setAssigning(false);
      if (!answer.ok) { host.showError(host.failure(answer)); return; }
      const info = answer.result;
      if (!info.primary && !info.rows.some(function (r) { return r.state !== 'other'; })) { send(''); return; }
      openAssign(info);
    });
  }

  function setCard(id, off, sub) {
    $(id).disabled = off;
    $(id + '-sub').textContent = sub;
  }

  /** A component with its revision: ``PN-1 - Axle`` and a badge. */
  function revisionBadge(badge, label) {
    badge.textContent = label || '';
    badge.hidden = !label;
  }

  /** What the texts of the question fill in: the design's number, and the primary component the product has. */
  function namesOf(info) {
    return { number: info.number, current: info.primary ? info.primary.title : '' };
  }

  function openAssign(info) {
    assignInfo = info;
    assignAsk++;
    variantRecords = null;
    const product = info.product || t('products.assign_this_product');
    const names = namesOf(info);
    $('products-assign-title').textContent = t('products.assign_title_open', { product: product, number: info.number });
    const primarySame = info.primary_state === 'same';
    const variantSame = info.rows.some(function (r) { return r.state === 'same'; });
    // A product that holds the revision as its primary refuses it as a variant too (``same``): neither card can be chosen then
    setCard('products-assign-replace', primarySame, primarySame ? t('products.assign_card_primary_same') : t('products.assign_replace_sub'));
    setCard('products-assign-variant', primarySame || variantSame,
      primarySame ? t('products.assign_card_primary_same') : variantSame ? t('products.assign_card_variant_same') : t('products.assign_variant_sub'));
    paintReplacePane(info);
    paintRevisions(info, names);
    $('products-assign-keep-row').hidden = $('products-assign-options-title').hidden = !info.primary || info.primary_state !== 'other';
    $('products-assign-keep').checked = true;
    $('products-assign-keep-text').textContent = t('products.assign_keep', names);
    $('products-assign-fields-list').textContent = '';
    $('products-assign-fields-note').hidden = true;
    markChoice('');
    goStep('choose');
    loadVariantFields();
    $('products-assign-modal').hidden = false;
    const first = info.primary ? 'variant' : 'replace';   // a product with a primary gets a variant; one without gets its primary
    if (!$('products-assign-' + first).disabled) { chooseAssign(first); $('products-assign-' + first).focus(); }
    else if (primarySame) $('products-assign-cancel').focus();   // nothing to choose: the way out
  }

  /** The right-hand pane of Replace: the primary component the product has, and what takes its place. */
  function paintReplacePane(info) {
    const p = info.primary;
    $('products-assign-cur-name').textContent = p ? p.title : t('products.assign_no_primary');
    revisionBadge($('products-assign-cur-rev'), p ? p.revision : '');
    $('products-assign-new-name').textContent = info.title || info.number;
    revisionBadge($('products-assign-new-rev'), info.revision);
    const note = $('products-assign-replace-note');   // nothing is said of a plain change: the two lines show it
    note.textContent = info.primary_state === 'revision'
      ? t('products.assign_revision_note', { number: info.number, have: (p.revision || p.title), want: (info.revision || info.title) })
      : '';
    note.hidden = !note.textContent;
  }

  /** What is under the cards when the design is added as a variant and another revision of it is one already: each, with the way to update it. */
  function paintRevisions(info, names) {
    const box = $('products-assign-revisions');
    box.textContent = '';
    const others = info.rows.filter(function (r) { return r.state === 'revision'; });
    box.dataset.has = others.length ? '1' : '';
    if (!others.length) return;
    box.appendChild(el('p', 'pfa-note', t('products.assign_variant_revision_note', names)));
    others.forEach(function (r) {
      const line = el('div', 'pfa-rev');
      line.appendChild(el('span', 'pfa-rev-name', r.title));
      line.appendChild(el('span', 'pfa-badge warn', t('products.assign_state_revision')));
      const update = el('button', 'btn btn-secondary pfa-rev-update', t('products.assign_update_revision', { revision: info.revision || info.title }));
      update.type = 'button';
      update.addEventListener('click', function () { closeAssignAsk(); send('variant_update', {}, r.id); });
      line.appendChild(update);
      box.appendChild(line);
    });
  }

  function markChoice(which) {
    assignChoice = which;
    $('products-assign-replace').setAttribute('aria-checked', String(which === 'replace'));
    $('products-assign-variant').setAttribute('aria-checked', String(which === 'variant'));
  }

  /** Mark one of the two cards as chosen (the person goes on with Next). */
  function chooseAssign(which) {
    markChoice(which);
    syncAssign();
  }

  /** Whether a row is to be added to the Variants grid with this choice: the design as a variant, or the one replaced kept as a variant. */
  function addsRow() {
    return assignChoice === 'variant' || (assignChoice === 'replace' && !$('products-assign-keep-row').hidden && $('products-assign-keep').checked);
  }

  /** The steps of the question for the choice made: setting the primary is reviewed; a row added to the Variants grid has details to fill in. */
  function stepsOf() {
    if (!assignChoice) return ['choose'];
    const details = addsRow() && (variantRecords === null || variantRecords.length > 0) ? ['details'] : [];
    return (assignChoice === 'replace' ? ['choose', 'review'] : ['choose']).concat(details);
  }

  /** What is said above the cards: that the product holds the design as its primary already (neither card can be chosen then), else how to add it. */
  function chooseLead(info) {
    const names = namesOf(info);
    if (info.primary_state === 'same') return t('products.assign_same_note', names);
    return info.primary ? t('products.assign_lead', names) : t('products.assign_lead_open', names);
  }

  /** Show one step: its part of the dialog, and what is said above it. */
  function goStep(step) {
    assignStep = step;
    $('products-assign-card').dataset.step = step;
    $('products-assign-choices').hidden = step !== 'choose';
    $('products-assign-panel').hidden = step === 'choose';
    $('products-assign-pane-replace').hidden = step !== 'review';
    $('products-assign-fields').hidden = step !== 'details';
    $('products-assign-text').textContent = step === 'review' ? t('products.assign_lead_review')
      : step === 'details' ? t('products.assign_lead_details')
      : chooseLead(assignInfo);
    syncAssign();
  }

  function nextAssign() {
    if ($('products-assign-confirm').disabled) return;
    const steps = stepsOf();
    const at = steps.indexOf(assignStep);
    if (at < steps.length - 1) goStep(steps[at + 1]); else confirmAssign();
  }

  function backAssign() {
    const steps = stepsOf();
    const at = steps.indexOf(assignStep);
    if (at > 0) goStep(steps[at - 1]);
  }

  /** A grid has no other field of the form to check a column against. */
  function noOtherField() { return null; }

  /** Show the columns of the Variants grid to fill in, in the question. */
  function paintVariantFields(specs) {
    const list = $('products-assign-fields-list');
    list.textContent = '';
    const records = [];
    specs.forEach(function (field) {
      if (field.kind === 'auto' || field.kind === 'info') return;
      const line = fc.fieldLine(field);
      const record = fc.makeRecord(field, line.row, noOtherField);
      fc.fillLine(line, record);
      if (field.description) line.label.appendChild(fc.infoIcon(field.description));   // what the column is for, beside its name
      fc.watchFocus(record);
      list.appendChild(line.row);
      records.push(record);
    });
    return records;
  }

  /** Read the columns of the Variants grid (once), and show them in the question. */
  function loadVariantFields() {
    const note = $('products-assign-fields-note');
    function show(specs, message) {
      variantRecords = paintVariantFields(specs);
      note.textContent = message || (variantRecords.length ? '' : t('products.assign_fields_none'));
      note.hidden = !note.textContent;
      syncAssign();
    }
    if (variantSpecs) { show(variantSpecs, ''); return; }
    note.textContent = t('products.assign_fields_loading');
    note.hidden = false;
    const mine = assignAsk;
    host.ask('products_variant_form', {}, function (answer) {
      if (mine !== assignAsk) return;
      if (answer.ok) { variantSpecs = answer.result.fields; show(variantSpecs, ''); }
      else show([], host.failure(answer));
    });
  }

  /** The steps of the question as a row of numbered dots: the ones done are ticked, the one in view is filled. */
  function paintStepper(steps, at) {
    const names = { choose: t('products.assign_step_choose'), review: t('products.assign_step_review'),
                    details: t('products.assign_step_details') };
    const list = $('products-assign-stepper');
    list.textContent = '';
    steps.forEach(function (step, i) {
      const item = el('li', i < at ? 'done' : (i === at ? 'current' : ''));
      if (i === at) item.setAttribute('aria-current', 'step');
      const dot = el('span', 'pfa-dot');
      if (i < at) dot.appendChild(ns.svg([CHECK], 14)); else dot.textContent = String(i + 1);
      item.appendChild(dot);
      item.appendChild(el('span', 'pfa-step-name', names[step]));
      list.appendChild(item);
    });
  }

  /** The state of the question: the step's buttons, and Next or Confirm pressable once the step is done. */
  function syncAssign() {
    const steps = stepsOf();
    const at = Math.max(0, steps.indexOf(assignStep));
    const last = at === steps.length - 1 && (assignStep !== 'choose' || !!assignChoice);   // a choice that has no step after the first is confirmed there
    paintStepper(steps, at);
    $('products-assign-revisions').hidden = assignStep !== 'choose' || assignChoice !== 'variant' || !$('products-assign-revisions').dataset.has;   // under the cards, once the variant is chosen
    $('products-assign-back').hidden = assignStep === 'choose';
    $('products-assign-confirm').textContent = last ? t('products.assign_confirm') : t('products.assign_next');
    let ready = assignStep === 'choose' ? !!assignChoice : true;
    if (assignStep === 'details') {
      ready = variantRecords !== null && variantRecords.every(function (r) {
        const v = fc.valueOf(r);
        return blank(v) ? !r.required : !ns.validators.check(r, v, r.lookup);
      });
    }
    $('products-assign-confirm').disabled = !ready;
  }

  function confirmAssign() {
    const mode = assignChoice === 'variant' ? 'variant' : (addsRow() ? 'replace_move' : 'replace');
    const row = {};
    if (addsRow()) variantRecords.forEach(function (r) { const v = fc.valueOf(r); if (!blank(v)) row[r.id] = v; });
    closeAssignAsk();
    send(mode, row);
  }

  /** Ask Python to assign the design with ``mode`` (``''`` first: it says when the product holds something and the person is to be asked). */
  function send(mode, row = {}, rowId = '') {
    host.showError('');
    setAssigning(true, !mode);
    host.ask('products_assign', { item: host.selected(), mode: mode, row: row, row_id: rowId }, function (answer) {
      setAssigning(false);
      if (!answer.ok) { host.showError(host.failure(answer)); return; }
      if (answer.result.status === 'exists') { startAssign(); return; }
      host.assigned();
    });
  }

  /** Wire the question to the page, and the Assign Product button that starts it. Returns ``{closeFront, isAssigning}``: ``closeFront()`` puts the
   *  question away (Escape) and says whether it was there, ``isAssigning()`` whether a request is in flight. */
  function init(lent) {
    host = lent;
    fc = lent.fc;
    $('products-assign').addEventListener('click', startAssign);
    $('products-assign-replace').addEventListener('click', function () { chooseAssign('replace'); });
    $('products-assign-back').addEventListener('click', backAssign);
    $('products-assign-variant').addEventListener('click', function () { chooseAssign('variant'); });
    $('products-assign-confirm').addEventListener('click', nextAssign);
    $('products-assign-keep').addEventListener('change', syncAssign);
    ['input', 'change'].forEach(function (name) { $('products-assign-fields').addEventListener(name, syncAssign); });
    $('products-assign-cancel').addEventListener('click', closeAssignAsk);
    $('products-assign-modal').addEventListener('mousedown', function (event) { if (event.target === event.currentTarget) closeAssignAsk(); });
    return { closeFront: closeFront, isAssigning: function () { return assigning; } };
  }

  ns.assign = { init: init };
})(window.MfgUi);
