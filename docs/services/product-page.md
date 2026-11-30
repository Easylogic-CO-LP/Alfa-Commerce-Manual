---
sidebar_position: 11
title: The product page
description: What the storefront's product page shows and in what order, the shop's sections and a product's own, the payment and shipping blocks, where each item field sits, and the tokens that put a product's values inside a text.
---

# The product page

<AlfaVersion verified="2.3.0" />

The product page is the storefront's page of one product (`view=item`, drawn by `site/tmpl/item/default.php`). This page
says what it shows, in what order, and what the shop sets for it: the sections, the place of each item field, and
the values a text shows with a token. The labels on it have a page of their own: [Labels](./labels.md).

## What it does

The page is two columns, then the sections under them, then the related products:

1. **The images**, with the labels placed in the image.
2. **The product's name**, then in order: the Title place, the short description, the ShortDescription place, the
   price, the Price place and the stock line.
3. **The buy form**: the field selectors (the BuyForm place), the **Specifications** list (the Specifications place),
   the payment methods block and the shipping methods block (unless the page is set not to show them), the quantity and
   the add to cart button, the NearAddToCart place. Then the product's manufacturers and categories.
4. **The sections**, under the two columns: the description, the specifications table, the shop's sections, the
   product's own sections and the sections plugins add. A section of the shop placed elsewhere on the page is a small
   block at its place instead (see [A section placed elsewhere on the page](#a-section-placed-elsewhere-on-the-page)).
5. **The related products**, as many as **Related Products Shown** says (see
   [Products in the administrator](./products-admin.md#related-products)).

A place (`ItemSurface`, `administrator/src/Event/ItemFields/ItemSurface.php`) is where item fields, labels and plugins
put their parts. The sections and the related products sit after the product's own container: a change of variant
draws the container again and leaves them, and the tab chosen among the sections, as they are.

In catalogue-only mode (**Options** > **Cart** > **Online sales**: **Catalogue only**) the page shows no price and
nothing can be bought: the buy form is a plain block, and the values of each field the customer chooses are listed
read only as a row of the Specifications section (see [Where an item field sits](#where-an-item-field-sits)).

### The sections

The sections stand in this order (`PageSections::collect()`, `site/src/Helper/PageSections.php`):

1. **Description**: the product's description, then what is placed in it (the fields placed
   **In the description, after its text** and the labels at **Above the full description**).
2. **Specifications**: a table with one row for each field placed **In the Specifications section**, and in
   catalogue-only mode one row for each field the customer chooses, after them. It shows only while it has a row.
3. The shop's sections placed **With the sections under the product** that the visitor is shown on the product now,
   in the order of the **Sections** list: those for the product's categories, within their publishing dates, whose
   access level is one of the visitor's.
4. The product's sections of its own (the rows that replace none of the shop's sections), in the order of its
   **Sections** tab.
5. The sections plugins contribute, in the order they contribute.

A section without a title, or with nothing in its body, is left out. Every section has a key, and its element id is
`section-<key>`: `description`, `specifications`, the key of one of the shop's sections, `own-<id>` for a product's
section of its own; for a section an item field adds, the field's machine name, and for a plugin's, the key its layout
data gives.

### The Sections screen

The shop's sections are records of their own, on the **Sections** screen, in the menu's **Product data** group.

The list shows the drag handle, **Status**, the title with its key under it, **Type** (a section of the **Field** type
names its field), **Placement**, **Categories** (**Every product** when none) and the ID. Under the key, a section shows
its **Start publishing** and **Finish publishing** when it has them, and its **Access** when that is not Public. The
status of a published section that has not begun yet, or has ended, carries Joomla's pending or expired mark. Above the
list a line says: "Every product page shows its description and its specifications first, then these sections in this
order, then the product's own sections. A section placed elsewhere on the page is shown there, in this order among the
sections placed with it. Drag a row to move its section on the page." The order of the list is the order on the page,
at each place, and a new section stands last. A section without a title of its own is named by its field, its block, or
else its key, followed by "(no title of its own)". The list is searched by title or key and filtered by status and by
type.

A section's form has the **Title** and the **Key** at the top, then two tabs. The first holds the content (**Type**,
**Field**, **Body**) with **Placement on the product page**, **Status**, **Access** and **Categories** beside it; the
**Publishing** tab holds **Start publishing** and **Finish publishing**, then who made and last changed the section,
when, and its ID.

| Field | What it does |
|---|---|
| **Title** | The section's heading, or its tab, per language. A section of the **Text** type needs one in the shop's default language. Left empty, a section of the **Payment methods** or **Shipment methods** type shows the block's own heading, and one of the **Field** type the field's name. |
| **Key** | Names the section: the product page's link to it (`#section-key`) and a template override use it. It is set once: written while the section is new, or made from the title while left empty, in lower-case letters, digits and hyphens, at most 64 characters (**Warranty and returns** gives `warranty-and-returns`). From the first save on it is read only, so a link to the section keeps working. |
| **Type** | **Text**: its title and its body. **Payment methods** or **Shipment methods**: that block, each method as its plugin draws it. **Field**: the values the product has for an informational item field. |
| **Field** | For a section of the **Field** type: the informational item field whose values it shows |
| **Body** | For a section of the **Text** type: the section's content, per language, with the editor's buttons |
| **Placement on the product page** | Where the product page shows it: **With the sections under the product** (the default), or **Under the title**, **Under the price**, **Under the short description**, **In the description, after its text**, **Beside add to cart** or **In the buy box, with the specifications**, where it is a small block of its title and its content. For example, **Under the price** shows a section "Delivery in 2 days" right under the product's price. See [A section placed elsewhere on the page](#a-section-placed-elsewhere-on-the-page). |
| **Status** | Only a published section is shown |
| **Access** | The visitors who are shown the section: those whose Joomla access levels include this one. **Public**: everyone. For example, **Registered** shows a section with wholesale terms only to customers who are logged in; the other visitors see the page without it. A new section starts on the Global Configuration's default access level. |
| **Categories** | Only the products of these categories show the section. None chosen: every product. |
| **Start publishing**, **Finish publishing** | Optional. The product pages show the section from the start and until the finish, in your time zone, and not after the finish; empty is no bound. For example, a "Christmas delivery" section with 1 December 2026 09:00 and 24 December 2026 18:00 shows from that morning and is gone that evening. |

The key of a new section is made, while the **Key** box is empty, from the title in the shop's default language (the
edit screen fills the box as you type the title, until you type a key of your own), else from a title in another
language, transliterated in its language; else from the field's machine name for a section of the **Field** type; else
from the type. A key another section holds is saved with `-2`, `-3` after it, and the save says so: "The key ... is
another section's, or one the product page gives its own sections: the section was saved with the key ...". The keys
`description` and `specifications`, and `own-` followed by a number, are the page's own: a section never takes one. A
section saved before keeps its key: a save that sends none, or the same, keeps it.

The save refuses, and saves nothing:

- a section of the **Text** type without a title in the shop's default language: "A text section needs a title in ...,
  the shop's default language: the product page does not show a section without one. Nothing was saved." A write that
  leaves the title out, such as a REST `PATCH` of another field, is judged with the stored title;
- a section of the **Field** type without an informational field: "A field section shows an informational item field:
  choose one. Nothing was saved.";
- a type other than the four (a REST write): "The type ... is not one of Text, Payment methods, Shipment methods or
  Field. Nothing was saved.";
- a placement other than the seven (a REST write): "The placement ... is not one of the places of the product page a
  section can be shown at. Nothing was saved.";
- an access level the site does not have: "The access level ... is not one of the site's access levels (Users > Access
  Levels). Nothing was saved.";
- a **Finish publishing** at or before the **Start publishing**: "The section's publishing finishes before it starts.
  Nothing was saved.";
- another key for a section saved before (a REST write, since the form shows the key read only): "A section keeps the
  key it was first saved with, so a link to it keeps working: this section's key stays ...", naming the key, and
  "Nothing was saved.";
- a category newly chosen that is archived or trashed, or inside one that is.

A section deleted from the trash takes with it its texts, its categories and every product's row that replaces it.

A save of a section, a change of its state or of the order, and a delete drop the pages Joomla's page cache stored,
once the change is written, so no stored page keeps showing a section as it was (see
[Caches and the page cache](../architecture/caches.md)).

The screen has permissions of its own, under **Options** > **Permissions**: View, Create, Edit, Change State and Delete
(`alfa.pagesections.view`, `.create`, `.edit`, `.edit.state`, `.delete`).

What each type shows on a product's page:

- **Text**: its title and its body. The body runs Joomla's content plugins (below).
- **Payment methods**, **Shipment methods**: that block, framed as in the buy form, under the section's heading,
  wherever the section is placed. While such a section is shown on the product's page, and the product neither hides
  it nor replaces it with a body of its own, the buy form draws no block of that kind. Outside the section's dates, or
  for a visitor its access level leaves out, the block stays in the buy form.
- **Field**: the values the product carries for the field, as text (the layout `item.section_field`, class
  `spec-field-values`). A product with no value of the field shows no such section. The field also shows where its own
  **Placement on the product page** puts it: set that to **Not shown automatically** to show it in the section only.

### A product's own sections

The product's **Sections** tab (**Sections of this product's page**) holds rows, added, removed and moved by drag with
the subform's buttons. Each row:

| Field | What it does |
|---|---|
| **Replaces the section** | The shop's section the row takes the place of on this product's page, listed as "Title (key)" (an unpublished one marked "not published"), or **None, a section of its own**. For example, a row that replaces "Shipping" is shown in the place of the "Shipping" section, under the price when "Shipping" is placed there. |
| **Hide this section on this product** | On a row that replaces one of the shop's sections. **Yes**: that section is not shown on this product's page, in any language. |
| **Title**, **Body** | Per language. Folded away on a row that hides its section. |

A row that replaces one of the shop's sections keeps that section's place, in the order and at its placement, with the
row's own title and body where they are written and the section's own where they are empty, language by language: a
body not written in the page's language shows the section's. Only **Hide this section on this product** hides it. A
row is shown while the section it replaces is: a row that replaces a section the product does not show (one not
published, not for the product's categories, outside its publishing dates, or for a visitor its access level leaves
out) adds nothing.

A row that replaces a section of the **Payment methods** or **Shipment methods** type with an empty body keeps the block
in the section, under the row's title when it gives one. A body of its own shows that text there, and the block goes
back to the buy form; so does the switch, which hides the section.

A row of its own comes under the product, after the shop's sections there, in the order of the rows. A row of its own
with nothing in it is not saved. The save refuses, naming the rows by their place in the list:

- a row of its own with a body and no title in the shop's default language: "...: nothing was saved. These rows have a
  body and no title in ..., the shop's default language: ...";
- a row that replaces a section that does not exist, or one an earlier row replaces already.

The rows are `#__alfa_item_sections` (`page_section_id`, 0 for a section of its own; `ordering`; `hidden`), their texts
in `#__alfa_item_sections_<language>`. A REST `PATCH` that leaves the sections out keeps them; a save from code keeps
them the same way (see [Saving a product](./products.md)).

### How the sections are shown

**Options** > **Layouts** > **Item** > **Sections** sets how the product page shows them, and a **Single Item** menu
item can set its own:

- **One under the other** (the default): each section a heading and its body. No script.
- **Tabs**: a bar of links before the sections, one row that scrolls sideways inside itself on a narrow screen. The
  tabs script (`com_alfa.site.tabs`) makes it a tab list that shows one section at a time, reached with Left, Right,
  Home and End; a link to `#section-<key>` opens its tab. Without the script the links jump to their sections.
- **Accordion**: folding sections (native `details` and `summary`), the first open, several open at once. No script.

The layouts are overridden at `html/layouts/com_alfa/item/sections.php` (the collection) and at
`html/layouts/com_alfa/common/sections.php`, `common/tabs.php` and `common/accordion.php` (the three presentations).
The choice applies to the sections under the product only: a section placed elsewhere is a small block at its place,
whatever is chosen.

### A section placed elsewhere on the page

A section of the shop whose **Placement on the product page** is not **With the sections under the product** is drawn
at that place as a small block: its title as a heading and its content under it, the same content its type shows
under the product. A product's row that replaces it is drawn there in its stead, by the same rules.

| Placement | Where the block is |
|---|---|
| **Under the title** | Right under the product's name (the Title place) |
| **Under the price** | After the price, before the stock line (the Price place) |
| **Under the short description** | After the short description (the ShortDescription place) |
| **In the description, after its text** | In the Description section (the FullDescription place) |
| **Beside add to cart** | After the add to cart button (the NearAddToCart place) |
| **In the buy box, with the specifications** | The buy box's **Specifications** list (the Specifications place) |

