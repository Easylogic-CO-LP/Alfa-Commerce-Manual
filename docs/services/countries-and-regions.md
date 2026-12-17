---
sidebar_position: 4
title: Countries and regions
description: The shop's countries and regions, Alfa Commerce's own list they come from, what an installation and an update do to them, loading a country's regions, their names in each language, the Countries/Regions screen, the REST resource and what an extension reads.
---

# Countries and regions

<AlfaVersion verified="3.0.0" />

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

The package carries the countries, with their English names, and a manifest that names every file of the list with its
size and fingerprint. A country's regions, with their English names, are one file a country on `cdn.alfacommerce.gr`,
and the names of the countries and regions in another language are one file a Joomla language there. A file is taken
only when it is exactly the file the release names; a download that fails, or brings anything else, changes nothing.
Every download is written in the background work's log (`com_alfa_tasks.php` in Joomla's log folder). A storefront
request never asks `cdn.alfacommerce.gr`: the shop's places and their names are in its own database.

### The tree

Every place sits inside one other place, its parent, or is a country, with no parent. A place can sit inside a country
or inside a place of a country, so the tree takes the levels a shop needs: a country, its regions, the regions inside
a region, the towns of a region. Staff add a place with **New**, choosing its **Parent Place**, and the list's regions
come in at the level the list gives them, inside their country or inside their larger region.

The shop reads the tree to a fixed depth, `PlaceTree::DEPTH`, 8: a country is level 1, and the places inside it are
levels 2 to 9.

| What | How deep it reads |
|---|---|
| The places the checkout offers (`PlaceTree::offered()`) | A published country and 7 levels inside it, levels 1 to 8 |
| A place's own chain, the place and the places above it (`PlaceTree::placesFor()`) | 8 places at most, nearest first. A place at levels 1 to 8 reaches its country, one at level 9 or below does not; this chain is what its country and its codes, its currency, a price, a tax, a discount and a method matched to the buyer's place read |
| The **Countries/Regions** list in its own order, its filter **Inside the country**, and the count of a country's regions | A country and 8 levels inside it, levels 1 to 9 |
| Loading a country's regions, which finds the places already in the shop to keep them | 8 levels inside the country, levels 2 to 9 |

A place deeper than these is kept, with its names and its addresses, and nothing refuses it as a parent. The checkout
does not offer a place below level 8. A place at level 9 is still listed, filtered and counted. A place below level 9
is not shown in the list's own order (it shows when the list is sorted by another column, such as the ID), the filter
does not reach it, and the count leaves it out.

