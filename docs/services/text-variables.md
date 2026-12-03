---
sidebar_position: 11.5
title: Variables in texts
description: The variables a shop writes inside its texts ({afield 3}, {aproduct weight}, {apayment}, {ashipping}, {aitem 12}, {acategory 31}, {amanufacturer 3}), how Alfa Commerce draws them through its own layouts and stylesheet, the editor's one Alfa Commerce window that puts them in, and how a template changes their look.
---

# Variables in texts

<AlfaVersion verified="2.3.0" />

A variable is a short word in braces that the shop writes inside a text, such as `{afield 3}`. When the text is shown,
Alfa Commerce puts the product's own data in its place: `{afield 3}` on a jumper's page reads "Material: Wool,
Cashmere". One text then serves every product: a section of the shop with `{aproduct weight}` shows each product's own
weight. Other variables put products, categories and manufacturers in any text: a buying guide with three product
cards, a category's description with the cards of its subcategories, an article with a brand's first products.

Alfa Commerce draws the variables itself, in core: the service `TextVariables`
(`site/src/Service/Content/TextVariables.php`), called by the system plugin **System - Alfa Commerce Sync**
(`plg_system_alfasync`), one layout of the component for each variable (`site/layouts/tokens/`) and one small
stylesheet for the cards, paths and parts (`com_alfa.variables`). In the administrator, one editor button,
**Alfa Commerce**, opens one window that writes them for you.

## What it does

### The variables

