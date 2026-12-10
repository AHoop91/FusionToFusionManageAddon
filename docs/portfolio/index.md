---
title: Product Portfolio
---

# Product Portfolio

**What you'll do here:** relate a design to a particular product in Fusion Manage, as its primary component or as one of its variants, so everything stays linked. **View Product Portfolio** opens the window on the products the open design is already in, and adds it to a product. **Browse Product Portfolio** opens the same window on the products themselves, with no design open.

!!! note "It links designs and does not create variants"
    Product Portfolio does not create variants. It relates a design you already have to a product and maps it there, as the primary component or as a variant. Fusion Manage keeps that link.

A **product** is an item in the **Portfolio Management** workspace of Fusion Manage. An administrator chooses that workspace in Settings; the add-in does not assume its name. A product points at components in two ways:

- Its **Primary Component** field holds the design the product is mainly built from.
- Its **Grid** tab lists **variants**: one row for each further design.

Both link to the design's record in the Components workspace, not to an item in the Items workspace. Nothing here publishes an item, so the [Items workspace](../configuration/index.md#item-workspace) does not need to be set up.

## Quick steps

1. An administrator sets up the **Portfolio Management** tab of Settings once, and adds the field and the grid column it needs to the workspace in Fusion Manage ([Set up](#set-up)).
2. Open the saved design and choose **Manage ▸ Product Management ▸ View Product Portfolio**. The window opens on the products the design is already the primary component or a variant of ([Where this design is used](#where-this-design-is-used)).
3. To add the design to a product, choose **Assign to product**, choose the product in the list, then choose **Assign Product**. When the product already holds a primary component, or the design, the window asks how to add it ([Add the design to a product](#add-the-design-to-a-product)).
4. To look at products without a design, choose **Browse Product Portfolio** in the quick access toolbar ([The product list](#the-product-list)).

## In this page

| Section | Read it when |
|---|---|
| [Set up](#set-up) | You are setting the feature up, a button is greyed out, or a message says a setting is missing. |
| [Two ways to open it](#two-ways-to-open-it) | You want to know what **View Product Portfolio** and **Browse Product Portfolio** each do. |
| [Where this design is used](#where-this-design-is-used) | You want to know which products hold the open design. |
| [Add the design to a product](#add-the-design-to-a-product) | You are adding the open design to a product. |
| [Create and edit a product](#create-and-edit-a-product) | You need a new product, or to change one. |
| [The product list](#the-product-list) | You are reading the list of products. |
| [Views, filters and columns](#views-filters-and-columns) | You want to change what the list shows. |
| [Browse a product](#browse-a-product) | You want to see what a product holds, or open its designs in Fusion. |
| [If something goes wrong](#if-something-goes-wrong) | A message shows an error. |

## Set up

The **View Product Portfolio** and **Browse Product Portfolio** buttons stay greyed out until **Portfolio Management** is turned on and a workspace is chosen. Setting it up is two jobs, each done once. In Settings, an administrator turns the feature on and says which workspace, field and column to use. In Fusion Manage, an administrator gives that workspace the field and the grid column. Settings lists only the fields and columns that exist, so a workspace that has none yet needs the Fusion Manage job first.

### Get started in Settings

1. [Sign in](../getting-started/installation.md) and connect to your tenant, then open **Manage ▸ Product Management ▸ Administration ▸ Settings**.
2. Choose the **Portfolio Management** tab.
3. Turn the **Enabled** switch on. The rest of the tab is greyed out while it is off.
4. Under **Workspace**, choose the workspace that holds your products. A green tick appears when it validates.
5. Under **Primary component**, choose the **Primary component field**: the field of a product that holds its primary component. If the list says *No field links to the Components workspace*, the workspace needs that field first ([Set up the workspace in Fusion Manage](#set-up-the-workspace-in-fusion-manage)).
6. Under **Variants**, choose the **Linking column**: the column of the product's **Grid** tab that holds the design of each variant. If the list says *No grid column links to the Components workspace*, the workspace needs that column first. Leave it empty if you do not use variants.
7. Choose **Save**. The two buttons light up at once. A Hub Admin can choose **Save & Publish** instead, to store the settings in the hub so that everyone else uses them ([Save to Fusion Hub](../getting-started/installation.md#save-to-fusion-hub)).

<!-- SHOT settings-portfolio.png: ![Settings, Portfolio Management tab: the Enabled switch, a validated Workspace, the Primary component field and the Variants linking column](../images/settings-portfolio.png){ width="640" } -->

<!-- SHOT settings-portfolio-no-field.png: ![The Primary component field list open on a workspace that has no field linking to the Components workspace, saying No field links to the Components workspace](../images/settings-portfolio-no-field.png){ width="640" } -->

Each setting is described in [Portfolio Management settings](../configuration/index.md#portfolio-management). If the tab is locked, your settings come from the hub's Configuration File, and only a Hub Admin can change them.

### Set up the workspace in Fusion Manage

A Fusion Manage administrator does this once, in the workspace that holds your products. The add-in needs two things there, and both are picklist fields that list the items of the Components workspace:

| What | Where | What it holds | Used by |
|---|---|---|---|
| A **Primary Component** field | The **Item Details** tab | The design the product is mainly built from | **Set Primary Component** |
| A linking column | The **Grid** tab | The design of each variant, one row for each | **Add As Variant** and **Update to** |

The add-in does not look for them by name. You choose the field and the column in Settings, so they can be called anything.

!!! important "Give the field and the column the same picklist"
    Use the same Components picklist for both, for example **[WS] Components (All including working)**, showing **Item Descriptor**. The add-in finds a design by the item number its descriptor starts with, for example *PN-000701 - Bracket*, and a component has one entry for each revision. If the picklist of the column has no entry for the revision being added, or more than one, **Add As Variant** stops with an error that says so ([If something goes wrong](#if-something-goes-wrong)).

#### Add the Primary Component field

In Fusion Manage, choose **Administration ▸ Workspace Manager**, expand the products workspace, choose the **Item Details** tab, and choose **Add Field**.

| Setting | Value |
|---|---|
| Field name | `Primary Component`. Any name works. The field ID is made from the name and cannot be changed later. |
| Data Type | Pick List |
| Pick List Options | The components picklist, for example **[WS] Components (All including working)**, showing **Item Descriptor** |

<!-- SHOT fm-primary-component-field.png: ![The Add Field window on the Item Details tab of the products workspace: the field name Primary Component, the Data Type Pick List, and Pick List Options set to the components picklist, showing Item Descriptor](../images/fm-primary-component-field.png){ width="560" } -->

The add-in can assign only a revision that the picklist offers. It picks the latest released revision, and the working version only when there is no released one ([Add the design to a product](#add-the-design-to-a-product)), so use a picklist that includes working versions, as **[WS] Components (All including working)** does. The add-in checks only that the field's picklist is one of the Components workspace. Then choose the field as the **Primary component field** in Settings.

#### Add the linking column to the Grid tab

**Check that the Grid tab is available.** Autodesk's help says role permissions control the **Grid** tab: you create a role for the workspace with the Grid permissions (View, Add, Edit or Delete), create a user group, and assign the group to the role. It also says the tab is disabled by default in the modern interface, and to contact Autodesk to enable it for your site. See [Configure the Grid tab](https://help.autodesk.com/cloudhelp/ENU/PLM-360-Admin/files/GUID-F63BBB49-3D98-4371-96AC-A788F5EB07BD.htm).

<!-- SHOT fm-grid-role.png: ![The role of the products workspace in Fusion Manage with the Grid permissions ticked: View, Add, Edit and Delete](../images/fm-grid-role.png){ width="720" } -->

**Add the column.** In **Administration ▸ Workspace Manager**, select the products workspace, choose the **Grid** tab, and choose **Add Field**.

| Setting | Value |
|---|---|
| Field name | `Component`. Any name works. |
| Data Type | Pick List |
| Pick List Options | The same components picklist as the **Primary Component** field, showing **Item Descriptor** |

<!-- SHOT fm-variants-column.png: ![The Add Field window on the Grid tab of the products workspace: the field name Component, the Data Type Pick List, and Pick List Options set to the components picklist, showing Item Descriptor](../images/fm-variants-column.png){ width="560" } -->

**Show it in the grid.** Fusion Manage lists a new field under **Unassigned Fields**. To show it in the grid, assign it to the **Assigned Fields** column (drag it across, or tick it and choose **Assign**), then choose **Save**.

<!-- SHOT fm-variants-grid-layout.png: ![The Grid tab layout of the products workspace with the Component column assigned to the grid, and no longer under Unassigned Fields](../images/fm-variants-grid-layout.png){ width="720" } -->

Add other columns to the grid if you want to record more about each variant. The **Details** step of **Assign Product** asks for them, and a required column must be filled in ([Add the design to a product](#add-the-design-to-a-product)). Then choose the column as the **Linking column** in Settings.

### What people need in Fusion Manage

Your Fusion Manage role must let you view the products workspace (**View Items**). **Create New Product**, at the left of the top bar of the list, is hidden when your role may not add items there, and when the window was opened with **Browse Product Portfolio**. Fusion Manage refuses anything else you may not do, such as changing a product or adding a row to its **Grid** tab, and the window shows what it said ([Permissions in Fusion Manage](../getting-started/installation.md#permissions-in-fusion-manage)).

### If a setting is empty

A workspace alone lights the buttons up, but two more settings decide what works:

| Setting | If it is empty |
|---|---|
| **Enabled** and **Workspace** | Both buttons are greyed out, and the tooltip says why: *The Portfolio Management workspace is turned off in the settings.* or *The Portfolio Management workspace ID is not set.* |
| **Primary component field** | The first screen of the window opened with **View Product Portfolio** stops with *Choose the Primary component field in Settings, on the Portfolio Management tab, first.* (it puts *Could not check where this design is used:* in front of it), and so does **Assign Product**. The **Grid** tab of a product's details, in the window opened with **Browse Product Portfolio**, needs the field too. |
| **Linking column**, under **Variants** | The first screen says *The Variants column is not set up in Settings, so variants were not checked.* and has no **Variants** tab. **Add As Variant**, and keeping the old primary component as a variant, stop with *Choose the Variants linking column in Settings, on the Portfolio Management tab, first.* On the **Grid** tab of a product's details, in the window opened with **Browse Product Portfolio**, the rows have no **Open Design** button, and a line says *The Variants linking column is not set up in Settings, so a row cannot be opened in Fusion.* |

## Two ways to open it

The two buttons open the same window, a palette docked at the right of Fusion. The button you choose says what the window opens on and what you can do in it. The list of products, its views and its filters are the same either way. If you are signed out, either button asks you to sign in first.

| | **View Product Portfolio** | **Browse Product Portfolio** |
|---|---|---|
| Opens on | [Where this design is used](#where-this-design-is-used) | [The product list](#the-product-list) |
| Where | **Manage ▸ Product Management** panel, in the **Design** workspace only | The **Fusion Manage Item Management** drop-down in the quick access toolbar at the top of Fusion, in any workspace |
| Needs | A saved design that is open. Without one the button still works, and the window says why it cannot check | Nothing open |
| You can | Check where the design is used, [add it to a product](#add-the-design-to-a-product), and [create or change a product](#create-and-edit-a-product) | Read products, change views, and [see what a product holds](#browse-a-product), with its designs opened in Fusion. It does not assign, create or change anything |

<!-- SHOT portfolio-toolbar-menu.png: ![The quick access toolbar drop-down named Fusion Manage Item Management, open, with the Browse Product Portfolio button](../images/portfolio-toolbar-menu.png){ width="360" } -->

The ribbon button is also shown in the [overview](../getting-started/overview.md#the-user-interface). Choosing a button while the window is open sets the window to that button's way and starts it over: **View Product Portfolio** checks the open design again, and **Browse Product Portfolio** goes to the list, without the buttons that need a design. Views belong to the workspace, not to a design, so you create, rename and delete [views](#views-filters-and-columns) either way.

## Where this design is used

**View Product Portfolio** opens on this screen. It reads the open design's item number and looks for it in every product, whatever revision the product holds. It checks again each time the window opens, when you choose **Refresh**, and after you assign the design to a product.

!!! warning "Choose Refresh after you switch documents"
    The window does not follow Fusion's active document. It shows the design that was open when it last checked. **Assign Product** acts on the design that is open at the moment you press it, so after you switch to another document, choose **Refresh** first to see which design you are working on.

<!-- SHOT portfolio-usage.png: ![The View Product Portfolio window for PN-000701: the design's picture, name, item number, revision and state at the top with the Refresh and Assign to product buttons, and the Primary Components and Variants tabs with a card for each product](../images/portfolio-usage.png){ width="900" } -->

- **The head** shows the design: its picture, name, item number, and the revision and lifecycle state of its record in the Components workspace. The design's name is the heading, and *Where this design is used* shows in its place when there is no name to show. If the design cannot be read at all, a line under the heading says *Could not read this design:* and the reason. Grey blocks stand in while they are read. The revision and state stay blank when the design has no record there yet. **Refresh** checks again.
- **Assign to product**, in the head, opens [the product list](#the-product-list) to [add the design to a product](#add-the-design-to-a-product).
- **Two tabs** list the products as cards. **Primary Components** holds the products whose Primary Component is this design. **Variants** holds the products that have it in a row of their Grid. Each tab says how many cards are shown of how many there are, for example **Variants (25 of 80)**, and **(0)** when there are none. The window opens on the tab you chose last, else on the first one that has cards.
- **Each card** shows the product's picture, name and item number, and a **Primary** or **Variant** badge. A variant card also says **Held in 1 row** or **Held in 3 rows**. A click on a picture shows it larger. A picture that cannot be read leaves a plain picture icon, and pointing at it says why. The three dots at the right of a card open a menu with **Open in Fusion Manage**, which opens the product in your browser.
- **Load more** adds the next 25 cards to a tab.

What the window says in place of cards:

| It says | It means |
|---|---|
| *{number} is not the primary component or a variant of any product.* | The design is in no product. |
| *Not the primary component of any product.* or *Not a variant of any product.* | One tab is empty, and the other has cards. |
| *The design has not been saved, so it has no item number.* or *{part number} has no item number, so it has not been published to Fusion Manage.* | There is nothing to look up yet. Save the design, or publish it ([Publishing](../publishing/index.md)). The second line starts with the design's part number. |
| *Insufficient permissions to view the Portfolio Management workspace.* | See [If something goes wrong](#if-something-goes-wrong). The head is hidden as well. |
| *Could not check where this design is used: …* | The check failed, and the reason follows. Choose **Refresh** to try again. A failed check is never shown as *not in any product*. |
| *The Variants column is not set up in Settings, so variants were not checked.* | No **Linking column** is chosen, so only primary components were looked for, and there is no **Variants** tab. |

<!-- SHOT portfolio-usage-empty.png: ![The View Product Portfolio window for a design that is in no product: an empty box icon and the line saying the item number is not the primary component or a variant of any product](../images/portfolio-usage-empty.png){ width="900" } -->

## Add the design to a product

The add-in links the open design to the product by its item number. Choose **Assign to product** on [the first screen](#where-this-design-is-used). The window shows [the product list](#the-product-list), with **Create New Product** at the left of its top bar, and **Back**, **Edit** and **Assign Product** in its footer.

**Which revision is used.** A component has one entry for each revision. The add-in picks the **latest released revision**, and the **working version** only when there is no released revision. (The Manufacturing Data Model cannot say which one you meant: it gives the same link for every revision.)

<!-- SHOT portfolio-assign-list.png: ![The View Product Portfolio window on the product list: Create New Product at the left of the top bar, a row chosen, and the buttons Back, Edit and Assign Product in the footer](../images/portfolio-assign-list.png){ width="900" } -->

**To add the design:**

1. Choose the product in the list. Pick a view and use its filters if you want to narrow the list ([Views, filters and columns](#views-filters-and-columns)), then click a row. **Edit** and **Assign Product** stay greyed out until a row is chosen. **Back** returns to the first screen.
   To make a new product instead, choose **Create New Product**. It opens [the product form](#create-and-edit-a-product), and the product you save is chosen in the list for you. The button is hidden when your role may not add items.
2. Choose **Assign Product**. The button says **Assigning...** while the window looks at what the product holds. A message, **Checking existing product** (*Looking at what this product already holds.*), shows when that takes more than a moment.
3. What happens next depends on what the product holds:

| The product | What happens |
|---|---|
| It has no primary component, and no row of its Variants grid holds the design | The design becomes its Primary Component at once, with no question. |
| It has a primary component, or a row of its Variants grid holds the design | A question opens, titled **Assign {number} To {product}**, for example *Assign PN-000701 To Bracket assembly*. It says how to add the design, or that the design is the primary component already. |

Rows that hold other components do not count, so a product with variants but no primary component gets the design as its primary component at once.

**The question** has one to three steps, shown as a row of numbered dots under it: **Choose**, **Review** (only when you set the primary component) and **Details** (only when a row is added to the Variants grid). **Cancel**, Escape, or a click outside the question closes it and changes nothing. **Next** goes on to the next step, and **Back** goes back. The button of the last step reads **Confirm**, and the buttons of the steps before it read **Next**. When a choice needs no more steps (**Add As Variant**, when the Variants grid has no column of the row for you to fill in), **Choose** is the last step, and its button reads **Confirm**.

### Choose

It leads with *The primary component is {current}. Choose how to add {number}.* or, when the product has none, *Choose how to add {number} to this product.* Two cards say what each choice does:

| Card | What it does |
|---|---|
| **Set Primary Component**, *Change the primary component* | Makes the design the product's Primary Component. |
| **Add As Variant**, *Add to the Variants grid* | Adds the design as a row of the product's Variants grid. |

<!-- SHOT portfolio-assign-choose.png: ![The question Assign PN-000701 To Bracket assembly on its Choose step: the two cards Set Primary Component and Add As Variant with Add As Variant chosen, and the steps Choose and Details under them](../images/portfolio-assign-choose.png){ width="720" } -->

A product that has a primary component starts on **Add As Variant**, and one that has none starts on **Set Primary Component**. Click the other card to change the choice. A card that cannot be used is greyed out and says why:

- *Already the primary component* on both cards, when the design is the product's Primary Component at this revision. The add-in would refuse it as a variant of its own product, so neither card can be chosen. The line above the cards then says *{number} is already the primary component of this product at this revision.*, nothing is chosen, **Next** stays greyed out, and **Cancel** is the way out. No **Update to** rows are listed either.
- *Already a variant of this product* on **Add As Variant**, when a row of the Variants grid holds the design at this revision. **Set Primary Component** can still be chosen.

Nothing is chosen at first when the card the question would start on is greyed out.

When the product's Variants grid holds the design at another revision, and **Add As Variant** is chosen, a note says *{number} is in the Variants grid at another revision. Update that row, or add this revision as a new row.* Each such row is listed with an **Other revision** badge and an **Update to {revision}** button, for example **Update to B**. **Update to** changes that row to this revision at once and closes the question, with no more steps.

### Review

**Set Primary Component** goes to **Review**. It shows the change: **Current primary component** and **New primary component**, each with its revision beside it, and **None set** in place of the current component when the product has none. A note says *{number} is the primary component at {have}. Replacing it changes the revision to {want}.* when the product's primary component is this design at another revision.

<!-- SHOT portfolio-assign-review.png: ![The question on its Review step: the current and new primary component with their revision badges, and under Options the box Keep Current Primary Component As Variant ticked](../images/portfolio-assign-review.png){ width="720" } -->

- When the current primary component is a different component, a box, **Keep Current Primary Component As Variant**, is ticked at first, under **Options**. The current component is then added to the Variants grid before it is replaced, unless a row of the grid holds it already, so it is not copied. Untick it to replace the component without keeping it.
- When the design is a variant of the product, setting it as the primary component also deletes its rows from the Variants grid, so the design is not held twice. The rows are found by the item number, so a row that holds another revision of the design is deleted too. If Fusion Manage refuses to delete a row, the Primary Component is changed anyway, and the window says so ([If something goes wrong](#if-something-goes-wrong)).

### Details

A row is added to the Variants grid by **Add As Variant**, or by keeping the old primary component. The **Details** step then asks for the other columns of the grid (*Fill in the details for the new row.*). *Loading the grid columns...* shows while they are read. When the grid has no other columns to fill in, the step is left out (*The Variants grid has no other columns to fill in.*). A required column must be filled in, and each value is checked: **Confirm** stays greyed out until every value is right. The same values go to each row added.

<!-- SHOT portfolio-assign-details.png: ![The question on its Details step: the line Fill in the details for the new row and the other columns of the Variants grid, with a required one filled in, and the Back and Confirm buttons](../images/portfolio-assign-details.png){ width="720" } -->

### After you confirm

While the change is sent, the button says **Assigning...**, and **Updating product** (*Adding your design to the product. This only takes a moment.*) shows when it takes more than a moment. When the change is done, the window goes back to the first screen and checks again, so the tabs show how the design stands now, and the list is read again. The window does not say what was done: the cards do.

If it fails, the question is closed and the reason shows in a line above the table ([If something goes wrong](#if-something-goes-wrong)). Choose **Assign Product** to start again. If the product changed after the window looked at it, for example someone set a primary component in the meantime, nothing is sent: the window looks at the product again and asks again.

## Create and edit a product

Both use the same form. **Create New Product**, at the left of the top bar of the list, opens it blank, and is hidden when your role may not add items. **Edit**, in the footer, opens it filled in with what the chosen product holds. Neither is there when you opened the window with **Browse Product Portfolio**, which only reads. The form is read from Fusion Manage each time it opens, so a change to the workspace shows at once.

<!-- SHOT portfolio-product-form.png: ![The product form in the View Product Portfolio window: the Save and Cancel buttons at the top with the line * Required field, the Filters strip with Search Fields and Required Fields Only, folding sections with their fields, a greyed Primary Component field, and a footer with the line 2 to fix before you can save and the What is needed button](../images/portfolio-product-form.png){ width="900" } -->

- **The form is the workspace's own.** It has the sections and fields the workspace has in Fusion Manage. A section is titled with its place, for example *Details (1 of 4)*, and folds. One that the workspace holds folded starts folded. A section can also hold a grid of fields, drawn as a table that scrolls sideways. Fields come as text, long text, whole numbers, numbers, dates, check boxes, radio buttons, picklists, link pickers and pictures. A link picker opens a searchable list that loads in batches and takes one choice or several. A picture is dropped or chosen as a file, under 5 MB. **Clear Image** takes it out of the form so you can choose another one. On an edit the product keeps its picture until you choose a new one.
- **Some fields are left out:** fields Fusion Manage computes, fields nobody can edit (one that has a description shows its name and an *i* icon that holds the description), hidden fields, and kinds the form has no control for.
- **Primary Component** is shown greyed out, with *Filled in automatically when the product is assigned.* It is filled in by [Assign Product](#add-the-design-to-a-product), not here. (This is so when the **Primary component field** is set in Settings.)
- **Search Fields** and **Required Fields Only**, under **Filters** at the top, hide the fields that do not match, and the sections with nothing left. *No fields match the filters.* shows when nothing is left.
- **Checks run before anything is sent**: required fields, email addresses, whole numbers and numbers, lengths, ranges, formats, and fields that depend on another field. The count in the footer and **Save** follow what you type, and a message appears under a field when you leave it. Anything else, such as whether a value is unique, is left to Fusion Manage.
- **The footer** says *Loading the form…*, *Ready to save.* or, for example, *2 to fix before you can save.* **What is needed** opens **What is needed to save**, which lists the required fields (**Required fields (3 of 5 filled in)**) and what is not right (**Needs attention (2)**). Choose an entry to jump to its field. Its **Close** button, or Escape, closes the list.
- **Save**, at the top, sends the product (*Saving the product…*). It is greyed out until nothing is left to fix. The form then closes, and the list is read again with the saved product chosen, when the view shows it. A new product is not assigned to the design: choose **Assign Product** to do that. If Fusion Manage refuses, each reason shows under the field it names. A reason that names no field shows above the form, in Fusion Manage's words. When every reason names a field, the line above the form says *Fusion Manage did not accept the product.*
- **An edit sends only what you changed**, and sends nothing if nothing changed. A blank value is never sent, so an edit cannot clear a field. To clear one, do it in Fusion Manage.
- **Cancel**, at the top, or Escape closes the form and goes back to the list. They are shut while the product is being saved.

<!-- SHOT portfolio-checklist.png: ![The What is needed to save list over the form: Required fields with a tick on those filled in and a mark on those that are not, and Needs attention listing a field and what is wrong with it](../images/portfolio-checklist.png){ width="900" } -->

## The product list

The list is the same either way. **Assign to product** opens it when you opened the window with **View Product Portfolio**, and **Browse Product Portfolio** opens on it. No design needs to be open for **Browse Product Portfolio**.

<!-- SHOT portfolio-list.png: ![The product list opened with Browse Product Portfolio: the view drop-down showing a view name and its count, Refresh view, Filter the view, Choose columns and Actions in the top bar, a table of products with a round button on each row, and the count line and the View details button below](../images/portfolio-list.png){ width="900" height="589" } -->

- **The top bar** holds, from the left, **Create New Product** (not when you opened the window with **Browse Product Portfolio**), the **view** drop-down, **Refresh view**, **Filter the view** (the funnel), **Choose columns** and, at the right, **Actions** (the gear). **Actions** has one entry, **Compact rows**, which makes the rows shorter. The window remembers it, and in compact rows pointing at a picture shows it larger.
- **The table** shows the columns of the chosen view. The first column of the view is shown in bold. A view can start with any field, so it is not always the product's name. Pictures fill in after the rest of the row. Drag the right edge of a column heading to widen it. A funnel in a heading filters that column ([Filters](#filters-and-columns)).
- **Choose a product** by clicking its row, or its round button, or pressing Enter or Space on it. Click it again to let it go. When you opened the window with **Browse Product Portfolio**, double-click a row to see its details.
- **The rows** are read 50 at a time. The line under the table says, for example, *3 out of 3 total records in this view being displayed.* **Previous** and **Next** appear when there is more than one page. The window remembers the view you used last.
- **The buttons** are at the right of the footer. After **View Product Portfolio** they are **Back** (to the first screen), **Edit** ([the product form](#create-and-edit-a-product)) and **Assign Product** ([add the design to the product](#add-the-design-to-a-product)). After **Browse Product Portfolio** there is only **View details**, which shows [what the chosen product holds](#browse-a-product). **Edit**, **Assign Product** and **View details** stay greyed out until a row is chosen.

An empty view says *This view has no rows.* A workspace with no views says *The workspace has no views.* Errors appear above the table.

## Views, filters and columns

A **view** is one of the Fusion Manage views of the Portfolio Management workspace: a set of columns, filters and a sort.

!!! warning "Views are shared"
    Creating, renaming and deleting a view, and saving its filters or columns, changes it for everyone who uses it, in Fusion Manage too. **Delete view?** says so, and so does the tooltip of **Save** in the filters and columns panel and in a column's filter pop-up. The windows that create and rename a view do not.

### Choose, create, rename and delete a view

The **view** drop-down lists the views. Point at a view to see its pencil (rename) and bin (delete). The list ends with **Create new view**.

<!-- SHOT portfolio-new-view.png: ![The Create new view dialog: the Name box with its 12/30 counter, the Selected columns list on the left with drag handles and Remove all, the Available fields list on the right with a search box, and the Cancel and Create view buttons](../images/portfolio-new-view.png){ width="720" } -->

- **Create new view** asks for a **Name** (30 characters at most, with a counter) and the columns. **Selected columns** are on the left: drag a row by its handle to reorder, or press Alt+Up or Alt+Down, and press Delete to remove one. **Remove all** clears the list. **Available fields** are on the right, by section, with **Search fields**. **Create view** needs a name and at least one column.
- **Rename view** asks for a new name.
- **Delete view?** asks you to confirm. The products in the view are not deleted.

### Filters and columns

The funnel (**Filter the view**) and **Choose columns** open one panel at the right, with two tabs, **Filters** and **Columns**. Choosing the button for the tab already shown closes the panel.

<!-- SHOT portfolio-filters.png: ![The Filters tab of the view panel: a search box, a card for a field with a filter row set to a type and a value, And and Or, Add filter, Show column, and the Cancel and Save buttons](../images/portfolio-filters.png){ width="900" height="589" } -->

- **Filters** has a search box that lists every field the view can be filtered by, by section. Choose a field to get a card. A card holds a match rule, **And** (every filter must hold) or **Or** (one is enough), and one line for each filter: a type and, for most types, a value. **Add filter** adds a line (in the pop-up of one column the button reads **Add another filter**). Some columns take one filter only: the button is then greyed out, and its tooltip says *This column takes one filter only.* **Show column** is ticked when the card appears, so a field you filter by becomes a column of the view. Untick it to filter by the field without showing it. A green funnel marks a field or section that already has a filter.
- **Columns** has **Shown columns** (drag to reorder, untick to hide; a view keeps at least one) and **Available columns**, a searchable list by section. A funnel on a shown column means it has a filter. Choose it to go to **Filters**.
- **Save** writes the filters and the column order into the view in one step. **Cancel**, Escape, or a click outside the panel closes it and drops the changes.
- The funnel in a column heading opens a small pop-up that filters just that column, with its own **Save**.

<!-- SHOT portfolio-columns.png: ![The Columns tab of the view panel: Shown columns with drag handles and ticks, a funnel on a column that has a filter, and Available columns grouped by section with a search box](../images/portfolio-columns.png){ width="900" height="589" } -->

## Browse a product

From the list in **Browse Product Portfolio**, choose a product and then **View details** (or double-click its row). The details are laid out as the [Item Panel](../item-panel/index.md) is.

<!-- SHOT portfolio-details.png: ![A product's details in Browse: the breadcrumb Products and the product name, the product name with its workflow state, the Open Design, Open in browser and Refresh buttons, the tabs, and the Grid tab with a row for each variant and an Open Design button on each row](../images/portfolio-details.png){ width="900" height="589" } -->

- **The header** shows the product's name and its workflow state. **Open Design** opens the design of the product's Primary Component in Fusion, and is there only when the product has one. **Open in browser** opens the product in Fusion Manage, and **Refresh** reads it again. The breadcrumb (**Products**) goes back to the list.
- **The tabs** are the ones the workspace has, named as Fusion Manage names them, in this order: the item's fields, files, Grid, bill of materials, where used, workflows and change log. They work as the [Item Panel's tabs](../item-panel/index.md#tabs) do. The **Files**, bill of materials, where used, workflows and change log tabs are read when you first open them. The item's fields come with the product, and the **Grid** is read as soon as the details open. Two things differ: the **Files** tab only lists files, with no export or attach tools and no **Out of Date** mark, and the **Grid** tab is this window's own.
- **The Grid tab** shows the product's Grid as Fusion Manage lays it out, with columns you can widen and sort. Each row that names a component has **Open Design**, and the column that names the component is a link that opens it in Fusion Manage in your browser. An empty grid says *No rows*. A grid that could not be read says *Could not read this product:* and the reason, in the tab, whichever of the two reads answers first, and the rest of the product is still shown.

**Open Design** finds the design from the lineage ID of the component's record in the Components workspace, then asks Fusion to open it. While it works the button says **Opening...**. Fusion finds a design in the **active hub** only, so switch to the hub that holds it first.

## If something goes wrong

| You see | Why, and what to do |
|---|---|
| Both buttons greyed out | Portfolio Management is off, or has no workspace ([Set up](#set-up)). |
| *Choose the Primary component field in Settings, on the Portfolio Management tab, first.* | No **Primary component field** is set. Choose it in [Portfolio Management settings](../configuration/index.md#portfolio-management). |
| *Choose the Variants linking column in Settings, on the Portfolio Management tab, first.* | **Add As Variant**, **Update to**, or **Keep Current Primary Component As Variant** needs the **Linking column**, and none is set. Choose it in [Portfolio Management settings](../configuration/index.md#portfolio-management), or untick the box. |
| *Insufficient permissions to view the Portfolio Management workspace.* | Fusion Manage does not let you read the workspace, or the Client ID has no Fusion Manage user mapped to it. Ask your Fusion Manage administrator ([Allow the Client ID in Fusion Manage](../getting-started/installation.md#23-allow-the-client-id-in-fusion-manage), [Permissions in Fusion Manage](../getting-started/installation.md#permissions-in-fusion-manage)). |
| *No component matching {number} in {lookup} ({count} option(s) came back for it).* | The picklist behind the **Primary component field** has no entry with this item number. For **Add As Variant** and **Update to**, it is the picklist behind the **Linking column**. The design needs a record in the Components workspace, and the field must be the one that links to it. |
| *{field} is not a field of workspace {workspace} that links to the Components workspace. Check the Portfolio Management settings.* | The chosen **Primary component field** no longer links to the Components workspace. For **Add As Variant** and **Update to**, the same goes for the **Linking column**. Choose it again. |
| *{title} is not in the picklist of the Variants column {column}. Check the Portfolio Management settings.* | The **Linking column** has no entry for this revision, or more than one. Check the column in the settings. |
| *{current} cannot be added as a variant: the product does not say which component it is.* | You chose to keep the old primary component as a variant, but it holds no link to a component. Untick **Keep Current Primary Component As Variant**, on the **Review** step. |
| *{number} is now the primary component, but its row in the Variants grid was not removed. …* | The Primary Component was changed, but Fusion Manage refused to delete the row, and its reason follows. Delete the row of the **Grid** tab in Fusion Manage. You may lack the permission to delete rows. |
| *Fusion Manage did not accept the product.* or *Fusion Manage did not accept the variant: …* | Fusion Manage refused the write. A variant message gives its reason after the colon. A product saved in the form shows each reason under the field it names. A refused assign shows only the message, above the table. |
| *Could not open the design in Fusion: Fusion could not find that design in the active hub.* | The add-in knows which design it is, but Fusion cannot find it in the hub that is active now. Switch to the hub that holds it. |
| *Could not open the design in Fusion: No Fusion design is linked to this component.* | The component's record has no lineage ID, so Fusion has nothing to open. |
| *Could not read this product: …* | The product could not be read, and the reason follows. When it fills the window, choose **Products** to go back, then **View details** again. When it is in the **Grid** tab only, the rest of the product is shown: choose **Refresh** to read it again. |