A place takes its currency from above when it has none of its own: a place left on **From the parent place** takes
the currency of the nearest place above it that has one, among the 8 places of its chain (see **Default Currency** in
[The Countries/Regions screen](#the-countriesregions-screen)).

### The files of the list

The package's part of the list is in `administrator/components/com_alfa/files/places/`:

| File | What it holds |
|---|---|
| `manifest.json` | What the shop reads first: `version`, the list's version (`2026.11.1`); `package`, each file of the package with its size in bytes and its SHA-256; `cdn`, the address of this version's files, `https://cdn.alfacommerce.gr/com_alfa/places/2026.11.1/`; `regions`, for each country that has regions, by its key, its file (`file`), the file's size and SHA-256 as served (`bytes`, `sha256`) and once decompressed (`json`, `json_sha256`), and how many places it holds (`places`); `names`, for each language the list has names in, by its Joomla tag, its file, sizes and fingerprints in the same way, and how many names it holds (`names`); `bases`, for a language alone (`de`), the tag whose file it reads (`de-DE`) |
| `places.json` | `countries`, every country of the list: `key`, its key in the list (its two letters), which never changes; `code2`, `code3` and `numeric`, its ISO 3166-1 codes; `currency`, its default currency's three letters, empty for none; `since`, the version that first carried it; `name`, its name in English. `retired`, each key the list no longer has, with the version that dropped it (`retired`) |

On `cdn.alfacommerce.gr`, under the version's address, one file a country and one file a language, each compressed with
gzip:

| File | What it holds |
|---|---|
| `regions/<country>.json.gz`, for example `regions/GR.json.gz` | `country`, the country's key, and `places`, its places, each parent before the places inside it: `key`, its key in the list; `parent`, the key of the place it sits in, the country's or a larger region's; `level`, its level inside the country; `code`, its ISO 3166-2 code; `since`; `name`, in English |
| `names/<tag>.json.gz`, for example `names/el-GR.json.gz` | `language`, the Joomla tag, and `names`, the name of every country and region of the list in that language, by key |

Every file also carries `schema`, the shape of the files (1), and `version`. A file is taken only when it is exactly
what the manifest names:

- a file of the package by its size and SHA-256, else nothing of the list is read and the message asks to install
  Alfa Commerce again;
- a file of the CDN by its size and SHA-256 as served, or, when it came decompressed, by its decompressed size and
  SHA-256; then by its version, and by the country or the language it holds;
- only from an address that begins with `https://cdn.alfacommerce.gr/`, in the shape `regions/...` or `names/...`.

A download waits 15 seconds at most. A 4xx answer says the file is not on `cdn.alfacommerce.gr`; any other answer but
200, or none, says it could not be reached.

A content language reads the file of its own tag, else the file `bases` names for its language alone (`de-BE` reads
`de-DE`). English, and a language the list has no file for, keep the English names of the package and of the regions
files.

### What an installation and an update do

Every installation and every update apply the countries the package carries, in one transaction; a failure leaves
every place as it was, and the next installation applies the list again.

- **Every place keeps its number.** The addresses, orders, price rows and rules that name a place keep naming it.
- **Nothing the shop changed is written over.** A name or a code still as the list gave it follows the list; one the
  shop changed stays the shop's.
- **Nothing is deleted, moved, published or unpublished.** A place the shop made itself is never touched.
- **A missing country is added, unpublished.** A new shop gets every country of the list, one of them published and the
  others unpublished, and no region. Later, a country is added only when a newer list brings it, so a country staff
  deleted is not brought back. An update adds no region.
- **A place the list no longer has is marked retired.** It keeps its row, its names and its state, with the day the
  shop learned it; one the list has again is no longer marked. A region is judged so when its country's regions are
  loaded.

An update from the 2.2.x line also moves each place's name into the places' language tables, one name per language,
and links the shop's places to the list by their codes, never by their names: a country by its two letters, when no
other country of the shop has them, and a region by its ISO 3166-2 code inside its country, when that country's regions
are loaded. A region an earlier installation wrote, still exactly as it wrote it, is linked by its code at once, with
no download. A place named as the list names it in English, or still exactly as an earlier installation wrote it,
takes the list's names and follows the list from then on; any other name is the shop's and stays. The four rows an
earlier installation kept because they are no ISO country are marked retired. When more than one place of the shop
holds the code of a place of the list, none of them is linked: keep one with that code (give the others another code,
or delete them), and the next installation links it. The update page names the places whose names the shop kept, the
places marked retired and the codes held more than once.

**A newer version of the list** reaches a shop once, with the release of Alfa Commerce that brings it, and in the
background: its update applies the countries, each content language gets its names again, and the regions of every
country whose regions the shop loaded are loaded again, one background task a country ("Bring a new version of the
countries and regions list to the regions of a country"). The regions the version adds come unpublished, the names and
codes the shop changed stay, and nothing is deleted. A task whose download fails changes nothing and is tried again by
itself, an hour later at first and later at longer waits, until its file comes. Nothing checks for a newer list in
between.

### Names in each language

A place's name is per language, as every translated name of the shop: the place form has one box for each content
language. Every content language starts with the English names: the package's for the countries, a country's region
file's for its regions. Every content language other than English, Greek included, then gets its names as a background
task, one a language, which the **Background** screen shows as "Download the names of the countries and regions in a
language", about "The names of the countries and regions in ...", naming the language by its title as Joomla's content
languages show it. It is asked by the installation, by an update that brings another version of the list, by a content
language added later (the plugin System - Alfa Commerce Sync asks when the language is saved) and after a country's
regions are loaded; nobody presses anything for it. Until it ends, the language shows the English names. The task never
writes over a name the shop changed.

A names download that fails changes nothing, and the language keeps the names it has. The task is tried again by
itself, an hour later the first time and a day later after that, and once a day after the background runner gives up,
until the names come. While it waits, a line above the list on **Countries/Regions** names the language and why:
"The names of the countries and regions in ... could not be downloaded: ... Nothing changed: the download is tried
again later by itself, first after an hour, then once a day, until it succeeds." A shop without a connection to
`cdn.alfacommerce.gr` types the names, language by language, in each place's form.

### Loading a country's regions

A country's regions are added when staff ask for them, on **Countries/Regions**: **Load regions** on the country's own
row, or **Load regions** in the toolbar for the countries ticked. For each country the regions are downloaded from
`cdn.alfacommerce.gr` on the click, the same for every country, and added unpublished, inside the country and inside
their larger region. For example, choose a country and press **Load regions**: its regions are added unpublished, and
you publish the ones you serve. A region the shop already has keeps its number, and the names and the code the shop
gave it; a region the list no longer has is kept as it is and marked retired. The new regions get their names in the
other content languages in the background: "The new regions get their names in the background (Background), in these
languages: ...", each language named by its title, never by its tag.

One message for each country says what was done: how many regions were added, unpublished, and how many were already
there; how many keep the names the shop gave them; how many the list no longer has; how many were not added because
the region they sit in is not in the shop (load the regions again once it is back, or add them by hand). A place that
is not a country of the list is said so, and nothing is added.

When the regions cannot be loaded, nothing is changed, and the message says why and what to do, for example: "...:
cdn.alfacommerce.gr could not be reached, so its regions were not loaded and nothing changed. Press Load regions again
later, or add the regions by hand: press New on this list and choose ... as their Parent Place." The other causes are
said the same way: the file of the country's regions is not on `cdn.alfacommerce.gr`, the CDN sent another file than
the one this version names, or the installation's own list cannot be read (install Alfa Commerce again). A country the
list has no regions for is said so too, with the same way to add regions by hand. Once `cdn.alfacommerce.gr` cannot be
reached, the other countries of the same press are said so at once, without a wait for each. **Load regions** needs
the permission **Places: Create**: a user without it sees neither button.

### The Countries/Regions screen

Above the list stands one tip: "Choose a country and press Load regions: its regions are added unpublished, and you
publish the ones you serve.", and under it the line of each content language whose names wait for a new try, the
language named by its title (see [Names in each language](#names-in-each-language)).

The list shows the drag handle, **Status**, **Name**, **ISO code**, **Code3**, **Currency** and the ID. The name of a
place inside another carries a dash for each level above it. **Currency** is the place's own, or for a place inside
another left on **From the parent place**, the currency it takes from above, in grey: "Euro, from the parent place". **ISO code** holds a country's two letters, or a region's
ISO 3166-2 code. A badge after the name says where a place stands with the list: **Retired** (its title says since
when the list no longer has it) or **Own**, a place that is not linked to the list. A place of the list carries no
such badge. A country's row also shows how many places the shop has inside it, at levels 2 to 9, once it has any
("1 region", "12 regions"), as a link (**Show its regions**) to the list filtered to that country, and, when the list
has regions for the country, its own **Load regions**. The row's parts
are the layout `places.country`, and the tip the layout `places.tip`, which an administrator template overrides in
`html/layouts/com_alfa/places/`.

The list is in the order of the tree: each country by its name in the language of the screen, followed by the places
inside it down to level 9, the places of one parent by their ordering, then their name. The order is kept for each
content language (`PlaceOrder`, in `#__alfa_places_tree`), so a page of thousands of places is read in one ordered
read. A content language whose order was never made (a new shop, the update that brings it, a content language
added) has it made by the background job `places.order` (see
[Background work](../architecture/background-work.md)); until then the list shows the places in the order of their
ids. Over the REST API, the list is in the order of the ids unless the request asks for another.

The search finds a place by a part of its name, in the language of the screen, or by its code, among the places the list shows (see [The tree](#the-tree)):

- a whole code finds its place: a country by its two or three letters, a region by its ISO 3166-2 code;
- a country's two letters followed by a hyphen, and the first characters of a code after it if you like, find the
  regions of that country whose code begins so;
- two letters alone find the country with that code, and the places whose name holds them, but not its regions;
- `id:12` finds one place.

The filter **Inside the country** (**- Select a country -**, every country of the shop whatever its state) keeps every
place inside the country chosen, at levels 2 to 9, and not the country itself. **Origin** keeps **From the list**,
**Made in the shop** or **Retired from the list**.

The form of a place is titled **Country/Region** (**New** opens it empty). Its first tab is named for what is open:
**Country**, **Region** for a place inside a country, or **Country/Region** for a new place whose parent is not chosen
yet.

| Field | What it does |
|---|---|
| **Name** | The place's name in each language of the shop, as shoppers read it at checkout and on their addresses. A name you change stays yours: an update of the list never writes over it. |
| **Parent Place** | The place it is inside, or **No parent place** for a country. It lists every country, whatever its state, and the published places inside the published countries, never the place itself or one inside it. |
| **Code**, **Code3** | A country's ISO 3166-1 codes, two and three letters, stored in capitals. Only a country has them. |
| **ISO 3166-2 code** | Optional, for a place inside a country: its code, its country's two letters, a hyphen and one to three letters or digits, stored in capitals. A code of another country is refused. |
| **Default Currency** | The currency normally used in the place. **From the parent place** (the empty choice, the default): the currency of the nearest place above it that has one. For example, a region left on it inside a country whose currency is the euro shows the euro, and so does a town inside that region, unless the region or the town has a currency of its own. A country has no parent place, so a country left on it has none. The currency prices nothing: a visitor is priced in the currency chosen, else in the shop's default. In code, `PlaceTree::currencyOf($placeId)` gives the place's currency, its own or its nearest ancestor's, 0 for none. |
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

**Delete Permanently** in the list's trash asks first, and its popup says what happens to the rest: "The discounts,
taxes, payment methods and shipping methods that name them keep their other places. A price set for one of them stays
and applies to no customer."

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
| `PlaceTree::label(int $placeId): string` | A place's name followed by the names of the places above it, five names at most with its own, joined by a comma; `''` for a place that does not exist. A place of any state is labelled. |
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
| Each download of the list's files | The background work's log, `com_alfa_tasks.php` in Joomla's log folder |
| What an installation or an update did to the places | The update page, and the maintenance log |

Over the REST API a place's name follows the request's language and is written per language in `translations`; a
place carries `source_key` and `source_retired`, read only. See
[Customers and configuration](../api/customers-and-configuration.md#places).

## What can go wrong

| What you see | The usual cause |
|---|---|
| **Load regions** says the regions could not be loaded | `cdn.alfacommerce.gr` could not be reached, does not have the file, or sent another file than the one the release names, or the installation's own list cannot be read; the message says which. Nothing was changed: press it again later, or add the regions with **New**, the country as their **Parent Place**. |
| A country's row has no **Load regions** | The list has no regions for the country, or the user lacks **Places: Create** |
| A language shows the countries' English names | Its names task has not ended yet (see the **Background** screen), or its download failed and waits to be tried again: the line above the list says why. Type the names in the place's form where the shop has no connection. |
| A place cannot be deleted | An order or a customer's address uses it, places are inside it, or it is the last place of a rule or a method: unpublish it instead |
| A country is not offered at checkout | It is not published |
| A region is not offered at checkout | It, or a place above it, is not published |
| The update page names codes held more than once | Two places of the shop have the code of one country of the list: keep one with that code, and the next installation links it |
| A place shows **Own** | It is not linked to the list: the shop made it, or an update could not link it by its codes |
