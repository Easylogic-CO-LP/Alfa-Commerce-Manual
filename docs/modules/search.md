---
sidebar_position: 5
title: The search module
description: The shop's search box and the list of results that opens under it as the shopper types, what each setting does, the colours, where a search leads, the module's log, and what a template override must keep.
---

# The search module

<AlfaVersion verified="3.0.0" />

## What it does

The search module (`mod_alfa_search`, **Alfa Search**, shipped with Alfa Commerce) is the shop's search box, usually in
the page's header. While the shopper types, a list of what the shop finds opens under the box. Enter, or the box's
button **Search**, opens the shop's listing of the whole catalogue with the same words (see
[The product listing](../services/listing.md)), with JavaScript off too. The box's own text reads **Search**, and ends
with an ellipsis where the box is narrower than it.

Products are found as the listing finds them: in the shop's own search index, or by the search engine the shop has
chosen (see [Search engine plugins](../plugins/search-plugins.md)).

## The list under the box

The search runs 300 ms after the last key, from the number of characters the module asks for and up to 100; a longer
text says "Search term is too long". The list shows, from the top:

1. **Suggestions**: words that complete what is typed, when the shop's search engine offers them. A click on one puts
   it in the box and searches for it. The shop's own search offers none.
2. **Products**: the 50 best matches at most. Each shows the product's first picture (or the shop's placeholder, when
   the shop shows placeholders for products), its name and the start of its short description, and leads to its page.
   The list shows no prices.
3. **Categories** and **Manufacturers**, when the module shows them: their name and the start of their description.
   Each leads to its products. They are found by their name, or by the search engine when it searches them.

When nothing matches, the list says "No results found". While the shop builds its search index, it says above the
results: "The shop is preparing its search: some products may not show here yet."

Escape or a click elsewhere closes the list, and the words stay in the box. The key `/` puts the cursor in the page's
first search box, when the shopper is not typing in a field. A screen reader hears how many results a search found.

## The settings

The **Module** tab:

| Setting | What it does | Default |
|---|---|---|
| **Title per language** | One box per language of the site, each holding the module's title in that language. A language left empty shows the module's **Title**, which stays the module's name in the list of modules | Empty |
| **Enter minimum amount of characters for search to work** | How many characters the list waits for. 1 counts as 2, since one character is not searched | 2 |
| **Show description** | The start of each result's description, as plain text | Yes |
| **Description limit** | Its length in characters, the three dots of a longer one included | 50 |
| **Show categories**, **Categories limit** | The categories that match, and how many at most | No, 6 |
| **Show manufacturers**, **Manufacturers limit** | The manufacturers that match, and how many at most | No, 6 |
| **Show suggestions**, **Suggestions limit** | The search engine's suggestions, and how many at most | Yes, 8 |
| **Image shown when module loads results** | What shows at the end of the box while the search runs: **Image** (chosen under **Select Loading Image**), **Inline SVG** (written under **Enter Inline SVG**), **None** or **Default**, a turning ring | Default |

The **Style** tab holds the colours and the shape. Each is a custom property of the module, and an empty one follows
the storefront's palette. A filled colour applies to the light page only; each has a **(dark)** twin for the page in
dark mode, and an empty twin takes the palette's dark colour:

| Setting | Custom property | What it colours |
|---|---|---|
| **Background** | `--alfa-search-surface` | The ground of the list |
| **Text** | `--alfa-search-surface-color` | Writing inside the module; empty follows the page's text colour |
| **Secondary text** | `--alfa-search-muted` | The descriptions under the results and the messages |
| **Lines and borders** | `--alfa-search-hairline` | The lines and borders of the list and the suggestions |
| **Corner radius** | `--alfa-search-radius` | The rounding of the list's lower corners, 0 to 80 pixels. It has no dark twin |

The **Advanced** tab holds **Layout** and **Module Class**. The module has no cache setting and is never cached: what
it draws holds the visitor's own search words, and Joomla's module cache would serve one visitor's copy to the next.
An update of Alfa Commerce takes the cache setting off a search module that was saved with one.

### More than one search module

A site can have several search modules, on one page too. Each has its own box, list, loading image and colours, and
each list follows the settings of its own module: the request that reads it names the module. A module answers while it
is published, its **Start Publishing** and **Finish Publishing** included, to the visitors its **Access** admits,
whatever pages it is assigned to.

## What happens next

The list is read from the module's own address, with the words as `query`:

```text
index.php?option=com_ajax&module=alfa_search&method=get&format=json&module_id=<module id>
```

