# Product Portfolio Management: how it works

This note describes what the Product Portfolio Management feature does, as the code stands now. Where something is untested or undecided, it says so in the last section. Sections 1 to 5 were written before the first screen (`usage.js`, where the open design is used) existed, so check them against the code before you rely on them.

## 1. What the feature is for

A designer has a design open in Fusion. In Fusion Manage, a **product** is an item in the Portfolio Management workspace. That workspace is not hard-coded: it is whichever workspace the administrator chooses in the settings (see section 2). The feature lets the designer, without leaving Fusion:

1. Browse the products in the portfolio workspace, using the same views, columns and filters as Fusion Manage.
2. Create a new product, using a form built from the workspace's own sections and fields.
3. Edit an existing product.
4. Assign the open design to a product, as the product's **Primary Component** or as a **variant** in its Variants grid.
5. Manage the shared views (create, rename, delete) and each view's filters and columns.

There are two ways in. Each opens a palette of its own (View is 800 by 600, Browse 1100 by 720), made from the same page:

- **View Product Portfolio**, a button in the merged item panel of the ribbon, in the Design workspace only (the Drawing workspace's panel has no such button). It first says where the open design is used, and from there the design is assigned to a product, or a product is created or changed.
- **Browse Product Portfolio**, a button in the add-in's drop-down in Fusion's quick access toolbar. It works with no design open: it lists the products and shows what each holds. Nothing in it changes a product.

The two are separate palettes, so both can be open at once (section 3).

## 2. Settings and gating

### Settings tab

There is a **Portfolio Management** tab in the add-in settings (`src/ui/web/settings`, built by `workspaces.js`). It is laid out like the Items tab. It holds:

| Setting | What it does |
|---|---|
| On/off switch | Turns the whole feature off. Everything else on the tab is greyed out while it is off. |
| Workspace | The Fusion Manage workspace that holds products. It is picked by id only, with no field mapping and no default values. Any workspace of the tenant is offered, not just revision-controlled ones. |
| Primary component field | The field of a product that links to the component (for example `CUSTOM_LOOKUP_WS_COMPONENTS_...`). It is the field Assign sets. |
| Variants linking column | The column of the product's Grid tab that links each row to a component. |

**Where the values come from.** Nothing about the workspace is hard-coded in the add-in. The workspace id, the Primary component field and the Variants linking column are all saved in the add-in configuration from this tab (or taken from the hub's Configuration File). At runtime:

| Value | Saved as | Read by |
|---|---|---|
| Workspace id | `workspaces["portfolio"].workspace_id` | `ProductReads._workspace()` in `product_actions.py`. Every action goes through `_in_workspace`, which answers "not set up" if it is empty. |
| Primary component field | `workspaces["portfolio"].component_field` | `assign` in `product_actions.py`, passed to `ProductService.assign`. It is also the field the form shows as disabled. |
| Variants linking column | `workspaces["portfolio"].variants.link_column` | `assign` in `product_actions.py`, passed to `ProductService._add_variant`. |
| On/off | `workspaces["portfolio"].enabled` | `_in_workspace`, and `portfolio_setup_problem()` for the ribbon gate. |

Different tenants have different workspace ids, so the same add-in works in each once the administrator picks the workspace. The component picklist a field links to is found by its name, which starts with `CUSTOM_LOOKUP_WS_COMPONENTS` (`COMPONENT_LOOKUPS` in `workspace_models.py`).

A busy overlay ("Validating workspace...") shows while the workspace is checked. A hub member's settings come from the hub's Configuration File, so the tab is locked for them: only a Hub Admin can change the settings.

Code: `WorkspaceKind("portfolio", ...)` in `src/config/workspace_models.py`, `VariantsConfig` (the link column), and `WorkspaceConfig.enabled`. The Python side reads the settings with `portfolio_setup_problem()` in `config_service.py`.

### When the buttons work

`SetupGate` greys out both commands (`needs_portfolio=True`) until:

- the feature is turned on, and
- a workspace is chosen and valid.

If it is off, the reason shown is "Product Portfolio Management is turned off in the settings." If no workspace is chosen, it is "The Portfolio Management workspace is not set up. Choose it in Settings."

The Items workspace is not needed to use it.

### Workspace layout check

`src/fm/workspace_schema.py` can check that a workspace has the tabs and fields a kind needs (`WorkspaceSchema` and `FieldNeed`). The Portfolio kind has **no schema right now**, so nothing is checked beyond the workspace id. To add a check, give the kind a `WorkspaceSchema` in `WORKSPACE_KINDS`; the add-in then logs the layout of the workspace ("Layout of workspace ...") when it validates one, so the required fields can be taken from the log.

## 3. The Product Portfolio page

The page (`src/ui/web/products/index.html`) is driven by `products-page.js` (the requests, the list and the screens) and the modules it lends what it shares to: `usage.js` (where the open design is used), `browse.js` (what one product holds), `assign.js` (the question asked when the design is assigned), `product-form.js` (the form of a product), `filters.js`, `product-views.js` and `sortable.js` (with the shared `validators.js` and `form-controls.js`). A module is started with `ns.<module>.init(host)`: `host` is what the page lends it (its request function, its error line, and the calls that tell the page what happened), and what comes back is the few calls the page makes on it. `tests/test_products_page_wiring.py` checks that `index.html` loads every script of `js/` and that every id a script looks up is in the page. It signs in first, and shows the sign-in screen if needed.

### Two windows from one page

`Fusion Manage Item Management.py` makes two `PaletteHost`s of the page, one for each button, each given what its palette is for (`context`): `{"mode": "usage"}` for View Product Portfolio and `{"mode": "browse"}` for Browse Product Portfolio (the two words are in `src/ui/product_mode.py`). Once the sign-in is known, and each time a palette is shown again (`palette_opened`), the page asks its host (`palette_context`), and `enter(mode)` shows the first screen of the window it is:

- **View** (`usage`) opens on the screen that says where the open design is used (`usage.js`). **Assign to product** goes to the list, where a row is chosen to assign the design to (**Assign Product**), a product is created (**Create New Product**) or the one chosen is changed (**Edit**); Back returns to the first screen.
- **Browse** (`browse`) opens on the list. **View details**, or a double click on a row, shows what the product holds in tabs (`browse.js`). It has no Create New Product, Edit or Assign: a browser only views.

The host answers `palette_context` itself, not the bridge: every palette shares the bridge, and it cannot tell which of the two asked. A window that is shown again (`palette_opened`) asks again and starts over on its first screen. A window does not follow a document being activated: the View window says what it said when it was opened or last shown until it is shown again, but **Assign Product** acts on the design that is open when it is pressed (`OpenDesign`).

### The list

- A header with a **Create New Product** button (not in Browse, and only for a user who may add items), a **view dropdown**, a **Refresh** button, a **Filters** button and a **Columns** button.
- The table of rows for the chosen view. It reads 50 rows at a time, with Previous and Next, and a line like "N out of M total records in this view being displayed."
- The view you used last is remembered for the next opening.
- A **Compact rows** switch shrinks the row height. The choice is remembered. In compact rows, pointing at a picture shows it larger beside the pointer, and a click opens it large.
- Columns can be dragged wider.
- Picture cells load one at a time (`products_image`), so the table fills in before the pictures arrive.
- Cells can show formula text (HTML put through a sanitiser), pictures or plain text.
- The first column is the product's own name.
- Choosing a row works like a radio button. Choosing the chosen row again lets it go.
- While rows load, three bouncing balls show in the middle of the table. Errors and empty views show as a message in the table.

### Views

Views are the Fusion Manage tableaus of the workspace. **They are shared:** creating, renaming, deleting or saving filters changes the view for everyone who uses it, and the panel says so.

- **Create new view:** pick a name (30 characters at most, with a counter) and columns. Chosen columns are on the left (drag to reorder, or Alt+Up and Alt+Down, or Delete to remove). Available fields are on the right, with a search box. Created with `POST .../tableaus`.
- **Rename view:** a dialog, `PUT` of the view description with the new name.
- **Delete view:** a confirm dialog, `DELETE`. The products in it are not affected.

### Filters and columns panel

The Filters button and the Columns button both open one side panel with two tabs, **Filters** and **Columns**. Pressing the button for the tab already in view closes the panel.

- **Filters tab:** a card for each field that has a filter. A search box lists every field the view can be filtered by, grouped by section. Each card has a match rule (And/Or) and filter rows (type and value). Some columns take one filter only. A "Show column" tick makes the field a column of the view.
- **Columns tab:** the shown columns (drag to reorder, untick to hide, at least one stays) and the available columns (a searchable, grouped list). A column that has a filter on it shows a small green funnel on the right of its row. Clicking it goes to the Filters tab.
- **Save** writes the filters and the column order into the view with one `PUT` of the view description. **Cancel**, a press away from the panel, or Escape closes it and discards the changes. Escape closes an open drop-down in the panel first, and only that; the next press closes the panel.
- The panel is put away when another view is chosen or the form of a product is opened, so its Save cannot write the columns of one view into another. If the fields of the workspace cannot be read, the panel is put away too and says why; opening it again reads them again.
- A funnel in a column header opens a small pop-up under that column, to filter that one column.
- A green funnel next to a section or field in the Filters search list marks one that already has a filter.

### The details of a product (Browse)

`browse.js` reads a product with two requests that answer in either order: `products_view` (the header, and the tabs the workspace has) and `products_contents` (the Grid tab). A failed grid read is kept (`gridFailure`) and drawn into the Grid tab as `products.browse_failed`, whether it came before the tabs were built or after; a failed `products_view` shows the same line in place of the tabs, with only the way back above it. `show` forgets the tabs of the product before (`panes`, `buttons`, `loaded`), so an answer that comes early for the next product is not drawn into them. A Primary component field that is not set fails the grid read at once (`_refusal` in `product_actions.py`).

### The product form

Used for both **Create New Product** and **Edit**. It is drawn by `product-form.js` (`paintForm`) on the form screen of the page, with the controls of the shared `form-controls.js`.

- Built from the workspace's own sections and fields (`WorkspaceFormService`, `src/fm/workspace_form.py`). A field is left out when:
  - it is computed by Fusion Manage;
  - nobody can edit it;
  - it is hidden from the form; or
  - it is a kind of field the form has no control for, such as a grid of values.
- The Primary Component field is shown as disabled with a message, because the add-in fills it in when a product is assigned.
- Controls by field type:
  - text boxes, with a character counter where there is a limit;
  - picklists;
  - checkboxes;
  - link pickers, which open a searchable list that loads in batches (`products_options`) and shows the choice as a button, or as chips for several;
  - an image picker, which is a drop zone with a preview and a size limit, sent as a data URL;
  - matrix fields.
- An info icon appears beside a field that has something to say about itself.
- **Checks made before anything is sent** (`validators.js`): the `fieldValidators` that have a plain meaning are checked, such as required, email, integer and float, min and max length, range, mask, and ones that depend on another field. The rest, such as uniqueness, are left to Fusion Manage.
- **The footer** says "Loading the form...", "Ready to save." or "N to fix before you can save." Save is available only when nothing is left to fix. A checklist dialog lists every required field and everything entered that is not right, and each item jumps to its field.
- **Filters above the form** hide fields that do not match, such as "Required Fields Only" and a field search, and hide sections that are then empty.
- **Create** (`products_create`) builds one item request from the filled-in fields. A blank value is never sent. **Edit** reads the product first (`products_item`).
- **Update** (`products_update`) sends a `PATCH` of only the values that differ from what the product holds, and sends nothing if none differ. This means **an edit cannot clear a field**, because a blank is never sent.
- **When Fusion Manage refuses a write**, `fm/refusal.py` reads the answer loosely. A message is attached to the field it names, and a message that names no field is shown for the whole form. Anything not understood is shown as it was said.
- The Create button is shown according to the user's permissions: `may(client, workspace, "add_items")`. If the permissions cannot be read, the button is allowed, because Fusion Manage still refuses what the user may not do.

## 4. Assigning the open design to a product

This is the core action. **Choose a row, then press Assign Product** (`products_assign`).

### Finding the design's number

`OpenDesign` (`src/ui/actions/design_number.py`) takes the open design's reference on Fusion's UI thread, then resolves its **item number** on a worker thread. That number is what Fusion Manage finds the component by. If the design has no item number, the panel is told why.

### Choosing which revision

A component has one picklist option for each revision. The Manufacturing Data Model `itemUrn` is the same for the WORKING, RELEASED and PENDING versions, so the model cannot say which one to use. The add-in picks it from the picklist (`_latest_revision` in `src/publish/products.py`):

1. The **latest released revision**: the option that is not the working version (`[REV:w]`) and has the largest item id.
2. If the component has no released revision, the **working version**.

Both are told by item id: an option has the id of its item at the end of its link, and a later revision has a larger one. An option whose link ends in no id is an error (`app.product_option_no_id`): the revisions could not be told apart, so none is guessed.

### The outcome

`ProductService.assign` reads the product's current Primary Component and decides:

| Product's Primary Component | Result | What happens |
|---|---|---|
| Empty | `assigned` | `PATCH` sets the Primary Component field to the chosen revision. |
| Already the same revision | `same` | Nothing is changed. |
| A different component | `exists` | Nothing is changed yet. The panel asks: **Replace** or **Add as variant** (or Cancel). It names the current component and the design's number. |
| After choosing Replace | `assigned` | `PATCH` replaces the Primary Component. |
| After choosing Add as variant | `variant` | A row is added to the product's Grid tab (see below). |

### The question when the product holds something

`products_inspect` says how the design stands to the product (`primary_state` `same`, `revision` or `other`, and each grid row's `state`), and the page asks what to do (`openAssign` in `assign.js`): two cards, **Set Primary Component** and **Add As Variant**, and a step for each of Review and Details when they are needed. A card is disabled when it would change nothing:

- The design is the product's Primary Component at this revision (`same`): both cards are, each with "Already the primary component". `_assign_blocked` answers `same` for every mode, a variant included, so **Add As Variant** would change nothing either. The lead line then says `products.assign_same_note` (`chooseLead`), nothing is chosen, **Next** stays disabled, and the focus goes to **Cancel**. The rows that hold another revision are not offered then (`Update to`), as neither card can be chosen.
- A row of the Variants grid holds the revision: **Add As Variant** alone is disabled ("Already a variant of this product").

Otherwise the dialog opens with **Add As Variant** chosen when the product has a Primary Component, else **Set Primary Component**. When the product holds the design in a row at another revision, each such row has an **Update to {revision}** button under the cards once **Add As Variant** is chosen (`variant_update`).

The button at the foot says **Next** while a step follows and **Confirm** on the last step, and pressing it on the last step sends the request. A choice with no step after it says **Confirm** on the first step: **Add As Variant** when the Variants grid has no columns to fill in (`syncAssign`).

### The Variants grid when the Primary Component changes

A design is in one place or the other, not in both, so setting the Primary Component also tidies the Grid tab (`ProductService.assign`):

- The design that becomes the Primary Component leaves the Variants grid: every row whose linking cell is its item number (`number_matches` on the text of the cell, so any revision of it) is deleted (`DELETE .../views/GRID_VIEW/rows/{id}`) after the `PATCH`, and the answer says how many (`removed`). The revision is not looked up, so the grid column's picklist is not read for this. If a delete is refused, the error says that the Primary Component was changed, and why the row was not removed (`app.product_row_not_removed`).
- **Replace and keep** (`replace_move`) puts the Primary Component that is replaced into the Variants grid first, unless a row holds it already: a second row would be a copy. A refusal of that add leaves the product as it was.

### Adding a variant

`POST .../items/{id}/views/GRID_VIEW/rows` adds one row. Its linking column is set to the component. The same revision is looked up in **the column's own picklist**, which can differ from the Primary Component field's picklist. If that revision cannot be found exactly once, the add stops with a message to check the settings.

### What the user sees

A clean progress dialog, "Updating product - Adding your design to the product. This only takes a moment." There is no success banner. Errors show in the panel.

Several things are checked before the design is read or Fusion Manage is called, each with its own message (`assign` in `product_actions.py`):

- no row is chosen (`app.product_choose_first`);
- the Primary component field is not set in the settings (`app.product_no_primary_field`);
- the Variants linking column is not set, for a mode that adds or updates a row of the grid (`app.product_no_variants_column`);
- the mode is not one of the five, or an update names no row (`app.unknown_request`).

The same goes for the other requests of the page: one that is not formed as the page forms it (for example a list of changes that is not a list) is answered with `app.unknown_request`, and is not read as an empty one.

## 5. How a request travels

```
Palette JS  ->  bridge message "products_*"  ->  Python action (registered in product_actions.py)
     ^                                                   |
     |                                                   v
 polls "products_status"   <----  worker thread runs the Fusion Manage call (PickerReads._start)
```

- Fusion's palette handler never waits on the network. Each action answers "pending" with a token at once, runs on a worker thread, and the page polls `products_status` (every 300 ms) for the answer. An older answer that arrives late is dropped.
- The two windows share Python, and Python keeps each answer by its token, so a window makes its tokens apart from the other's: `v1`, `v2` and so on in the View window, `b1` and so on in the Browse window (`ask` in `products-page.js`).
- `palette_context` is the one question here that the bridge does not answer: the window's host does (section 3).
- `_in_workspace` is the wrapper every action uses. It answers at once if the feature is off or no workspace is set, and otherwise starts the work with a Fusion Manage client.
- Registered actions (`register_product_actions`): `products_views`, `_columns`, `_fields`, `_image`, `_picture`, `_design`, `_design_file`, `_open_file`, `_filter`, `_create_view`, `_rename_view`, `_delete_view`, `_rows`, `_form`, `_options`, `_variant_form`, `_inspect`, `_usage`, `_view`, `_contents`, `_create`, `_item`, `_update`, `_assign`, `_status`. The page listens for the answer of each (`bridge.on` near the end of `products-page.js`, and in `usage.js`), and `tests/test_products.py` checks that it does.

## 6. Where the code lives

| Area | Files |
|---|---|
| Settings model | `src/config/workspace_models.py`, `config_service.py`, `problems.py` |
| Settings UI | `src/ui/web/settings/index.html`, `js/workspaces.js`, `css/workspaces.css` |
| Ribbon, gate and panel hosts | `Fusion Manage Item Management.py`, `src/ui/ribbon.py`, `src/ui/availability.py`, `src/core/constants.py`, `src/ui/palette_host.py` (what a palette is for: `context`), `src/ui/product_mode.py` |
| Actions (bridge) | `src/ui/actions/product_actions.py`, `design_number.py`, `search_actions.py` (the shared `PickerReads`) |
| Create, edit, assign | `src/publish/products.py`, `item_requests.py` |
| Form model | `src/fm/workspace_form.py`, `sections.py`, `refusal.py`, `workspace_schema.py` |
| Views, rows and pictures | `src/fm/tableaus.py` |
| Permissions | `src/fm/permissions.py` |
| Page UI | `src/ui/web/products/index.html`, `css/products-page.css`, `js/products-page.js`, `assign.js`, `product-form.js`, `usage.js`, `browse.js`, `filters.js`, `product-views.js`, `sortable.js` (and shared `validators.js`, `form-controls.js`) |
| Strings | `resources/languages/en.json` (`products.*`, `app.product_*`, `data.portfolio_*`) |
| Tests | `tests/test_products.py`, `tests/test_palette_host.py`, `tests/test_products_page_wiring.py`, `tests/js/dom/products_page.test.js`, `test_workspace_form.py`, `test_tableaus.py`, `test_refusal.py`, `test_workspace_schema.py`, `test_portfolio_workspace.py`, `test_tableau_picture.py` |

## 7. How to run and test it

- **Python changes** need a full Fusion restart. **JS, CSS and HTML changes** only need the page reloaded.
- Tests: `uv run python -m unittest discover -s tests -t .`. The one known failure is `tests.test_paths` (DataDirError), which was there before this feature.
- The i18n tests require every key in `en.json` to be used and every `t()` key to be a literal string.
- The page has tests in `tests/js/dom/products_page.test.js`: the Grid tab of a product's details (whichever answer comes first), the cards and steps of the assign question, the product form (create, edit, a refusal, a form that cannot be read), Escape in the filters panel and a column's pop-up, and which of the two windows the page is, with the tokens of its requests. They run in a headless browser with the other page tests, or alone with `node tests/js/browser/run.mjs tests/js/dom/products_page.test.js` (set `MFG_TEST_BROWSER` to the browser's path to choose one).

## 8. Not done, untested or undecided

**Untested live in Fusion**
- View create, rename and delete.
- The Columns panel, including the new green funnel per column.
- That `[REV:C]` is really the expected released revision for the test component.
- Clearing a field in an edit, which is not possible by design (see section 3).
- Whether "Or" in the filter match rule maps to `ANY` in Fusion Manage.
- The revision lookup for link chips in the form.
- Two palettes made from one page: that each is told its own mode by its host, that both stay open and dock side by side, and that their requests do not meet (the tokens are kept apart, and a test covers that, but not in Fusion).
- Removing the Variants row of a design that becomes the Primary Component, against a real product.
- A grid whose layout cannot be read is an error (`ProductService._grid`); it used to be shown with the ids of its columns as their titles.
- A column the layout does not show is no longer added to the grid from the cells of a row. Every layout seen had its fields shown (`visibility` `ALWAYS`), so no change is expected.
- A component option whose link ends in no item id is an error (`app.product_option_no_id`); every link seen ends in one.
- The first screen says why when the design cannot be read (`products.usage_design_failed`), and a card or a table cell whose picture cannot be read says why on pointing at it. Python answers an unreadable picture as "" (not an error), so these show only for a refused request.
- The skeleton thumbnail of a card now sweeps like the lines beside it: a rule that set its background to none was taken out. It was compared in a headless Chrome by computed style, not seen in Fusion's own window.
- The tableaus answers are now read strictly (`src/fm/tableaus.py`; see `dev/tableaus.md`): a list of views that is not an object with `tableaus`, a description without `name` and `columns`, a fields list that is not a list, and a row without an item link are errors. Every answer seen had them.
- Reading the list of views no longer re-reads the field titles (it cost about a second each time). The titles are read when the rows or the Filters panel need them, so a failed read shows there and not on the list.
- A page or size the page never sends, and a filter value over 500 characters, are refused by `rows` and `save_filters`. They used to be clamped or cut. A column given as a bare id is refused too: only the key is read.

**Not filled in**
- The Portfolio kind has no schema, so there is no workspace layout check.

**Where used**
The first screen of the View window (`usage.js`, `products_usage`) now shows where the open design is used. This note's earlier plan for it (a tab in the Assign Product panel) was replaced by that screen and has not been rewritten here.
