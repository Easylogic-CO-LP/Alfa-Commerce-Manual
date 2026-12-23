---
sidebar_position: 8
title: Multilingual and Translations
description: How Alfa Commerce stores translated content, which language is shown when a translation is missing and what the Options change, how aliases work, what keeps the visitor's page when the language is switched, and where language files live.
---

# Multilingual and Translations

<AlfaVersion verified="3.0.0" />

A shop can show its items, categories and other records in several languages. This page explains where the
translated text is stored, which language a reader sees, and what your code must do to read and write it.

Two different things are called "language" in a Joomla site. Keep them apart:

- **Content** is what the shop wrote: an item's name, a category's description, an order status's name. This page is
  mostly about content.
- **Interface text** is what the software says: labels, buttons, messages. It comes from language files. See
  [Language files and language packs](#language-files-and-language-packs).

## What it does

### Where translated content is stored

A translatable record is split in two. The main table keeps what is the same in every language (the SKU, the
weight, the state). The text is kept in one extra table per **published content language** (a language
published in Joomla under Content Languages), named `<base table>_<language>`:

```text
#__alfa_items            id, sku, weight, state ...      no name, no alias
#__alfa_items_en_gb      id_item, name, alias, short_desc, full_desc, meta_title ...
#__alfa_items_el_gr      id_item, name, alias, short_desc, full_desc, meta_title ...
```

The language part is Joomla's language tag in lower case with an underscore: `en-GB` becomes `en_gb`. Each
language table has one key column that holds the id of the base record (`id_item` above) and one column per
translated field.

Nineteen base tables have language tables.

| Base table | Key column in its language tables |
|---|---|
| `#__alfa_items` | `id_item` |
| `#__alfa_categories` | `id_category` |
| `#__alfa_manufacturers` | `id_manufacturer` |
| `#__alfa_item_fields` | `id_item_field` |
| `#__alfa_item_field_values` | `id_item_field_value` |
| `#__alfa_item_combinations` | `id_item_combination` |
| `#__alfa_item_sections` | `id_item_section` |
| `#__alfa_labels` | `id_label` |
| `#__alfa_page_sections` | `id_page_section` |
| `#__alfa_places` | `id_place` |
| `#__alfa_orders_statuses` | `id_orderstatus` |
| `#__alfa_payments` | `id_payment` |
| `#__alfa_shipments` | `id_shipment` |
| `#__alfa_taxes` | `id_tax` |
| `#__alfa_discounts` | `id_discount` |
| `#__alfa_cart_rules` | `id_cart_rule` |
| `#__alfa_document_types` | `id_document_type` |
| `#__alfa_inventory_locations` | `id_inventory_location` |
| `#__alfa_form_fields` | `id_formfield` |
| `#__alfa_form_field_groups` | `id_form_field_group` |

Seventeen of them are found by reading the component's form files: a form field that carries the attributes
`multilingual_table` and `multilingual_pk` is a translated field of that table. Three have no form of their own and
are declared in code: the values of an item field, the variants of an item and a product's own sections (the
**Sections** tab of the product, title and body). A variant keeps a language row only while it overrides the item's
own text.

### How a translated field travels

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant Tables as Language tables
    actor Shopper
    Staff->>Alfa: Saves the form with name_en_gb and name_el_gr
    Alfa->>Tables: Makes any missing table or column
    Alfa->>Tables: Opens a transaction and writes one row per language
    Note over Alfa: The save is final here
    Shopper->>Alfa: Opens the page in Greek
    Alfa->>Tables: Reads the Greek text, and the default language's text
    Tables->>Alfa: Greek where there is some, else the default language
    Alfa->>Shopper: Shows the page
