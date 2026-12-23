---
sidebar_position: 10
title: The product listing
description: What the storefront's product list shows and how it is set, from the Products menu item and its preset filters to the sort, the page sizes, the filter bar, subcategories, search, a customer whose prices are being prepared, the results brought into view and the cards.
---

# The product listing

<AlfaVersion verified="3.0.0" />

## What it does

The product listing is the storefront's list of products (the site view `items`): the products of one category, of
the whole catalogue or of a search, narrowed by filters, in pages of cards. Its model, the site
`Alfa\Component\Alfa\Site\Model\ItemsModel`, is the one reader of the catalogue's lists: the filters module, the
catalogue module, the search module and the REST API's catalogue read their products through it, with the
same visibility (published, within the publish window, the visitor's access, the stock rule, the categories as
[Products of an unpublished category](#products-of-an-unpublished-category) says) and the same filters.

## When it is used

- A menu item of the type **Products** (Alfa Commerce) is a product list. With a **Category** set, it is that category's
  listing (the category's own address, breadcrumbs and layouts); without one, the whole catalogue.
- A category's address, a module's View all link, the filters module's results button, and the search field of the
  listing or of the search module open it.

A category's page opens to a visitor only when the category and every category above it are published and allowed to
the visitor's access levels, the rule its cards in a text follow (`CategoryAncestry::pageOpens()`). Any other category,
one that is not published, one under a parent that is not, one restricted to other access levels, and one that does
not exist, answers 404 with Joomla's "Category not found", as Joomla's own category page does. Whoever may edit
categories also opens a category that is unpublished or under an unpublished one, as with unpublished products and
manufacturers; an archived or trashed category opens to nobody, and the visitor's access still decides. Whether the
products of such a category still show elsewhere is the setting below,
[Products of an unpublished category](#products-of-an-unpublished-category).

## What you must provide

### The Products menu item

| Tab | What it sets |
|---|---|
| **Details** | **Category**: the category the page is, or none for the whole catalogue |
| **Display Options** | **Show Filters on Product Lists**, **Field filters in the panel**, **Collapse Filter Options When Filtered**, **Hide Subcategories When Filtered**, **Show Category Title**, **Show Category Description**, **Include Subcategories**, the image placeholders, **Items per Page**, **Page Sizes** and **Default Sort**. Each takes the Options' value until set (Use Global) |
| **Preset Filters** | The filters the page opens with (below) |
| **Layouts** | The page's layout and the cards' sub-templates |

### Preset filters

The **Preset Filters** tab holds the listing's own filter form, so every filter the listing has can be preset:
**Search**, **Category**, **Manufacturer**, **Labels**, **Discount**, **Price from**, **Price to**, **Availability**,
**Sale items**, **New arrivals**, **Featured items** (**Featured only**), **Min saving** and **Min discount %**. The
item fields' filters are not presets. A preset is where the page starts: the visitor lands with it applied and may
change or clear it, and the address bar follows their choices. It applies to a request that carries no filter of its
own; a request with filters is the whole state.

- The menu item's **Category** and the **Category** preset are one or the other: while the menu item has a Category,
  the preset is hidden behind a note, and the Category owns that filter. One category chosen as a preset, with no
  Category set, shows a hint that it belongs in the Category field.
- **Discount** lists the published discount rules. The page lists the products whose price for the visitor comes
  from one of the chosen rules now, as the price index recorded it: a product whose own sale stands in for the rules
  is not listed, nor one a rule reaches by its scope without pricing it. When the rules end, the list is empty. A rule
  the preset holds that is not published shows as its name with "(not published)". A preset lists its rules' products
  whatever the rule's **In the shop's filters** switch and the Options' **Discount filter** say: those decide only
  what the shop's filters show (see [The filter bar](#the-filter-bar)).
- **Labels** lists the labels that are published, within their dates, with **Offered as a filter** on: the page lists
  the products that carry any of the chosen labels (see [Labels](labels.md)).
- **New arrivals** keeps the products the shop counts as new: each product's own New label choice, else the shop's
  days of **Options**, **General**, **Products**. With no days, it keeps the products set to always new.
- **Featured items**, **Featured only**, keeps the featured products (the star of the Products list).

A link can say the same: `index.php?option=com_alfa&view=items&filter[discount][]=14`, `filter[label][]=3`,
`filter[new]=1`, `filter[featured]=1`. The View all link of a tab of the catalogue module carries the
filters of its tab this way, `filter[featured]=1` for a tab set to **Only featured** (see
[The catalogue module](../modules/catalog.md)).

### Sort and page size

Three settings decide what an untouched listing shows, each set in three places: a category's **List Options** (on
the category's own screen), the Products menu item's **Display Options**, and **Options**, **General**, **List
Options**. The most specific one set wins: the category, then the menu item, then the Options.

| Setting | What it does | In the Options |
|---|---|---|
| **Products per Page** | How many products a page shows before the next page; any number, 0 shows every product | 25 |
| **Page Sizes** | The sizes the shopper may pick, comma separated (`12,24,48`); a 0 adds "All". Empty: Joomla's standard sizes, 5, 10, 15, 20, 25, 30, 50, 100, 200 and 500 | Empty |
| **Default Sort** | The order of a list whose shopper chose none | Newest first |

The page takes only a page size its dropdown offers: a `list[limit]` asked in the address that is not among the
sizes is dropped and the default applies, so no address can ask one page for the whole catalogue. "All" can be asked
only where a 0 is among the sizes. A default that is not among the sizes is still offered in the dropdown, so the
dropdown shows what the page shows.

The sort list is the shopper's own: **Custom order (A-Z)**, **Custom order (Z-A)**, **Featured first**,
**Name (A-Z)**, **Name (Z-A)**, **Newest last**, **Newest first**, **SKU (A-Z)**, **SKU (Z-A)**, **Stock (low
first)**, **Stock (high first)**, **Price (low to high)**, **Price (high to low)**, **Biggest saving first** and
**Highest discount % first**. **Default Sort** offers the same list at every tier, so a shop's default is always a
sort the shopper could pick. **Featured first** lists the featured products, then the others, each the newest first.
In a shop that shows its catalogue only, the sorts by price and by saving are not offered, and one asked for falls
back to the default order.

### Products of an unpublished category

**Options** > **General** > **Catalog** > **Products of an unpublished category** says whether a product shows when
its categories are not shown:

| Choice | What a visitor sees |
|---|---|
| **Hidden** (the default) | A product shows only when at least one of its categories is shown to the visitor: published, inside published categories, and not kept for other customers or user groups. A product in no category shows as before. |
| **Shown** | An unpublished category is left out of its own page, the menus and the breadcrumb only. Its products show by their own state. |

**Hidden** is the default for a new shop and for a shop updated from 2.2 alike: no installation and no update writes
the setting, and a shop whose Options do not hold it is **Hidden** (`CatalogAccessPolicy::categoriesHideProducts()`).

For example, the category Christmas 2025 is unpublished and a mug is only in it. With **Hidden**, the mug is hidden
everywhere: its own page, the products lists, the search and the modules, and a mug already in a cart shows there as
no longer available. With **Shown**, the mug still has its own page and still shows in the search and in the lists. A
mug that is also in the published category Mugs shows either way, and its link and breadcrumb go through Mugs.

With **Hidden**:

- Every reader of the catalogue follows it, since it is part of `CatalogAccessPolicy::applyToItems()`: this listing,
  the search, the modules, the REST API's catalogue reads (`v1/alfa/catalog/items`) and the product page.
- The product's page answers 404 to visitors. Whoever may edit products (**Products: Edit**) still opens it, as he opens
  a product that is not published: the categories' states are not asked for him, his access to them still is.
- A cart already holding the product keeps its line, unavailable, with the sentence of an unpublished product's line:
  the shopper can remove it, and the checkout refuses it by name.
- **Try on a product**, on a section of the shop, says the visitor cannot open the product's page: "None of the
  product's categories is shown to this visitor: each is unpublished, inside an unpublished category, or only for
  other customers or user groups, and Options > General > Catalog > Products of an unpublished category is Hidden."

With either choice:

- A product's link and its page's breadcrumb go through a category the visitor is shown, never through an unpublished
  one (`CategoryAncestry::linkCategory()`): the category of the list it is drawn in, or of the address its page was
  opened at, when that one is shown; else its main category when that one is shown; else the first of its categories
  that is, by their numbers; else none, and the link names no category. The product page's canonical address takes its
  main category when it is shown, else the first that is.
- Publishing, unpublishing or moving a category announces `onCatalogVisibilityChanged`, whose affected items are every
  product filed under it or under a category below it, so an engine that keeps a copy of the catalogue refreshes them
  (see [Search engine plugins](../plugins/search-plugins.md#oncatalogvisibilitychanged)).
- The choice is part of the key of the catalogue's stored pages: changing it in the Options drops the pages stored for
  guests and tells those engines that every category changed.

The update to 3.0.0 says once how many products are now hidden, for example "Alfa Commerce 3.0.0: 3 products are now
hidden because all their categories are unpublished, or inside an unpublished category. To show them, Options >
General > Catalog > Products of an unpublished category > Shown.", and nothing when there are none (see
[Installation](../getting-started/installation.md)).

## What happens next

### The filter bar

The listing's own filter bar shows where **Show Filters on Product Lists** says (No in the Options until set). It holds
the search field, the sort and the page size, and under **Filter Options** the filters. **Field filters in the
panel** takes the item fields' filters out of the bar, for a page where the filters module shows them; it does not
change the module. **Collapse Filter Options When Filtered** (Yes until set) keeps that section closed while the list
is filtered, until the visitor opens it.

The bar offers no list of discount rules and no featured filter of its own. While the list is narrowed to the featured
products it shows **Featured items**, and while it is narrowed by discount rules (a preset, a link) it shows
**Discount** with those rules alone, when it may show every one of them: **Options**, **General**, **Catalog**,
**Discount filter** is **Show**, and each rule is set to **In the shop's filters**. The visitor sees what narrows the
list and may take it off, and sending the bar keeps it. Otherwise the bar carries the rules unseen, as a hidden field,
so sending it still keeps the list the menu item made. An override of the bar's filters
(`html/layouts/com_alfa/joomla/searchtools/default/filters.php`) draws a field whose `$field->hidden` is true as its
input alone, with no wrapper and no label, as the shipped layout does. In a shop that shows its catalogue only, the bar
has no price, sale, saving or discount filter.

### The total and the pages

The list's total is counted by the database, one `COUNT(DISTINCT a.id)` over the list's own joins and conditions, so
the pagination, the results counter and the list always agree. The count is kept for the request by its statement and
values: the filters module on the same page is answered with it and does not count again. The results region (the
pagination and the list, `[data-results]`) is named by the counter in Joomla's words, "1 - 25 / 120 items", or "No
Matching Results".

### Subcategories

A category's listing shows the products of its subcategories, at any depth, when **Include Subcategories** says so
(Yes in **Options**, **General**, **Catalog** until set; a menu item can set its own). A display depth, such as the
filters module's **Subcategory Depth**, only trims what a module shows of the tree.

Above the products a strip shows the categories inside the listed category (on the whole catalogue, the shop's main
categories). A subcategory's link carries the sort and the page size and no filter, so with **Hide Subcategories When
Filtered** (Yes until set) the strip goes as soon as the visitor applies a filter. The price, **Sale items**, **Min
saving**, **Min discount %** and the **Discount** rule filter do not count, nor do the sort and the page size: they
narrow the same category. A preset filter is the page's own, not the visitor's: a preset landing keeps its strip.

### Search

The listing's search field (its placeholder reads **Search**) and the search module's both search the listing. A
search reads the shop's catalogue through the installed search engine when one is chosen and ready, else through the
shop's own word index: published products holding every word searched, each matched from the start of a word, the
best matches first (see [Search engine plugins](../plugins/search-plugins.md)). A search shorter than 2 characters is
no search, and the list shows every product. Unless the shopper chose a sort, the results come in the search's order;
a changed search starts again at its first page, in that order.

A search reads at most 1000 matching products (`ItemsModel::SEARCH_CANDIDATE_LIMIT`), a bound of one request. When
more products match than one search reads, the list holds the first 1000 the search found, its best matches, and says
so inside the results region, and in the region's name: "More products match this search than one search lists: the
first 1000 are shown. Add a word to narrow it." The suggestions under the field read 200 at most, and never claim a
count.

While the shop's word index does not hold every product yet (its first build after an update, products changed and
waiting for their words, a content language just published), a search reads the waiting products directly, 500 at
most. When more are waiting, the list says "The shop is preparing its search: some products may be missing from these
results for now." Such a page is kept out of Joomla's page cache.

The search words are not carried when the visitor switches language (see
[Multilingual and Translations](../architecture/multilingual.md)).

### Your prices are being prepared

A customer whose own prices are not in the price index yet (a user group's prices new to the shop, prepared in
the background: see [Pricing](pricing.md#the-stored-price-index)) is never filtered or sorted by another visitor's
prices. Until theirs are ready:

- a filter by price, **Sale items**, a saving minimum or a discount rule lists no products;
- a sort by price or by saving falls back to the default order, or to the newest first when the default is itself
  such a sort;
- the page says so above the results: "Your prices are being prepared for this list. Until they are ready, it is not
  sorted by price, and a filter by price or by discount shows no products. The prices on the products are already
  yours."

The cards show the customer's own prices throughout, priced as each page is drawn. A list with no price filter or
sort says nothing. Such a page is kept out of Joomla's page cache. The filters module draws no price slider and no
Discount section meanwhile, and the catalogue module's tabs follow the same rule without a word. While the price
index is built after an update, every visitor reads the index from before it, and none of this applies.

### The results brought into view

After a filter or a page change, the list is brought under the page's header, unless its top is in view already:
below the header and no lower than 40% of the window's height. With the filters in a column beside the products, most
live filtering leaves it there, and nothing moves.

- **When**: after the filters module swaps the results in, and when a page opens with a filter sent or on a page after
  the first (the server marks it with `data-results-reveal`). Such a page is revealed once its layout is final (the
  window's load), and its results region takes the focus, so a screen reader says the counter. A page reached by a
  reload or the back button keeps the scroll the browser restores. A menu item's preset filters are the page itself,
  and reveal nothing.
- **How**: one movement, eased, of 200 to 450 ms by distance; at once for a visitor who asked for reduced motion. The
  header is measured on every frame of the movement, so a header that folds a band away as the page goes down, hides
  whole, comes back as it goes up, or is made fixed by a script past a point, is followed while it moves, and the
  movement ends right under what stays of it, with no jump after it. Past its time it keeps following the header until
  the header has held still for 200 ms, a second at most. A wheel, a touch or a key stops it at once.
- **A template's header**: a template can state its header's height with the custom property
  `--alfa-scroll-offset`; nothing is measured then, and the results region's `scroll-margin-top` takes it. Otherwise
  `Alfa.headerOffset()` (`media/com_alfa/js/site/header-offset.js`) measures the sticky and fixed elements at the
  window's top, leaving out any taller than half the window (a cookie wall, an open menu) and any off the screen. The
  cart page brings its customer details box (`.cart-user-info`) under the header with the same measure.

After a swap the keyboard stays on the control the shopper is on, and the filters module's status line says the new
count (see [The filters module](../modules/filters.md)).

### The cards

- **Images**: every card image is named for image search and for a browser that cannot draw it: its own description,
  else the product's name (else its SKU, else "Item" and its id). The first four cards' images of a page load at once,
  the first before every other image of the page, and the others lazily.
- **The other images of the storefront** are named the same way, by the image's own description, else the record's
  name: the category images of the subcategory strip, the logos of the manufacturers list and a manufacturer page's
  logo. A choice field's image cards are named by the value's name. Where that name is already the text of the link
  or the choice (a category in the strip, a choice card), the image stays out of the accessibility tree
  (`aria-hidden="true"`), so a screen reader says the name once. A logo of the manufacturers list is its link's only
  content, so its name is the link's name.
- **Labels** stand on the cards where each label's card position says (see [Labels](labels.md)).
- **A card's image slider** (**Product List Card Images** set to its slider sub-template, showing as many images as
  **Images in the Card Slider** of the product, its category, the menu item or the Options says): a sideways scrolling
  row that stops on each image. A touch swipe and a trackpad swipe are the browser's own scroll; a mouse drag moves
  the row too and settles on the nearest image, and never opens the product nor starts the browser's own drag of the
  image. Its arrows and dots are buttons the card draws. The sliders bind themselves again after a filter swaps the
  results and after a card is drawn again.
- **One arrow for the shop's sliders**: the card's image slider and the product page's gallery draw the same arrow,
  `.slider-arrow` with `.slider-arrow-prev` or `.slider-arrow-next`: a plain chevron button, rectangular, its corners
  the storefront's `--alfa-radius`, no circle and no shadow, on the surface colour. At the end of the row it stays in
  the tab order, dimmed (`aria-disabled="true"`). The gallery's lightbox takes the same look (`glightbox-storefront`).
  The product's gallery and the catalogue module's sliders move by a trackpad swipe too (see
  [The product page](product-page.md)).

### The Manufacturers menu item

A menu item of the type **Manufacturers** lists the shop's manufacturers. Its **Display Options** hold **Only
featured** (No by default): the page then lists the featured manufacturers alone (the star of the Manufacturers
list), and its search and pages narrow them further. No address sets it.

A manufacturer's own page answers 404 when the manufacturer is not published or does not exist, as a product's page
does for a product that is not published. A user who may edit manufacturers also opens an unpublished one, as the
Manufacturers list shows it to him; an archived or trashed one answers 404 to him too.

### The breadcrumb trail

Joomla starts a page's breadcrumb trail with the page's menu item and the menu items above it. A shop page goes on
from there, by what that menu item shows, not by its title:

| The page | What it adds to the trail |
|---|---|
| A category's listing | The categories below the menu item's own category, down to the listed one. Under a menu item of the category Plugins, the listing of Plugins, Migration adds Migration; under a menu item of Migration it adds nothing. |
| A product's page | The same categories, down to the one the product's link goes through (see [Products of an unpublished category](#products-of-an-unpublished-category)), then the product. On a menu item of that very product it adds nothing. |
| The list of manufacturers | Nothing on a **Manufacturers** menu item; the list's name elsewhere |
| A manufacturer's page | Nothing on a menu item of that manufacturer; the manufacturer alone under a **Manufacturers** menu item; the list's name and the manufacturer elsewhere |
| A blank page | Nothing on its own menu item |

Under any other menu item (a **Products** menu item with no category, one of a category that is not above the listed
one, another kind of page, the home page) a category's listing and a product's page add the whole path of categories
from the top, as Joomla's own articles do. A menu item may be titled in any words: the trail never looks at a title,
so a menu item "Migration tools" of the category Migration is that category's part of the trail. The same trail is the
one given to search engines (see [The product page](product-page.md)).

For a developer: the rule is `HtmlView::menuShows()` and `HtmlView::addToTrail()` in `site/src/View/HtmlView.php`,
which the site views share.

### The search module

The search module (`mod_alfa_search`) sends its words to the shop's listing of the whole catalogue, and shows what they
find under its box while the shopper types. Its settings, its list and its layouts are on
[The search module](../modules/search.md).

## For a template override

### The forms that open a list

Three forms of the storefront open a list with what the visitor chose, and are sent by GET: the filter bar above the
products and the manufacturers, the filters module's panel and the search module's box. A browser drops the query of
the address such a form opens and sends the form's own fields in its place. With Joomla's **Search Engine Friendly
URLs** (Global Configuration) off, that query is what names the page, so the form sends it as hidden fields.
`GetForm::addressFields()` gives them ready to print, and nothing when the address has no query. An override of the
form's layout prints them inside the form:

```php
<?php use Alfa\Component\Alfa\Site\Helper\GetForm; ?>

<form method="get" action="<?php echo htmlspecialchars($address, ENT_QUOTES, 'UTF-8'); ?>">
    <?php echo GetForm::addressFields($address); ?>
```

Without them, sending the form on a shop with friendly URLs off opens the site's home page, and what the visitor typed
or ticked is lost. The address is the one the form opens, with plain ampersands (`Route::_()` with `false`):

| The form | Its override, in the template | The address |
|---|---|---|
| The filter bar (`site/layouts/list/filter_form.php`) | `html/layouts/com_alfa/list/filter_form.php` | `$view->getModel()->getAddress()`, the list's own address |
| The filters module's panel | `html/mod_alfa_filters/default.php` | `$formAction`, built in the layout |
| The search module's box | `html/mod_alfa_search/default.php` | `$formAction`, which the module gives to the layout |

The filter bar takes the list's address and not the page's (`Uri::getInstance()`): the filters module draws the list
again in a request of its own, whose address carries `tmpl=component`, and a bar that sent that field would open the
list without the site's template.

## What can go wrong

| What you see | Why |
|---|---|
| Sending the filter bar opens the home page | Joomla's **Search Engine Friendly URLs** is off, and a template override of the bar does not print the address's fields (see [The forms that open a list](#the-forms-that-open-a-list)). |
| A category's page answers 404 | The category, or one above it, is not published, or is for other access levels. Staff who may edit categories still open an unpublished one. |
| A published product is missing from the lists and its page answers 404 | Each of its categories is unpublished, inside an unpublished category, or for other customers or user groups, and **Products of an unpublished category** is **Hidden**. Publish one of them, add the product to a category that is shown, or choose **Shown**. Staff who may edit products still open its page. |
| A page size asked in the address is ignored | It is not among the **Page Sizes** the page offers. |
| A list narrowed by a discount rule is empty | The rule prices no product for this visitor now (it ended, or every product it reaches has a sale of its own), or the visitor's own prices are being prepared, or the shop shows its catalogue only. |
| A list sorted by price is not in price order, with a note above it | The visitor's own prices are being prepared. |
| A list narrowed by a discount rule shows no **Discount** in its bar | The Options' **Discount filter** is **Hide**, or one of its rules is not set to **In the shop's filters**: the bar carries the rules unseen and the list stays narrowed. A template's override of the bar's filters draws such a field as its input alone. |
| The subcategory strip disappears | The visitor applied a filter that replaces the category, with **Hide Subcategories When Filtered** on. |
| A search shows fewer products than match | More than 1000 products match; the note in the results says so. Add a word. |
| A search says the shop is preparing its search | The word index is still being built, or many products wait for their words. |
| The list jumps under a header that folds and then moves again | The template's header changes in a way no sticky or fixed element shows. Set `--alfa-scroll-offset` in the template. |

## Not documented yet

- The **Layouts** tab: the page's layout and the sub-templates of the cards and the subcategory strip.
- The page's canonical address, and the robots rule of a filtered or sorted page.
- How a Products menu item whose preset filters a visitor matches by hand becomes the owner of that address.
- The cards' parts, the buy form on a card and the card's reload after a variant change.