| Variable | What it shows |
|---|---|
| `{afield 3}` | The name of item field 3 and the values the product has for it, as the product's page names them: "Material: Wool, Cashmere". `show=value` shows the values only, `show=label` the name only. A field the product's combinations are made of shows the values of its published combinations, each once, as its page offers them, whatever the field's kind, even one marked as a specification: combinations Black / S, White / M and Navy / S give "Black, White, Navy" for the colour and "S, M" for the size. Otherwise a specification shows the values the product lists for it, and a field the customer answers with an option the values of its options. |
| `{aproduct weight}` | A detail of the product that is not a field, with its name: `name`, `sku`, `gtin`, `mpn`, `weight` (in kg), `width`, `height`, `depth` (in cm), `dimensions` (width x height x depth, the sizes it has) or `manufacturer`. `show=value` and `show=label` as for a field. A weight or a size of 0 is none. |
| `{apayment}`, `{ashipping}` | The payment or the shipping methods that apply to the product, one per row, as its buy box draws them. `show=label` shows their names only, joined. |
| `{apayment 2}`, `{ashipping 2}` | Method 2 only: its row, or with `show=label` its name, with `show=content` the description the shop wrote for it |
| `{aitem 12}` | Product 12's card, as the shop's lists draw it, with its price and its add to cart. `variant=17` opens the card on variant 17 (its picture, price and stock). `{aitem sku=AB-12}` names the product or the variant whose SKU is AB-12. |
| `{aitem 12 show=image,name,price,button}` | Only those parts of product 12, in the order written (see [A product's parts](#a-products-parts)). `variant=` and `sku=` as for the card; `link=0` leaves out the link to its page. The window's **Card** writes it when some of its ticks are off. |
| `{acategory 31}` | Category 31's card: a link to its page holding the categories above it, from the top down, then its name. `{acategory 31,32,33}` gives the cards of several in one list, in the order written. `image=1` puts each one's picture first, `count=1` its number of products after the name, "Pads (12)". |
| `{acategory 30 show=children}` | The cards of the published categories inside 30, in the tree's order. `{acategory 30,40 show=children}` gives those of 30, then those of 40, in one list. `image=1` and `count=1` as for the cards. |
| `{acategory 31 show=products}` | Category 31's first products, as the cards of the shop's lists, then a link to its page. `count=` says how many (8 when it says none, 24 at most), `order=` in which of the shop's sorts (below; none is the category's own order), `link=0` leaves out the link. The filters of the category's page choose which products (see [A products grid and its filters](#a-products-grid-and-its-filters)). |
| `{acategory all show=products}` | The whole shop's first products, with the same options, and a link to the shop's page of all the products. `all` is written only with `show=products`. |
| `{acategory 31 show=path}` | The categories from the top down to 31, 31 last, each a link to its page: "Parts › Brakes › Pads". |
| `{amanufacturer 3}` | Manufacturer 3's card: a link to its page with its logo, then its name. `{amanufacturer 3,5,9}` gives the cards of several in one list, in the order written. `logo=0` leaves the logo out, `name=0` the name; a card with no logo to show (`logo=0`, or a manufacturer without one) keeps its name, so a card is never an empty link. |
| `{amanufacturer 3 show=products}` | Manufacturer 3's first products, of every category, as cards, then a link to the list of all its products. The options and filters of a category's products, but `manufacturer=`: `count=`, `order=`, `link=0`, `price_min=`, `price_max=`, `on_sale=1`, `new=1`, `featured=1`, `field5=12,13`. |

`item=12` names product 12 for a field or a detail: `{afield 3 item=12}`, `{aproduct weight item=12}`.

The sorts `order=` takes are the shop's own: `custom`, `custom-desc`, `featured`, `name`, `name-desc`, `newest`,
`oldest`, `sku`, `sku-desc`, `stock`, `stock-desc`, `price`, `price-desc`, `discount` and `discount-percent`
(`TextTokens::ORDERS`).

Everything is named by its number, never by a key: a field, a method, a category and a manufacturer by its id, a
product by its id or its SKU. A number never changes, so a text keeps working whatever the shop renames. An option is
written `name=value`; a value with a space stands in quotes, `sku="AB 12"`. When an option is written twice, or a
product is named both by its number and by `sku=`, the first one written counts. A list of numbers is joined by commas
(`31,32,33`), and a number written twice in it counts once; only the cards and the subcategories take several
categories, and only the cards several manufacturers. The syntax is read in one place, `TextTokens`
(`administrator/src/Service/Catalog/TextTokens.php`).

### A products grid and its filters

`{acategory 31 show=products}`, `{acategory all show=products}` and `{amanufacturer 3 show=products}` each draw a grid:
the first products of a list, in a sort, after filters. The filters are those a shopper has on the category's page,
each written as an option:

| Option | Keeps the products | The page's address writes it |
|---|---|---|
| `manufacturer=3,7` | Of manufacturer 3 or 7 (not taken by `{amanufacturer}`, whose manufacturer it is) | `filter[manufacturer][]=3&filter[manufacturer][]=7` |
| `price_min=10`, `price_max=50` | Whose price, the visitor's own as the page shows it, is from 10, up to 50 | `filter[price_min]=10`, `filter[price_max]=50` |
| `on_sale=1` | With a discount | `filter[on_sale]=1` |
| `new=1` | The shop counts as new | `filter[new]=1` |
| `featured=1` | Featured | `filter[featured]=1` |
| `field5=12,13` | With value 12 or 13 of field 5; one option per field | `filter[fields][5][]=12&filter[fields][5][]=13` |

A switch at 0 is no filter. Values in one option count as either (Brembo or Ferodo); options count together (Brembo
and up to 50). For example `{acategory 31 show=products count=4 order=price manufacturer=3 price_max=50}` shows the 4
cheapest Brembo products of category 31 up to 50.

**The link under a grid opens the same filtered page.** It carries the grid's filters and sort in the page's own form,
so the reader lands on the whole list the grid shows the start of: the grid above links to
`index.php?option=com_alfa&view=items&category_id=31&filter[manufacturer][]=3&filter[price_max]=50&list[fullordering]=pf.final_price%20ASC`,
routed to the category's address. A grid of no filter in its category's own order links to the plain page. The address
is written by one function, `TextTokens::address()`, in the same form as the window's **Link** with filters, so a
grid's link and a link the window wrote for the same choices are the same address. The link's words are "All products
in Pads" for a category (`COM_ALFA_VARIABLE_CATEGORY_LINK`), "All products" for the whole shop
(`COM_ALFA_VARIABLE_ALL_PRODUCTS_LINK`) and "All products of Brembo" for a manufacturer
(`COM_ALFA_VARIABLE_MANUFACTURER_LINK`), whose link is the page of all the products filtered by it.

### A product's parts

`{aitem 12 show=...}` draws only the parts it names, in the order written: `image` (its first picture, the variant's
own first), `name`, `sku` (the variant's own when it has one), `price` and `button`. Any other word is not recognised.
A part with nothing to show is left out. It is what the window's **Card** puts when some of its ticks are off (see
[Products](#products)). For example `{aitem 12 show=image,name,price,button}` draws:

```text
div.product-parts
  a.product-parts-link        the picture, the name and the price, one link to the product's page
  div.product-parts-buy       the card's button: Add to cart, or Choose options
```

- **The parts are a block.** Like a card, they take the place of a paragraph they stand alone in.
- **The price has no breakdown.** It is the card's price block, with its tax display, its discount and a price from a
  larger quantity, at the quantity the card opens with; the breakdown, a control that opens, is left out, since
  nothing that is pressed may sit inside a link.
- **The button sits outside the link**, after it, or before it when `button` is written before every other part. It is
  the card's buy area, a buy box of its own for the shop's scripts: Add to cart for a product bought as it is, Choose
  options for one with choices to make, which leads to its page.
- `link=0` draws the parts in a `span` in place of the link. `link=` is taken only with `show=`.

A product shown in parts counts toward the cards of a text as a card does: each product or variant once as a card and
once in parts, however many of its parts the text shows where.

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
- the visitor may not open the product (not published, outside its publishing dates, restricted to other customers,
  or none of its categories shown to the visitor while
  [Products of an unpublished category](./listing.md#products-of-an-unpublished-category) is **Hidden**),
  or, for a card or parts, the shop's lists would not list it to the visitor (out of stock while the shop hides such
  products);
- the category is not one whose page would open to the visitor, or a grid finds no product for them;
- the manufacturer is not published (its page answers 404 too, see below);
- it names no product: a field or a detail without `item=` outside a product's page;
- it names more than the display limits of one text allow, counted in the order the text first names them, a thing
  beyond them printing nothing:

  | Limit | What it counts |
  |---|---|
  | 50 products (`TextVariables::PRODUCTS_PER_TEXT`) | The products whose fields or details the text shows with `item=`; the page's own product is not counted |
  | 24 cards (`CARDS_PER_TEXT`) | Products and variants drawn as a card or in parts, each once as a card and once in parts |
  | 4 grids (`CATEGORIES_PER_TEXT`) | Products grids, a category's, the whole shop's and a manufacturer's together; a grid asked twice the same way counts once |
  | 50 categories (`CATEGORY_CARDS_PER_TEXT`) | Categories shown as cards or paths, the subcategories of a `show=children` counted where it stands; the categories above a card or a path are not counted |
  | 50 manufacturers (`MANUFACTURER_CARDS_PER_TEXT`) | Manufacturers shown as cards |

- it is not recognised: an option the variable does not take (`count=4` without `show=products`), a value an option
  does not take (`show=both`), two numbers where one is taken, a quote not closed.

A word in braces that is not one of the seven names, such as `{afeild 3}` or `Sizes {S M}`, is not a variable and is
shown as typed. The save of a section of the shop names every variable it does not recognise, and what was meant, and
saves all the same (see [The product page](./product-page.md#the-sections-screen)).

A manufacturer's own page answers 404 when the manufacturer is not published, as a product's page does for a product
that is not published, except to a user who may edit manufacturers, who sees it as the manufacturers list shows it.

### Cards and blocks

`{aitem}`, `{acategory}` and `{amanufacturer}` draw on a page of the site only. In the search index, in a feed and in
the administrator they are taken out. A card, parts, a list of cards, a grid, a path, a block of methods and one
method's row take the place of the paragraph they stand alone in, since each is a block. The product cards are the
listing's own (`items/default_item.php`, or the site template's override of it), drawn from the product's own settings,
its default category's and the Options, never a menu item's. The page they are drawn on gets the cards' styles, and
the buy form's scripts while the shop sells online.

On a product's page, `{apayment}` or `{ashipping}` with no method's number and no `show=` is the buy box's own block,
the parts the methods' plugins draw included. A section of the shop that shows it takes that block out of the buy box
(see [The product page](./product-page.md#the-payment-and-shipping-blocks)).

### Where a text is shown without them

Wherever a product's, a category's or a manufacturer's text is shown outside its own page, the variables and the tokens
of Joomla's content plugins are taken out instead of being shown as typed: the search index and every search result's
line, the category cards of the catalogue module, the manufacturers list, and a page's meta description, which is made
from the text as written (`AlfaHelper::metaDescription()`). The names taken out are `afield`, `aproduct`, `apayment`,
`ashipping`, `aitem`, `acategory`, `amanufacturer`, `loadmodule`, `loadmoduleid`, `loadposition`, `emailcloak`,
`field` and `fieldgroup` (`AlfaHelper::withoutPluginTokens()`).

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
variable: the page's product from what its page already read, the other products, the cards, the grids, the
categories and the manufacturers of the text together. When the data cannot be read, the variables of the text are
taken out and the reason is written to the catalogue log (`com_alfa_catalog.php` in Joomla's log folder), so a
variable never shows as typed.

## What you must provide

### Nothing to install

The variables need **System - Alfa Commerce Sync** enabled: it is the one listener that draws them. With the plugin
disabled, a text shows its variables as typed.

### The Alfa Commerce window

The same plugin adds one button, **Alfa Commerce**, to the editors of the administrator, through Joomla's
`onEditorButtonsSetup` (`EditorButtons::setup()`, `administrator/src/Helper/EditorButtons.php`). It opens one window,
headed **Alfa Commerce**, with a tab for each kind of thing a text can hold:

| Tab | What it puts | Offered |
|---|---|---|
| **Products** | A link to a product or to one of its combinations, the card of either, `{aitem 12}` or `{aitem 12 variant=17}`, or some of the card's parts, `{aitem 12 show=image,name}` | To a user who may open the products (**Items: View**) |
| **Categories** | Their cards `{acategory 31,32}`, subcategories, products, path, or a link to one | To a user who may open the categories (**Categories: View**) |
| **Manufacturers** | Their cards `{amanufacturer 3,5}`, a manufacturer's products, or a link to one | To a user who may open the manufacturers (**Manufacturers: View**) |
| **Fields** | `{afield 3}`, its values only or its name only | In the editors of a product, a section of the shop, a category, a manufacturer and a Joomla article, to a user who may open the **Fields** list (**Item Fields: View**), and the products too where a product is chosen first |

The button is offered to a user with entry to Alfa Commerce who may open at least one tab. It is named `alfacommerce`:
an editor field that hides a button of that name (Joomla's `hide` attribute in its form XML, `hide="alfacommerce"`)
shows none. Joomla's article form on the site has no such button; the variables work there all the same.

Each tab is a list of the administrator in the window, with the list's own search, filters, ordering and pages, kept
apart from the list's own screen, and opens only for a user who may open that list (`AlfaHelper::mayOpenScreen()`).
A line above the list says what to pick there, for example "Pick Link or Card on a product or on one of its
combinations: its settings open below."

Every tab ends in one bar, held at the bottom of the window while the list above it scrolls (the layout
`editorwindow.bar`):

1. the settings of what was picked, opened by the pick, none before one;
2. **Will put in the text:**, exactly what will be put, written again on every choice ("nothing yet, choose something
   above" until then);
3. **Insert**, which puts it where the editor's cursor is and closes the window, as Joomla's own buttons do.

The list keeps its place and its scroll while the settings open. The window is drawn with Atum's own controls: a
choice of a few is a small segmented row, a yes or no is Joomla's switcher, and the categories or the manufacturers
ticked show as chips with an x that unticks them. Each option has one short line, and its worked example behind a
**?** that opens in place (screen readers hear "More about" and the option's name): the **?** of **How many** opens
"Left empty, 8. Up to 24: for example 4 gives count=4." The ticks and choices are kept while the window moves between a
list's pages, its Filters page and the tabs, for that editor, until the browser tab is closed (the window's script,
`media/js/admin/editor-window.js`).

#### Link or Card

A product, a combination, a category, All products and a manufacturer can each go in as a **Link**: a plain
`<a href>` in the text, nothing for the site to draw. Its panel has:

| Choice | What it does |
|---|---|
| **Words** | The words a reader clicks, required. They start as the words selected in the editor before the button was pressed, else the name: select "our brake pads", press the button, choose a product, and those words become the link. Left empty, the line says "the link needs its words". |
| **Title** | Optional. Shown when the pointer rests on the link, `title="Brembo pads for the front axle"`; left empty, none |
| **New tab** | Yes or No. Yes opens the link in a new tab: `target="_blank" rel="noopener"` |

The link keeps the record's number, never the page's address: `index.php?option=com_alfa&view=item&id=12&category_id=3`
for a product (in its main category, else its first),
`index.php?option=com_alfa&view=item&id=12&category_id=3&sel[5]=12&sel[7]=33` for a combination (its value of each
field, in the order of the fields' numbers, the choice its product page opens on),
`index.php?option=com_alfa&view=items&category_id=31` for a
category, `index.php?option=com_alfa&view=items` for all the products, and
`index.php?option=com_alfa&view=manufacturer&id=3` for a manufacturer. Joomla's System SEF plugin turns it into the
page's address when the text is shown, in the reader's language, so the link keeps working when a name or an alias
changes.

Everything else the window puts is a variable the site draws, the **Card** of a product, a category or a
manufacturer among them.

#### Products

The products list (`tmpl/items/modal.php`), published and unpublished, the archived and the trashed ones through the
status filter, searched by name or SKU. Each product has **Link** and **Card**, and so has each of its published
combinations, listed under it by its values' names and its SKU ("Grey, M (TS-GRY-M)"). One is picked at a time in the
whole list, and the pick opens its settings in the bar.

- **Link** opens the Link panel (see [Link or Card](#link-or-card)). A combination's link opens the product's page with
  that combination chosen: on the link of Grey, M the page opens with Grey and M already picked.
- **Card** has six ticks, all ticked to start: **Picture**, **Name**, **SKU**, **Price**, **Button** and **Links to
  the product**. Its line says "All ticked: the shop's card."

| Ticks | Puts |
|---|---|
| All six | The shop's card, `{aitem 12}`; a combination's card, `{aitem 12 variant=17}` |
| Fewer of the first five | Only the parts ticked, in the card's order, as `show=`: Picture and Name give `{aitem 12 show=image,name}`, Name and Button give `{aitem 12 show=name,button}`, and a combination's Picture and Name `{aitem 12 show=image,name variant=17}` |
| **Links to the product** unticked | The parts ticked with `link=0`, the picture and the name not leading to the product's page: all five give `{aitem 12 show=image,name,sku,price,button link=0}` |
| None of the first five | Nothing; the line says "tick at least one part" |

**Button** is the card's own: Add to cart for a product bought as it is, Choose options for one with choices to make,
such as a size, which leads to its page. What `show=` and `link=0` draw is in [A product's parts](#a-products-parts);
the variable is the same whether the window or a person wrote it.

#### Categories

The categories list (`tmpl/categories/modal.php`), **All products** first, then the categories, published and
unpublished, each under its parents' names. Tick a category, or several: the bar lists them under **Selected:**, in
the order ticked, and **Show** says what to put:

| Show | Puts | Its choices |
|---|---|---|
| **Card** | `{acategory 31}`; several ticked `{acategory 31,32}`, in the order ticked | The ticks **Picture** `image=1` and **Product count** `count=1` |
| **Subcategories** | `{acategory 30 show=children}`; several ticked `{acategory 30,40 show=children}`, one list | **Picture**, **Product count** |
| **Products** | `{acategory 31 show=products}`; All products `{acategory all show=products}` | **How many** `count=4` (a number box whose placeholder is the default, 8; up to 24), **Sort** `order=price` (**As the category's page sorts them** writes none), **Link after them** (Yes to start; No writes `link=0`), **Filters** |
| **Path** | `{acategory 31 show=path}` | None |
| **Link** | A plain link to the category's page, or with All products to the shop's page of all its products | The Link panel, **Filters** |

**Products**, **Path** and **Link** take one category: while one of them is chosen, a new tick replaces the one
before. A link to all the products is offered only where the shop has a page of them, a published menu item that lists
the products of no category (`FilterChoices::allProductsPage()`); without one the link would lead nowhere.

With one category (or All products) ticked for **Products** or **Link**, **Filters** opens the **Filters for Pads**
page: the choices a shopper has on that page, the manufacturers, **Price from**, **Price to**, **On sale**, **New**,
**Featured** and each field with its values, read from the products the page lists. What you set is written into the
products, Brembo and Price to 50 giving `{acategory 31 show=products manufacturer=3 price_max=50}`, or into the link's
address, which opens the page filtered:
`index.php?option=com_alfa&view=items&category_id=31&filter[manufacturer][]=3&filter[price_max]=50`. A shop that
shows no prices offers no price or sale to filter by. **Back to the categories** keeps what was set.

#### Manufacturers

The manufacturers list (`tmpl/manufacturers/modal.php`), published and unpublished, each with its logo. Tick a
manufacturer, or several: the bar lists them under **Selected:**, and **Show** says what to put:

| Show | Puts | Its choices |
|---|---|---|
| **Card** | `{amanufacturer 3}`; several ticked `{amanufacturer 3,5}`, in the order ticked | The ticks **Logo** (unticked, `logo=0`) and **Name** (unticked, `name=0`); with neither ticked the window puts nothing and says "tick Logo or Name" |
| **Products** | `{amanufacturer 3 show=products}`, from every category | **How many**, **Sort** (**As the shop's product lists sort them** writes none), **Link after them** (No writes `link=0`), **Filters** |
| **Link** | A plain link to the manufacturer's page, `index.php?option=com_alfa&view=manufacturer&id=3` | The Link panel. No **Filters**: the manufacturer's page reads none from its address. |

**Products** and **Link** take one manufacturer. With one ticked for **Products**, **Filters** opens the
choices of the list of its products, every one of a category's but the manufacturers: On sale and Price to 50 give
`{amanufacturer 3 show=products price_max=50 on_sale=1}`. A manufacturer that is not published can be put in, and
prints nothing until it is published.

#### Fields

The fields list (`tmpl/itemfields/modal.php`), every field, a specification's and one the customer chooses alike,
published and unpublished. Each field has **Choose**, which opens **Show** in the bar: **Name and values**
(`{afield 3}`: "Material: Wool, Cashmere"), **Values only** (`{afield 3 show=value}`: "Wool, Cashmere") or **Name
only** (`{afield 3 show=label}`: "Material").

A line at the top always says whose values these are, by the text being written:

| The text | The product line | The variable |
|---|---|---|
| A product's short description, description or own sections | "Product: this product, Brembo pads. A field here always shows the values of the product whose text it is in, so the variable names no product" ("not saved yet" on a new product) | `{afield 3}` |
| A section of the shop (**Product data** > **Sections**) | "Product: the product of each page this section is shown on", with **Choose one product instead** | `{afield 3}`, or `{afield 3 item=12}` for the product chosen, with **Back to each page's product** |
| A product chosen | "Product: Brembo pads. Every page shows its values, for example `{afield 27 item=87776}`", a variable of that product, one of its own fields with its real number, with **Change product**. A product not published for visitors adds "It is not published for visitors now, so its fields print nothing until it is." | `{afield 3 item=12}` |
| Any other text: a category's or a manufacturer's description, a Joomla article | "Product: none yet. Here a field needs a product: choose one", over the products to **Choose** from | `{afield 3 item=12}`, once a product is chosen |

Where the window knows the product, the **Values** column shows its values for each field, read by the variable's own
reader (`FieldValues::carried()`), so the column lists exactly what `{afield}` prints: for a field the product's
combinations are made of the values of its published combinations, whatever the field's kind (a colour marked as a
specification and used to build Black / S, White / M and Navy / S lists Black, White, Navy); else for a
specification's field the values the product lists, for a field the customer answers with an option the values of its
options; each once, in the language being written or the shop's default. A field it has none of reads **no value for
this product, prints nothing**, and so does every field of a product not published for visitors. Saved values only: a
value added on the product's form and not saved yet is not there. In a section of the shop, until one product is
chosen, the column reads **each page's own product**.

A section of the shop also has the **Variables** panel beside its editor, whose **A product...**, **A category...** and
**A manufacturer...** open this window on that tab (see
[The product page](./product-page.md#the-variables-panel)).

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
| `tokens/aitem_parts.php` | `div.product-parts[data-product][data-variant]`: `a.product-parts-link` (a `span` for `link=0`) holding `span.product-parts-image`, `-name`, `-sku` and `-price` as written, and `div.product-parts-buy` with the card's button | `itemId`, `variantId`, `parts` (in order, never empty), `link` (`''` for `link=0`), `name`, `sku`, `image`, `imageAlt`, `price` (HTML), `button` (HTML), `action` |
| `tokens/acategory.php` | `ul.category-cards`, each `li.category-card[data-category]` one `a.category-card-link` holding `span.category-image`, `span.category-path` (`.category-path-part` and `.category-path-sep`), then `span.category-name` with `.category-count` | `show`, `categoryIds`, `cards` (each `id`, `name`, `link`, `path`, `image`, `count`), `image`, `count` |
| `tokens/acategory_products.php` | The cards inside `.alfa-products .list-container`, then `p.products-more` with the link; the grid of `{acategory all show=products}` too | `categoryId` (0 for the whole shop), `name`, `link` (with the grid's filters and sort), `cards` (HTML, in order, never empty), `showLink` |
| `tokens/acategory_path.php` | `nav.category-trail`: each category an `a.category-path-part[data-depth]`, between `span.category-path-sep` hidden from screen readers | `categoryId`, `parts` (each `id`, `name`, `link`) |
| `tokens/amanufacturer.php` | `ul.manufacturer-cards`, each `li.manufacturer-card[data-manufacturer]` one `a.manufacturer-card-link` holding `span.manufacturer-logo` and `span.manufacturer-name` | `manufacturerIds`, `cards` (each `id`, `name`, `link`, `logo`), `logo`, `name` |
| `tokens/amanufacturer_products.php` | As `acategory_products.php` | `manufacturerId`, `name`, `link`, `cards`, `showLink` |

The product card itself is the listing's, so a template's override of `items/default_item.php` changes it in a text
too. The cards and the grids sit under the root `.alfa-products`, which the shop's list, product and general
stylesheets style as they style the shop's own pages. The separator of a path is the language string
`COM_ALFA_VARIABLE_CATEGORY_PATH_SEPARATOR` (`&rsaquo;` as shipped, a character or an HTML entity), the number of a
card `COM_ALFA_VARIABLE_CATEGORY_COUNT` (`(%d)`).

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

#### The variables' stylesheet

The category cards, the paths, a product's parts and the manufacturer cards bring one small stylesheet, the web asset
`com_alfa.variables` (`media/css/site/variables.css`, which depends on `com_alfa.tokens`). It is put on a page once,
and only when the page draws one of them.

| Class | What it lays out |
|---|---|
| `ul.category-cards`, `.category-card`, `.category-card-link` | The categories as cards: as many columns as fit, each at least 12rem wide, one column on a phone; the whole card is its link, the picture, the categories above it, then its name |
| `.category-image`, `.category-name`, `.category-count` | A category card's picture, name and number of products |
| `nav.category-trail`, `span.category-path`, `.category-path-part`, `.category-path-sep` | A path, its own (`{acategory 31 show=path}`) or above a card's name: the parts on one line that wraps between them, the separator dimmed |
| `div.product-parts`, `.product-parts-link`, `.product-parts-image`, `.product-parts-name`, `.product-parts-sku`, `.product-parts-price`, `.product-parts-buy` | A product's parts: the link's parts side by side, wrapping, with the button after them. Inside the link only the name takes the link's colour, as a card's name does; the SKU and every line of the price keep the text's colour. |
| `ul.manufacturer-cards`, `.manufacturer-card`, `.manufacturer-card-link`, `.manufacturer-logo`, `.manufacturer-name` | The manufacturers as cards: as many columns as fit, each at least 10rem wide; the logo held to 4rem high |

It sets layout, spacing and a light border only: the colours and the fonts are the template's, read through. Every
rule sits under `:where()`, so a template's own rule wins without `!important`. A template replaces the whole file by
Joomla's media override: its own `css/com_alfa/site/variables.min.css` (and `variables.css`, read with Debug System
on), in `media/templates/site/<template>/` for a template of Joomla 4 and later, in `templates/<template>/` for an older
one. The shop's item and stepper stylesheets (`item.css`, `stepper.css`) take `.product-parts` into their scope, beside
`.alfa-products`, so a price and a button in parts look as they do on a card.

### Variables in your own extension's text

Run Joomla's content plugins on the text, as Joomla's own modules do:
`HTMLHelper::_('content.prepare', $text, '', 'mod_example.content')`. The system plugin draws the variables in any
context; a field or a detail there needs `item=`.

## What happens next

Nothing is stored: a variable is drawn each time its text is shown, from the shop as it is then. A text keeps the
variables as written, in the language tables of its record. A link the window put is the text's own `<a href>`, kept
as written and routed when shown.

## What can go wrong

| What you see | The usual cause |
|---|---|
| A variable shows as typed | **System - Alfa Commerce Sync** is disabled, the text does not run Joomla's content plugins, or it is not one of the seven names (`{afeild 3}` and the names of earlier builds included) |
| `{afield 3}` prints nothing in an article | A field outside a product's page needs `item=` |
| `{afield 3}` prints nothing on a product | The product has no value of field 3 (the window's **Fields** tab says "no value for this product, prints nothing"), or the number is not the field's (the **Fields** list shows the ID) |
| A card, parts or a grid is missing | The visitor cannot see the product or the category, the text names more than its display limits, or the page is not a page of the site (a feed, the search index) |
| `{acategory 31 count=4}` prints nothing | `count=` with a number, `order=`, `link=` and the filters belong to `show=products`: `{acategory 31 show=products count=4}`. On the cards `count=1` adds the number of products. |
| `{amanufacturer 3}` prints nothing | The manufacturer is not published |
| `{aitem 12 show=name,cart}` prints nothing | The parts are `image`, `name`, `sku`, `price` and `button` |
| The link under a grid opens the whole category | The grid has no filter and its category's own order; with filters or a sort the link carries them |
| The payment block is not in the buy box | A section of the shop shown on the product holds `{apayment}` with no method's number and no `show=`: the block moves there. `{apayment show=label}` and `{apayment 2}` leave it in the buy box |
| The editor has no **Alfa Commerce** button | The user may open none of the window's lists, or the editor's field hides `alfacommerce` |
| The window has no **Fields** tab | The editor is not one of a product, a section, a category, a manufacturer or an article, or the user may not open the **Fields** list |
| The window offers no Link to All products | The shop has no published menu item of all its products |