```

- **In the form** each translated field appears once per language, named `field_language`: `name_en_gb`,
  `alias_el_gr`. The field types `MultilingualText`, `MultilingualTextarea` and `MultilingualEditor` produce these
  names.
- **On save** `MultilingualHelper::saveMultilingualData()` sorts the posted values by language and writes one row
  into each language table.
- **Only declared fields reach a language table.** A save gives a language table its keys and its columns only from
  the fields the component's forms translate for that table, and from its alias fields (those of
  `MultilingualAliasConfig::FIELDS`, and those the caller names in `aliasFields`).
  `MultilingualHelper::declaredFields($tableName, $aliasFields)` gives that list. Any other posted key of the
  language shape (`note_en_gb` on a table that translates no `note`) is written nowhere and makes no column. A table
  the component does not declare, an extension's own, answers `null` there, and its keys are taken as they are
  posted.
- **Empty stays empty.** Each language stores only what was entered for it. A field left empty is not filled with
  another language's text, and nothing is copied when a record is saved. The reader sees the default language
  meanwhile (or, for a content text on the storefront, what the shop's Options say: see below), and the edit form
  keeps showing translators what is still missing.
- **On delete** `MultilingualHelper::deleteMultilingualData()` removes the record's rows from the language table of
  every published content language.

All of this is in `administrator/src/Helper/MultilingualHelper.php`. It writes its log lines under the category
`com_alfa.multilingual`.

### Which language is shown when a translation is missing

A read looks in the reader's language first. Where that language has no text, it shows the text of the **default
content language**. In a list query this is one expression per field:
`COALESCE(NULLIF(current, ''), NULLIF(default, ''), '')`. A record without a translation still appears in the list.

**Options**, **General**, **Languages**, **When a translation is missing in a text** decides it for the texts a shop
writes as content, on the storefront:

| Choice | What the storefront shows where the page's language has no text |
|---|---|
| **Show the default language's text** (the default) | The text of the default content language |
| **Leave it empty** | Nothing, as if the text were empty |

The texts it covers are the descriptions and meta descriptions of products, of their variants (their two
descriptions), of categories and of manufacturers, the bodies of the shop's sections on the **Sections** screen and of
a product's own sections, and the text of a product's own label. Names and titles always show the default
language's text when they are not translated, as do aliases, stock messages, the shop's labels and the New label: a
product or a section never goes without its name. The administrator, the REST API (its catalogue endpoints included)
and the command line show the default language's text wherever a text is missing, whatever the choice; a REST read
with `include=translations` keeps giving each language's own value. A change of the choice drops the pages Joomla's
page cache stored for guests, so no stored page keeps the text the shop now leaves out, or the reverse.

For example, Greek is the default language and a product has a Greek description and no English one. A visitor
reading the shop in English sees the Greek description with **Show the default language's text**, and no description
with **Leave it empty**.

A text left empty in a language stays empty: nothing is copied into a language when a record is saved. In the
administrator's forms an empty box shows faintly, as its placeholder, what a visitor of that language reads in its
place: the default language's text, for a name or a title always, for a content text while the Option shows it
(`MultilingualHelper::storefrontFallsBack()`, read by the multilingual text, textarea and editor fields). The box itself
stays empty, and a save never writes what it shows.

For a developer the rule is in `MultilingualHelper`:

| Member | What it is |
|---|---|
| `MultilingualHelper::CONTENT_TEXTS` | The content texts, by base table: `#__alfa_items` `short_desc`, `full_desc`, `meta_desc`; `#__alfa_item_combinations` `short_desc`, `full_desc`; `#__alfa_categories` and `#__alfa_manufacturers` `desc`, `meta_desc`; `#__alfa_item_sections` and `#__alfa_page_sections` `body` |
| `MultilingualHelper::contentTextFallsBack(): bool` | Whether a content text without a translation shows the default language's: on the storefront as the Options say, everywhere else always `true` |
| `MultilingualHelper::storefrontFallsBack(string $langTableBase, string $field, bool $contentText = false): bool` | Whether the storefront shows the default language's text where this text is empty: always for a name, a title, an alias and every text that is not content; for a content text as the Options say. The forms' faint placeholders follow it. |
| `MultilingualHelper::resolveTextMap($map, string $lang = ''): string` | One text of a `{language: text}` map of content (a product's own label) in the language given (`''` is the request's), falling back as `contentTextFallsBack()` says. A plain text that is not a map has no languages and is the text in every language. `resolveLangMap()`, its twin for names, always falls back |
| `MultilingualHelper::MISSING_TEXT_OPTION` | The Option's name, `missing_text_translation`, with its values `MISSING_TEXT_DEFAULT` (`default`) and `MISSING_TEXT_EMPTY` (`empty`) |

The translated reads `addMultilingualJoinToQuery()`, `getRecordsByIds()` and `getTranslatedValue()` leave the default
language out of a content text's `COALESCE` when `contentTextFallsBack()` is `false`, so every storefront model and
module that reads through them follows the Option without a change of its own.

