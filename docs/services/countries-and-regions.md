---
sidebar_position: 4
title: Countries and regions
description: The shop's countries and regions, Alfa Commerce's own list they come from, what an installation and an update do to them, loading a country's regions, their names in each language, the Countries/Regions screen, the REST resource and what an extension reads.
---

# Countries and regions

<AlfaVersion verified="2.3.0" />

The shop's places are its countries and the regions inside them, in one tree, on the **Countries/Regions** screen
(**Market** in the menu). The checkout's country field offers the published ones, and prices, taxes, discounts and
payment and shipping methods can be limited to places (see [Glossary](../reference/glossary.md)). The countries and
their regions come from Alfa Commerce's own list; the shop publishes the ones it serves.

## What it does

### The list

Alfa Commerce keeps one list of countries and regions, in every language Joomla offers, with a version of its own:
this release brings version 2026.11.1. It holds 250 countries, each with its two-letter and three-letter codes and,
where it has one, its default currency, and the regions of 200 of them, 5,027 in all, each with its ISO 3166-2 code,
inside its country or inside a larger region of it.

The package carries the countries, with their English names. A country's regions, and the names in every other
language, are files on `cdn.alfacommerce.gr`, each taken only when it is exactly the file the release names; a
download that fails, or brings anything else, changes nothing. A storefront request never asks `cdn.alfacommerce.gr`:
the shop's places and their names are in its own database.

### What an installation and an update do

Every installation and every update apply the list the package carries, in one transaction; a failure leaves every
place as it was, and the next installation applies the list again.

- **Every place keeps its number.** The addresses, orders, price rows and rules that name a place keep naming it.
- **Nothing the shop changed is written over.** A name or a code still as the list gave it follows the list; one the
  shop changed stays the shop's.
- **Nothing is deleted, moved, published or unpublished.** A place the shop made itself is never touched.
- **A missing country is added, unpublished.** A new shop gets every country of the list, one of them published and the
  others unpublished, and no regions. Later, a country is added only when a newer list brings it, so a country staff
  deleted is not brought back.
- **A place the list no longer has is marked retired.** It keeps its row, its names and its state, with the day the
  shop learned it; one the list has again is no longer marked.

An update from the 2.2.x line also moves each place's name into the places' language tables, one name per language,
and links the shop's places to the list by their codes, never by their names: a country by its two letters, when no
other country of the shop has them, and a region by its ISO 3166-2 code inside its country, when that country's regions
are loaded. A place named as the list names it, or still exactly as an earlier installation wrote it, takes the list's
names and follows the list from then on; any other name is the shop's and stays. The four rows an earlier installation
kept because they are no ISO country are marked retired. When more than one place of the shop holds the code of a
place of the list, none of them is linked: keep one with that code (give the others another code, or delete them), and
the next installation links it. The update page names
the places whose names the shop kept, the places marked retired and the codes held more than once.

A newer version of the list reaches a shop with the next release of Alfa Commerce: its update applies it once, to the
countries, to the regions of the countries the shop loaded and to the names in its languages. Nothing checks for a
newer list in between.

### Names in each language

A place's name is per language, as every translated name of the shop: the place form has one box for each content
language. The package carries the countries' English names. Every other content language of the site gets its names
as a background task, one for each language, which the **Background** screen shows as "Download the names of the
countries and regions in a language": the installation and every update ask for it, and so does a content language
added later (the plugin System - Alfa Commerce Sync asks when the language is saved). Until its names are in, a
language shows the English names. A shop without a connection to `cdn.alfacommerce.gr` types the names, language by
language, in each place's form. The task never writes over a name the shop changed.

### Loading a country's regions

A country's regions are added when staff ask for them: select the country, or several, on **Countries/Regions** and
press **Load regions**. For each country the regions are downloaded from `cdn.alfacommerce.gr` on the click, the same
for every country, and added unpublished, inside the country and inside their larger region. For example, choose a
country and press **Load regions**: its regions are added unpublished, and you publish the ones you serve. A region the
shop already has keeps its number, and the names and the code the shop gave it; a region the list no longer has is
kept as it is and marked retired. The names of the new regions in the other content languages arrive the same way as
the countries' names.

