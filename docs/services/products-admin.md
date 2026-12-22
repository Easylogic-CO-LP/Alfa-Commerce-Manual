---
sidebar_position: 10
title: Products in the administrator
description: The Products list and the product form as staff use them, tab by tab, with the Preview, the guard on unsaved changes, the variants grid and the variant window, related and featured products and the labels.
---

# Products in the administrator

<AlfaVersion verified="3.0.0" />

Staff keep the products on two screens: the **Products** list and the product's form (**Product**). In Alfa Commerce's
menu, **Products**, **Categories** and **Manufacturers** stand right under the **Dashboard**, with no heading; the
**Product data** group below them holds **Labels**, **Sections** and **Fields**. What a save does, and how code saves a
product, is on [Saving a product](./products.md).

## What it does

### The Products list

| Column | What it shows |
|---|---|
| The drag handle | The products' order |
| **Featured** | A star: a click features the product or takes it off, for a user with **Products: Change State**. For others it is read only. |
| **Status** | Published, unpublished, archived or trashed |
| **Name** | The name, changed in place; under it the product's labels (below) |
| **Categories**, **Manufacturers** | Where the product is filed |
| **SKU** | Changed in place |
| **Price** | What a visitor pays, which opens the product's price window: see [The products list's Price column](./pricing.md#the-products-lists-price-column) |
| **Stock**, **Available** | The stock, changed in place or in the stock window: see [Stock](./stock.md) |
| **ID** | |

Under each name the product's labels show as small chips, in each label's own name and colours (a dark chip when the
label has none): the shop's labels it shows, given it or by its categories, in the order of the **Labels** screen,
then its own labels. A label the
storefront does not show now (unpublished, or outside its dates) is faded and says "Not shown now: unpublished, or
outside its dates". The chips are the administrator layout `item.labels`,
overridden at `html/layouts/com_alfa/item/labels.php` in the administrator template.

The filters: the search box ("Search by name, SKU, GTIN or MPN", see
[Search engine plugins](../plugins/search-plugins.md)), **Status**, **Featured** (**Featured**, **Not featured**),
**Stock** (**In stock**, **Running low**, **Out of stock**), **Categories**, **Manufacturers**, **Labels** (the products
that show any of the labels chosen), **Reached by discount rule** (see [Reach](./discounts.md#reach)), **Shown with page
section** (the products a section of the shop reaches by its categories, see
[The product page](./product-page.md#the-sections-screen)), **Limited to payment methods** and **Limited to shipping methods**
with **Shipping list** (**Limited to the chosen methods alone**, **Limited, with no published method**,
**Limited, with no published method besides the chosen ones**; see
[Payment and shipping methods](./payments-and-shipments.md)) and **Fields**. The list sorts by **Featured** too.

The toolbar: **New**; **Actions** with **Publish**, **Unpublish**, **Feature**, **Unfeature**, **Archive** and
**Move to trash** (**Products: Change State**), **Restore to active catalogue** on the archived products (for a user
with Joomla's `core.admin` on Alfa Commerce), **Batch** and **Unlock** (**Products: Edit**); **Delete Permanently** on
the trashed products (**Products: Delete**); **Options**.

**Batch** adds the categories and the manufacturers chosen to the checked products, removes them, or puts them in
place of the ones the products have, and can set their main category; it sets the users or the user groups they are
shown to, and gives or takes labels: **Labels to add**, placed with **Their card position**,
**Their product page position** and **Their image corner**, and **Labels to remove**. See
[Labels](./labels.md#a-products-labels).

### In every list: edit locks, the trash and deleting

**Edit locks.** Every list of Alfa Commerce locks its records as Joomla's Articles list does. A record open in its form
is locked for the staff member who opened it until the form is saved or closed, and the list shows a padlock on its
row; the Cart rules, Fields, Checkout fields and Checkout field groups lists show it too, and a checkout field and a
checkout field group are locked while open in their form, as every other record is. The padlock's tip says **Unlock**
to a user who may release the lock and **Locked** to anyone else, and under that who has the record open and since when.

The padlock releases the lock for a user with the list's Edit or Create permission when the lock is the user's own, and,
when someone else holds it, only for a user who may use **System** > **Global Check-in**; to anyone else it is shown,
not clickable.

**Unlock** under **Actions** is Joomla's Check-in, by the same rule, for the records ticked. The list then says how many
of them were locked and are released now ("2 items unlocked.", on the orders "2 orders unlocked."). A record another
user has open stays locked, the others are released, and both are said: "1 item unlocked. Not unlocked: another user has
a selected record open. Only that user, or one with access to Joomla's Global Check-in, can unlock it." Of several such
records it says how many they are.

Joomla's **System** > **Global Check-in** lists and releases the locks of every Alfa Commerce table that has them. Over
the REST API the list's **Unlock** is `POST v1/alfa/<list>/checkin`, with the same rule and the same sentence (see
[Change status, Feature and Check-in](../api/overview.md#change-status-feature-and-check-in)).

**The trash.** **Move to trash** under **Actions** moves the records ticked to the trash, and the **Trashed** choice of
the list's status filter shows them there, where **Publish** and **Unpublish** bring the ones ticked back. The trash of
the orders has **Restore from the trash** in their place (see
[Deleting an order, or cancelling it](./orders.md#deleting-an-order-or-cancelling-it)). **Delete Permanently**, shown in
the trash to a user with the list's Delete permission, deletes the records ticked, not the whole trash.

**What a delete asks.** Every Delete of a toolbar, in the lists and in the windows of an order and of a cart, asks first
in the administrator's own popup, and nothing is deleted before its red button is pressed. The popup's header is the
question and names what is deleted ("Delete the selected products permanently?"). Under it stand:

- in a list, how many records are ticked ("Selected: 3");
- what goes with them or stays, where something does. What it says of products follows **Complete Media Deletion**
  (**Options**, **Images**); the downloadable files go either way:
  - while it is on: "Their variants, prices, texts, images and files go with them, and the carts that hold them lose
    them. A product that was sold on an order is not deleted: it is archived.";
  - while it is off: "Their variants, prices, texts and downloadable files go with them, and the carts that hold them
    lose them. The files of their images stay on the server. A product that was sold on an order is not deleted: it is
    archived.";
- "This cannot be undone."

**Cancel** is on the left, and the red button on the right carries the word of the button that was pressed. The orders'
**Delete Permanently** says first which of the ticked orders can be deleted (see
[To delete an order](./orders.md#to-delete-an-order)). Whatever a record's own rules refuse is refused after the red
button, with the reason at the top of the list.

**What the list says after a button.** **Publish**, **Unpublish**, **Feature**, **Unfeature**, **Archive**,
**Move to trash** and **Delete Permanently**, and the buttons that stand for them in the orders, the stock locations and
the webhooks, say how many records changed ("2 items published.", "2 items featured.", "2 orders moved to the trash.",
"1 location disabled."). A record that was so already is not counted: when none changed and nothing was refused, the
list says nothing. Only a delete says it ("No items deleted."), as when the product deleted was sold and is archived
instead.

What was refused is said with its reason:

- Where a rule keeps some of the records ticked and the others change, the number of those that changed stands beside a
  warning for the ones kept. The currencies, the order statuses, the checkout fields and the orders' trash work this
  way. With every one of them kept, the reason stands alone.
- A change of state of the stock locations, the products or the webhooks is made for all the records ticked or for
  none. With the default location among them no location is disabled: "The default location cannot be disabled; make
  another location the default first."
- A plugin that refuses says why in its own words. One that gives no reason is said to have given none: "The action was
  not done: a plugin refused it and gave no reason."

### The product form

The name and the alias stand above the tabs. The tabs, in this order:

| Tab | What it holds |
|---|---|
| **General** | **Identity** (**SKU**, **GTIN**, **MPN**), the **Short Description** and the **Full Description**. On the right: **Default Category**, **Categories**, **Manufacturers**, **Status**, **Featured**. |
| **Logistics** | **Stock movements** and **Orders** (the product's, in windows), then stock tracking and figures, the dimensions and weight, **Shipping methods** and **Payment methods** (see [Payment and shipping methods](./payments-and-shipments.md)), the quantity rules, backorders, the low stock value, the **Action when out of stock**, the **Low stock message** and **Out of stock message**, and how many customers wait to hear that the product is back (see [Back-in-stock alerts](./stock-alerts.md)) |
| **Pricing & Combinations** | **Discount rules** (see [A product's and a variant's own switch](./discounts.md#a-products-and-a-variants-own-switch)) and the price rows (see [Pricing](./pricing.md)), then the variants, options and informational values |
| **Images** | The product's images. Each has a **Description** of up to 75 characters, the image's alt text. **Insert media**, **Insert URL**, **Add URL** adds a link to a picture, a video or a page elsewhere: nothing at that address is copied to the shop, the gallery shows the thumbnail chosen for the link (or the **URL Thumbnail** of **Options**, **Images**), a click opens the link from its own address, and an address that does not answer is refused (see [What an address must be](../architecture/integrity-and-security.md#webhooks-what-leaves-the-shop)). |
| **Downloads** | The product's files |
| **Related** | The related products (below) |
| **Labels** | The labels the product shows: see [Labels](./labels.md#a-products-labels) |
| **Sections** | The product's own sections, and the shop's sections it replaces or hides on its page: see [The product page](./product-page.md#a-products-own-sections) |
| **Publishing** | The publishing dates, who sees the product, who made and changed it, its **ID** |
| **SEO** | The meta texts and the robots, and the **SEO Preview**: in each language tab, how a search result of the page reads, with the address the page has in that language (its menu item's and categories' path there, and the alias the save makes of the one typed) |
| **Layouts** | This product's layouts, among them **Related Products Shown**; each **Inherit** follows the default category, then the menu item, then the Options |

A plugin that adds a group of fields to the form gets a tab of its own after these (see
[Item and catalogue events](../events/item-and-catalogue-events.md#onitemprepareform)).

The **ID** field carries Joomla's **ID** label, as the id field of every Alfa Commerce form does.

#### Preview

**Preview** in the toolbar opens the product's storefront page under its default category (its first category when none
is marked), in the site's default language when the shop is multilingual:

- **In a window**: the shared window over the form, 90 percent of the screen's height, showing the Alfa loader while
  the page loads and the page as the shopper sees it;
- **In a new tab**.

The control is disabled until the product is saved and published; the save that publishes it draws the form again with
the control enabled. An unpublished product, within its publishing dates, or one whose categories are all unpublished,
renders at its storefront address for a user who may edit products (**Products: Edit**); the listings and the search
show what a visitor sees.

#### The guard on unsaved changes

Some editors of the form save on their own, and the page is drawn again after their save: the variant window, the
**Generate combinations** window, **Set options** and **Set informational**. While the product has unsaved changes,
they do not open. A dialog, **Unsaved product changes**, says why ("Save the product first: this editor saves directly
and the page is drawn again after its save, so the product changes not saved yet would be lost."), lists under
"Changed and not saved yet:" each changed field by its label, its row, or the grid's tab for a variant row taken out,
and offers **Save the product now** and **Cancel**. **Save the product now** saves the product and opens the editor
asked for once the page is back.

A change is what the form would post now against what it held when the page was drawn: a value typed and typed back is
no change, a form never touched is never changed, and an editor's own rewriting of its text as it starts (a paragraph
put around a bare line) is no change: an editor's text is taken as it stands once the editor has started, unless it was
typed into meanwhile. The page asks the editors every quarter of a second whether they have started, at most 60 times.

#### Refusals in a dialog

When **Generate combinations**, **Set options**, **Set informational** or a field's visibility rule is refused, the
refusal opens in a dialog of the page, **Not done**, in the server's own words. A long refusal scrolls inside the
dialog (at most 70 percent of the screen's height). **Generate combinations** refused because the product's own stock
still holds, or because open order lines still need it, links each open order line to its order, opened in a new tab;
the variant window's save links its order lines the same way in the page's message. **Generate combinations** with
nothing new to make says so in the same dialog: "No new combinations: every selected combination already exists."

#### The stock messages

Under the product's **Low stock message** and **Out of stock message** the form states the shop's text from the Options:
"Shop default: ..." (without its markup, cut at 160 characters), or "Shop default: none, the Options leave it empty." An
empty message of the product shows the shop's. A product's own message shows whatever its **Action when out of stock**,
also **Use Global**. The out of stock message shows when the product's salable stock does not cover its smallest sale
and backorders are not allowed. A variant's empty message is its product's.

**Action when out of stock** says what the shop does while the product has no salable stock, its own or, with **Use
Global**, the shop's (**Options** > **Stock** > **Default stock action**): **No action**, **Show notify button**, which
lets a customer ask for an e-mail when the product is back (see [Back-in-stock alerts](./stock-alerts.md)), or **Hide
when out of stock**. A variant can set its own.

#### Featured

A product, a category and a manufacturer can be **featured**: the star in their list, **Feature** and **Unfeature** in
the list's **Actions**, the **Featured** filter and sort, and a **Featured** switch (**No** by default) under the status
in the form. Featuring is a change of state: the star, the actions and the switch ask the list's **Change State**
permission (**Products: Change State**, **Categories: Change State**, **Manufacturers: Change State**). Without it the
switch is read only and a posted value is dropped. **Feature** and **Unfeature** write only the records whose flag
changes, in one transaction, and say how many changed ("3 items featured.").

A featured product is shown where a menu item or a module is set to featured products only, and first where the
catalogue is sorted **Featured first**. A featured category is shown where a tab of the Alfa Catalog module is set to
**Only featured**; a featured manufacturer where a tab of the Alfa Catalog module or a **Manufacturers** menu item is. See [The storefront listing](./listing.md) and
[The catalogue module](../modules/catalog.md). The flag is the `featured` column of `#__alfa_items`,
`#__alfa_categories` and `#__alfa_manufacturers`.

### The variants grid and the variant window

The variants (combinations) of a product are on its **Pricing & Combinations** tab, in a grid saved with the product.
On a narrow screen only the grid's table scrolls sideways, and the panel's buttons wrap onto further lines.

The grid's **Image** column shows the variant's first image as a 56 pixel thumbnail with the count of its other images
("+2"); a click opens the variant's window on its **Images** tab. A variant without an image shows a small drop zone
("Drop or click"). A file dropped there, or chosen, is checked as the **Images** tab checks one (the shop's image types,
the server's upload limit), and the cell then shows it with the note "Stored on Save" and a button that takes it back
out ("Remove the chosen image"). The file travels with the product's form: the product's **Save** stores it, in the
product's one transaction, as the variant's image, through the store the variant's own images use (see
[Media plugins](../plugins/media-plugins.md)). A form closed without saving stores nothing. A chosen image is a change
of the product: until the product is saved, the guard on unsaved changes lists the variant's row.

The save stores no image for a variant that is not a current variant of the product, and says so: "An image chosen for
variant #... was not stored: the product has no such variant now." Nor for a file the server did not receive whole:
"The image chosen for ... was not stored: the server did not receive it whole, as happens with a file larger than it
accepts. Drop it, or a smaller one, in its Image cell again." The rest of the product is saved.

**Edit** on a row opens the **variant window** (its title **Edit Variant**; the screens' texts call it the Studio), a
window of 90 percent of the screen's width whose body is 70 percent of its height, so the variant's form is laid out as
on a full screen. The window saves the variant on its own. Its tabs:

| Tab | What it holds |
|---|---|
| **General** | **Identity**: **SKU**, **GTIN** and **MPN**, a third of the width each, one under the other on a phone; the variant's texts |
| **Logistics** | The variant's stock by location and its stock rules, its **Shipping methods** (**As the product**, **All methods** or **Only these**: see [Payment and shipping methods](./payments-and-shipments.md)), its stock messages |
| **Pricing** | The variant's **Discount rules** switch (**As the product**, **Apply**, **Excluded from all rules**) above its price rows: see [A product's and a variant's own switch](./discounts.md#a-products-and-a-variants-own-switch) |
| **Images** | The variant's own images, as the product's (none: the variant shows the product's gallery), and **Selected image**: the image clicked, large, as stored, with its description |
| **Downloads** | The files the variant inherits and its own |

The window's header has a previous and a next button and the variant's place ("3 / 12"). They keep the tab and the
scroll position. A variant with unsaved changes asks first: "This variant has unsaved changes; switching will discard
them. Continue?". The window's toolbar has **Save**, **Save & Close** and **Close**; after a save, the product's form is
drawn again once the window closes, never under it.

### Related products

The **Related** tab lists the products the product's page shows after its sections, in order, each as it is, on one
of its variants, or with values chosen for it. A link goes one way. How they are saved and judged is on
[Saving a product](./products.md#related-products).

How many show is **Related Products Shown**: **All** (every related product the product has), **None**, or at most a
number from 1 to 12. The product's **Layouts** tab sets it, else its default category's, else the **Single Product**
menu item's, else **Options** > **Layouts** (**All** by default). For a number, at most 48 of the product's links are
read (`RelatedProducts::READ_MAX`): when the first 48 do not stand for the visitor, the page shows fewer. **All** reads
every link and their products 24 at a time (`RelatedProducts::BATCH`).

### The menu item's category

The **Category** field of a **Products** menu item is the category picker of the product form: the tree, each category
with its full path ("Parent / Child").

## When it is used

Every day: staff add and change products here. The REST API writes the same products through the same save (see
[Catalogue](../api/catalogue.md)).

## What you must provide

The product's required fields: its **Name** and its **Default Category**. Changing a product
asks **Products: Edit**, adding one **Products: Create**, publishing or featuring it **Products: Change State**.

## What happens next

The form saves the whole product in one transaction: see [Saving a product](./products.md). The storefront shows the
product as [The product page](./product-page.md) says.

On the storefront these images say what they show (their alt text):

- a product card's image: its description, else the product's name (else its SKU, else "Item" and its number);
- the manufacturer page's logo and the logos of the manufacturers list: their description, else the manufacturer's
  name;
- the category and manufacturer cards of the catalogue module, and the subcategory strip of a listing: their image's
  description, else the name;
- an image card of a choice field: the value's name.

Where the name is already the text of the link or the card it sits in (the subcategory strip, a choice field's image
cards), the image is kept out of the accessibility tree, so a screen reader names it once.

## What can go wrong

| What you see | The usual cause |
|---|---|
| **Preview** is greyed out | The product is not saved yet, or not published |
| The variant window, **Generate combinations** or **Set options** does not open, and a dialog lists fields | The product has unsaved changes: save it first, or **Cancel** and undo them |
| The star does nothing, or the **Featured** switch is read only | The user lacks the list's **Change State** permission |
| The drop zone of a variant's **Image** cell is missing | The variant has an image already: its thumbnail opens the window's **Images** tab |
| An image dropped in a variant's **Image** cell is refused at once | It is not an image of a type the shop takes, or it is larger than the server's upload limit |
| An image chosen in a variant's **Image** cell is not stored by the **Save** | The server did not receive it whole, the variant is not a current one of the product, or a media plugin refused it: the save says which |
| The product's own stock message never shows | It shows only while the stock is low or out, as the stock values say |

## Not documented yet

- The **Logistics** tab field by field.
- The **Generate combinations**, **Set options** and **Set informational** windows.
- The **Publishing** tab's audience fields.