The default content language is decided in one place, `MultilingualHelper::getDefaultLanguageTag()`. The
rule is:

1. It is the site language set in Joomla's Language Manager, when that language is also a published content
   language.
2. It is never the language of the current request. The visitor's language and the administrator's language play no
   part.
3. If the configuration is not valid (no site language is set, or the one set is not a published content language),
   it is the published content language that was created first. Administrators are warned through the notifications
   bell until the setting is fixed, and the [setup checklist](../getting-started/store-setup.md) keeps a row open for it.

`getDefaultLanguageTag()` returns the table form (`en_gb`). `getDefaultLanguageCode()` returns Joomla's form
(`en-GB`).

### Aliases

The alias is the part of an address that names a record (`blue-shirt`). In Alfa it is a translated field like any
other: each language has its own alias in its language table, and the main table has no alias column.

The alias rule:

- **An empty alias is generated.** Alfa builds it from the name in the same language and makes it unique in that
  language by adding `-2`, `-3` and so on, the first that is free. The counter always goes after the whole alias, so a
  number the name ends in is its own and is never counted on: a second category "Offers 2026" gets `offers-2026-2`,
  never `offers-2027`. An alias holds at most 255 characters: a longer one is cut, and one at the limit is cut to make
  room for its counter (a second 255-character alias is its first 253 characters, then `-2`), on whole letters and
  never ending in a hyphen. One rule gives the next free name everywhere a name must be free, `FreeName::after()`
  (`administrator/src/Helper/FreeName.php`): aliases, page section keys, checkout field names and uploaded picture
  names, each with its own limit.
- **It is spelled by its language, whoever saves it.** An alias is written in Latin letters by the rules of the language
  it is kept in, never of the person who works: a Greek name makes one alias from an English administrator and from a
  Greek one. On a site of one language (Joomla's language filter off) the alias of the default content language takes the
  site language's rules, as Joomla's own content does, also when the site language is not a published content language.
  With Joomla's **Unicode Aliases** on, an alias keeps its own script.
  `MultilingualHelper::aliasOf(string $text, string $langCode): string` answers the alias a save makes of a text in one
  language's row, and writes nothing.
- **A name saved without its alias gets one.** A save that sends a name and no alias for a language where the record
  has none stored, as a REST create or `PATCH` with names alone does, makes the alias from that name, as the form does
  for an alias left empty. A product, a category or a manufacturer created over the API with its names alone has its
  address in every language it is named in. An alias already stored is kept.
- **A typed alias is never renamed.** Alfa only makes it fit for an address, as Joomla does (`OutputFilter`: lower
  case, a hyphen for a space), and never adds a number to it.
- **A save that would give two records one address is refused.** Before anything is written, the model asks
  `MultilingualHelper::aliasClashes()`. If the save would create a clash in any language, the save stops with a
  message that names the alias, the language and the other record. The administrator models of items, categories
  and manufacturers do this.
- **A clash that already existed is kept.** The save goes ahead, nothing is renamed, and a warning names it.

A record answers in each language at its own alias, or at its default language alias when it has none in that
language. Both count when Alfa looks for a clash.

A product, a category or a manufacturer with neither is named in its links by its number (`/shop/tops/6`), and that
address opens it, its subcategories' and its products' addresses under it too. A record has no alias in a language when
its name there has no letter or digit to make one from, and when it has no name there.

An alias may be a number too, as that of a product called 501. A part of an address names, in this order:

1. the record whose alias it is;
2. for a number, the record with no alias that has that number;
3. for a number, any record that has it, so an address by number opens a record that has an alias as well.

When a record with no alias has the number that another one uses as its alias at the same place (in the same category,
or a product below it; at the top, any product; among the manufacturers, another manufacturer), the address is the
other's. Where a category with no alias and a product with none have the same number at one place, the address is the
category's. Give such a record an alias.

Two categories under different parents may have one alias. The address at the top opens the one at the top, and the
other opens under its parent.

Where an alias must be unique is set in `administrator/src/Helper/MultilingualAliasConfig.php`:

| Table | Unique within |
|---|---|
| `#__alfa_items` | The whole language (an item can be in many categories) |
| `#__alfa_manufacturers` | The whole language |
| `#__alfa_categories` | The same parent category (`parent_id`) |
| `#__alfa_item_field_values` | The same field (`item_field_id`) |

## When it is used

### When the language tables are created

The language tables exist for the content languages that are **published now**. One routine makes them all,
`SyncHelper::syncLanguageSchema()`: it creates missing tables, adds missing columns and never drops anything. It
then gives the records the installation created (the order statuses and the system form fields) their names in the
new language.

It runs:

- when Alfa Commerce is installed or updated,
- when a content language is saved, or published from the Content Languages list (the `alfasync` system plugin,
  `plugins/system/alfasync`, listens for both),
- after an Alfa Commerce language pack is installed or updated,
- during Clear everything, when it makes Alfa's tables again,
- when staff press **Language tables** on the **Maintenance** tab of **Tools**.

A save can also be the first write in a language the routine has not reached. For that case
`saveMultilingualData()` makes the tables and columns it is about to write, before it opens its transaction.

Keep the `alfasync` plugin enabled. Without it a newly published language gets its tables only at the next update,
when staff run **Language tables** or **Backfill empty translations**, or one table at a time as records are saved.

### The two tools

Both are on the **Maintenance** tab of **Tools** in the back office.

| Tool | What it does |
|---|---|
| **Language tables** | Creates any missing language table and column for every translatable table. Safe to run again |
| **Backfill empty translations** | Copies texts, one time, into every box left empty in a language. The records of the forms (products, categories, manufacturers and the others) take the first language that has a text, the default language first, so an empty default language is filled from another one too, as after an import of products in English only while Greek is the default language. A product's own sections, its variants' texts and the values of the item fields take the default language's text alone, and for them the default language is never filled from another one. It never overwrites a translation, makes copied aliases unique per language (an item field value's within its field), and works through 500 records at a time. It makes missing language tables first |

