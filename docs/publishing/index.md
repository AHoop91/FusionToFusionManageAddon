---
title: Publishing
---

# Publishing

**What you'll do here:** turn a released design into manufacturing items in Fusion Manage. You build the manufacturing Bill of Materials (BOM) beside the design's own BOM, publish it, then attach STEP files and drawings.

Items and BOMs are sent by **Publish**. STEP files and drawing PDFs are different: they are **never sent by a publish** and are uploaded one at a time by you. See [Technical representations are manual](#technical-representations-are-manual).

## Quick steps

1. Open the saved design.
2. Right-click the top-level component and choose **Publish Fusion Manage Item**.
3. Choose the Bill of Materials to work on, or create a new one ([Choose a Bill of Materials](#choose-a-bill-of-materials)).
4. Build the **Fusion Manage** side. **Drag** lines across from **Fusion Component**, or use **Quick Add** to copy them all ([Drag and drop](#drag-and-drop)).
5. Adjust quantities and positions, split lines, and open the [Details Panel](#details-panel) to check the **New** or **Update** marks.
6. Click **Publish**, and follow it in the [Job Queue](../job-queue/index.md).
7. Optional: attach a [STEP file](../export/index.md#step-file) or [drawing PDF](../export/index.md#drawing-representation).

Review the result in the [Item Panel](../item-panel/index.md).

## In this page

| Section | Read it when |
|---|---|
| [Open the Publish panel](#open-the-publish-panel) and [Choose a Bill of Materials](#choose-a-bill-of-materials) | You are publishing for the first time. |
| [Bill of Materials](#bill-of-materials), [Drag and drop](#drag-and-drop) and [Line actions](#line-actions) | You are building or editing the manufacturing BOM. |
| [Create a new item](#create-a-new-item), [Quick Add](#quick-add), [Automatic Renumber](#automatic-renumber) and [Add Existing Part](#add-existing-part) | You need a line the design does not have. |
| [Details Panel](#details-panel) | You want to see what publishing will change on an item. |
| [Publish](#publish) | You are ready to send. |
| [Item Creation](#item-creation) and [Item Update](#item-update) | You want to know what is created, changed or never overwritten. |
| [Export](../export/index.md) | You are attaching a STEP file or a drawing. |

## Before you start

- You are signed in and the Items workspace is configured ([Installation and Authentication](../getting-started/installation.md), [Item Workspace](../configuration/index.md#item-workspace)).
- The design is saved and its components have item numbers. Items in Fusion Manage are matched by item number.
- Your Fusion Manage user holds the permissions listed in the Items workspace: View Items, Add Items, Edit Items, View BOM, Add To BOM and Edit BOM. Otherwise the panel shows a "no access" message naming what is missing.

## Open the Publish panel

Publishing always starts from the top of the design, so open the design first (a drawing cannot be published). There is no Publish button on the ribbon. Use either of these:

1. **From the design.** Right-click the top-level component in the browser and choose **Publish Fusion Manage Item**. The entry is offered on the top-level component only.
2. **From the Item panel.** Select the component and choose **Open Fusion Manage Item**, then do one of the following:
    - If the item is not in Fusion Manage yet, click **Publish to Fusion Manage**.
    - Open the **Actions** (**...**) menu and choose **Republish**. It is offered whenever a design is open.
    - If the tab's pill shows **Out of date**, click it to open the report, then click **Republish**.

    The Item panel closes as the Publish panel opens.

The panel shows the design's thumbnail and summary at the top, and below it the **Bill of Materials** editor. The thumbnail arrives a moment after the rest, so you can start working while it loads. Nothing is written to Fusion Manage until you click **Publish**, and every edit can be undone.

## Choose a Bill of Materials

A design can have more than one manufacturing Bill of Materials in Fusion Manage, for example one for each region. When it does, the panel first asks which one to work on.

![The Publish panel before a Bill of Materials is chosen: the design summary, the Bill of Materials picker showing None yet, and the list of three Bills of Materials to choose from](../images/publish-start.png){ width="900" }

| # | Part | What it shows |
|---|---|---|
| 1 | Design summary | The thumbnail, item number, file name and description of the open design |
| 2 | **Refresh** | Reads the design and Fusion Manage again |
| 3 | **Bill of Materials** picker | The Bill of Materials being worked on. It reads **None yet** until you choose one |
| 4 | **+** button | Creates a new Bill of Materials ([below](#create-a-new-bill-of-materials)) |
| 5 | The list | Click a row to open that Bill of Materials. Use the search box to narrow a long list |
| 6 | **Publish** | Stays disabled until a Bill of Materials is open |

With only one Bill of Materials the panel opens it for you. For a design with none, the **Fusion Manage** side starts as a copy of the design's own structure.

### Switch Bills of Materials

Open the **Bill of Materials** picker at any time to switch to another one. Its last entry, **New Bill of Materials**, creates a new one.

### Create a new Bill of Materials

Click **+**, or choose **New Bill of Materials** in the picker.

![The New Bill of Materials box with the design's item number and a hyphen typed in the number field, and the Cancel and Create buttons](../images/publish-new-bom.png){ width="450" }

| # | Part | What it does |
|---|---|---|
| 1 | **+** button | Opens the box |
| 2 | Number field | Starts from the design's item number and a hyphen. Finish the number, or change it to use another one |
| 3 | Hint | Explains where the number comes from |
| 4 | **Create** | Adds the Bill of Materials to the picker and opens it |
| 5 | **Cancel** | Closes the box without creating anything |

The add-in first checks that no item in the workspace already has the number. Nothing is made in Fusion Manage until you click **Publish**.

## Bill of Materials

The editor has two panes side by side.

- **Fusion Component** (left) is the design's own BOM, read from Fusion. It is read only.
- **Fusion Manage** (right) is the manufacturing BOM that this design publishes to. You edit it here.

![The Bill of Materials editor with the picker open: the search box, the Fusion Component pane with its colour bar, and the Fusion Manage pane with an extra manufacturing line](../images/publish-editor.png){ width="900" }

| # | Part | What it shows |
|---|---|---|
| 1 | **Bill of Materials** picker | Switch between the Bills of Materials of this design |
| 2 | **New Bill of Materials** | Creates another one |
| 3 | Search and filter | Finds lines in both panes. See [Search and filter](#search-and-filter) |
| 4 | **Fusion Component** pane | The design's BOM. Point at a line for its actions, or drag it across |
| 5 | **Fusion Manage** pane | The manufacturing BOM. Drop lines here and edit them |
| 6 | Colour bar | How much of the design's BOM is in the manufacturing BOM |
| 7 | Green tick | The whole line is already in the Fusion Manage BOM (blue when a purchased part stands for it) |
| 8 | Quantity box | Click it to change the quantity |
| 9 | Manufacturing line | A line of manufacturing's own, such as oil, that is not in the design. It is kept unless you remove it |

A line shows its position, **item number - name** and quantity. Click the chevron to open or close an assembly. A coloured bar at the left of a line in **Fusion Manage** marks a change you have made, and the **i** icon beside the quantity says what changed, for example *New line: added to Fusion Manage when you publish* or *Quantity changed from 2 to 3*. Lines that only Fusion Manage has, such as manufacturing lines, are never deleted unless you choose **Remove** on them.

### The colour bar

The bar under **Fusion Component** has up to three parts, each as wide as its count:

| Colour | Meaning |
|---|---|
| Green | Lines of the design already added to Fusion Manage |
| Amber | Lines added with a different total quantity |
| Red | Lines that are missing from Fusion Manage |

Click a part to show only those lines, with the assemblies above them greyed. Click it again to show everything.

### Search and filter

Type in the search box to find item numbers and names in **both** panes. Press **Enter** to step through the matches. A small badge shows how many were found and where. Click the **funnel** to show only the matching lines: the assemblies above a match stay, greyed.

### Select several lines

Click a line to select it. **Ctrl**-click adds or removes a line and **Shift**-click selects a range. A line action or a drag then applies to every selected line, and the tooltip says how many (for example *Remove from the bill of materials (3 selected lines)*).

## Toolbar

The toolbar sits above the panes.

![The toolbar above the Fusion Manage pane, with eight numbered buttons](../images/publish-toolbar.png){ width="500" }

| # | Button | What it does |
|---|---|---|
| 1 | **Collapse All** | Closes every assembly except the top |
| 2 | **Expand All** | Opens every assembly |
| 3 | **Undo** | Takes back your last edit |
| 4 | **Redo** | Brings back what you took back |
| 5 | **Add Existing Part** | Opens the picker to add items that are already in Fusion Manage ([Add Existing Part](#add-existing-part)) |
| 6 | **Create New Item** | Makes a new item in Fusion Manage and adds it to the BOM ([Create a new item](#create-a-new-item)) |
| 7 | **Quick Add** | Makes the Fusion Manage BOM a copy of the design's BOM ([Quick Add](#quick-add)) |
| 8 | **Automatic Renumber** | Numbers the lines 1, 2, 3 in the order shown ([Automatic Renumber](#automatic-renumber)) |

Every move, add, remove, quantity change, split and renumber is one step you can undo and redo.

## Drag and drop

**Drag and drop is the quickest way to build the manufacturing BOM.** Press on a line and move the pointer. After a few pixels the line follows it. Drop it where it should go.

### From Fusion Component to Fusion Manage

Drag a line from the left pane into the right pane to add it to the manufacturing BOM.

- **An assembly brings its lines.** Dragging an assembly adds it with everything under it. Hold **Alt** as you drop to add only that line.
- **Several at once.** Select the lines first, then drag any of them. They all go.
- **Quantities are kept in step.** If Fusion Manage already holds some of a line, a drop adds what is left. With 4 in the design and 1 already added, a drop adds 3 to the same line. A line with none left is refused, and a message says why.
- **A line that cannot be published** (for example one with no item number) is refused with the reason.

### Within Fusion Manage

Drag a line inside the right pane to move it: to another place in the same assembly, or into another assembly. Its quantity goes with it, and the lines are renumbered when you publish.

### Where a line lands

A marker shows the place as you drag. It depends on where the pointer is over the line you are dropping on:

| Pointer is over | The line goes |
|---|---|
| The **top quarter** of a line | Before that line |
| The **bottom quarter** of a line | After that line |
| The **middle** of a line | Inside it, as one of its lines |
| Empty space in the pane | At the end of the BOM |

Any line in **Fusion Manage** takes lines dropped on its middle, so you can build a manufacturing sub-assembly for a part the design has no lines for. A line cannot be dropped inside itself. Near the top or bottom edge of a pane, a drag scrolls it, so you can reach lines out of view.

!!! tip "Prefer buttons to dragging?"
    Every drag has a button as well. **Add to assembly** moves a line to a chosen assembly, **Set Position** puts it at a chosen number, and the **+** icon on a Fusion Component line adds it. See [Line actions](#line-actions).

## Line actions

Point at a line to show its actions. A grip appears at the left of them. Drag it to move the line.

![A line of the Fusion Manage pane with its actions shown: the grip, show details, set position, split quantity, add to assembly and remove, beside the quantity box](../images/publish-line-actions.png){ width="900" }

| # | Action | What it does |
|---|---|---|
| 1 | Grip | Drag to move the line |
| 2 | **Show details** | Opens the [Details Panel](#details-panel) for the line |
| 3 | **Set Position** | Gives the line a position number |
| 4 | **Split Quantity** | Moves part of the quantity to another assembly. Greyed out when the quantity is 1 or less |
| 5 | **Add to assembly** | Moves the line into an assembly you choose |
| 6 | **Remove from the bill of materials** | Takes the line out of the Fusion Manage BOM |
| 7 | Quantity box | Click it, type a number above 0, then press **Enter** |

A line in **Fusion Component** has **Show details** and a plus icon to add it. If **Make or buy** is set up in Settings ([Make or buy](../configuration/index.md#make-or-buy)), it also has **Create Purchased Version of ...** to make a bought version of that part.

### Set Position

**Set Position** gives the line the position number you type. Any whole number from 1 is allowed, and the other lines keep their numbers.

![The Set Position box open from the Set Position action, with the New position number field and the Set button](../images/publish-set-position.png){ width="600" }

| # | Part | What it does |
|---|---|---|
| 1 | **Set Position** action | Opens the box for the line |
| 2 | **New position number** | Shows the current number. Type the one you want |
| 3 | **Set** | Applies it. The box says so if the number is not a whole number, or another line in the assembly already has it |

Publishing keeps the numbers you set. A line you later move or drag loses its set number, and **Automatic Renumber** clears them all.

### Split Quantity

**Split Quantity** moves part of a line's quantity into another assembly. For example, a line of 2 with 1 moved leaves 1 where it was and puts 1 in the assembly you choose. If that assembly already has the same item, the quantity is added to its line.

![The Split Quantity box: the quantity to move, the search box and tree of assemblies to move it to, and the Split button](../images/publish-split.png){ width="600" }

| # | Part | What it does |
|---|---|---|
| 1 | **Split Quantity** action | Opens the box. Greyed out when the quantity is 1 or less |
| 2 | **Quantity to move** | A number above 0 and less than the line's quantity |
| 3 | **Move to assembly** | The tree of the Fusion Manage BOM. Choose the assembly the quantity goes to |
| 4 | Search | Finds an assembly by item number or name |
| 5 | **Split** | Makes the split |

The line's own assembly, and any assembly inside the line, cannot be chosen.

### Add to assembly

**Add to assembly** moves a line, or every selected line, into an assembly you choose.

![The Add to assembly picker open from the Add to assembly action, showing the Fusion Manage tree](../images/publish-add-to-assembly.png){ width="600" }

| # | Part | What it does |
|---|---|---|
| 1 | **Add to assembly** action | Opens the picker for the line |
| 2 | Search | Finds an assembly in a large BOM. The **X** leaves without moving |
| 3 | The tree | Click the assembly the line goes into |

## Create a new item

**Create New Item** makes an item in Fusion Manage straight from the panel, for example a manufacturing assembly or a part that does not exist yet. It is added to the BOM, inside the assembly you have selected, or at the end.

![The Create New Item form over the Publish panel: the Basic section, required Number and Title, Description and other fields, the Image drop zone, and the Create item and Cancel buttons](../images/publish-create-item.png){ width="900" }

| # | Part | What it does |
|---|---|---|
| 1 | Section header | Folds and unfolds a group of fields. A section with a problem opens by itself |
| 2 | **Number** | Required. The number must not already belong to an item |
| 3 | **Title** | Required |
| 4 | Other fields | The rest of the form comes from your Items workspace, so your fields may differ. Required fields are starred |
| 5 | **Image** | Drag and drop a picture onto the zone, or choose a file. It is sent with the new item |
| 6 | **Create item** | Creates the item in Fusion Manage and adds it to the BOM |

If Fusion Manage refuses the item, the form stays open with what you typed, a banner at the top says why, and the fields to fix are marked. You need **Add Items** permission to create an item.

## Quick Add

**Quick Add** makes the **Fusion Manage** BOM a copy of the design's BOM, with the same item numbers and quantities. It is the fastest start for a new Bill of Materials.

![The Match to Fusion Component confirmation: it replaces the lines of the Fusion Manage Bill of Materials with the Fusion Component structure, and asks Are you sure you want to override Fusion Manage](../images/publish-quick-add.png){ width="900" }

| # | Part | What it does |
|---|---|---|
| 1 | Explanation | Replaces the lines with the design's structure. Nothing is sent until you publish, and you can undo it |
| 2 | Question | Asked only when the Fusion Manage BOM already has lines |
| 3 | **Match and override** | Makes the copy |
| 4 | **Cancel** | Closes the box with no change. It is the box's default |

A line that Fusion Manage already has with the same item number under the same assembly stays that line. The design supplies its order and quantity. Lines the design does not have are marked as removed, and lines Fusion Manage does not have are marked as new. If the design has no lines to match, Quick Add says so.

## Automatic Renumber

**Automatic Renumber** numbers the lines of every assembly 1, 2, 3 in the order shown. It asks you to confirm first. If the lines are numbered that way already, it tells you so. Nothing is sent until you publish, and you can undo it.

## Add Existing Part

**Add Existing Part** (button 5 on the [toolbar](#toolbar)) opens a picker that searches the Items workspace so you can add items that are not in the design.

![The picker for adding existing items: the search box, the version drop-down and Search, the Filter pane with Add Row and Add Group, the results with their checkboxes, and Show only selected, Cancel, Clear and Add to BOM at the bottom](../images/add-items.png){ width="900" }

- With nothing typed the picker lists every item of the workspace; **Search** applies the search box and the filters.
- The search box matches the item descriptor. The **Filter** pane on the left narrows the results by property: choose a property and a value (a drop-down for properties with a fixed list). **Add Row** adds another property to the group and **Add Group** starts a new group. Rows of a group, and groups, are joined by **AND** or **OR**; the Items workspace is always applied on top.
- Results load 25 at a time as you scroll. When some of them are hidden (see below), the picker reads on until it has 25 to show, or the matches run out. The count above the list is of the items it shows, so it ends as, for example, "61 of 61". Tick the items to add; selections survive searching and paging, and **Clear** unticks them all.
- The bar under the list shows how many items are selected. **Show only selected** narrows the list to the ticked items, so you can review them before adding. **Cancel** closes the picker without adding anything.
- Items the Bill of Materials already holds, or that you have already added in the panel, are hidden. Turn on **Show hidden items** to see them ticked, greyed out and locked.
- Next to **Search** a version picker chooses the latest or the working version of the items. **Add to BOM** in the footer adds the ticked items; **Show only selected** is disabled until something is ticked.
- Added items appear in the Fusion Manage BOM inside the assembly you have selected, or at the end. Take one out again with its **Remove** action before publishing.

## Details Panel

Click the magnifier (**Show details**) on a line in either pane to open the **Details Panel** beside the BOM. A plain click on a line only selects it. The panel closes with its **X**, with **Escape**, or when the BOM is read again or the line is removed.

![The Details Panel beside the Fusion Manage pane: the Overview, Item and Files tabs, the Update pill, and the Component and Fusion Manage columns with a status dot for each property](../images/publish-details.png){ width="900" }

| # | Part | What it shows |
|---|---|---|
| 1 | **Show details** | Opens the panel for the line |
| 2 | Tabs | **Overview** compares the properties. **Item** shows the Fusion Manage item's own fields. **Files** lists its attachments, with a count |
| 3 | Status pill | What publishing will do for the component. See the table below |
| 4 | **Component** and **Fusion Manage** columns | The value in Fusion beside the value in Fusion Manage |
| 5 | Converted value | A value converted to the units of the Fusion Manage field. Hover for the original |
| 6 | Status dot | Green when the values match, amber when publishing will update Fusion Manage. Hover for what happens |
| 7 | Divider | Drag it to resize the panel. Double-click to reset |

A line that only Fusion Manage has, such as a manufacturing line, has no Fusion component to compare. The panel says so and shows the item.

### Status in the Details Panel

The pill at the top right of the Details Panel shows what publishing will do for the component:

| Status | Meaning |
|---|---|
| **New** | No item exists in Fusion Manage yet; publishing creates it. See [Item Creation](#item-creation). |
| **Update** | The Fusion Manage value differs; publishing changes it. See [Item Update](#item-update). |
| **Up to date** | The mapped property values already match. A default value to send again, or a missing component link, is not shown here but is still sent with a publish. |
| **Shared number** | Several Fusion Manage items have this number. Fix it in Fusion Manage: publishing fails until then. |
| **Error** | Fusion Manage could not be read for this item. |

Properties with no mapping are listed as not published. Mapped properties are listed first so you see what will change. A **New** item shows the properties that would be sent, with no Fusion Manage column.

### Lines that cannot be published

A line the add-in cannot publish is left out, and the panel says why. Fix it in Fusion Manage or remove the line from the structure:

- **No item behind it.** A new manufacturing assembly that is not yet an item cannot be published. Create the item first ([Create a new item](#create-a-new-item)).
- **No item number, or a shared one.** The component has no item number, or Fusion Manage holds several items with it.
- **The same assembly in two places with different lines.** Fusion Manage keeps one BOM for an item, so make the lines the same in each place.

## Publish

1. Review the BOM and details. **Refresh** reads the design and Fusion Manage again.
2. Optionally use **Add Existing Part** to include existing Fusion Manage items in the BOM (see [Add Existing Part](#add-existing-part)).
3. Click **Publish**. The button is enabled once the BOM has loaded. It stays disabled until a Bill of Materials is open, and when the design's own item number is shared.

A progress dialog appears with up to three bars, one after the other, each with a percentage. **Reading** shows only when the Bill of Materials has levels that are not read yet: **Publish** reads and compares them first, counting the lines so far, and the bar turns green with the number of items found when it is done. **Validating** looks up every item number in Fusion Manage. If a number belongs to several items, or Fusion Manage cannot be searched, the run stops there and nothing is written (see [Item numbers that several items carry](#item-numbers-that-several-items-carry)). Once validation is complete and green, **Publishing** fills as the items are created or updated and then as the requests of the Bill of Materials are sent (each add, update, removal or renumber counts as one). You can close it; the run continues in the background and you can keep working in Fusion, even in another design. Closing it while **Reading** is still going drops the publish. Use **Cancel publish** to stop: items already processed are kept in the run's folder, the rest are not published.

Under the bars the dialog shows the time elapsed and a tally of **Successful**, **Failed** and **Pending** items. A **Skipped** box is added when items were left out on purpose.

![The progress dialog: the Reading bar complete, the Validating bar at 48% and the Publishing bar at 0%, the time elapsed, and the Cancel publish and Close buttons](../images/publish-progress.png){ width="482" height="443" }

### What a run does

1. Reads each item's properties from the Data Model and compares them with Fusion Manage (up to five items at once).
2. Downloads the thumbnail, for each item that is created or updated. It is attached only when a thumbnail is mapped to an image field; otherwise nothing is downloaded.
3. Writes a request file for each item, then sends it: a `POST` creates an item, a `PATCH` updates one.
4. Once **every** item exists, sends the BOM changes of each parent assembly. BOMs go last so that new parents and children already have IDs. Removals, updates and renumbers go first, up to five requests at a time; once they are all done, the adds follow, also up to five at a time. A line is therefore freed before another takes its position.

When the run ends, the progress dialog turns into the result. It reads **Publish complete** when every item went through, **Completed with errors** when some failed (see the [Job Queue](../job-queue/index.md) for the reasons), **Publish cancelled** after **Cancel publish**, **Validation failed** when the item numbers could not be checked or several items carry one (Publishing shows *Not started*), or **Publish failed** when the run could not finish after validation.

![The Publish complete dialog: the Reading, Validating and Publishing bars all at 100%, 42 Successful, 0 Failed and 0 Pending](../images/publish-complete.png){ width="483" height="448" }

If you closed the dialog, Fusion shows a message box instead when the run completes or completes with errors (titled **Publish completed with errors**; nothing is shown for a cancelled run), with **Total Items Processed**, **Total Items Created** and **Total Items Updated**, and, for any failure, the item and the reason.

The run itself is shown in the [Job Queue](../job-queue/index.md), and if something fails you can send it again with [Request Files and Retry](../job-queue/index.md#request-files-and-retry).

## Technical representations are manual

A publish sends item data, the BOM and the thumbnail. It does **not** attach a STEP file or a drawing PDF. Those are uploaded manually, so you decide what goes to the supply chain, for which items, and when. See [Export](../export/index.md).

## What is and is not sent

- Mapped properties with no value in the Data Model are never sent. On a create the run records "No value in the Data Model, not sent" with the field names. On an update, a value Fusion Manage already holds is kept: Fusion having none never clears it. Only a real difference, such as Steel in Fusion and Plastic in Fusion Manage, is pushed.
- Properties are only ever added or changed. The add-in does not delete items, and removes a BOM line only when you choose **Remove** on it.
- A component whose item number is shared with another component is not published. See [Item numbers that several items carry](#item-numbers-that-several-items-carry).

## Item Creation

When a component has no item in Fusion Manage yet, publishing **creates** one.

### When an item is created

For each component in the Publish panel, the add-in searches the Items workspace for an item with the component's **item number**. If nothing is found, the **Details Panel** shows **New** for it and a publish creates it. A design that is not in Fusion Manage at all has no status on its BOM lines, because there is nothing to compare them with. If an item is found, see [Item Update](#item-update).

The search is by item number only. Make sure your workspace maps **Item Number** to the Fusion Manage field that holds it (`NUMBER` in the default mapping). In Fusion Manage, that field must also be part of the Items workspace's item descriptor, or existing items are not found. See [The item number](../configuration/index.md#the-item-number).

### What a new item receives

A new item is created with:

| Content | Where it comes from |
|---|---|
| Every **mapped property** that has a value | The Manufacturing Data Model, through your [field mapping](../configuration/index.md#item-workspace) |
| Every **default value** | Your workspace settings. Default values are set on every new item |
| The **thumbnail** | The Data Model, when the thumbnail is mapped to an image field |
| The **component link** | The Fusion Manage component for the part, when a linking field is chosen |

How values are prepared:

- **Picklist fields** receive the matching option. A value that matches no option is left out and recorded, and the rest of the item is still created. See [Picklists](../configuration/index.md#picklists).
- **Number fields** are rounded to the precision the Fusion Manage field takes.
- **Empty values** are not sent. The run records *No value in the Data Model, not sent*, with the field names.

### Order of creation

Every component is created or updated first, **then** the BOM lines are sent. A BOM line needs both the parent and the child to exist, so BOMs always go last. See [Bill of Materials](#bill-of-materials).

If an item fails to be created, the other items carry on. The failed item's BOM is skipped, because the item is not there for it. You can retry from the [Job Queue](../job-queue/index.md#request-files-and-retry): what Fusion Manage already accepted is skipped, so nothing is created twice.

### Permission needed

Creating an item needs **Add Items** in the Items workspace.

### What does not happen

Creating an item does not attach a STEP file or a drawing PDF. Those are uploaded by you afterwards, only for the items you choose. See [STEP File](../export/index.md#step-file) and [Drawing Representation](../export/index.md#drawing-representation).

### After creation

The run reports **Total Items Created**. Open the new item in the [Item Panel](../item-panel/index.md) to check it.

## Item Update

When a component already has an item in Fusion Manage, publishing **updates** it, and only where something differs. Publishing the same design twice is safe.

### When an item is updated

The add-in searches the Items workspace for the component's item number.

| Result of the search | What happens |
|---|---|
| One item found | The item is compared with the design and updated where needed |
| No item found | The item is created. See [Item Creation](#item-creation) |
| Several items found | The status is **Shared number**. The run fails before it writes anything: fix the number in Fusion Manage (see [Item numbers that several items carry](#item-numbers-that-several-items-carry)) |

### What an update sends

An update sends only what has changed:

- **Mapped properties whose values differ.** These are the ones marked **Update** in the Details Panel.
- **Default values the item does not hold.** A default value is sent again when the item's field does not hold it, so a value someone changed in Fusion Manage is set back to the default. A field already holding the default is left alone.
- **The component link, if the item lacks it.**
- **The thumbnail.** Images cannot be compared, so the thumbnail is sent with every update, even when nothing else differs. An item with a mapped thumbnail is therefore updated by every publish.

If nothing differs and no thumbnail is mapped (or the component has none yet), **no request is sent** and the run records *Fusion Manage already has the same values*. Such an item is not counted as updated.

Numbers are compared at the precision of the Fusion Manage field. If the field already holds the number at its precision, it is not sent again.

### What is never overwritten

An update never changes:

- **A value Fusion Manage holds where Fusion has none.** Publishing never blanks a field.
- **Fields you have not mapped.** Anything entered in Fusion Manage that is not part of the mapping is untouched. This is how the manufacturing information added after publishing survives a later publish.
- **The item's lifecycle state and workflow.** Fusion Manage owns them.
- **BOM lines that only Fusion Manage has.** They are kept unless you choose to remove them. See [Bill of Materials](#bill-of-materials).

!!! tip "Engineering changes"
    When a design changes after it was published, publish again. Items that still match are skipped, items that differ are updated, and what Manufacturing added in Fusion Manage is preserved.

### Item numbers that several items carry

The add-in asks Fusion Manage for items whose descriptor matches the component's item number, and uses the item when exactly one comes back. When more than one comes back it does not guess, and nothing can be published until the number belongs to one item. This happens when two items in the workspace carry the same item number. Fusion Manage does not stop that, for example when items were created by hand or imported. The fix is in Fusion Manage: renumber or remove the extra items, then refresh the panel.

- **In the panel.** Open the component's details. The status is **Shared number**, and the Details Panel lists the Fusion Manage items that carry the number. A design whose own number is shared is not compared: the Bill of Materials says so, and **Publish** and **Add Existing Part** stay disabled.
- **When you publish.** Before anything is written, the run looks up every item number in Fusion Manage. If any number is carried by several items, the whole run fails and nothing is published. The progress dialog shows the Validating bar failed and Publishing not started. While the numbers are looked up, each row of the Bill of Materials shows a spinner, then a green tick, or a red cross when several items carry its number. The crosses stay after the failure, and the panel does not refresh, so you can find the items to fix. The run does not appear in the Job Queue. Nothing is partly published, so after you have fixed Fusion Manage you publish again.
- **If the look-up fails.** If Fusion Manage cannot be searched, the run fails the same way, because the numbers cannot be known to be unique.

The [Item Panel](../item-panel/index.md#when-several-items-are-made-from-the-component) asks which item you mean, and remembers the item you pick. When several items are made from the component, the Export window opens on the same table of items; pick one and the options follow, with **Change item** at the top right to choose again. **Attach to the component instead** skips the choice.

A BOM line of an assembly that matches several items is left without a status for the same reason. Fix it by removing the duplicate in Fusion Manage.

### Permission needed

Updating an item needs **Edit Items** in the Items workspace.

### After the update

The run reports **Total Items Updated**. Open the item in the [Item Panel](../item-panel/index.md) to check the result.


## How the Bill of Materials is sent

The Publish panel compares the Fusion Manage BOM you have built with the BOM already in Fusion Manage, line by line, and sends only the differences. Lines that only Fusion Manage has are never deleted automatically, because manufacturing often adds lines such as oil or panels. They go only when you choose **Remove**.

### Large designs

The whole Bill of Materials is read in one go, a page of 250 lines at a time, and the panel shows how many lines it has read so far. The add-in never shows part of a BOM as if it were all of it. If a read is bigger than the add-in can handle, the panel says so instead of showing the structure:

- More than **25,000 lines** in one read.
- Nested **50 levels deep or more**.
- A component that contains itself.

### What gets sent

Each change becomes one request against the parent item's BOM:

| Operation | Request |
|---|---|
| Add a line | `POST` to the parent's `bom-items` |
| Change a quantity | `PATCH` with the new quantity |
| Renumber a kept line | `PATCH` with the new BOM item number |
| Remove a line | `DELETE` |

They are ordered so a line is freed before another takes its number: remove, renumber, update, add.

All BOM requests are sent **after** every item exists, one parent at a time. A failure stops only that parent; the others carry on. Adding a line the BOM already has is reported by Fusion Manage as a duplicate; the add-in logs it and treats it as done, so no failure is recorded. See [Request Files and Retry](../job-queue/index.md#request-files-and-retry) for sending it again.
