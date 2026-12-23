---
sidebar_position: 11
title: The product page
description: What the storefront's product page shows and in what order, the shop's sections and a product's own, the payment and shipping blocks, what the page tells search engines and shared links, where each item field sits, and how a template override reads a field.
---

# The product page

<AlfaVersion verified="3.0.0" />

The product page is the storefront's page of one product (`view=item`, drawn by `site/tmpl/item/default.php`). This page
says what it shows, in what order, and what the shop sets for it: the sections and the place of each item field. The
labels on it have a page of their own, [Labels](./labels.md), and so do the shortcodes its texts hold,
[Shortcodes in texts](./shortcodes.md).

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
   **In the description, after its text** and the labels at that position).
2. **Specifications**: a table with one row for each field placed **In the Specifications section**, and in
   catalogue-only mode one row for each field the customer chooses, after them. It shows only while it has a row.
3. The shop's sections placed **With the sections under the product** that the visitor is shown on the product now,
   in the order of the **Sections** list: those for the product's categories, within their publishing dates, whose
   access level is one of the visitor's.
4. The product's sections of its own placed with the sections under the product (the rows that replace none of the
   shop's sections), in the order of its **Sections** tab.
5. The sections plugins contribute, in the order they contribute.

A section without a title, or with nothing in its body once its shortcodes are drawn, is left out. Each section's
element id is `section-` followed by its place on the page: `section-description`, `section-specifications`,
`section-12` for the shop's section 12 (its number, never its **Key**, which may change), `section-own-31` for a
product's own section 31, `section-field-3` for a section the plugin of item field 3 adds, and for another plugin's,
the key its layout data gives.

### The Sections screen

The shop's sections are records of their own, on the **Sections** screen, in the menu's **Product data** group. A
section is a text: what it shows is its body, with the shop's shortcodes, which each product page fills with its own
product's data. A section of `{ashipping}` shows the product's shipping methods, one of `{afield 3}` the values of field
3, and a sentence with `{aproduct weight}` the product's weight (see [Shortcodes in texts](./shortcodes.md)).