The backfill copies text only when staff run it: nothing is copied when a record is saved. A copy is a text of its
own from then on: a later change of the text it was copied from does not reach it. For example, a product has a Greek
description only and the backfill copies it into English; when the Greek description changes a month later, the English
one keeps the old text until it is changed too. Left empty, the English box would have shown the current Greek text
(for a description, while the Option shows the default language's). A variant's language row
overrides its product's text in that language, which is why those three take the default language's text alone: a
text written in another language never starts overriding the product's text in a language it was not written for.

When a content language is published after the shop has content, an information notification (not a warning) tells
staff how many records have no text of their own in it yet, and that nothing needs to be done for them: wherever a box
is empty in that language, its visitors already see the default language's text (for descriptions, while the Option
shows it), and the box shows it faintly to staff. It names **Backfill empty translations** only as the way to copy the
texts one time, and links to the **Maintenance** tab of **Tools** (`ContentLanguageAddedNotice`). It counts the records
of the forms' tables, and never runs the backfill.

## What you must provide

### To make a field of your form translatable

Declare it in the form XML with one of the multilingual field types, the base table and the key column of its
language tables. This is the item's short description, from `administrator/forms/item.xml`:

```xml
<field name="short_desc" type="MultilingualEditor"
       multilingual_table="#__alfa_items" multilingual_pk="id_item"
       cols="30" rows="3" editor="|" buttons="true" filter="Joomla\CMS\Component\ComponentHelper::filterText"
       label="COM_ALFA_FORM_LBL_ITEM_SHORT_DESC"
       description="COM_ALFA_FORM_DESC_ITEM_SHORT_DESC"/>
```

### To read translated content

| You want to | Use |
|---|---|
| Fill an edit form with every language's values | `MultilingualHelper::bindMultilingualToItem($item, $currentId, $primaryColumnName, $tableName)` |
| Add translated columns to a list query, with the fallback to the default language (for a content text on the storefront, as the Options say) | `MultilingualHelper::addMultilingualJoinToQuery()` |
| Read one field of one record in one language | `MultilingualHelper::getTranslatedValue($id, $tableName, $primaryColumnName, $field, $langTag)` |
| Read one text of a `{language: text}` map: a name, or content the shop writes | `MultilingualHelper::resolveLangMap($map, $lang)` for a name, `MultilingualHelper::resolveTextMap($map, $lang)` for content |
| Know the reader's content language | `MultilingualHelper::getCurrentLanguageTag()` |
| Know the default content language | `MultilingualHelper::getDefaultLanguageTag()` |

