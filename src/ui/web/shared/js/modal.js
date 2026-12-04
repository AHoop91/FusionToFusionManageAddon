/**
 * What every dialog overlay of the add-in shares, as ``ns.modal``.
 *
 * ``present(overlay, focus, onClose)`` puts ``overlay`` on the page and focuses ``focus`` (a button of the dialog). Escape, or a mouse press on the
 * overlay outside the dialog, closes it. It returns the function that closes it; ``onClose`` runs whichever way it is closed.
 */
(function (ns) {
  'use strict';

  function present(overlay, focus, onClose) {
    function close() { document.removeEventListener('keydown', onKey); overlay.remove(); if (onClose) onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    focus.focus();
    return close;
  }

  ns.modal = { present: present };
})(window.MfgUi);
