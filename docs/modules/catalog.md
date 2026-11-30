---
sidebar_position: 3
title: The catalogue module
description: The catalogue module's tabs of products, categories or manufacturers as a grid, a slider or a list, what each kind offers, what the page loads for it, how it is cached, and what a template can override.
---

# The catalogue module

<AlfaVersion verified="2.3.0" />

## What it does

The catalogue module (`mod_alfa_catalog`, **Alfa Catalog**, shipped with Alfa Commerce) shows products, categories or
manufacturers anywhere on the site. The module is its tabs: each tab is one listing of one kind with its own
selection, order and size, shown as a **grid** of cards, a **slider** of cards or a plain **list**. One tab shows
alone; two or more show as a tab strip, in their order. Each kind has its own card and its own list row:

| Kind | Its card | Its list |
|---|---|---|
| Products | The product's image, name and labels, its buy form, price and stock line: it buys as the shop's own cards do | One row per product: its small image, its name with the labels whose card position is beside the title under it, and its price. No buy form: the row leads to the product's page |
| Categories | The category's image, name, and when asked the start of its description and how many products it holds | A navigation tree of the categories inside a category, or a flat list of chosen categories |
| Manufacturers | The logo, the name or both, and when asked how many products it has | One row per manufacturer: its name, its small logo when asked, its count |

What a card or a row shows is read through the shop's own models, as the shop's pages read it: published records the
visitor may see, names in the page's language, live prices and stock. Labels on a product's card and row are the
labels the product shows on the shop's cards (see [Labels](../services/labels.md)).

## When it is used

Place it in any template position, on any page (Content, Site Modules, New, **Alfa Catalog**): a showcase of new
arrivals on the home page, the best sellers of a category beside its listing, a slider of brands, a category tree in
a sidebar. The items (`mod_alfa_items`), categories (`mod_alfa_categories`) and manufacturers
(`mod_alfa_manufacturers`) modules ship beside it, and each of them shows what one kind of this module shows, its
**Only featured** included; see
[Using it in place of the other three modules](#using-it-in-place-of-the-other-three-modules).

## What you must provide

### The Module tab

- **Title per language**: one box per language of the site, each holding the module's title in that language. A
  language left empty shows the module's **Title**, which stays the module's name in the list of modules. Every Alfa
  module has this field: cart, catalogue, categories, filters, items, manufacturers and search.
- **Tabs**: one row per tab, from 1 to 12 rows, in display order. A row is set as below.

### A tab

Every tab has:

- **Label**: the tab's title in each language. A language left empty names the tab after what it shows: its
  categories' names, the parent category of a categories tab, else the name of its source (**Items**, **On sale**,
  **New arrivals**, **Best sellers**, **Recently viewed**) or of its kind; a products tab of the whole catalogue with
  **Only featured** on is named **Featured**. A language key is translated, and a label kept as one text stands for
  every language.