Never read a name or an alias from the main table. It is not there.

### If you save inside your own transaction

Making a table or adding a column cannot be part of a transaction: MySQL commits the open transaction first. So
Alfa refuses to change a language table while a transaction is open, with an exception. If your code opens a
transaction and then calls `saveMultilingualData()`, make the tables first:

```php
use Alfa\Component\Alfa\Administrator\Helper\MultilingualAliasConfig;
use Alfa\Component\Alfa\Administrator\Helper\MultilingualHelper;
use Alfa\Component\Alfa\Administrator\Helper\TransactionState;

// 1. Before any transaction: make the language tables and columns this save needs.
MultilingualHelper::ensureLangSchemaForData(
    tableName:         '#__alfa_categories',
    primaryColumnName: 'id_category',
    data:              $data,
);

// 2. Now open the transaction and save.
$db->transactionStart(true);

try {
    // ... your other writes ...

    MultilingualHelper::saveMultilingualData(
        currentId:         $categoryId,
        primaryColumnName: 'id_category',
        tableName:         '#__alfa_categories',
        data:              $data,
        aliasFields:       MultilingualAliasConfig::FIELDS['#__alfa_categories'],
        aliasUniqueScope:  MultilingualAliasConfig::SCOPE['#__alfa_categories'],
    );
} catch (\Throwable $e) {
    TransactionState::rollBackLevel(db: $db, failure: $e);

    throw $e;
}

TransactionState::commitLevel($db);
```

`$data` is the form data with its `field_language` keys, `$categoryId` the id of the saved record and `$db` the
database driver. The transaction rules are explained in [Architecture overview](overview.md).

The label, tax and shipping method models save this way: they extend the language tables first, then write the
record's row and its names in one transaction, so a save that ends between the two keeps neither, never a label
without its name. Their delete removes the language rows inside the transaction that removes the record.

### To give a module a title per language

Every Alfa module (cart, catalogue, categories, filters, items, manufacturers, search) opens its **Module** tab with
**Title per language**: the field `title_i18n`, a `MultilingualText` field without
`multilingual_table`, which keeps a `{language: text}` map in the module's parameters instead of language tables.
Its attribute `hint_from="title"` shows the module's own **Title** as every box's placeholder. The module's dispatcher
puts the page language's title on the module before Joomla draws it; a language left empty keeps the **Title**, which
stays the module's name in the list of modules. A tab's **Label** in the catalogue module is kept the same way,
except that a language left empty shows the label of the default language, else of another language that has one; a
label written as one text stands for every language.

```xml
<field name="title_i18n" type="MultilingualText"
       addfieldprefix="Alfa\Component\Alfa\Administrator\Field"
       hint_from="title"
       label="MOD_ALFA_CATALOG_TITLE_I18N_LBL"
       description="MOD_ALFA_CATALOG_TITLE_I18N_DESC"/>
```

## What happens next

### Language switching and associations

Joomla's language switcher asks the component for the address of the same page in each language. Alfa answers
through `AssociationsHelper` (registered in `administrator/services/provider.php`), which hands the question to
`site/src/Helper/AssociationHelper.php`. A record keeps one id in every language, so the same id is the page in each
of them, and switching keeps the visitor on the page they are reading:

- a product, a manufacturer's page and the product list (of a category or of the whole catalogue);
- the pages read under a menu item of each language: the customer's orders (**My orders**) and one order, the
  account's details (**User Info**), the cart, the registration and the manufacturers list. The page of a completed
  order, whose address carries the order's key, switches to the cart page of the other language: the key never
  leaves the customer's own address.

Every other page answers nothing, and Joomla falls back to its menu item associations. On the product list the
switch keeps how the visitor arranged it: the filters they set (ids and numbers, the same in every language), the
sort, the page size and the page they were on travel to the other language, the filter keys the listing accepts and
nothing else. The search words do not: words in one language mean nothing in another, and carried over they would
run as a new search in it.

When an address is built for another language (it carries `lang`), the storefront router reads the alias in that
language, so each language's link uses its own alias.

### The API

