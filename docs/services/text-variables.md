---
sidebar_position: 11.5
title: Variables in texts
description: The variables a shop writes inside its texts ({afield 3}, {aproduct weight}, {apayment}, {ashipping}, {aitem 12}, {acategory 5}), how Alfa Commerce draws them through its own layouts, the editor buttons that put them in, and how a template changes their look.
---

# Variables in texts

<AlfaVersion verified="2.3.0" />

A variable is a short word in braces that the shop writes inside a text, such as `{afield 3}`. When the text is shown,
Alfa Commerce puts the product's own data in its place: `{afield 3}` on a jumper's page reads "Material: Wool,
Cashmere". One text then serves every product: a section of the shop with `{aproduct weight}` shows each product's own
weight.

Alfa Commerce draws the variables itself, in core: the service `TextVariables`
(`site/src/Service/Content/TextVariables.php`), called by the system plugin **System - Alfa Commerce Sync**
(`plg_system_alfasync`), and one layout of the component for each variable (`site/layouts/tokens/`).

## What it does

### The variables

| Variable | What it shows |
|---|---|
| `{afield 3}` | The name of item field 3 and the values the product has for it, as the product's page names them: "Material: Wool, Cashmere". `show=value` shows the values only, `show=label` the name only. A field the customer chooses (a variant's colour) shows the values the product offers: those of its published variants and of its options. |
| `{aproduct weight}` | A detail of the product that is not a field, with its name: `name`, `sku`, `gtin`, `mpn`, `weight` (in kg), `width`, `height`, `depth` (in cm), `dimensions` (width x height x depth, the sizes it has) or `manufacturer`. `show=value` and `show=label` as for a field. A weight or a size of 0 is none. |
| `{apayment}`, `{ashipping}` | The payment or the shipping methods that apply to the product, one per row, as its buy box draws them. `show=label` shows their names only, joined. |
| `{apayment 2}`, `{ashipping 2}` | Method 2 only: its row, or with `show=label` its name, with `show=content` the description the shop wrote for it |
| `{aitem 12}` | Product 12's card, as the shop's lists draw it, with its price and its add to cart. `variant=17` opens the card on variant 17 (its picture, price and stock). `{aitem sku=AB-12}` names the product or the variant whose SKU is AB-12. |
| `{acategory 5}` | The first products of category 5, as cards, then the link "All products in ...". `count=` says how many (8 when it says none, 24 at most), `order=` in which of the shop's sorts (`custom`, `custom-desc`, `featured`, `name`, `name-desc`, `newest`, `oldest`, `sku`, `sku-desc`, `stock`, `stock-desc`, `price`, `price-desc`, `discount`, `discount-percent`; none is the category's own order), `featured=1` only its featured products, `link=0` no link. |

`item=12` names product 12 for a field or a detail: `{afield 3 item=12}`, `{aproduct weight item=12}`.

Everything is named by its number, never by a key: a field by its id, a method by its id, a product by its id or its
SKU. A number never changes, so a text keeps working whatever the shop renames. An option is written `name=value`; a
value with a space stands in quotes, `sku="AB 12"`. When an option is written twice, or a product is named both by its
number and by `sku=`, the first one written counts. The syntax is read in one place, `TextTokens`
(`administrator/src/Service/Catalog/TextTokens.php`).

### What a variable names

A product's short description, its description, its own sections and the shop's sections drawn on its page are
prepared in the context `com_alfa.item`. There a field, a detail and the methods name the page's product when they name
no other: `{afield 3}` is the jumper's material on the jumper's page.

Any other text that runs Joomla's content plugins takes the variables too: a category's description on its page
(`com_alfa.category`), a manufacturer's on its page (`com_alfa.manufacturer`), a Joomla article, a module that prepares
its content. There a field or a detail needs `item=`, and `{apayment}` and `{ashipping}` show the methods that apply to
every product and to the visitor.

### Nothing to show, nothing printed

A variable with nothing to show prints nothing, its name included, and a line or a paragraph it leaves empty is taken
out, so a text lists only what the product has. For example, a section whose two lines are `{aproduct weight}` and
`{afield 3}` shows only the material on a product that has no weight. A variable prints nothing when:

- the product has no value of the field, or not the detail;
- no method applies, or the method named does not;
- the visitor may not open the product (not published, outside its publishing dates, restricted to other customers),
  or, for a card, the shop's lists would not list it to the visitor (out of stock while the shop hides such products);
