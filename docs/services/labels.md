---
sidebar_position: 12
title: Labels
description: The badges a product wears on its cards and on its page, a discount's sale tag, the New label, the shop's labels and a product's own, where each is set, where it shows and how a template draws it.
---

# Labels

<AlfaVersion verified="3.0.0" />

A **label** is a short text in a badge on a product: "New", "Bestseller", "Last pieces". It shows on the product's
cards in the catalogue and in the modules, and on the product's own page, each at a position of its own.

## What it does

Four kinds of label wear the same badge:

| Kind | Where it is set | When a product shows it | Its key |
|---|---|---|---|
| A discount's **sale tag** | The discount's **Advanced** tab (**Discounts**) | While the discount applies to the product's price | `sale-<discount id>` |
| The **New label** | **Options** > **General** > **Products** | While the product counts as new | `new` |
| One of the **shop's labels** | **Labels**, in the menu's **Product data** group | While the label is published and within its dates, and the product is given it on its **Labels** tab or is in one of the label's categories | the label's id |
| A product's **own label** | The product's **Labels** tab | Between its **From** and **Until** | `custom-1`, `custom-2` and so on, in the order of the product's rows |

Every label has a text, a look (a background colour, a text colour and an extra CSS class) and two positions: one on
the cards, one on the product page. Either position can be **Not shown automatically**.

On a card, a label takes one of these positions: **Not shown automatically**, **Image corner**, **Beside the title**,
**By the add-to-cart**, **In the specifications**.

On the product page: **Not shown automatically**, **Image corner**, **Beside the title**, **By the add-to-cart**,
**Under the short description**, **In the description, after its text**, **Near the add-to-cart**,
**In the specifications**.

Every form that places a label offers these lists, from one place in the code (`LabelSlots::of()`,
`site/src/Service/Catalog/LabelSlots.php`). Each position is a place of the card or of the page
(`ItemListSurface`, `ItemSurface`), where the template draws it:

| Position | On the product page | On a card |
|---|---|---|
| **Image corner** | Over the images, in one of their four corners | Over the card's image, in one of its corners |
| **Beside the title** | Right under the product's name | Under the card's title |
| **By the add-to-cart** | In the buy form, where the field selectors stand | In the card's buy form |
| **Under the short description** | Right after the short description | |
| **In the description, after its text** | In the Description section, after the product's text | |
| **Near the add-to-cart** | Right after the add to cart button | |
| **In the specifications** | In the buy box's **Specifications** list | In the card's specifications |

At **Image corner** a label sits in one of the image's corners: **Top left** (the default), **Top right**,
**Bottom left** or **Bottom right**. Labels in one corner stack one under the other. The **Image corner** field of a
label is offered only while one of its two positions is **Image corner**.

### Not shown automatically

