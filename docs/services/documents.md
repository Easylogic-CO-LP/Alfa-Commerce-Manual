---
sidebar_position: 5
title: Documents
description: The service that issues, voids, replaces and credits sales documents, what it guarantees and refuses, how numbers are drawn, and how an extension takes part.
---

# Documents

<AlfaVersion verified="3.0.0" />

A **document** is an invoice, a receipt, a credit note or a delivery note issued for an order. Every document is
issued and voided by one class, `DocumentIssuer` (`administrator/src/Service/Document/DocumentIssuer.php`). This page
explains what that class guarantees, so that you know what your listener can rely on and what a draft must pass.

The events are on [Document events](../events/document-events.md). The words **document type**, **series** and
**draft** are explained there and in the [Glossary](../reference/glossary.md#documents-and-languages).

## What it does

| The act | The method | In plain words |
|---|---|---|
| Issue | `DocumentIssuer::issue()` | Gives a draft a number and stores it for good |
| Preview | `DocumentIssuer::preview()` | Says what a draft would become, and stores nothing |
| Void | `DocumentIssuer::void()` | Withdraws an issued document. The number and the content stay. |
| Void and replace | `DocumentIssuer::replace()` | Voids a document and issues its replacement as one act |
| Credit | `DocumentIssuer::issue()` with a credit type | A credit note is a document of a credit type that names the document it corrects. There is no separate method. |

### May an extension call it

| | |
|---|---|
| **The doors this manual documents** | The three events `onDocumentBeforeIssue`, `onDocumentIssued` and `onDocumentVoided`, and a document type provider. See [Document events](../events/document-events.md). |
| **What the code says** | Nothing in `DocumentIssuer` addresses an extension as a caller, and nothing forbids one. Its methods are public and static and take plain arrays. Its comments mention other callers (a returns workflow, a scheduled job) without saying whether they are Alfa's own or an extension's. The code does not settle the question. |
| **What the code does not give you** | No plugin or module that ships with Alfa Commerce calls it, so there is no shipped example. `issue()`, `void()` and `replace()` check a permission themselves. They do not read the `documents_issuer` setting: the order screen's issuing tasks check it. |
| **What follows** | Use the events. This manual does not document a call to `DocumentIssuer` from an extension. The rest of this page describes what the issuer guarantees, so that a listener knows what it can rely on. The classes around the issuer (`CreditCalculator`, `IncrementalCorrection`, `VoidAndReplace`, `AutoIssuePolicy`, `StockBridge`, `OrderItemLines`, `OrderChargeLines`) are core's own. |

## When it is used

| Who asks | When |
|---|---|
| Staff | On the order's screen: issue a document, issue a credit note, void, void and replace |
| Alfa Commerce | When an order enters a status that issues documents, or when a payment settles on an order whose status issues only once the order is paid. This is [background work](../reference/glossary.md#background-work). |
| The REST API | To void a document. Its routes that read a document, as PDF or as HTML, use the renderers below. |

When the shop's setting says an outside system issues its documents (`documents_issuer` set to `external`), Alfa
issues nothing automatically, and the order screen's own tasks do nothing either: issue a document, issue a
correction, void and replace. Each answers with a message and stops. Voiding an existing document is not switched
off by the setting.

## A staff issue, step by step

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant L as Plugins that listen
    Staff->>Alfa: Presses the button that issues a document on the order
    Alfa->>Alfa: Checks the permissions and builds the draft from the order
    Alfa->>L: onDocumentBeforeIssue (may change the draft, may refuse)
    Alfa->>Alfa: Checks that the stock step of the document's type is possible
    Alfa->>Alfa: Starts the save and locks the order
    Alfa->>Alfa: Checks the draft and what the order can still be documented for
    Alfa->>Alfa: Locks the series and draws the number
    Alfa->>Alfa: Writes the document, its lines, its tax summary and the History entry
    Note over Alfa: The save is final here
    Alfa->>Alfa: Clears the alerts that waited for it, moves stock if the type moves stock
    Alfa->>L: onDocumentIssued
    Alfa->>Staff: Shows the document with its number
```

What the picture means:

- **Steps 3 and 4 run before the save is open.** A refusal there uses no number.
- **The order is locked first (step 5).** Two documents for the same order are issued one after the other, never
  at the same moment.
- **The number is drawn last (step 7), inside the save.** If the save fails, the number is not used.
- **The save is final at `DocumentIssuer.php` line 534** (the commit). The document exists from there.
- **Steps 9 and 10 run only after the save is final.** When the document is issued inside a bigger save, they wait
  for that save. If that save is undone, they never run.
- **The stock step (step 9) cannot undo the document.** If it fails, the document stays, the stock step stays owed
  and staff are told.

The same flow with a later void is on [Event flows](../events/flows.md#documents).

## issue()

### What it does

Takes a draft, asks `onDocumentBeforeIssue`, checks the draft, draws the next number of the series and writes the
document. Returns the stored document row. The fourth argument says who issues.

```php
public static function issue(
    array $draft,
    bool $manageTransaction = true,
    bool $applyStockEffect = true,
    User|SystemActor|null $actor = null,
): object
```

### What you must provide

The draft's required keys are `doc_type`, `id_order` and `lines` (at least one). A credit also needs `id_corrects`.
The main keys are listed on [Document events](../events/document-events.md#ondocumentbeforeissue); the full list is
in the comment above `issue()`.

| Argument | Meaning |
|---|---|
| `$manageTransaction` | `true`: `issue()` saves as one unit of its own. `false`: the caller has already opened a database transaction. Then the draft must have been answered by `beforeIssue()` **before** that transaction was opened. |
| `$applyStockEffect` | `true`: the stock step of the document's type is applied. `false`: only for a caller that has already moved these goods through the stock service itself, so that they are not moved twice. |
| `$actor` | A person (a Joomla `User`) must hold Sales Documents: Create. A `SystemActor` (`administrator/src/Service/Document/SystemActor.php`, made with the name of the policy) is the shop's own policy and asks no permission: the automatic issue on a status uses it. Left out, the request's own user is judged. |

### What it guarantees

| | |
|---|---|
| **One document at a time per order** | The order's row is locked for the whole issue |
| **Numbers without gaps** | The number is drawn at the last moment, inside the save. A failed issue never uses one. |
| **The draft is checked after the listeners** | A listener of `onDocumentBeforeIssue` may change the draft. The changed draft passes every check, as if staff had typed it. |
| **The order is never over-documented** | The quantities and amounts of all issued sales documents together never exceed the order. Credits draw on issued sales documents. Delivery notes are counted on their own. An order's discount follows the goods. An order or item discount is kept as its share of each order line it took money off, and each sales document takes, for every line it invoices, that line's share for the quantity it invoices, at the line's own tax rate: the document that invoices a line's last units takes the rest of the line's share, the one that takes the order's last goods takes the rest of the discount, and none takes it from the shipping or the fees. The document screen has no tick for such a discount. Goods invoiced without their share of a discount leave that share unclaimable, whether the invoice was issued without its share or before the discount was on the order (a coupon added after a partial invoice): the document screen says how much from the moment it is unclaimable, the order's invoices exceed the order by it until a credit note gives it back, and an automatic issue says so in the order's notifications. See [Discounts, line by line](#discounts-line-by-line). Issued documents are never rewritten. |
| **Kept as issued** | The stored document is never edited or deleted. See [Kept as issued](#kept-as-issued). |
| **Totals from the lines** | The document's totals and its summary per tax rate are worked out from its own stored lines |
| **A delivery note carries no money** | Its amounts are stored as zero whatever the draft says |
| **Announced only when final** | `onDocumentIssued` is announced after the save the document belongs to is final, and never for a document that was undone |

### What it refuses

`issue()` refuses by throwing. Nothing is stored and no number is used.

| It refuses | When it is checked |
|---|---|
| An actor who lacks Sales Documents: Create. It is a `DocumentRefusedException` with a sentence for staff. | Before anything |
| A listener of `onDocumentBeforeIssue` that throws, or that leaves a database transaction open | Before the save |
| An unknown `doc_type`, a draft without `id_order`, a draft without lines | Before the save |
| `id_replaces` set by anyone but `replace()` | Before the save |
| A stock step that is not possible: for example a deduction that would take stock set aside for other orders | Before the save |
| An order that names no currency | Inside the save |
| A draft that breaks a rule: a document of a credit type without `id_corrects`, `id_corrects` on a type of another family (the family decides, `DocumentHelper::requiresOriginal()`), a type that requires the buyer's name or tax number and has none, a delivery note without the purpose of the movement, a line without a name, without a quantity above 0 or without unit prices, a shipping, fee or adjustment line of a sales document or a credit without the charge it bills (`id_source`) | Inside the save |
| More than the order holds, or for a credit more than the corrected document can still give back | Inside the save |
| A type with no series given and no default series, a series that is unpublished, or a series of another type | Inside the save |
| A call inside an open transaction with a draft that `beforeIssue()` did not answer, or a draft changed after it was answered | After the permission, before anything else |

A refusal made inside the save reaches the caller as a `RuntimeException` whose message starts with
`DocumentIssuer: issue failed:`. A refusal made before the save keeps its own form: the issuer's own checks throw a
`RuntimeException` whose message starts with `DocumentIssuer:`, the stock check throws one whose message starts
with `Inventory:`, and what a listener of `onDocumentBeforeIssue` throws reaches the caller as the listener threw
it. These messages are for the log. What staff can meet and put right carries a sentence of its own: the exception
chain holds a `DocumentRefusedException` (below), or the stock service's refusal.

## preview()

```php
public static function preview(array $draft): object
```

Runs the same checks and the same arithmetic as `issue()` and stops. It opens no save, takes no lock, draws no
number, checks no stock and announces no event. It never throws for something `issue()` would refuse: the answer
has `valid` (`false` for a refusal), `reason`, the technical message, and `refusal_key` with `refusal_values`, the
language key of the sentence staff read and its values (`""` and `[]` when there is none).

The answer's properties: `valid`, `reason`, `lines`, `totals`, `tax_summary`, `currency_code`, `currency_scale`,
`number_formatted` (always `null`), `buyer`, `refusal_key` and `refusal_values`.

A preview is a look at one moment. `issue()` checks everything again with the order locked.

## void()

### What it does

```php
public static function void(int $documentId, string $reason, ?int $actorId = null, bool $manageTransaction = true): object
```

Marks an issued document as voided and records who voided it, when and why. The number and the content are not
touched. There is no way back: a voided document is never issued again.

### What it guarantees

| | |
|---|---|
| **The number stays used** | The series has no gap |
| **A credit note gives back what it claimed** | If the credit note paid customer credit, that credit is taken back. If it put goods back in stock, that movement is reversed. Both happen inside the same save as the void. |
| **A delivery note's stock stays out** | Voiding the paper does not bring the parcel back. The order's status decides about that stock. |
| **Announced only when final** | `onDocumentVoided` is announced after the save is final |

### What it refuses

| It refuses | |
|---|---|
| An empty reason | |
| A document that is not issued (already voided) | |
| A document that a credit note which is not voided still corrects | Void the credit note first: the sentence names it |
| A document whose order names no currency | |
| A credit note whose customer credit cannot be taken back, for example because the customer has spent it | |
| A credit note whose stock movement cannot be reversed, for example because the goods were sold again | The sentence names the goods, their location and the quantity. Correct the stock, then void it |

Each is a `RuntimeException` whose message starts with `DocumentIssuer: void failed:`, with a
`DocumentRefusedException` in its chain that holds the sentence for staff ("INV-000001 is already voided. Nothing was
changed."). The empty reason is refused before anything else, with a `DocumentRefusedException` of its own ("Voiding
requires a reason."), as `replace()` refuses it. Then the actor (`$actorId`, or the request's own user when it is null)
must hold Sales Documents: Change State, or the void is refused with a `DocumentRefusedException` and nothing is voided.

There is no "before void" event. A plugin cannot refuse a void.

## replace(): void and replace

### What it does

```php
public static function replace(
    int $sourceId,
    string $reason,
    callable $draftBuilder,
    string $expectedFingerprint,
    ?int $actorId = null,
    ?callable $beforeNumbering = null,
): object
```

Voids a document and issues its replacement as **one save**. There are only two results: the old document still
issued and no replacement, or the old document voided and the replacement issued and naming the old one
(`id_replaces`).

It is built for Alfa's order screen, which previews the replacement in one request and confirms it in the next.
The class `VoidAndReplace` prepares the call. It is core's own.

### What it guarantees

| | |
|---|---|
| **Its own permission** | The acting user must hold "Void & Replace Sales Documents" (`documents.replace`). The rights to issue and to void do not include it. `replace()` checks this itself. |
| **What staff confirmed is what is issued** | The replacement is built again with the order locked and compared with the preview staff confirmed (`draftFingerprint()`). A difference is refused and staff review again. |
| **A new number** | The replacement takes the next number of its type's default series and today's date. The old document's number is never reused. |
| **Listeners are asked first** | `onDocumentBeforeIssue` is asked about the replacement before the save opens. After the save is final, `onDocumentVoided` is announced, then `onDocumentIssued`. |
| **Only `replace()` writes `id_replaces`** | A manual void followed by an ordinary issue is not a replacement |

### What it refuses

The refusals `replace()` states itself carry a `DocumentRefusedException`, itself or in the exception's chain, with
a sentence for staff: an empty reason, a missing permission, a call inside another `replace()` or inside
`envelope()`, a source that is not issued, that belongs to a broken replacement chain, that moved stock, that a live
credit note corrects, that a refund has settled, or whose customer credit can no longer be taken back, a replacement
with nothing left to cover, a replacement the issuer's checks refuse, a replacement that no longer matches the
confirmed preview or that did not land as previewed, and a transaction that ended while the replacement was being
built. Nothing is voided and nothing is issued.

Other refusals carry no such sentence of Alfa's. They reach the caller inside a `RuntimeException` whose message
starts with `DocumentIssuer: void and replace failed:`: a call inside an open transaction, which `beforeIssue()`
refuses; a listener of `onDocumentBeforeIssue` that refuses the replacement or leaves a transaction open, the chain
holding what the listener threw; and the caller's own check (`$beforeNumbering`), the chain holding what it threw.

## Credit

A credit note is issued with `issue()`: a draft whose `doc_type` is a credit type (`core.credit_invoice`,
`core.credit_receipt`, or a credit type a provider added) and whose `id_corrects` names the document it corrects.

| What the issuer guarantees | |
|---|---|
| **A credit corrects a sales document** | The corrected document must be issued, belong to the same order, and be a sales document. A delivery note cannot be credited. `guardCorrectable()` states this rule. |
| **Never more than was charged** | The lines of a credit cannot total more than the corrected document's total less the credits already issued against it (`creditLeft()`). |
| **The corrected document's language and money** | A credit is stored in the language and the currency of the document it corrects. A draft that names another language is refused. |
| **Where the money goes is kept** | `credit_destination` says whether the credit is paid into the customer's credit. It is kept with the number and cannot be set on any other type. |

On the order screen, Alfa sizes a credit with `CreditCalculator` while the order is locked, so that two credits
drafted at the same moment cannot both take the same amount. That workflow is core's own.

A credit paid into the customer's credit needs the order's customer account. A guest's order has none, and its credit
notes are refused that destination because a guest order has no credit account. An order whose customer's account was
deleted is refused it too, with its own reason: the deleted customer's credit account is kept for the books and takes
no new entries (see
[When a customer's account is deleted](./customer-account.md#when-a-customers-account-is-deleted)).

## Discounts, line by line

An item or order rule of an order is stored with its share of each line it lowered (`#__alfa_order_item_cart_rule`),
tax included and excluded, and the rule's row is the sum of its shares. Documents read the shares:

| Document | What it states of a rule |
|---|---|
| An invoice | For each line it invoices, the line's share of the rule for the quantity it invoices: the share times the quantity invoiced so far over the line's quantity, rounded once, less what the invoices before took. The invoice that reaches a line's whole quantity takes the rest of the share. One line per rule and VAT rate, at the rates of the lines. The invoice that takes the order's last goods takes the rule's last cents of rounding. |
| A credit note | For each line it credits, the line's share for the quantity it credits, in the same way, never more than the corrected invoice stated of the rule at that rate |
| A credit note that grants a code added after the invoice | What the order gives of the code and no document gives yet, at the rates of the lines that invoice carries, in proportion to the code's shares of them (to their value when the code has no share of them) |

A line's quantity changed on the order screen moves its shares in proportion (the gross rounded once, the net at the
line's rate), and a line removed takes its shares. An item or order rule stored as one figure for the whole order,
without shares of its lines, is shared over the goods by their value instead.

**What no invoice can claim.** A rule held as its shares of the lines can still claim its shares of the quantities
still to invoice, and a rule stored as one figure its balance as far as the goods still to invoice carry it. The rest
stays unclaimed: what an invoice issued without its share of the rule left, and a coupon's shares of the quantities
invoiced before it was added to the order, from the moment it is added. Under such a discount the document screen
says, in red: "4,00 of this discount can no longer be claimed by an invoice: it is the share of goods invoiced without
it, by an invoice issued without its share or before the discount was on the order. The order's invoices then total
that much more than the order until a credit note gives it back." When an automatic issue issues the order's invoices
without it, the documents log and a notification of the order name the amount, and the notification says: "Goods of
this order were invoiced without their share of a discount: by an invoice issued without it, or before the discount (a
coupon added later) was on the order. No invoice can claim that share any more. The order's document screen names the
amount under the discount; a credit note gives it back."

## What the customer chose on each line

An invoice, a receipt or a delivery note issued from an order prints, under each product's name, what the customer
chose on it: the options, what was typed or composed in a field of an extension, and the variant's values that the
name does not already say. They are in the document's language, as one text of at most 1000 characters, and a word too
long for the column breaks over its lines.

The text is the line's `description`. It is stored with the document when it is issued, as every figure of it is, so a
document already issued never changes. A credit note copies the lines of the document it corrects, their texts
included. A line without a choice has none.

## A shipping charge split over several rates

A parcel whose charge was split over several tax rates (a shipping method whose **Shipping tax** is **Proportional to
the items**, on an order of goods at more than one rate) keeps its part at each rate
([A parcel's shipping tax](./payments-and-shipments.md#a-parcels-shipping-tax)). Documents read the parts, never the
parcel's weighted rate:

| Document | What it states of the parcel's charge |
|---|---|
| An invoice | One shipping line for each part, at the part's rate, with what the issued sales documents left of it at that rate, never more than the parcel's own remainder. Each rate's VAT summary therefore carries its part. A charge at one rate is one line, as any parcel's. |
| A partial invoice | The parcel's remainder at each rate; the next sales document finds none left |
| A credit note | What it gives back from the invoice's shipping lines, rate by rate: part of the shipping is shared over the rates by what each has left, and the credit of the rest takes each rate's exact remainder |
| A shipping discount | It follows the rates of the shipping lines it reduces. Free shipping cancels each part, net and tax. |

Each part's line keeps the name of the tax rule of the goods at its rate. The order's reconciliation takes a split
parcel's line at any of its parts' rates as consistent.

## Numbering and series

| Rule | Meaning |
|---|---|
| A document is numbered in a **series** | The draft's `id_series`, or the default series of its type when the draft names none |
| The series is locked while a number is drawn | Two documents never get the same number |
| The number is drawn inside the save, as the last step before writing | A refused or failed issue uses no number |
| The formatted number is kept as text on the document | Changing the series' format later does not change issued documents |
| A series can restart each year | For a series scoped by year, the counter restarts at 1 when the first document of a new year is issued. The year is read in the shop's time zone. |
| A new series keeps its starting number | A series that has never issued keeps the starting number the merchant typed, also in its first year |
| Dates are set by the server | If the server's clock is earlier than the series' last issue, the issue is refused. The issue date is the server's clock when each document is issued, also in a long run such as the task runner. |

## Kept as issued

Once a document has its number, its content never changes. It can only be voided. There is no edit, no delete and
no "un-void" anywhere in Alfa Commerce. A mistake is corrected with a credit note or with void and replace. The order
screen's **Reconciliation** panel names each issued document that differs from the order and opens what corrects it:
its correction ("From document INV-0007: issue a correcting document"), or its Void & Replace for a document that
states another tax rate or another item than the order holds ("From document INV-0007: Void & Replace"). See
[The orders list and the order screen](./orders.md#the-orders-list-and-the-order-screen).

What is kept on the document, as it was at the issue:

| Kept | From |
|---|---|
| The buyer: name, tax number, tax office, activity, country, e-mail, address | The draft |
| Each line's name, quantity, prices, tax rate and totals | The draft |
| Each line's item, combination and the limit of its stock movement | The draft, or where it names none the order line (for a credit, the line of the document it corrects). The stock step later moves what the document kept, not what the order holds then. |
| The formatted number, the series, the issue date | The issue |
| The currency | The order's. For a credit, the corrected document's. |

### Tax names are kept at issue

Each document line keeps the **name** of the tax it was charged with, next to the rate. A draft cannot
state it; the issuer takes it from where the line's money comes from:

| The line | Its tax name comes from |
|---|---|
| An item line | The order line, as kept when the order was placed |
| A shipping line | The parcel's own kept taxes; for a charge split over several rates, the part's rule name at that rate |
| A line of a credit | The document it corrects, and nowhere else |
| A fee, an adjustment or a free-text line | None |

A document whose lines carry no tax names keeps none, and a credit that corrects it has none either. The tax
rules are never read again at issue, so renaming a tax later does not change a document.

## A PDF needs the dompdf library

`PdfRenderer::pdfBytes(int $documentId): string` returns a document as PDF bytes. It draws the same page as the
print view (`DocumentRenderer::render(int $documentId): string`) and hands it to the **dompdf** library.

| | |
|---|---|
| **What you must provide** | Nothing. dompdf and the four libraries it needs (php-font-lib, php-svg-lib, masterminds/html5, sabberworm/php-css-parser) are installed with Alfa Commerce, each a Joomla library of its own, and Joomla's autoloader loads their classes. |
| **What happens without it** | The print view still works. The libraries are asked for before anything is drawn: each must be an enabled library in Joomla's extensions and its class must load, so a library disabled in Extensions: Manage counts as missing. While one of them is missing or disabled, `pdfBytes()` throws `PdfLibraryMissingException` (a `RuntimeException`) with the message "The dompdf library (lib_dompdf), or a library it needs, is missing or disabled: PDF documents need them." A document's PDF button in the administrator then opens the documents list with the message "This document cannot be made into a PDF: the PDF library (dompdf), or a library it needs, is missing or disabled on this site. The print view shows the document." The REST API's PDF route answers 503 with the same sentence, a status e-mail goes out without its PDF attachment, and the notification centre tells the administrators. |
| **When it fails for another reason** | The button, and the REST route with 500, say: "This document could not be made into a PDF. The reason is in the documents log. The print view shows the document." |
| **What it guarantees** | Nothing is stored. The PDF is made again from the stored document on every request, so it cannot differ from the document. A voided document is drawn with its "voided" mark. |
| **What a layout may use** | The same page feeds the print view, the PDF and the e-mail attachment, and the library draws a limited set of CSS. The rules are in the comment at the top of `administrator/layouts/documents/partials/style.php`. A font that the page declares with `@font-face` is written to the renderer's temporary folder (`com_alfa_dompdf` in Joomla's temporary folder), never into the library's own fonts folder, which the file check under Tools > Security covers. The fonts that come with dompdf are still read from the library. |

Both renderers are core's own. They read; they change nothing.

A customer downloads the PDF of their own invoices, receipts and credit notes from the order's page in their account,
and a guest from the order's keyed page. Each link carries `DocumentToken::for($documentId, $secureKey)`, an HMAC of the
document's id keyed with the order's secret (`administrator/src/Helper/DocumentToken.php`, beside `PaymentToken`), so
the order's secret never appears in the page. Only the current version is offered (a replaced document is not), a
voided one marked Voided, never a delivery note. When the PDF cannot be made, the customer is sent back with a sentence
and the reason goes to the documents log. See [The customer's account](./customer-account.md#documents).

## A series' layout, its positions and its sections

A series' **Templating** tab says how its documents look on screen, in print, as PDF and as the e-mail attachment,
which are one page. Its **Rendering layout** is the layout of the series' documents; **- Use document type default -**
keeps its document type's layout. Under it the composer shows, in the order the layout draws them:

- an editor for each of the layout's **positions**, the texts staff write, in each of the site's languages;
- each of its **sections**, the parts drawn from the document's own stored data, with an eye button. An eye switched
  off leaves that section out of the series' documents in every language. The data stays on the document; only the
  page changes. A section's name is a language string of the component, which a language override rewords.

Choosing another layout reloads the form with the positions and the sections of that one, and what was typed is kept.
A token is put into a position with its chip, and is replaced with the document's stored data each time it is drawn.

### The shipped layouts

| Layout | Where |
|---|---|
| One for each core document type: the invoice, the retail receipt, the credit invoice, the credit receipt and the delivery note | `administrator/components/com_alfa/layouts/documents/core/<type>/default.php` |
| The generic one, for a document type that ships no layout of its own | `administrator/components/com_alfa/layouts/documents/generic/default.php` |
| The blocks they share: the header, the document's details, the lines, the tax summary and the totals, the footer, and the page's styles | `administrator/components/com_alfa/layouts/documents/partials/`: `header.php`, `meta.php`, `lines.php`, `taxes_totals.php`, `footer.php`, `style.php` |

Every shipped layout has the same four positions and draws the shared blocks as its sections; the delivery note draws
no tax summary and totals.

| Position | Its name on the form | Where the shipped layouts print it |
|---|---|---|
| `intro` | Introduction (above the lines) | Above the lines |
| `terms` | Terms (below the totals) | Below the totals |
| `footer_text` | Footer text | In the footer |
| `generated_note` | Generated line (very bottom) | At the very bottom. Its default text names the document's number. |

A language that has never had a text in a position opens with the position's default, where it has one; a position
cleared and saved stays empty, and **Restore defaults** writes the defaults of the language open again.

Text written for a position that the chosen layout does not have is kept. The composer lists it under **Carried over
from a previous layout**, to be copied into a position of the layout; clearing it and saving removes it.

### A layout of your own

The shipped layouts are never edited in place: an update replaces them. An override in an administrator template
takes their place, and Joomla makes it for you: **System** > **Templates** > **Administrator Templates**, the
template, its **Create Overrides** tab, then **Layouts** > **com_alfa** > **documents**. By hand, create the same
folders under `administrator/templates/<the template>/html/layouts/com_alfa/documents/` and copy the file into them.

A new PHP file beside a type's `default.php`, in the component's folder or in an enabled administrator template's,
is listed in **Rendering layout** as the type's name and the file's name. A file whose name starts with `_` is not
listed. Inside a layout three helpers are given:

| Helper | What it gives |
|---|---|
| `$position('<name>')` | The text staff wrote for that position, in the document's language. Each position a layout asks for is an editor on the form. |
| `$hasPosition('<name>')` | `true` when that position has text, so that an empty frame is not drawn |
| `$render('documents.partials.<block>')` | A block, drawn in place. Each block a layout draws is a section with its eye on the form. |

A layout and its positions are named on the form by language strings, which a language override (**System** >
**Manage** > **Language Overrides**, location **Administrator**) gives a layout of your own. In each string the
layout's or the position's name stands in capitals. All of them are optional.

| String | What it gives | Without it |
|---|---|---|
| `COM_ALFA_DOCUMENT_LAYOUT_<LAYOUT>` | The layout's name in **Rendering layout** | The file's name, each word with its first letter in capitals |
| `COM_ALFA_DOCUMENT_POSITION_<NAME>` | The position's name above its editor | The position's name, its first letter in capitals and its underscores as spaces |
| `COM_ALFA_DOCUMENT_DEFAULT_<NAME>` | The position's default text: what a language opens with that has never had a text there, and what **Restore defaults** writes | The position opens empty |

### What a PDF can draw

The PDF is made by dompdf, which draws a part of CSS 2.1 only. A layout lays its parts out with tables and floats, in
widths of %, mm or pt, with one `<style>` block (the shared `style.php`) and the font DejaVu Sans, which comes with
dompdf. Flexbox, grid, a sticky position and `transform` are ignored, and the PDF has no network: an outside
stylesheet, script, font or image is not loaded, an image is a `data:` address or a file on the site, and no script
runs. Such a page can look right in the print view and break in the PDF, so open the PDF after every change of a
layout. A layout reads its figures from the stored document only and works none of them out again. The rules stand
in the comment at the top of `style.php` as well.

## Numbers in the document's language

A document writes every number the way its own language writes them: the amounts, the quantities and the tax rates.
The print view, the PDF and the e-mail attachment are the same page, so all three agree. The language is the one the
document was issued in, kept on the document, never the language of whoever prints it.

| | An English document | A Greek document |
|---|---|---|
| An amount | 1,234.56 | 1.234,56 |
| A quantity | 1,200 or 2.5 | 1.200 or 2,5 |
| A tax rate | 15.5% or 8.875% | 15,5% or 8,875% |

A tax rate prints as stored, with all its decimals (up to three), never rounded to two. Only the writing follows the
language: the stored figures, the totals, their rounding and the figures the REST API returns are the same in every
language. A document is drawn from its stored figures each time it is printed, downloaded or e-mailed, so every document
writes its numbers this way, whenever it was issued.

| | |
|---|---|
| **Where the separators come from** | `DocumentRenderer::separators(?object $document): array` returns `['decimal' => ..., 'thousands' => ...]`, read from Joomla's own administrator file of the document's language (`joomla.ini`, its `DECIMALS_SEPARATOR` and `THOUSANDS_SEPARATOR`). A language whose administrator `joomla.ini` does not name both prints with English's. With no document (`null`), the request's language, by the same rule. |
| **Where the labels come from** | Alfa Commerce's own translation of the document's language (`com_alfa.ini`), read over the labels the request already holds. A language that Joomla's administrator has and Alfa Commerce's translations do not prints with its own separators under the labels the request holds: English, unless the request has read Alfa Commerce's English labels and another language's over them, as a back office in another language has. A French document reads "15,5%" under English labels from an English back office and under Greek labels from a Greek one. |
| **The back office's own screens** | The order screen prints a line's tax rate in the language of whoever reads it. The issue and credit forms and the order page's history and messages show a document's money with a comma for decimals and a point for thousands. |

### A layout of your own

Two shared partials print every number of a document, and every core layout and the generic one draw their numbers
through them: `administrator/layouts/documents/partials/lines.php` (the lines) and `taxes_totals.php` (the tax summary
and the totals). An override of either goes in an administrator template, under
`html/layouts/com_alfa/documents/partials/`. It reads the separators once and hands them to the money formatters, as
the shipped partials do:

```php
$separators = DocumentRenderer::separators(document: $displayData['document'] ?? null);
$fmt = DocumentMoney::formatter($displayData['document'] ?? null, decimalSeparator: $separators['decimal'], thousandsSeparator: $separators['thousands']);
$unitFmt = DocumentMoney::unitFormatter(document: $displayData['document'] ?? null, decimalSeparator: $separators['decimal'], thousandsSeparator: $separators['thousands']);
```

A rate is written with `AlfaHelper::percentDisplay(value: $line->tax_rate, decimalSeparator: $separators['decimal'])`.
Given no separators, `DocumentMoney::formatter()` and `unitFormatter()` write a comma for decimals and a point for
thousands. An override that calls them without the separators prints those in every language, and Joomla does not flag
such an override: compare your copy with the shipped partial after each update and carry the separators over.

## DocumentRefusedException

A refusal carries two texts: a technical message for the log, and a sentence for the member of staff, which says what
was not done, why, and what to do. The second travels as a language key with its values in `DocumentRefusedException`
(`Alfa\Component\Alfa\Administrator\Service\Document\DocumentRefusedException`).

| Member | Meaning |
|---|---|
| `__construct(string $message, string $key, array $values = [], ?Throwable $previous = null)` | The technical message, the language key of the sentence, its values |
| `DocumentRefusedException::in(Throwable $e): ?self` | The first such refusal in an exception's chain, or `null`. The issuer wraps what it refuses in its own exception, so look in the chain. |
| `operatorText(): string` | The sentence, translated. Not escaped. |
| `key(): string`, `values(): array` | The language key and its values |

A listener of `onDocumentBeforeIssue` that wants staff to read a translated sentence throws this exception. See
[onDocumentBeforeIssue](../events/document-events.md#ondocumentbeforeissue).

**What staff and the REST API read of any failure.** Every screen about a document shows what was thrown in one way.
The REST API tells a refusal, which is a 409 with its words, from a failure, which is a 500 in plain words with the
reason in the documents log:

| What was thrown | What staff read | REST |
|---|---|---|
| A `DocumentRefusedException`, wherever it stands in the chain | Its sentence | 409, the same |
| A refusal of the stock service | The sentence it has for staff: the goods, the location and the quantities | 409, the same |
| A plain `RuntimeException` at the start of the chain: the issuer's own refusals, and one your listener throws | Its own message, without what the issuer puts before it ("DocumentIssuer: issue failed:") and without the site's secrets | 409, the same |
| A database failure | "A database error stopped this. Check the order's documents before you try again. The detail is in the documents log." Its text names tables and columns, so it goes to the log alone. | 500, the same |
| An exception without a message | "This stopped without a reason. Check the order's documents before you try again. Where it stopped is in the documents log." | 500, the same |
| An exception of any other class, one that extends `RuntimeException` among them | Its own message, as above | 500, "This could not be finished, and part of it may have been done. The log says why. Check what stands before you try again." |

The classes that do it, `DocumentWords` (`administrator/src/Service/Document/DocumentWords.php`) and `StaffWords`
(`administrator/src/Helper/StaffWords.php`), are core's own. An extension does not call them: it throws its exception,
and Alfa shows it.

## The other public methods

They exist for Alfa's own screens and workflows. They are listed so that you can follow the code.

| Method | What it does |
|---|---|
| `beforeIssue(array $draft): array` | Asks `onDocumentBeforeIssue` about a draft and returns the answered draft, sealed. Refuses when a database transaction is open. For a caller that issues inside its own transaction: ask first, open the transaction, then hand the answer to `issue()`. |
| `envelope(callable $work): mixed` | Runs a caller's issuing work in one save, and what that work owes after it. Cannot run inside another `envelope()` or inside `replace()`. |
| `previewReplacement(int $sourceId, callable $draftBuilder): object` | What a replacement would be, with the source counted as voided. Stores nothing. |
| `guardCorrectable(object $target, int $orderId): void` | Throws when a document cannot be corrected by a credit |
| `creditLeft(object $target): Money` | What a sales document can still be credited for |
| `linesTotal(array $lines): float` | What a credit's lines give back in total, tax included |
| `draftFingerprint(array $draft, object $preview): string` | The identity of a previewed draft, used by `replace()` |
| `buyerBlock(array $draft): array`, `frozenBuyer(object $document): array` | The buyer as a draft states it, and as a stored document keeps it |
| `DocumentIssuer::ASKED` | The draft key that carries the seal of `beforeIssue()`. Leave it alone. |

## What happens next

| After | Alfa does |
|---|---|
| An issue | Clears the notices that waited for this document, applies the stock step of the document's type, announces `onDocumentIssued` |
| A void | Announces `onDocumentVoided` |
| A void and replace | Announces `onDocumentVoided`, then `onDocumentIssued` |

All of it only after the save is final. A listener that throws there is logged, and the others still run.

## What can go wrong

| What you see | The usual cause |
|---|---|
| "inside an open transaction a document is issued only from a draft onDocumentBeforeIssue answered before that transaction began" | `issue()` was called inside a transaction without `beforeIssue()` first |
| "the draft was changed after onDocumentBeforeIssue answered it" | The answered draft was changed before it was handed to `issue()` |
| "an onDocumentBeforeIssue subscriber left a database transaction changed" | A listener opened a transaction and did not close it. Alfa undid it and refused the issue. |
| A document is issued and the stock did not move | The stock step failed after the save was final. It stays owed, and staff apply it with **Apply outstanding stock movements** on the **Background** screen. When a stock plugin refused it on purpose, a task "Stock movement of a document that a stock plugin refused" stands on the **Background** screen with **Run again**; any other failure is tried again by itself. See [Stock events](../events/stock-events.md). |
| "A database error stopped this. Check the order's documents before you try again. ..." | The database refused or lost the work. The documents log holds its text. |
| "This document cannot be made into a PDF: the PDF library (dompdf), or a library it needs, is missing or disabled on this site." | One of the libraries that ship with Alfa Commerce has been removed or disabled. The notification centre names it. Enable it in Extensions: Manage, or install the Alfa Commerce package again. |
| A document type cannot be issued automatically | The type has no default series |
| `onDocumentIssued` did not fire | The save the document belonged to was undone, or the shop's documents are issued by an outside system |

## Not documented yet

- The full list of draft and line keys, with the rule each must pass.
- Issuing, voiding or crediting from an extension. The code does not settle whether an extension may call
  `DocumentIssuer`, and no shipped extension does it.
- The credit calculation (`CreditCalculator`), the proposed corrections (`IncrementalCorrection`,
  `CorrectionStrategies`) and the order screen's void and replace workflow (`VoidAndReplace`).
- Automatic issue on a status (`AutoIssuePolicy`) beyond what [Document events](../events/document-events.md) says.
- Document layouts: where a layout file goes and how a series chooses one.
