---
sidebar_position: 1
title: Overview
description: "The REST API of Alfa Commerce: how to call it, how to run the Postman collection, and the rules every route follows."
---

# REST API

<AlfaVersion verified="3.0.0" />

Alfa Commerce has a REST API: other programs read and change the shop's data over HTTP, as JSON. It is built on
Joomla's own Web Services, so the address, the token and the shape of the answers are Joomla's.

This page has the rules that hold for every route. The routes themselves are on six pages:

- [Catalogue](./catalogue.md): items, categories, manufacturers, labels, sections, item fields, and the
  storefront's view of an item
- [Variants and stock](./variants.md): a product's variants, options and specifications, item field values, a product
  written with its whole graph, stock adjustments and the stock records
- [Customers and configuration](./customers-and-configuration.md): customers, user groups, currencies, taxes,
  discounts, cart rules, places, payment and shipping methods, form fields, stock locations and stock movements
- [Orders](./orders.md): orders, order statuses, and the operations on an order (lines, payments, refunds, card
  disputes, coupons, shipments, status)
- [Documents and tasks](./documents-and-tasks.md): sales documents, document types and background work
- [Shop tools and health](./shop-tools.md): the routes of the administrator's own screens, the Dashboard, the setup
  checklist, Tools, the API routes list, Reset to default, the price and stock checks, media, extensions, the bell's
  notifications and the carts' purge

Each page has a table of every field of each record it answers with: its type, what it is, and whether a list row, one
record or both carry it.

The shop can also tell another system of its changes as they happen, without being asked: see
[Outgoing notifications](./notifications.md).

## The Postman collection