The answer's `data` holds the words searched (`query`), the list as the layout `result.php` drew it (`html`), the
number of products, categories and manufacturers in it (`count`) and the `suggestions`. A request that names no module
is answered with the settings of the first search module shown to the visitor on the site's home page, in the order of
the positions' names and of the modules in a position, and with the defaults of the tables above when the home page
has none.

A request the module does not answer says why in its `message`, and the list shows that sentence:

| Status | `message` | When |
|---|---|---|
| 400 | "Please enter a search term" | Nothing in `query` can be searched |
| 400 | "Search term must be at least 3 characters" | Fewer characters than the module asks for, the number it asks for in the sentence |
| 400 | "Search term is too long" | More than 100 characters |
| 400 | "The search could not be read: the request sent a list where one value is expected." | `query` or `module_id` is a list |
| 404 | "Search module not found" | `module_id` is no search module, or one that is not published now or not for this visitor |

These are refusals, and the log says nothing of them. A search that failed answers 500, and the list says "An error
occurred during search".

The module writes such a failure to a file of its own in Joomla's log folder,
`administrator/logs/mod_alfa_search.php`, with the reason. When one part of the search fails, the products or the
categories or the manufacturers, the list shows the others, and the reason is in `com_alfa_general.php` in the same
folder.

## For a template override

The module has two layouts, in `tmpl/`, overridden in the template's `html/mod_alfa_search/`: `default.php`, the box,
and `result.php`, the list. With an alternative **Layout** on the **Advanced** tab, the list is still drawn by
`result.php`.

An override of `default.php` keeps these, or the box does nothing while the shopper types:

- the class `alfasearch-wrapper` on the outer element, with the rest inside it: the script wires every such element
  on the page, each on its own;
- the class `searchbar` on the field, inside the `<form>`, and `searchbar-popup` on the element the list is drawn in;
- `data-action` on the form, the address the list is read from. The module gives it to the layout as `$ajaxAction`,
  with the module's number in it.

It keeps these too, or a part stops working:

- `method="get"` and `action` on the form (the module gives the address to the layout as `$formAction`), and the
  field's name `filter[search]`: where Enter leads;
- `GetForm::addressFields($formAction)` printed inside the form: with Joomla's **Search Engine Friendly URLs** off,
  Enter opens the home page without it (see
  [The forms that open a list](../services/listing.md#the-forms-that-open-a-list));
- `data-minchars`, `data-error` and `data-too-long` on the form: the characters to wait for and the two messages;
- `loading-img` on the element of the loading image, which gets the class `show` while the search runs;
- `data-search-status` on the line a screen reader reads;
- the class `alfasearch-wrapper-<module id>` on the outer element, which the module's own colours are written for,
  and `alfa-app`: the shop's shared styles reach the module through it.

`result.php` receives in `$displayData`:

| Key | What it holds |
|---|---|
| `products` | The products, each with `name`, `link`, `short_desc` and `medias`, its pictures, the first one being `medias[0]->thumbnail_url` |
| `categories`, `manufacturers` | Each with `name`, `link` and `desc` |
| `suggestions` | The words, as texts. A suggestion is a button with the class `search-suggestion` and the word in `data-suggestion`, which the script reads |
| `partial` | `true` while the shop's own search could not read every product, when the layout says so above the results |
| `params` | The module's settings |

The layout shows a description as plain words through the storefront's `AlfaHelper::metaDescription()`
(`Alfa\Component\Alfa\Site\Helper\AlfaHelper`), which takes out markup and the tokens of content plugins.

The rules of `media/mod_alfa_search/css/searchbar.css` sit under `:where(.alfasearch-wrapper)`, which adds nothing to
their weight, so a template's own CSS restyles the box and the list without `!important`.

## What can go wrong

| What you see | Why |
|---|---|
| Nothing opens while typing | Fewer characters are typed than the module asks for |
| No suggestions | The shop's own search offers none: they come from a search engine plugin that does |
| The list does not follow the module's settings | A template override of `default.php` prints an address of its own in `data-action`, with no `module_id` (see [What happens next](#what-happens-next)) |
| The list says "Search module not found" | Since the page was opened, the module was unpublished, its **Finish Publishing** passed, or the visitor is no longer one its **Access** admits |
| The list says "An error occurred during search" | The search failed, or an override of `result.php` did: the module's log says why |
| The list says "The shop is preparing its search: some products may not show here yet." | The shop's search index is being built (see [The shop's own search index](../plugins/search-plugins.md#the-shops-own-search-index)) |
| Enter opens the home page, not the listing | Joomla's **Search Engine Friendly URLs** (Global Configuration) is off, and a template override of `default.php` does not print the address's fields (see [For a template override](#for-a-template-override)) |