The places are those of [Where an item field sits](#where-an-item-field-sits), and the `PageSectionPlacement` enum
(`administrator/src/Service/Catalog/PageSectionPlacement.php`) names them in the form's order. At a place, the blocks
follow the order of the **Sections** list, after what the item fields and plugins put there. A block keeps the
section's element id, `section-<key>`, so a link to the section is the same wherever it is placed. A block without a
title, or with nothing in it, is left out.

The block is the layout `item.section_block`, overridden at `html/layouts/com_alfa/item/section_block.php`: a
`section` of the class `section-block`, with `data-section-key` (the key) and `data-place` (the place), holding the
heading `section-block-title` and the content `section-block-body`. It is a part of its place, which the page prints
with `Surface::render()`: an override of `item/default.php` that leaves one of those places out shows no section placed
there.

### The texts run Joomla's content plugins

The short description, the description and the bodies of the shop's sections of the **Text** type and of the product's
own sections run Joomla's content plugins as an article's text does, in the context `com_alfa.item`: `{loadmodule}`,
`{loadmoduleid}`, `{loadposition}`, e-mail cloaking, `{alfafield}` and the rest. Each text runs them once a request,
however often it is drawn; the body of one of the shop's sections that a product's row replaces with a body of its own
does not run them. The description's own line breaks are drawn before a plugin adds its markup. What a block, a field or
a plugin draws in a section is markup already and is left as it is.

A category's description on its page (context `com_alfa.category`, when the page shows it) and a manufacturer's on its
page (`com_alfa.manufacturer`) run them too. Their editors show the editor buttons, as a product's do.

Everywhere else such a text is shown with its plugin tokens taken out, so a token never shows as typed: the search
index and every search result's line, the category cards of the catalogue module, the manufacturers list, and a page's
meta description, which is made from the text as written (`AlfaHelper::metaDescription()`). Only the tags of Joomla's
own content plugins and Alfa Commerce's are taken as tokens: `alfafield`, `alfaitem`, `alfacategory`, `loadmodule`,
`loadmoduleid`, `loadposition`, `emailcloak`, `field` and `fieldgroup`, alone, with what follows a space or `=`, or in
their closing form. Any other text in braces, such as `Sizes {S M}`, stays.

A product's description and the body of a section, the shop's or the product's own, follow
**When a translation is missing in a text** (**Options** > **General** > **Languages**): see
[Multilingual](../architecture/multilingual.md). Titles always show the default language's text where they have none.
**Backfill empty translations** (Tools) fills the empty texts of the shop's sections as it fills the other records', and
those of a product's own sections from the default language's text only.

### The payment and shipping blocks

The buy form draws two framed blocks, **Payment Methods** then **Shipment Methods**, each under its own title, one
method per row: the part the method's plugin draws for the block, else core's drawing of the method (its image when
the shop set one, its title, its description). A method shows while its **Show on item page** switch is on, as it is
by default; a block with no method showing is not drawn. The frame is the layout `item.methods`, overridden at
`html/layouts/com_alfa/item/methods.php`.

**Options** > **Layouts** > **Item** > **Payment and Shipping Methods** chooses how the buy box shows them:
**In a frame** (the default), or **Not shown**, and a **Single Item** menu item can set its own. The buy form's reload
draws the buy box with the same choice. A section of the **Payment methods** or **Shipment methods** type that applies
to the product draws its block in its place either way, and the buy form then draws no block of that kind. Which methods
a product ships with is on [Payment and shipping methods](./payments-and-shipments.md).

## When it is used

Each time a visitor opens a product: the product must be published and within its publishing dates, and the visitor
must be one it is shown to. A product that is not published, within its dates, also renders by its address for a user
who may edit products (**Items: Edit**); the listings and the search show published products only.

The buy form's reload (a change of variant or of an option) draws the product's container again and nothing after it.

## What you must provide

### Where an item field sits

An informational field's **Placement on the product page** (the field's form, under **Fields**) says where the page
shows its values. The form offers it only while **Informational only** is **Yes**:

| Placement | Where |
|---|---|
| **Under the title** | Right under the product's name (the Title place) |
| **Under the price** | After the price, before the stock line (the Price place) |
| **Under the short description** | After the short description (the ShortDescription place) |
| **In the description, after its text** | In the Description section (the FullDescription place) |
| **Beside add to cart** | After the add to cart button (the NearAddToCart place) |
| **In the buy box, as a specification** | The buy box's **Specifications** list. The default. |
| **In the Specifications section** | A row of the Specifications section's table |
| **Not shown automatically** | Nowhere by itself |

The places are the `FieldPlacement` enum (`administrator/src/Event/ItemFields/FieldPlacement.php`), in this order.

- An **informational** field is shown at its placement.
- A field **the customer chooses** (a variation or an option) has no placement, whatever its row stores: it is in the
  buy form while the shop sells online, and in catalogue-only mode its values are listed read only as a row of the
  Specifications section (the layout `item.fields_readonly`). Its form shows a note in place of the setting: "Shown in
  the buy box, where the customer chooses, and in catalogue-only mode its values are listed in the Specifications
  section. To show values anywhere else on the page, use an informational field: put it in a product's text with the
  editor button Product field, or add a Field section in Product data > Sections."
- A card of a listing knows no placement: an informational field is in the card's specifications, a field the
  customer chooses in the card's buy form, and in catalogue-only mode its values are listed read only there.
- To show an informational field's values anywhere else as well, put it in a product's text with the editor button
  **Product field** (see [A field's values inside a text](#a-fields-values-inside-a-text)), or add a section of the
  **Field** type under **Sections**.

Any other placement is refused for every writer, the REST API included: "The placement ... is not one of the places of
the product page a field can be shown at. Nothing was saved." An empty one is the default.

A change of **Options** > **Cart** > **Online sales** drops the guest pages Joomla's page cache stored.

### A field in a template override

An override of the page (`html/com_alfa/item/default.php`) reads `$this->item->fields`, the product's fields by machine
name. Each entry has:

| Property | What it holds |
|---|---|
| `label` | The field's name in the page's language |
| `value` | The values the product carries for it (objects with `display_name`), `[]` when none |
| `placement` | Where the shop placed an informational field, a `FieldPlacement` value; `null` for a field the customer chooses |
| `render()` | The field as the page draws it, with its visibility rules and any override of the field |

and every property of the field's definition (`id`, `field_name`, `type`, `values`, `informational`, ...). A field
placed **Not shown automatically** is drawn nowhere by the page, so the override prints it where it wants:

```php
<?php echo $this->item->fields['colour']->render(); ?>
```

`Surface::render($this->item, ItemSurface::Title, only: ['colour'])` draws one place's parts, or some fields of it
(`only`, `except`). One field's markup is overridden without touching the page:
`html/layouts/com_alfa/item/field/<machine name>.php` for that field, or `item/field/<type>.php` for every field of a
type (the plugin's element, `choice` for the shipped one). The override receives `surface`, `data` (the plugin's data
for its layout), `field` (the entry above), `item` and `slot`.

### A field's values inside a text

The token `{alfafield key}` puts a product's values of an informational field inside a text, where `key` is the
field's key (**Field Name** on the field's form, the **Machine Key** column of the **Fields** list):

- On a product's page, in its short description, its description and its sections (the shop's sections drawn on it
  and its own), `{alfafield colour}` shows that product's values.
- `{alfafield colour item=12}` shows product 12's values in any text that runs Joomla's content plugins: an article, a
  module that prepares its content, a category's or a manufacturer's description on its page.

The values print as the product's Specifications table names them, in the page's language, joined by a comma, inside
`<span class="spec-field-values">`, with nothing around it, so a token can stand in the middle of a sentence. The key
is read without regard to case; markup an editor puts inside the braces, and a non-breaking space, are tolerated. The
layout is `plugins/content/alfafields/tmpl/default.php`, overridden at `html/plg_content_alfafields/default.php` in
the site template; it receives `field` (the key), `itemId` and `values` (never empty).

A token prints nothing when:

- no field has the key, the field is not informational, or the product carries no value of it;
- the product does not exist, or the visitor may not open it (not published, outside its publishing dates, or
  restricted to other users or groups);
- it names no product: a token without `item=` outside a product's page;
- it names a product beyond the first 50 products of its text (`Alfafields::PRODUCTS_PER_TEXT`), counted in the order
  the text first names them; the page's own product is not counted.