The routes of the shop's records, of an order's lines, payments, refunds, coupons, parcels and status, of the
variants, options and stock, of the documents and the background work, of the buttons of the administrator screens
(see [What the API can do](#what-the-api-can-do)), of the webhooks and of a card dispute are in a Postman collection,
with a test on each request. Use it to try the API by hand, or to check a shop's API route by route.

### Two ways to get it

| | Fork the live collection | Download the file |
|---|---|---|
| What you get | Your own copy in your Postman workspace, linked to Alfa Commerce's public collection | A file on your computer |
| What it needs | A Postman account | Nothing. It works without a Postman account, and in other tools that import Postman collections |
| When the API changes | Postman notifies you, and you pull the changes with one click | Nothing tells you, and the file never changes on its own. Download it again |
| Recommended for | Anyone building on the API | A one-off look, or a tool other than Postman |

Both hold the same requests on the day you take them, because the live collection is updated from this file at
each release.

### Fork the live collection

<PostmanButton href="https://www.postman.com/alfa-commerce/alfa-commerce/collection/c16yukw/alfa-commerce-rest-api">Run in Postman</PostmanButton>

1. Press **Run in Postman**. The collection opens in Alfa Commerce's public workspace on Postman. Sign in: Postman
   asks for an account before you fork.
2. Select **Use** in the upper right, or hover over the collection in the sidebar, select **View more actions**
   and choose **Use / Fork**.
3. Select your own workspace for the fork. Under **Use as**, keep **Fork** selected, and enter a label for your
   fork.
4. Keep **Watch the source collection** selected: Postman then notifies you when the collection changes. You may
   also select **Pull changes from the source collection automatically**, which keeps your fork up to date with no
   step of yours.
5. Select **Use Collection**. The fork appears in your workspace.

To take the changes Postman notified you of: in the sidebar, next to your fork, select **View more actions**,
**Pull changes**. Postman shows what changed; select **Pull Changes**.

### Download the file

<a href="/postman/alfa-commerce.postman_collection.json" download="alfa-commerce.postman_collection.json">Download alfa-commerce.postman_collection.json</a>

In Postman choose **File**, **Import**, and pick the downloaded file. The collection "Alfa Commerce REST API"
appears in your workspace. Another tool that imports Postman collections reads the same file.

### Set it up

Open the collection, then its tab **Variables**, and set two values:

| Variable | Value |
|---|---|
| `baseUrl` | Your shop's API address, `https://your-shop.example/api/index.php` |
| `token` | A Joomla API token (see [What you need](#what-you-need)). It ships empty. |

Type the token as the variable's **local value** only. Postman keeps the local value on your computer, while the
**shared value** is synced to the Postman Cloud and seen by anyone who shares your workspace. Save. The collection
sends the token itself, as the header `X-Joomla-Token`, on every request.

### Run a request, or the whole collection

- **One request.** Open it and press **Send**. The answer is below the request, and the tab **Test Results** shows
  each check of that request as passed or failed.
- **The whole collection.** Select the collection, then **Run** (the Collection Runner). Keep every request
  selected and in its order, and select **Start run**. Postman sends the requests one after the other and shows each
  test as passed or failed as it goes, with the counts of passed and failed tests for the run. Run it in order:
  requests keep the ids of the records they create in collection variables of their own, and later folders read
  what earlier ones made.

Run the collection against a test or demo shop only, never a live one. It creates records and removes them, places an
order, issues its invoice on the shop's default invoice series (the shop needs one) and voids it. What the shop's
rules keep stays on record after a run: that order, cancelled, with its voided invoices and the card dispute recorded
on its payment (won), its item, archived, and, in the trash, the category and the payment and shipping methods the
order used, and the credit account of the run's Joomla user, kept for the books once that user is deleted. The two
folders of an ERP's writes leave their products too, each with the stock it was given (a product holding stock is not
deleted), the variant made on the product you name, and the value `g-<run>` of the field `erpVariantFieldId` names.
The Webhooks folder sends its paused webhook one test, at an address on example.com, and deletes it.

### How the folders are organised

| Folder | What it holds |
|---|---|
| Catalogue (storefront) | The read-only view the shop shows a shopper: published items only, with their computed prices. |
| Catalogue (back office) | The editable catalogue: items, categories, manufacturers, labels, sections and item fields, every row visible, the prices and stock of many units, the light list of stock and prices, and a product's copy, price preview, Batch and downloadable files. Each list's Change status, Feature and Unlock (`/checkin`) act on records the run made. |
| Customers | Customer records, a customer's credit account and saved addresses, and the price settings of user groups. |
| Commerce configuration | Currencies, taxes, discounts with their reach, cart rules, places, and the payment and shipping methods. |
| Checkout & registration forms | The form fields and their groups. |
| Orders | Orders, order statuses, and the operations on an order: the coupon routes, a card dispute, Pay from credit and the plugins' actions among them. |
| Inventory | Stock locations, stock movements and the reservations. |
| Variants and stock | A product that tracks stock, stock adjustments by SKU and by id applied once under an `Idempotency-Key`, the stock records and the movements of an operation, and a variant made, read, changed and removed on the product `erpVariantItemId` names. |
| Options, values and a product with its graph | A value of the field `erpFieldId` names made, read, renamed and removed, a product's options and specifications, a product written with its whole graph, and on that product the variants grid's Generate, a field's visibility rule and its actions. |
| Documents | Invoices, credit notes and delivery notes, Issue Document, Void & Replace and the correction, the document types (edited, deleted, synced) and a numbering series made, changed and deleted. |
| Tasks | The background work a save leaves, and the Background screen's actions on a task. |
| Webhooks | A webhook made, read, changed, given a new secret, tested and deleted, and its deliveries read and acted on. |
| Notifications | The bell's notifications, and the outgoing notifications' consumers and deliveries: read, each button asked of an id no record has, so the run changes nothing. |
| Shop tools and health | The dashboard, the setup checklist, Tools, the price and stock checks, the media and extensions tools and the carts' purge: read, and each action that would change the shop as a whole sent in a form its route refuses. |

Each of these folders and each request has a description in Postman that says what it does and what it expects.

## What you need

| | |
|---|---|
| **The address** | `https://your-shop.example/api/index.php/v1/alfa/...` |
| **The plugin that adds the routes** | "Web Services - Alfa Commerce" (`plugins/webservices/alfa`). The installer enables it. |
| **A token** | A Joomla API token of a user. Joomla shows a token to its own account only: the user signs in to the administrator and opens their own profile, the tab **Joomla API Token**. Its group needs Web Services Login (Global Configuration, Permissions) and a place in the **Allowed User Groups** of "User - Joomla API Token". See [Connecting another system](./integrating.md). Joomla's plugins "User - Joomla API Token" and "API Authentication - Web Services Joomla Token" must be enabled. Joomla installs them enabled. |
| **The permission** | The token's user must hold the Alfa Commerce permission of the route. See [Permissions](#permissions). |

Send the token in one of two headers:

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/currencies?page[limit]=2"

curl -H "Authorization: Bearer YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/currencies?page[limit]=2"
```

A request without a token is answered with status 401:

```json
{"errors":[{"title":"Forbidden"}]}
```

## What happens to a request

```mermaid
sequenceDiagram
    participant C as Your program
    participant J as Joomla Web Services
    participant A as Alfa Commerce
    C->>J: Request with the token
    Note over J: No valid token: 401
    J->>A: The route, found in the table of "Web Services - Alfa Commerce"
    Note over A: The user lacks the route's permission: 403
    A->>A: The same model or service the administrator screens use
    Note over A: A save is final here. Follow-up work is recorded as tasks.
    A->>C: JSON: data, links, and meta when there is any
```

The API is served by the administrator's models and by the services, the code behind the administrator screens, so
the rules of a save are the same. See
[The services](../services/overview.md).

## What the API can do

The API follows one rule: what staff do on the administrator screens, a program can do over the API, through the
same models and services, with the same permissions and the same refusals. Two things are left out on purpose: carts,
which belong to a shopper's visit to the storefront, and **Clear everything** (Tools), which empties the shop.

So beside reading and writing records, the API runs what the screens' buttons run. For a product: Save as Copy,
generating its variants, its downloadable files, a field's visibility on it and the actions a field's plugin offers,
and a preview of its prices. For a discount: the products it reaches, and its reach checked. For an order: its lines, payments, refunds, parcels, coupons, status,
a payment from the customer's credit, its sales documents and their correction, and the actions a payment's or a
parcel's plugin offers. For a customer: the credit and the addresses. For a sales document: void and replace. For
the documents' settings: the document types edited, deleted and synced from their providers, and the numbering
series. For the background work: the Background screen's Resend, Run again, Retry, Mark resolved and Cancel, and the
list's Delete. For the outgoing notifications: the webhooks, their secret, a test and their deliveries.

**Batch.** A list that has a **Batch** button on its screen (products, categories, checkout fields) runs it over the
API too, as one request: `POST v1/alfa/<resource>/batch` with the dialog's post as JSON,
`{"cid": [12, 14], "batch": {"category_id": [3]}}` (products 12 and 14 put in category 3), the records ticked and
the dialog's fields by their names, every record and value named by its id. It is one
mechanism for every list. The API's batch task (`RunsListBatch::batch()`) runs the administrator model's own
`batch()`, the code the button runs, with its batch commands; and the webservices plugin adds the `/batch` route only
to a resource whose model declares batch commands (`AlfaAdminModel::$batch_commands`, read by
`AlfaAdminModel::hasBatch()` through `ApiListActions`). A list that gains a **Batch** button gains the route with
it. A batch asks the resource's **Edit** permission, names at most 1000 records, and answers 200 with `meta.batch`
(the records, the fields run and what the commands said), 422 for a value the model refuses, at its pointer, with
nothing written, or 409 with the sentence when the commands refuse the batch whole. The fields of each dialog are in
[Batch](#batch).

**Change status, Feature and Check-in.** A list's **Publish**, **Unpublish**, **Archive** and **Move to trash** (its
Change status), its **Feature** and **Unfeature**, and its **Unlock** run over the API the same way, by the records
ticked: `POST v1/alfa/<resource>/state`, `/featured` and `/checkin`. One class, `ApiListActions`, reads from the
resource's record model which of these buttons its list has, and the webservices plugin registers the routes of those
alone, so a list that gains a button gains its route. Each runs the model method the button runs, with the permission
the button asks. See [Change status, Feature and Check-in](#change-status-feature-and-check-in).

## The routes at a glance

Each resource below has the five standard routes: list, read one, create, change, delete. The routes are registered in
`plugins/webservices/alfa/src/Extension/Alfa.php`, and after them the routes plugins add under `v1/alfa/ext/` (see
[Adding routes to the REST API](../plugins/api-route-plugins.md)).

| Resource | Address under `v1/alfa/` | Page |
|---|---|---|
| Items | `items` | [Catalogue](./catalogue.md) |
| Categories | `categories` | [Catalogue](./catalogue.md) |
| Manufacturers | `manufacturers` | [Catalogue](./catalogue.md) |
| Labels | `labels` | [Catalogue](./catalogue.md#labels) |
| Sections | `pagesections` | [Catalogue](./catalogue.md#sections) |
| Item fields | `itemfields` | [Catalogue](./catalogue.md) |
| Customers | `users` | [Customers and configuration](./customers-and-configuration.md) |
| User groups | `usergroups` | [Customers and configuration](./customers-and-configuration.md) |
| Currencies | `currencies` | [Customers and configuration](./customers-and-configuration.md) |
| Taxes | `taxes` | [Customers and configuration](./customers-and-configuration.md) |
| Discounts | `discounts` | [Customers and configuration](./customers-and-configuration.md) |
| Cart rules | `cartrules` | [Customers and configuration](./customers-and-configuration.md) |
| Places | `places` | [Customers and configuration](./customers-and-configuration.md) |
| Payment methods | `paymentmethods` | [Customers and configuration](./customers-and-configuration.md) |
| Shipping methods | `shipmentmethods` | [Customers and configuration](./customers-and-configuration.md) |
| Form fields | `formfields` | [Customers and configuration](./customers-and-configuration.md) |
| Form field groups | `formfieldgroups` | [Customers and configuration](./customers-and-configuration.md) |
| Stock locations | `locations` | [Customers and configuration](./customers-and-configuration.md) |
| Orders | `orders` | [Orders](./orders.md) |
| Order statuses | `orderstatuses` | [Orders](./orders.md) |
| Webhooks | `webhooks` | [Outgoing notifications](./notifications.md) |
| Document series | `documentseries` | [Documents and tasks](./documents-and-tasks.md#document-series) |

The five standard routes of a resource, with `items` as the example:

| Method and address | What it does |
|---|---|
| `GET v1/alfa/items` | Lists records |
| `GET v1/alfa/items/:id` | Reads one record |
| `POST v1/alfa/items` | Creates a record |
| `PATCH v1/alfa/items/:id` | Changes a record |
| `DELETE v1/alfa/items/:id` | Deletes a record |

The other routes are single purpose:

| Group | Page |
|---|---|
| The storefront's view of an item (read only) | [Catalogue](./catalogue.md#the-storefronts-view) |
| An order's payments and parcels (read only) | [Orders](./orders.md#reading-an-orders-payments-and-parcels) |
| Operations on an order | [Orders](./orders.md#operations-on-an-order) |
| The prices and stock of many units | [Catalogue](./catalogue.md#many-units-in-one-request) |
| The light list of stock and prices (read only) | [Catalogue](./catalogue.md#the-light-list-of-stock-and-prices) |
| A product's variants | [Variants and stock](./variants.md#variants) |
| An item field's values | [Variants and stock](./variants.md#item-field-values) |
| A product's options and specifications | [Variants and stock](./variants.md#options-and-specifications) |
| Stock adjustments | [Variants and stock](./variants.md#stock-adjustments) |
| Stock records (read only) | [Variants and stock](./variants.md#stock-records) |
| Stock movements (read only) | [Customers and configuration](./customers-and-configuration.md#stock-movements) |
| Sales documents | [Documents and tasks](./documents-and-tasks.md) |
| Document types (read, edited, deleted, synced; never made) | [Documents and tasks](./documents-and-tasks.md#document-types) |
| Tasks | [Documents and tasks](./documents-and-tasks.md#tasks) |
| A product's Save as Copy, price preview and downloads | [Catalogue](./catalogue.md#save-as-copy) |
| Generating a product's variants | [Variants and stock](./variants.md#variants) |
| A field's visibility and actions on a product | [Variants and stock](./variants.md#a-fields-visibility-and-actions-on-a-product) |
| A customer's credit and addresses | [Customers and configuration](./customers-and-configuration.md#a-customers-credit) |
| A discount's reach | [Customers and configuration](./customers-and-configuration.md#reach) |
| An order's credit payment, documents, correction and plugin actions | [Orders](./orders.md#pay-from-credit) |
| A document's Void and Replace | [Documents and tasks](./documents-and-tasks.md#void-and-replace) |
| A webhook's secret, test and deliveries | [Outgoing notifications](./notifications.md#webhooks-over-the-rest-api) |
| The Outgoing notifications screen: its consumers and every change | [Outgoing notifications](./notifications.md#the-outgoing-notifications-screen-over-the-rest-api) |
| The Dashboard and the setup checklist | [Shop tools and health](./shop-tools.md#dashboard) |
| The Tools screen, its buttons, the API routes list and Reset to default | [Shop tools and health](./shop-tools.md#tools) |
| The price check and the stock check | [Shop tools and health](./shop-tools.md#price-check) |
| Media, extensions, the bell's notifications and the carts' purge | [Shop tools and health](./shop-tools.md#media) |
| A list's Batch | [Batch](#batch) |
| A list's Change status, Feature and Unlock (`/checkin`) | [Change status, Feature and Check-in](#change-status-feature-and-check-in) |
| The Options' Permissions tab, read | [Permissions](#permissions) |
| A checkout field's visibility in a section, as the list's chip sets it | [Change status, Feature and Check-in](#a-checkout-fields-visibility) |

## The shape of an answer

Every answer is a JSON:API document. One record:

```json
{
  "links": {"self": "https://your-shop.example/api/index.php/v1/alfa/categories/1"},
  "data": {
    "type": "categories",
    "id": "1",
    "attributes": {"id": 1, "parent_id": 0, "state": 1, "name": "Tools"}
  }
}
```

A list has `data` as a list, the links `next` and `last` when there are more pages, and the number of pages:

```json
{
  "links": {"self": "...", "next": "...", "last": "..."},
  "data": [{"type": "currencies", "id": "2", "attributes": {"id": 2, "name": "United Arab Emirates dirham", "code": "AED"}}],
  "meta": {"total-pages": 82}
}
```

A list says in `meta.warnings` when a bound or a search acted on it. Each entry has a `code` that never changes, a
`detail` in words, in the language of the API's messages (not the one `lang` asks for), and the `parameter` it is
about:

| `code` | On | When |
|---|---|---|
| `page_limit` | the lists that page by `page[offset]`, but an order's payments and parcels | `page[limit]` asked more than 100 records: the page holds 100 |
| `search_limit` | `catalog/items` | more products matched `filter[search]` than one search reads, 1,000: the list is made from the first 1,000 matches |
| `search_partial` | `catalog/items`, `items` | the shop's search index is still being built, and more products wait for it than one search reads directly, 500: matching products may be missing |
| `search_cut` | `items` | a word of `filter[search]` begins more than 20,000 indexed words, and the search read that many: matching products may be missing |

```json
{"meta": {"total-pages": 7, "warnings": [{"code": "page_limit", "detail": "A page of this list holds at most 100 records, so this page holds up to 100 instead of the 500 asked for. Read the next ones with page[offset] or links.next.", "parameter": "page[limit]"}]}}
```

Two lists say more in `meta`: `catalog/items` carries `prices-pending: true` while the caller's own prices are not in
the price index yet (see [The storefront's view](./catalogue.md#the-storefronts-view)), and `orders` carries
`reconciliation` under its Reconciliation and Overpaid filters (see [Orders](./orders.md)).

A write of an order that changed what was sent on its own says so in `meta.warnings` too: each entry has a `code`, a
`detail` in words and a `pointer` into the body you sent. `pointer` is a JSON pointer (RFC 6901): a key that holds `~`
or `/` is written with `~0` and `~1`, and a key is shown to its first 64 characters.

The examples in these pages are shortened where marked.

## Reading

| You want | Send | Notes |
|---|---|---|
| Pages | `page[limit]` (20 when left out, at most 100) and `page[offset]` | A `page[limit]` above 100 is served at 100, and `meta.warnings` says so (`page_limit`): read the rest with `page[offset]` or `links.next`. An offset past the end is answered 404. An order's payments and parcels take `page[limit]` as sent. `stockprices`, the flat list of variants and the stock records page by key, `page[after]`, 1 to 1,000 a page: see [The light list of stock and prices](./catalogue.md#the-light-list-of-stock-and-prices) and [Variants and stock](./variants.md) |
| An order of the rows | `list[ordering]` and `list[direction]` | A column the list does not allow is ignored without an error, and a direction that is not `asc` or `desc` counts as `asc`. Every list orders by the record's id after the column asked, in the same direction, so the order is total: a row is never read twice or skipped from one page to the next while the rows stay as they are |
| Some of the rows | `filter[...]` | Each list has its own filters: see [The filters of each list](#the-filters-of-each-list). |
| Texts in one language | `lang=el-GR` | Without `lang`, or with a language the shop does not publish, the texts are in the shop's default content language. `Content-Language` says which language you got. |
| Storefront prices in a currency or for a place | `currency=` and `place=` on the storefront routes | Without them the shop's defaults are used |

Every read gives a record's texts flat, in that language (`name`, `alias`). Add `include=translations` to a list or a
single record to also get `translations`, every language's texts keyed by language:

```json
{"name": "Δράπανο", "translations": {"en_gb": {"name": "Drill", "alias": "drill"}, "el_gr": {"name": "Δράπανο", "alias": "drapano"}}}
```

Every date the API returns is UTC, written `Y-m-d H:i:s`; those kept to the microsecond carry fractions of a second
(a task's times, a webhook's and a consumer's `last_attempt_at` and the end of a replaced secret's overlap, and every
time of an outgoing change). A document's `issue_date_local` is the legal day in the shop's time zone. Every date bound you send is UTC too:
`filter[date_start]=2026-11-19 11:40:14` is that UTC time, and a day alone, `2026-11-19`, is that UTC day from its
first second to its last. A bound that states its zone is read in it: `2026-11-19T11:40:14Z` or
`2026-11-19T13:40:14+02:00`. The shop's own time zone plays no part.

### The filters of each list

Every list takes `filter[search]` (below), but those the table says take none. The other filters take one value each.
A list sent where one value is expected (for example `filter[state][]=1`) is answered 400. The `filter[category]` and
`filter[manufacturer]` of `items` take a list, `filter[label]` and `filter[discount]` of `catalog/items` take one id or
a list, and `filter[fields]` of `items` takes a map (below).

| List | Filters besides `filter[search]` |
|---|---|
| `items` | `filter[state]`, `filter[featured]`, `filter[sku]`, `filter[category]`, `filter[manufacturer]`, `filter[changed_since]` |
| `catalog/items` | `filter[category]`, `filter[manufacturer]`, `filter[featured]`, `filter[new]`, `filter[label]`, `filter[discount]` |
| `categories`, `manufacturers` | `filter[state]`, `filter[featured]` |
| `labels` | `filter[state]`, `filter[filterable]` |
| `pagesections` | `filter[state]` |
| `currencies`, `taxes`, `discounts`, `places`, `paymentmethods`, `shipmentmethods`, `orderstatuses`, `documenttypes`, `formfieldgroups` | `filter[state]` |
| `itemfields` | `filter[state]`, `filter[type]`, `filter[informational]` |
| `formfields` | `filter[state]`, `filter[group_id]` |
| `cartrules` | `filter[state]`, `filter[activation]`, `filter[discount_class]` |
| `locations` | `filter[state]`, `filter[location_type]` |
| `users`, `usergroups` | None |
| `orders` | `filter[id_order_status]`, `filter[id_payment_method]`, `filter[id_shipment_method]`, `filter[show_trashed]`, `filter[dispute]`, `filter[dispute_due_before]`, `filter[changed_since]` |
| `documents` | `filter[doc_type]`, `filter[status]`, `filter[id_order]` |
| `documentseries` | `filter[state]`, `filter[doc_type]` |
| `inventorymovements` | `filter[movement_type]`, `filter[location_id]`, `filter[combination_id]`, `filter[operation_id]`, `filter[source_type]` |
| `tasks` | `filter[state]`, `filter[type]`, `filter[owner]`, each left out when it is not one value, and no `filter[search]` |
| `stockprices` | `filter[changed_since]`, and no `filter[search]` |
| `orders/:id/payments`, `orders/:id/shipments` | None, and no `filter[search]` |

More filters, list by list. Those their administrator screens apply mean what they mean there.

| List | Filters added | What they keep |
|---|---|---|
| `orders` | `filter[payment]` | `paid`: a completed payment. `unpaid`: none, and not cancelled. `failed`: a failed or cancelled attempt. `refunded`: a refund that was not reversed. For `failed` and `refunded` the dates below apply to the payment's date. |
| `orders` | `filter[fulfilment]` | `shipped`: in a completed status. `unshipped`: neither completed nor cancelled. |
| `orders` | `filter[dispute]` | The orders with a card dispute: `undecided` (an inquiry, open or under review), one state (`inquiry`, `open`, `under_review`, `won`, `lost`, `closed`), or `due` (an inquiry or open dispute with evidence to send within seven days) |
| `orders` | `filter[dispute_due_before]` | The orders with an inquiry or open dispute whose evidence is due before a UTC time (`YYYY-MM-DD` or with `HH:MM:SS`), none sent yet |
| `orders` | `filter[waiting]` | `placed_48`: placed more than 48 hours ago. `untouched_48`: not changed for 48 hours. |
| `orders` | `filter[reconciliation]`, `filter[overpaid]` | With `1` or `true`: the orders the reconciliation check the shop keeps found needing reconciliation (and the orders that name no currency); the orders that hold more than they ask. The answer's `meta.reconciliation` says when the check ran and where it stands (see [Orders](./orders.md)). With `0`, `false` or an empty value: no filter. |
| `orders` | `filter[changed_since]` | The orders with an entry in their history at or after that time, read to the second (see [Orders](./orders.md)). A time without a zone is UTC; one with `Z` or an offset is read in its zone. A value that is not a date and time answers 400. |
| `orders` | `filter[date_start]`, `filter[date_end]` | The order's date, in UTC. With `filter[payment]` `failed` or `refunded`, the payment's date, in UTC. |
| `orders` | `filter[item_id]` | The orders with a line of that item |
| `orders` | `filter[id_user]` | The orders of that Joomla user. `0`: the guests' orders, those placed without an account. |
| `orders` | `filter[email]` | The orders that carry that e-mail address, matched whole, with letter case and accents set aside (a part of an address finds nothing), a guest's included |
| `orders` | `filter[source]` | The orders of one channel: `storefront`, `admin`, `renewal`, `api`, or the source a client named |
| `orders` | `filter[external_source]`, `filter[external_reference]` | The orders of another system, and with both the one order of a pair; each matched whole, letter case counting in the reference |
| `items` | `filter[changed_since]` | The items whose stock, prices or own fields changed at or after that time (`commerce_changed_at`). A time without a zone is UTC; one with `Z` or an offset is read in its zone. A value that is not a date and time answers 400. |
| `stockprices` | `filter[changed_since]` | The rows of the products whose stock, prices or own fields changed at or after that time, as on `items` |
| `documents` | `filter[date_start]`, `filter[date_end]` | The document's issue time (UTC), both bounds included |
| `inventorymovements` | `filter[date_start]`, `filter[date_end]` | The movement's date, in UTC |
| `inventorymovements` | `filter[item_id]` | The movements of that item |
| `items` | `filter[stock]` | `in`, `low` or `out`, as the dashboard counts them |
| `items` | `filter[fields]` | `filter[fields][<field id>][]=<value id>`. An item must match every field sent, and any one of the values sent for a field. A field sent with no value keeps the items that use it. |
| `items`, `categories`, `manufacturers` | `filter[featured]` | `1`: the featured ones; `0`: the others. Any other value answers 400. |
| `catalog/items` | `filter[featured]` | `1`: the featured products. The storefront lists no products for not being featured, so `0`, or any other value, answers 400. |
| `catalog/items` | `filter[new]` | `1`: the products that count as new, by each product's own choice, else the shop's days (Options); `0`: no filter |
| `catalog/items` | `filter[label]` | `filter[label][]=3&filter[label][]=5`, or one id: the products that tick any of those labels, whether a label is offered as a filter or not |
| `catalog/items` | `filter[discount]` | `filter[discount][]=14`, or one id: the products whose price for the caller comes from any of those discount rules now, as the price index records it. A product whose own sale stands in for the rules is not listed, nor one a rule reaches by its scope alone. While the caller's own prices are not in the index yet, and while the shop shows its catalogue only, it lists nothing. A rule's `filterable` and the Options' **Discount filter** do not change it: they decide what the shop's own filters offer. |
| `labels` | `filter[filterable]` | `1`: the labels the storefront filters offer; `0`: the others |

The date bounds are UTC, as [Reading](#reading) says (`Y-m-d` or `Y-m-d H:i:s`, or with their zone). An end given
as a day (`Y-m-d`) is that whole day, to its last second, and a start given as a day is its first second. A bound
that cannot be read is left out, so it does not narrow the list. The screens' date presets ("Today",
"This week") are not read by the API. An empty value is no filter, and a value a list does not know narrows nothing,
as on the screen.

What `filter[search]` finds, list by list:

| List | Finds |
|---|---|
| `items` | The products of which each word sent begins a word of the name, the alias or a code (SKU, GTIN, MPN, the product's or a variant's), through the shop's search index; letter case and accents do not count |
| `catalog/items` | What the storefront's listing finds for the words, through the shop's search index or the search engine the shop uses, in its order of relevance when no other order is asked. The first page is the search as sent and the next pages continue it, and one search reads at most 1,000 matches (`search_limit` above) |
| `orders` | The order with that number (`123` or `#123`), the orders whose reference, customer's e-mail or customer's name on the order, or a later word of that name, begins with it, and the orders of the accounts whose name, username or e-mail begins with it |
| `users` | The customers whose account's name, username or e-mail begins with it |
| `documents` | The document with that number as counted (a number alone), and the documents whose printed number, buyer's VAT number or buyer's name begins with it |
| `inventorymovements` | The movements of the products whose SKU, GTIN or MPN begins with it, of the variants whose SKU begins with it, and of a source type that begins with it |
| `labels` | The labels whose name holds it |
| `pagesections` | The sections whose title or key holds it |
| `places` | The places whose name, in the request's language, holds it, the place whose two-letter, three-letter or ISO 3166-2 code is it, and, for a country's two letters followed by a hyphen and more, the regions whose code begins with it |
| The other lists | The rows whose text columns hold it |

`filter[search]` also takes a short form for an exact match:

| In the list | Send | Finds |
|---|---|---|
| Every list that takes `filter[search]`, but `locations` and `inventorymovements` | `filter[search]=id:123` | The record with that id |
| `documents` | `filter[search]=order:123` | The documents of that order |
| `inventorymovements` | `filter[search]=id:123` | The movements of the item with that id |
| `inventorymovements` | `filter[search]=op:...` | The movements of one stock operation |

Three questions that come up often:

- **The payments and the parcels of an order.** `GET v1/alfa/orders/:id/payments` and
  `GET v1/alfa/orders/:id/shipments` list them, with the values the order's own read gives them under `payments` and
  `shipments`; `GET v1/alfa/orders/:id` holds them too, beside `lines` and `history`. See
  [Orders](./orders.md#reading-an-orders-payments-and-parcels).
- **The stock movements of one item.** `GET v1/alfa/inventorymovements?filter[search]=id:123`, where 123 is the
  item's id. `filter[item_id]=123` does the same. A text in `filter[search]` finds the movements of the products and
  variants whose codes begin with it, and of a source type that begins with it.
- **The orders of one customer.** `filter[id_user]` for an account (`0` for the guests' orders), and
  `filter[email]` for the e-mail on the order, which finds a guest's orders too, with letter case and accents set
  aside.

**Money.** On orders and documents an amount is an object with exact decimal text, the formatted text and the
amount in the currency's smallest unit:

```json
{"amount": "39.80", "formatted": "39,80 €", "minor_units": 3980}
```

Rates and stored prices are exact decimal text too (`"24"`, `"19.90"`).

## Writing

**Send money and rates as text.** `"19.90"`, not `19.90`. A figure with more decimals than the order's currency
has is refused with 422 at its field.

**Texts in several languages.** Translated texts are not columns of the record. A write gives the texts in the same
`translations` object a read gives, so what you read you can send back:

```json
{"translations": {"en_gb": {"name": "Cordless drill"}, "el_gr": {"name": "Δράπανο μπαταρίας"}}}
```

A create needs the texts in the shop's default content language. A key with a language suffix, such as
`name_el_gr`, is refused with 422.

**An address from the name.** A product, a category or a manufacturer written with its names alone gets its address
(`alias`) in every language it is named in, made from that language's name and kept unique as the administrator's
form makes it: a create of the category "Offers 2026" beside one of that name under the same parent is given `offers-2026-2`. An `alias`
sent is used as sent, made fit for an address; one already stored is kept by a write that sends none. See
[Aliases](../architecture/multilingual.md#aliases).

**The name in the shop's default content language is needed on a create.** A `PATCH` that names a required
translated field in no language keeps the stored texts of that field, so `{"state": 0}` alone is accepted. A create
without the name, and a `PATCH` that sends the name empty, are refused:

```json
{"errors":[{"title":"name: Field required: Name. Nothing was saved.","code":422,"source":{"pointer":"/name"}}]}
```

**A create starts from the edit screen's defaults.** Each field a create leaves out takes the value the record's edit
screen starts with, the default its form gives the field, and goes through the same checks as the screen's save: a
discount created without `behavior` and `apply_before_tax` gets 0 **Only this discount** and 1 **Before Tax**, a
product without `stock_action` gets -1 **Use Global**, an order status without `stock_operation` gets 0
**Remove from stock**, a checkout field or a field group without `state` is published. A field the screen does not
let the account change (hidden, read only or disabled, `state` for an account without Change State among them), and
a setting kept inside a group such as `params`, get the database's own value instead. A field the record cannot do
without, whose form gives no default, is refused with 422 at its name, and several are one error each:

```json
{"errors":[{"title":"value: Field required: Value. Nothing was saved.","code":422,"source":{"pointer":"/value"}}]}
```

A `PATCH` keeps what is stored.

**A record is locked while its `PATCH` runs**, as an edit screen locks the one it opens, and the lock is given back
however the `PATCH` ends: saved, refused or failed. A record the API's account has open on an edit screen keeps that
lock, and one another account has open is not changed: the `PATCH` answers 400, and the lock stays with its user. When
the record cannot be given back, the answer stays as it is, the reason is in the log, and **Unlock**
([Change status, Feature and Check-in](#change-status-feature-and-check-in)) releases the record.

**Lists of related records are kept unless you send them.** Leave out `categories`, `manufacturers`, `places`,
`users`, `usergroups`, `taxes`, `items`, `excluded_items`, `excluded_categories`, `prices`, `related`, `sections`,
`groups`, `allowedUsers` or `allowedUserGroups` and they stay as they were. Send `[]` to empty one. An item field's
`values` cannot be sent at all; a write that carries them answers 422. See [Item fields](./catalogue.md#item-fields).

**Dates.** A record's publish dates (`publish_up` and `publish_down` of an item and of each of its own labels, a
category, a label, a section, a discount, a tax or a cart rule) are read as Joomla reads a date: text with `Z` or an offset is that moment
(`2026-12-01T08:00:00Z`, `2026-12-01T10:00:00+02:00`), and text without one is read in the time zone of the API's
account (its own Time Zone setting, else the site's) and stored as UTC. Send them with `Z` and the account's zone plays
no part. The date order of the shop's language, which the edit screens' calendars follow, plays no part over the API.
A price row's `publish_up` and `publish_down` are UTC text, `Y-m-d H:i:s`, stored as sent. A period whose end is not
after its start is refused: a price row's, a discount's, a tax's, a label's, a section's and a product's own label's.
So is a price row's sale above its price. The answer is 422: a record's period at `/publish_down`, a product's price
rows at `/prices` and its own labels at `/own_labels`, the price rows of a variant's write and of a unit of
`PATCH v1/alfa/items/units` at the row's pointer.

**Featured and state.** `state` and `featured` are written by an account that holds the record's Change State
permission; for any other account a value sent for them is dropped, and the record keeps its own. An order's `state`
is its trash flag and asks Change State outright (see [Orders](./orders.md)).

**Pictures and files of a record.** Send a list named `media`:

```json
{"media": [
  {"type": "image", "path": "images/drill.jpg", "alt": "Cordless drill", "ordering": 1},
  {"type": "url", "url": "https://cdn.example.com/drill-side.jpg", "alt": "Side view"}
]}
```

An entry you do not send stays. To remove one, send it with `"delete": 1`. A `path` must already exist on the
site; to upload a new file, send it to Joomla's own route `v1/media/files` first, or give its address for the shop to
fetch (`{"type": "image", "url": "https://..."}`, see [Images given by their address](./catalogue.md#images-given-by-their-address)).
`"type": "url"` is an outside link, shown from its address and never fetched. An `alt` longer than 75 characters is
refused with 422 at its entry (`/media/0/alt`).

An entry's `thumbnail` must be an image file, of a type Joomla's Media allows, inside one of the Media folders (or
Alfa Commerce's own image folder). Otherwise the write is refused with 422 at `/media` and the reason, and nothing is
written.

**Background work.** When a save leaves work for later (a price rebuild, an e-mail, a document), the answer lists
it under `meta.tasks`, each with its state and its own address. See
[Tasks](./documents-and-tasks.md#tasks).

**A save applied with a remark.** A product's save that was saved but did not apply a part of what it was sent,
or applied it with a remark, answers with `meta.warnings`, each entry a `code` and its sentence in `title`. See
[Items](./catalogue.md#items).

### Batch

`POST v1/alfa/<resource>/batch` is the list's **Batch** dialog, for the three lists that have one: `items`,
`categories` and `formfields` (another resource answers 404). It asks the list's Edit permission. The body is the
dialog's post as JSON: `cid`, the records ticked (1 to 1000 ids), and `batch`, the dialog's fields by their names.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/batch" \
  -d '{"cid": [12, 14], "batch": {"category_id": [3, 5], "label_add": [2],
       "label_place": {"corner": "top-right", "list_slot": "", "item_slot": ""}}}'
```

The fields of each list's dialog:

| List | Field | What it does |
|---|---|---|
| `items` | `category_id` | The products' categories become these. A category newly given must be one the category picker offers; one a product already holds is kept. |
| `items` | `manufacturer_id` | The products' manufacturers become these |
| `items` | `label_add`, `label_remove` | Labels given to the products, or taken from them |
| `items` | `label_place` | Where the labels added are shown: `corner` (`top-left`, `top-right`, `bottom-left`, `bottom-right`), `list_slot` and `item_slot` (the places of a card and of the product page, see [Items](./catalogue.md#items)), each `""` for the label's own. A product that already shows a label added takes the places too. |
| `items` | `user_id`, `usergroup_id` | The users and the user groups that may see and buy the products become these |
| `categories` | `parent_id` | The category they move under, or `"root"` (or 0) for the top level |
| `formfields` | `group_id` | The group the fields go in, or 0 for none |

Each id list is a list of one id or more; `[""]`, as the dialog posts a field left alone, changes nothing. A field left
out is not run.

The answer is 200 with no data and `meta.batch`:

```json
{"meta": {"batch": {"cid": [12, 14], "changed": ["category_id", "label_add", "label_place"],
                    "messages": [{"type": "info", "title": "Categories set successfully"}, {"type": "info", "title": "..."}]}}}
```

`changed` is the dialog's fields run, and `messages` what the commands said, as the list shows them after a Batch;
a category the move could not take (it would sit under itself, someone else has it open, it may not be edited, or its
address is taken under the new parent) is named there.

Refused with 422 at its pointer, nothing written:

| Pointer | When |
|---|---|
| `/cid` | Missing or not a list: "send cid, the list of the records the batch changes, [12, 14]."; more than 1000 records |
| `/cid/0` | Not an id ("send an id, a whole number above 0."), or no record of the list ("there is no record 99 to name here.") |
| `/batch` | Missing or not an object, or none of the dialog's fields ("send a field of the Batch: category_id, ...") |
| `/batch/category_id` | Not a list of ids ("send a list of one id or more."), or a category the picker does not offer |
| `/batch/category_id/0` | Not an id, or no such row |
| `/batch/label_place`, `/batch/label_place/corner` | Not an object of the three keys, a corner or a place the dialog does not offer, or `label_place` without `label_add` ("give it with labels to add: it is where the labels added are put.") |
| `/batch/parent_id` | Not an id or `"root"` ("send the id of the category to move them under, or 'root' for the top level.") |
| `/batch/group_id` | Not an id ("send the id of the group to put them in, or 0 for none."), or no such group ("Selected group does not exist.") |

A key the dialog does not have is named in `meta.warnings` (`not_a_field`) and left out. A batch the commands refuse
whole answers 409 with their sentence.

### Change status, Feature and Check-in

A list's status buttons run over the API by the records ticked, every record named by its id, each through the model
method the button runs, with the permission the button asks:

| Route | The list's buttons | Body | Permission |
|---|---|---|---|
| `POST v1/alfa/<resource>/state` | **Publish** 1, **Unpublish** 0, **Archive** 2, **Move to trash** -2, as the list offers them (`AdminModel::publish()`) | `{"cid": [12, 14], "state": 0}` | The list's Change State, for example "Items: Change State" (`alfa.items.edit.state`) |
| `POST v1/alfa/<resource>/featured` | **Feature** 1, **Unfeature** 0 (the model's `featured()`) | `{"cid": [12, 14], "featured": 1}` | The list's Change State |
| `POST v1/alfa/<resource>/checkin` | **Unlock**: the edit locks left on the records released (`AlfaAdminModel::unlock()`), as on the list. A record another user has open stays locked and the others are released; a user who may use Global Check-in releases it too. | `{"cid": [12, 14]}` | The list's Edit, for example "Items: Edit" (`alfa.items.edit`) |

The lists and what each offers:

| Resource | `state` takes | `/featured` | `/checkin` |
|---|---|---|---|
| `items`, `categories`, `manufacturers` | 1, 0, 2, -2 | Yes | Yes |
| `labels`, `pagesections`, `itemfields`, `currencies`, `taxes`, `discounts`, `places`, `paymentmethods`, `shipmentmethods`, `formfields`, `orderstatuses` | 1, 0, 2, -2 | No | Yes |
| `cartrules`, `formfieldgroups` | 1, 0, -2 | No | Yes |
| `orders` | -2 (**Move to trash**) and 1 (**Restore from the trash**) | No | Yes |
| `locations`, `documenttypes`, `documentseries` | 1, 0 | No | No |
| `webhooks` | 1 (**Enable**) and 0 (**Pause**) | No | No |

`users` and `usergroups` have none of them, and another resource answers 404. The permission of a payment or shipping
method's list is "Payment Methods: Change State" or "Shipping Methods: Change State", a form field group's the form
fields', and a document type's or a series' "Sales Documents: Change State".

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/state" \
  -d '{"cid": [12, 14], "state": 0}'
```

The answer is 200 with no data and `meta.state` (or `meta.featured`): the records named, the value, the records
changed now, the records the change kept as they were (another user has one open, a rule of the model keeps it) and
what the model said, as the list shows it after the button:

```json
{"meta": {"state": {"cid": [12, 14], "state": 0, "changed": [12], "kept": [14],
                    "messages": [{"type": "warning", "title": "..."}]}}}
```

A check-in answers 200 with `meta.checkin`: the records named (`cid`), how many of them were locked and are released now
(`checked_in`), and the ones another user has open, which stay locked (`kept`). `meta.message` is the list's sentence,
which says both; with nothing locked it says "No items unlocked.", and an order's answer speaks of orders ("2 orders
unlocked."):

```json
{"meta": {"checkin": {"cid": [12, 14], "checked_in": 1, "kept": [14]},
          "message": "1 item unlocked. Not unlocked: another user has a selected record open. Only that user, or one with access to Joomla's Global Check-in, can unlock it."}}
```

Refused with 422 at its pointer, nothing changed:

| Pointer | When |
|---|---|
| `/state` | A value the list does not set: "send state, one of 1 (published), 0 (unpublished), 2 (archived), -2 (trashed)." with the list's own values |
| `/featured` | Not 1 or 0: "send featured, 1 (featured) or 0 (not featured)." |
| `/cid` | Missing or not a list ("send cid, the list of the records to change, [12, 14]."), or more than 1000 records |
| `/cid/0` | Not an id ("send an id, a whole number above 0."), or no record of the list ("there is no record 99 to name here.") |

A change the model refuses whole, or one that leaves every record it names as it was, answers 409 with the model's
sentence. When a plugin refused it and gave no words, the sentence is "The action was not done: a plugin refused it and
gave no reason.". A change that failed answers 500 (see [Status codes](#status-codes)). A check-in answers 409 only when
it released nothing and something stood in the way, as when the one record locked is open with another user, with the
list's sentence ("Not unlocked: ..."). A key the body has and the route does not take is named in `meta.warnings` and
left out.

#### A checkout field's visibility

`POST v1/alfa/formfields/:id/visibility` is the Form Fields list's visibility chip: where the field shows in one
section, through the model the chip runs (`FormfieldModel::setVisibility()`). The body names the section
(`registration`, `shipping` for the checkout's delivery details, `billing` for its invoice details) and the level (0
hidden, 1 optional, 2 required): `{"section": "shipping", "level": 2}`. A system field is never set below what its role
needs, so the level stored can be higher than the one sent. The answer is the field as a read gives it, with
`meta.visibility` (the section and the level stored) and `meta.message`, the list's sentence. A section or a level the
chips do not offer answers 422 at its pointer; a field that is not there 404; a field another user has open 409, "This
record is locked: another user has it open. Nothing was saved."; a write that fails 500, "Where the field shows could
not be set; the log says why.". None of them changes anything. It asks "Form Fields: Change State"
(`alfa.formfields.edit.state`), as the chip does.

## Status codes

| Status | Meaning |
|---|---|
| 200 | Done. |
| 201 | Created: the answer to a create, and to Save as Copy, a variant, a value, an option, a download and the other records a route makes. The body is the new record, and the header `Location` holds its address, in the form the request was made in: `https://your-shop.example/api/index.php/v1/alfa/items/57` for a request to `api/index.php/v1/...`, the same without `index.php` behind a rewrite that leaves it out. A request that made a task of its own (an order's status e-mail, a task's Resend or Run again) also answers 201, `Location` naming the task at its full address, in the same form: `https://your-shop.example/api/index.php/v1/alfa/tasks/41`. The operations on an order keep 200. |
| 202 | Accepted: the request queued work that follows on its own (a discount's reach check, a stock or price check, a Dashboard tile's **Check again**, the plan of a tool that queued a job), or a task is still working when asked to process. `Location` names the task at its full address, as for a 201 (`https://your-shop.example/api/index.php/v1/alfa/tasks/40`), and `Retry-After`, when sent, says in how many seconds to ask it. The Dashboard's **Update all** answers 202 with the Dashboard and no `Location`, since it may queue several. See [Tasks](./documents-and-tasks.md#tasks) and [Shop tools and health](./shop-tools.md). |
| 204 | Deleted. No body. |
| 400 | The input cannot be used: a list is sent where one value is expected, a filter's value the list does not take (`filter[featured]`, `filter[changed_since]`, `filter[sku]`); or a save a plugin refuses, or a `PATCH` of a record another user has open. A refused field of a write is 422. |
| 401 | No token, a token that is not valid, or an account without Web Services Login or outside the token plugin's Allowed User Groups. |
| 403 | The token's user lacks the permission. |
| 406 | A core route asked without `Accept: application/vnd.api+json` (or `*/*`). A route an extension adds under `v1/alfa/ext/` takes that header, its own type, `*/*` and no header, and answers 406 to any other type. |
| 404 | No such record, no such route, or a page past the end. Where Alfa Commerce knows what is missing, the 404 says so in its own sentence, as its `title`: a product field, an option, a field or its value, a combination that is no longer current, a download, a product the storefront hides, a dashboard tile, an extension the screen does not list, a webhook's change, a delivery change or a consumer that is gone. A 404 that has only "not found" to say (no record with that id, no task, no document) keeps Joomla's "Resource not found". |
| 409 | A rule of the shop or a plugin refuses the request, or a delete names a record that must be in the trash first. The answer says which. A refused coupon or card dispute act carries its stable code in `meta.code`. |
| 422 | A field of the write is refused, its name in `source.pointer`: a required field left out or empty, a value its rule does not take, an amount finer than the currency, a period that ends before it starts, a sale above its price, a SKU or an alias another record holds. Or the request is understood but cannot be carried out: a key the route does not write (an item read's `fields` or a list of the item edit form, its downloads among them, an item field's values, a field an order's `PATCH` does not write, an order's `state` in a `PATCH` (its **Move to trash** and **Restore from the trash** are `POST v1/alfa/orders/state`), a payment or shipping method or the lists `payments`, `shipments` or `items` at the top level of an order's create, a parcel's `note`, a payment's field other than its method, reference and note), a payment method that is not one of the shop's, a settle's `to_status` that is no payment status, an order's create in a status an order may not start in, a text key with a language suffix, an order's `source` or the other system's id in a shape it does not take, or a change of that id once written, a part of an order's create in a shape the create does not take, prices or stock in a shape the item does not take, a related link the item cannot take (each refusal led by its row, `related[n]`), `label_corners`, `label_list_slots` or `label_item_slots` sent without `labels`, an item's `shipments`, an order's internal `note`, a coupon's or a dispute act's field (with its pointer), evidence on a decided dispute without `"reopen": true`, a `PATCH v1/alfa/items/units` that does not send 1 to 100 units, an unknown status, a refund of a payment that holds no money, a settle that would change what a payment's gateway recorded, an image given by its address that the shop could not store (the record is saved, and `meta.id` holds its id). The answer says which. |
| 500 | The work failed on the server: this is a failure, not a refusal. The answer says so in a plain sentence, and the reason is in the log (see below). |
| 503 | The shop is being maintained (Clear everything), a PDF is asked for and the dompdf library, which ships with Alfa Commerce, or a library it needs, is missing or disabled, or the plugin that answers an address under `v1/alfa/ext/` cannot be loaded now (with `Retry-After`). The answer says so in words. |

A refusal carries its reason in words:

```json
{"errors":[{"title":"Payment #1 is now Completed, not Pending as the request says.","code":409}]}
```

A refusal of a request that could have saved something ends each sentence with "Nothing was saved." (a sentence that
already says nothing was saved or changed stands as it is), so a `POST v1/alfa/items/state` with `"state": 5` answers
"state: send state, one of 1 (published), 0 (unpublished), 2 (archived), -2 (trashed). Nothing was saved.", led by
its place in the request. The place leads once: a sentence that already begins with it is not led again, so a note
that is not text answers "note: send text, or leave it out. Nothing was saved.". A read's
refusal (`GET`, `HEAD`) saves nothing, so its sentences stand alone, without that ending. A refusal that waits for
a confirmation says last how to give it, after "Nothing was saved.": the shipping methods' Unpublish over
`POST v1/alfa/shipmentmethods/state` that would leave products with no published method ends "... Nothing was saved.
Send the change again with force=1 to confirm.", Reset to default without `"confirm": true` ends "Send "confirm": true
to reset them.", and Clear data or Remove with its data without the phrase ends "Send phrase, DELETE EXTENSION DATA,
to confirm."

**A refused field of a write answers 422 with the field's name in `source.pointer`**, whichever rule refuses it: the
form's, one error for each field; the record's own, as its screen says it (a currency whose `format_pattern` lacks
`{number}`, at `/format_pattern`: `Format pattern is required to contain '{number}'`); or the API's own check (a payment
without its `amount`, at `/amount`). A field inside another is named with its place, `/alfa_form_fields/postcode` or
`/translations/en_gb/alias`.

A save that is refused for another reason answers 400. A plugin that refuses with Alfa Commerce's own event is answered
with its words, at most three refusals, one to a line. A plugin that refuses with Joomla's event reads "Save failed
with the following error: " and the reason, or, when it gave none, "The action was not done: a plugin refused it and
gave no reason.". A delete, a list's Batch
and its check-in that the record's rules refuse answer 409 with the sentence the screen shows, a delete's ending
"Nothing was deleted.". This holds for every resource.
A delete that plugins refuse answers 409 with the words of every plugin that refused, each once, and, when a plugin gave
none, with "The action was not done: a plugin refused it and gave no reason.". An order's delete names the order and the
payment or shipping plugin too, also when that plugin could not be asked (see [Orders](./orders.md)).

**A failure is not a refusal.** A refusal is the shop's answer to the request: it says why, with a 4xx. When the work
itself fails, as when the database stops it or a plugin throws an error, the answer is 500 with a plain sentence, and
the reason is in Alfa Commerce's logs, in Joomla's log folder. Many routes have a sentence of their own for it, given on
their page ("The reach check could not be done; the log says why."). A save, a delete, a change of state, **Feature**, a
**Batch**, a tool and a plugin's action answer this one:

```json
{"errors":[{"title":"This could not be finished, and part of it may have been done. The log says why. Check what stands before you try again.","code":500}]}
```

A save that failed and left nothing behind says so instead: a product, its copy and a product written with its graph
answer 500, "The item was not saved: the save stopped before it could finish, and nothing of it was kept. Please try
again.", and an order "The order could not be saved. Nothing was changed.".

A plugin that fails while it is asked about a save, before anything is written, stops the save: the answer is 500,
"Nothing was saved: a plugin that is asked before a save failed. The log says why.".

A plugin that fails while it is asked about a delete stops the delete: the answer is 500, "Nothing was deleted: a plugin
that is asked before a delete failed. The log says why.". For an order it is "Could not delete the order. No changes
were made.".

Deletes that a rule refuses with 409, with the reason, and nothing is deleted:

- a category that still has sub-categories or is the default category of an item, a place that has places inside
  it or that an order or a customer's address uses;
- an order that is a record of what happened (it has a document, a payment that was completed or is authorized, a
  refund that was completed or is still open, a chargeback, a dispute or a parcel that left the shop), which is only
  ever cancelled, an order that names no currency, one whose payment or shipping plugin refuses or cannot be asked, and
  one whose payment or shipment changed while the delete was running (see [Orders](./orders.md));
- a payment that was completed or is authorized, a refund that was completed or is still open, and a parcel that left
  the shop, from their order (see [Orders](./orders.md));
- a record whose removal would widen a discount, a tax, a cart rule, a payment method or a shipping method: the last
  category, manufacturer, place or product a discount or a tax names, the last category, manufacturer or place a
  payment or shipping method names, a category a discount or a shipping method excludes, a category or manufacturer a
  cart rule's "is not one of" condition names, and the variant a discount's Products names alone;
- an order status that orders are in, and the last status, or the last published one, that holds the Initial,
  Cancellation or Completed role;
- a payment or shipping method that orders, payments, parcels or stored payment references use, and a shipping
  method that a payment method's list of shipping methods names;
- a shipping method that products' own shipping lists name beside other methods, until the `DELETE` confirms it with
  `force=1`, and one that is the only method a product's list names, whatever is sent;
- a currency that orders, item prices or places use, the shop's default currency and the last published one;
- the default stock location, and a location that holds stock records, reservations or movements;
- a system checkout field, which is not moved to the trash either (see
  [Form fields](./customers-and-configuration.md#form-fields));
- an item that still holds stock, has open reservations or open order lines to deliver, or whose stock figures
  disagree with its stock records (bring its stock to zero first);
- an item field that items still use.

Two more rules:

- **From the trash only.** An item, a category, a manufacturer, a label, a section, an item field, a currency,
  a tax, a discount, a cart rule, a place, a payment or shipping method, a form field, a form field group, an order
  and an order status are deleted only while they are in the trash (`state` -2), as the administrator deletes them. A record in any
  other state answers 409 and nothing is deleted:

  ```json
  {"errors":[{"title":"Only a record in the trash is deleted, as in the administrator: move it to the trash first (POST v1/alfa/items/state with {\"cid\": [12], \"state\": -2}), then delete it. Nothing was deleted.","code":409}]}
  ```

  Move it to the trash first with the list's **Move to trash**, `POST v1/alfa/<resource>/state` with `"state": -2` (a
  `PATCH` with `"state": -2` does the same for every resource but an order), then send the `DELETE`. The refusals listed
  above are given once the record is in the trash, except for a record that is kept for good: its `DELETE` answers 409
  with the rule that keeps it in any state, and does not send you to the trash first. Kept for good are an order that is
  a record or names no currency, a place that an order or a customer's address uses, a payment or shipping method that
  an order, a payment or a parcel names, the shop's default currency and its last published one, the last status, or the
  last published one, of a role, and a system checkout field. An id that names no record still answers 404. Stock
  locations, customers and user groups have no trash step and are deleted in one call.
- **A sold item answers 200.** The delete of an item that order lines were sold as answers 200 with the item as it
  now stands, `state` 2 (archived), and `meta.note` saying that it was archived instead of deleted. The item stays,
  for the orders that hold it. An item without order history is deleted and answered 204.

## Rate limits

Alfa Commerce sets no rate limit. No route counts how many requests a token or an address sends over time, and no
route answers 429 (Too Many Requests): each request is served when it comes, with the permissions of its token.
Joomla's Web Services, which receive the request before Alfa Commerce does, count none either.

What is bounded is how much one request does:

| What | The bound | A request past it |
|---|---|---|
| A page of a list read by `page[offset]` | 100 records | Served with 100, and `meta.warnings` says so (`page_limit`) |
| A page of `stockprices`, of the flat list of variants (`v1/alfa/combinations`) and of the stock records (`v1/alfa/inventory/stock`), read by `page[after]` | 1 to 1,000 records | 400 |
| The records one Batch, Change status, Feature or check-in names | 1,000 | 422 at `/cid`, nothing changed |
| The units of one `PATCH v1/alfa/items/units` | 1 to 100 | 422, nothing written |
| The matches one search of `v1/alfa/catalog/items` reads | 1,000 | The list is made from the first 1,000, and `meta.warnings` says so (`search_limit`) |
| The work one `POST v1/alfa/tasks/:id/process` does on a job | 2 seconds | 202, with `Location` and `Retry-After: 5` |
| The body of a route a plugin adds under `v1/alfa/ext/` | 1,048,576 bytes, or what the route declares, at most 8,388,608 | 413 (see [Adding routes to the REST API](../plugins/api-route-plugins.md#the-rules-of-a-route)) |

## Permissions

Every route checks an Alfa Commerce permission, set under **Components**, **Alfa Commerce**, **Options**,
**Permissions**. Joomla's general rights do not count. A Super User passes every check; any other user needs the
permission granted. A user without it gets 403, never an empty list (a task the user may not read answers 404, see
[Tasks](./documents-and-tasks.md#tasks)).

`GET v1/alfa/permissions` reads the **Permissions** tab of the Options as it stands, for a user with Configure of
Alfa Commerce (`core.admin`), as the tab is shown: `rules`, the set Alfa Commerce stores (permission, then group id,
then 1 allowed or 0 denied, a group left out inheriting); `permissions`, every permission of the tab in its order, Alfa
Commerce's own and then those its plugins add, each with its title and description; and `groups`, every user group
with its parent, whether it holds Super User rights and the permissions it holds here, its own and inherited together.
The rules are changed by Joomla's own `PATCH v1/config/com_alfa` with `{"rules": ...}`, which needs `core.admin` and
replaces the whole rule set: send the `rules` read here with your change made.

The permissions are named after the record and the action, for example "Orders: Edit" (`alfa.orders.edit`). The
operations on an order need "Orders: Edit". The status change needs "Orders: Change State" and "Orders: View".
Moving an order to the trash and back (`POST v1/alfa/orders/state`) needs "Orders: Change State", and the lists of an order's
payments and parcels need "Orders: View". Voiding a document needs the documents' Change State permission.

The **API routes** page lists every Alfa Commerce endpoint, core's and those its extensions add, with the method,
the address and the permission each asks, filtered by who adds it, by permission or by a word, and under **API
internals** the groups that hold each permission, whether each may sign in with a token, the accounts in them with an
enabled token, and each extension endpoint's format and largest body. It opens from **Tools**, its **Security** tab
(which shows the counts), and from the Webhooks list's toolbar, for staff with the permission **Use Maintenance
Tools**. See [The REST API's endpoints](../architecture/integrity-and-security.md#the-rest-apis-endpoints).

## Joomla's own routes

A few tasks are Joomla's, not Alfa Commerce's: its users and their groups, the files of its Media folders and a
component's Options. Joomla's Web Services plugins add their routes at the same address, `api/index.php/v1/...`,
and the same token is sent. Each asks Joomla's own permission, not one of Alfa Commerce's. The ones these pages and
the Postman collection use:

| Route | Added by | What it is used for here |
|---|---|---|
| `POST v1/users` | "Web Services - Users" | Makes a Joomla user. Alfa Commerce gives every new Joomla user its customer row by itself, so the user then reads at `v1/alfa/users`. The collection's Customers folder makes a registered user of the run's own with it. |
| `DELETE v1/users/:id` | "Web Services - Users" | Deletes a Joomla user. Alfa Commerce then forgets the customer's own data (the customer row, the saved addresses no order names, the carts) and keeps what its books need: the orders, with their customer and no account link, and the credit account, read at `v1/alfa/credit-accounts/:id` (see [When a customer's account is deleted](../services/customer-account.md#when-a-customers-account-is-deleted)). The collection removes the run's user with it. |
| `POST v1/users/groups` | "Web Services - Users" | Makes a Joomla user group. Alfa Commerce gives every new group its user group row (its price settings) by itself, read at `v1/alfa/usergroups`. The collection makes a group of the run's own under Registered with it. |
| `DELETE v1/users/groups/:id` | "Web Services - Users" | Deletes a Joomla user group, refused while a discount, a tax, a payment or shipping method or price rows still name it alone (see [User groups](./customers-and-configuration.md#user-groups)). The collection removes the run's group with it. |
| `POST v1/media/files` | "Web Services - Media" | Uploads a file into Joomla's Media folders, before a record's `media` names its path (see [Pictures and files of a record](#writing)). The body is `path`, the folder's adapter and the file's place in it (`local-images:/drill.jpg` puts the file at `images/drill.jpg`), and `content`, the file's bytes in base64. It asks the Media component's Access Administration Interface (`core.manage`) and Create (`core.create`). |
| `GET v1/config/com_alfa` | "Web Services - Config" | Reads Alfa Commerce's **Options** as stored. It asks Configure ACL & Options (`core.admin`) or Configure Options (`core.options`) of Alfa Commerce, and so does the `PATCH`. |
| `PATCH v1/config/com_alfa` | "Web Services - Config" | Changes Alfa Commerce's **Options**: the keys sent replace the stored ones, the others are kept, and the Options form checks them. `{"rules": ...}` writes the **Permissions** tab, which needs Configure (`core.admin`) of Alfa Commerce and replaces the whole rule set (see [Permissions](#permissions)). |

These plugins ship with Joomla. A route of a plugin that is disabled answers 404.

## Known limitations

What Alfa Commerce does today that a program or a shop must allow for.

**On the storefront**

- The filters module's form does not carry the listing's keyword: applying a filter on a search result drops the
  search word.
- While a shopper's own prices are being prepared in the price index (a user group new to pricing, for example),
  the list is neither filtered nor sorted by a price or a discount rule for that shopper: a filter by a price, a
  saving or a discount rule lists nothing, a sort by price or saving falls back to the list's default order, and
  `v1/alfa/catalog/items` says so with `meta.prices-pending: true`. While the price index's tables are rebuilt after an
  installation that changes them, the price filters and the sort read the index as it was until the new one is
  complete. The prices the storefront routes return are worked out live throughout. See
  [The stored price index](../services/pricing.md#the-stored-price-index).

For plugin authors, see also the cart area in
[Item field plugin events](../plugins/item-field-plugin-events.md#onitemview).
