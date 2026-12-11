---
sidebar_position: 11.5
title: Shortcodes in texts
description: The shortcodes a shop writes in a product's texts and in the sections of its page ({afield 3}, {aproduct weight}, {apayment}, {ashipping}, {asection 164}), how Alfa Commerce draws them through its own layouts, how a template changes their look, and the services an extension reads codes of its own with.
---

# Shortcodes in texts

<AlfaVersion verified="2.3.0" />

A shortcode is a short word in braces that the shop writes inside a text, such as `{afield 3}`. When the text is shown
on a product's page, Alfa Commerce puts that product's own data in its place: `{afield 3}` on a jumper's page reads
"Material: Wool, Cashmere". One text then serves every product: a section of the shop with `{aproduct weight}` shows
each product's own weight, and a section of `{ashipping}` each product's own shipping methods.

Alfa Commerce draws the shortcodes itself, in core: the service `TextVariables`
(`site/src/Service/Content/TextVariables.php`), called by the system plugin **System - Alfa Commerce Sync**
(`plg_system_alfasync`), with one layout of the component for each shortcode (`site/layouts/tokens/`). In the
administrator, the **Variables** panel beside the editor of one of the shop's sections puts them in with a click (see
[The product page](./product-page.md#the-variables-panel)); in any other text they are typed.

## What it does

### The shortcodes

| Shortcode | What it shows |
|---|---|
| `{afield 3}` | The name of item field 3 and the values the product has for it, as the product's page names them: "Material: Wool, Cashmere". `show=value` shows the values only, `show=label` the name only. A field the product's combinations are made of shows the values of its published combinations, each once, as its page offers them, whatever the field's kind, even one marked as a specification: combinations Black / S, White / M and Navy / S give "Black, White, Navy" for the colour and "S, M" for the size. Otherwise a specification shows the values the product lists for it, and a field the customer answers with an option the values of its options. |
| `{aproduct weight}` | A detail of the product that is not a field, with its name: `name`, `sku`, `gtin`, `mpn`, `weight` (in kg), `width`, `height`, `depth` (in cm), `dimensions` (width x height x depth, the sizes it has) or `manufacturer`. `show=value` and `show=label` as for a field. A weight or a size of 0 is none. A weight of 0.6 on a Greek page reads "0,6 kg", in the page language's decimal mark. |
| `{apayment}`, `{ashipping}` | The payment or the shipping methods that apply to the product, as its buy box draws them. `show=label` shows their names only, joined; `show=content` the descriptions the shop wrote for them; `show=image` their pictures, the one the shop set for each. With `show=label`, `image=yes` puts each method's picture before its name. |
| `{asection 164}` | Page section 164 of the product's page, its title and its text, where the shortcode stands, whatever its placement. `{asection delivery}` names a section by its key, `{asection own-5}` the product's own section 5. It takes no option. See [A section in a text](#a-section-in-a-text). |
| `{apayment 2}`, `{ashipping 2}` | Method 2 only: its row, or with `show=label` its name, with `show=content` its description, with `show=image` its picture. It shows the method whatever its own **Show on the product page** says, while the product and the visitor can use it. |

Everything is named by its number, never by a key: a field and a method by its id. A number never changes, so a text
keeps working whatever the shop renames. An option is written `name=value`; a value with a space stands in quotes.
When an option is written twice, the first one written counts. The syntax is read in one place, `TextTokens`
(`administrator/src/Service/Catalog/TextTokens.php`).

### What a shortcode names

A product's short description, its description, its own sections and the shop's sections drawn on its page are
prepared in the context `com_alfa.item`. There a shortcode names the page's product: `{afield 3}` is the jumper's
material on the jumper's page.

Any other text that runs Joomla's content plugins is prepared too: a category's description on its page
(`com_alfa.category`), a manufacturer's on its page (`com_alfa.manufacturer`), a Joomla article, a module that prepares
its content. Such a text names no product, so `{afield}` and `{aproduct}` print nothing there. `{apayment}` and
`{ashipping}` show the methods that apply to every product and to the visitor, those that no category, manufacturer or
product list of theirs keeps out, whatever their **Show on the product page** (`ProductMethods`,
`site/src/Service/Catalog/ProductMethods.php`).

On a product's page, a method's own **Show on the product page** switch governs the methods block alone: `{apayment}` or
`{ashipping}` without a method's number shows the methods whose switch is on, with `show=` or without it, while
`{apayment 2}` shows method 2 whatever its switch says. A method that does not apply to the product or to the visitor
is never shown, whatever names it.

A shortcode always names the product of the page it is on. One written with another product's number is not drawn and
stays as typed, as Joomla leaves any code in braces that no plugin reads.

### Nothing to show, nothing printed

A shortcode with nothing to show prints nothing, its name included, and a line or a paragraph it leaves empty is taken
out, so a text lists only what the product has. For example, a section whose two lines are `{aproduct weight}` and
`{afield 3}` shows only the material on a product that has no weight. The words written around a shortcode stay: a
line "Colour: `{afield 7 show=value}`" keeps "Colour:" on a product with no colour. Write `{afield 7}`, which carries
the field's name, for a line that goes with its values. A shortcode prints nothing when:

- the product has no value of the field, or not the detail;
- no method applies, or the method named does not;
- it names no product: a field or a detail in a text that is not a product's;
- it is not recognised: an option the shortcode does not take (`count=4`), a value an option does not take
  (`show=both`), two numbers where one is taken, a quote not closed, a field without its number, a detail that is
  not one of the ten, or `image=` on a method's shortcode without `show=label`.

A shortcode inside an HTML comment is no shortcode: it is left as typed, drawn nowhere and counted nowhere, as the
comment shows nowhere.

A word in braces that is not one of the five names, such as `{afeild 3}` or `Sizes {S M}`, is not a shortcode and is
shown as typed. The save of a section of the shop names every shortcode it does not recognise, and what was meant, and
saves all the same: "`{afeild 3}` is not a variable, so the page prints it as you typed it. Did you mean `{afield 3}`?"
A name that starts with `alfa`, such as `{alfafield 3}`, is told that the names start with a and name a field by its
number (see [The product page](./product-page.md#the-sections-screen)).

### Blocks

`{apayment}` and `{ashipping}` without `show=`, and one method's row (`{apayment 2}`), are blocks: each takes the place
of the paragraph it stands alone in, since a paragraph cannot hold a block. Elsewhere in a text they stand where they
are written. The names (`show=label`), the descriptions (`show=content`), the pictures (`show=image`), a field and a
detail are inline, so they can stand in a sentence.

On a product's page, `{apayment}` or `{ashipping}` with no method's number and no `show=` is the buy box's own block:
each method's picture, title and description, and below each method what its plugin adds, inside the block and nowhere
else. The block is drawn once on a page: where the first text that holds it is printed, a section of the shop's, one
of the product's own or its description, else in the buy box, which then draws no block of that kind (see
[The product page](./product-page.md#the-payment-and-shipping-blocks)).

### A section in a text

`{asection 164}` prints one of the sections of the product's page where a text of that page holds it: a block of the
section's title and its text, drawn as a section placed elsewhere on the page is drawn (the layout
`item.section_block`). It names the section by its number, by its key (`{asection delivery}`; the **Sections** list
shows both), or one of the product's own sections by `own-` and its number (`{asection own-5}`). Digits alone are
always a number. A number never changes, while a key may: a text that names a section by its key prints nothing once
the key is changed. The shortcode takes no option.

It prints the section whatever its placement. A section placed elsewhere on the page is shown at its place and also
where the shortcode stands. A section placed **Not shown automatically** is shown nowhere by itself: it appears only
where a text prints it with this shortcode, or where a template override prints it.

It prints nothing when the section does not apply to the product or to the visitor, when the product hides it, when
it has nothing to show, and in a text that names no product, such as a category's or a manufacturer's description or
an article. The section shortcodes inside the section's own text are taken out before it is drawn, so a section never
prints itself.

### Where a text is shown without them

Wherever a product's, a category's or a manufacturer's text is shown outside its own page, the codes someone reads are
taken out instead of being shown as typed: the search index and every search result's
line, the category cards of the catalogue module, the manufacturers list, and a page's meta description, which is made
from the text as written (`AlfaHelper::metaDescription()`).

Exactly these are taken out, in any case: the shortcodes (`afield`, `aproduct`, `apayment`, `ashipping`, `asection`),
Joomla's own tags (`field`, `fieldgroup`, `loadmodule`, `loadmoduleid`, `loadposition`, `emailcloak`) and the codes
extensions declare on `onAlfaTextCodes` (see [Item and catalogue
events](../events/item-and-catalogue-events.md#onalfatextcodes)). Each is taken out alone or followed by a space (a
non-breaking one too) or an equals sign and what it says, and in its closing form: `{afield 3}`, `{apayment}`,
`{loadmodule mod_custom,Title}`, `{loadposition banner}`, `{/loadposition}`, `{emailcloak=off}`. Any other text in
braces stays as typed: `sizes {S M}`, `{ 3 }`, and the codes of an extension that declares none. The names are asked
once a request. One function does it, `AlfaHelper::withoutPluginTokens()`, which hands the text to
`PluginTokens::strip()` (`site/src/Helper/PluginTokens.php`).

## When it is used

Each time Joomla's content plugins run on a text. Joomla announces `onContentPrepare`; the system plugin answers it
for every context and hands the text to `TextVariables::prepareItem()`, which draws the shortcodes of the item's
`text`, `introtext` and `fulltext`. A product's page prepares each of its texts once a request
(`ContentPrepare::text()`, `site/src/Helper/ContentPrepare.php`).

```mermaid
flowchart TD
    A["A text runs Joomla's content plugins"] --> B["onContentPrepare"]
    B --> C["System - Alfa Commerce Sync"]
    C --> D["TextVariables::prepareItem()"]
    D --> E["Reads what the shortcodes name,<br/>once per kind"]
    E --> F["Draws each shortcode<br/>with layouts/tokens/name.php"]
    F --> G["The text with the data in place"]
```

A text without a shortcode costs one search for each name. What a text names is read once per kind, never once per
shortcode, from what the product's page already read: the values of the fields named, the details when one is named,
and the methods. When the data cannot be read, the shortcodes of the text are taken out and the reason is written to
the catalogue log (`com_alfa_catalog.php` in Joomla's log folder), so a shortcode never shows as typed.

## What you must provide

### Nothing to install

The shortcodes need **System - Alfa Commerce Sync** enabled: it is the one listener that draws them. With the plugin
disabled, a text shows its shortcodes as typed.

### A shortcode's look in a template

Every shortcode is drawn by its layout of the component, which a site template overrides at
`html/layouts/com_alfa/tokens/<name>.php`:

| Layout | Draws | Receives |
|---|---|---|
| `tokens/afield.php` | `<span class="afield" data-field-id="3">` with `.afield-label` and `.afield-values`, inline, nothing around it, so the shortcode can stand in a sentence | `fieldId`, `itemId`, `label`, `values` (the names, never empty), `show` |
| `tokens/aproduct.php` | `<span class="aproduct" data-detail="weight">` with `.aproduct-label` and `.aproduct-value` | `detail`, `itemId`, `label`, `value` (with its unit, never empty), `show` |
| `tokens/apayment.php`, `tokens/ashipping.php` | The methods, through `tokens/methods.php`: override one of them for that shortcode alone, or `methods.php` for both | `kind`, `methodId`, `methods`, `show`, `box` |
| `tokens/asection.php` | The section, through the layout `item.section_block` that draws a section placed elsewhere, so an override of that block draws these too | `section`: its `key` (164, or `own-5`), its `title` in the page's language, its `body` drawn (HTML) and its `source` (`general`, or `product` for the product's own) |
| `tokens/methods.php` | The names (`.amethods-names`, each after its picture with `image=yes`), the descriptions (`.amethods-description`), the pictures (`.amethods-images`), or the block: on a product's page the buy box's own block (`box`), elsewhere `.item-methods` with each method drawn by the layout `methods.item` | `kind` (`payment` or `shipment`), `methodId` (0 for all), `methods` (those that apply, in the shop's order, never empty), `show` (`label`, `content`, `image` or empty for the block), `image` (with `show=label`, whether each name follows its picture), `box` (the product page's own block, empty elsewhere and for one method) |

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

### Shortcodes in your own extension's text

Run Joomla's content plugins on the text, as Joomla's own modules do:
`HTMLHelper::_('content.prepare', $text, '', 'mod_example.content')`. The system plugin draws the shortcodes in any
context. Outside a product's page that is the methods, since a field and a detail there name no product.

### Codes of your own extension

An extension with codes of its own in braces reads them with the core's syntax and draws them in its own
`onContentPrepare` listener. The core leaves every code it does not know as typed, and takes it out where a text is
shown without its codes (see [Where a text is shown without them](#where-a-text-is-shown-without-them)).

| Service | What it gives |
|---|---|
| `TextTokens::has($text, $names)` | Whether a text may hold one of these codes: one search per name, so a text without one costs nothing more |
| `TextTokens::pattern($names)` | The pattern of a code of these names, `{name` followed by what it says up to the closing brace |
| `TextTokens::plain($said)` | What a code says as plain words: the markup an editor put inside the braces taken out, entities read, a non-breaking space a space |
| `TextTokens::words($said)` | Its words in order: `[option, value]` for `name=value`, `['', word]` for a word of its own; `null` when something in it cannot be read |
| `TextTokens::replace($text, $names, $draw, $isBlock, $read)` | The text with each code replaced. `$read($name, $said, $typed)` is the extension's reader and answers a `TextToken` or the reason it is not recognised; `$draw($token)` answers the markup, an empty string when there is nothing to show; `$isBlock($token)` says which codes are blocks. A code with nothing to show and the lines it leaves empty go exactly as the core's do. |
| `TextToken` (`administrator/src/Service/Catalog/TextToken.php`) | One code as its reader read it: `name`, `typed`, `id`, `detail` (a word it names in place of a number), `options` and `ids` (every number of a code that names several, `{xcards 31,32}` giving 31 and 32, its `id` the first); `option()` and `show()` read an option |
| `TextVariables::detail($detail, $details)` | A product's detail as a shortcode shows it, with the shop's words and units: "0,6 kg", "40 x 30 x 5 cm"; `$details` is the product's row of `ProductDetails::of()` |
| `FieldValues::carried($itemIds, $fieldIds)` | The values of these fields that these products carry, exactly what `{afield}` prints, whoever may open them; `FieldValues::of()` answers the same for the products the visitor may open |
| `CardAssets` (`site/src/Helper/CardAssets.php`) | The shop's files a product card needs on a page, the one list every place that draws the shop's cards loads: `cards($document, $sells)` for whole cards, `parts($document, $buy)` for a card's price or button on their own, `buy($document)` for the buy form's scripts and the token their posts carry |

## What happens next

Nothing is stored: a shortcode is drawn each time its text is shown, from the shop as it is then. A text keeps the
shortcodes as written, in the language tables of its record.

## What can go wrong

| What you see | The usual cause |
|---|---|
| A shortcode shows as typed | **System - Alfa Commerce Sync** is disabled, the text does not run Joomla's content plugins, it is not one of the five names (`{afeild 3}` and the names of earlier builds included), or it is written with another product's number |
| `{afield 3}` prints nothing in an article or a category's description | A field names the product of the page it is on, and such a text has none |
| `{afield 3}` prints nothing on a product | The product has no value of field 3, or the number is not the field's (the **Fields** list shows the ID) |
| The payment block is not in the buy box | A text printed on the product's page, a section of the shop's, one of the product's own or its description, holds `{apayment}` with no method's number and no `show=`: the block is drawn there, once. `{apayment show=label}` and `{apayment 2}` leave it in the buy box |
| `{apayment 2}` shows a method the buy box leaves out | The method's **Show on the product page** is **No**: the switch governs the block alone, and a shortcode that names a method by its number shows it |
| `{apayment}` in an article lists a method the product page leaves out | Outside a product's page the methods are those that apply to every product and to the visitor, whatever their **Show on the product page** |
