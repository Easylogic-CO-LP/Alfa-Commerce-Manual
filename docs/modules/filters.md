---
sidebar_position: 1
title: The filters module
description: How the filters panel applies what the shopper ticks, its sections and option groups, how it looks as a column beside the products, how its counts are kept, what its foot offers, and how a button or link of your own opens it.
---

# The filters module

<AlfaVersion verified="3.0.0" />

## What it does

The filters module (`mod_alfa_filters`, shipped with Alfa Commerce) is the panel beside the product listing where a
shopper narrows the catalogue: categories, manufacturers, labels, every item field marked as filterable (a colour, a
size), availability, price, sale items, discount rules, new arrivals and the minimum saving. From the module's
breakpoint up (**Responsive Change**, 800 pixels by default: at 800 and wider) it is a **column** beside the
products. Narrower, or always when **Fixed Positioning** is on, it is a panel that **lies over the page**: the
module's own button opens it, and so can any button or link of yours (see
[Opening the filters from your own button](#opening-the-filters-from-your-own-button)). In a shop that shows its
catalogue only, the panel has no price, sale, discount rule or saving sections (see
[Online sales](../getting-started/store-setup.md#online-sales)).

The module's **Module** tab opens with **Title per language**: one box per language of the site, each holding the
module's title in that language. A language left empty shows the module's **Title**, which stays the module's name in
the list of modules. Every Alfa module has this field: cart, catalogue, filters and search.

## How the filters apply

Every tick refreshes the panel at once, in the background: the groups and their counts narrow to what the ticks leave.
When the **results** change depends on the module's setting **Filter without reloading the page**:

| Filter without reloading the page | Where | The results |
|---|---|---|
| Enabled | On the shop's listing | Change at once with every tick. The listing is swapped in place, the address bar follows, and the new results are brought into view. The results are the first page of the new filters, so the address drops the page the shopper was on: a reload or the back button opens the first page of those results, not page 3 of them. The keyboard stays on the option the shopper ticked, in the column as over the page, and a screen reader hears the new count (see below). |
| Disabled (the default), or any page that is not the listing | Anywhere | Change when the shopper presses the panel's results button (the form is sent and the listing opens: on a listing page, that listing with its category; anywhere else, the shop's listing). |

With **Filter without reloading the page** enabled, the panel carries a status line that screen readers announce and the
screen does not show. After every swap it says the results' count, in the same words that name the results on the
listing, so a shopper who ticks options with the keyboard hears what each tick left without leaving the option.

Bringing the results into view is the listing's own work, after a swap and on a listing page opened with filters
alike: the list moves under the page's header unless its top is already in view (below the header, in the upper 40%
of the window), in one movement that follows a header which folds as the page scrolls. A template can state its
header's height with the custom property `--alfa-scroll-offset`. See
[The results brought into view](../services/listing.md#the-results-brought-into-view).

## The panel's sections

The panel is a sequence of sections. The built-in ones are, in their natural order: **Category**, **Manufacturer**,
**Labels**, then one section for each filterable item field in the item fields' own order, then **Availability**,
**Price**, **Ordering**, **Products per page**, **On Sale**, **Discount**, **New arrivals**, **Minimum Discount Amount**
and **Minimum Discount Percentage**. The module's **Panel Sections** tab rearranges them for this module (drag a
section) and hides one (its eye). An arrangement stores only what was changed: an item field added later still takes
its place beside its neighbours, and **Reset to backend ordering** forgets the arrangement. An option group with no
option left for the current results is not drawn.

- **Labels** offers the labels that are published, within their dates, with **Offered as a filter** on (on the
  Labels screen), and that at least one product of the results carries, in the Labels screen's order. Several ticked
  list the products that carry any of them.
- **Discount** is drawn only when the switch **Discount rules** on the **Panel Sections** tab is on (off by default).
  It offers the published discount rules set to show in the shop's filters that price at least one product of the
  results now, each by its **Customer label**, else its **Name**, in the Discounts screen's order. Several ticked list
  the products any of them prices. A product whose own sale stands in for the rules does not count for them, nor does
  a product a rule reaches by its scope without pricing it. The section is not drawn while the price index is built
  after an update, nor for a visitor whose own prices are being prepared, nor when the shop sells nothing online. Two
  switches decide which rules the shop's filters may show at all:
  - a rule's own **In the shop's filters** (on the rule's **Discount** tab, Yes by default; the Discounts list shows it
    in its **Filters** column): No, and the rule is never offered here;
  - **Options**, **General**, **Catalog**, **Discount filter** (**Show** by default): **Hide**, and no filter of the
    shop shows a discount rule, whatever a module or a rule says. A menu item's preset still lists its rules' products.
- **New arrivals** keeps the products the shop counts as new (**Options**, **General**, **Products**, and each
  product's own New label choice).
- **Price** draws its slider only when the products the other filters leave have a price above 0. There is no
  slider while a visitor's own prices are being prepared (see
  [Your prices are being prepared](../services/listing.md#your-prices-are-being-prepared)) and never in a shop that
  shows its catalogue only.

**Show the number of products** (on by default) prints how many products each category, label, discount rule and
availability option holds. The checkboxes of the labels and the discount rules are named `filter[label][]` and
`filter[discount][]`; the listing reads them as the shop's own filter form does (see [The product
listing](../services/listing.md)).

## The panel over the page

Over the page the panel opens in the browser's top layer, above everything on the page. It lies on the screen however
the page around the module is built: a module placed in a header that slides away or hides itself as the page scrolls
still opens a panel the shopper sees. While it is open the page behind it takes neither the keyboard nor the mouse
and does not scroll; the keyboard starts on the panel's close button. The panel slides or zooms in as **Display
animation** says, and closes with the same movement. In the column the panel is part of the page, as any other
module.

## The column beside the products

As a column the panel takes the page's look: the module paints no background and adds no space of its own. The
module's **Style** tab changes that with these settings (numbers in pixels, from 0 to 80):

| Setting | What it does | Empty |
|---|---|---|
| **Background** | Paints the column, and gives it its padding, so the filters never touch the painted edge. In dark mode the column takes **Background (dark)**, or the module's own dark colour when that is empty. Over the page the panel always has a background: this colour, or the shop's own. | No background in the column |
| **Background (dark)** | The colour in dark mode. Chosen alone, it paints the column in dark mode only. | The module's own dark colour |
| **Padding in the column** | The space between the column's painted edge and the filters. It applies only while a Background colour is chosen, and the form offers it only then. | `1rem` (16 at the usual text size) |
| **Margin in the column** | The space around the column. | 0 |
| **Padding over the page** | The space between the edge of the panel that opens over the page and the filters inside it, the same on every side. 0 removes it. | `1em` on the top and the sides and `2em` at the bottom (16 and 32 at the usual text size) |

The column's settings show only while **Fixed Positioning** is off: a fixed module has no column. The module writes
them as custom properties on its own class (`.mod-alfa-filters-<module id>`): `--alfa-filters-column-surface`,
`--alfa-filters-column-padding`, `--alfa-filters-column-margin` and `--alfa-filters-panel-padding`. The stylesheet
declares the column's three as `transparent`, `0` and `0`, so a template may set them too.

## The option groups

The categories, the manufacturers, the labels, the discount rules and each item field are **option groups**. Each
group has three helpers, set on the module's **Filter groups** tab:

- **Its heading opens and shuts it.** The heading is a button; groups start open, and a group the shopper shut stays
  shut while the panel refreshes. **Group opener icon** picks the icon beside the heading: chevron, caret, plus or
  none (with none, the heading still opens and shuts the group). **Icon turns when open** turns it while the group is
  open (a plus becomes a cross); off, it stays still. For a shopper who asked the device for reduced motion, it turns
  at once, without movement.
- **A search box at the top of a long group.** **Search box in a group** (on by default) and **From how many options**
  (8): a group with at least that many options (the category tree counts every category at every level) gets a box
  that narrows it as the shopper types. Letters are compared without their case and their accents, so "cafe" finds
  "Café" and "καφε" finds "Καφές". In the category tree a match keeps the categories above it in view. When nothing is
  left, the group says "Nothing found". The box is no filter: what is typed is never sent with the form, and Enter in
  it sends nothing. A group shown as a dropdown has its own search instead.
- **Show more / Show less.** **Options shown before Show more** (8) is how many options a group shows; the rest wait
  behind one button that says how many ("Show 4 more") and then "Show less". **Per group** sets a different number for
  the category, manufacturer or label group or an item field (a row of group and number). 0 shows every option. A
  group with just one option past the number shows it. A ticked option is never hidden, nor is a category with a
  ticked one under it. In the category tree the number counts the top level. A searched group shows every match and
  no button. A dropdown keeps every value in its list.

## The panel's foot

At the bottom of the panel, in view while the panel scrolls, the foot answers what the shopper does after ticking:

-  **Show N results**, where N is the number of products the ticks leave (the listing's own count, redrawn with every
  refresh). With **Filter without reloading the page** enabled, on the listing, the results are already in place behind
  the panel, so the button closes the panel. Otherwise the button sends the form, and the listing opens with the filters
  applied.
- **Clear all**, beside it while any filter is in effect. It clears every filter and empties the groups' search
  boxes. Once nothing is left to clear it goes, and the keyboard moves on to the results button.

In the column, the bar above the groups carries Clear all instead, and a foot whose results already apply at once is
not shown (the results are beside the panel). A foot that sends the form stays, as the form's button.

## The counts, kept

The panel's figures for one state of the filters are counted once and kept: the manufacturers, labels and discount
rules the results reach, with their counts, the values of the item fields and their groups, the availability counts,
the price range and the number of products. The next panel drawn for the same state takes them from the store and
counts nothing. A state is every filter the listing applies (the category it is on and the search words included)
with what changes their answer: the page's language, what the visitor may see, the prices the visitor reads (their
pricing context and whether their own prices are ready), the shop's stock settings, whether the shop sells online,
and the shop's Options; and, of the module, whether it shows counts and the Discount section. Every filters module of
the site with the same state shares one entry.