A label set to **Not shown automatically** on the cards, or on the product page, is drawn nowhere by itself there. It
stays among the labels the product has, and shows only where a template override prints it. The label's form says so in
a note, with the label's ID and the code an override prints it with. A label can be **Not shown automatically** on the
cards and have a position on the product page, or the other way round. See
[What you must provide](#what-you-must-provide) for the template's side.

### The Labels screen

**Labels** sits in the menu's **Product data** group. Its list shows each label as its badge, in its own colours, with:

- the drag handle: the order of the list is the order the labels stand in on a product;
- **Status**;
- **Shown on**: **Cards**, **Product page**, both, or **Nowhere**;
- **Categories**: the categories whose products show the label by themselves, with "and their subcategories" and the
  categories it is left out of; **Only the products given it** for a label with no categories;
- **Filter**: whether the storefront's filters offer the label;
- **Products**: how many products show it, given it or by their categories (published and unpublished ones), a link to
  the **Products** list filtered by the label;
- the ID.

The list is searched by name and filtered by status and by **Offered as a filter**. Its toolbar has **New**,
**Actions** (**Publish**, **Unpublish**, **Archive**, **Move to trash**, **Unlock**) and, in the trash,
**Delete Permanently**, which [asks first](./products-admin.md#in-every-list-edit-locks-the-trash-and-deleting).

A label's form has the **Name** at the top and one tab, **Label**, with its fields in three groups: **Look**, **Where
it shows** and **By category**. Beside them stand whether the label is published, whether the filters offer it, its
dates, who made it and who last saved it, and its ID.

| Field | What it does |
|---|---|
| **Name** | The text the label shows, per language. Required. |
| **Background colour**, **Text colour** | Optional. Empty: the storefront's label colours, dark with white text on a light page and the reverse in dark mode (the `--alfa-label-bg` and `--alfa-label-color` tokens). |
| **Extra CSS class** | Optional classes on the badge, for the template's CSS |
| **Card position**, **Product page position** | Where it sits, as above. A new label starts at **Image corner** on both. |
| **Image corner** | Its corner of the image, while it sits there |
| **Categories** | Which products show the label by themselves, besides the products given it on their Labels tab: the products in one of these categories, as their main category or another. None: only the products given it. |
| **And their subcategories** | Yes: also the products of their subcategories. No: only the products directly in the categories chosen. Shown once a category is chosen. |
| **Except in** | Categories whose products do not show the label by its categories, their subcategories included, whatever other category the product is in. A product given the label on its Labels tab still shows it. Shown once a category is chosen. |
| **Offered as a filter** | On (the default): shoppers see the label as a choice in the shop's filters, the filter panel of a products page, the filters module and a menu item's preset filters. Off: it is never offered there, and it still shows on its products. The REST API's `filter[label]` lists the products of any label, offered or not. |
| **Start publishing**, **Finish publishing** | Optional: the label shows on its products only between them |

A label whose **Finish publishing** is not after its **Start publishing** is refused: "The label's publishing ends
before it starts. Nothing was saved." A label deleted from the trash takes its names, its categories and every
product's tick with it.

**Reach**, in the toolbar of a saved label, opens **Products it applies to**: the published products that show the
label as it was last saved, given it on their Labels tab or by its categories, under their count ("N published
products have this label."). It also says when the label is unpublished, when its dates have ended or not started, and
where it is not shown automatically.

The screen's permissions are its own, under **Options** > **Permissions**: **Labels: View**, **Labels: Create**,
**Labels: Edit**, **Labels: Change State** and **Labels: Delete** (`alfa.labels.view`, `.create`, `.edit`,
`.edit.state`, `.delete`).

### The New label

The New label is automatic: a product shows it while it counts as new. **Options** > **General** > **Products** holds
what that means and how the label looks:

| Setting | What it does |
|---|---|
| **A product counts as new for** | Days. 0, the default: no product is new by its days. |
| **Counted from** | Two buttons: **The day it was made** (the default) or **The day it was published**, the product's start of publishing, else the day it was made for a product published at once |
| **The New label** | The label's **Name** (per language, "New" until the Options are saved), its colours, its class, its **Card position**, **Product page position** and **Image corner** |

On its **Labels** tab a product chooses for itself, with the **New label** buttons:

- **As the shop**: the product is new until its **New until** date when it has one, else from its day (the day it was
  made, or published, as **Counted from** says) until the shop's days have passed. A product with no day stored to
  count from is new this way only until a **New until** date.
- **Yes**: always new, whatever its age, also while the shop counts no product as new.
- **No**: never new.

**New until** is the product's own date: the product counts as new until then, whatever the shop's days. Empty, the
shop's days count, and the field says what that comes to now: "Now, without a date: new for N days, the shop's." or
"Now, without a date: not new, the shop sets no days."

The choice and the date are stored on the product (`#__alfa_items.new_label`: NULL as the shop, 1 always, 0 never;
`#__alfa_items.new_until`). One answer serves everything that asks whether a product is new (`NewProducts::isNew()`,
`site/src/Service/Catalog/NewProducts.php`):
the New label, the **New arrivals** filter, the discount rules that leave new products out (see
[Pricing](./pricing.md)) and the price index's periods, which end when a product stops being new.

Under the buttons a line says where the label sits, as the Options place it: "Where it sits (Options, General,
Products). Cards: ... Product page: ...". **New label's corner** moves the label to another corner on this product. It
is offered while the Options put the New label in the image somewhere and the product's choice is not **No**; its first
choice, "As the label (...)", names the corner the label keeps.

### A product's labels

The product's **Labels** tab (see [Products in the administrator](./products-admin.md)) holds three things.

**Labels shown** is a table of the shop's labels, in the order of the Labels screen. Archived and trashed labels are not
in it; an unpublished one is, marked **Unpublished**, so products can be ticked before its day. Each row has:

- **Shown**: the tick that gives the product the label. Under a label with categories the row also says **Shown by its
  categories** or **Not in its categories**, for the categories the product was last saved in. **Hide on this product**
  turns such a label off here alone; a label ticked is always shown.
- **Position**: two selects, **Cards** and **Product page**. The first choice, "As the label (...)", keeps the label's
  own position and names it. Any other choice places the label there on this product, also at a place where the label
  itself is **Not shown automatically**.
- **Image corner**: the corner on this product, offered only while the label sits in the image on the cards or at the
  product page position chosen in the row; otherwise the cell says **Not in the image**.

**New label**, **New until** and **New label's corner** are the product's choice for the New label, above.

**This product's own labels** are rows added with the subform's buttons, each a label only this product shows:
**Name** (per language), the colours, **Extra CSS class**, **Card position**, **Product page position**,
**Image corner**, **From** and **Until** (empty: no limit). A row without a name in any language is left out. A row
whose **Until** is not after its **From** refuses the save: "The product's own label ... ends before it starts. Nothing
was saved."

The **Products** list's **Batch** gives labels to many products at once: **Labels to add**, placed with **Their card
position**, **Their product page position** and **Their image corner** (each "As the label" unless chosen), and **Labels
to remove**. The positions and the corner chosen also apply to a checked product that already shows one of the labels
added; "As the label" keeps each product's own choice. The **Products** list shows each product's labels under its name.

### A discount's sale badge

A discount's badge is set on its **Advanced** tab: **Card badge position** (**Catalogue card**), **Product page badge
position** (**Product page**), and under **Appearance** the **Badge background colour**, the **Badge text colour**, the
**Extra CSS class** and the **Image corner**, offered only while one of the two positions is **Image corner**. Both
positions are **Not shown automatically** by default, so a discount wears no badge until one is set. The badge shows the discount's
**Customer label**, else its **Name**, on a product whose price the discount gives. The rules of the discount are on
[Pricing](./pricing.md).

## When it is used

Each time the storefront draws a product: its page, the cards of a listing, the cards and list rows of the catalogue
module.

In one position the labels stand in this order: the sale tags of the discounts the price applied, the New label, the
shop's labels in the order of the Labels screen, then the product's own in the order of its rows. In the image, each
corner holds its own stack.

The shop's labels also filter the catalogue: the storefront's filter form has **Labels** (the published labels within
their dates that are **Offered as a filter**) and **New arrivals** (**New arrivals only**: the products that count as
new). A menu item presets either, the filters module has a section for each, a module tab can name labels or list new
arrivals, and the REST API's catalogue list takes `filter[label][]` and `filter[new]=1`. See
[The storefront listing](./listing.md) and [Catalogue](../api/catalogue.md). In the administrator, the **Products** list
filters by **Labels** too.

The REST API reads and writes the labels (`v1/alfa/labels`) and a product's choices: see
[Catalogue](../api/catalogue.md).

## What you must provide

Nothing for the labels to show: a template draws the places of the card and of the page, and the labels come with
them. To style or redraw them:

| What | Where |
|---|---|
| One position's labels (in the image, one corner's stack): `<div class="item-labels" data-context="list" or "item" data-corner="...">` | The layout `item.labels`, overridden at `html/layouts/com_alfa/item/labels.php` in the site template |
| One badge: `<span class="item-label" data-kind="..." data-context="..." data-label="<key>">` | The layout `item.label`, overridden at `html/layouts/com_alfa/item/label.php` |
| The colours | The tokens `--alfa-label-bg` and `--alfa-label-color` (a label), `--alfa-sale-bg` and `--alfa-sale-color` (a sale tag) |

The hooks of a badge, the most specific last: `.item-label`, then `[data-kind="sale"]`, `"new"`, `"predefined"` or
`"custom"`, then `[data-context="list"]` or `"item"`, then `[data-label="<key>"]` (for example `[data-label="new"]` or
`[data-label="custom-1"]`), then the label's own **Extra CSS class**.

The places are drawn by the templates, so an override that keeps their `Surface::render()` calls keeps the labels:

| Template | Places it draws |
|---|---|
| `site/tmpl/item/default.php` (the product page) | Image (only while the product has images), Title, ShortDescription, BuyForm, Specifications, NearAddToCart. The Description section draws FullDescription. |
| `site/tmpl/items/default_card_images.php`, `default_card_images-slider.php` (a listing card) | Image (only while the card has an image) |
| `site/tmpl/items/default_item.php` (a listing card) | Title, BuyForm, Specifications |
| `modules/mod_alfa_catalog/tmpl/default_card_product.php`, `default_list_product.php` | Image and Title; a list row Title |

An override that draws the badges its own way reads `$item->labels` (on the product page `$this->item->labels`): the
labels the product has, in order, each a `Label` (`key`, `kind`, `name`, `bg`, `color`, `class`, `listSlot`,
`itemSlot`, `corner`). Those **Not shown automatically** are among them, so the override can print them.
`$label->shownOn(false)` says whether the product page draws the label by itself, `$label->shownOn(true)` whether a
card does:

```php
foreach ($this->item->labels as $label) {
    if (!$label->shownOn(false)) {
        echo $this->escape($label->name);
    }
}
```

The sale tags are not among them: they come from the price's applied discounts.

## What happens next

| What | Where it is kept |
|---|---|
| The shop's labels | `#__alfa_labels`, the names in `#__alfa_labels_<language>` |
| A label's categories | `#__alfa_label_categories` and, for **Except in**, `#__alfa_label_excluded_categories`; `#__alfa_labels.with_subcategories` says whether they reach their subcategories |
| A product's ticks | `#__alfa_item_labels`: one row per label, with `corner`, `list_slot` and `item_slot` (NULL: the label's own). A row with `hidden` 1 is **Hide on this product**. |
| A product's own labels and the New label's corner on it | `#__alfa_items.label_settings`, JSON: `{"new": {"corner": ...}, "own": [...]}`; NULL when the product has neither |
| A product's choice for the New label, and its **New until** | `#__alfa_items.new_label`, `#__alfa_items.new_until` |
| A sale tag | The discount's `tag_list_slot`, `tag_item_slot`, `tag_corner`, `tag_bg`, `tag_color` and `tag_class` |