The REST API accepts a `lang` parameter in the address. It chooses the content language of the answer and leaves the
language of the API's own messages alone. Without `lang`, or with a language the shop does not publish, the answer is
in the default content language, and the `Content-Language` header names the language of the answer. A read with
`include=translations` also gives every language's texts in a `translations` object, and a write sends its texts in
that same object: a body key with a language suffix (`name_el_gr`) is refused with 422. See
[REST API](../api/overview.md#reading).

### Documents and e-mails

An order remembers the language it was placed in. The e-mails of an order that has no language of its
own, and the documents issued in the back office, are in the default content language. It is never the language of
the staff member who sends or issues them. In an order e-mail each of the status's texts that is empty in the order's
language is taken from the default content language: its name, its name for the customer, and each recipient's e-mail
(its subject and content blocks together). See [Order e-mails](order-emails.md) and [Documents](../services/documents.md).

### Notifications in each reader's language

A notification is stored as a language key with its parameters, not as finished text. It is translated
when it is shown, so a staff member working in Greek and one working in English read the same notification, each in
their own language. The row also keeps the text as first written, in the shop's default administrator language.
That copy is shown only when the reader's language can no longer resolve the key, for example after the extension
that owns it was removed. A plugin builds such a text with `NotificationText`
(`administrator/src/Helper/NotificationText.php`).

## Language files and language packs

- **Core ships English only**. Every other language is a separate language pack, a Joomla package
  named `pkg_alfacommerce_<tag>`, for example `pkg_alfacommerce_el-GR`.
- **Language files live in Joomla's own language folders**: `administrator/language/<tag>/` for the
  component, its guided tours and its plugins, and `language/<tag>/` for the storefront and the modules. The
  component keeps no language folder of its own on an installed site.
- **The component's files** are `com_alfa.ini` and `com_alfa.sys.ini`, plus `com_alfa.tours.ini`, which holds the
  texts of all the guided tours in one file per language. A platform
  plugin (group `alfa`) loads its own language for its own screens; Alfa loads it for the guided tours only when the
  plugin has a published tour named `plg_alfa_<element>.<tour>`.
- **Each extension owns its strings.** A plugin or a module carries every string it shows in its own language
  files. The component's files hold only the component's strings. Do the same in your plugin: do not rely on a
  string of `com_alfa.ini`.
- **After a language pack is installed or updated**, Alfa updates its language tables itself. A pack's install
  script does not have to.
- **Uninstalling Alfa Commerce** also uninstalls its language packs, through Joomla's installer. Joomla's own
  language packages are not touched. A pack whose package manifest is missing is not uninstalled, because Joomla
  cannot uninstall it without the manifest either; the uninstall page says that a language pack does not include a
  package manifest, and the maintenance log names each such pack and why.

## What can go wrong

| What happens | Why |
|---|---|
| An exception says a language table "is not changed inside an open transaction" | A table or column was missing and a transaction was open. Call `ensureLangSchemaForData()` before you open it |
| A save is refused with a message about an alias | The typed alias, or the alias the record falls back to, is already another record's address in that language. Type another alias, or clear the field to let Alfa generate one |
| A link has a number where the name of a product, a category or a manufacturer is expected | The record has no alias in that language, nor in the default one (see [Aliases](#aliases)). Give it a name with a letter in it, or type an alias |
| The link of a product, a category or a manufacturer opens another one | It has no alias, and its number is the alias of the one that opens, or, for a product, the number of a category at the same place that has no alias either (see [Aliases](#aliases)). Give it an alias |
| Text shows in another language than expected | The reader's language has no text for that field, so the default content language is shown. Translate it, or run **Backfill empty translations** |
| A description or a section's text is missing on the storefront in one language, while the administrator shows it in the default language | **When a translation is missing in a text** is set to **Leave it empty**, and that text has no translation in that language. Translate it, or choose **Show the default language's text** |
| A key such as `note_en_gb` posted with a save is not stored | The component's forms do not translate that field for that table, so the save writes it nowhere. Declare the field in the form with `multilingual_table` and `multilingual_pk` |
| Untranslated text shows in an unexpected language and the bell shows a warning | Joomla's site language is not a published content language. Fix it in the Language Manager |
| The order statuses and system fields have no names in a new language | Its language tables were not made by the language routine, usually because the `alfasync` plugin is disabled. Enable it and run **Language tables** |
| A query that joins a language table fails with "Illegal mix of collations" | A table of yours has another collation. Every Alfa table, the language tables included, is `utf8mb4_unicode_ci` |
