---
sidebar_position: 11
title: The product page
description: What the storefront's product page shows and in what order, the shop's sections and a product's own, the payment and shipping blocks, where each item field sits, and how a template override reads a field.
---

# The product page

<AlfaVersion verified="2.3.0" />

The product page is the storefront's page of one product (`view=item`, drawn by `site/tmpl/item/default.php`). This page
says what it shows, in what order, and what the shop sets for it: the sections and the place of each item field. The
labels on it have a page of their own, [Labels](./labels.md), and so do the variables its texts hold,
[Variables in texts](./text-variables.md).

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

A section without a title, or with nothing in its body once its variables are drawn, is left out. Every section has a
key, and its element id is `section-<key>`: `description`, `specifications`, the number of one of the shop's sections
(`section-12` for section 12), `own-<id>` for a product's section of its own, `field-<id>` for a section an item field's
plugin adds (`section-field-3`), and for another plugin's, the key its layout data gives.

### The Sections screen

The shop's sections are records of their own, on the **Sections** screen, in the menu's **Product data** group. A
section is a text: what it shows is its body, with the shop's variables, which each product page fills with its own
product's data. A section of `{ashipping}` shows the product's shipping methods, one of `{afield 3}` the values of field
3, and a sentence with `{aproduct weight}` the product's weight (see [Variables in texts](./text-variables.md)).

