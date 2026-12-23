---
sidebar_position: 5
title: Documents and tasks
description: "The REST API routes for sales documents, document types and background work (tasks) of Alfa Commerce."
---

# Documents and tasks

<AlfaVersion verified="3.0.0" />

Read [the overview](./overview.md) first. It has the rules every route follows.

## Documents

A document is an invoice, a credit note or another paper issued for an order. Once issued it is never changed and
never deleted. So the API reads a document, draws it, voids it, and replaces it (void and issue again). Documents are
issued by the shop itself, for example when an order reaches a status that issues one, and on an order with
[Issue Document](./orders.md#issue-document) and [Correction](./orders.md#correction). See
[Documents](../services/documents.md).

| Method and address | What it does |
|---|---|
| `GET v1/alfa/documents` | Lists documents |
| `GET v1/alfa/documents/:id` | Reads one document |
| `GET v1/alfa/documents/:id/html` | The document as the customer receives it, as HTML |
| `GET v1/alfa/documents/:id/pdf` | The same as a PDF |
| `POST v1/alfa/documents/:id/void` | Voids the document |
| `GET v1/alfa/documents/:id/replacement` | Previews its **Void & Replace** ([below](#void-and-replace)) |
| `POST v1/alfa/documents/:id/replace` | Voids it and issues its replacement |

Filters of the list: `filter[search]`, `filter[doc_type]`, `filter[status]`, `filter[id_order]`, and
`filter[date_start]` and `filter[date_end]`, the document's issue time (UTC), both bounds included (see
[Reading](./overview.md#reading)). `filter[search]` finds the document with that number as counted (a number alone)
and the documents whose printed number, buyer's VAT number or buyer's name begins with it; `order:123` finds the
documents of order 123. A page holds at most 100 documents.

**A list row holds:** `id`, `doc_type`, `status`, `number`, `number_formatted`, `issue_date_local`, `id_order`,
`id_shipment`, `id_corrects`, `buyer_name`, `buyer_vat_number`, `currency_code`, `total_tax_excl`, `total_tax`,
`total_tax_incl`, `authority_state`, `authority_mark`, `series_code`, `created`.

**One record holds also:** `is_combined`, `issue_date`, the buyer's and the seller's details (`buyer_...`,
`seller_...`), `currency`, `conversion_rate`, the transport details (`movement_purpose`, `carrier_name`,
`vehicle_number`, `movement_start`, `ship_from`, `ship_to`), `payment_method_name`, `authority_uid`, `qr_url`,
`note`, `print_note`, `voided_at`, `voided_by`, `void_reason`, `created_by`, `series` (the series' `id`, `code`,
`title`, `prefix` and `branch_code`, in place of the list's `series_code`), and the lists `lines` and `taxes`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The document's id |
| `doc_type` | string | The alias of its type, `core.invoice` (see [Document types](#document-types)) |
| `status` | integer | 1 issued, 2 voided |
| `is_combined` | integer | One record only. 1 when a sales document also serves as delivery note (the issue form's **Also serves as delivery note (combined)**), 0 when it does not |
| `number` | integer | The number as counted in its series |
| `number_formatted` | string | The number as printed, with the series' prefix and padding, `INV-000001` |
| `issue_date` | date text | One record only. The moment it was issued, UTC |
| `issue_date_local` | date text | The legal date of issue in the shop's time zone, `Y-m-d` |
| `id_order` | integer | The order it was issued for |
| `id_shipment` | integer or null | The order's parcel a delivery note or a combined document is for; null otherwise |
| `id_corrects` | integer or null | On a credit note, the document it corrects (a credit note always names one); null on every other document |
| `id_replaces` | integer or null | One record only. The document this one replaced by **Void & Replace**, see [Void and Replace](#void-and-replace) |
| `buyer_name` | string | The buyer's **Name / Company** |
| `buyer_vat_number` | string | The buyer's **Tax/VAT number**; `""` for none |
| `buyer_tax_office`, `buyer_activity` | string | One record only. The buyer's **Tax office** and **Activity**; `""` for none |
| `buyer_country` | string | One record only. A two-letter country code, or `""`. The shop's own issue leaves it empty; a plugin sets it on the draft before the issue (see [onDocumentBeforeIssue](../events/document-events.md#ondocumentbeforeissue)) |
| `buyer_email` | string | One record only. The buyer's e-mail; `""` for none |
| `buyer_address` | object or null | One record only. The buyer's address as a plugin gave it on the draft, with the plugin's keys; null when none was given |
| `seller_name`, `seller_vat_number`, `seller_tax_office`, `seller_activity` | string | One record only. The issuer, as its series stated it at the issue (see [Document series](#document-series)) |
| `seller_address` | object or null | One record only. The series' **Seller address** at the issue, as an object, `{"text": "1 Example Street"}`, as `buyer_address` is; null when the series had none |
| `currency_code` | string | The three-letter code of the document's currency |
| `currency` | object or null | One record only. The currency the amounts are in (below); null when the document names no currency |
| `conversion_rate` | decimal text | One record only. The currency's conversion rate at the issue, `"1"` |
| `total_tax_excl`, `total_tax`, `total_tax_incl` | decimal text in a list row, object in one record | The totals before tax, the tax, and with tax. A list row gives decimal text at the currency's scale, `"24.40"`; one record gives money objects (see **Money** in [Reading](./overview.md#reading)) |
| `movement_purpose` | string or null | One record only. The purpose of the goods' movement, as the issue form offers it: `1` Sale, `5` Return, `6` Transfer / storage; or null. An automatic delivery note says `1` |
| `carrier_name`, `vehicle_number` | string or null | One record only. The movement's **Carrier** and **Vehicle** |
| `movement_start` | date text or null | One record only. When the movement starts, in local time as printed. Only a plugin sets it, on the draft before the issue |
| `ship_from`, `ship_to` | object or null | One record only. The addresses the goods leave from and go to, as a plugin gave them on the draft; null when none was given |
| `payment_method_name` | string | One record only. The payment method printed: the order's, unless the draft states another |
| `authority_state` | integer | Where its transmission to a tax authority stands: 0 not applicable, 1 pending, 2 sent, 3 accepted, 4 rejected. The shop writes 0; the other values are a transmission plugin's |
| `authority_mark` | string or null | The mark a tax authority gave the document, written by a transmission plugin; null when none |
| `authority_uid` | string or null | One record only. The tax authority's id of the document, written by a transmission plugin; null when none |
| `qr_url` | string or null | One record only. The address a transmission plugin gives to check the document, printed as a QR code; null when none |
| `note` | string or null | One record only. An internal note, never printed |
| `print_note` | string or null | One record only. The **Printed note** |
| `voided_at` | date text or null | One record only. When it was voided, UTC; null while it is issued |
| `voided_by` | integer or null | One record only. The user who voided it |
| `void_reason` | string or null | One record only. The reason it was voided with |
| `series_code` | string or null | List only. The code of its series |
| `series` | object | One record only. Its series (below) |
| `lines` | list of objects | One record only. Its lines (below) |
| `taxes` | list of objects | One record only. Its tax summary, one row a rate (below) |
| `created` | date text | When it was issued, UTC |
| `created_by` | integer | One record only. The user who issued it; 0 when no user was signed in |

**`currency`**, the currency of every amount of the document. Its scale is the one the document was issued with, kept
with it: a later change of the currency's decimals does not change how an issued document reads.

| Key | Type | What it is |
|---|---|---|
| `id` | integer | The currency's id |
| `code` | string | Its three-letter code |
| `symbol` | string | Its symbol |
| `decimal_places` | integer | The decimals of the document's amounts |
| `decimal_separator`, `thousand_separator` | string | The separators the formatted amounts use |
| `format_pattern` | string | Where the number and the symbol go, `{number} {symbol}` |

When the document names no currency, `currency` is null, each money object's `formatted` is "No currency" and its
`minor_units` is null.

**`series`**, read from the series as it is now:

| Key | Type | What it is |
|---|---|---|
| `id` | integer | The series' id |
| `code`, `title`, `prefix`, `branch_code` | string or null | The series' code, title, number prefix and branch code; null when the series no longer exists |

**A line**, one object of `lines`, in the order the document prints them:

| Key | Type | What it is |
|---|---|---|
| `id` | integer | The line's id |
| `id_document` | integer | The document |
| `line_type` | string | `item` (a product), `shipping` (a parcel's shipping), `fee` (another charge of the order) or `adjustment` (a cart rule of the order) |
| `id_order_item` | integer or null | The order line an item line comes from; null on the other lines and on a line of free text |
| `id_item`, `id_combination` | integer or null | The product and its combination the line moves in stock, fixed at the issue; null when the line carries none, or the product has no combinations |
| `movement_bound` | decimal text or null | The quantity the line was allowed to move, fixed at the issue, with eight decimals; null when the line moves nothing |
| `id_source` | integer or null | What a charge line is for: the order's parcel (`shipping`), the order's charge (`fee`) or the order's cart rule (`adjustment`); null on an item line |
| `sku` | string | The product's code as ordered |
| `name` | string | The line's name, in the document's language |
| `description` | string or null | The attributes or terms printed under the name |
| `quantity` | decimal text | The quantity, with eight decimals, `"1.00000000"` |
| `unit` | string | The unit printed beside the quantity (`pcs`, `kg`); `""` for none |
| `unit_price_tax_excl`, `unit_price_tax_incl` | object | The unit price before tax and with tax, as a money object: `amount` is the unit as kept, which may be finer than the currency; `formatted` is the unit as the document prints it; `minor_units` is null when the unit is finer than the currency |
| `original_unit_price_tax_excl` | object or null | The unit price before the line's discount, before tax; null when none was kept (the shop keeps it for a discounted line) |
| `custom_unit_price_tax_incl` | object or null | The custom unit price, with tax, the order line was agreed at; null when there was none |
| `discount_tax_excl` | object | The line's discount, before tax |
| `tax_rate` | decimal text | The tax rate in percent, `"24"` |
| `vat_category` | integer or null | The tax authority's VAT category code, for transmission plugins; null when none |
| `vat_exemption_code` | string or null | The tax authority's exemption reason code, for a rate of 0; null when none |
| `total_tax_excl`, `tax_amount`, `total_tax_incl` | object | The line's amount before tax, its tax, and its amount with tax, each on the currency's scale |
| `authority_classification` | string or null | JSON text for a transmission plugin's income classification; the shop writes null |
| `sort_order` | integer | The line's place on the document |
| `tax_name` | string | The name of the tax rule applied, kept at the issue; `""` when none was kept |

On a document whose type carries no money (a delivery note), every amount of a line is zero.

**A tax row**, one object of `taxes`: the lines added up by rate and VAT category, ordered by rate. A line whose amounts
are zero is left out, so a document without money has `[]`.

| Key | Type | What it is |
|---|---|---|
| `id` | integer | The row's id |
| `id_document` | integer | The document |
| `tax_rate` | decimal text | The rate in percent, `"24"` |
| `vat_category` | integer or null | The VAT category code of its lines |
| `exemption_code` | string or null | The exemption reason code of its lines |
| `base_tax_excl` | object | The amount before tax of its lines |
| `tax_amount` | object | The tax of its lines: the sum of each line's rounded tax |

**The PDF** needs the dompdf library (`lib_dompdf`), which ships with Alfa Commerce and is installed with it,
together with the four libraries it needs, so the route works with no extra step. The HTML route does not need it.
If one of them has been removed or disabled, the route answers 503 with a sentence that names the library and says
that the print view shows the document; the notification centre tells the administrators. When the PDF is not made for
another reason, the answer is 500, "This document could not be made into a PDF. The reason is in the documents log. The
print view shows the document."

**Void.** The document and its number stay; it is marked void with your reason. A reason is needed, of 500 characters at
most (422 at `/reason` without one, or for a longer one). Only an issued document can be voided: a second void is
refused with 409, and so is a void of a document that corrective documents not voided name (void those first). The
token's user needs the documents' Change State permission.

```json
{"reason": "Issued to the wrong customer"}
```

A shop needs a document series before any document can be issued (see [Document series](#document-series)). A fresh
installation has none, so the list is empty there:

```json
{"links": {"self": ".../v1/alfa/documents?filter[id_order]=1"}, "data": [], "meta": {"total-pages": 0}}
```

With a series in place, an invoice issued by a status change reads like this in the list (shortened):

```json
{
  "type": "documents",
  "id": "1",
  "attributes": {
    "id": 1, "doc_type": "core.invoice", "status": 1, "number": 1, "number_formatted": "INV-000001",
    "issue_date_local": "2026-11-13", "id_order": 2, "currency_code": "EUR", "buyer_name": "Maria Example",
    "total_tax_excl": "24.40", "total_tax": "0.00", "total_tax_incl": "24.40", "series_code": "A"
  }
}
```

After a void, `status` is 2 and `voided_at`, `voided_by` and `void_reason` are filled. A refusal of the void itself
answers 409 in the words the **Documents** panel shows: what was not done, why, and what to do. A void that failed
answers 500, as [Issue Document](./orders.md#issue-document) does. Two refusals:

```json
{"errors":[{"title":"reason is required to void a document. Nothing was saved.","code":422,"source":{"pointer":"/reason"}}]}
```

```json
{"errors":[{"title":"INV-000001 is already voided. Nothing was changed.","code":409}]}
```

### Void and Replace

A document with a mistake in its buyer, or a tax rate that changed after it was issued, is put right by voiding it and
issuing a replacement in one act: the order screen's **Void & Replace** window, run by its code (`VoidAndReplace`). Both
routes ask the permission **Void & Replace Sales Documents**, which the window asks. See
[replace(): void and replace](../services/documents.md#replace-void-and-replace).

`GET v1/alfa/documents/:id/replacement` previews it, nothing changed. The buyer fields to change go in the query:

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/documents/501/replacement?buyer[buyer_name]=Example%20Ltd&buyer[buyer_vat_number]=EL123456789"
```

```json
{"data": {"type": "documents", "id": "501", "attributes": {
  "id": 501, "available": true, "reason": null, "sentence": null, "detail": null, "credit": false,
  "buyer": {"buyer_name": "Example Ltd", "buyer_vat_number": "EL123456789", "...": "..."},
  "surviving": [], "preview": {...}, "fingerprint": "c07d93aa..."}}}
```

| Key | What it is |
|---|---|
| `available` | Whether the document can be replaced now |
| `credit` | Whether it is a credit note. A credit note's replacement is made out to the buyer of the document it corrects, and takes no buyer change. |
| `buyer` | The buyer the replacement is made out to: the document's, with the changes the query names (`buyer_name`, `buyer_vat_number`, `buyer_tax_office`, `buyer_activity`, `buyer_email`) |
| `surviving` | What the voided document's claims pass on to the replacement |
| `preview` | The replacement as it would be issued, as [preview()](../services/documents.md#preview) gives it |
| `fingerprint` | The preview's fingerprint, sent back to replace |
| `reason`, `sentence`, `detail` | When it is not available, why: the code, the window's sentence, and the detail the window shows under it, or null (below) |

`sentence` and `detail` are in words, in the language of the API's messages; `reason` is the code a program reads. The
detail says what the sentence is about:

| `reason` | `detail` |
|---|---|
| `no_permission` | "Permissions needed: Void & Replace Sales Documents" |
| `active_correctives` | "Void these first: CN-000003, CN-000004" |
| `stock_moving` | "Document type: Delivery note" |
| `wallet_credit_spent` | "10,00 € credited, 4,00 € left in the customer's credit account" |
| `invalid_buyer_email` | The address as it was sent |
| `credit_still_accounts`, `replacement_unavailable` | The numbers of the credit notes the sentence speaks of |
| `buyer_unavailable`, `issuer_refused` | Why, in whole sentences, as an issue would answer it |

The other reasons have no detail: it is null.

`POST v1/alfa/documents/:id/replace` replaces it:

```json
{"reason": "Issued to the wrong buyer", "fingerprint": "c07d93aa...",
 "buyer": {"buyer_name": "Example Ltd", "buyer_vat_number": "EL123456789"}}
```

The document is voided with `reason` and the replacement issued, only when the fingerprint is the preview's. The answer
is 200 with the replacement, a new document with a number of its own. The document replaced now has `status` 2 and
`reason` as its `void_reason`. A read of one document (`GET v1/alfa/documents/:id`) names the document it replaced in
`id_replaces`, as the record holds it: the replacement's `id_replaces` is the voided document's id, and any other
document's is `null`, the voided one's included. The list does not carry it. The replacement of
a credit note that went to the customer's credit account goes there too, the account asked before it is numbered; the
answer then adds `meta.credit_pay_in`, as [Issue Document](./orders.md#issue-document) gives it.

Refused with 422 at its pointer, nothing changed: no `reason` (`/reason`: "Voiding requires a reason."), no `fingerprint`
(`/fingerprint`: "send fingerprint, the one of the preview read at GET .../replacement."), `buyer` that is not an object
of the five buyer fields as text (`/buyer/<key>`), and any other key. A refusal of the act answers 409 in the window's
words, among them a fingerprint that is no longer the preview's (the document or its order changed). A shop whose
documents are issued by an external system answers 409. A document that does not exist answers 404. An act that failed
answers 500, as [Issue Document](./orders.md#issue-document) does.

## Document types

A document type says what kind of paper a document is. Plugins add types (see
[Document events](../events/document-events.md)); nobody makes one by hand, over the API or on the screen. The API
reads them, and runs what the **Document types** screen runs on them, through its model and with the documents'
permissions:

| Method and address | What it does |
|---|---|
| `GET v1/alfa/documenttypes`, `GET v1/alfa/documenttypes/:id` | Lists the types, or reads one |
| `PATCH v1/alfa/documenttypes/:id` | Changes what the type's form changes: its names per language (`translations`), `color`, `icon`, `ordering` and `state` (published or not). What the body leaves out stays. What the provider declares (`alias`, `family`, `quantity_pool`, `shows_prices`, `movement_mode`, `requires_buyer_tax_id`, `stock_effect`, `default_layout`, `is_core`, `params`) is not written, nor `requires_original`, which the family decides, nor which sales types a credit type corrects. Edit permission. |
| `DELETE v1/alfa/documenttypes/:id` | Deletes the type with its names in every language, in one transaction, in one call (types have no trash): 204. Delete permission. |
| `POST v1/alfa/documenttypes/sync` | The list's **Sync providers**, no body: the types every installed provider declares are registered, or brought to the provider's version. 200 with `meta.sync`: `registered` (the providers registered), `errors` (by provider, each that could not be read, with why) and `title`, the screen's sentence. Edit permission. |

A delete is refused, 409 with the screen's sentence and nothing deleted, for a core type ("Core document types cannot
be deleted."), a type documents or series name ("This type is referenced by documents or series and cannot be
deleted; disable it instead."), and a type a credit type is set to correct ("This type cannot be deleted while a
credit document type is set to correct it: ... Delete that credit type first, or change what it corrects.").

**A list row holds:** `id`, `alias`, `name`, `family`, `quantity_pool`, `shows_prices`, `movement_mode`,
`requires_original`, `requires_buyer_tax_id`, `stock_effect`, `icon`, `color`, `ordering`, `state`, `is_core`.

**One record holds also:** `corrects`, `default_layout`, `provider` and `provider_version`. With
`include=translations`, a list row and one record also hold `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The type's id |
| `alias` | string | Its fixed key: `core.invoice`, or `<vendor>.<type>` for a type a plugin adds |
| `name` | string | Its name, in the request's language (see [Reading](./overview.md#reading)) |
| `family` | string | `sales`, `credit`, `logistics` or `informational`. A sales or credit type carries money; a logistics or informational type does not |
| `quantity_pool` | string | How its quantities count against the order: `sales` (one count shared by every sales type, so a unit is never sold on two documents), `credit` (draws on what the sales documents issued), `independent` (a count of its own) or `none` (not counted) |
| `shows_prices` | integer | 1 when its documents print prices, taxes and totals, 0 when they do not |
| `movement_mode` | string | The movement block (purpose, carrier, vehicle): `none`, `optional` or `required` |
| `requires_original` | string | Whether its documents name the document they correct, which the type's family decides and nothing stores: `required` for a credit type, `no` for a type of any other family |
| `corrects` | list of strings | One record only. For a credit type, the aliases of the sales types it corrects: an automatic correction of such a document is issued as this type. `[]` for none |
| `requires_buyer_tax_id` | integer | 1 when an issue needs the buyer's tax/VAT number, 0 when it does not |
| `stock_effect` | string | What issuing it does to stock: `none`, `deduct` or `restore` |
| `default_layout` | string | One record only. The layout its documents print with; `""` for `documents.<alias>.default` |
| `icon` | string | The icon class shown beside it in the lists |
| `color` | string | Its colour, `#rrggbb`, or `""` |
| `ordering` | integer | Its place in the lists |
| `state` | integer | 1 shown in the pickers, 0 hidden. The documents of a hidden type stay |
| `is_core` | integer | 1 for a type the shop installs itself: it cannot be deleted, and what it declares is fixed |
| `provider` | string | One record only. The extension that registered it; `""` for a core type |
| `provider_version` | string | One record only. The version of that extension that registered it last |
| `translations` | object | With `include=translations`: its `name` in each language, keyed by language (`en_gb`) |

The invoice of a fresh installation has the alias `core.invoice`.

## Document series

A series numbers the documents of one type: its code, its next number and how it is padded, whether it starts again
each year, and the issuer its documents print. `v1/alfa/documentseries` has the five standard routes, through the
**Document series** screen's list and the series form's model, under the documents' permissions.

A new series needs `code` (printed on its documents, at most 20 characters) and `seller_name` (the issuer its
documents print), as the form requires; one without them is refused with 422, `Field required: Series code` at `/code`
and `Field required: Seller name` at `/seller_name`. The rest take the form's defaults: `doc_type` `core.invoice` (a
type's alias), `padding` 6, `next_number` 1, `year_scoped` 0, `is_default` 0, `state` 1. A `code` another series of the
same document type has is refused with 422 at `/code`, on a create and on a change: "Another series of this document
type already has the code A. Nothing was saved.". A `doc_type` that is not the alias of one of the shop's document
types, letter for letter, is refused with 422 at `/doc_type`, on a create and on a change: "The document type
CORE.INVOICE is not one of the shop's document types. Nothing was saved.". A retail receipt series, unpublished:

```json
{"doc_type": "core.retail_receipt", "code": "R", "seller_name": "Example Ltd", "state": 0}
```

The answer is 201 with the series and its address in `Location`.

- **The list** takes `filter[search]` (the code, title or prefix; `id:12` for one), `filter[state]` (1 or 0, both
  when left out) and `filter[doc_type]`; `list[ordering]` is one of `id`, `doc_type` (when left out), `code`, `title`,
  `next_number`, `is_default` and `state`, another answers 400. Each row carries `documents_count`, the documents it
  numbered, and `references_count`, every document that names it, drafts among them.
- **A list row holds:** `id`, `doc_type`, `code`, `title`, `prefix`, `padding`, `next_number`, `year_scoped`,
  `branch_code`, `is_default`, `layout`, `state`, `documents_count`, `references_count`, `last_issued_at`.
- **One record holds also:** `current_year`, `positions`, `seller_name`, `seller_vat_number`, `seller_tax_office`,
  `seller_activity`, `seller_address`, `seller_extra`, `created`, `modified`; not `documents_count` and
  `references_count`.

  | Field | Type | What it is |
  |---|---|---|
  | `id` | integer | The series' id |
  | `doc_type` | string | The alias of the type it numbers |
  | `code` | string | **Series code**, printed on its documents, unique within its type |
  | `title` | string | **Title**, an internal label, never printed |
  | `prefix` | string | **Number prefix**, printed before the number, `INV-` |
  | `padding` | integer | **Zero padding**: the digits of the printed number; 6 prints `000123` |
  | `next_number` | integer | **Next number**: the number the next document takes |
  | `year_scoped` | integer | **Restart yearly**: 1 when the count starts again at 1 each year, in the shop's time zone; 0 when it does not |
  | `current_year` | integer or null | One record only. For a series that restarts yearly, the year `next_number` counts in; null before its first document, and for a series that does not restart |
  | `branch_code` | string | **Branch code**, for reporting to a tax authority; `""` for none |
  | `is_default` | integer | **Default for its type**: 1 for the series an automatic issue of its type uses |
  | `layout` | string | **Rendering layout**; `""` for the layout of its type |
  | `positions` | object | One record only. **Document texts**, see `positions` below: `{"en-GB": {"<place>": "text", "_show_<section>": "1"}}`, each `_show_` key `"1"` or `"0"` for whether a section of the layout prints; `{}` for none |
  | `state` | integer | 1 published, 0 unpublished |
  | `seller_name`, `seller_vat_number`, `seller_tax_office`, `seller_activity` | string | One record only. The issuer its documents print: **Seller name**, **Seller tax/VAT number**, **Seller tax office**, **Seller business activity** |
  | `seller_address`, `seller_extra` | string or null | One record only. **Seller address** and **Seller extra details** (business registry number, phone, web, IBAN), as plain text |
  | `documents_count`, `references_count` | integer | List only. See **The list** above |
  | `last_issued_at` | date text or null | When it last issued a document, UTC; null before the first |
  | `created` | date text | One record only. When it was made |
  | `modified` | date text or null | One record only. When it was last changed |

- **A change** is the form's save: what the body leaves out stays. A series a document names keeps its counter and its
  type as stored. A series made the default of its type (`is_default` 1) takes that place from the type's other
  default.
- **`positions`** are the texts the document's layout prints in its places, by language:
  `{"<language>": {"<place>": "text"}}`. A PATCH sends them the same way, and a language or a place it leaves out
  keeps its text. Another shape answers 422.
- **A delete** is in one call (series have no trash): 204. A series a document names, a draft among them, is never
  deleted: 409 with the screen's sentence ("A series with issued documents cannot be deleted; unpublish it to retire
  it.").

## Tasks

A task is one piece of background work that a save left for later: an e-mail to send, a document to issue, a
price index to rebuild. See [Background work](../architecture/background-work.md) for how tasks work. The API
shows them in two places.

**In the answer of a write.** `meta.tasks` lists the work the request left, each with its state and its own
address (shortened):

```json
{
  "meta": {
    "tasks": [{
      "id": 3, "type": "single", "handler": "order.entitlements", "owner": "com_alfa",
      "scope": "order:1", "state": "done", "percent": 100, "merged": false,
      "links": {"self": "https://your-shop.example/api/index.php/v1/alfa/tasks/3"}
    }]
  }
}
```

`type` is `single` for one small piece of work that belongs to one record, and `job` for long work over many
records.

`meta.tasks` lists the jobs the request wrote or joined; the answer of an order also lists the singles of that order.
It lists only the tasks the token's user may read (see the table below), and at most 100 a request. Each entry:

| Key | Type | What it is |
|---|---|---|
| `id`, `type`, `handler`, `owner`, `scope`, `state`, `done_units`, `total_units`, `percent` | as a task's | The same as in a task's read (below), at the moment the answer is written |
| `merged` | boolean | true when the request joined work of the same scope that already waited or ran, instead of writing its own |
| `links.self` | string | The task's full address |

**On routes of their own:**

| Method and address | What it does | Who may |
|---|---|---|
| `GET v1/alfa/tasks` | Lists tasks, the newest first. Filters: `filter[state]`, `filter[type]` (`single` or `job`), `filter[owner]` (`com_alfa`, or a plugin as `alfa.example`); a state or a type no task can have lists none. `page[limit]` is 20 when left out and 100 at most, with the `page_limit` warning above it. | Users with the permission Use Maintenance Tools |
| `GET v1/alfa/tasks/:id` | Reads one task | The user who caused it; for a single of an order that is Alfa's own, a user with Orders: View; for any other task, a plugin's task about an order included, a user with Use Maintenance Tools |
| `POST v1/alfa/tasks/:id/process` | Works on a job for up to 2 seconds | Users with Use Maintenance Tools |
| `POST v1/alfa/tasks/:id/resend` | The Background screen's **Resend**: a failed or held e-mail sent again, by a new task, to the recipients not recorded as sent; the old task becomes resolved. No body. 201 with the new task, `Location` naming it. | Those who may read the task, with Use Maintenance Tools |
| `POST v1/alfa/tasks/:id/run-again` | **Run again**: a failed or held single run again, by a new task, for the parts not recorded as done; the old task becomes resolved. No body. 201 with the new task, `Location` naming it. | The same |
| `POST v1/alfa/tasks/:id/retry` | **Retry**: a failed job back in the queue, its failures reset; it continues from where it stopped. No body. 200 with the job. | The same |
| `POST v1/alfa/tasks/:id/resolve` | **Mark resolved**: a failed or held single, or a failed job, closed with no action, `{"reason": "Sent by hand"}`. 200 with the task. | The same |
| `POST v1/alfa/tasks/:id/cancel` | **Cancel**: work that has not finished stopped, `{"reason": "Started by mistake"}`: a waiting task or job at once, a running job once its step has ended (a running single is refused). An extension's work only: none of the shop's own work may be cancelled. 200 with the task. | The same |
| `DELETE v1/alfa/tasks/:id` | The Background list's **Delete**: a finished entry (done, resolved or cancelled). 204. | The same |

A task you may not read answers 404, the same as a task that does not exist, so the API never reveals that a
task is there.

The actions run the code of the screen's buttons (`TaskStaff::act()`), and the answer's `meta.message` is what the
screen says. A key the body of Mark resolved or Cancel does not take is left out, with a `not_a_field` warning in
`meta.warnings`. A refusal is the screen's sentence: 422 at `/reason` when a reason is needed and missing, 409 when
the task is no longer in a state the action takes, when its work does not offer the action (an e-mail offers
**Resend**, other work **Run again**), when another job of the same work already waits or runs (**Retry**), and for a
Delete of an entry that is not finished. An action that failed answers 500, "The action stopped with an unexpected
error; the details are in the tasks log (com_alfa_tasks.php).".

**A task holds:** `id`, `type`, `handler`, `owner`, `scope`, `state`, `done_units`, `total_units`, `percent`,
`run_after`, `created_at`, `started_at`, `finished_at`, `updated_at`, `origin`, `last_error`, `result`.

`owner` is `com_alfa` for the shop's own work, or the plugin that declared the work, as `group.element`
(`alfa.example`); `handler` is then the name the plugin declares. `result` is what a plugin's done task or job
reported; for a `media.fetch` job, what became of each image so far; for a `stock.repair` job (a section's repair of
every product it lists, on the **Inventory audit** screen), its counts so far: `total`, `checked`, `repaired`,
`corrected` (the figures corrected), `released` (the units offered for sale again), and `refused`, the product it
stopped at with why (`item`, `gone`, `reason`), or null. It is `null` for the shop's other work. `last_error` is null
for a reader without Use Maintenance Tools.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The task's id |
| `type` | string | `single` or `job`, see above |
| `handler` | string | What work it is: see [Handlers](#handlers) below |
| `owner` | string | `com_alfa`, or the plugin as `group.element`, see above |
| `scope` | string or null | For a job, what it covers: `catalogue.rebuild`, `outbound.deliver:3`, `places.order:de_de`. For a single, what it is about: `order:15`; null when it is about nothing |
| `state` | string | See [States](#states) below |
| `done_units`, `total_units` | integer | How far it is: the parts done, and the parts in all |
| `percent` | integer | 100 when it is done; otherwise `done_units` in hundredths of `total_units`, rounded down, and 0 while `total_units` is 0 |
| `run_after` | date text | Not before this time, UTC, with milliseconds: when it was written, or when its next try is due |
| `created_at` | date text | When it was written, UTC, with microseconds |
| `started_at` | date text or null | When it first ran, UTC, with milliseconds; null before |
| `finished_at` | date text or null | When it ended, UTC, with milliseconds; null while it has not |
| `updated_at` | date text | When it last changed, UTC, with milliseconds |
| `origin` | string | Where the request that wrote it ran: see [Origins](#origins) below |
| `last_error` | string or null | The first line of its last error, at most 200 characters (cut with `...`), in the reader's language when the error is the work's own; `""` when there is none. Null for a reader without Use Maintenance Tools |
| `result` | object, list or null | See above |

**Waiting for a job.** Call `process` until the job no longer waits:

```mermaid
sequenceDiagram
    participant C as Your program
    participant A as Alfa Commerce
    C->>A: POST v1/alfa/items (a new price)
    A->>C: 201, meta.tasks names job 2
    loop until the answer is 200
        C->>A: POST v1/alfa/tasks/2/process
        A->>C: 202 with Location and Retry-After 5 (still working)
    end
    A->>C: 200 with the task (no longer pending or running)
```

A job still pending or running after its 2 seconds answers 202, here job 40, a catalogue rebuild:

```http
HTTP/1.1 202 Accepted
Location: https://your-shop.example/api/index.php/v1/alfa/tasks/40
Retry-After: 5
```

```json
{
  "links": {"self": "https://your-shop.example/api/index.php/v1/alfa/tasks/40/process"},
  "data": {
    "type": "tasks",
    "id": "40",
    "attributes": {
      "id": 40, "type": "job", "handler": "catalogue.rebuild", "owner": "com_alfa", "scope": "catalogue.rebuild",
      "state": "pending", "done_units": 1200, "total_units": 5000, "percent": 24,
      "run_after": "2026-12-03 10:30:02.135", "created_at": "2026-12-03 10:29:58.204117",
      "started_at": "2026-12-03 10:29:58.311", "finished_at": null, "updated_at": "2026-12-03 10:30:02.135",
      "origin": "api", "last_error": "", "result": null
    }
  }
}
```

`Location` is the job's full address, in the form the request was made in, as a created record's is: without
`index.php` for a request behind a rewrite that leaves it out. `Retry-After` is always 5. The body is the job as a read gives it. A job that
is no longer pending or running, a failed one among them, answers 200 with the same body and neither header.

You do not have to call `process`. The shop does its background work by itself, as described in
[Background work](../architecture/background-work.md). `process` is for a program that wants to wait for the
result.

Only a job can be processed:

```json
{"errors":[{"title":"Only a job can be processed; a single runs after the save that wrote it.","code":409}]}
```

The API has no route that creates a task: tasks are left by the shop's own saves, and by a plugin that asks for
background work of its own. A plugin that lets a client ask for its work adds a route of its own for it (see
[Background work of a plugin](../plugins/background-work-plugins.md)).

### States

What each `state` means. The rules that move a task from one to the next are in
[Background work](../architecture/background-work.md#the-states), and those of a job in
[The life of a job](../architecture/background-work.md#the-life-of-a-job).

| `state` | What it means |
|---|---|
| `pending` | Waiting: for its first run, or for its next try |
| `running` | Being worked on now |
| `done` | Ended normally |
| `failed` | Failed, and not tried again by itself: it waits for staff |
| `held` | A single only: nobody can know whether its work took effect, so it is not tried again by itself. It waits for staff |
| `resolved` | Closed by staff, with Resend, Run again or Mark resolved; a failed job also when a later job of the same work ended done |
| `cancelled` | A plugin's work, cancelled before it ended: by the plugin, by staff, or at the plugin's uninstall |

### Origins

| `origin` | Where the request that wrote it ran |
|---|---|
| `admin` | The administrator |
| `site` | The storefront |
| `api` | The REST API |
| `cli` | Outside a web request: Joomla's command line, or another program that runs Joomla without one |

### Handlers

`handler` names the work. The shop's own work has `owner` `com_alfa` and one of the names below; what each kind does
when it fails, and how long it is kept, is in [Background work](../architecture/background-work.md#the-kinds-of-task-and-their-rules)
for the singles and in its [jobs table](../architecture/background-work.md#when-it-is-used) for the jobs.

The singles:

| `handler` | What it does |
|---|---|
| `notice` | Writes a notification raised during a save |
| `order.stock` | Applies the stock movement a status change asks for |
| `order.document_stock` | Stands for a document whose stock movement a stock plugin refused; **Run again** tries the movement again |
| `order.entitlements` | Gives or takes away the order's download access |
| `order.documents` | Issues the documents a status change or a payment issues |
| `order.status_email` | Sends the e-mail of the status the order entered |
| `order.placement_email` | Sends the order confirmation e-mail |
| `order.status_event` | Calls each listener of `onOrderStatusChange`, one at a time |
| `order.dispute_email` | Sends staff the e-mail of a card dispute |
| `order.dispute_event` | Calls each listener of `onAlfaDisputeChanged`, one at a time |
| `stock.alert_email` | Sends the back-in-stock e-mail of one request |
| `payment.automation` | Moves the order to the status its payment's state asks for |
| `shipment.automation` | Moves the order to the status its shipment's state asks for |
| `payment.refund_flip` | Marks a payment refunded once its settled refunds cover it |
| `work.settled` | Tells a plugin how its task or job ended (`onAlfaWorkSettled`) |

The jobs:

| `handler` | What it does |
|---|---|
| `price.set.prepare` | Prepares the list prices of a pricing context |
| `price.index.tidy` | Removes the price index's replaced and ended prices |
| `catalogue.rebuild` | Rebuilds the catalogue entries of the items that are owed |
| `search.rebuild` | Rebuilds the index of the search engine set in Options |
| `search.words` | Writes the words the shop's own search index owes |
| `stock.effects.drain` | Applies the stock movements still owed |
| `stock.repair` | Repairs the stock figures of the products an **Inventory audit** section lists |
| `media.thumbnails.recreate` | Makes the gallery's thumbnails again |
| `media.fetch` | Fetches the images a REST API write gave by their address |
| `tasks.prune` | Deletes the finished tasks and jobs that are old enough |
| `order.dispute.remind` | Reminds staff three days before a card dispute's evidence is due |
| `outbound.deliver` | Tells one consumer the changes it is owed, its scope `outbound.deliver:<consumer id>` (see [Outgoing notifications](./notifications.md)) |
| `discount.reach` | Counts the products a discount rule reaches |
| `cart.retention` | Deletes the carts past their retention, with the checkout details nothing uses |
| `stock.alerts` | Writes the back-in-stock e-mails of one product or variant, its scope `stock.alerts:<product id>:<variant id>` |
| `stock.alerts_daily` | Deletes the sent back-in-stock requests past their days and looks again at the waiting ones |
| `places.names` | Writes the names of the countries and regions in one content language |
| `places.regions` | Brings a new version of the countries and regions list to the regions of one country |
| `places.order` | Makes the order of the countries and regions in one content language, its scope `places.order:<language>` (`places.order:de_de`); asked when a language's order was never made |
| `price.audit` | Checks the prices |
| `stock.audit` | Audits the inventory |
| `setup.checklist` | Checks the store setup |
| `order.reconciliation` | Checks the orders against their documents and payments |
| `dashboard.figures` | Computes the Dashboard's figures |

**A plugin's work** has the plugin as its `owner`, `group.element` (`alfa.example`), and as its `handler` the name the
plugin declares in `onAlfaDeclareWork`: lower-case words of letters, digits and `_`, each beginning with a letter,
joined by dots, at most 64 characters, one kind of work a name within the plugin (`invoice.submit`). See
[Declaring the work](../plugins/background-work-plugins.md#declaring-the-work).
