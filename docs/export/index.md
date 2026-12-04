---
title: Export
---

# Export

**What you'll do here:** attach a STEP file, or a PDF, DWG or DXF of a drawing, to the item in Fusion Manage that a design makes.

Files are **never sent by a publish**. You export them one at a time, so you decide what goes to the supply chain, for which items, and when. The item must already exist: publish it first ([Item Creation](../publishing/index.md#item-creation)).

## Quick steps

1. Open the saved design or drawing.
2. Choose **Manage ▸ Export ▸ Export**, or right-click a component and choose **Export STEP File** (in a drawing, **Export PDF**).
3. Check the item, the format and where it attaches to ([The Export window](#the-export-window)).
4. Click **Export**, then **Done**.

Check the file on the **Files** tab of the [Item Panel](../item-panel/index.md#files).

## In this page

| Section | Read it when |
|---|---|
| [The Export Window](#the-export-window) | You want to know what each choice in the window does. |
| [STEP File](#step-file) | You are attaching a 3D file of a component. |
| [Drawing Representation](#drawing-representation) | You are attaching a drawing as PDF, DWG or DXF. |

## The Export Window

**Export** (in the **Export** panel of the **Manage** tab) opens one small window for every file the add-in can attach.

**When several items are made from the part,** the window first shows a table of them, as the [Item Panel](../item-panel/index.md#when-several-items-are-made-from-the-component) does, found by the lineage and asset ID of the part's record in the Components workspace. Pick the item the file goes to and the options follow. **Attach to the component instead** skips the choice. With one item there is no table: it is picked for you.

![The table the Export window shows when several items are made from the part: the Several items for PN-000701 found heading, the Please select an item prompt, the Attach to the component instead button, a search box, and a table of PN-000701, PN-000701-US and PN-000701-FR with their descriptors](../images/export-several-items.png){ width="900" height="588" }

The options are two cards under a header that names what is exported (its thumbnail, item number and name; a grey bar stands where the item number is read). **Change item** at the top right brings the table back. It is there only when **Attach to** is **Item** and several items were found.

![The Export window with an item picked: the Change item button at the top right, Format set to STEP, Attach to set to Item, the Link row with Open in Fusion Manage, and the Attachment card for PN-000701.step marked Up to date at version 6](../images/export-window-item.png){ width="900" height="588" }

1. **Format**, **Attach to** and **Link**, in the first card.
    - **Format** is what the open document can be exported as: a **design** makes a **STEP** file; a **drawing** makes a **PDF**, **DWG** or **DXF**. The window names what is being exported: the selected component of a design (else the whole design), or the top of a drawing.
    - **Attach to** is **Component** or **Item**. **Component** attaches the file to the part's record in the Components workspace: its **working version**, when the part has several revisions. **Item** attaches it to the item of the part in the Items workspace. When the window opens it checks, in Fusion Manage, that you may attach files to each workspace (**View Items**, **Add Attachments** and **Edit Attachments**; the last is for a new version of a file already there). A choice you may not use is greyed out and a note says why. If the Items workspace is not set up in Preferences, **Item** says *Item is not configured. Complete it in Preferences.* and a usable choice is made for you: the default for that format in **Preferences ▸ Export** if it can be used, otherwise the first usable one. **Component** is also greyed out when the connection is invalid or there is no Components workspace. **Item** is also greyed out, with the reason beside it, when the Items workspace has lost its lineage or asset ID field in Fusion Manage ([Lineage and asset ID fields](../configuration/index.md#find-the-items-of-a-design)): **Component** stays available, so you can still export.
    - **Link** shows the record the file goes to, the item picked or the component, and **Open in Fusion Manage** opens its page in your browser.
2. **Attachment**, in the second card: the file name and its state; the version, size, and when and by whom the file already in Fusion Manage was last changed; and what **Export** will do (a new version of the file, or the file attached for the first time). The state compares that file with the last save of the open design or drawing, as the amber mark on the [Files tab](../item-panel/index.md#files) of the Item Panel does:
    - **Up to date**: the file was uploaded after the last save.
    - **Out of date**: the document was saved after the file was uploaded, so the file does not show the latest save.
    - **Unsaved changes**: the document has changes that are not saved, so an export may differ from the file.
    - **Not known**: when the document was last saved, or when the file was uploaded, could not be read.
    - **New file**: no file of that name is attached yet.

![The Export window with Attach to set to Component: the Link row for the component, and the Attachment card for PN-000701.step marked Out of date at version 10, with the note that exporting adds a new version of the file](../images/export-window-component.png){ width="900" height="588" }

Choose **Export** and the window stays open and shows the progress: **Find item**, the file being made, and **Upload**, with a percentage where one can be measured. It then says how it went. On success it reads *Export complete* with where the file went, and **Done** closes it. On a failure it reads *Export failed* with the reason; **Try again** takes you back to the choices, and **Close** closes the window. **Cancel** closes the window before an export starts. The file is named after the item number and a file of the same name is replaced by a new version. See [STEP File](#step-file) and [Drawing Representation](#drawing-representation).

The right-click entries (**Export STEP File**, **Export PDF**) open this window for the component or drawing you clicked. The **Actions** menu of the [Item Panel](../item-panel/index.md) does not: it exports in one step and always attaches to the item.

## STEP File

The add-in can attach a **STEP file** of a component to its Fusion Manage item, so the wider supply chain has a neutral 3D representation to work from.

!!! important "Uploaded by you, never automatic"
    Publishing an item does not attach a STEP file. STEP files are uploaded manually, one component at a time, so you stay in control of what is released, for which items, and when. If you never upload one, none is sent.

The item must already exist. Publish it first ([Item Creation](../publishing/index.md#item-creation)).

### Find the right-click entry

**Export STEP File** is in the right-click menu of a component. It opens the [Export window](#the-export-window) for that component, so you can check the item and the file before it is attached.

1. Open the saved design in the Design workspace. The entry is not offered in a drawing.
2. Right-click the component you want, in the browser or on the canvas. Any component works, not only the top one. With nothing selected, the design's top-level component is used.
3. Choose **Export STEP File**.

The entry appears only once the add-in is set up. Choose **Export** in the window and the upload runs as described below: a STEP file of the selected component is made and attached to the item (or the component) you chose, and a file already attached with the same name becomes a new version. See [New versions, not duplicates](#new-versions-not-duplicates).

You can also click **Export** in the **Export** panel of the **Manage** tab on the ribbon. This opens the [Export window](#the-export-window), where you pick the item the file goes to when several are made from the component, the file format (STEP for a design) and whether to attach to the item or the component. The upload is also in the **Actions** menu of the [Item Panel](../item-panel/index.md). The Actions menu always attaches to the item. Only the Export window lets you attach to the component record instead.

### Upload a STEP file

The file is named after the item number, for example `PN-1001.step`.

1. In the Design workspace, select a component in the browser or canvas. With nothing selected, the open design's top-level component is used.
2. Do one of the following:
    - Right-click and choose **Export STEP File** (offered on any component, not only the top).
    - Open the item in the [Item Panel](../item-panel/index.md) and choose **Actions ▸ Export STEP File**.
3. A small **Uploading STEP File** window shows three stages: **Find item**, **Create STEP** and **Upload**, with a percentage where one can be measured.
4. When it finishes you see a confirmation: `<name> was attached to the item in Fusion Manage.` or `A new version of <name> was uploaded to the item in Fusion Manage.` It appears as a message box, or as a toast when the Item panel is open.

#### New versions, not duplicates

If a file of the same name is already attached, the upload creates **a new version** of it instead of a duplicate, and the confirmation says so. You can refresh a STEP file as the design changes without cluttering the item.

### Which geometry is exported

The STEP file contains the **selected component**, not the whole design.

- If the selected component is the design's **top-level component**, the whole design is exported.
- Otherwise the add-in finds the component in the open design by its **part number** (the one you selected is tried first) and exports just that.
- If Fusion cannot export it directly from the open design, the add-in falls back to the component's own document.

The part number only locates the component in Fusion. The item it is attached to is found by the component's **item number**, read from the Data Model. Finding a component by part number can take a while in large designs. The progress window stays responsive and you will see the percentage move.

![The Uploading STEP File progress window: the file icon, the percentage at 0%, an empty bar, and the stages Find item and Create STEP in green and Upload in blue](../images/step-progress.png){ width="400" height="134" }

### Messages you may see

- **Open the design to publish as a STEP file first.** No design is open.
- **Select a component that has a part number, or open a design that has one.** The selected component has no part number.
- **No component with part number … in the open design.** The selected component's part number is not found in the open design.
- **… has no item number, so it has not been published to Fusion Manage.** and **The design has not been saved, so it has no item number.** The item number cannot be read.
- **No item exists for …** No item in Fusion Manage has that item number. Publish the item first.
- **… Fusion Manage items match … Open the item in the Item panel and choose one first.** Several items share the item number. Open the item from the Item panel, pick one from the list, and try again.
- **Fusion could not export the STEP file.** Fusion refused the export; the message lists each method that was tried (open design, component, own document).

Messages after the item search start with *Could not attach a STEP file:* or *Could not create PN.step:*.

Only one upload runs at a time. Starting another reports that a file is already being uploaded.

### Seeing the result

The file appears on the **Files** tab of the item in the [Item Panel](../item-panel/index.md#files). If the panel is open it shows a success toast and re-reads the item, so the file count updates.

## Drawing Representation

The add-in can attach a **PDF of a drawing** to the Fusion Manage item of the design the drawing shows, so the supply chain has the released drawing alongside the item.

!!! important "Uploaded by you, never automatic"
    Publishing an item does not attach a drawing PDF. Drawing PDFs are uploaded manually, so you decide which drawings go to the supply chain, and when.

A drawing is **not an item of its own**. Its PDF is attached to the item of the design's top-level component, or to that part's record in the Components workspace when **Attach to** is **Component** in the [Export window](#the-export-window). An item must exist before you attach to it; publish it first ([Item Creation](../publishing/index.md#item-creation)).

![The Export window for an open drawing: Format set to PDF beside DWG and DXF, Attach to set to Component, the Link row for the component, and the Attachment card for PN-000701.pdf marked Out of date at version 3](../images/export-window-drawing.png){ width="900" height="586" }

### Upload a drawing PDF

1. Open the drawing. The add-in works out which item it belongs to from the design the drawing references: the part number of that design's **top-level component** is read, then its item number from the Data Model, and the item with that number is the one used.
2. Choose **Manage ▸ Export ▸ Export** and pick PDF, or right-click the top of the drawing's component tree and choose **Export PDF**, which opens the Export window. In a drawing, the [Item Panel](../item-panel/index.md) **Actions** menu offers the same upload.
3. A PDF of every sheet of the drawing is created, named after the item number (for example `PN-1001.pdf`), and uploaded in a window with the stages **Find item**, **Create PDF** and **Upload**.

The Export window and the Item Panel's **Actions** menu can also make a **DWG** or a **DXF** of the drawing, attached the same way, as `PN-1001.dwg` or `PN-1001.dxf`. The right-click entry opens the same window. A Fusion that cannot export those formats says so.

The right-click entry is meant for the top of the tree. It is not offered on an occurrence or on a component other than the design's top-level one, but it can appear for other kinds of selection.

#### New versions, not duplicates

If a file of the same name is already attached, the upload creates **a new version** of it instead of a duplicate.

### The drawing must be loaded

A drawing takes a moment to load. Until its design reference has loaded and the top-level component's part number can be read, the right-click entry is greyed out and its tooltip says what it is waiting for (*Not available:* followed by a reason such as *The drawing has no references yet.* or *The top-level component of … has no part number.*). The add-in checks again when Fusion reports a document or workspace change, or after 15 seconds without one, and gives up after 60 seconds. In the Item panel's **Actions** menu the entry is disabled with *The drawing is still loading* and updates when you open the menu or return to the window. The Export window shows *The drawing is not ready yet* and asks again every 2 seconds.

### If the PDF is empty

Fusion can report an export as successful straight after a drawing opens while writing nothing. The add-in detects this and asks you to wait for the drawing to finish loading and try again.

### Seeing the result

The PDF appears on the **Files** tab of the item in the [Item Panel](../item-panel/index.md#files). If the panel is open it shows a success toast and re-reads the item, so the file count updates.