The list shows the drag handle, **Status**, the title with its key under it, **Placement**, **Categories** (**Every
product** when none, with "and their subcategories" when they reach those, and "Except in" with the categories it is
not shown in) and the ID. Under the key, a section shows its **Start publishing** and **Finish publishing** when it has
them, and its **Access** when that is not Public. The status of a published section that has not begun yet, or has
ended, carries Joomla's pending or expired mark. Above the list a line says: "Every product page shows its description
and its specifications first, then these sections in this order, then the product's own sections. A section placed
elsewhere on the page is shown there, in this order among the sections placed with it. Drag a row to move its section
on the page." The order of the list is the order on the page, at each place, and a new section stands last. A section
without a title of its own is named by its one variable (a field's name, Weight, Shipping methods), else by its key,
followed by "(no title of its own)". The list is searched by title or key and filtered by status.

A section's form has the **Title** and the **Key** at the top, then two tabs. The first holds **What it shows**
(**Placement on the product page**, then the **Body** with the **Variables** panel beside it) with **Status**,
**Access**, **Categories**, **And their subcategories**, **Except in** and **Shown on** beside it; the **Publishing**
tab holds **Start publishing** and **Finish publishing**, then who made and last changed the section, when, and its
ID.

| Field | What it does |
|---|---|
| **Title** | The section's heading, or its tab, per language. It needs one in the shop's default language, but when the body there is one variable alone, which titles the section with its own name in the page's language: the block's heading (**Shipment Methods**) for `{ashipping}`, the field's name for `{afield 3}`, Weight for `{aproduct weight}`, the method's name for `{ashipping 2}`. A language left empty shows the default language's title. |
| **Key** | A label of the section for this screen, which may change at any time: nothing names the section by it. Left empty, it is made from the title in lower-case letters, digits and hyphens, at most 64 characters (**Warranty and returns** gives `warranty-and-returns`). A link to the section and a template name it by its number: `#section-12` for section 12. |
| **Body** | The section's text, per language, with the editor's buttons and the variables of the panel beside it. For example, "We pack it with care and ship it in 1 to 3 working days." then `{aproduct weight}` on a line of its own shows "Weight: 0.6 kg" on a jumper, and the sentence alone on a product without a weight: a variable with nothing to show prints nothing, its line goes, and a section left with nothing is not shown. |
| **Variables** | The panel beside the editor (see [The Variables panel](#the-variables-panel)) |
| **Placement on the product page** | Where the product page shows it: **With the sections under the product** (the default), or **Under the title**, **Under the price**, **Under the short description**, **In the description, after its text**, **Beside add to cart** or **In the buy box, with the specifications**, where it is a small block of its title and its content. For example, **Under the price** shows a section "Delivery in 2 days" right under the product's price. See [A section placed elsewhere on the page](#a-section-placed-elsewhere-on-the-page). |
| **Status** | Only a published section is shown |
| **Access** | The visitors who are shown the section: those whose Joomla access levels include this one. **Public**: everyone. For example, **Registered** shows a section with wholesale terms only to customers who are logged in; the other visitors see the page without it. A new section starts on the Global Configuration's default access level. |
| **Categories** | Only the products of these categories show the section, a product's main category or any other of its own. None chosen: every product, those added later included. |
| **And their subcategories** | **Yes** (the default): the categories reach every category below them too, those made later included. For example, Clothes with **Yes** shows the section on a jumper that is only in Clothes > Knitwear; with **No**, only on the products of Clothes itself. Without categories every product shows it, whatever this says. |
| **Except in** | Categories where the section is not shown, with every category below them, whatever the product's other categories. For example, no categories above and Gift cards here shows the section on every product but the gift cards, those in Gift cards > Digital included. |
| **Shown on** | How many published products the categories reach, counted again as they change, before the save, whatever the section's dates and access: "Shown on 12 products." Once the section is saved, **See them in the products list** opens the products list filtered by **Shown with page section**. |
| **Start publishing**, **Finish publishing** | Optional. The product pages show the section from the start and until the finish, in your time zone, and not after the finish; empty is no bound. For example, a "Christmas delivery" section with 1 December 2026 09:00 and 24 December 2026 18:00 shows from that morning and is gone that evening. |

The key of a new section is made, while the **Key** box is empty, from the title in the shop's default language (the
edit screen fills the box as you type the title, until you type a key of your own), else from a title in another
language, transliterated in its language; else from the name of its one variable; else `section`. A key another
section holds is saved with `-2`, `-3` after it, and the save says so: "The key ... is another section's, or one the
product page gives its own sections: the section was saved with the key ...". The keys `description` and
`specifications`, and `own-` followed by a number, are the page's own: a section never takes one. A save that sends no
key keeps the stored one.

The save refuses, and saves nothing:

- a section without a title in the shop's default language, unless its body there is one variable alone: "The section
  needs a title in ..., the shop's default language: the product page does not show a section without one. Only a
  section whose content there is one variable alone, `{ashipping}` or `{afield 3}`, takes the variable's name as its
  title. Nothing was saved." A write that leaves the title or the body out, such as a REST `PATCH` of another field,
  is judged with the stored one;
- a placement other than the seven (a REST write): "The placement ... is not one of the places of the product page a
  section can be shown at. Nothing was saved.";
- an access level the site does not have: "The access level ... is not one of the site's access levels (Users > Access
  Levels). Nothing was saved.";
- a **Finish publishing** at or before the **Start publishing**: "The section's publishing finishes before it starts.
  Nothing was saved.";
- a category newly chosen, in **Categories** or in **Except in**, that is archived or trashed, or inside one that is.

A variable of the body that is not recognised does not stop the save. Each is named after it, in a warning, with what
was meant, for every language the save wrote (`TextTokens::notices()`): a word in braces that looks like a variable
but is not one (`{afeild 3}`), an old name (`{alfafield colour}`), a variable that names nothing, an option it does
not take, a value an option does not take, or one that cannot be read.

A section deleted from the trash takes with it its texts, its categories and every product's row that replaces it.

A save of a section, a change of its state or of the order, and a delete drop the pages Joomla's page cache stored,
once the change is written, so no stored page keeps showing a section as it was (see
[Caches and the page cache](../architecture/caches.md)).

The screen has permissions of its own, under **Options** > **Permissions**: View, Create, Edit, Change State and Delete
(`alfa.pagesections.view`, `.create`, `.edit`, `.edit.state`, `.delete`).

#### The Variables panel

Beside the editor, the **Variables** panel lists what a click puts where the cursor is, in the language being written:

- **Start from**, on a new section only: **Shipping methods** (`{ashipping}`), **Payment methods** (`{apayment}`),
  **The values of a field** (the fields below) and **Weight and dimensions** (`{aproduct weight}`,
  `{aproduct dimensions}`), the variables of a usual section, to write around them.
- **Fields**: the fields of the section's categories and those of every category, or every field when the section
  names no category, each putting `{afield 3}` with **value** (`show=value`) and **name** (`show=label`) beside it.
- **Product details**: the details that are not fields, weight, dimensions, SKU and the others, each with **value** and
  **name**.
- **Payment methods**, **Shipping methods**: **All, as in the buy box** (`{apayment}`, the buy box's block), their
  **names** (`show=label`), then each published method, with its **name** and its **description** (`show=content`).
- **Products and categories**: **A product...** and **A category...** open the windows of the editor button **Alfa
  product**, for a product's card or a category's first products.

**Find a variable** hides those whose name and variable do not hold what is typed. When the categories change, the
form asks the task `pagesection.variables` for the panel's fields and the **Shown on** count again, before anything is
saved; when that fails it says "The fields and the count of the section's categories could not be drawn again. Save the
section to see them." The panel is the layout `pagesection.variables` (its fields `pagesection.variables_fields`),
overridden at `html/layouts/com_alfa/pagesection/variables.php`.

What a section shows on a product's page:

- Its title and its body, the variables drawn with the product's own data (see
  [The texts run Joomla's content plugins](#the-texts-run-joomlas-content-plugins)).
- A body that holds `{apayment}` or `{ashipping}` with no method's number and no `show=` draws that block, framed as in
  the buy form, wherever the section is placed. While such a section is shown on the product's page, has a title, and
  the product neither hides it nor replaces its text with one without that variable, the buy form draws no block of
  that kind. Outside the section's dates, or for a visitor its access level leaves out, the block stays in the buy
  form. `{ashipping show=label}` or `{ashipping 2}` leave the block in the buy form.
- `{afield 3}` shows the values the product carries for field 3, an informational field's or those the product offers
  for a field the customer chooses. A product with no value of the field shows nothing there. The field also shows
  where its own **Placement on the product page** puts it: set that to **Not shown automatically** to show it in the
  section only.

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

A row that replaces a section holding the payment or the shipping block with an empty body keeps the block in the
section, under the row's title when it gives one. A body of its own shows that text there, and the block goes back to
the buy form unless that text holds the block's variable too; so does the switch, which hides the section.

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
at that place as a small block: its title as a heading and its content under it, the same content it shows under
the product. A product's row that replaces it is drawn there in its stead, by the same rules.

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
section's element id, `section-<number>`, so a link to the section is the same wherever it is placed. A block without a
title, or with nothing in it, is left out.

The block is the layout `item.section_block`, overridden at `html/layouts/com_alfa/item/section_block.php`: a
`section` of the class `section-block`, with `data-section-key` (the section's number) and `data-place` (the place),
holding the
heading `section-block-title` and the content `section-block-body`. It is a part of its place, which the page prints
with `Surface::render()`: an override of `item/default.php` that leaves one of those places out shows no section placed
there.

### The texts run Joomla's content plugins

The short description, the description and the bodies of the shop's sections and of the product's own sections run Joomla's content plugins as an article's text does, in the context `com_alfa.item`: `{loadmodule}`,
`{loadmoduleid}`, `{loadposition}`, e-mail cloaking, and the shop's variables, `{afield 3}`, `{aproduct weight}`,
`{ashipping}` and the others, which Alfa Commerce draws with the product's own data (see
[Variables in texts](./text-variables.md)). Each text runs them once a request, however often it is drawn; the body of
one of the shop's sections that a product's row replaces with a body of its own does not run them. The description's
own line breaks are drawn before a plugin adds its markup. What a block, a field or a plugin draws in a section is
markup already and is left as it is.

A category's description on its page (context `com_alfa.category`, when the page shows it) and a manufacturer's on its
page (`com_alfa.manufacturer`) run them too. Their editors show the editor buttons, as a product's do.

Everywhere else such a text is shown with its variables and plugin tokens taken out, so a token never shows as typed:
the search index and every search result's line, the category cards of the catalogue module, the manufacturers list,
and a page's meta description, which is made from the text as written (`AlfaHelper::metaDescription()`). See
[Where a text is shown without them](./text-variables.md#where-a-text-is-shown-without-them).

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
draws the buy box with the same choice. A section of the shop whose text holds `{apayment}` or `{ashipping}` (no
method's number, no `show=`) and that applies to the product draws that block in its place either way, and the buy
form then draws no block of that kind (see [The Sections screen](#the-sections-screen)). Which methods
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
  editor button Product field, or add a section of the field's variable, `{afield 12}`, in Product data > Sections."
- A card of a listing knows no placement: an informational field is in the card's specifications, a field the
  customer chooses in the card's buy form, and in catalogue-only mode its values are listed read only there.
- To show an informational field's values anywhere else as well, put it in a product's text with the editor button
  **Product field** (see [A field's values inside a text](#a-fields-values-inside-a-text)), or add a section whose
  text holds `{afield 3}` under **Sections**.

Any other placement is refused for every writer, the REST API included: "The placement ... is not one of the places of
the product page a field can be shown at. Nothing was saved." An empty one is the default.

A change of **Options** > **Cart** > **Online sales** drops the guest pages Joomla's page cache stored.

### A field in a template override

An override of the page (`html/com_alfa/item/default.php`) reads `$this->item->fields`, the product's fields by their
number, the ID the **Fields** list shows, which never changes. A field has no key of its own. Each entry has:

| Property | What it holds |
|---|---|
| `label` | The field's name in the page's language |
| `value` | The values the product carries for it (objects with `display_name`), `[]` when none |
| `placement` | Where the shop placed an informational field, a `FieldPlacement` value; `null` for a field the customer chooses |
| `render()` | The field as the page draws it, with its visibility rules and any override of the field |

and every property of the field's definition (`id`, `type`, `display_name`, `values`, `informational`, ...). A field
placed **Not shown automatically** is drawn nowhere by the page, so the override prints it where it wants, field 3
here:

```php
<?php echo ItemFieldsHelper::find($this->item, 3)?->render(); ?>
```

`ItemFieldsHelper::find()` (`Alfa\Component\Alfa\Site\Helper\ItemFieldsHelper`) returns `null` when the product does
not have the field. `Surface::render($this->item, ItemSurface::Title, only: [3])` draws one place's parts, or some
fields of it, by their numbers (`only`, `except`). One field's markup is overridden without touching the page:
`html/layouts/com_alfa/item/field/3.php` for field 3, or `item/field/<type>.php` for every field of a
type (the plugin's element, `choice` for the shipped one). The override receives `surface`, `data` (the plugin's data
for its layout), `field` (the entry above), `item` and `slot`.

### A field's values inside a text

To show a field's values inside a text, a product's description or a section of the shop for example, write the
variable `{afield 3}`, 3 being the field's number, or put it in with the editor button **Product field**. A product's
details, its payment and shipping methods, and other products' cards have variables too. See
[Variables in texts](./text-variables.md).

## What happens next

| What | Where it is kept |
|---|---|
| The shop's sections | `#__alfa_page_sections` (`section_key`, unique, a label only; `placement`, `sections` by default; `with_subcategories`, 1 by default; `state`; `publish_up` and `publish_down`, in UTC, `NULL` for no bound; `access`, a Joomla viewing access level, 1 for Public; `ordering`), the title and body in `#__alfa_page_sections_<language>` |
| The categories of a section | `#__alfa_page_section_categories`; none: every product |
| The categories a section is not shown in | `#__alfa_page_section_excluded_categories`, each with every category below it |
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
| One of the shop's sections does not show on a product | It is unpublished, it names categories the product is not in (or only parents of them, with **And their subcategories** on **No**), the product is in one of its **Except in** categories or below one, it is outside its publishing dates, its **Access** is a level the visitor does not hold, a product's row hides it, or its title or body is empty in the page's language (a body that **When a translation is missing in a text** leaves empty) |
| A section placed elsewhere on the page shows nowhere | A template override of `item/default.php` leaves out the place it is placed at |
| A section of `{afield 3}` alone does not show | The product carries no value of field 3, or 3 is not the field's number (the **Fields** list shows the ID) |
| A section shows its variable as typed | It is not one of the shop's variables (`{afeild 3}`, an old `{alfafield colour}`): the save named it in a warning. See [Variables in texts](./text-variables.md) |
| The payment or shipping block is missing from the buy form | **Payment and Shipping Methods** is **Not shown** for the page, a section whose text holds `{apayment}` or `{ashipping}` is shown on the product's page and draws it in its place, or no method of that kind has **Show on item page** on |
| A field's form has no **Placement on the product page** | The field is not informational: a field the customer chooses is in the buy box, and in catalogue-only mode its values are a row of the Specifications section |
| A field placed **Not shown automatically** shows nowhere | That is the placement: print it in an override, or add a section of its variable, `{afield 3}` |
| `{afield 3}` prints nothing in an article | A field outside a product's page needs `item=` (see [Variables in texts](./text-variables.md)) |
| A tab never shows its section | The page has no tabs script (an override left out its layout), so the links jump instead |

## Not documented yet

- The REST resource of the sections, field by field: it is on the REST pages.
- The order of the parts plugins add to one place of the page, beyond their contribution order.