- the category is not one whose page would open to the visitor, or it lists no product to them;
- it names no product: a field or a detail without `item=` outside a product's page;
- it names more than the display limits of one text allow, counted in the order the text first names them:
  50 products whose fields or details it shows (`TextVariables::PRODUCTS_PER_TEXT`, the page's own product not
  counted), 24 cards (`CARDS_PER_TEXT`) and 4 categories (`CATEGORIES_PER_TEXT`);
- it is not recognised: an option the variable does not take, a value an option does not take (`show=both`), two
  numbers, a quote not closed.

A word in braces that is not one of the six names, such as `{afeild 3}` or `Sizes {S M}`, is not a variable and is
shown as typed. The save of a section of the shop names every variable it does not recognise, and what was meant, and
saves all the same (see [The product page](./product-page.md#the-sections-screen)).

### Cards and blocks

`{aitem}` and `{acategory}` draw cards on a page of the site only. In the search index, in a feed and in the
administrator they are taken out. A card, a grid of cards, a block of methods and one method's row take the place of
the paragraph they stand alone in, since each is a block. The cards are the listing's own (`items/default_item.php`,
or the site template's override of it), drawn from the product's own settings, its default category's and the
Options, never a menu item's. The page they are drawn on gets the cards' styles, and the buy form's scripts while the
shop sells online.

On a product's page, `{apayment}` or `{ashipping}` with no method's number and no `show=` is the buy box's own block,
the parts the methods' plugins draw included. A section of the shop that shows it takes that block out of the buy box
(see [The product page](./product-page.md#the-payment-and-shipping-blocks)).

### Where a text is shown without them

Wherever a product's, a category's or a manufacturer's text is shown outside its own page, the variables and the tokens
of Joomla's content plugins are taken out instead of being shown as typed: the search index and every search result's
line, the category cards of the catalogue module, the manufacturers list, and a page's meta description, which is made
from the text as written (`AlfaHelper::metaDescription()`). The names taken out are `afield`, `aproduct`, `apayment`,
`ashipping`, `aitem`, `acategory`, `loadmodule`, `loadmoduleid`, `loadposition`, `emailcloak`, `field` and
`fieldgroup` (`AlfaHelper::withoutPluginTokens()`).

## When it is used

Each time Joomla's content plugins run on a text. Joomla announces `onContentPrepare`; the system plugin answers it
for every context and hands the text to `TextVariables::prepareItem()`, which draws the variables of the item's `text`,
`introtext` and `fulltext`. A product's page prepares each of its texts once a request
(`ContentPrepare::text()`, `site/src/Helper/ContentPrepare.php`).

```mermaid
flowchart TD
    A["A text runs Joomla's content plugins"] --> B["onContentPrepare"]
    B --> C["System - Alfa Commerce Sync"]
    C --> D["TextVariables::prepareItem()"]
    D --> E["Reads what the variables name,<br/>once per kind"]
    E --> F["Draws each variable<br/>with layouts/tokens/name.php"]
    F --> G["The text with the data in place"]
```

A text without a variable costs one search for each name. What a text names is read once per kind, never once per
variable: the page's product from what its page already read, the other products, the cards and the categories of the
text together. When the data cannot be read, the variables of the text are taken out and the reason is written to the
catalogue log (`com_alfa_catalog.php` in Joomla's log folder), so a variable never shows as typed.

## What you must provide

### Nothing to install

The variables need **System - Alfa Commerce Sync** enabled: it is the one listener that draws them. With the plugin
disabled, a text shows its variables as typed.

Builds of 2.3.0 before its release drew them with four plugins of their own: two content plugins
(`content/alfafields`, `content/alfaitems`) and their two editor buttons (`editors-xtd/alfafields`,
`editors-xtd/alfaitems`). The variables, their layouts and the buttons are core's now, and the update uninstalls those
four plugins where a site has them. Their tokens, `{alfafield colour}`, `{alfaitem 12}` and
`{alfacategory 5}`, are not variables: a text that still holds one shows it as typed, and a section's save says that
the variables start with `a` and name a field by its number. Write them again as `{afield 3}`, `{aitem 12}` and
`{acategory 5}`.

### The editor buttons

The same plugin adds two buttons to the editors of the administrator, through Joomla's `onEditorButtonsSetup`
(`EditorButtons::setup()`, `administrator/src/Helper/EditorButtons.php`). Each opens a window of the component whose
rows put a variable where the cursor is.

| Button | Where it is offered | What it puts |
|---|---|---|
| **Product field** | The editors of a product, a section of the shop, a category, a manufacturer and a Joomla article, to a user who may open the **Fields** list (**Item Fields: View**) | `{afield 3}`; **Value** beside a field puts `{afield 3 show=value}` and **Name** `{afield 3 show=label}` |
| **Alfa product** | Every editor of the administrator, to a user who may open the products (**Items: View**) | `{aitem 12}`, or `{aitem 12 variant=17}` from a published variant listed under its product; **Choose a category instead** lists the categories and puts `{acategory 5}` with the count, the order, featured only and the link chosen above the list |

Both need entry to Alfa Commerce. The **Product field** window lists every field, a specification's and one the
customer chooses alike, and what its variable names follows the text being written:

| The text | The variable | What the window shows |
|---|---|---|
| A product's short description, description or own sections | `{afield 3}`: the page's product | Beside each field, **This product's values**, or **No value** |
| A section of the shop (**Product data** > **Sections**) | `{afield 3}`: the product of each page the section is drawn on | **Choose a product** names one product instead, and its fields then put `{afield 3 item=12}`; **Show the product of the page instead** goes back |
| Any other text: a category's or a manufacturer's description, a Joomla article | `{afield 3 item=12}`: the product chosen | The products first, searched by name or SKU (this needs **Items: View** too); a product's name opens its fields with a column of its values, and **Choose another product** goes back |

The buttons are named `alfafield` and `alfaitem`: an editor field that hides buttons of those names (Joomla's `hide`
attribute in its form XML, `hide="alfafield,alfaitem"`) shows neither. Joomla's article form on the site has no such
button; the variables work there all the same. A section of the shop also has the **Variables** panel beside its editor (see
[The product page](./product-page.md#the-sections-screen)).

### The windows of the buttons

Each window is a list of the administrator, in a modal, with the list's search, filters, ordering and pages, kept apart
from the list's own screen. A window opens only for a user who may open its list, the same answer the screen gives
(`AlfaHelper::mayOpenScreen()`), and its links to the other windows show only to a user who may open them. A row's name
puts its variable where the cursor is, through Joomla's `modal-content-select` script, as Joomla's own buttons do.

**Alfa product** opens the products (`tmpl/items/modal.php`), published and unpublished; the archived and the trashed
ones through the status filter. The search finds a product by its name or its SKU.

| Column | What it shows |
|---|---|
| **Status** | Published, unpublished, archived or trashed, as an icon. Sorts the list. |
| **Name** | The product's name in the staff member's language, else its number (`#12`). A click puts `{aitem 12}`. Under it, the product's published variants, each by its values' names and its SKU ("Grey, M (TS-GRY-M)"), which put `{aitem 12 variant=17}`; under them, **Categories:** and the product's categories. Sorts the list. |
| **SKU** | The product's SKU. Sorts the list. Hidden on a narrow screen. |
| **ID** | The product's number. Sorts the list. Hidden on a narrow screen. |

Above the list, **Choose a category instead**, to a user who may open the categories (**Categories: View**), opens the
categories (`tmpl/categories/modal.php`), published and unpublished, each with its parents' names under it. Above them,
**What the category shows** sets the options the name writes into `{acategory 5}`:

| Choice | Written as | Left as it is |
|---|---|---|
| **Products** | `count=4`, 1 to 24 | 8 products |
| **Order** | `order=` and the word of one of the shop's sorts, named as the shop's lists name them | **As the category's page lists them** |
| **Featured products only** | `featured=1` | Every product |
| **Link to the category** | `link=0` when unticked | Ticked: the link after the cards |

Its columns are **Status**, **Name** (a click puts the variable, the choices in it) and **ID**. **Choose a product
instead**, to a user who may open the products, goes back to the products.

**Product field** opens the item fields (`tmpl/itemfields/modal.php`), every field, a specification's and one the
customer chooses alike, published and unpublished.

| Column | What it shows |
|---|---|
| **Status** | The field's state, as an icon. Sorts the list. |
| **Name** | The field's name in the staff member's language, else its number, as a button that puts `{afield 3}` (or `{afield 3 item=12}` for a product chosen). Under it **Value** puts the variable with `show=value`, and **Name** with `show=label`. Sorts the list. |
| **This product's values** | Shown when the window knows the product: the product's own texts, or a product chosen. For a specification's field the values the product carries; for a field the customer chooses the values it offers (its published variants', then its options'), each once, in its language or the shop's default; **No value** when it has none. Saved values only: a value added on the product's form and not saved yet is not there. |
| **ID** | The field's number, the `3` of `{afield 3}`. Sorts the list. Hidden on a narrow screen. |

A text of no product (a category's or a manufacturer's description, an article) opens on the products first, to a user
who may open them: the same columns as the **Alfa product** window, without the variants, and a product's name opens
its fields. A user without **Items: View** has no **Product field** button there. In a section of the shop the window
opens on the fields at once, and **Choose a product** goes to the products; in a window for a chosen product,
**Choose another product** goes back to them.

### A variable's look in a template

Every variable is drawn by its layout of the component, which a site template overrides at
`html/layouts/com_alfa/tokens/<name>.php`:

| Layout | Draws | Receives |
|---|---|---|
| `tokens/afield.php` | `<span class="afield" data-field-id="3">` with `.afield-label` and `.afield-values`, inline, nothing around it, so the variable can stand in a sentence | `fieldId`, `itemId`, `label`, `values` (the names, never empty), `show` |
| `tokens/aproduct.php` | `<span class="aproduct" data-detail="weight">` with `.aproduct-label` and `.aproduct-value` | `detail`, `itemId`, `label`, `value` (with its unit, never empty), `show` |
| `tokens/apayment.php`, `tokens/ashipping.php` | The methods, through `tokens/methods.php`: override one of them for that variable alone, or `methods.php` for both | `kind`, `methodId`, `methods`, `show`, `box` |
| `tokens/methods.php` | The names (`.amethods-names`), the descriptions (`.amethods-description`), or the block: on a product's page the buy box's own block (`box`), elsewhere `.item-methods` with each method drawn by the layout `methods.item` | as above |
| `tokens/aitem.php` | The card, inside `.alfa-products .list-container`, so it is as wide as a card of the shop's lists | `itemId`, `variantId`, `card` (HTML, never empty) |
| `tokens/acategory.php` | The cards, inside `.alfa-products .list-container`, then `p.products-more` with the link | `categoryId`, `name`, `link`, `cards` (HTML, in order, never empty), `showLink` |

The card itself is the listing's, so a template's override of `items/default_item.php` changes it in a text too. The
cards sit under the root `.alfa-products`, which the shop's list, product and general stylesheets style as they style
the shop's own pages.

```php
<?php
// templates/your-template/html/layouts/com_alfa/tokens/afield.php: the values alone, as a list.
defined('_JEXEC') or die;

echo '<ul class="my-values">';

foreach ($displayData['values'] as $value) {
    echo '<li>' . htmlspecialchars($value, ENT_QUOTES, 'UTF-8') . '</li>';
}

echo '</ul>';
```

### Variables in your own extension's text

Run Joomla's content plugins on the text, as Joomla's own modules do:
`HTMLHelper::_('content.prepare', $text, '', 'mod_example.content')`. The system plugin draws the variables in any
context; a field or a detail there needs `item=`.

## What happens next

Nothing is stored: a variable is drawn each time its text is shown, from the product as it is then. A text keeps the
variables as written, in the language tables of its record.

## What can go wrong

| What you see | The usual cause |
|---|---|
| A variable shows as typed | **System - Alfa Commerce Sync** is disabled, the text does not run Joomla's content plugins, or it is not one of the six names (`{alfafield colour}` and the other old names included) |
| `{afield 3}` prints nothing in an article | A field outside a product's page needs `item=` |
| `{afield 3}` prints nothing on a product | The product has no value of field 3, or the number is not the field's (the **Fields** list shows the ID) |
| A card is missing | The visitor cannot see the product, the text names more than 24 cards, or the page is not a page of the site (a feed, the search index) |
| The payment block is not in the buy box | A section of the shop shown on the product holds `{apayment}` with no method's number and no `show=`: the block moves there. `{apayment show=label}` and `{apayment 2}` leave it in the buy box |
| The editor has no **Product field** button | The editor is not one of a product, a section, a category, a manufacturer or an article, the user may not open the **Fields** list, or the editor's field leaves the button out |