The list shows the drag handle, **Status**, the title with its key under it, **Placement** with the section's code
under it (`{asection 164}`, selected whole by a click, to copy into a product's text), **Categories** (**Every
product** when none, with "and their subcategories" when they reach those, and "Except in" with the categories it is
not shown in) and the ID. Under the key, a section shows its **Start publishing** and **Finish publishing** when it has
them, and its **Access** when that is not Public. The status of a published section that has not begun yet, or has
ended, carries Joomla's pending or expired mark. Above the list a line says: "The order the sections show in on every
product page, after the description and the specifications and before the product's own sections. Drag a row to move
its section." The order of the list is the order on the page, at each place, and a new section stands last. A section
without a title of its own is named by its one shortcode (a field's name, Weight, Shipping methods), else by its key,
followed by "(no title of its own)". The list is searched by title or key and filtered by status.

A section's form has the **Title** and the **Key** at the top, then two tabs.

- **Section** holds where the section shows and on which products: **Placement on the product page**, a note with the
  section's ID and the code that prints it in a text or in a template override, the [Checks](#checks), **Categories**,
  **And their subcategories** and **Except in**. Beside them: **Status**, **Access**, **Start publishing**, **Finish
  publishing**, who made and last changed the section, when, and its ID.
- **Content** holds its text: the button [Try on a product](#try-on-a-product) above the editor, then the **Body** with
  the **Variables** panel beside it.

| Field | What it does |
|---|---|
| **Title** | The section's heading, or its tab, per language. It needs one in the shop's default language, but when the body there is one shortcode alone, which titles the section with its own name in the page's language: the block's heading (**Shipping methods**) for `{ashipping}`, the field's name for `{afield 3}`, Weight for `{aproduct weight}`, the method's name for `{ashipping 2}`. A language left empty shows the default language's title. |
| **Key** | A label of the section for this screen, which may change at any time: nothing names the section by it. Left empty, it is made from the title in lower-case letters, digits and hyphens, at most 64 characters (**Warranty and returns** gives `warranty-and-returns`). A link to the section and a template name it by its number: `#section-12` for section 12. |
| **Body** | The section's text, per language, with the editor's buttons and the shortcodes of the panel beside it. For example, "We pack it with care and ship it in 1 to 3 working days." then `{aproduct weight}` on a line of its own shows "Weight: 0.6 kg" on a jumper, and the sentence alone on a product without a weight: a shortcode with nothing to show prints nothing, its line goes, and a section left with nothing is not shown. |
| **Variables** | The panel beside the editor (see [The Variables panel](#the-variables-panel)) |
| **Placement on the product page** | Where the product page shows it: **With the sections under the product** (the default), or **Under the title**, **Under the price**, **Under the short description**, **In the description, after its text**, **Beside add to cart** or **In the buy box, with the specifications**, where it is a small block of its title and its content; or **Not shown automatically**, where it appears only where its code or a template override prints it. For example, **Under the price** shows a section "Delivery in 2 days" right under the product's price. See [A section placed elsewhere on the page](#a-section-placed-elsewhere-on-the-page) and [A section not shown automatically](#a-section-not-shown-automatically). |
| **Status** | Only a published section is shown |
| **Access** | The visitors who are shown the section: those whose Joomla access levels include this one. **Public**: everyone. For example, **Registered** shows a section with wholesale terms only to customers who are logged in; the other visitors see the page without it. A new section starts on the Global Configuration's default access level. |
| **Categories** | Only the products of these categories show the section, a product's main category or any other of its own. None chosen: every product, those added later included. |
| **And their subcategories** | **Yes** (the default): the categories reach every category below them too, those made later included. For example, Clothes with **Yes** shows the section on a jumper that is only in Clothes > Knitwear; with **No**, only on the products of Clothes itself. Without categories every product shows it, whatever this says. |
| **Except in** | Categories where the section is not shown, with every category below them, whatever the product's other categories. For example, no categories above and Gift cards here shows the section on every product but the gift cards, those in Gift cards > Digital included. |
| **Start publishing**, **Finish publishing** | Optional. The product pages show the section from the start and until the finish, in your time zone, and not after the finish; empty is no bound. For example, a "Christmas delivery" section with 1 December 2026 09:00 and 24 December 2026 18:00 shows from that morning and is gone that evening. |

**Reach**, in the toolbar of a saved section, opens **Products it applies to**: the published products the section, as
it was last saved, is shown on, without those that hide it, under their count ("Shown on N published products."). Its
dates and its access do not change the list; a line says when the section is unpublished, when its dates have ended or
not started, and when it is not shown automatically.

The key of a new section is made, while the **Key** box is empty, from the title in the shop's default language (the
edit screen fills the box as you type the title, until you type a key of your own), else from a title in another
language, transliterated in its language; else from the name of its one shortcode; else `section`. A key another
section holds is saved with `-2`, `-3` after it, the first that is free, and the save says so: "The key ... is
another section's, or one the product page gives its own sections: the section was saved with the key ...". The
counter always goes after the key, so a number the key ends in, a year or a code, is the key's own and is never counted
on: a second section titled "Offers 2026" is saved as `offers-2026-2`, never `offers-2027`, and a key `own-5` typed
for a section is saved as `own-5-2`. A key of digits alone would match a section's ID, so it is saved with `section-`
before it, and the save says so. A key at its full 64 characters is cut to make room for the counter. The keys `description` and
`specifications`, and `own-` followed by a number, are the page's own: a section never takes one. A save that sends no
key keeps the stored one.

The save refuses, and saves nothing:

- a section without a title in the shop's default language, unless its body there is one shortcode alone: "The section
  needs a title in ..., the shop's default language: the product page does not show a section without one. Only a
  section whose content there is one variable alone, `{ashipping}` or `{afield 3}`, takes the variable's name as its
  title. Nothing was saved." A write that leaves the title or the body out, such as a REST `PATCH` of another field,
  is judged with the stored one;
- a placement the shop does not have (a REST write): "The placement ... is not one of the places of the product page a
  section can be shown at. Nothing was saved.";
- an access level the site does not have: "The access level ... is not one of the site's access levels (Users > Access
  Levels). Nothing was saved.";
- a **Finish publishing** at or before the **Start publishing**: "The section's publishing finishes before it starts.
  Nothing was saved.";
- a category newly chosen, in **Categories** or in **Except in**, that is archived or trashed, or inside one that is.

A shortcode of the body that is not recognised does not stop the save. Each is named after it, in a warning, with what
was meant, for every language the save wrote (`TextTokens::notices()`): a word in braces that looks like a shortcode
but is not one (`{afeild 3}`), an old name (`{alfafield colour}`), a shortcode that names nothing, an option it does
not take, a value an option does not take, or one that cannot be read.

A section deleted from the trash takes with it its texts, its categories and every product's row that replaces it.

A save of a section, a change of its state or of the order, and a delete drop the pages Joomla's page cache stored,
once the change is written, so no stored page keeps showing a section as it was (see
[Caches and the page cache](../architecture/caches.md)).

The screen has permissions of its own, under **Options** > **Permissions**: View, Create, Edit, Change State and Delete
(`alfa.pagesections.view`, `.create`, `.edit`, `.edit.state`, `.delete`).

#### The Variables panel

Beside the editor, the **Variables** panel lists the shortcodes a click puts where the cursor is, in the language being
written:

- **Start from**, on a new section only: **Shipping methods** (`{ashipping}`), **Payment methods** (`{apayment}`),
  **The values of a field** (the fields below) and **Weight and dimensions** (`{aproduct weight}`,
  `{aproduct dimensions}`), the shortcodes of a usual section, to write around them.
- **Fields**: the fields of the section's categories and those of every category, or every field when the section
  names no category, each putting `{afield 3}` with **value** (`show=value`) and **name** (`show=label`) beside it.
- **Product details**: the details that are not fields, weight, dimensions, SKU and the others, each with **value** and
  **name**.
- **Payment methods**, **Shipping methods**: **All, as in the buy box** (`{apayment}`, the buy box's block), their
  **names** (`show=label`), then each published method, with its **name** and its **description** (`show=content`).

**Find a variable** hides those whose name and shortcode do not hold what is typed. When the categories change, the
form asks the task `pagesection.variables` for the panel's fields and the checks again, before anything is saved; when
that fails it asks you to save the section to see them. The panel is the layout `pagesection.variables` (its fields
`pagesection.variables_fields`), overridden at `html/layouts/com_alfa/pagesection/variables.php`.

What a section shows on a product's page:

- Its title and its body, the shortcodes drawn with the product's own data (see
  [The texts run Joomla's content plugins](#the-texts-run-joomlas-content-plugins)).
- A body that holds `{apayment}` or `{ashipping}` with no method's number and no `show=` draws that block, framed as in
  the buy form, wherever the section is placed, under the section's own title. The block is drawn once on a page: the
  first text printed that holds it draws it, and the buy form then draws no block of that kind. A section that is not
  shown (outside its dates, for a visitor its access level leaves out, hidden by the product, or replaced by a text of
  the product's that does not hold the shortcode) prints nothing, so the block stays in the buy form. `{ashipping show=label}` or `{ashipping 2}` leave the block in the buy
  form.
- `{afield 3}` shows the values the product carries for field 3: for a field its combinations are made of, the values
  of its published combinations, whatever the field's kind, as the buy box offers them; else an informational field's
  values, or the options of a field the customer chooses. A product with no value of the field shows nothing there.
  The field also shows where its own **Placement on the product page** puts it: set that to **Not shown
  automatically** to show it in the section only.

#### Checks

Under **Placement on the product page**, the form says what the product pages would leave out of the section as it
stands, before it is saved. Nothing shows while there is nothing to say. The checks are drawn from the saved text when
the form opens (or from the text a save that failed kept), and again, with the text each editor holds then, when the
placement or the categories change. They read the body in every language.

| What it says | What it means |
|---|---|
| "The text names every shipping method (`{ashipping}`), but no shipping method is published with its plugin switched on, so the product pages show nothing there." | The body holds the kind's shortcode without a method's number (`{ashipping}`, `{ashipping show=label}`), and no method of that kind is published with its plugin installed and switched on. The same sentence names the payment methods for `{apayment}`. |
| "The text names every shipping method (`{ashipping}`), but Show on the product page is No on each of the 3 published, so the product pages show nothing there." | Methods of the kind are published and usable, but none is set to show on the product page. |
| "`{ashipping 7}` names shipping method 7, and no shipping method has that number, so the product pages show nothing there." | The body names a method by a number no method of the kind has. |
| "`{ashipping 4}` names Courier, which is not published, ..." | The method named is not published. |
| "`{ashipping 4}` names Courier, whose plugin is switched off or not installed, ..." | The method's plugin is disabled or missing. |
| "The site template's own product page templates/mytemplate/html/com_alfa/item/default.php does not print these places: Under the price." | An override of the product page in the site template prints nothing at the section's placement, so a section placed there is shown on no product page that template draws (see [When the site template's product page leaves a place out](#when-the-site-templates-product-page-leaves-a-place-out)). A line under it says: "That template's product page does not show sections placed there. Choose another placement, or have the template show it." |

Each warning about a method ends with a link to that kind's list, **Open the payment methods** or **Open the shipping
methods**, which opens in a new tab. A method named by its number whose **Show on the product page** is **No** is not
warned of: the switch governs the methods block alone, and the page shows a method its text names by its number whatever
the switch says. A warning is gone the next time the form draws the checks after the method is set right.

The checks are the field `sectionchecks` (`SectionchecksField`, the methods from `SectionMethods::warnings()`, the
template from `SectionTemplateCheck`), drawn by the layout `pagesection.checks`, overridden at
`html/layouts/com_alfa/pagesection/checks.php`. The task `pagesection.variables`, which draws the **Variables** panel
again, answers the checks too.

#### Try on a product

On the **Content** tab, above the editor, the button **Try on a product** opens a window that answers, before the
section is saved, whether one product's page shows the section as the form holds it now, to one visitor, in one
language, and why not. Choose the **Product** (in the products window), the **Visitor** (**Not logged in**, or a user
group, which stands for a customer of that group) and the **Language**, which starts on the language of the editor tab
you had open; a shop of one language has no such choice. Then **Try it**. Nothing of the trial is saved.

The answer shows, in order:

1. The verdict: "The product's page shows this section.", "The product's page does not show this section.", or "This
   visitor cannot open the product's page.", and under it the product, the visitor ("Wool jumper, opened by:
   Wholesale.") and the language. For a section **Not shown automatically** the verdict says whether it applies to the
   product: "This section applies to this product: its code prints it where a text of the product writes it.", or "This
   section does not apply to this product: its code prints nothing there." The answer gives the section's code and the
   call for a template override, and names a text of the product that already writes the code.
2. Every reason, each a sentence of its own. First the product, and when the visitor cannot open it nothing else is
   judged: it does not exist, it is not published, its publishing has not started or has finished, the product's own
   user groups or customers, or those of its main category, named, do not include the visitor, or
   "None of the product's categories is shown to this visitor: each is unpublished, inside an unpublished category, or
   only for other customers or user groups, and Options > General > Catalog > Products of an unpublished category is
   Hidden."
   Then the section: not published; shown from a date on, or finished on a date; "Its access level, Registered, does
   not include this visitor."; the product in one of its **Except in** categories ("The product is in Gift cards, where
   the section is not shown (Except in)."); the product in none of its categories ("The product is in none of the
   section's categories, nor in a category below them: Clothes.", without "nor in a category below them" when **And
   their subcategories** is **No**); the product hiding it on its **Sections** tab; no title in the language tried nor
   in the shop's default language while the text is not one shortcode alone; no text in the language tried, and
   whether the default language's stands in for it, as **When a translation is missing in a text** says; a text that
   shows nothing on this product ("each variable in it has nothing to show here"); and the template's product page that
   does not print its placement, as the checks say it.
3. The section as it stands on that page: its title, and its body with the shop's shortcodes drawn with the product's
   data. When the product writes its own text in the section's place on its **Sections** tab, that text is the one
   tried and shown, and a note says so. Each code of another section in the text that prints nothing is named, with why.
4.  Each payment and shipping method the text names, "Shipping method Courier: shown", or "left out" with every reason:
   it is not published, its plugin is switched off or not installed, its **Show on the product page** is **No** (only
   for a method the text names with its kind alone, `{ashipping}`: one named by its number shows whatever that switch
   says), "It does not deliver the products of Gift cards.", "It is only for the products of Clothes.", "It is only for
   the products of the manufacturers ...", "It is only for the user groups Wholesale.", "It is only for these customers:
   ...", "The product's Allowed shipping methods leave it out.", or "No method has this number."; when none of these
   holds, "The product's buy box does not offer it to this visitor."
5. What the administrator does not draw: "Joomla's plugin tags in the text run on the site only, so they show here as
   typed.", when the text holds a code that is not one of the shop's shortcodes: a tag of
   Joomla's content plugins, an extension's own code, or a shortcode written with another product's number.

For example, a section "Wholesale terms" with **Access** Registered and **Categories** Clothes, tried on a mug with
**Not logged in**, answers "The product's page does not show this section. Mug, opened by: Not logged in.", then "Its
access level, Registered, does not include this visitor." and "The product is in none of the section's categories, nor
in a category below them: Clothes."

How the trial judges:

- The page is the storefront's own: the product is read by the site's product model for the visitor (its categories,
  its own sections, the methods its buy box offers), so the answer is judged by the page's rules. The texts are those
  the page shows in the language tried. The section is read as a save reads it, so its dates are compared in UTC and
  shown in your time zone.
- **Not logged in** is Joomla's guest: the guest user group of the Users options, with its access levels. A user group
  stands for an account placed in that group alone: the group and every group above it, and Public with each access
  level whose rules hold one of them.
- The visitor is not an account: its user id is 0. A method or a product limited to named customers treats the trial
  as a guest, whatever group is chosen: such a method is left out with "It is only for these customers: ...", and such
  a product says the visitor cannot open it.
- Joomla's plugin tags and an extension's codes are not drawn in the trial: the administrator draws the shop's
  shortcodes only.
- The trial needs the sections' **Edit** or **Create** permission. Without a product it says "Choose the product to try
  the section on."; with a user group deleted meanwhile, "The chosen user group no longer exists. Choose another
  visitor."; when it fails, "The section could not be tried on the product. Try again, or save the section and open the
  product's page.", and the cause is logged under `com_alfa`.

The button is the field `sectiontrial` and the layout `pagesection.try_open`, the window the layout `pagesection.try`,
the answer the layout `pagesection.trial`, overridden at `html/layouts/com_alfa/pagesection/try_open.php`, `try.php`
and `trial.php`; the window posts the form to the
task `pagesection.trial` (`SectionTrial`, `SectionTrialVisitor`, `administrator/src/Service/Catalog/`).

### A product's own sections

The product's **Sections** tab (**Sections of this product's page**) holds rows, added, removed and moved by drag with
the subform's buttons. Each row:

| Field | What it does |
|---|---|
| **Replaces the section** | The shop's section the row takes the place of on this product's page, listed as "Title (key)" (an unpublished one, one outside its dates and one for other categories are marked), or **None, a section of its own**. For example, a row that replaces "Shipping" is shown in the place of the "Shipping" section, under the price when "Shipping" is placed there. |
| **Place on the page** | Where this product's page shows a section of its own: with the sections under the product (the default), at one of the places of the buy box, or **Not shown automatically**, where it appears only where its code (`{asection own-5}`) or a template override prints it. A row that replaces one of the shop's sections stands in that section's place. |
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
the buy form unless that text holds the block's shortcode too; so does the switch, which hides the section.

A row of its own comes after the shop's sections at its place on the page, in the order of the rows. A row of its own
with nothing in it is not saved. The save refuses, naming the rows by their place in the list:

- a row of its own with a body and no title in the shop's default language: "...: nothing was saved. These rows have a
  body and no title in ..., the shop's default language: ...";
- a row that replaces a section that does not exist, or one an earlier row replaces already;
- a row with a place the product page does not have (a REST write).

The rows are `#__alfa_item_sections` (`page_section_id`, 0 for a section of its own; `placement`; `ordering`;
`hidden`), their texts
in `#__alfa_item_sections_<language>`. A REST `PATCH` that leaves the sections out keeps them; a save from code keeps
them the same way (see [Saving a product](./products.md)).

### How the sections are shown

**Options** > **Layouts** > **Item** > **Sections** sets how the product page shows them, and a **Single Product** menu
item can set its own:

- **One under the other** (the default): each section a heading and its body. No script.
- **Tabs**: a bar of links before the sections, one row that scrolls sideways inside itself on a narrow screen. The
  tabs script (`com_alfa.site.tabs`) makes it a tab list that shows one section at a time, reached with Left, Right,
  Home and End; a link to a section's element id (`#section-12`) opens its tab. Without the script the links jump to their sections.
- **Accordion**: folding sections (native `details` and `summary`), the first open, several open at once. No script.

The layouts are overridden at `html/layouts/com_alfa/item/sections.php` (the collection) and at
`html/layouts/com_alfa/common/sections.php`, `common/tabs.php` and `common/accordion.php` (the three presentations).
The choice applies to the sections under the product only: a section placed elsewhere is a small block at its place,
whatever is chosen.

### A section placed elsewhere on the page

A section of the shop placed at one of these places of the product page is drawn there as a small block: its title as
a heading and its content under it, the same content it shows under the product. A product's row that replaces it is
drawn there in its stead, by the same rules.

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

### A section not shown automatically

A section whose **Placement on the product page** is **Not shown automatically** is put nowhere by the page. It shows
where a text of the product's page writes its code, `{asection 164}` (see
[A section in a text](./shortcodes.md#a-section-in-a-text)), or where a template override prints it. Its categories,
dates, access and the product's own **Hide this section on this product** count there too: where it does not apply,
its code prints nothing.

In an override of the product page, `PageSections::one()` (`site/src/Helper/PageSections.php`) gives one section by
its number, whatever its placement, its body drawn as the page draws it, or `null` when the product does not show it:

```php
<?php $section = PageSections::one($this->item, 164); ?>
<?php if ($section !== null) : ?>
    <h3><?php echo $this->escape($section['title']); ?></h3>
    <?php echo $section['body']; ?>
<?php endif; ?>
```

`PageSections::one($this->item, 'own-5')` gives the product's own section 5.

### When the site template's product page leaves a place out

The component's product page prints every place. An override of it in the site template prints what its author wrote,
and a section placed where the override prints nothing is drawn nowhere on the pages that template draws; a section
that holds every shipping method takes them out of the buy box too, so they are then shown nowhere at all.

The section form's [Checks](#checks), [Try on a product](#try-on-a-product) and a notice read each override of the
product page as text: `templates/<template>/html/com_alfa/item/<layout>.php` and its parts `<layout>_<part>.php` beside
it, in the default site template, else in the template it inherits from (a layout in both is the child's). A page
prints:

- the sections under the product where it names the layout `item.sections` or `PageSections::collect`;
- **In the description, after its text** where it prints the sections, or where it names `ItemSurface::FullDescription`;
- any other place where it names that place's slot: `ItemSurface::Title`, `ItemSurface::Price`,
  `ItemSurface::ShortDescription`, `ItemSurface::NearAddToCart` or `ItemSurface::Specifications`.

An override that prints a place some other way is said to leave it out: name the slot as the shipped layout does,
`Surface::render($this->item, ItemSurface::Price)` for **Under the price**.

The notice **Sections the site template's product pages do not show** (in the Setup group, a warning that opens the
Sections list, seen by staff who may view the sections) stands while a published section is placed where one of those
pages prints nothing. It says: "Some published sections are placed where the site template's own product page prints
nothing, so no visitor sees them there; a section that holds every payment or shipping method also takes them out of
the buy box, so they are then shown nowhere. Choose another placement for those sections, or have the template's
product page print the place: the component's own product page prints every place. This notice goes away once no
published section stands at such a place.", then one line for each page and the places it leaves out.

- **When it appears.** After each save, delete, change of state or of the order of the sections, once the change is
  written, and at the setup checklist's run every six hours, which sees a template that changed outside the shop.
- **Why it stays dismissed.** It remembers each page and place it named. Dismissed, it stays dismissed while the same
  pages leave out the same places; a place newly left out brings it back, unread. A place no longer left out brings it
  up to date in place, read or dismissed as you left it.
- **When it is withdrawn.** Once no published section stands at a place a page leaves out: the section moved, taken
  out of the published ones, or the override changed to print the place.

### The texts run Joomla's content plugins

The short description, the description and the bodies of the shop's sections and of the product's own sections run
Joomla's content plugins as an article's text does, in the context `com_alfa.item`: `{loadmodule}`, `{loadmoduleid}`,
`{loadposition}`, e-mail cloaking, and the shop's shortcodes, `{afield 3}`, `{aproduct weight}`, `{apayment}`,
`{ashipping}` and `{asection 164}`, which Alfa Commerce draws with the product's own data (see [Shortcodes in texts](./shortcodes.md)).
Each text runs them once a request, however often it is drawn; the body of one of the shop's sections that a product's
row replaces with a body of its own does not run them. The description's own line breaks are drawn before a plugin
adds its markup. What a block, a field or a plugin draws in a section is markup already and is left as it is.

A category's description on its page (context `com_alfa.category`, when the page shows it) and a manufacturer's on its
page (`com_alfa.manufacturer`) run them too.

Everywhere else such a text is shown with its shortcodes, Joomla's own tags and the codes extensions declare taken out:
the search index and every search result's line, the category cards of the catalogue module, the manufacturers list,
and a page's meta description, which is made from the text as written (`AlfaHelper::metaDescription()`). See
[Where a text is shown without them](./shortcodes.md#where-a-text-is-shown-without-them).

A product's description and the body of a section, the shop's or the product's own, follow
**When a translation is missing in a text** (**Options** > **General** > **Languages**): see
[Multilingual](../architecture/multilingual.md). Titles always show the default language's text where they have none.
**Backfill empty translations** (Tools) fills the empty texts of the shop's sections as it fills the other records', and
those of a product's own sections from the default language's text only.

### The payment and shipping blocks

The buy form draws two framed blocks, **Payment methods** then **Shipping methods**, each under its own title, one
method per row: core's drawing of the method (its image when the shop set one, its title and its description, which
prints wherever its title prints), then what the method's plugin adds below it, inside the block and nowhere else. A
method is in the block while its **Show on the product page** switch is on, as it is by default; a block with no method
in it is not drawn. The switch governs the block alone: a text that names a method by its number (`{apayment 2}`) shows
it whatever the switch says, while the product and the visitor can use it. No setting of the Options or of a menu item
takes the blocks out. The frame is the layout `item.methods`, overridden at `html/layouts/com_alfa/item/methods.php`.

The block of a kind is drawn once on a page. A text printed on the page that holds `{apayment}` or `{ashipping}` (no
method's number, no `show=`), a section of the shop's, one of the product's own or its description, draws it where it
is printed, and the buy form then draws no block of that kind. The buy form decides once the page is drawn, from what
the page printed: when a template override prints the description itself, without the content plugins, or the plugin
that draws the shortcodes is disabled, the buy form draws the block. A shortcode inside an HTML comment is left as
typed and draws nothing (see [Shortcodes in texts](./shortcodes.md#blocks)). Which methods a product ships with is on
[Payment and shipping methods](./payments-and-shipments.md).

### Search engines and shared links

A product's and a category's page carry, in the page's source and not on the screen, what a search engine reads of
them and what a message or a social network shows when their link is shared. Two switches set it, both on by default,
under **Options** > **General** > **Search engines and shared links**:

| Switch | What it does |
|---|---|
| **Product data for search engines** | Each product page states the product's name, pictures, description, SKU, manufacturer part number, barcode, brand (its manufacturer), and its price, currency and availability (in stock, on backorder or out of stock). A product with variants states every published variant that has a price, each with its own price, availability and the address that opens the page on it. Product and category pages also state their breadcrumb trail. |
| **Title, picture and price of shared links** | When the link of a product or a category is shared, its title, description and first picture are shown with it, and for a product its price. |

What is stated is what the visitor's page shows:

- The price is the one the page prints, and the price before a discount is stated only where the page prints it too.
- A page that shows no price states nothing of the product but its breadcrumb trail, since search engines ask for a
  price: no price applies, the shop shows its catalogue only, the visitor's user group is not shown the final price, or
  the price is 0. The title and picture of its shared link stay.
- The barcode is stated only when it is a valid GTIN.
- Ratings, reviews, the return policy and the shipping terms are not stated: the shop holds none of them.

A product's page names itself by one address. On a site in several languages, the links that Joomla's language filter
writes for the page's own language and for no language (`hreflang`, `x-default`) hold the category's path, as the
canonical address beside them does.

Nothing is stated twice. The breadcrumb trail is left out on a page where Joomla's **Breadcrumbs** module states its
own, and a share tag that the template or another extension writes stays as it is, without Alfa's beside it. What the
trail holds under each menu item is on [The breadcrumb trail](listing.md#the-breadcrumb-trail).

For a developer: the data is schema.org in JSON-LD, a `Product` with its `Offer`, or for a product with variants a
`ProductGroup` that holds one `Product` for each published variant, and a `BreadcrumbList`. The share tags are the Open
Graph's: `og:type`, `og:title`, `og:description`, `og:url`, `og:site_name`, `og:image` with its width and height, and
`product:price:amount` with `product:price:currency`. Both are written once the whole page is drawn
(`onAfterRender`), by the classes in `site/src/Service/Head/`, and a page that cannot be described is shown without
them, the reason in the log. The settings are the component's `structured_data` and `share_tags`.

## When it is used

Each time a visitor opens a product: the product must be published and within its publishing dates, and the visitor
must be one it is shown to. While **Options** > **General** > **Catalog** > **Products of an unpublished category** is
**Hidden**, the default, at least one of its categories must be shown to the visitor too, or it must be in none;
otherwise its page answers 404 (see
[Products of an unpublished category](./listing.md#products-of-an-unpublished-category)). A product that is not
published, within its dates, or whose categories are all unpublished, also renders by its address for a user who may
edit products (**Products: Edit**); the listings and the search show what a visitor sees.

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
  Specifications section (the layout `item.fields_readonly`). Its form shows a note in place of the setting: it is
  shown in the buy box, where the customer chooses, and in catalogue-only mode its values are listed in the
  Specifications section; to show its values anywhere else on the page as well, put the field in a product's text, or
  add a section of the field's shortcode, `{afield 12}`, in Product data > Sections, which lists the values the product
  offers, those of its published variants and of its options, for example Red, Blue.
- A card of a listing knows no placement: an informational field is in the card's specifications, a field the
  customer chooses in the card's buy form, and in catalogue-only mode its values are listed read only there.
- To show an informational field's values anywhere else as well, write `{afield 3}` in a product's text (see
  [A field's values inside a text](#a-fields-values-inside-a-text)), or add a section whose text holds `{afield 3}`
  under **Sections**.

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

To show a field's values inside a product's text, its description or a section of the shop for example, write the
shortcode `{afield 3}`, 3 being the field's number (the **Fields** list shows it), or in a section of the shop click it
in the **Variables** panel. A product's details and its payment and shipping methods have shortcodes too. See
[Shortcodes in texts](./shortcodes.md).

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
| A section placed **Not shown automatically** shows nowhere | That is the placement: write its code in a text of the product, or print it in a template override |
| A section placed elsewhere on the page shows nowhere | A template override of `item/default.php` leaves out the place it is placed at: the section's **Checks** and the notice name the page and the place (see [When the site template's product page leaves a place out](#when-the-site-templates-product-page-leaves-a-place-out)) |
| You cannot tell why a section does not show on one product | Open the section and use **Try on a product** with that product and visitor: it names every reason |
| A published product's page answers 404 to visitors | Each of its categories is unpublished, inside an unpublished category, or for other customers or user groups, while **Products of an unpublished category** is **Hidden** (see [The product listing](./listing.md#products-of-an-unpublished-category)). You still open it while you may edit products. |
| A section of `{afield 3}` alone does not show | The product carries no value of field 3, or 3 is not the field's number (the **Fields** list shows the ID) |
| A section shows its shortcode as typed | It is not one of the shop's shortcodes (`{afeild 3}`, an old `{alfafield colour}`): the save named it in a warning. See [Shortcodes in texts](./shortcodes.md) |
| The payment or shipping block is missing from the buy form | A text printed on the product's page holds `{apayment}` or `{ashipping}` and draws the block in its place, or no method of that kind that applies to the product has **Show on the product page** on |
| A field's form has no **Placement on the product page** | The field is not informational: a field the customer chooses is in the buy box, and in catalogue-only mode its values are a row of the Specifications section |
| A field placed **Not shown automatically** shows nowhere | That is the placement: print it in an override, or add a section of its shortcode, `{afield 3}` |
| `{afield 3}` prints nothing in an article | A field names the product of the page it is on, and an article has none (see [Shortcodes in texts](./shortcodes.md#what-a-shortcode-names)) |
| A product's page states no price to search engines | The page shows no price to a visitor who is not logged in: none applies, the shop shows its catalogue only, the **Guest** user group is not shown the final price, or the price is 0 |
| A shared link shows another title or picture | The template or another extension writes its own share tags, which stay; or the service that shows the link keeps an earlier copy of the page |
| A tab never shows its section | The page has no tabs script (an override left out its layout), so the links jump instead |

## Not documented yet

- The REST resource of the sections, field by field: it is on the REST pages.
- The order of the parts plugins add to one place of the page, beyond their contribution order.