A kept answer is served while it is current, and for 300 seconds at most (`FacetStore::MAX_AGE`). It is current while
the catalogue revision and the inventory version are the ones it was counted under:

- the **catalogue revision** moves once a change has been committed: a save, a state change or a delete of a
  product, a category, a manufacturer, an item field, a label or a discount rule in the administrator, Feature and
  Unfeature, every write of the price index, a change of the products' visibility or of categories and manufacturers
  made by any other path, and products marked to be rebuilt;
- the **inventory version** moves with every stock movement.

What moves neither number, a product's publishing window or the days of the new products running out as time passes,
shows in the panel once the 300 seconds are over.

The store keeps 256 answers at most (`FacetStore::SLOTS`): a state takes the place of the one that held its slot, and
is counted again the next time it is asked for. The answers live in Joomla's cache, group `mod_alfa_filters`, in the
cache storage that Joomla's Global Configuration sets, whether or not Joomla's own System Cache is switched on.
Alfa Commerce's **Options**, **Cache Settings**, **Enable Cache** (Yes by default) decides: with it at No, nothing is
kept past the page, and every page counts its panel.

Within one page the panel is counted once, however often the module asks (its two checks of what the page needs and
its layout), the availability counts included. The number on the results button is the listing's own total: on the
listing's page the module is answered with the count the listing made for its pagination and does not count the
products again. The category tree keeps a store of its own (see [Caches and the page cache](../architecture/caches.md)).