- **Show**: **Products**, **Categories** or **Manufacturers**. The settings below it change with the choice.
- **View all link**: a link under the tab (see [The View all link](#the-view-all-link)).
- **Card settings**: what the tab sets for itself of the module's **Style** tab, on every screen and again for
  **Tablet** and **Mobile**. The first of them is **Show as**: **Grid**, **Slider** or **List**, the same on every
  screen.

A products tab:

| Setting | What it does | Default |
|---|---|---|
| **Which products** | **Items** (the catalogue, or the chosen categories), **On sale** (only the products the visitor sees a sale on), **New arrivals** (only the products the shop counts as new: **Options**, **General**, **Products**), **Best sellers**, **Recently viewed** | Items |
| **Only featured** | Only the featured products (the star of the Items list, the product's **Featured** switch), whatever the source: the featured ones on sale, the featured best sellers | No |
| **Categories** | None: the whole catalogue. One: that category's listing. Several: the products of all of them. A category's subcategories follow **Include Subcategories** (**Options**, **General**, **Catalog**). A chosen category the visitor may not see is left out, and a tab whose chosen categories are all hidden from the visitor is not shown | None |
| **Manufacturers** | Only the products of these manufacturers | None |
| **Labels** | Only the products that carry one of these labels | None |
| **One tab for each** | **Chosen category**, **Chosen manufacturer** or **Chosen label** makes one tab of this row for each category, manufacturer or label chosen above that the visitor is shown, named after it and showing its products, with this row's source, order and number. With nothing chosen the row stays one tab | No, one tab |
| **Order** | **Newest first**, **Oldest first**, **Custom order (first to last)**, **Custom order (last to first)**, **Name (A-Z)**, **Name (Z-A)**, **Price (low to high)**, **Price (high to low)**, **Biggest saving first**, **Highest discount % first**. It orders Items, On sale and New arrivals; Best sellers and Recently viewed keep their own ranking | Newest first |
| **Number of products** | How many products the tab shows, from 1 to 60 | 8 |

A categories tab:

| Setting | What it does | Default |
|---|---|---|
| **Which categories** | **Inside a category** (the categories inside **Start from**), or **Chosen categories** | Inside a category |
| **Start from** | The category whose categories are shown; **Top level** shows the shop's main categories | Top level |
| **Categories** | The chosen categories | |
| **Only featured** | Only the featured categories (the star of the Categories list), inside the category or among the chosen ones. A tree lists the featured ones at its first level, each with all the categories inside it | No |
| **Order** | **As in the Categories list**, or **Name** | As in the Categories list |
| **How many** | How many categories to show; 0 shows them all. In a tree it counts the first level only; the levels below show all of theirs | 0 |
| **Number of products** | With each category, how many products it holds, its subcategories included; a product in several subcategories counts once | No |
| **Description** | On a card (grid and slider), the start of the category's description: plain text with the content plugins' tokens taken out, up to 160 characters, cut at a word | No |
| **Levels (list)** | For a list of the categories inside a category: how many levels the tree shows, from 1 to 10 | 1 |
| **Open (list)** | For the same list: which categories show the ones inside them, **The visitor's category** (only the ones leading to it) or **All** | The visitor's category |

A manufacturers tab:

| Setting | What it does | Default |
|---|---|---|
| **Manufacturers** | The manufacturers to show; empty shows every manufacturer the shop shows | Every manufacturer |
| **Only featured** | Only the featured manufacturers (the star of the Manufacturers list), of every manufacturer or of the chosen ones | No |
| **Each shows** | **Logo and name**, **Logo** or **Name**. A manufacturer without a logo shows its name | Logo and name |
| **Link to** | **Its products** (the shop's products of that manufacturer) or **Its page** | Its products |
| **Order** | **Name**, or **As in the Manufacturers list** | Name |
| **How many** | The most manufacturers to show; 0 shows them all | 0 |
| **Number of products** | With each manufacturer, how many of the shop's products it has | No |

### The Style and Advanced tabs

The **Style** tab sets what every tab takes unless it sets its own: **Grid, slider or list, and cards**, on every
screen and again for **Tablet** and **Mobile**, and the **Colours**. Each colour is a custom property of the module
with a dark twin, and an empty one follows the storefront's palette:

| Setting | Custom property | What it colours |
|---|---|---|
| **Background** | `--mod-alfa-catalog-surface` | The ground of the slider's arrows |
| **Text** | `--mod-alfa-catalog-surface-color` | Writing inside the module; empty follows the page's text colour |
| **Secondary text** | `--mod-alfa-catalog-muted` | Text that recedes: the empty tab's message |
| **Lines and borders** | `--mod-alfa-catalog-hairline` | The line under the tabs, the outline of the slider's arrows |
| **Accent** | `--mod-alfa-catalog-accent` | The active tab, the arrows, the active dot, the View all link |

The **Advanced** tab holds **Best sellers period (days)** (90; 0 counts every sale ever made), **Refresh the
best-sellers ranking every (minutes)** (60; 0 ranks again on every page view), **Layout**, **Module Class**,
**Custom CSS** (added to the page after the module's own styles, so it wins), **Custom JavaScript** (added with the
module, without script tags), **Caching** and **Cache Time** (900 seconds).

The grid and the slider take these numbers, on every screen and per screen:

| Setting | For | Bounds | Until set |
|---|---|---|---|
| **Columns** | A grid | 1 to 8 | 4; on tablets (up to 1023 px) 2, on phones (up to 767 px) 1, whatever wider screens show |
| **Gap (px)** | A grid | 0 to 64 | 16 |
| **Cards per view** | A slider | 1 to 8 | 3; up to 1023 px 2, below 768 px 1 |
| **Space between slides (px)** | A slider | 0 to 64 | 16 |
| **Autoplay (seconds)** | A slider | 0 to 60 | 0 (off) |
| **Loop**, **Arrows**, **Dots** | A slider | On or off | Loop off, arrows on, dots off |

The cards' own look (Card style, image position and fit, padding, name lines, weight and size, border, corners and
shadows) is set in the same editor.

## What happens next

### The tabs and when they are read

With one tab, the module draws it. With several, the first tab that has something to show is drawn with the page,
and the others are read when the visitor opens them: a strip of tabs never reads what nobody looks at. A list of
categories is the exception and is always drawn with the page, since only the page's own request names the visitor's
category. A tab found empty on the way is left out, so no tab opens on nothing; a tab read later that turns out empty
says **Nothing to show.** A module with nothing to show draws nothing and loads nothing.

A tab read later comes from the module's own address:

```text
index.php?option=com_ajax&module=alfa_catalog&method=getTab&format=json&module_id=<module id>&tab=<tab key>
```

It answers only for a published module of the site, within its publish dates, whose access level the visitor has, so
a tab shows only what the page itself would. While it loads, the panel keeps the height of the panel it replaces.
The tab strip is a keyboard tab list: the Left and Right arrows move between tabs.

### Products

- **Best sellers** are the units sold in the period of **Best sellers period (days)**, counted from when each order
  was placed. A cancelled order never counts, nor does a trashed one; a product with no sale in the period is not a
  best seller. The ranking is made after the tab's filters, among the products the shop's listing shows the visitor
  under the tab's category, manufacturers, labels and **Only featured**, so a tab holds its number of best sellers
  whenever that many of its products have sold. Equal sales rank the newer product first. The ranking is kept for the
  minutes of **Refresh the best-sellers ranking every**, one ranking per tab's period, number and filters and per
  kind of visitor (who may see which products, and the shop's stock settings), in Joomla's cache whether or not
  Joomla's own caching is on; the ranked products are read as the tab's other products are (see
  [The cache](#the-cache)). A kept ranking that names a product the listing does not show (sold out, unpublished) is
  made again at once.
- **Recently viewed** are the visitor's own recently viewed products, the most recent first, without the product on
  the page, narrowed by the tab's filters. They are never kept in the module's cache, and a page that shows them is
  kept out of Joomla's page cache.
- A product card is the shop's card in the module's own markup: it buys exactly as the shop's cards do, and a variant
  or an option chosen on it draws the card again from the module's card address. Its image is the product's
  thumbnail, loaded lazily, named by its own description, else the product's name.

### Categories

A tree is read a level at a time: one statement per level drawn, the first level, then the categories inside the ones
that are open, down to **Levels (list)**. Below the first level only the open categories are read, so a tree with
only the visitor's branch open reads, at each level, the categories inside one category. The visitor's category (the
category of a listing, or of a product reached through one) is marked `aria-current="page"`, and the categories on its
branch, it included, carry `data-state="open"`. The tree sits in a navigation landmark named after the module's title,
else after the tab's label. The operator's number is the limit: **How many** shows as many categories as it says, and
all of them at 0.

### The View all link

With **View all link** on, a link **View all** follows the tab:

| Tab | Where View all leads |
|---|---|
| Products of one category | That category's page |
| Products of several categories | The shop's listing filtered to them |
| Products of no category | The shop's whole listing |
| Best sellers, Recently viewed | Their one category's page; with none or several, no link |
| Categories inside a category | That category's page; Top level and chosen categories have no page that lists them all, so no link |
| Manufacturers | The shop's Manufacturers page |

A products link carries the tab's manufacturers, labels and **Only featured** (`filter[featured]=1`), the sale or new
arrivals filter of its source, and its order when it is not Newest first, so the listing shows the tab's products in
full.

### What the page loads

The module first finds what its tabs show, then asks the page only for what they use:

| Asset | Loaded when |
|---|---|
| The module's stylesheet | Always |
| The module's script | The module has a tab strip or a slider. One grid or one list loads none |
| The slider library (Keen) | A tab is a slider |
| Alfa Commerce's storefront styles (`com_alfa.general`, `com_alfa.item`) | A tab shows products |
| Alfa Commerce's buying scripts, with the form token | A tab shows products as cards that sell (not as a list, and not in a shop that shows its catalogue only) |

The assets of every tab are asked for with the page, read yet or not, so a tab opened later finds them waiting.

A slider moves by its arrows and dots, by a touch or a mouse drag, and by a trackpad swipe or a mouse wheel turned
sideways (a wheel that mostly moves up or down is left to the page). On a screen where every card fits it neither
drags nor loops, and its arrows and dots are hidden. Autoplay waits while the pointer is over the slider or it holds
the keyboard focus, and never plays for a visitor who asked for reduced motion.

### The cache

A tab's records go through Joomla's module cache, as Joomla's own modules read their lists: the **Advanced** tab's
**Caching** and **Cache Time** decide, Joomla's Global Configuration must have caching on, and a logged-in visitor
always reads them fresh. What is kept is the records, never the markup: a card, with its form token, is drawn on every
request. A products tab is kept per selling mode, best sellers period, pricing context of the visitor, menu item of the
page, stock settings and inventory version, so a stock movement makes the next page read afresh; a categories or a
manufacturers tab is kept per menu item of the page, and a list of categories per visitor's category. The best sellers'
ranking keeps its own cache (above). See [Caches and the page cache](../architecture/caches.md).

### In a shop that shows its catalogue only

A product card draws no buy form: its fields show as read-only lists, and where its price would be it shows what
**Options**, **Cart**, **Products without a price show** says. The module loads no buying script. An **On sale** tab
shows nothing, and an order by price or by saving shows the newest first. Categories and manufacturers tabs are
unchanged. See [Online sales](../getting-started/store-setup.md#online-sales).

For a visitor whose own prices are being prepared (see
[Your prices are being prepared](../services/listing.md#your-prices-are-being-prepared)), a products tab ordered by
price or by saving shows the newest first, and an **On sale** tab shows nothing to them; the module says nothing of it.

## For a template override

The module's layouts, in `tmpl/`, are overridden in the template's `html/mod_alfa_catalog/`:

| Layout | Draws |
|---|---|
| `default.php` | The module's root, the tab strip and one panel per tab |
| `default_group.php` | One tab: its grid, its slider or its list, then its View all link |
| `default_slider.php` | A slider of cards, with its arrows and dots |
| `default_card_product.php`, `default_card_category.php`, `default_card_manufacturer.php` | One card of each kind |
| `default_list_product.php`, `default_list_category.php` (with `default_list_category_level.php`, one level of the tree), `default_list_manufacturer.php` | The list of each kind |

A tab read later and a card drawn again for a variant come from the same layouts, overrides included. With an
alternative **Layout** on the **Advanced** tab, each file is named after it (`<layout>_card_product.php` and the
rest). The script builds no markup: it reads data attributes and changes their state.

| Element | Class and attributes |
|---|---|
| The root | `mod-alfa-catalog mod-alfa-catalog-<module id>`, `data-mod-alfa-catalog`, `data-module-id`, `data-arrangement` (`tabs` or `single`) |
| The tab strip | `.tabs` (`role="tablist"`), each tab `.tab` with `data-tab` and `data-state="active"` on the open one |
| A panel | `.panel` with `data-panel`, `data-kind` and, in a tab strip, `data-state` (`idle`, `loading`, `loaded`, `error`) |
| A grid, a slider | `.grid`; `.slider` with `data-slider`, the track `.track.keen-slider`, each `.slide`, the arrows `.arrow.arrow-prev` and `.arrow.arrow-next`, the dots `.dots` and `.dot` |
| A card | `.item-card` with `data-kind` (`product`, `category`, `manufacturer`) and `data-look`, holding `.item-card-image`, `.item-card-body`, `.item-card-title`, `.item-card-text`, `.item-card-count` |
| A list | `.list` with `data-kind`, each row `.entry` with `.entry-link`, `.entry-image`, `.entry-text`, `.entry-name`, `.entry-count`, `.entry-price`; a tree `.tree-nav`, `.tree`, `.node` |
| The rest | `.empty` (the empty tab's message), `.view-all` |

Every rule of `media/mod_alfa_catalog/css/catalog.css` sits under `:where(.mod-alfa-catalog)`, which adds nothing to
its weight, so a template's CSS, or **Custom CSS** starting with `.mod-alfa-catalog-<module id>`, wins without
`!important`. When a tab shows products, Alfa Commerce's shared storefront styles (the price, the stock line, the buy
form and its quantity stepper) apply inside the module as they do on the shop's pages. The stylesheet reads these
custom properties, which a template can set:

| Custom property | Its value until set |
|---|---|
| `--mod-alfa-catalog-accent`, `-surface`, `-surface-color`, `-muted`, `-hairline` | The storefront's palette (the Colours above) |
| `--mod-alfa-catalog-card-border-color` | `black` |
| `--mod-alfa-catalog-card-border`, `-card-radius` | `1px` and `0` (the Card border and Card corners settings write them) |
| `--mod-alfa-catalog-card-padding` | `10px`: the space inside a card whose Card padding is not set |
| `--mod-alfa-catalog-card-shadow`, `-card-shadow-hover`, `-card-image-radius` | None (the Shadow, Shadow on hover and Image corners settings) |
| `--mod-alfa-catalog-columns`, `-gap` | 4 and 16px (written per tab from Columns and Gap) |
| `--mod-alfa-catalog-overlay`, `-overlay-color` | `#111827` and `#fff`: an overlay card's ground and writing |
| `--mod-alfa-catalog-overlay-bottom`, `-overlay-middle`, `-overlay-top` | The gradients an overlay card's text sits on |
| `--mod-alfa-catalog-list-padding`, `-list-image`, `-indent` | `0.5rem`, `2.5rem`, `1rem`: a list row's space, its image's side, a tree level's step |
| `--mod-alfa-catalog-logo-height` | `4rem`: the tallest a manufacturer's logo is drawn on its card |
| `--mod-alfa-catalog-transition` | `0.2s ease` |

The module runs no content plugin on what it shows. A category card's description is plain text with the plugin
tokens taken out, so a `{loadmodule}` written in a description never shows as typed.

## Using it in place of the other three modules

The module's folder in the source repository holds `MIGRATION-NOTES.md`, the map of every setting of the items,
categories and manufacturers modules to this module's. No tool converts a module: a catalogue module is set up by hand
as below, and placed, assigned to menu items and given its access and language as any module.

**In place of an items module**, make one products tab for each of its tabs, with the same values: its Label, Show
(here **Which products**), Only featured, Categories, Labels, Order, Number of items (here **Number of products**),
View all link and Card settings are stored under the same names and take the same choices, and so do the module's
Style tab, its best sellers period and refresh, Custom CSS, Custom JavaScript, Caching and Cache Time. An items tab
with **Only featured** keeps to the featured products as a products tab does here: whatever its source, its best
sellers ranked among the featured products and kept apart, its View all link carrying `filter[featured]=1`, and a
tab of the whole catalogue named **Featured**. Then:

- an override `html/mod_alfa_items/default_card.php` becomes `html/mod_alfa_catalog/default_card_product.php`;
  overrides of `default.php`, `default_group.php` and `default_slider.php` are written again against this module's
  files (the group layout receives `$records` and draws a card with
  `AlfaCatalogHelper::renderCard(group, record, params, place, moduleId)`);
- in Custom CSS and the site's stylesheet, `.mod-alfa-items` becomes `.mod-alfa-catalog`, `.mod-alfa-items-<id>`
  becomes `.mod-alfa-catalog-<id>`, and the custom properties `--alfa-items-*` and `--mod-alfa-items-*` become
  `--mod-alfa-catalog-*`;
- in Custom JavaScript, the root attribute `data-mod-alfa-items` becomes `data-mod-alfa-catalog`, and a slider's
  instance on its element is `catalogSlider`.

**In place of a categories module**, make one categories tab: Which categories **Inside a category**, **Start from**,
**Only featured**, **Levels (list)**, **Open (list)** and **Number of products** as the categories module's Start
from, Only featured, Levels, Open and Number of products, Order **As in the Categories list**, How many 0, and Show
as **List**. Both keep, with Only featured, the featured categories at the tree's first level, each with all the
categories inside it. Then:

- an override `html/mod_alfa_categories/default.php` becomes `default_list_category.php`, and `default_level.php`
  becomes `default_list_category_level.php`; a node keeps `id`, `name`, `link`, `count`, `current`, `open` and
  `children`;
- in the site's CSS the root is `.mod-alfa-catalog` (a `div`, the `nav` inside it `.tree-nav`); `.tree` and `.node`
  keep their names; `.link`, `.name` and `.count` become `.entry-link`, `.entry-name` and `.entry-count`;
- the custom properties `--mod-alfa-categories-indent`, `-padding`, `-color`, `-current`, `-muted` and `-hairline`
  become `--mod-alfa-catalog-indent`, `-list-padding`, `-surface-color`, `-accent`, `-muted` and `-hairline`.

This module reads the tree a level at a time, and keeps the records in the module cache, one entry per visitor's
category, which the Advanced tab's Caching switches off.

**In place of a manufacturers module**, make one manufacturers tab: **Manufacturers**, **Only featured**, **Each
shows**, **Link to**, **Order** and **How many** as the manufacturers module's Manufacturers, Only featured, Show,
Link to, Ordering and How many, and Show as **Grid** (or **List** for a sidebar: name, small logo, count). Then:

- an override `html/mod_alfa_manufacturers/default.php` becomes `default_card_manufacturer.php` (one card) or
  `default_list_manufacturer.php` (the list); an entry keeps `id`, `name` and `link`, and its logo is `image`, with
  `alt` and `count` beside it;
- in the site's CSS an entry is `.item-card` with `.item-card-image` and `.item-card-title` (grid, slider) or
  `.entry` with `.entry-link`, `.entry-image` and `.entry-name` (list);
- `--mod-alfa-manufacturers-logo-height` becomes `--mod-alfa-catalog-logo-height`, `-hairline` becomes
  `--mod-alfa-catalog-card-border-color`, `-accent` becomes `--mod-alfa-catalog-accent`, and `-gap`, `-padding` and
  `-radius` become the Gap, Card padding and Card corners settings.

The manufacturers module's grid holds as many columns as fit, 7rem each; this module's grid has a set number of
columns per screen. Set Columns per screen, or keep columns that fit with one rule in Custom CSS:
`.mod-alfa-catalog-<id> .grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 7rem), 1fr)); }`. A card has
no ground and no border colour on hover (its hover effect is **Shadow on hover**), and its border is black, 1px and
square until set: set **Card corners** to 4 and `--mod-alfa-catalog-card-border-color` in Custom CSS for the
manufacturers module's look.

## What can go wrong

| What you see | Why |
|---|---|
| The module shows nothing | No tab has anything for this visitor: no recently viewed product, no sale in the best sellers' period, chosen categories the visitor may not see. A module with nothing to show draws nothing |
| A tab is missing from the strip | It had nothing to show when the page was drawn, so it was left out |
| A tab says **Nothing to show.** | It is read when opened, and had nothing for the visitor then |
| No View all link | The switch is off, or the tab has nowhere to lead: best sellers or recently viewed of no single category, categories at Top level or chosen ones |
| The best sellers lag behind the sales | The ranking is kept for **Refresh the best-sellers ranking every** minutes |
| A product's change shows later in the module than on the shop's pages | The module cache keeps the tab's records for its **Cache Time**; a stock movement is read at once, other changes when the time is over. Set **Caching** to **No caching** to read on every page |
| A slider shows no arrows or dots | Every card fits on that screen, or the tab switched them off there |

## Not documented yet

- The card settings one by one: Card style, Text position, Overlay background, Image position, Image width (%), Card
  padding (px), Max image height (px), Image fit, Image frame, Crop focus, Image corners (px), Name lines, Name
  weight, Name size, Card border (px), Card corners (px), Shadow and Shadow on hover.
- The items, categories and manufacturers modules on their own.
- The Pro edition, which is sold separately.