The page's own product answers from what its page already read; the other products of one text are read together, in
one read, never one per token. A text without the word `{alfafield` costs one search for it. When the values cannot be
read, the tokens of the text are removed and the cause is written to the catalogue log
(`administrator/logs/com_alfa_catalog.php`).

A field's key is set once, so a text that names the field keeps working: it is written while the field is new, or made
from its name when left empty (**Colour** gives `colour`), and from the field's first save on its form shows it read
only. A save that sends another key, over the REST API too, is refused and saves nothing: "A field keeps the key it was
first saved with, so a text that names the field keeps working: this field's key stays ...", naming the key. A save
that sends the same key, in any letter case, or none, keeps it.

The token is shown by the plugin **Content - Alfa Commerce Fields** (`plg_content_alfafields`). The plugin
**Button - Alfa Commerce Fields** (`plg_editors-xtd_alfafields`) adds the editor button **Product field**. Both come
with Alfa Commerce and are enabled when they are first installed. The button is offered in the administrator, in every
editor of a product, a section, a category, a manufacturer and a Joomla article, to a user who may enter Alfa
Commerce and open its **Fields** list (**Item Fields: View**); in a text of no product (below), the user must also be
able to open the products (**Items: View**). It opens the shop's informational fields in a window (**Name**,
**Machine Key** and the ID, with a search, a sort and pages); a click on a name puts the token where the cursor is.
What the token names follows the text the editor writes:

| The text | The token | What the window shows |
|---|---|---|
| A product's short description, description or own sections | `{alfafield key}`: the page's product | Beside each field, **This product's values**: the values the product has saved, or **No value** |
| A section's body (**Product data** > **Sections**) | `{alfafield key}`: the product of each page the section is drawn on | **Choose a product** names one product instead, and its fields then put `{alfafield key item=12}`; **Show the product of the page instead** goes back |
| Any other text: a category's or a manufacturer's description, a Joomla article | `{alfafield key item=12}`: the product chosen | The products first, with the products list's search by name or SKU, its filters and its pages; a product's name opens the fields with a column of its values, and **Choose another product** goes back to the products |

A product is named by its number (`item=12`), which never changes; the windows show names and SKUs, so nobody has to
know a number. Joomla's article form on the site has no such button; the token works there all the same.

### Products and categories inside a text

Three more tokens put the shop's products in any text that runs Joomla's content plugins, a Joomla article for example,
each as the shop's lists draw it, with its price, its stock line and its add to cart:

| Token | What it shows |
|---|---|
| `{alfaitem 12}` | The card of product 12 |
| `{alfaitem sku=AB-12}` | The card of the product whose SKU is AB-12, the letter case aside; in quotes when the SKU holds a space, `sku="AB 12"`. Of several products with the SKU, the one with the lowest number the visitor can see. |
| `{alfacategory 5}` | The first products of category 5, in the order its page lists them, as a grid of cards, then the link "All products in ...", naming the category |