## Opening the filters from your own button

Any element of your page, a button in the header, a link in a menu, opens the filters with one attribute and this
module's number (its id, shown on the module's list in the administrator):

| Attribute | What a press does |
|---|---|
| `data-filters-toggle="ID"` | Opens the panel, or closes it when it is open. |
| `data-filters-open="ID"` | Opens the panel. |
| `data-filters-close="ID"` | Closes the panel (it may sit inside the panel too). |

```html
<button type="button" data-filters-toggle="146">Filters</button>
```

The module's **Module** tab shows this line with the module's own number under **Your own button**, ready to copy (a
new module first asks to be saved).

What happens next:

- While the panel is open, every opener of the module carries `aria-expanded="true"`, and `false` once it closes.
- Opening puts the focus on the panel's close button. The backdrop, the close button and Escape (wherever the focus
  is while the panel lies open) close it, and once it has closed the focus goes back to the element that opened it.
  Escape pressed in a group's search box that holds text, or while a dropdown is open, is left to the box or the
  dropdown and does not close the panel.
- Where the panel is a column beside the products, an opener brings the panel into view and puts the focus in it.
- An opener added to the page later (by a script, or a module loaded afterwards) works too: the module finds openers
  when they are pressed.

A script does the same:

```js
window.AlfaFilters.open(146);
window.AlfaFilters.close(146);
window.AlfaFilters.toggle(146);
```