One message for each country says what was done: how many regions were added, unpublished, and how many were already
there; how many keep the names the shop gave them; how many the list no longer has; how many were not added because
the region they sit in is not in the shop (load the regions again once it is back, or add them by hand). A country the
list has no regions for, or a place that is not a country of the list, is said so, and nothing is added.

When the regions cannot be downloaded, nothing is changed and the message says so: press **Load regions** again later,
or add the regions by hand with **New**, the country as their **Parent Place**. Once `cdn.alfacommerce.gr` cannot be
reached, the other countries of the same press are said so at once, without a wait for each. **Load regions** needs
the permission **Places: Create**.

### The Countries/Regions screen

The list shows the drag handle, **Status**, **Name**, **Code2**, **Code3**, **Currency** and the ID. The name of a
place inside another carries a dash for each level above it. **Code2** holds a country's two letters, or a region's
ISO 3166-2 code. A badge after the name says where a place stands with the list: **Retired** (its title says since
when the list no longer has it) or **Own**, a place that is not linked to the list. A place of the list carries no
badge.

The search finds a place by a part of its name, in the language of the screen, or by its exact code (a country's two
or three letters, a region's ISO 3166-2 code), at any depth; `id:12` finds one place. The filter **Origin** keeps
**From the list**, **Made in the shop** or **Retired from the list**. Above the list, one line gives a tip.

The form of a place, **Country/Region** (**New** opens it empty):

| Field | What it does |
|---|---|
| **Name** | The place's name in each language of the shop, as shoppers read it at checkout and on their addresses. A name you change stays yours: an update of the list never writes over it. |
| **Parent Place** | The place it is inside, or **No parent place** for a country. It lists every country, whatever its state, and the published places inside the published countries, never the place itself or one inside it. |
| **Code**, **Code3** | A country's ISO 3166-1 codes, two and three letters, stored in capitals. Only a country has them. |
| **ISO 3166-2 code** | Optional, for a place inside a country: its code, its country's two letters, a hyphen and one to three letters or digits, stored in capitals. A code of another country is refused. |
| **Default Currency** | The currency a country normally uses |
| **Status** | Only a published place is offered: a place inside one that is not published is not offered either |
| **Key in the list** | Read only, shown for a place of the list: its key there, which never changes. An update finds the place by it, keeping its number and the names and codes you changed. |
| **Retired from the list** | Read only, shown once the list no longer has the place: the day the shop learned it. The place stays as it is, with its addresses, orders and rules; unpublish it when you no longer offer it. |

The form has no description and no date of change: a place has neither.

### A place in use is not deleted

A place that an order or a customer's address uses is never deleted, in the administrator or over the REST API. The
delete names each such place with how many orders and customer addresses use it, and deletes nothing: "Nothing was
deleted: ... is used by 3 orders and 12 customer addresses. An order and a customer's address keep the place they were
saved with, so a place they use stays. Unpublish such a place instead: it is no longer offered, for example at
checkout, while the orders and addresses that use it keep showing it." An address holds a place in the column of each
checkout field of the place type, and an order holds one only through its delivery and invoice addresses, so the
check reads the addresses. Each such column carries a key that starts with it: the installation adds one where a
column has none, and a new place field's column gets its key when the field is saved. A column the installation could
not key is named in a warning on the installation page and in the maintenance log; the delete still checks it, more
slowly.

A place that has places inside it, or is the last place a discount, a tax, a payment method or a shipping method
names, is not deleted either (see [REST API](../api/overview.md)).

## When it is used

- At the checkout: the country field offers the published countries and the published places inside them, each level
  by name in the shopper's language. A place under one that is not published is not offered.
- In the pickers of the administrator (the discount and tax forms, the payment and shipping methods, the carrier
  zones, the country field's settings, the prices editor): the places the storefront offers, and a place the record
  already holds, named with its state ("(unpublished)").
- On an order and an address, a place is labelled with its name and the names of the places above it, in the reader's
  language, whatever its state, so a stored address keeps its label.
- When a price, a discount, a tax or a shipping method is matched to a buyer's place: the place and every place above
  it, nearest first (see [Pricing](./pricing.md)).

None of these reads the whole places table: each reads the places it shows or asks about, one read per level.

## What you must provide

Publish the countries you sell to, load the regions of those whose regions you need, and publish the regions you
serve. A shop without a connection to `cdn.alfacommerce.gr` adds its regions with **New** and types the names in each
language.

### As an extension developer

A place's name is not a column of `#__alfa_places`. Read it through `PlaceTree`
(`Alfa\Component\Alfa\Site\Service\Place\PlaceTree`), in the language of the request, else the shop's default
language:

| Call | What it answers |
|---|---|
| `PlaceTree::name(int $placeId): ?string` | A place's name; `null` for 0 or an unknown id |
| `PlaceTree::names(array $placeIds): array` | The names of several places, read together: id to name, for the ids that exist |
| `PlaceTree::label(int $placeId): string` | A place's name followed by the names of the places above it, up to five, joined by a comma; `''` for a place that does not exist. A place of any state is labelled. |
| `PlaceTree::countryOf(int $placeId): ?array` | The country of a place, with its ISO 3166-1 codes: see [Calling core](../plugins/calling-core.md#the-shops-data) |

The names are kept in `#__alfa_places_<language>` (`id_place`, `name`) for a reader of the database. A form of your
own that picks places uses the field type `places` (`PlacesField`, `administrator/src/Field/`): it lists the places
the storefront offers, keeps a place the record already holds, named with its state, and never reads the whole table.
With `allStates="true"` it is a parent picker: every country, whatever its state, then the offered places, never the
place itself or one inside it. The field type `categories` with `model="places"` lists places without that rule.

## What happens next

| What | Where it is kept |
|---|---|
| The places | `#__alfa_places`: `parent_id`, `code2` and `code3` (a country), `subdivision_code` (a place inside a country), `currency_id`, `state`; `source_key`, the place's key in the list (unique, `NULL` for a place the shop made); `source_retired`, the day the list dropped it; `source_record`, what the list last gave it (JSON), so a name or a code the shop changed is never written over |
| The names | `#__alfa_places_<language>` (`id_place`, `name`) |
| The list's version the shop applied | The `#__alfa_meta` row `places.release` |
| Where each content language's names stand | The `#__alfa_meta` row `places.names` |
| What an installation or a load did | The places log, `com_alfa_places.php` in Joomla's log folder, and the maintenance log |

Over the REST API a place's name follows the request's language and is written per language in `translations`; a
place carries `source_key` and `source_retired`, read only. See
[Customers and configuration](../api/customers-and-configuration.md#places).

## What can go wrong

| What you see | The usual cause |
|---|---|
| **Load regions** says the regions could not be loaded | `cdn.alfacommerce.gr` could not be reached, does not have the file, or sent another file than the one the release names; the message says which. Nothing was changed: press it again later, or add the regions with **New**. |
| A language shows the countries' English names | Its names task waits or failed: see the **Background** screen. Type the names in the place's form where the shop has no connection. |
| A place cannot be deleted | An order or a customer's address uses it, places are inside it, or it is the last place of a rule or a method: unpublish it instead |
| A country is not offered at checkout | It is not published |
| A region is not offered at checkout | It, or a place above it, is not published |
| The update page names codes held more than once | Two places of the shop have the code of one country of the list: keep one with that code, and the next installation links it |
| A place shows **Own** | It is not linked to the list: the shop made it, or an update could not link it by its codes |

## Not documented yet

- The files of the list on `cdn.alfacommerce.gr`, one by one.
