---
sidebar_position: 3
title: The catalogue module
description: The catalogue module's tabs of products, categories or manufacturers as a grid, a slider or a list, what each kind offers, what the page loads for it, how it is cached, and what a template can override.
---

# The catalogue module

<AlfaVersion verified="3.0.0" />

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
a sidebar.

## What you must provide

### The Module tab

- **Title per language**: one box per language of the site, each holding the module's title in that language. A
  language left empty shows the module's **Title**, which stays the module's name in the list of modules. Every Alfa
  module has this field: cart, catalogue, filters and search.
- **Tabs**: one row per tab, from 1 to 12 rows, in display order. A row is set as below.

### A tab

Every tab has:

- **Label**: the tab's title in each language. A language left empty shows the title of the default language, else
  of another language that has one: a tab titled Offers in English alone shows Offers in every language. With no title
  in any language, the tab is named after what it shows: its categories' names, the parent category of a categories
  tab, else the name of its source (**Products**, **On sale**, **New arrivals**, **Best sellers**, **Recently viewed**)
  or of its kind; a products tab of the whole catalogue with **Only featured** on is named **Featured**. A language key
  is translated, and a label kept as one text stands for every language.
- **Show**: **Products**, **Categories** or **Manufacturers**. The settings below it change with the choice.
- **View all link**: a link under the tab (see [The View all link](#the-view-all-link)).
- **Card settings**: what the tab sets for itself of the module's **Style** tab, on all screens and again for each
  screen of the **Advanced** tab's list (**Tablet** and **Mobile**, until the list is changed: see
  [The screens](#the-screens)). The first of them is **Show as**: **Grid**, **Slider** or **List**, the same on every
  screen.

A products tab:

| Setting | What it does | Default |
|---|---|---|
| **Which products** | **Products** (the catalogue, or the chosen categories), **On sale** (only the products the visitor sees a sale on), **New arrivals** (only the products the shop counts as new: **Options**, **General**, **Products**), **Best sellers**, **Recently viewed** | Items |
| **Only featured** | Only the featured products (the star of the Products list, the product's **Featured** switch), whatever the source: the featured ones on sale, the featured best sellers | No |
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
| **Description** | On a card (grid and slider), the start of the category's description: plain text with the codes taken out (see below), up to 160 characters, cut at a word | No |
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

The **Style** tab sets what every tab takes unless it sets its own: **Grid, slider or list, and cards**, on all
screens and again for each screen of the list (see [The screens](#the-screens)), and the **Colours**. Each colour is a
custom property of the module with a dark twin, and an empty one follows the storefront's palette:

| Setting | Custom property | What it colours |
|---|---|---|
| **Background** | `--mod-alfa-catalog-surface` | The ground of the slider's arrows |
| **Text** | `--mod-alfa-catalog-surface-color` | Writing inside the module; empty follows the page's text colour |
| **Secondary text** | `--mod-alfa-catalog-muted` | Text that recedes: the empty tab's message |
| **Lines and borders** | `--mod-alfa-catalog-hairline` | The line under the tabs, the outline of the slider's arrows |
| **Accent** | `--mod-alfa-catalog-accent` | The active tab, the arrows, the active dot, the View all link |

The **Advanced** tab holds **Screens** (see [The screens](#the-screens)), **Best sellers period (days)** (90; 0 counts
every sale ever made), **Refresh the best-sellers ranking every (minutes)** (60; 0 ranks again on every page view),
**Layout**, **Module Class**, **Custom CSS** (added to the page after the module's own styles and the card settings,
so it wins over both), **Custom JavaScript** (added with the module, without script tags), **Caching** and **Cache
Time** (900 seconds).

The grid and the slider take these numbers, on all screens and per screen:

| Setting | For | Bounds | Until set |
|---|---|---|---|
| **Columns** | A grid | 1 to 8 | 4 on all screens; on an **Up to** screen 2, or 1 when its width is under 768 px, whatever wider screens show; on a **From** screen as many as narrower screens show |
| **Gap (px)** | A grid | 0 to 64 | 16 |
| **Cards per view** | A slider | 1 to 8 | 3 on all screens; on an **Up to** and a **From** screen as for **Columns** |
| **Space between slides (px)** | A slider | 0 to 64 | 16 |
| **Autoplay (seconds)** | A slider | 0 to 60 | 0 (off) |
| **Loop**, **Arrows**, **Dots** | A slider | On or off | Loop off, arrows on, dots off |

The cards' own look is set in the same editor, on all screens and per screen, and has an effect on a grid and a slider
only (a list is plain rows). The editor shows a setting only where it has an effect:

| Setting | What it does | Until set |
|---|---|---|
| **Card style** | **Standard**: the image, then the name and the buy form. **Overlay**: the image fills the card, and the name and the buy form sit over it on a dark gradient | Standard |
| **Text position** | Overlay: where the name and the buy form sit, **Bottom**, **Middle** or **Top** | Bottom |
| **Overlay background** | Overlay: what the name and the buy form sit on, any CSS background (`#000000cc`, a gradient), 300 characters at most | The module's gradient, running up from the bottom, down from the top, a plain band in the middle |
| **Image position** | Standard: the image **Top**, **Left**, **Right** or **Bottom** of the name and the buy form | Top |
| **Image width (%)** | Standard, image on the left or the right: its share of the card's width, 10 to 90 | 40 |
| **Card padding (px)** | The space inside the card, per side (top, right, bottom, left), 0 to 200; the lock sets all four. On an overlay, the space around the name and the buy form | 10 px; on an overlay 3 rem where the gradient fades into the image |
| **Max image height (px)** | Standard: the tallest an image may be, 0 to 2000; 0 for no limit | No limit |
| **Image fit** | Standard: **Cover** (the image fills its frame, its edges trimmed), **Contain** (the whole image inside the frame) or **Original shape** (no frame, each image its own shape, so cards in a row can differ in height) | Original shape |
| **Image frame** | With Cover or Contain, and on an overlay: the frame's shape, **16:9 (wide)**, **16:10**, **4:3**, **1:1 (square)** or **3:4 (portrait)**. On an overlay it is the card's smallest height: a longer name and buy form make it taller | 1:1 |
| **Crop focus** | With Cover, and on an overlay: the part of a trimmed image that stays in view, **Centre**, **Top**, **Bottom**, **Left** or **Right** | Centre |
| **Image corners (px)** | Standard: the image's corners, each on its own (top left, top right, bottom right, bottom left), 0 to 999; the lock sets all four. An overlay's image is rounded by **Card corners** | Square |
| **Name lines** | The lines a name shows before it ends with an ellipsis, 0 to 20; 0 for no limit. The whole name stays in the page for search engines and screen readers | No limit |
| **Name weight** | **Light (300)** to **Extra-bold (800)** | The site's stylesheet's |
| **Name size** | A number and its unit, `px`, `em`, `rem` or `%` | The site's stylesheet's |
| **Card border (px)** | The border's width per side, 0 to 20; 0 takes it off that side, so one side alone makes a separator. The lock sets all four | The module's 1 px line |
| **Card corners (px)** | The card's corners, each on its own, 0 to 999; the lock sets all four | Square |
| **Shadow** | Any CSS box shadow, `0 4px 12px rgb(0 0 0 / 0.15)`, 200 characters at most | None |
| **Shadow on hover** | The shadow while the pointer is over the card or it holds the keyboard focus, eased in, 200 characters at most | No change |

A tab's own value wins over the module's, and a value set for a screen of the list wins over the one for all screens
on that screen. **Show as** is the same on every screen, since the page is built with it. The look is written once in
the page as rules for each tab (`data-look="<module>-<tab>"` on its cards), so a tab read later and a card drawn again
for a variant find their rules waiting.

### The screens

**Screens**, first on the **Advanced** tab, is the list of the screens that can have card settings of their own,
besides **All screens**. Each has a button in the card settings, on the **Style** tab and in every tab. A module whose
list was never changed has two: **Tablet** (**Up to** 1023) and **Mobile** (**Up to** 767). There can be six. Rows are
added, removed and moved, and the card settings show a row's button as soon as it has a name and a width, before the
module is saved.

| Column | What it is |
|---|---|
| **Name** | What its button in the card settings says, 40 characters at most |
| **Covers** | **Up to** covers the width and every narrower one. **From** covers the width and every wider one |
| **Width (px)** | The width of the screen in pixels, from 240 to 3840 |

**What a screen takes until it is set.** An **Up to** screen starts from the next wider **Up to** screen of the list,
and the widest of them from **All screens**. A **From** screen starts from the next narrower **From** screen, and the
narrowest of them from **All screens**. **Columns** and **Cards per view** are the exception on an **Up to** screen:
until a number is set there, it shows 2, or 1 when its width is under 768 px.

**Changing the list.** A row that gets another name, width or **Covers** keeps what was set for it. A removed row takes
with it everything that was set for it, on the **Style** tab and in every tab, when the module is saved. With no rows in
the list, every width shows what **All screens** has, and what was set for the removed screens is gone.

**What a save refuses.** The save names the row: "Screens, row 2: the name is missing.", "Screens, row 2: the width has
to be from 240 to 3840 pixels.", "Screens, row 2: a row above it already has this width." (for two **Up to** rows or two
**From** rows), and "Screens, row 3: the widest Up to screen ends at 1023 pixels, so a From screen starts at 1025 or
wider.".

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
| The root | `alfa-app mod-alfa-catalog mod-alfa-catalog-<module id>`, `data-mod-alfa-catalog`, `data-module-id`, `data-arrangement` (`tabs` or `single`). Keep `alfa-app`: the shop's shared styles reach the cards through it |
| The tab strip | `.tabs` (`role="tablist"`), each tab `.tab` with `data-tab` and `data-state="active"` on the open one |
| A panel | `.panel` with `data-panel`, `data-kind` and, in a tab strip, `data-state` (`idle`, `loading`, `loaded`, `error`) |
| A grid, a slider | `.grid`; `.slider` with `data-slider`, the track `.track.keen-slider`, each `.slide`, the arrows `.arrow.arrow-prev` and `.arrow.arrow-next`, the dots `.dots` and `.dot` |
| A card | `.item-card` with `data-kind` (`product`, `category`, `manufacturer`) and `data-look`, holding `.item-card-image`, `.item-card-body`, `.item-card-title`, `.item-card-text`, `.item-card-count` |
| A list | `.list` with `data-kind`, each row `.entry` with `.entry-link`, `.entry-image`, `.entry-text`, `.entry-name`, `.entry-count`, `.entry-price`; a tree `.tree-nav`, `.tree`, `.node` |
| The rest | `.empty` (the empty tab's message), `.view-all` |

Every rule of `media/mod_alfa_catalog/css/catalog.css` sits under `:where(.mod-alfa-catalog)`, which adds nothing to
its weight, so a template's CSS, or **Custom CSS** starting with `.mod-alfa-catalog-<module id>`, wins without
`!important`. The rules the card settings write in the page come after the template's stylesheets and weigh what
`.item-card .item-card-title` does: **Custom CSS** comes after them and wins over them too, and a template's rule for
the same property wins with one class more. When a tab shows products, Alfa Commerce's shared storefront styles (the
price, the stock line, the buy form and its quantity stepper) apply inside the module as they do on the shop's pages,
through the class `alfa-app` on the root.

What changes with the screens of the list is not in `catalog.css`: each module writes it in the page, in media queries
made from its own list. The card and grid settings are written for a screen and the ones that follow it,
`(max-width: ...)` for an **Up to** screen and `(min-width: ...)` for a **From** screen, and the rules that hide a
slider's arrows and dots for the widths a screen has to itself. A slider names the screens where it has none in
`data-no-arrows` and `data-no-dots`, by key: `desktop` for **All screens**, `tablet` and `mobile` for the two rows a new
module has, `screen-` and eight characters for an added row. A key stays when its row gets another name or width. The
rules that hide them read `:where(.mod-alfa-catalog-<module id>) .slider[data-no-arrows~="<key>"] > .arrow` and the same
with `data-no-dots` and `.dots`, and they match a slider that holds cards of its module (`data-look="<module>-<tab>"`),
so an override keeps `data-look` on the cards. A module with an empty list draws no arrows or dots where they are
switched off, and needs no rule.

The stylesheet reads these custom properties, which a template can set:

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

The module runs no content plugin on what it shows. A category card's description is plain text with the codes taken
out as [Where a text is shown without them](../services/shortcodes.md#where-a-text-is-shown-without-them) says, so a
`{loadmodule}` written in a description never shows as typed.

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
| A screen has no button in the card settings | Its row under **Screens** has no name or no width yet |
| What was set for a screen is gone | Its row was removed from **Screens** and the module was saved. A row added again starts empty |