A listing pays one query for its page's ticks and, once a request, one for the shop's published labels and two for
their categories; the New label and the own labels are read from columns the listing selects anyway.

The name of a shop's label and of the New label shows the default language's text where it has none in the page's
language. The name of a product's own label follows **When a translation is missing in a text** (**Options** >
**General** > **Languages**), as a product's texts do: see [Multilingual](../architecture/multilingual.md).

## What can go wrong

| What you see | The usual cause |
|---|---|
| A ticked label does not show | It is unpublished, outside its publishing dates, or **Not shown automatically** in that context with no position chosen on the product |
| A label with categories does not show on a product | The product is in none of them, **And their subcategories** is No and the product is in a category below one, the product is in a category of **Except in**, or the product has **Hide on this product** |
| A label in the image corner does not show | The product page draws the image places only while the product has images, a card only while it has an image |
| The **Image corner** field is missing | Neither position of the label is **Image corner** |
| **New label's corner** is missing on a product | The Options place the New label in no image, or the product's choice is **No** |
| The New label shows on no product | **A product counts as new for** is 0 and no product is set to **Yes** or has a **New until** date to come, or the New label is **Not shown automatically** in both places |
| A label at **By the add-to-cart** or **Near the add-to-cart** does not show | The shop is in catalogue-only mode (**Options** > **Cart** > **Online sales**): the buy form's places then keep only what informational fields draw there, and the labels placed there are left out |
| A label is not offered by the storefront's filters | **Offered as a filter** is off, or the label is unpublished or outside its dates |

## Not documented yet

- The REST API's shapes for the labels resource and for a product's labels: they are on the REST pages.
- How the catalogue module chooses labels for a tab, beyond naming them.
