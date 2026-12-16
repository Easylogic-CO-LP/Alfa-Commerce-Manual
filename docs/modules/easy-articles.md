---
sidebar_position: 4
title: The Easy Articles module
description: The module's tabs of Joomla articles as a grid or a slider, which articles each tab shows, the card settings on every screen, the colours, how the lists are cached, its own log, and what a template can override.
---

# The Easy Articles module

<AlfaVersion verified="3.0.0" />

## What it does

The Easy Articles module (`mod_easy_articles`, **Easy Articles**, installed with Alfa Commerce) shows the articles of
Joomla anywhere on the site: the newest, the featured, the most read or the ones the visitor read. The module is its
tabs: each tab is one listing with its own selection, order and size, shown as a **grid** or a **slider** of cards.
One tab shows alone; two or more show as a tab strip, in their order.

It shows published articles the visitor's access levels allow, in the page's language on a site with more than one,
read through Joomla's own article model. It needs nothing of Alfa Commerce: it uses none of its code, styles or
scripts, and works on a Joomla site that does not have it. Place it in any template position, on any page (Content,
Site Modules, New, **Easy Articles**).

## What you must provide

### The tabs

The **Module** tab holds **Tabs**: one row per tab, from 1 to 12 rows, in display order.

| Setting | What it does | Default |
|---|---|---|
| **Label** | The tab's title, one text for every language. Empty: the names of its categories, or the name of its source when no category is chosen. A language key is translated | Empty (Auto) |
| **Show** | **Articles** (all of them, or those of the chosen categories), **Featured** (only the featured ones), **Most read** (by hits) or **Recently read** (see [Recently read](#recently-read)) | Articles |
| **Categories** | Only the articles of these categories; none shows all. Their subcategories follow **Include Subcategories** of Joomla's Articles options. A category the visitor may not see is left out, and a tab whose chosen categories are all hidden from the visitor is not shown | All categories |
| **Order** | **Newest first**, **Oldest first**, **Recently updated**, **Title (A-Z)**, **Title (Z-A)**, **Article order (first to last)**, **Article order (last to first)**, **Featured order** or **Random**. It orders Articles and Featured; Most read and Recently read keep their own ranking | Newest first |
| **Number of articles** | How many articles the tab shows, from 1 to 60 | 8 |
| **View all link** | A link under the tab (see [The View all link](#the-view-all-link)) | No |
| **Card settings** | What the tab sets for itself of the module's **Style** tab, on all screens and for each screen of the list (see [The screens](#the-screens)). An empty setting follows the **Style** tab | Empty |

### The card settings

**Grid or slider, and cards** on the **Style** tab sets what every tab takes unless it sets its own, on all screens
and again for each screen of the list. The editor shows a setting only where it has an effect. What the cards show:

| Setting | What it does | Until set |
|---|---|---|
| **Show as** | **Grid** or **Slider** | Grid |
| **Image** | **Intro image** (the full article image for an article without one), **Full article image** or **No image** | Intro image |
| **Intro text** | The beginning of the article's intro text, as plain text: markup and the codes of plugins (`{...}`) are taken out | On |
| **Intro text length (characters)** | How much of it the card holds, 0 to 1000; 0 shows none | 120 |
| **Date** | The article's publishing date | On |
| **Category**, **Author** | The article's category and its author (or the author's alias), beside the date | Off |
| **Read more** | The words Read more at the foot of the card. The whole card is the link, with them or without | On |
| **Title heading** | The heading level of a card's title, `h2` to `h6` | `h3` |

**Show as**, **Intro text length (characters)** and **Title heading** are the same on every screen, since the page is
built with them. Everything else can change from screen to screen.

The numbers of the grid (**Columns**, **Gap (px)**) and of the slider (**Cards per view**, **Space between slides
(px)**, **Autoplay (seconds)**, **Loop**, **Arrows**, **Dots**) and the look of a card (**Card style**, the image, the
border, the corners and the shadows) are the catalogue module's, with the same choices, bounds and starting values: see
[The Style and Advanced tabs](./catalog.md#the-style-and-advanced-tabs). These differ:

| Setting | What it does | Until set |
|---|---|---|
| **Image fit**, **Image frame** | As in the catalogue module | Cover, 16:10 |
| **Text padding (px)** | The space around the card's text, per side, 0 to 200 | 16 px; on an overlay 48 px where the gradient fades into the image |
| **Card corners (px)** | As in the catalogue module | The site's own, 4 px unless its stylesheet sets another size |
| **Title lines**, **Intro text lines** | The lines shown before the text ends with an ellipsis, 0 to 20; 0 for no limit. The whole title stays in the page for search engines and screen readers | No limit |
| **Title weight** | **Light (300)** to **Extra-bold (800)** | The site's stylesheet's |
| **Title size**, **Date line size**, **Intro text size**, **Read more size** | A number and its unit, `px`, `em`, `rem` or `%` | 1.125, 0.8125, 0.9375 and 0.875 rem |

### The screens

**Screens**, first on the **Advanced** tab, is the list of the screens that can have card settings of their own,
besides **All screens**: **Tablet** (**Up to** 1023) and **Mobile** (**Up to** 767) until it is changed, six at most.
It is the list the catalogue module has: its columns, what a screen takes until it is set, what a change of the list
does and what a save refuses are on [The screens](./catalog.md#the-screens) of that page.

### The colours

Below the card settings, the **Style** tab holds the **Colours**. Each is a custom property of the module. A filled
colour applies to the light page only; on a dark page the module takes the same colour's **(dark)** twin, or its own
dark value. A page is dark when its root element declares it (`data-theme="dark"`, or `auto` on a dark device); a page
that declares nothing stays light.

| Setting | Custom property | What it colours | Empty: light, dark | The site's property it follows |
|---|---|---|---|---|
| **Card background** | `--easy-articles-surface` | The cards and the slider's arrows | `#fff`, `#1f2937` | `--easy-surface` |
| **Text** | `--easy-articles-surface-color` | Writing inside the module | The page's text colour, `#e5e7eb` | `--easy-surface-color` |
| **Secondary text** | `--easy-articles-muted` | The date line and the message when there is nothing to list | `#6b7280`, `#9ca3af` | `--easy-muted-color` |
| **Lines and borders** | `--easy-articles-hairline` | The outline of the cards, the line under the tabs | `#e2e2e2`, `#374151` | `--easy-hairline` |
| **Accent** | `--mod-easy-articles-accent` | The active tab, the arrows, the active dot, Read more, the View all link | `#333`, `#e5e7eb` | `--easy-action-primary-bg` |

A template that sets one of the properties of the last column gives its value to every module of this kind, in the
place of the module's own.

### The Advanced tab

After **Screens**, the **Advanced** tab holds **Layout**, **Module Class**, **Custom CSS** (added to the page after the
module's own styles and the card settings, so it wins over both), **Custom JavaScript** (added with the module, without
script tags), **Caching** and **Cache Time** (900 seconds).

A **Custom CSS** rule that starts with `.mod-easy-articles-<module id>` reaches this module only, and
`.mod-easy-articles-<module id> .teaser-title` wins over what a card setting says for the titles, on every tab and
every screen.

## What happens next

### The tabs and when they are read

With one tab, the module draws it. With several, the first tab that has something to show is drawn with the page, and
the others are read when the visitor opens them. A tab found empty on the way is left out; a tab read later that turns
out empty says **No articles to show.** A module with nothing to show draws nothing and loads nothing.

A tab read later comes from the module's own address:

```text
index.php?option=com_ajax&module=easy_articles&method=getTab&format=json&module_id=<module id>&tab=<tab key>
```

It answers only for a published module of the site, within its publish dates, whose access level the visitor has;
any other is answered with "This module is not available.". The tab strip is a keyboard tab list: the Left and Right
arrows move between tabs.

A card is one link, its title's, stretched over the whole card. The first image of the first tab loads at once, the
others as they come near the screen.

### Recently read

**Recently read** shows the articles the visitor read in this visit, the most recent first, without the article on the
page. Joomla keeps no such history, so the module keeps it, in the visitor's session: the last 24 articles opened on
pages that show a module of this kind, whatever its tabs show. An article opened on a page without the module is not
in the list.

### The View all link

With **View all link** on, a link **View all** follows the tab:

| Tab | Where View all leads |
|---|---|
| One category, whatever the source | That category's page |
| Featured, with no category | Joomla's featured articles |
| Any other | No link |

### The cache

The lists go through Joomla's module cache, as Joomla's own article modules do: the **Advanced** tab's **Caching** and
**Cache Time** decide, Joomla's Global Configuration must have caching on, and a logged-in visitor always reads them
fresh. **Recently read** and the order **Random** are never cached, and a page that shows a visitor's own list is kept
out of Joomla's page cache. See [Caches and the page cache](../architecture/caches.md).

### Its log

The module writes to a file of its own in Joomla's log folder, `administrator/logs/mod_easy_articles.php`, and only
when something fails: "mod_easy_articles could not read articles: " and the reason, when a tab shows nothing because
the articles could not be read, and "mod_easy_articles could not read subcategories: " and the reason, when a tab shows
the chosen categories without their subcategories.

## For a template override

The module's layouts, in `tmpl/`, are overridden in the template's `html/mod_easy_articles/`:

| Layout | Draws |
|---|---|
| `default.php` | The module's root, the tab strip and one panel per tab |
| `default_group.php` | One tab: its grid or its slider, then its View all link |
| `default_slider.php` | A slider of cards, with its arrows and dots |
| `default_card.php` | One card |

A tab read later comes from the same layouts, overrides included. With an alternative **Layout** on the **Advanced**
tab, each file is named after it (`<layout>_card.php` and the rest). The script builds no markup: it reads data
attributes and changes their state.

| Element | Class and attributes |
|---|---|
| The root | `mod-easy-articles mod-easy-articles-<module id>`, `data-mod-easy-articles`, `data-module-id`, `data-arrangement` (`tabs` or `single`), `data-lazy-url` |
| The tab strip | `.tabs` (`role="tablist"`), each tab `.tab` with `data-action="tab"`, `data-tab` and `data-state="active"` on the open one |
| A panel | `.panel` with `data-panel` and, in a tab strip, `data-state` (`idle`, `loading`, `loaded`, `error`) |
| A grid, a slider | `.grid`; `.slider` with `data-slider`, the track `.track.keen-slider` with `data-slider-track`, each `.slide`, the arrows `.arrow.arrow-prev` and `.arrow.arrow-next`, the dots `.dots` and `.dot` |
| A card | `.teaser` with `data-look`, holding `.teaser-image`, `.teaser-body`, `.teaser-title`, `.teaser-meta` (with `.teaser-date`, `.teaser-category`, `.teaser-author`), `.teaser-intro`, `.teaser-more` |
| The rest | `.empty` (the empty tab's message), `.view-all` |

The rules of `media/mod_easy_articles/css/articles.css` are written as `.mod-easy-articles .teaser-title`, two classes
each, and the rules the card settings write in the page weigh the same, so a template's rule wins over both with one
class more. What changes with the screens of the list is written in the page by each module, in media queries made from
its own list, as the catalogue module does (see [For a template override](./catalog.md#for-a-template-override)): keep
`data-look` on the cards and `data-panel` on the panels, which those rules name, and `data-no-arrows` and
`data-no-dots` on a slider.

Besides the colours, a template can set these custom properties, in a rule that reaches the module's root with more
weight than one class, such as `body .mod-easy-articles`:

| Custom property | Its value until set |
|---|---|
| `--easy-articles-radius` | `--easy-radius`, or `4px`: the cards' corners |
| `--easy-articles-card-border`, `-card-radius`, `-card-image-radius`, `-card-padding` | `1px`, the corners above, `0` and `1rem` (the card settings write them) |
| `--easy-articles-card-shadow`, `-card-shadow-hover` | `--easy-shadow` and `--easy-shadow-hover`, or none |
| `--easy-articles-overlay`, `-overlay-color` | `#111827` and `#fff`: an overlay card's ground and writing |
| `--easy-articles-overlay-bottom`, `-overlay-middle`, `-overlay-top` | What an overlay card's text sits on |
| `--mod-easy-articles-columns`, `-gap` | 4 and 16px (written per tab from Columns and Gap) |
| `--easy-articles-transition` | `0.2s ease` |

## What can go wrong

| What you see | Why |
|---|---|
| The module shows nothing | No tab has an article for this visitor, or the articles could not be read: the module's log says so |
| A tab is missing from the strip | It had nothing to show when the page was drawn, or its categories are all hidden from the visitor |
| **Recently read** stays empty | The article pages show no module of this kind, or the visitor has opened no other article in this visit |
| A tab opens empty, without a word | Its articles could not be fetched; the page read again asks for them again |
| No View all link | The switch is off, or the tab has nowhere to lead |
| A new article shows later than on the category's page | The cache keeps the list for its **Cache Time** |
| A slider shows no arrows or dots | Every card fits on that screen, or they are switched off there |
| A **Custom CSS** rule changes nothing | It weighs less than the module's own rule for that part: write it as the stylesheet does, with `.mod-easy-articles-<module id>` in the place of `.mod-easy-articles` (see [For a template override](#for-a-template-override)) |