How many products `{alfacategory}` shows is the option **Products of a category** of the plugin
**Content - Alfa Commerce Products** (`plg_content_alfaitems`): 1 to 24, 8 by default; with 4, a token shows the
category's first four products, then the link. The cards are the listing's own (`items/default_item.php`, or a site
template's override of it), drawn from the product's own settings, its default category's and the Options, never a
menu item's; a change of variant on a card draws it again from the same settings. A paragraph that holds a token alone
gives way to it, since a card is a block. The page gets the cards' styles, and the buy form's scripts while the shop
sells online, only when it draws a card.

A token prints nothing, and leaves nothing in the text, when:

- the visitor cannot see the product: not published, outside its publishing dates, restricted to other users or
  groups, or out of stock while the shop hides such products, as the shop's lists decide it;
- the visitor cannot open the category (not published, restricted, or under a category that is not published), or it
  lists no product to them;
- it names nothing, or says something else (`{alfaitem}`, `{alfacategory sku=1}`);
- it names a product beyond the first 24 of its text (`Alfaitems::PRODUCTS_PER_TEXT`) or a category beyond the first
  4 (`Alfaitems::CATEGORIES_PER_TEXT`), counted in the order the text first names them.

Only a page of the site draws cards. In the search index, in a feed and in the administrator the tokens are taken out,
and so they are wherever the shop shows a text without the content plugins (see
[The texts run Joomla's content plugins](#the-texts-run-joomlas-content-plugins)). The products and categories of
one text are read together, one read of each kind and one read of the listing for every card, never one per token. A
text without `{alfaitem` and `{alfacategory` costs a search for each. When the cards cannot be read, the tokens of the
text are removed and the cause is written to the catalogue log.

The cards sit under the root `.alfa-products`, which the shop's list, product and general stylesheets style as they
style the shop's own pages; every rule weighs nothing (`:where()`), so a template's own rule wins. A token's wrapper is
the plugin's layout `item.php` (it receives `itemId` and `card`) or `category.php` (`categoryId`, `name`, `link` and
`cards`), overridden at `html/plg_content_alfaitems/item.php` and `category.php` in the site template.

The plugin **Button - Alfa Commerce Products** (`plg_editors-xtd_alfaitems`) adds the editor button **Alfa product** to
every editor of the administrator, for a user who may enter Alfa Commerce and open the products (**Items: View**). It
opens the products in a window, with the products list's search by name or SKU, its filters and its pages: a click on
a name puts `{alfaitem 12}` where the cursor is. **Choose a category instead** (for a user with **Categories: View**)
lists the categories, each under its parents' names, and a click puts `{alfacategory 5}`; **Choose a product instead**
goes back. Both plugins come with Alfa Commerce and are enabled when they are first installed. `{alfaitem sku=...}` is
the form to type by hand, for a product known by its SKU.

## What happens next

| What | Where it is kept |
|---|---|
| The shop's sections | `#__alfa_page_sections` (`section_key`, unique; `type`; `field_id`; `placement`, `sections` by default; `state`; `publish_up` and `publish_down`, in UTC, `NULL` for no bound; `access`, a Joomla viewing access level, 1 for Public; `ordering`), the title and body in `#__alfa_page_sections_<language>` |
| The categories of a section | `#__alfa_page_section_categories`; none: every product |
| A product's own sections | `#__alfa_item_sections` and `#__alfa_item_sections_<language>` |
| An informational field's placement | `#__alfa_item_fields.placement`; for a field the customer chooses it is not read |
| How sections are shown | The Options' and the menu item's `item_sections` |
| How the buy box shows the methods | The Options' and the menu item's `item_methods`: `frame` or `none` |

The storefront reads the shop's published sections once per request and language, whatever their dates and access
levels, and picks those the product's categories admit, the visitor's access levels include and whose dates hold the
moment of the request (`PageSectionRecords::forItem()`); the product's own rows are read by its id. The REST API has
the shop's sections as a resource (`v1/alfa/pagesections`) and a product's sections on the product: see
[Catalogue](../api/catalogue.md).

A product page whose sections change at a moment is kept out of Joomla's page cache until that moment has passed:
while one of the shop's sections that the product's categories and the visitor's access levels admit begins or ends
before a copy of the page stored now would expire (the Global Configuration's **Cache Time**, a minute when it is 0,
and a minute more for the drawing), the page is drawn afresh for every visitor. So no visitor is shown a section after
its end, or misses one after its start.

## What can go wrong

| What you see | The usual cause |
|---|---|
| One of the shop's sections does not show on a product | It is unpublished, it names categories the product is not in, it is outside its publishing dates, its **Access** is a level the visitor does not hold, a product's row hides it, or its title or body is empty in the page's language (a body that **When a translation is missing in a text** leaves empty) |
| A section placed elsewhere on the page shows nowhere | A template override of `item/default.php` leaves out the place it is placed at |
| A section of the **Field** type does not show | The product carries no value of the field, or the field is not informational |
| The payment or shipping block is missing from the buy form | **Payment and Shipping Methods** is **Not shown** for the page, a section of that type is shown on the product's page and draws it in its place, or no method of that kind has **Show on item page** on |
| A field's form has no **Placement on the product page** | The field is not informational: a field the customer chooses is in the buy box, and in catalogue-only mode its values are a row of the Specifications section |
| A field placed **Not shown automatically** shows nowhere | That is the placement: print it in an override, or add a section of the **Field** type |
| `{alfafield colour}` prints nothing in an article | A token outside a product's page needs `item=` |
| A tab never shows its section | The page has no tabs script (an override left out its layout), so the links jump instead |

## Not documented yet

- The REST resource of the sections, field by field: it is on the REST pages.
- The order of the parts plugins add to one place of the page, beyond their contribution order.
