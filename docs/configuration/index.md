---
title: Configuration
---

# Configuration

**What you'll do here:** set up the **Item Workspace** and **Export** tabs of Settings: which Fusion Manage workspace the add-in writes to, which design property fills which field, and where exported files are attached. Do it once, before the first publish. The Items workspace in Fusion Manage also needs two derived fields, the [lineage and asset ID fields](#find-the-items-of-a-design). The **Connection** tab is covered in [Installation and Authentication](../getting-started/installation.md#3-configure-the-connection). The **Portfolio Management** tab, for the [Product Portfolio](../portfolio/index.md), is covered in [Portfolio Management](#portfolio-management).

## Quick steps

1. [Sign in](../getting-started/installation.md) and connect to your tenant.
2. In Fusion Manage (**Administration ▸ Workspace Manager**, then the Items workspace), check that these fields exist, or ask an administrator to add them. Do this first: a workspace without the two derived fields cannot be used.
    - The **Component** picklist: [Add the Component picklist](#add-the-component-picklist-in-fusion-manage).
    - The **Component Lineage Urn** derived field: [Add the Component Lineage Urn field](#add-the-component-lineage-urn-field).
    - The **Component Asset Urn** derived field: [Add the Component Asset Urn field](#add-the-component-asset-urn-field).
3. Open **Manage ▸ Item Management ▸ Administration ▸ Settings ▸ Item Workspace**.
4. Check that **Enabled** is on, choose your **Items workspace** and wait for the tick.
5. Click **Add default fields**, and check the rows that appear (up to nine, one for each field your workspace has) ([Default fields](#default-fields)).
6. Under **Component linking**, choose the **Component field**. The lineage and asset IDs take their values from this link ([Component linking](#component-linking)).
7. Optional: set up [Make or buy](#make-or-buy) if you buy parts that you also make.
8. Click **Save**.

If a picklist field is mapped, its values must match in both systems ([Picklists](#picklists)). Unfamiliar words are in the [Glossary](../getting-started/glossary.md).

## In this page

| Section | Read it when |
|---|---|
| [Item Workspace](#item-workspace) | You are choosing the workspace, mapping fields, setting default values, linking components or setting up purchased versions. |
| [Lineage and asset ID fields](#find-the-items-of-a-design) | You are adding the two derived fields that Publish, the Item Panel and Export find a design's items by, or a window says they are missing. |
| [Portfolio Management](#portfolio-management) | You are turning on the product portfolio, or its buttons are greyed out. |
| [Export destinations](#export-destinations) | You want STEP, PDF, DWG or DXF files to attach to an item or a component. |
| [Language](#language) | You want the add-in in another language, or want to add one and share it with your hub. |

To know what the add-in reads from your design, and what must be true of it first, see [Manufacturing Data Model](../reference/manufacturing-data-model.md).

## Item Workspace

This section covers the **Item Workspace** tab of **Settings**: which Fusion Manage workspace the add-in writes to, and how each property it reads from the [Manufacturing Data Model](../reference/manufacturing-data-model.md) is mapped to a field there. The mapping of properties to fields is described under [Field mapping](#field-mapping).

You normally set it up once, then share it with colleagues through the hub ([Save to Fusion Hub](../getting-started/installation.md#save-to-fusion-hub)).

### The Items workspace

The add-in works with one workspace kind, **Items** ("Manufacturing items created in Fusion Manage"). The **Item Workspace** tab holds one card for it. The card has two folding parts, **Linking and mapping** and **Additional functionality**, so you can fold away what you are not using. The numbers in the screenshot match the table.

<div class="side-by-side" markdown="1">
<div markdown="1">

| # | Part | What it does |
|---|---|---|
| 1 | **Item Workspace** tab | Holds the Items card. The **Connection**, **Portfolio Management**, **Export** and **Language** tabs sit beside it. |
| 2 | **Enabled** switch | Turns the item commands on or off. When off, they are greyed out in the ribbon, and your other settings here are kept. The information icon beside it says so. The add-in also switches it off when the workspace lacks the lineage or asset ID field ([If a field is missing when you set up](#if-a-field-is-missing-when-you-set-up)). |
| 3 | **Workspace** | A drop-down of the **Revision Controlled Workspace** type in your tenant, and no other type. Choose the one that holds your items by name ([Which workspaces are listed](#which-workspaces-are-listed)). A green tick appears when it validates. A workspace without the [lineage and asset ID fields](#find-the-items-of-a-design) does not validate. |
| 4 | **Linking and mapping** | The fold that holds everything down to **Default Fusion Manage Values**. Click the header to open or close it. The controls inside stay disabled until the workspace validates. |
| 5 | **Component field** | Links each published item to its component ([Component linking](#component-linking)). The lineage and asset ID fields take their values from this link. |
| 6 | **Add default fields** | Fills the list with the standard nine mappings instead of you adding them one at a time. It replaces the rows already there ([Default fields](#default-fields)). |
| 7 | **Mapped fields** row | One row pairs a Fusion Manage item field (left) with the component property that fills it (right). The **×** removes the row ([Field mapping](#field-mapping)). |
| 8 | **Add field mapping** | Adds a blank row to **Mapped fields**. |
| 9 | **Default Fusion Manage Values** | Fields set to a fixed value on every published item ([Default Fusion Manage Values](#default-fusion-manage-values)). |
| 10 | **Add default value** | Adds a row to **Default Fusion Manage Values**. |
| 11 | **Additional functionality** | The fold that holds **Make or buy** ([Make or buy](#make-or-buy)). |
| 12 | **Save** | Saves the settings on your computer. Saving is refused while the settings have problems, and the message says what to fix. |
| 13 | **Save & Publish** | For a Hub Admin: saves, then publishes the settings to the hub so members receive them ([Save to Fusion Hub](../getting-started/installation.md#save-to-fusion-hub)). |

Every label with an information icon beside it explains itself when you hover over the icon.

</div>
<div markdown="1">

![Settings, Item Workspace tab with Linking and mapping open and a validated Items workspace](../images/settings-items-workspace.png){ width="640" }

</div>
</div>

#### Which workspaces are listed

The **Workspace** drop-down does not list every workspace in your tenant. It lists only workspaces whose workspace type in Fusion Manage is **Revision Controlled Workspace**, under the heading "Revision Controlled Workspaces". Items in a workspace of this type have revisions and a lifecycle, which is what the add-in publishes to.

Some workspaces are left out on purpose:

- Workspaces of any other workspace type.
- Workspaces that Fusion Manage marks as *controlled*, such as Components and Drawings, which do not hold the items you publish.
- Deleted workspaces.

If your Items workspace is missing from the list, its type is the usual reason. The drop-down then says "No revision controlled workspaces found" if there are none at all, or shows the reason the list could not be read. Ask your Fusion Manage administrator to check the type of the workspace.

### Field mapping

Each row of **Mapped fields** pairs a Fusion Manage item field (left) with the component property that fills it (right):

| Column | Meaning |
|---|---|
| **Fusion Manage Item Field** | The Fusion Manage field it fills, shown with its title and ID. |
| **Component Property** | The source: a Data Model property. |

#### Available sources

- **Built-in fields**: Item Number, Part number, Name, Description, Revision, Material, Lifecycle state and Thumbnail. **Item Number** is the one that matters most: see [The item number](#the-item-number).
- **Custom and base properties**: any property defined on your Manufacturing Data Model items can be mapped by name.
- **Physical properties**: Mass, Volume, Area, Density, Length, Width and Height (Length, Width and Height are the bounding box). They are read only when a mapping uses them.

#### The item number

!!! important "The item number is the key to everything"
    The add-in decides whether to create or update an item by looking for its **item number** in your Items workspace. Two things must be true:

    1. **In the add-in:** **Item Number** is mapped to the Fusion Manage field that holds it, usually `NUMBER`. **Add default fields** does this for you.
    2. **In Fusion Manage:** that field is **part of the item descriptor** of the Items workspace. The add-in finds items by searching their descriptor, so an item whose descriptor does not include the number cannot be found ([How the search matches](#how-the-search-matches)).

```
Component property        Fusion Manage item field
Item Number         =     Number (NUMBER)
```

!!! warning "Item Number is not Part number"
    **Part number** is a separate component property that you can map to any field you like, but it is never used to match items. The add-in uses it only to find the component you selected in the open design ([Manufacturing Data Model](../reference/manufacturing-data-model.md#item-number-and-part-number)). Matching always uses **Item Number**.

How the item number is used:

| Rule | What it means | If it is not met |
|---|---|---|
| **Item Number must be mapped** | One row with the component property **Item Number** and the Fusion Manage field that holds the item number (usually `NUMBER`). | Saving is refused: *Item Number is not mapped. Add a mapped field with the Component Property 'Item Number' and the Fusion Manage Item Field 'NUMBER'.* The workspace is reported as not set up, and the ribbon buttons stay greyed out. |
| **The number must be in the descriptor** | In Fusion Manage, the Items workspace's item descriptor must include the item number field (`NUMBER`), at the start. Titles and other fields may follow, set off by ` - `. This is set in Fusion Manage, not in the add-in, and the add-in cannot check it. | Existing items are not found and show as **New**. |
| **It is mapped once** | A component property can be mapped once, and a Fusion Manage field filled once. | The settings report the duplicate and will not save. |
| **Items are found by it** | At publish, the add-in searches the Items workspace for the component's item number, against each item's **descriptor** ([below](#how-the-search-matches)). Nothing else is used to match. | See the outcomes below. |
| **A component needs one** | A component with no item number cannot be published or opened in the Item Panel. | It is **Skipped**, and so is everything below it in the BOM. |

##### How the search matches

Fusion Manage identifies each item by its **descriptor**, the name it shows for the item, which each workspace builds from its fields. The add-in searches the descriptor for the item number. The number of an item is read as the part of its descriptor before ` - `, compared without capitals and without spaces at the ends. So a descriptor can carry more after the number, set off by ` - `:

| Item descriptor in Fusion Manage | Item number searched | Matches |
|---|---|---|
| `PN-1001` | `PN-1001` | Yes |
| `PN-1001 - Bracket` | `PN-1001` | Yes: the number is the part before ` - ` |
| `pn-1001 - Bracket` | `PN-1001` | Yes: capitals are ignored |
| `Bracket` | `PN-1001` | No: the descriptor does not start with the number |

!!! warning "Check your workspace's descriptor"
    The item number field (`NUMBER`) must be part of the Items workspace's descriptor, at the start. A descriptor built another way, for example from the title alone, means the add-in will not find items that already exist. It shows those components as **New**, so a publish would try to create them again. Ask your Fusion Manage administrator to check the **item descriptor** of the Items workspace before your first publish.

What happens to each component when the add-in searches for its item number:

```mermaid
%%{init: {"flowchart": {"curve": "linear", "nodeSpacing": 34, "rankSpacing": 64, "padding": 16}}}%%
flowchart LR
    subgraph FUSION["Fusion"]
        C["<b>Component</b><br/>Item Number"]
    end

    subgraph ADDIN["Fusion Manage add-in"]
        H{"Has an<br/>item number?"}
        S["<b>Search</b><br/>Items workspace<br/>by item descriptor"]
    end

    subgraph RESULT["Result in the Publish panel"]
        K["<b>Skipped</b><br/>Nothing is published"]
        N["<b>New</b><br/>A publish creates the item"]
        U["<b>Found</b><br/>Updated if it differs"]
        X["<b>Shared number</b><br/>Fix it in Fusion Manage"]
    end

    C --> H
    H -->|"No"| K
    H -->|"Yes"| S
    S -->|"None found"| N
    S -->|"One found"| U
    S -->|"Several found"| X

    classDef source fill:transparent,stroke:#94a3b8,stroke-width:2px
    classDef check fill:transparent,stroke:#1d4f91,stroke-width:2px
    classDef created fill:transparent,stroke:#059669,stroke-width:3px
    classDef found fill:transparent,stroke:#1d4f91,stroke-width:3px
    classDef choose fill:transparent,stroke:#d97706,stroke-width:3px
    classDef skipped fill:transparent,stroke:#64748b,stroke-width:3px,stroke-dasharray:6 4
    class C source
    class H,S check
    class N created
    class U found
    class X choose
    class K skipped
    style FUSION fill:transparent,stroke:#cbd5e1,stroke-width:1px
    style ADDIN fill:transparent,stroke:#cbd5e1,stroke-width:1px
    style RESULT fill:transparent,stroke:#cbd5e1,stroke-width:1px
    linkStyle default stroke:#94a3b8,stroke-width:2px
```

!!! note "Settings saved by an older version"
    Earlier versions mapped **Part number** to `NUMBER`. When such settings are opened, that row is changed to **Item Number** for you, so they keep working.

For how each outcome is shown and handled while publishing, see [Item Update](../publishing/index.md#item-update) and the BOM statuses in [Publishing](../publishing/index.md).

#### Rules the settings enforce

- A workspace must be chosen from the **Workspace** drop-down. You pick it by name; the add-in works out the rest.
- Every row needs both a source and a Fusion Manage field.
- **Item Number** must be mapped to the Fusion Manage field that holds it ([The item number](#the-item-number)).
- A source can be mapped only once, and a Fusion Manage field can be filled only once, whether by a mapping, a default value or the component-linking field.
- The Items workspace must have the [lineage and asset ID fields](#find-the-items-of-a-design), or it does not validate.

#### Data types: how a value is fitted to its field

A component property reaches the add-in as a value, and the Fusion Manage field it is mapped to has a **data type**. The add-in looks at the type of the target field and fits the value to it before sending. Nothing is configured for this: it follows from the field you map to.

| Component property | Fusion Manage field | What the add-in does |
|---|---|---|
| Text, such as Name, Description or a custom text property | Text field | Sent as it is. |
| A picklist value, such as a single select custom property (**Type**) | Picklist field | Finds the picklist option with the same text and sends a link to that option ([Picklists](#picklists)). |
| A number, such as a custom number property | Number field | Rounded to the decimal places the field takes ([Numbers](#numbers)). |
| A physical property: Mass, Volume, Area, Density, Length, Width or Height | Number field, usually with a unit | Converted to the unit the field is set to, then rounded and sent as a plain number ([Physical properties](#physical-properties-and-units)). |
| Thumbnail | Image field | Sent as an image file ([Thumbnail](#thumbnail)). |
| Any other value | Any other field | Sent as text, with no conversion. |

##### Picklists

A picklist field in Fusion Manage does not accept text. It takes a link to one of its options. So when the target is a picklist, the add-in reads the field's options and looks for the one whose title matches the value, ignoring capitals and spaces at either end.

| Value from Fusion | Options in Fusion Manage | Result |
|---|---|---|
| `Top Level Assembly` | `Top Level Assembly`, `Part` | Sent: the matching option |
| `top level assembly ` | `Top Level Assembly`, `Part` | Sent: capitals and end spaces are ignored |
| `Assembly` | `Top Level Assembly`, `Part` | Not sent: there is no such option |

A value with no matching option is **left out**, because Fusion Manage would refuse the whole item for it. The item is still published without that field, and the run's files record: *'Assembly' is not an option of TYPE in Fusion Manage, so it was not sent.* See [Troubleshooting and Limitations](../reference/troubleshooting.md).

This is why a picklist in Fusion (a single select custom property) and the picklist in Fusion Manage it is mapped to must hold the same values. The same applies to a [default value](#default-fusion-manage-values) set on a picklist field, where you choose from the field's own options.

##### Numbers

A number field refuses more decimal digits than its **precision** (the number of decimal places set on the field in Fusion Manage). The add-in rounds the value to that many places (halves round up) before sending it.

| Value from Fusion | Field precision | Sent |
|---|---|---|
| `0.104455` | 3 decimal places | `0.104` |
| `12.5` | 0 decimal places | `13` |
| `12.5` | no limit set | `12.5` |

The same rounding is used when comparing. A Fusion value of `0.104455` against `0.104` already in Fusion Manage is shown as a **match**, not a change, so rounding alone never causes an update.

##### Physical properties and units

The Data Model gives a physical property in Fusion's own units: centimetres for lengths, areas and volumes, and kilograms for mass. A Fusion Manage number field can be set to a unit of its own, for example millimetres. When it is, the add-in converts the value to that unit before rounding and sending it.

| Fusion gives | Field is set to | Sent |
|---|---|---|
| `10 cm` (Length) | millimetres | `100` |
| `2.5 kg` (Mass) | grams | `2500` |
| `0.5 kg` (Mass) | pounds | `1.1` (rounded to the field's precision) |

- Conversion covers length (mm, cm, m, in, ft), mass (mg, g, kg, oz, lb) and their square, cubic and per-volume forms (area, volume, density). It only converts between units of the same kind.
- If the field **states no unit**, or its unit is one the add-in does not know, or it measures something different, the value is **sent unchanged** and a warning is logged.
- Only the number is sent, with no unit, because a Fusion Manage number field refuses text such as `10 mm`.

!!! tip "Set the unit on the field"
    To receive a value in millimetres, set the field's unit to millimetres in Fusion Manage. The add-in converts to whatever the field says, so a field with no unit receives Fusion's own centimetres and kilograms as they are.

##### Thumbnail

An image field takes a file, not text. The add-in fetches a fresh thumbnail when it publishes the item and sends it as an image. An image cannot be compared with what is already there, so it is sent on every publish: with a create, and with an update even when nothing else differs. An item with a mapped thumbnail is therefore updated by every publish.

### Default fields

**Add default fields** loads the standard set of mappings in one click, so you do not build them row by row. It is the fastest way to set up a workspace that follows the out-of-the-box layout.

To use it:

1. Choose your Items workspace and wait for the tick. The button needs the workspace to be validated, so it knows which fields exist.
2. Click **Add default fields** and read the **Load default fields?** question.
3. Click **Load default fields** to go ahead, or **Cancel** to leave your mappings as they are.
4. Check the **Mapped fields** list, adjust it if you need to, then click **Save**. The rows are only on screen until you save.

![Load default fields confirmation](../images/load-defaults-dialog.png){ width="440" height="248" }

!!! warning "It replaces your mappings"
    Loading the defaults **replaces all existing field mappings** with the standard set. Any mapping you added or changed is removed. A confirmation (**Load default fields?**) asks first, and you can cancel. Default Fusion Manage Values and the component-linking field are not part of the defaults.

#### What is added

| # | Data Model source | Fusion Manage field ID | Notes |
|---|---|---|---|
| 1 | Item Number | `NUMBER` | Required. Existing items are found by their item number |
| 2 | Name | `TITLE` | |
| 3 | Description | `DESCRIPTION` | |
| 4 | Thumbnail | `IMAGE` | The component's image, sent as a file |
| 5 | Material | `MATERIAL` | Read from the Data Model's `materialName` |
| 6 | Physical Height | `HEIGHT` | Bounding box |
| 7 | Physical Width | `WIDTH` | Bounding box |
| 8 | Physical Length | `LENGTH` | Bounding box |
| 9 | Physical Mass | `ITEM_WEIGHT` | Converted to the field's unit |

The numbers in the screenshot match the table: each row pairs the Fusion Manage field on the left with the property that fills it.

![Mapped fields after Add default fields](../images/mapped-fields-defaults.png){ width="520" height="496" }

Dimensions and mass are converted to the unit each Fusion Manage field is set to, and sent as plain numbers ([Physical properties and units](#physical-properties-and-units)). Physical properties are only available once the Data Model has finished calculating them ([Manufacturing Data Model](../reference/manufacturing-data-model.md#physical-properties)).

#### Which fields your workspace needs

Each default writes to a Fusion Manage field **by its field ID**. Only one of the nine is required:

| Field ID | Needed? | Why |
|---|---|---|
| `NUMBER` | **Required** | It holds the item number, which is how items are found ([The item number](#the-item-number)). |
| `TITLE`, `DESCRIPTION`, `IMAGE`, `MATERIAL`, `HEIGHT`, `WIDTH`, `LENGTH`, `ITEM_WEIGHT` | Optional | Each is only filled if your workspace has a field with that ID. Without it, that mapping is simply not made, and nothing else is affected. |

The add-in does not depend on any other field IDs. Map the fields you want published, and leave out the rest.

!!! note "Fusion Manage's own required fields"
    If your Items workspace marks other fields as required in Fusion Manage, a new item needs a value for each. Map them, or give them a [default value](#default-fusion-manage-values). The add-in does not check this in advance: Fusion Manage refuses an item that lacks one, and the run records its reason.

!!! important "Missing fields are skipped, not reported"
    Once the workspace has been validated, **Add default fields** leaves out any default whose field ID does not exist in your workspace. It does not warn you. If you load the defaults and a row you expected is missing, the field is missing, or its ID is different, in Fusion Manage.

Check the result after loading: the **Mapped fields** list shows a row for each default your workspace has a field for, up to nine. If your workspace has been customised, add or correct the missing rows by hand.

### Default Fusion Manage Values

A default value sets a Fusion Manage item field to the same value on every published item, regardless of the design. Choose **Add default value**, pick the field, then enter or choose the value (a picklist field offers its options). For an existing item, a default value is applied when the item lacks it.

![Default Fusion Manage Values](../images/static-values.png){ width="560" height="206" }

### Component linking

If your Items workspace has a field that links an item to a record in the Fusion Manage components picklist, choose it under **Component linking** (**Choose the linking field…**). When publishing, the add-in links each item to its component through the link stored in the Data Model. If the Data Model has no item linked to the component, the item is still published without the link, and the step is recorded as a failed "component link" in the run's files.

The [lineage and asset ID fields](#find-the-items-of-a-design) take their values from this link. Choose the field before the first publish: an item published without the link has no IDs, so Publish, the Item Panel and Export cannot find it by its design.

![Component linking field](../images/component-linking.png){ width="560" height="128" }

#### Add the Component picklist in Fusion Manage

To link an item back to its original component, the Items workspace needs a picklist field that points at the components workspace. A Fusion Manage administrator adds it: choose **Administration ▸ Workspace Manager**, expand the Items workspace, choose the tab where the field should appear, for example **Item Details**, and choose **Add Field**.

| Setting | Value |
|---|---|
| Field name | `Component` (the field ID, `COMPONENT`, is made from the name and cannot be changed later) |
| Data Type | Pick List |
| Pick List Options | The components picklist, for example **[WS] Components (All including working)**, showing **Item Descriptor** |
| Display as link | Selected |
| Type | **Latest Version** |

![The Component picklist field](../images/component-field.png){ width="560" }

Then choose this field under **Component linking** in the add-in's Settings.

<!-- The setup window and the panels open this section by its id, which the add-in holds as a link (info.js and setup-error.js). Keep the id. -->

### Lineage and asset ID fields { #find-the-items-of-a-design }

!!! important "Needed for every design, not only those with several MBOMs"
    Publish, the Item Panel and Export find the items made from a design by its **lineage ID** and **asset ID**. They never fall back to the item number. Without the two fields below, Publish cannot read the existing Fusion Manage Bill of Materials, and the Item Panel and Export cannot find an item. Add them once, before you choose the workspace in Settings: a workspace without them does not validate ([If a field is missing when you set up](#if-a-field-is-missing-when-you-set-up)).

The add-in finds every manufacturing item (MBOM item) made from a design by the design's IDs, not by the item number, which can differ between MBOMs (for example `{number}-{site}`):

- The **lineage ID** stays the same across every version of a design.
- The **asset ID** is the second half of the search: an item must carry both IDs to be found.

There is nothing to set for these two in the add-in's Settings: their field IDs are fixed, and the add-in only checks that the fields exist. A Fusion Manage administrator adds them once to the Items workspace, as derived fields. Fusion Manage reads both from the linked component, so nothing is typed in. This is also how a design with several MBOM items shows all of them.

To add them, choose **Administration ▸ Workspace Manager** in Fusion Manage, expand the Items workspace, choose the **Item Details** tab, the only tab that supports derived fields, and choose **Add Field**, once for each field below. The [Component picklist](#add-the-component-picklist-in-fusion-manage) they depend on is added in the same place.

!!! important "The field IDs must be COMPONENT_LINEAGE_URN and COMPONENT_ASSET_URN"
    The matching depends on the field IDs, not the field names. Check both IDs after saving: they cannot be changed later. If either ID is different, the add-in will not find the MBOM items. Both fields are needed: the [Item Panel](../item-panel/index.md) and [Export](../export/index.md#the-export-window) find an item by them too.

The fields only have a value once the item's **Component** picklist is set. The add-in sets it for the items it publishes, through the **Component field** ([Component linking](#component-linking)). If you create an item in Fusion Manage yourself, set its **Component** picklist too.

!!! info "Manufacturing bills of materials only"
    Only the traditional MBOM is covered. Other bill of materials types are not part of this setup.

#### Add the Component Lineage Urn field

| Setting | Value |
|---|---|
| Tab | **Item Details**: Fusion Manage supports derived fields on this tab only |
| Field name | `Component Lineage Urn` |
| Field ID | **`COMPONENT_LINEAGE_URN`**, made by Fusion Manage from the field name. The add-in finds the MBOM items by this ID, so it must be exactly this. |
| Data Type | Derived |
| Visibility | Never |
| Derived Field Source | The linking picklist, **Component**, then the component field **Lineage URN** |

![The Component Lineage Urn derived field](../images/component-lineage-field.png){ width="560" }

#### Add the Component Asset Urn field

| Setting | Value |
|---|---|
| Tab | **Item Details**: Fusion Manage supports derived fields on this tab only |
| Field name | `Component Asset Urn` |
| Field ID | **`COMPONENT_ASSET_URN`**, made by Fusion Manage from the field name. The add-in finds the MBOM items by this ID, so it must be exactly this. |
| Data Type | Derived |
| Visibility | Never |
| Derived Field Source | The linking picklist, **Component**, then the component field **Asset URN** |

![The Component Asset Urn derived field](../images/component-asset-field.png){ width="560" }

#### If a field is missing when you set up

The add-in checks for both field IDs when you choose the workspace, when you open the **Item Workspace** tab with a workspace already chosen, and when you switch **Enabled** on. It checks that the IDs exist, not how each field is set up, so compare yours with the tables above.

When a field is missing, the workspace gets no green tick and a **Fusion Manage needs setting up** window opens. It marks the missing field IDs, such as `COMPONENT_ASSET_URN`. **Enabled** is switched off, and that is saved on your computer at once, so the ribbon commands are greyed out without pressing **Save**. Nothing else on the page is saved.

| Button | What it does |
|---|---|
| **Open the setup guide** | Opens this section in your browser. The window stays open. |
| **Try again** | Closes the window and checks the workspace again. If a field is still missing, the window opens again. |
| **Cancel** | Clears your choice of workspace and saves that. Pressing Escape or clicking outside the window does the same. |

When **Try again** finds both fields, **Enabled** goes back on in the page if it was on before the window opened. That is not saved until you press **Save**. If you come back to Settings later, **Enabled** is already off: switch it on, then press **Save**. The window opens again each time you open the tab while a field is still missing.

#### If a field goes missing later

A field can be changed or removed in Fusion Manage after you set up. The add-in finds out when a search for the items of a design fails and Fusion Manage no longer lists the field in the workspace. A search that fails for another reason shows its own message. Each page says it in its own way:

| Where | What you see |
|---|---|
| **Publish** | A **Cannot detect the lineage and asset IDs** window marks the fields that are gone, with **Open the setup guide**, **Close** and **Try again**. The panel behind it shows the short message with **Retry**. |
| **Item Panel** | The same message in the panel, in place of the item, with **Open the setup guide** and **Try again**. |
| **Export** | **Item** is greyed out under **Attach to**, with the reason beside it. **Component** stays available, so you can still export ([The Export Window](../export/index.md#the-export-window)). |

Nothing is switched off or saved in these cases. Ask a Fusion Manage administrator to add the fields back, following [Lineage and asset ID fields](#find-the-items-of-a-design), then choose **Try again**, or open the panel or window again. Opening the **Item Workspace** tab in Settings checks the workspace as well.

### Make or buy

**Make or buy** lets you create a purchased version of a part you make, from the Publish panel. The purchased version is its own item in the Items workspace. It takes a number built from the made item's number, is marked as bought, and links back to the item it is a version of. The settings sit under **Additional functionality**, below **Linking and mapping**.

The feature is **off until all five settings are chosen**. Only a Hub Admin can change them. The numbers in the screenshot match the table.

<div class="side-by-side" markdown="1">
<div markdown="1">

| # | Part | What it does |
|---|---|---|
| 1 | **Additional functionality** | Open the fold to reach the Make or buy settings. |
| 2 | **Make or buy field** | The picklist field of the Items workspace that says whether an item is made or bought. |
| 3 | **Make value** | The option of that field that marks an item as made. Choose the field first. |
| 4 | **Buy value** | The option that marks an item as purchased. It must differ from the Make value. |
| 5 | **Source link field** | The field that links a purchased item to the made item it is a version of. It must link to a single item. |
| 6 | **Suffix** | Added to the made item's number to number its purchased version. Letters, numbers, dots, hyphens and underscores, up to 20 characters. The example under the box shows the result: with `-B`, the purchased version of `ABC123` is `ABC123-B`. |
| 7 | **Fields to copy** | Which fields of the made item are copied to the purchased version ([Fields to copy](#fields-to-copy)). |
| 8 | Search box | Finds a field by name. |
| 9 | **Tick all** and **Untick all** | Ticks or unticks every field at once. |
| 10 | **Set by the add-in** | Four fields the add-in always sets itself, so they cannot be unticked. |
| 11 | A group | Fields grouped as in your workspace's form. The count shows how many of its fields are copied. |

</div>
<div markdown="1">

![Settings, Additional functionality open with the Make or buy settings](../images/settings-make-buy.png){ width="640" }

</div>
</div>

!!! important "A field can be filled only once"
    The Make or buy field and the source link field must not also be used as a mapped field, a default value or the component field. If a setting is missing, the Make and Buy values are equal, or a value is not an option of the field, saving is refused and the message says which one.

#### What a purchased version gets

When you choose **Create Purchased Version** on a line in the Publish panel ([Line actions](../publishing/index.md#line-actions)), the add-in opens the item form with the values copied from the made item:

- **Number:** the made item's number plus the suffix.
- **Make or buy:** set to the Buy value.
- **Source link:** the made item.
- **Component link:** left empty, because the purchased item is not the design.
- **Every other field:** copied from the made item, unless you unticked it under **Fields to copy**. The picture is copied as it is.

If a purchased version already exists, the add-in offers to use it instead of making another. A part that is itself purchased cannot have a purchased version, and the made item must already be published.

#### Fields to copy

Every field is copied unless you untick it. A field added to the workspace later is copied too. An unticked field starts empty on the purchased version. The numbers in the screenshot match the table.

<div class="side-by-side" markdown="1">
<div markdown="1">

| # | Part | What it does |
|---|---|---|
| 1 | Arrow | Opens or closes the group to show its fields. |
| 2 | Group checkbox | Ticks or unticks every field in the group. A dash means some are ticked. |
| 3 | Group count | How many of the group's fields are copied, such as **3 of 4**. |
| 4 | Field checkbox | A tick copies the field. |
| 5 | Field ID | The Fusion Manage ID of the field, for when two fields have similar names. |
| 6 | An unticked field | Not copied: it starts empty on the purchased version. |
| 7 | Total | **40 of 47 fields copied**: how many fields in all are ticked. |

</div>
<div markdown="1">

![Fields to copy with the Basic group open](../images/settings-fields-to-copy.png){ width="520" }

</div>
</div>

### When the buttons light up

The ribbon and context-menu buttons, other than **Settings**, **Export** and the two product portfolio buttons, stay disabled until the Items workspace is usable: **Enabled** is on, a workspace is chosen, and the mappings are valid. The tooltip says what is still missing. **View Product Portfolio** and **Browse Product Portfolio** wait for Portfolio Management instead ([Portfolio Management](#portfolio-management)). Settings also switches **Enabled** off, and saves that, when it finds the workspace lacks the lineage or asset ID field ([If a field is missing when you set up](#if-a-field-is-missing-when-you-set-up)). The **Export** window opens either way; it turns off only its **Item** destination, and says why.

## Portfolio Management

The **Portfolio Management** tab of **Settings** turns on the [Product Portfolio](../portfolio/index.md) and says which Fusion Manage workspace holds your products. It is laid out like the **Item Workspace** tab, but the workspace is chosen by its ID alone: there is no field mapping and no default values. The Items workspace does not need to be set up first. For the order of the steps, and what the workspace needs in Fusion Manage, see [Set up](../portfolio/index.md#set-up) in the Product Portfolio page.

<!-- SHOT settings-portfolio.png: ![Settings, Portfolio Management tab: the Enabled switch, a validated Workspace, the Primary component field and the Variants linking column](../images/settings-portfolio.png){ width="640" } -->

| Part | What it does |
|---|---|
| **Enabled** switch | Turns **View Product Portfolio** and **Browse Product Portfolio** on or off. When off, they are greyed out and your other settings here are kept. The information icon beside it says so. |
| **Workspace** | The Fusion Manage workspace that holds your products. Unlike the Items workspace, the drop-down lists every workspace in your tenant, under the heading "Workspaces", not only revision controlled ones. A green tick appears when it validates, and *Validating workspace...* shows while it is checked. You need **View Items** in it ([Permissions in Fusion Manage](../getting-started/installation.md#permissions-in-fusion-manage)). |
| **Primary component field** | The field of a product that holds its Primary Component. It must link to the Components workspace, so the drop-down lists only fields that do, under "Component linking fields", and says *No field links to the Components workspace* when there are none. The add-in fills this field when you set a design as the product's primary component. |
| **Linking column**, under **Variants** | The column of the product's **Grid** tab that holds the component of each variant. The drop-down lists only grid columns that link to the Components workspace, under "Grid columns", and says *No grid column links to the Components workspace* when there are none. |
| **Save**, **Save & Publish** | As on the Item Workspace tab. **Save & Publish** is for a Hub Admin ([Save to Fusion Hub](../getting-started/installation.md#save-to-fusion-hub)). |

**Primary component field** and **Linking column** stay disabled until the workspace validates. As on the other tabs, a hub member sees the tab locked: the settings come from the hub's Configuration File, and only a Hub Admin can change them.

If the drop-downs find no field or column, the workspace needs one that links to the Components workspace. A Fusion Manage administrator adds it: see [Set up the workspace in Fusion Manage](../portfolio/index.md#set-up-the-workspace-in-fusion-manage).

What each setting unlocks:

| Setting | Without it |
|---|---|
| **Enabled** and **Workspace** | Both buttons are greyed out. The tooltip says *The Portfolio Management workspace is turned off in the settings.* or *The Portfolio Management workspace ID is not set.* |
| **Primary component field** | The buttons work, but the first screen of the **View Product Portfolio** window and **Assign Product** stop with an error that asks for it. The **Grid** tab of a product's details, in the window opened with **Browse Product Portfolio**, needs it too. |
| **Linking column** | The first screen of the **View Product Portfolio** window has no **Variants** tab, **Add As Variant** stops with an error that asks for the column, and the rows of a product's **Grid** tab, in the window opened with **Browse Product Portfolio**, have no **Open Design** button. |

The [Product Portfolio](../portfolio/index.md#set-up) page quotes the messages.

## Export destinations

The **Export** tab of **Settings** decides where each exported file is attached in Fusion Manage. You choose a destination for each file format, and it is the one the **Export** window starts on.

<div class="side-by-side" markdown="1">
<div markdown="1">

| Format | What it is | Made from |
|---|---|---|
| **STEP** | A 3D model | The open design |
| **PDF** | To print or share | The open drawing |
| **DWG** | For AutoCAD | The open drawing |
| **DXF** | For CAM and laser cutting | The open drawing |

Each format has two choices:

| Destination | The file is attached to | In the workspace |
|---|---|---|
| **Item** | The item of the component | Items |
| **Component** | The component record | Components |

Every format starts on **Item**. Click **Save** after changing one.

When the Items workspace is turned off or has no workspace ID, **Item** is greyed out and every format is set to **Component**. Your earlier choices come back when the Items workspace is set up again.

</div>
<div markdown="1">

![Settings, Export tab](../images/export-settings.png){ width="560" height="582" }

</div>
</div>

#### How the Export window uses it

The **Export** window starts on the destination you set here for the format you pick. You can still choose the other one for a single export, and the setting is not changed.

The window starts on the other destination instead when the one you set cannot be used:

- **The Items workspace is not set up**, so **Item** is off. The window says so.
- **The Items workspace has lost its lineage or asset ID field**, so **Item** is off. The window says why, and **Component** stays ([If a field goes missing later](#if-a-field-goes-missing-later)).
- **The connection is incomplete**, so **Component** is off. The window says so, and asks you to complete it in Settings.
- **You may not attach files there.** Attaching needs View Items, Add Attachments and Edit Attachments in that workspace ([Permissions in Fusion Manage](../getting-started/installation.md#permissions-in-fusion-manage)).
- **No workspace called Components is found** in Fusion Manage, so **Component** is off.

The window opens either way, and turns off only the destination that cannot be used, with its reason. For how to export, see [The Export Window](../export/index.md#the-export-window).

## Language

The add-in's panels, messages, ribbon buttons and panel titles come from language files. English comes with the add-in. Names, values and messages that come from Fusion Manage and Fusion, such as workspace and field names, picklist values and a server's error text, are shown as they are and are never translated.

### Choose a language

Open **Settings** and go to the **Language** tab (it is also on the sign-in screen). Choose a language under **Display language** and choose **Save**. The open panels change as soon as you save. The ribbon buttons and panel titles are fixed when Fusion starts, so a banner at the top of Settings asks you to restart Fusion for the new language to take effect there. The choice is yours alone: it is kept on your computer and is not part of the hub's Configuration File.

The list groups languages by where they come from:

- **Included with the add-in**: the languages that ship with it.
- **Shared by your hub**: languages your Hub Admin shared in the hub's Configuration File.
- **Your languages**: files you made yourself.

If two files have the same code, yours is used first, then your hub's, then the one that ships with the add-in.

### Add a language

If your language is not in the list, you can create it:

1. On the **Language** tab, enter a **Language code** (for example `de` or `pt-BR`) and a **Language name**, written in that language (for example `Deutsch`), then choose **Create**. Both are required. This makes a file that starts with the English text.
2. Choose **Open folder** and open the new file in a text editor. Translate the text on the right of each line. Keep the names on the left and any `{placeholders}` as they are, then save the file.
3. Choose **Reload**. The language appears under **Your languages**.

The file is kept in `%APPDATA%\MfgToFm\languages` on your computer. Anyone can add a language. It is yours alone until a Hub Admin publishes it to the hub.

### Check a language file

English is the reference. Choose a language that is not included with the add-in and choose **Check language file** to see how its file maps onto English:

- **Translated:** how many texts are translated, and how many are still the same as English.
- **Missing:** names English has that your file lacks. They show in English.
- **Placeholders:** a text must keep the same `{placeholders}` as English. A text that does not is not used and shows in English. The check lists both sets.
- **Not text, or not used:** entries that are not text, or names this version of the add-in does not use, are ignored.
- **Errors:** a file that is not valid JSON, or has no `strings` object, or no text that matches English, cannot be used. The check says why. You cannot choose such a language, and it cannot be shared.

Files in your languages folder or your hub's folder that cannot be read at all, for example because of a typo in the JSON or a file name that is not a language code, are named at the top of the Language tab with the reason, so they do not just go missing from the list.

### Custom languages and sharing them with your hub

Anyone sees their own languages under **Custom languages**, and can edit or delete them. Only a Hub Admin can share them: every language in a Hub Admin's own languages folder is shared with the hub when they **Save & Publish**, so there is nothing to choose. Other members do not see **Save & Publish** on the Language tab.

1. On the **Language** tab, **Custom languages** shows a full-width tile for each language you made. A tile says where the language is:
    - **Local**: the file is on your computer. Every tile says this.
    - **Shared in hub**: the hub's Configuration File has this language, as far as this computer knows (from your last **Save & Publish**, or the last file you read from the hub).
    - **Shared in hub, changes not published**: the hub has an older version, because you have changed the file since. Publish again to update it.
    A language whose file the add-in cannot use shows the reason, and is not shared.
2. As a Hub Admin, choose **Save & Publish** at the bottom of the tab. This saves the Configuration File to the hub, with your languages in it, in a section of their own next to the settings.
3. Members receive them when they read or update the file. They then appear under **Shared by your hub** in their list, and each member still chooses their own language.

Each tile has two icons:

- **Edit** (pencil) opens the language's file in a text editor. Translate the text and save the file. When you come back to Fusion, the add-in reads the file again by itself.
- **Delete** (bin) removes the file from your languages folder, after asking you to confirm. This cannot be undone. If it was the language you were using, the panels go back to English.

Only the languages you made yourself have the icons: the ones that come with the add-in, and the ones your hub shares, cannot be edited or deleted here.

To stop sharing a language, delete it, or remove its file from your languages folder, and publish again: members lose it the next time they update. The Configuration File carries the languages in the folder of whoever publishes it, so publish from the computer that holds your language files. A member cannot edit or delete a shared language, but a file of their own with the same code is used instead. English cannot be shared, and a file may carry up to 30 languages. Files from the hub are checked as they are read, so anything that is not a language, or not text, is ignored. Older versions of the add-in ignore the languages in the file.