Both editions of the module answer the same attributes and the same `window.AlfaFilters`, and a page that carries both
gets one of each.

## For a template override

The markup comes from the module's layouts in `tmpl/`: `default.php` (the module's button, the panel, its header, the
column's Clear all bar, the status line and the loading image), `default_form_content.php` (the sections in their
order, the price, availability, ordering, number of items, sale, new arrivals and saving sections, and the foot),
`default_filters.php` (the option groups, with the categories', the manufacturers', the labels' and the discount
rules' options), `default_field.php` (an item field's options: checkboxes, buttons, swatches or a dropdown),
`default_group_icon.php` (a group's opener icon) and `default_arrow.php` (the arrow of the subcategory toggles and of
the apply buttons).

A template override (`html/mod_alfa_filters/` in the template) replaces any of them, each found as Joomla finds a
module's layouts, the template's first: on the page and in every refresh of the panel alike, so a change of a filter
redraws the form with the override's `default_form_content.php`, `default_filters.php` and `default_field.php`.

A refresh names its module by the number in `data-module-id` and follows that module's settings, while the module is
published, its **Start Publishing** and **Finish Publishing** included, and its **Access** admits the visitor. Any other
number, or none, gets the settings of the first filters module on the page, or the default ones when the page has none.

An override of `default.php` prints `GetForm::addressFields($formAction)` inside the form, with `$formAction` built as
the shipped layout builds it. With Joomla's **Search Engine Friendly URLs** off, the results button opens the home
page without it (see [The forms that open a list](../services/listing.md#the-forms-that-open-a-list)). The script
leaves these fields out of the requests it makes as the shopper ticks.

The script and the stylesheet work through the module's class names and these attributes; an override that keeps them
keeps the behaviour. The script finds each module by its outer element, `.mod-alfa-filters-wrapper` with
`data-module-id` (the element also carries the instance class `mod-alfa-filters-<module id>`, and `alfa-app`, the class
the shop's shared styles reach, which an override keeps on it), and inside it the
button `.filters-offcanvas-toggler` (`id="filters-toggler-<module id>"`), the panel `.filters-offcanvas`, the close
button `.filters-close-btn`, the loading image `.filters-loading-overlay` and the form named `alfaFilterForm`
(`id="filters-form-<module id>"`, class `mod-alfa-filters`). An override of `default.php` prints the panel as a
`<dialog>` with the classes `filters-offcanvas-wrapper filters-offcanvas` and the animation's class
(`id="filters-offcanvas-<module id>"`), named by the module's button (`aria-labelledby` the button's `id`), with the
attribute `open` where the module can be a column (no Fixed Positioning), so the column holds its place from the
first paint; the script closes it where the screen is narrower. The panel's content sits in `.filters-wrapper-inner`,
and the column's Clear all bar is `.filters-actions`. The status line and the loading image stay inside the dialog,
after the panel. A group's search reads an option's name from `.af-item > .af-option > .af-label`, or from
`.af-item > .af-chip > .af-chip-name` for a chip.

| Attribute | On | Meaning |
|---|---|---|
| `data-af-icon`, `data-af-icon-turn` | the module's outer element | Printed by the layout: the opener icon (chevron, caret, plus or none) and whether it turns. |
| `data-af-group="category"`, `"manufacturer"`, `"label"`, `"discount"`, `"field-<id>"` | each group | The group, as the script remembers it across a refresh. |
| `.af-group-toggle` with `aria-expanded`, `aria-controls` | the heading's button | Opens and shuts the group. |
| `data-af-closed` | the group | Written by the script: the group is shut. |
| `data-af-search` | the search box | The box. It must have no `name`. |
| `data-af-search-empty` (with `hidden`) | the "Nothing found" line | Shown by the script when nothing is left. |
| `data-af-filtering`, `data-af-match` | the group, its options | Written by the script while the group is searched. |
| `data-af-more` | an option | Printed by the layout: the option waits behind Show more. |
| `data-af-more-toggle` with `aria-expanded` | the Show more button | Turned by the script. |
| `data-af-expanded` | the group | Written by the script: the group is opened out. |
| `data-af-open` | a category | Written by the script: its subcategories are shown. |
| `data-af-show-results` | the foot's button | Present when the results already apply: the button closes the panel. |
| `data-af-applies="live"` or `"submit"` | the foot | How the results apply. |
| `data-af-results-status` with `role="status"` | the status line (printed with **Filter without reloading the page** enabled) | Written by the script after each swap: the results' count, for screen readers. |

An item field's ShowOn state name (`data-showon-name`, the field's number) sits on the group's options
(`.af-group-options`), not on the group: the ShowOn engine reads every input inside it as the field's value, and the
search box is not one.

The stylesheet (`media/mod_alfa_filters/css/filters.css`) keys these states on the same attributes, with class and
attribute selectors and no ids. Every rule sits under `:where(.mod-alfa-filters-wrapper)`, which adds nothing to its
weight, so a template's own CSS restyles any of it without `!important`. The panel's surface and padding apply only
while the dialog lies over the page (`.filters-offcanvas:modal`).

## What can go wrong

| What you see | Why |
|---|---|
| The results button opens the home page | Joomla's **Search Engine Friendly URLs** (Global Configuration) is off, and a template override of `default.php` does not print the address's fields (see [For a template override](#for-a-template-override)). |
| After a tick the panel has other sections or groups than the page was opened with | Since the page was opened, the module was unpublished, its **Finish Publishing** passed, or the visitor is no longer one its **Access** admits: the refresh follows the first filters module on the page. |
| A button with the attribute does nothing | The number is not this module's, or the module is not on that page. |
| A group shows no search box | It has fewer options than **From how many options**, or it is shown as a dropdown. |
| A group shows no Show more | It holds at most one option more than its number, its number is 0, or it is shown as a dropdown. |
| No Discount section | **Discount rules** is off on the **Panel Sections** tab, **Options**, **General**, **Catalog**, **Discount filter** is **Hide**, no published rule set to **In the shop's filters** prices a product of the results now, the price index is being built after an update, the visitor's own prices are being prepared, or the shop shows its catalogue only. |
| No Labels section | No label that is published and within its dates has **Offered as a filter** on, or no product of the results carries one. |
| No price slider | The products the other filters leave have no price above 0, the visitor's own prices are being prepared, or the shop shows its catalogue only. |
| A count includes a product whose publishing window has ended | The window ended without a save, which moves no number; the kept counts follow within 300 seconds. |
| The column has no background | No **Background** colour is chosen: as a column the module paints nothing of its own. |

## Not documented yet

- The module's other settings: Show on the product page, Subcategory Depth, the close button's icon, the loading
  image and its animation, Fixed Positioning's position and offsets, and the colours of the checkboxes, the buttons,
  the subcategory toggles, the text and the price slider.
- How an item field's values are drawn (checkboxes, buttons, swatches or a dropdown) and grouped.
- The Pro edition, which is sold separately.
