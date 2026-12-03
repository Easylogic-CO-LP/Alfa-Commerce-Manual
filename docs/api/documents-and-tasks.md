---
sidebar_position: 5
title: Documents and tasks
description: "The REST API routes for sales documents, document types and background work (tasks) of Alfa Commerce."
---

# Documents and tasks

<AlfaVersion verified="2.3.0" />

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

**The PDF** needs the dompdf library (`lib_dompdf`), which ships with Alfa Commerce and is installed with it,
together with the four libraries it needs, so the route works with no extra step. The HTML route does not need it.
If one of them has been removed or disabled, the route answers 503 with a sentence that names the library and says
that the print view shows the document; the notification centre tells the administrators.

**Void.** The document and its number stay; it is marked void with your reason. A reason is needed (400 without one, 500 characters at most). Only an issued document can be voided:
a second void is refused with 409, and so is a void of a document that corrective documents not voided name (void
those first). The token's user needs the documents' Change State permission.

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

After a void, `status` is 2 and `voided_at`, `voided_by` and `void_reason` are filled. Two refusals of a void:

```json
{"errors":[{"title":"reason is required to void a document","code":400}]}
```

```json
{"errors":[{"title":"DocumentIssuer: void failed: document #1 is not issued; only issued documents can be voided.","code":409}]}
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
| `reason`, `sentence`, `detail` | When it is not available, why: the code, the window's sentence, and the detail |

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
documents are issued by an external system answers 409. A document that does not exist answers 404.

## Document types

A document type says what kind of paper a document is. Plugins add types (see
[Document events](../events/document-events.md)); nobody makes one by hand, over the API or on the screen. The API
reads them, and runs what the **Document types** screen runs on them, through its model and with the documents'
permissions:

| Method and address | What it does |
|---|---|
| `GET v1/alfa/documenttypes`, `GET v1/alfa/documenttypes/:id` | Lists the types, or reads one |
| `PATCH v1/alfa/documenttypes/:id` | Changes what the type's form changes: its names per language (`translations`), `color`, `icon`, `ordering` and `state` (published or not). What the body leaves out stays. What the provider declares (`alias`, `family`, `quantity_pool`, `shows_prices`, `movement_mode`, `requires_original`, `requires_buyer_tax_id`, `stock_effect`, `default_layout`, `is_core`, `params`) is not written, nor which sales types a credit type corrects. Edit permission. |
| `DELETE v1/alfa/documenttypes/:id` | Deletes the type with its names in every language, in one transaction, in one call (types have no trash): 204. Delete permission. |
| `POST v1/alfa/documenttypes/sync` | The list's **Sync providers**, no body: the types every installed provider declares are registered, or brought to the provider's version. 200 with `meta.sync`: `registered` (the providers registered), `errors` (by provider, each that could not be read, with why) and `title`, the screen's sentence. Edit permission. |

A delete is refused, 409 with the screen's sentence and nothing deleted, for a core type ("Core document types cannot
be deleted."), a type documents or series name ("This type is referenced by documents or series and cannot be
deleted; disable it instead."), and a type a credit type is set to correct ("This type cannot be deleted while a
credit document type is set to correct it: ... Delete that credit type first, or change what it corrects.").

**A list row holds:** `id`, `alias`, `name`, `family`, `quantity_pool`, `shows_prices`, `movement_mode`,
`requires_original`, `requires_buyer_tax_id`, `stock_effect`, `icon`, `color`, `ordering`, `state`, `is_core`.

**One record holds also:** `corrects`, `default_layout`, `provider`, `provider_version`, and with
`include=translations` its `translations`.

The invoice of a fresh installation has the alias `core.invoice`.

## Document series

A series numbers the documents of one type: its code, its next number and how it is padded, whether it starts again
each year, and the issuer its documents print. `v1/alfa/documentseries` has the five standard routes, through the
**Document series** screen's list and the series form's model, under the documents' permissions.

A new series needs `doc_type` (a type's alias), `code` (printed on its documents, at most 20 characters) and
`seller_name` (the issuer its documents print), as the form requires; one without them is refused with 400. The rest
take the form's defaults: `padding` 6, `next_number` 1, `year_scoped` 0, `is_default` 0, `state` 1. A retail receipt
series, unpublished:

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
Delete of an entry that is not finished.

**A task holds:** `id`, `type`, `handler`, `owner`, `scope`, `state`, `done_units`, `total_units`, `percent`,
`run_after`, `created_at`, `started_at`, `finished_at`, `updated_at`, `origin`, `last_error`, `result`.

`owner` is `com_alfa` for the shop's own work, or the plugin that declared the work, as `group.element`
(`alfa.example`); `handler` is then the name the plugin declares. `result` is what a plugin's done task or job
reported; for a `media.fetch` job, what became of each image so far; for a `stock.repair` job (a section's repair of
every product it lists, on the **Inventory audit** screen), its counts so far: `total`, `checked`, `repaired`,
`corrected` (the figures corrected), `released` (the units offered for sale again), and `refused`, the product it
stopped at with why (`item`, `gone`, `reason`), or null. It is `null` for the shop's other work. `last_error` is null
for a reader without Use Maintenance Tools.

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

## Not documented yet

- The fields of a document's `lines`, `taxes` and `series` one by one.
- The values of a task's `state`, `handler` and `origin`. See
  [Background work](../architecture/background-work.md) for the states.
- An example of a 202 answer. A job that has finished when `process` is called answers 200; a job still working
  answers 202 with `Location` (`v1/alfa/tasks/:id`) and `Retry-After: 5`.
