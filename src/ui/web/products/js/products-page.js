/**
 * The Product Portfolio page: its controller. The page is two windows, each a palette of its own, and its host says which it is
 * (``palette_context``): View Product Portfolio says where the open design is used (the usage screen, from which Assign to product opens the
 * list), and Browse Product Portfolio browses the products (the list, and the details of a product). The
 * page asks for the views of the Portfolio Management workspace (``products_views``) and for a page of the rows of the one chosen
 * (``products_rows``), draws the list, and keeps its state: the view, the page, the row chosen. Python answers a request at once with "pending"
 * and the page asks for the outcome (``products_status``) until it is there.
 *
 * The rest are modules the page lends what it shares: usage.js (where the design is used), browse.js (what one product holds), assign.js (the
 * question asked when the design is assigned), product-form.js (the form of a product), product-views.js (the dialogs that rename, delete and
 * create a view) and filters.js (the filters and columns panel).
 * Layer: UI, and the page controller (application) of both windows.
 */
(function (ns) {
  'use strict';

  const bridge = ns.bridge;
  const $ = ns.$;
  const el = ns.el;
  const t = ns.i18n.t;

  const POLL_MS = 300;       // how often an unanswered request is asked about again
  const PAGE_SIZE = 50;      // rows asked for at a time
  const COMPACT_KEY = 'products.compact';   // whether the rows are shown close together, kept for the next opening
  const VIEW_KEY = 'products.view';   // the view chosen last, kept for the next opening

  let seq = 0;               // numbers the requests, so each has a token of its own (and the mode, so a window has tokens apart from the other's: the answers are kept by token)
  const waiting = {};        // token -> what to do with the answer
  let rowsToken = '';        // the rows read that counts: an older one that arrives late is dropped
  let started = false;       // the views have been asked for
  let checked = false;       // the window has been opened once (the sign-in is known)
  let browsing = false;      // the window was opened to browse the products (Browse Product Portfolio), not to see where the open design is used
  let views = [];            // [{id, name}]
  let view = '';             // id of the view shown
  let viewCount = '';        // " (n)": how many records the view holds, once its rows are in
  let viewPicker = null;     // the shared picker that chooses the view
  let page = 1;
  let more = false;          // whether there is a page after this one
  let selected = '';         // id of the row chosen
  let busy = true;           // the list is being read: nothing on the page can be pressed until it is done
  let canCreate = true;      // the user may add items to the workspace, so may create a product
  let columnsToken = null;   // the read of columns that is wanted
  let definition = null;     // [{id, title, filters, applied}] of the view chosen, as the view describes itself (null until known)
  let definitionView = '';   // the view the definition is of

  /** Show ``message`` in the alert ``id``, or hide the alert when there is none. */
  function setAlert(id, message) {
    const box = $(id);
    box.textContent = message;
    box.hidden = !message;
  }

  /** What a refused request says, in words. */
  function failure(answer) { return answer.message || t('products.unknown_error'); }

  // ---- Asking Python -------------------------------------------------------------------

  /** Send ``action`` and call ``done(answer)`` with its outcome once Python has one. */
  function ask(action, payload, done) {
    const token = (browsing ? 'b' : 'v') + (++seq);   // the window's mode is known before anything is asked: the first thing the page does is ask for it
    waiting[token] = done;
    bridge.send(action, Object.assign({ token: token }, payload));
    return token;
  }

  function onAnswer(r) {
    if (!r.ok) {   // the request itself was refused: every request that waits is told
      Object.keys(waiting).forEach(function (token) {
        const done = waiting[token];
        delete waiting[token];
        done({ ok: false, message: r.error || t('products.unknown_error') });
      });
      return;
    }
    const answer = r.result;
    const done = waiting[answer.token];
    if (!done) return;
    if (answer.pending) {
      setTimeout(function () { if (waiting[answer.token]) bridge.send('products_status', { token: answer.token }); }, POLL_MS);
      return;
    }
    delete waiting[answer.token];
    done(answer);
  }

  // ---- Menus ---------------------------------------------------------------------------
  // The actions are a small pop-up menu: one open at a time, closed by a click elsewhere or Escape.

  const menus = [];   // {button, list}

  function closeMenus(except) {
    menus.forEach(function (m) {
      if (m === except) return;
      m.list.hidden = true;
      m.button.setAttribute('aria-expanded', 'false');
    });
  }

  function items(m) {
    return Array.prototype.filter.call(m.list.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"]'), function (i) { return !i.disabled; });
  }

  /** The entry of a menu that the arrow, Home or End key moves to from the entry ``at`` (-1 for none); null for any other key. */
  function menuTarget(entries, at, key) {
    if (key === 'ArrowDown') return entries[(at + 1) % entries.length];
    if (key === 'ArrowUp') return entries[(at - 1 + entries.length) % entries.length];
    if (key === 'Home') return entries[0];
    if (key === 'End') return entries[entries.length - 1];
    return null;
  }

  /** Make ``button`` open and close ``list``, with the arrow keys moving through its entries. */
  function menu(button, list) {
    const m = { button: button, list: list };
    menus.push(m);
    function open(focusLast) {
      closeMenus(m);
      list.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      const entries = items(m);
      const target = focusLast ? entries[entries.length - 1] : entries[0];
      if (target) target.focus();
    }
    function close(refocus) {
      closeMenus();
      if (refocus) button.focus();
    }
    button.addEventListener('click', function () { if (list.hidden) open(false); else close(false); });
    button.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') { event.preventDefault(); open(false); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); open(true); }
    });
    list.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
      if (event.key === 'Tab') { close(false); return; }
      const entries = items(m);
      const target = menuTarget(entries, entries.indexOf(document.activeElement), event.key);
      if (target === null) return;
      event.preventDefault();
      target.focus();
    });
    list.addEventListener('click', function () { close(true); });
  }

  /** Forget the menus whose button is inside ``container``, which is about to be emptied. */
  function forgetMenus(container) {
    for (let i = menus.length - 1; i >= 0; i--) if (container.contains(menus[i].button)) menus.splice(i, 1);
  }

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.products-dropdown')) closeMenus();
  });

  // The usage screen (usage.js) asks through the page's own request, menu and picture view.
  const usage = ns.usage.init({ ask: ask, failure: failure, openLightbox: openLightbox, menu: menu, forgetMenus: forgetMenus });
  // The controls of the form (form-controls.js) ask Python and show pictures through the page's own request and picture view.
  const fc = ns.formControls.make({ ask: ask, failure: failure, openLightbox: openLightbox });
  // The view dialogs (rename, delete, create) are drawn by product-views.js; the page lends it what it needs and keeps the state of the list.
  const productViews = ns.productViews.init({
    ask: ask,
    failure: failure,
    setAlert: setAlert,
    isBusy: function () { return busy; },
    columns: function () { return definition; },
    reload: loadViews,
    deleted: function (id) { if (view === id) { view = ''; remember(''); selected = ''; } },   // the list is read again and shows another view
    created: function (id) { view = id; remember(view); selected = ''; }   // the list is read again and the new view is the one shown
  });
  const browser = ns.browse.init({ ask: ask, failure: failure, openLightbox: openLightbox, back: function () { showScreen('list'); } });
  // The form of a product (product-form.js) asks through the page's own request, form controls and error line, and tells it when a product is saved.
  const form = ns.productForm.init({
    ask: ask,
    failure: failure,
    setAlert: setAlert,
    fc: fc,
    show: showScreen,
    saved: function (id, changed) { selected = id; loadRows(changed ? page : 1); }   // a new product is in the view, if the view's filter lets it be; a changed one is read again where it is
  });
  // The assign question (assign.js) asks through the page's own request, form controls and error line, and tells it when the design is assigned.
  const assign = ns.assign.init({
    ask: ask,
    failure: failure,
    fc: fc,
    showError: showError,
    selected: function () { return selected; },
    refresh: refreshControls,
    assigned: function () { loadRows(page); showScreen('usage'); usage.load(); }   // the way the design stands to the products has changed: say how it stands now
  });

  // ---- Views ---------------------------------------------------------------------------

  function showError(message) { setAlert('products-error', message); }

  /** Let the buttons be pressed, or not: none while the list is read. */
  function refreshControls() {
    refreshViewControls();
    refreshRowControls();
    $('products-prev').disabled = busy || page === 1;
    $('products-next').disabled = busy || !more;
  }

  /** The view picker and the buttons that act on the view. */
  function refreshViewControls() {
    viewPicker.querySelector('.pk-btn').disabled = busy || !views.length;
    $('products-refresh-view').disabled = busy;
    $('products-view-filter').disabled = busy || !definition;
    $('products-view-columns').disabled = busy || !definition;
  }

  /** The buttons that create a product or act on the row chosen. */
  function refreshRowControls() {
    $('products-new').hidden = !canCreate || browsing;   // a browser only views
    $('products-new').disabled = busy;
    $('products-edit').disabled = busy || assign.isAssigning() || !selected;
    $('products-assign').disabled = busy || assign.isAssigning() || !selected;
    $('products-details').disabled = busy || !selected;
  }

  /** Say something in the middle of the table (nothing clears it). Whatever was loading is done. */
  function setStatus(text) {
    busy = false;
    refreshControls();
    $('products-loading').hidden = true;
    $('products-status').textContent = text;
  }

  /** Three bouncing balls in the middle of the table, ``label`` for a screen reader, until the next ``setStatus``. */
  function setLoading(label) {
    busy = true;
    refreshControls();
    $('products-status').textContent = '';
    $('products-balls').setAttribute('aria-label', label);
    $('products-loading').hidden = false;
  }

  function remembered() { return window.localStorage.getItem(VIEW_KEY) || ''; }

  function remember(id) { window.localStorage.setItem(VIEW_KEY, id); }

  /** Show the rows close together, or not (and keep the choice). */
  function setCompact(on) {
    $('products-table').classList.toggle('compact', on);
    $('products-compact').setAttribute('aria-checked', String(on));
    window.localStorage.setItem(COMPACT_KEY, on ? '1' : '');
  }

  /** A picture shown large over the page; a click anywhere on it, or Escape, puts it away. */
  function openLightbox(src) {
    if (!src) return;
    const shade = el('div', 'products-lightbox');
    shade.setAttribute('role', 'dialog');
    shade.setAttribute('aria-modal', 'true');
    const img = el('img', 'products-lightbox-img');
    img.src = src;
    img.alt = '';
    shade.appendChild(img);
    function close() {
      shade.remove();
      document.removeEventListener('keydown', onKey, true);
    }
    function onKey(event) {
      if (event.key !== 'Escape') return;
      event.stopPropagation();   // the form behind stays open
      close();
    }
    shade.addEventListener('click', close);
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(shade);
  }

  /** In compact rows a picture is small: pointing at one shows it larger, beside the pointer, until the pointer leaves it. */
  function initPreview() {
    const tip = el('img', 'products-preview');
    tip.alt = '';
    tip.hidden = true;
    document.body.appendChild(tip);
    const table = $('products-table');
    const body = table.tBodies[0];
    function place(event) {
      const gap = 16;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const left = event.clientX + gap + w > window.innerWidth ? event.clientX - gap - w : event.clientX + gap;
      tip.style.left = Math.max(0, left) + 'px';
      tip.style.top = Math.max(0, Math.min(event.clientY + gap, window.innerHeight - h)) + 'px';
    }
    body.addEventListener('mouseover', function (event) {
      const img = event.target.closest('.products-thumb');
      if (!img || !table.classList.contains('compact')) return;
      tip.src = img.src;
      tip.hidden = false;
      place(event);
    });
    body.addEventListener('mousemove', function (event) { if (!tip.hidden) place(event); });
    body.addEventListener('mouseout', function (event) { if (event.target.closest('.products-thumb')) tip.hidden = true; });
    window.addEventListener('scroll', function () { tip.hidden = true; }, true);
  }

  /** The button of the view picker: the name of the view, with how many records it holds once they are in. */
  function viewLabel(id) {
    const current = views.find(function (v) { return v.id === id; });
    return current ? current.name + viewCount : '';
  }

  /** The view picker: each view with buttons to rename and delete it, the one in use marked, and after them the way to make one (a view of its
   *  own filter, kept in Fusion Manage). */
  function makeViewPicker() {
    const picker = ns.picker.make({
      className: 'pk-view',
      ariaLabel: t('products.view_label'),
      required: true,
      alignRight: true,
      searchFrom: Infinity,
      placeholder: '',
      search: '',
      label: viewLabel,
      empty: function () { return t('products.no_views'); },
      groups: function () {
        return [{ title: '', items: views.map(function (v) {
          return { value: v.id, label: v.name, actions: [
            { label: t('products.renview_label', { name: v.name }), icon: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'], className: 'pk-act-rename', run: function () { productViews.askRename(v); } },
            { label: t('products.delview_label', { name: v.name }), icon: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'], className: 'pk-act-delete', run: function () { productViews.askDelete(v); } },
          ] };
        }) }];
      },
      footer: function () { return views.length ? { label: t('products.create_view'), icon: ['M12 5v14', 'M5 12h14'], run: productViews.openNew } : null; },
    });
    picker.addEventListener('pick', function () {
      const id = picker.getPicked()[0].value;
      if (id !== view) chooseView(id);
    });
    return picker;
  }

  /** The view picker shows the view in use (without its count, until the rows are in). */
  function paintViews() {
    viewCount = '';
    viewPicker.setPicked(view ? [{ value: view }] : []);
    refreshControls();
  }

  function loadViews() {
    started = true;
    showError('');
    setLoading(t('products.loading_views'));
    ask('products_views', {}, function (answer) {
      if (!answer.ok) { showError(failure(answer)); setStatus(''); return; }
      views = answer.result.views;
      canCreate = answer.result.can_create;
      refreshControls();
      if (!views.length) { view = ''; paintViews(); setStatus(t('products.no_views')); clearRows(); return; }
      const has = function (id) { return views.some(function (v) { return v.id === id; }); };
      view = has(view) ? view : (has(remembered()) ? remembered() : views[0].id);
      paintViews();
      loadRows(1);
    });
  }

  function chooseView(id) {
    view = id;
    remember(id);
    selected = '';
    paintViews();
    loadRows(1);
  }

  // ---- Rows ----------------------------------------------------------------------------

  function clearRows() {
    $('products-table').tHead.textContent = '';
    $('products-table').tBodies[0].textContent = '';
    $('products-count').textContent = '';
    $('products-pager').hidden = true;
  }

  // ---- Column widths: drag the right edge of a header. The first drag fixes every column at the width it has; after that only the one dragged moves.

  const MIN_COLUMN_PX = 60;
  const DEFAULT_COLUMN_PX = 160;
  const PICK_COLUMN_PX = 48;   // the first column: the radio button that picks the row
  const columnWidths = {};   // column id -> px, once any column has been dragged

  function applyWidths(columns) {
    const table = $('products-table');
    const old = table.querySelector('colgroup');
    if (old) old.remove();
    const sized = Object.keys(columnWidths).length > 0;
    table.classList.toggle('sized', sized);
    table.style.width = '';
    if (!sized) return;
    const group = el('colgroup');
    const pick = el('col');
    pick.style.width = PICK_COLUMN_PX + 'px';
    group.appendChild(pick);
    let total = PICK_COLUMN_PX;
    columns.forEach(function (c) {
      const col = el('col');
      const width = columnWidths[c.id] || DEFAULT_COLUMN_PX;
      col.style.width = width + 'px';
      total += width;
      group.appendChild(col);
    });
    table.insertBefore(group, table.firstChild);
    table.style.width = total + 'px';
  }

  function startResize(event, columns, column) {
    event.preventDefault();
    event.stopPropagation();
    if (!Object.keys(columnWidths).length) {
      const heads = $('products-table').tHead.rows[0].cells;
      columns.forEach(function (c, i) { columnWidths[c.id] = Math.round(heads[i + 1].getBoundingClientRect().width); });
    }
    const from = event.clientX;
    const start = columnWidths[column.id];
    function move(e) {
      columnWidths[column.id] = Math.max(MIN_COLUMN_PX, Math.round(start + e.clientX - from));
      applyWidths(columns);
    }
    function stop() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', stop);
    }
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', stop);
    applyWidths(columns);
  }

  /** The header row of the table: a title for each column. */
  function paintHeader(columns) {
    const head = $('products-table').tHead;
    head.textContent = '';
    const headRow = el('tr');
    headRow.appendChild(el('th', 'products-pick-th'));
    columns.forEach(function (c) {
      const th = el('th');
      const box = el('div', 'products-th');
      box.appendChild(el('span', 'products-th-title', c.title));
      if (c.filters && c.filters.length) {   // a column of the view's own definition can be filtered
        const button = el('button', 'products-th-filter' + (c.applied && c.applied.filters.length ? ' on' : ''));
        button.type = 'button';
        button.title = t('products.filter_open', { column: c.title });
        button.setAttribute('aria-label', button.title);
        button.appendChild(ns.svg([ns.filters.FUNNEL], 16));
        button.addEventListener('click', function (event) {
          event.stopPropagation();
          if (!busy) ns.filters.openColumn(c, button);
        });
        box.appendChild(button);
      }
      th.appendChild(box);
      const grip = el('span', 'products-th-grip');
      grip.addEventListener('mousedown', function (event) { startResize(event, columns, c); });
      grip.addEventListener('click', function (event) { event.stopPropagation(); });
      th.appendChild(grip);
      headRow.appendChild(th);
    });
    head.appendChild(headRow);
    applyWidths(columns);
  }

  // ---- Pictures: a row names its picture only by number, so each is asked for on its own once the rows are up, a few at a time

  const PICTURES_AT_ONCE = 8;
  const pictureQueue = [];
  let pictureRunning = 0;
  const pictureCache = {};   // 'item:field' -> data uri ('' when the row holds none); a picture that could not be read is not kept

  function pumpPictures() {
    while (pictureRunning < PICTURES_AT_ONCE && pictureQueue.length) {
      const job = pictureQueue.shift();
      if (!job.cell.isConnected) continue;   // the page of rows has been replaced
      pictureRunning++;
      ask('products_image', { item: job.item, field: job.field, number: job.number }, function (answer) {
        pictureRunning--;
        if (answer.ok) {
          pictureCache[job.item + ':' + job.field] = answer.result.image;
          showPicture(job.cell, answer.result.image);
        } else {   // not kept, so the next page of the view asks again; why is on the cell
          showPicture(job.cell, '');
          job.cell.title = failure(answer);
        }
        pumpPictures();
      });
    }
  }

  function showPicture(cell, uri) {
    cell.textContent = '';
    if (!uri) return;
    const img = el('img', 'products-thumb');
    img.src = uri;
    img.alt = '';
    img.addEventListener('click', function (event) { event.stopPropagation(); openLightbox(uri); });   // the row is not chosen by it
    cell.appendChild(img);
  }

  /** A cell of a row: the formatted text of a formula (through the sanitiser), a picture, or plain text. The first column is the product
   *  itself, a link as in Fusion Manage. */
  function cellOf(row, column, primary, pictures) {
    const td = el('td', primary ? 'products-primary' : '');
    const text = row.cells[column.id] || '';
    const markup = row.html && row.html[column.id];
    if (markup) {
      ns.safeHtml.render(td, markup);
    } else if (pictures[column.id] && text && row.id) {
      const key = row.id + ':' + column.id;
      if (key in pictureCache) showPicture(td, pictureCache[key]);
      else {   // a grey block that shimmers stands in for the picture until it is there
        td.appendChild(el('div', 'products-thumb-skeleton'));
        pictureQueue.push({ cell: td, item: row.id, field: column.id, number: text });   // asked once the rows are in the page (see drawRows)
      }
    } else {
      td.textContent = text;
    }
    return td;
  }

  function drawRows(result) {
    more = result.total ? page * PAGE_SIZE < result.total : result.raw >= PAGE_SIZE;
    const body = $('products-table').tBodies[0];
    clearRows();
    const rows = result.rows;
    const total = result.total || ((page - 1) * PAGE_SIZE + rows.length);
    viewCount = ' (' + total + ')';
    viewPicker.refresh();
    const columns = definition || result.columns;   // the view's own, so an empty view still shows its header
    const pictures = {};   // ids of the columns that hold pictures
    result.columns.forEach(function (c) { if (c.kind === 'image') pictures[c.id] = true; });
    paintHeader(columns);
    rows.forEach(function (r) {
      const tr = el('tr', r.id && r.id === selected ? 'selected' : '');
      tr.tabIndex = 0;
      const pick = el('td', 'products-pick-cell');
      const box = el('div', 'products-pick');
      const radio = el('input');
      radio.type = 'radio';
      radio.name = 'products-pick';
      radio.checked = !!r.id && r.id === selected;
      radio.setAttribute('aria-label', t('products.pick_row', { name: String(r.cells[columns[0] ? columns[0].id : ''] || '') }));
      box.appendChild(radio);
      pick.appendChild(box);
      tr.appendChild(pick);
      columns.forEach(function (c, i) { tr.appendChild(cellOf(r, c, i === 0, pictures)); });
      function choose() {   // one row at a time, as a radio button: another row takes its place; choosing the chosen one again lets it go
        selected = r.id && selected !== r.id ? r.id : '';
        body.querySelectorAll('tr').forEach(function (other) {
          other.classList.toggle('selected', other === tr && !!selected);
          other.querySelector('input[type="radio"]').checked = other === tr && !!selected;
        });
        refreshControls();
      }
      tr.addEventListener('click', function () { choose(); });
      tr.addEventListener('dblclick', function () { if (browsing && r.id) { selected = r.id; showDetails(); } });
      tr.addEventListener('keydown', function (event) { if (event.target === tr && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); choose(); } });
      body.appendChild(tr);
    });
    pumpPictures();
    if (selected && !rows.some(function (r) { return r.id === selected; })) selected = '';   // not on this page
    setStatus(rows.length ? '' : t('products.empty'));
    $('products-count').textContent = t('products.records', { shown: rows.length, total: total });
    $('products-page').textContent = t('products.page', { page: page });
    $('products-pager').hidden = page === 1 && !more;
    refreshControls();
  }

  // ---- Filters -------------------------------------------------------------------------
  // The panel itself is filters.js; here is what it asks of the page: write the changed filters into the view, and read the view again.

  function applyFilterChanges(changes, columns) {   // ``columns``: the keys of the columns to show, in order, when they were chosen (else null)
    selected = '';
    showError('');
    setLoading(t('products.loading_rows'));
    ask('products_filter', { view: view, changes: changes, columns: columns }, function (answer) {
      if (!answer.ok) { showError(failure(answer)); setStatus(''); return; }
      definition = answer.result.columns;
      definitionView = view;
      loadRows(1, true);   // the columns are those just answered
    });
  }

  /** Read the columns of ``id`` and show the header at once, while its rows are still on the way. */
  function readColumns(id) {
    if (definitionView !== id) {   // what is held is of another view, and so is what the panel of filters and columns holds: its Save would write the one into the other
      definition = null;
      ns.filters.close();
    }
    const token = ask('products_columns', { view: id }, function (answer) {
      if (token !== columnsToken || id !== view) return;   // a newer read has taken its place
      ns.filters.preload();
      if (!answer.ok) return showError(failure(answer));
      if (!answer.result.columns.length) return;   // the header is then the rows' own
      definition = answer.result.columns;
      definitionView = id;
      refreshControls();
      if (!$('products-table').tBodies[0].rows.length) paintHeader(definition);
    });
    columnsToken = token;
  }

  /** Read page ``number`` of the view chosen (the first also reads the view's columns, unless ``haveColumns``: they were just answered). */
  function loadRows(number, haveColumns) {
    if (!view) return;
    page = number;
    if (number === 1 && !haveColumns) readColumns(view);
    showError('');
    setLoading(t('products.loading_rows'));
    const token = ask('products_rows', { view: view, page: number, size: PAGE_SIZE }, function (answer) {
      if (token !== rowsToken) return;   // a newer read has taken its place
      if (!answer.ok) { showError(failure(answer)); setStatus(''); return; }
      drawRows(answer.result);
    });
    rowsToken = token;
  }

  // ---- Screens -------------------------------------------------------------------------

  /** Show one of the screens: ``usage`` (where the open design is used), ``list`` (the products, to assign it to one, or to browse), ``form``, or
   *  ``browse`` (what one product holds). */
  function showScreen(name) {
    $('products-usageview').hidden = name !== 'usage';
    $('products-browseview').hidden = name !== 'browse';
    $('products-listview').hidden = name !== 'list';
    $('products-formview').hidden = name !== 'form';
  }

  /** The window is opened (or opened again) the way its host says: to browse the products, or to see where the open design is used. */
  function enter(mode) {
    browsing = mode === 'browse';
    ['products-back', 'products-edit', 'products-assign'].forEach(function (id) { $(id).hidden = browsing; });   // a browser has no design to assign
    $('products-details').hidden = !browsing;
    refreshControls();   // Create New Product is not offered to a browser
    if (browsing) { showScreen('list'); loadViews(); return; }
    showScreen('usage');
    usage.load();
    if (started) loadViews();
  }

  /** What is held of a product, shown on the browse screen. */
  function showDetails() {
    if (!selected) return;
    showScreen('browse');
    browser.show(selected);
  }

  /** Open the form of a new product (``itemId`` is ''), or of the product ``itemId``. */
  function openForm(itemId) {
    ns.filters.close();
    form.open(itemId);
  }

  /** The list of products: asked for the first time it is shown. */
  function openList() {
    showScreen('list');
    if (!started) loadViews();
  }

  // ---- Start ---------------------------------------------------------------------------

  /** The sign-in state is known: the page is ready, or the sign-in screen is shown. */
  function signInKnown(signedIn) {
    $('products-ready').hidden = true;
    if (signedIn && !checked) { checked = true; bridge.send('palette_context'); }
  }

  /** Escape closes the one thing in front: a dialog, else the form. */
  function closeFrontmost() {
    if (productViews.closeFront()) return;
    if (assign.closeFront()) return;
    form.closeFront();
  }

  (function start() {
    // Fusion injects `adsk` asynchronously, so wait for it.
    if (typeof adsk === 'undefined') { setTimeout(start, 100); return; }
    if (!ns.i18n.gate(start)) return;   // the language is in before the page is built
    viewPicker = makeViewPicker();
    viewPicker.querySelector('.pk-btn').disabled = true;   // until there are views
    $('products-view').appendChild(viewPicker);
    ns.shell.mountHeader();
    ns.account.init();
    ns.auth.init();

    ['products_views', 'products_columns', 'products_fields', 'products_image', 'products_picture', 'products_filter', 'products_create_view', 'products_rename_view', 'products_delete_view', 'products_rows', 'products_form', 'products_variant_form', 'products_inspect', 'products_usage', 'products_view', 'products_contents', 'products_design', 'products_design_file', 'products_options', 'products_create', 'products_item', 'products_update', 'products_assign', 'products_status'].forEach(function (action) { bridge.on(action, onAnswer); });
    bridge.on('palette_context', function (answer) { if (answer.ok) enter(answer.result.mode); });
    bridge.on('palette_opened', function () { if (checked) bridge.send('palette_context'); ns.auth.refresh(); });

    $('products-refresh-view').addEventListener('click', function () { loadRows(page); });
    menu($('products-actions'), $('products-actions-list'));
    initPreview();
    $('products-compact').addEventListener('click', function () { setCompact($('products-compact').getAttribute('aria-checked') !== 'true'); });
    setCompact(window.localStorage.getItem(COMPACT_KEY) === '1');

    $('products-new').addEventListener('click', function () { openForm(''); });
    $('products-edit').addEventListener('click', function () { openForm(selected); });
    $('products-details').addEventListener('click', showDetails);
    $('products-usage-assign').addEventListener('click', openList);
    $('products-back').addEventListener('click', function () { showScreen('usage'); });
    $('products-usage-recheck').addEventListener('click', usage.load);
    ns.filters.init({ ask: ask, fail: function (answer) { showError(failure(answer)); }, definition: function () { return definition; }, apply: applyFilterChanges });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeFrontmost();
    });
    $('products-prev').addEventListener('click', function () { loadRows(page - 1); });
    $('products-next').addEventListener('click', function () { loadRows(page + 1); });

    ns.auth.onChange(signInKnown);
    ns.auth.refresh();
  })();
})(window.MfgUi);
