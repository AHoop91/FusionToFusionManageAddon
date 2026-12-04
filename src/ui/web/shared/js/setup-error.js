/**
 * What a page says when the Items workspace lacks the lineage or asset field the add-in finds items by, as ``ns.setupError``.
 *
 * When a search finds that a field it was set up with is gone, Python words the failure (``MbomFieldsMissing`` in ``fm/mbom.py``) as a message that
 * starts ``[missing-fields:ID,ID] ``, whatever page asked. ``parse(message)`` gives ``{fields, text}`` for such a message, else null.
 * ``show(fields, onRetry, options)`` is the dialog that names the fields, opens the setup guide and offers Try again: one at a time (it needs
 * ``ns.modal``, ``shared/js/modal.js``).
 * ``card(fields, onRetry)`` is the same words as a card for a page to show in place of its content.
 * Settings uses the dialog too, when the workspace being chosen lacks them (``options``: its own ``words``, and ``onCancel``).
 */
(function (ns) {
  'use strict';

  const el = ns.el;
  const t = ns.i18n.t;
  const MARK = /\[missing-fields:([A-Z0-9_,]+)\]\s*/;
  const GUIDE_PAGE = 'configuration/#find-the-items-of-a-design';   // the setup guide, in the documentation: Python opens it (``open_help``), in the language in use

  /** ``{fields: [id], text}`` when ``message`` says the fields are gone (``text`` is the message without its mark), else null. */
  function parse(message) {
    const found = MARK.exec(message || '');
    return found ? { fields: found[1].split(','), text: message.replace(MARK, '') } : null;
  }

  /** What is said of fields that were there once and are gone. */
  function lostWords() {
    return { title: t('setup_error.title'), intro: t('setup_error.intro'), next: t('setup_error.next') };
  }

  /** Fill ``box`` with the ``words`` (``title``, ``intro`` and ``next``) around the missing ``fields``, and add the buttons (the guide, then ``more`` if
   *  given, then Try again). Returns the Try again button. */
  function fill(box, fields, words, onRetry, more) {
    const icon = el('span', 'se-icon');
    icon.setAttribute('aria-hidden', 'true');
    icon.appendChild(ns.svg(['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 8v5', 'M12 16.5v.5'], 28));
    box.appendChild(icon);
    const title = el('h3', 'se-title', words.title);
    title.id = 'setup-error-title';
    box.appendChild(title);
    box.appendChild(el('p', 'se-text', words.intro));
    box.appendChild(el('p', 'se-text se-what', t('setup_error.missing')));
    const chips = el('p', 'se-fields');
    fields.forEach(function (id) { chips.appendChild(el('code', 'se-field', id)); });
    box.appendChild(chips);
    box.appendChild(el('p', 'se-text', words.next));
    const actions = el('div', 'se-actions');
    const guide = el('button', 'btn btn-secondary', t('setup_error.guide'));
    const retry = el('button', 'btn', t('setup_error.retry'));
    guide.type = retry.type = 'button';
    [guide, more, retry].forEach(function (b) { if (b) actions.appendChild(b); });
    box.appendChild(actions);
    guide.addEventListener('click', function () { ns.bridge.send('open_help', { page: GUIDE_PAGE }); });
    retry.addEventListener('click', function () { if (onRetry) onRetry(); });
    return retry;
  }

  /** The same words as a card to put on a page in place of what it could not show (the Item panel, which has nothing else to show). */
  function card(fields, onRetry) {
    const box = el('div', 'se-card');
    box.setAttribute('role', 'alert');
    fill(box, fields, lostWords(), onRetry, null);
    return box;
  }

  /** The dialog. ``options`` are optional: ``words`` (what it says, in place of what is said of fields that are gone) and ``onCancel``. With
   *  ``onCancel`` the dialog has Cancel in place of Close, and runs it when the person leaves by Cancel, Escape or a click outside, not by Try again. */
  function show(fields, onRetry, options) {
    if (document.getElementById('setup-error')) return;
    const opts = options || {};
    const overlay = el('div', 'se-overlay');
    overlay.id = 'setup-error';
    const box = el('div', 'se-box');
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'setup-error-title');
    const leave = el('button', 'btn btn-secondary', opts.onCancel ? t('settings.cancel') : t('settings.close'));
    leave.type = 'button';
    let retried = false;
    const retry = fill(box, fields, opts.words || lostWords(), function () { retried = true; dismiss(); if (onRetry) onRetry(); }, leave);
    overlay.appendChild(box);
    const dismiss = ns.modal.present(overlay, retry, function () { if (opts.onCancel && !retried) opts.onCancel(); });
    leave.addEventListener('click', dismiss);
  }

  ns.setupError = { parse: parse, show: show, card: card };
})(window.MfgUi);
