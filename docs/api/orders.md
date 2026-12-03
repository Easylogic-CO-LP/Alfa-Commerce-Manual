---
sidebar_position: 4
title: Orders
description: "The REST API routes for orders and order statuses of Alfa Commerce, and the operations on an order: lines, payments, refunds, shipments and the status change."
---

# Orders

<AlfaVersion verified="2.3.0" />

Read [the overview](./overview.md) first. It has the rules every route follows.

An order changes in two ways. Its customer details change with a `PATCH` of the order. Everything that has
rules of its own (lines, money, parcels, the status) is changed with an **operation**: a route of its own that
hands the request to the service that owns those rules. See [Orders](../services/orders.md) and
[Payments and shipments](../services/payments-and-shipments.md) for the services.

```mermaid
flowchart LR
    A["POST orders<br/>(the order, and its parts if you have them)"] --> B["POST orders/:id/lines<br/>(what is sold)"]
    B --> C["POST orders/:id/payments<br/>(money expected or received)"]
    C --> D["POST .../payments/:paymentId/settle<br/>(the money arrived)"]
    B --> E["POST orders/:id/shipments<br/>(a parcel)"]
    D --> F["POST orders/:id/status<br/>(the order moves on)"]
    E --> F
```

## Orders

`v1/alfa/orders`, the five standard routes. The filters of the list are in
[The filters of each list](./overview.md#the-filters-of-each-list): they include filters by payment,
fulfilment, waiting time, reconciliation, overpayment, date, item, customer and the time an order last changed. A page
holds at most 100 orders (see [Reading](./overview.md#reading)). `filter[search]` finds an order by its number (`123`
or `#123`), by the beginning of its reference, of the customer's e-mail or name on the order, or of a later word of
that name, and the orders of the accounts whose name, username or e-mail begins with it; `id:123` is the order with
that number.

**Create.** `POST v1/alfa/orders` creates an order in one call: the customer's details and, when you have them, its
lines, its parcel and its payment. Everything is written together or nothing is. The order has the source `api`, or
the one the request names (see [Where an order comes from](#where-an-order-comes-from)).

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/orders" \
  -d '{
    "id_order_status": 1,
    "alfa_form_fields": {"name": "Maria Example", "email": "maria@example.invalid", "country": 84,
                         "address": "1 Example Street", "city": "Example Town", "postcode": "123 45"},
    "customer_note": "Please ring twice",
    "lines": [{"id_item": 12, "quantity": 2}, {"id_item": 15, "quantity": 1, "custom_unit_price_tax_incl": "7.50"}],
    "shipment": {"id_shipment_method": 2, "shipping_cost_tax_incl": "5.00", "tracking_number": "TRK123", "carrier": "ACME"},
    "payment": {"id_payment_method": 1, "amount": "32.50", "transaction_status": "completed", "transaction_id": "tx-123"}
  }'
```

The status is that of a fresh installation: status 1 is "Pending", the status new orders start in. The place 84 stands
for the id of a published country of your shop. Read `v1/alfa/orderstatuses` (the row with `is_initial`) and
`v1/alfa/places` for the ids of your shop.

| Part | Takes | Needs |
|---|---|---|
| `lines` | a list; each `id_item`, `quantity` (1 or more), `id_combination`, `custom_unit_price_tax_incl`, `manual_discount_percent`, `manual_discount_scope`, as [Add a line](#lines) | `id_item`, `quantity` |
| `shipment` | `id_shipment_method`, the charge (`shipping_cost_tax_incl`, `shipping_cost_tax_excl`, `shipping_tax_rate`, read as [Add a parcel](#shipments) reads them), `tracking_number`, `carrier` | `id_shipment_method` |
| `payment` | `id_payment_method`, `amount`, `transaction_status` (`pending`, the default, or `completed`), `transaction_id` | `id_payment_method`, `amount` |

A line is priced as the shop prices it for this customer, unless it states its own price. The payment is judged
against the lines and the shipping charge: it cannot be more than the order owes. The parcel carries every unit of the
lines the create wrote, so a shipping method that does not deliver one of them, by its categories or by a product's
or variant's own shipping list (a product to download is not judged), is refused with 409 at `/shipment`, naming the
method and the products (see
[Shipping restrictions per category](../services/payments-and-shipments.md#shipping-restrictions-per-category) and
[Shipping methods per product and variant](../services/payments-and-shipments.md#shipping-methods-per-product-and-variant)). An
order takes its payment and shipping methods from its payments and parcels: send them inside `payment` and
`shipment`. `id_payment_method`, `payment_method_name`, `id_shipment_method` or `shipment_method_name` at the top
level of the body is refused with 422, and nothing is created.

A part in a shape the create does not take is refused with 422, a part the shop refuses with 409. The answer names
the part with a JSON pointer into your body, and no order is created:

```json
{"errors":[{"title":"/lines/1: Item not found in catalog (ID: 99). The order was not created.","code":409}]}
```

The status the order opens in sends its e-mail once the order is created, as a status change does: to the customer
when the status has `notify_customer`, and to the status's administrator recipients (see
[Order statuses](#order-statuses)). `"silent": true` leaves the customer out. The e-mails are left to the shop's
background work, due at once, so the request never waits for the mail server: the API runs that work right after its
answer, at most once every 5 seconds, for up to 1,000 ms where the server finishes the answer first (PHP-FPM,
LiteSpeed) and for up to 250 ms while the caller still waits where it cannot, and any other trigger of the shop's runner
sends them otherwise (see [Background work](../architecture/background-work.md)). A shop whose Send Mail is off sends
none and records that at once. An order created without lines is created and sends no e-mail; its lines, parcels,
payments and status are then added with the operations below.

A create sent twice without `external_source` and `external_reference` creates two orders: when an answer is lost,
look the order up before you send it again (`filter[search]` matches the customer's name and e-mail and the order's
reference; your own reference in `customer_note` is in the read of one order). With the pair, the second create is
answered 409 and creates nothing (see [Where an order comes from](#where-an-order-comes-from)). `payments`,
`shipments` and `items` are not parts of a create and are refused with 422: send `payment`, `shipment` and `lines`.

Give it a status and the customer's details, and if it is not to be in the shop's default currency, `id_currency`:
the id of a currency the shop publishes. An `id_currency` the shop does not publish (unpublished, unknown, or not an
id) is refused with 400 naming the field, and no order is made. The details go in `alfa_form_fields`, keyed by the
names of the shop's checkout fields. On a fresh installation `name`, `email`, `country`, `address`, `city` and
`postcode` are needed, unless the shop sets some of them Optional in Form Fields, and `country` is the id of a
published place. A shop that was installed earlier keeps its own fields (an update adds none), and needs those its
own fields require. A `PATCH` that does not send `alfa_form_fields` does not ask for them. An update that sends the
delivery details needs the fields of the shop's own that it requires there, and a required field left out keeps its
stored value; the name, e-mail, phone, country, address, city and postcode are not asked on an update.

A phone number is read with the order's country when it has no country code: a number typed as the country's own
people write it, with spaces or hyphens or without, is stored in one international shape, `+`, the country's calling
code and the number. `00` at the start is read as `+`, and a number with `+` keeps its own country. A number that is
not valid for that country is refused with 400.

A choice field takes one of its values, as `GET v1/alfa/formfields/:id` lists them in `params.options` (see
[Form fields](./customers-and-configuration.md#form-fields)); any other value is refused with 400 naming the
choices. A field the shop's display rules hide for the details you send, and a key that is no field of the section,
are not saved; `meta.warnings` names each (`hidden_by_rule`, `not_a_field`) with a pointer to it (see
[The shape of an answer](./overview.md#the-shape-of-an-answer)).

`customer_note`, the customer's note to the shop, is kept.

The answer, status 201, shortened:

```json
{
  "data": {
    "type": "orders",
    "id": "1",
    "attributes": {
      "id": 1,
      "customer_name": "Maria Example",
      "id_order_status": 1,
      "status_name": "Pending",
      "payment_status": "paid",
      "order_total": {"amount": "32.50", "formatted": "32,50 €", "minor_units": 3250},
      "shipping_total": {"amount": "5.00", "formatted": "5,00 €", "minor_units": 500},
      "balance": {"amount": "0.00", "formatted": "0,00 €", "minor_units": 0},
      "source": "api",
      "customer_note": "Please ring twice",
      "lines": [
        {"id": 1, "id_item": 12, "quantity": 2,
         "total_price_tax_incl": {"amount": "20.00", "formatted": "20,00 €", "minor_units": 2000}},
        {"id": 2, "id_item": 15, "quantity": 1,
         "total_price_tax_incl": {"amount": "7.50", "formatted": "7,50 €", "minor_units": 750}}
      ],
      "shipments": [{
        "id": 1, "id_shipment_method": 2, "status": "pending", "carrier_name": "ACME", "tracking_number": "TRK123",
        "items": [],
        "shipping_cost_tax_incl": {"amount": "5.00", "formatted": "5,00 €", "minor_units": 500}
      }],
      "payments": [{
        "id": 1, "id_payment_method": 1, "transaction_status": "completed", "transaction_id": "tx-123",
        "amount": {"amount": "32.50", "formatted": "32,50 €", "minor_units": 3250}
      }]
    }
  }
}
```

**A list row holds:** `id`, `reference`, `customer_name`, `customer_email`, `id_order_status`, `status_name`,
`id_payment_method`, `payment_method_name`, `id_shipment_method`, `shipment_method_name`, `payment_status`,
`payment_percentage`, `balance`, `overpaid`, `excess`, `still_held`, `fulfillment_status`,
`fulfillment_percentage`, `order_total`, `order_total_tax_excl`, `items_total`, `shipping_total`,
`discount_total`, `total_paid_real`, `total_refunded_real`, `id_currency`, `currency`, `source`,
`external_source`, `external_reference`, `state`, `created`, `modified`.

**One record holds also:** `id_user`, `conversion_rate`, `delivery_date`, `id_address_delivery`,
`id_address_invoice`, `contributions_total`, `customer_note`, and the lists `lines`, `payments`, `disputes`
([Card disputes](#card-disputes)), `coupons` ([Coupons](#coupons)), `shipments`, `contributions` and `history`, and the
objects `delivery_address` and `invoice_address`. The order's number is its `id`. The internal note staff keep on the
order screen is never read or written through the API: a create or a `PATCH` that carries `note` answers 422.

**The history** is the order's timeline as the customer may see it, newest first: each status change and each status
e-mail staff sent again, and nothing else (not the internal note, not a change's internal note, not who on staff did
it, not a plugin's or a task's record). Each entry has `id`, `kind` and `created` (UTC), and by its kind:

| `kind` | Also holds |
|---|---|
| `status_change` | `from_status` and `to_status`, each `{"id": 3, "name": "Shipped"}` (null when not known), `note`: the note to the customer the change carried (null for none), `customer_emailed`: whether the customer was e-mailed about it (null when not recorded) |
| `status_email_again` | `status`, `{"id": 3, "name": "Shipped"}`, and `note`: the note to the customer it carried (null for none) |

```json
"history": [
  {"id": 812, "kind": "status_change", "created": "2026-11-28 09:14:02",
   "from_status": {"id": 1, "name": "Pending"}, "to_status": {"id": 3, "name": "Shipped"},
   "note": "Your parcel left our warehouse today.", "customer_emailed": true}
]
```

`id_payment_method` and `payment_method_name` are the method of the order's latest payment that is not failed or
cancelled (a payment from the customer's credit is left out); `id_shipment_method` and `shipment_method_name` the
method of its latest parcel that is not cancelled or returned. A payment or a parcel cancelled and replaced moves
them to the replacement's method; with no such payment or parcel the order keeps the method it was placed with.

The lists `payments` and `shipments` are where a program reads an order's payments and parcels. The routes under
[Operations on an order](#operations-on-an-order) write them; none of them reads.

Each entry of `contributions` is a charge the order carries beside its goods and its shipping, frozen when the order
was placed: `id`, `code` (what the charge is: a plugin's own code, or `payment_fee` for the
[payment method's fee](../services/payments-and-shipments.md#a-payment-methods-fee)), `name`, `amount_tax_incl`,
`amount_tax_excl`, `tax_amount` and `tax_rate`. `contributions_total` is their sum with tax.

```json
{
  "id": 41,
  "code": "payment_fee",
  "name": "Payment fee (Cash on delivery)",
  "amount_tax_incl": {"amount": "2.00", "formatted": "2,00 €", "minor_units": 200},
  "amount_tax_excl": {"amount": "1.61", "formatted": "1,61 €", "minor_units": 161},
  "tax_amount": {"amount": "0.39", "formatted": "0,39 €", "minor_units": 39},
  "tax_rate": "24"
}
```

**Change.** `PATCH v1/alfa/orders/:id` changes the customer's details. It does not change the status:

```json
{"errors":[{"title":"id_order_status cannot be changed via PATCH; use POST v1/alfa/orders/:id/status.","code":422}]}
```

`customer_note` in a `PATCH` is written. The order edit screen neither shows nor changes it.

**The orders changed since a time.** `filter[changed_since]` keeps the orders that changed at or after a time: UTC
when it states no zone, read in its own zone with `Z` or an offset (`2026-11-20T10:00:00Z`), the start of the day for a
date alone; a value that is not a date and time answers 400. An order counts as changed when its history has an entry
at or after the bound, read to the second, so an order changed within that second is listed again rather than missed:
its placement, a status change, and a change of its details, lines, payments, parcels, disputes or coupons each write
one. Moving an order to the trash and back writes none, and the list leaves trashed orders out unless
`filter[show_trashed]` is 1. Page through the list in a fixed order, `list[ordering]=a.id&list[direction]=ASC`, to its
end. See [The integrator's recipe](./notifications.md#the-integrators-recipe).

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/orders?filter[changed_since]=2026-11-20T10:00:00Z&list[ordering]=a.id&list[direction]=ASC&page[limit]=100"
```

**Reconciliation and overpayment.** `filter[reconciliation]=1` and `filter[overpaid]=1` answer from the reconciliation
check the shop keeps: a background job that runs once a day, and 10 minutes after a write that can change an order's
facts (a payment or a parcel written or deleted, a payment's status moved, a document issued, voided or replaced, a line
saved or deleted, a coupon added or removed). Under either filter the answer's `meta.reconciliation` says where that
check stands:

```json
{"meta": {"total-pages": 1, "reconciliation": {"state": "complete", "checked_at": "2026-11-30 03:12:40", "stale_since": null}}}
```

`state` is `never` (not checked yet: the filters list no order), `running` (a check is on, and the orders listed are
those of the check before it), `complete`, `stale` (an order changed after the check, since `stale_since`) or `failed`
(the last check failed, and the orders listed are those of the check before it). `checked_at` is when the check the
list answers from finished, null when none has; both times are UTC.

`state` is the order's trash flag, not its status. The Orders list's **Trash** and **Restore** change it, over the API
their route: `POST v1/alfa/orders/state` with `{"cid": [2], "state": -2}` moves order 2 to the trash, and `"state": 1`
takes it out (see [Change status, Feature and Check-in](./overview.md#change-status-feature-and-check-in)). It needs
Orders: Change State, as the list's buttons do. A `PATCH` that sends `state` is refused with 422:

```json
{"errors":[{"title":"state cannot be changed via PATCH; use POST v1/alfa/orders/state with {\"cid\": [<order id>], \"state\": -2} to move the order to the trash, or 1 to take it out, as the Orders list's Trash and Restore do. Nothing was saved.","code":422}]}
```

An order another user has open in
the administrator keeps its state. A trashed order whose status keeps stock reserved stays in the trash when the item
of one of its lines stopped tracking stock meanwhile, and the answer names it. An order with a card dispute the bank
has not decided stays out of the trash. A change that leaves every order it names as it was answers 409 with the
sentence; the others are listed in `meta.state` under `kept`. Moving an order to the
trash changes nothing else: its stock, payments, shipments and documents stay as they are. A trashed order is left
out of the list unless `filter[show_trashed]` is 1, and the storefront does not show it: its confirmation page and
its downloads answer as for an order that is not there.

```json
{"errors":[{"title":"state takes -2 (moves the order to the trash) or 1 (takes it out of the trash).","code":422}]}
```

A `PATCH` writes the order's `customer_note`, its delivery and invoice details (`alfa_form_fields`, and
`alfa_form_fields_billing` with `invoice_differs`) and, once, `external_source` with `external_reference`, and
nothing else. Each details section is an object of field name to value: a field left out keeps its value, and
`{}` changes nothing. A section sent as `null`, a string or a number is answered 400 naming it, and nothing is
saved. A body that carries any other field the order publishes, such as `customer_email`, `id_address_delivery`,
`created` or `order_total`, is refused with 422 before anything is saved, and the answer names the fields:

```json
{"errors":[{"title":"customer_email cannot be written through the API: an order's update writes its customer_note and its delivery and invoice details (alfa_form_fields, and alfa_form_fields_billing with invoice_differs); its status changes through POST v1/alfa/orders/:id/status, its lines, payments and shipments through the order operations, and the other fields are worked out from them or fixed when the order is placed. Nothing was saved.","code":422}]}
```

A `PATCH` changes only the detail fields it sends: in `alfa_form_fields` and `alfa_form_fields_billing`, a field
left out keeps its value, and the details are then checked whole, so a `PATCH` can be refused for a stored value it
did not send. The invoice details are written with `invoice_differs`, with or without the delivery details: send
`invoice_differs` with the invoice details; invoice details without it answer 400 naming `invoice_differs`, and
nothing is saved. `invoice_differs` 1 without the invoice details keeps the order's own invoice details (400 naming
`alfa_form_fields_billing` when it has none); `invoice_differs` 0 invoices to the delivery details.

Change the delivery details through `alfa_form_fields`, never by the id of an address record. A guest order's
e-mail stays required: emptying it is refused with 400. The invoice details are kept unless the body sends
`invoice_differs` 0 or new invoice details. A fresh installation's invoice details have no e-mail field.

**Delete.** 204. Only an order in the trash is deleted, as in the administrator: move it to the trash first (`PATCH`
with `state` -2); an order in any other state answers 409 and nothing is deleted. An order that has sales documents is
refused with 409, and the answer names the documents: cancel such an order instead. An order with a refund not
settled yet, an order that names no currency, and an order whose payment or shipping plugin cannot be asked are
refused with 409 and the reason too.

### Where an order comes from

**The source.** `source` names the channel an order comes from: lower-case letters, digits, `_` and `-`, up to 32
characters, for example `base` for a marketplace's connector. Without it the order is `api`. `storefront`, `admin`
and `renewal` are the sources Alfa Commerce writes for its own orders (the shop's checkout, the order screen, a
renewal) and are refused with 422, as is a value in another shape. The source is written when the order is created
and never changed; `filter[source]` lists the orders of one channel.

**The other system's id.** An order that another system made (a marketplace, an ERP, a connector) can carry that
system's name in `external_source` (the same shape as `source`) and its id of the order in `external_reference` (text
of up to 64 characters, compared exactly: letter case counts). Send both or neither; one without the other is refused
with 422.

```json
{"id_order_status": 1, "source": "base", "external_source": "base", "external_reference": "OR-2026-551",
 "alfa_form_fields": {"name": "Maria Example", "email": "maria@example.invalid", "country": 84,
                      "address": "1 Example Street", "city": "Example Town", "postcode": "123 45"}}
```

One pair names one order. A create that sends a pair an order already carries creates nothing and answers 409, with
that order's id in `meta.existing_id`:

```json
{"meta": {"existing_id": 1052},
 "errors": [{"title": "/external_reference: order 1052 already carries external_source \"base\" with this external_reference, and one pair names one order. The order was not created.", "code": 409}]}
```

So a connector that sends an order again after a timeout or a lost answer never makes a second one: it reads the
order with `GET v1/alfa/orders/1052` and goes on. It needs no map of its own of the orders it sent. The database
holds each pair once, so two such requests at the same moment make one order, and the second is answered in the
same way.

`filter[external_source]` lists the orders of one system, and with `filter[external_reference]` it finds the one
order of a pair. An order without a pair can be given one with a `PATCH` of the order, once: a pair another order
carries is refused with 409 and that order's id, and a change of a pair the order already carries with 422.

## Reading an order's payments and parcels

| Method and address | What it answers |
|---|---|
| `GET v1/alfa/orders/:id/payments` | The order's payments, a JSON:API list of type `orderpayments` |
| `GET v1/alfa/orders/:id/shipments` | The order's parcels, a JSON:API list of type `ordershipments` |

Each resource carries the values `GET v1/alfa/orders/:id` gives the same row under `payments` or `shipments`: one
reading of a row, two addresses. The lists take `page[offset]` and `page[limit]`. They ask the order's own permission,
Orders: View (403 without it), and an order that does not exist answers 404.

## Operations on an order

An existing order is changed with these twenty routes, one change each. Each answers 200 with the whole order as
it is after the change, so one answer shows the new totals. An order id that does not exist, or a line, payment,
shipment, dispute or coupon of another order, answers 404; a line added to an order that does not exist answers 409, "Order not
found". They do what the order screen does, with its rules, and ask the
permission it asks: Orders: Edit, and for the status Orders: Change State with Orders: View.

| Method and address | What it does |
|---|---|
| `POST v1/alfa/orders/:id/lines` | Adds a line |
| `PATCH v1/alfa/orders/:id/lines/:lineId` | Changes a line |
| `DELETE v1/alfa/orders/:id/lines/:lineId` | Removes a line |
| `POST v1/alfa/orders/:id/payments` | Records a payment |
| `POST v1/alfa/orders/:id/payments/:paymentId/settle` | Moves a payment to another state, for example to completed |
| `POST v1/alfa/orders/:id/payments/:paymentId/refund` | Records a refund of a payment |
| `POST v1/alfa/orders/:id/payments/:paymentId/disputes` | Records a card dispute by hand ([Card disputes](#card-disputes)) |
| `PATCH v1/alfa/orders/:id/disputes/:disputeId` | Changes a dispute recorded by hand, or gives a lost one its amount in the order's currency |
| `POST v1/alfa/orders/:id/disputes/:disputeId/evidence` | Marks a dispute's evidence sent |
| `POST v1/alfa/orders/:id/disputes/:disputeId/close` | Closes a dispute with the outcome |
| `POST v1/alfa/orders/:id/disputes/:disputeId/reopen` | Opens a won or lost dispute again |
| `POST v1/alfa/orders/:id/disputes/:disputeId/reconcile` | Says whether a provider's dispute is the one recorded by hand |
| `POST v1/alfa/orders/:id/coupons` | Adds a coupon code to the order, or puts it in place of one the order holds ([Coupons](#coupons)) |
| `DELETE v1/alfa/orders/:id/coupons/:couponId` | Removes a coupon from the order |
| `PATCH v1/alfa/orders/:id/payments/:paymentId` | Changes a payment's method, reference or note |
| `DELETE v1/alfa/orders/:id/payments/:paymentId` | Removes a payment that moved no money |
| `POST v1/alfa/orders/:id/shipments` | Adds a parcel |
| `PATCH v1/alfa/orders/:id/shipments/:shipmentId` | Changes a parcel |
| `DELETE v1/alfa/orders/:id/shipments/:shipmentId` | Removes a parcel |
| `POST v1/alfa/orders/:id/status` | Changes the order's status |

Four more of the order screen's operations have sections of their own below, with the permissions they ask:
[Pay from credit](#pay-from-credit), [Issue Document](#issue-document), [Correction](#correction) and
[Plugin actions](#plugin-actions).

### Lines

**Add.** `id_item` and `quantity` (a whole number, 1 or more). An item with combinations also needs
`id_combination`. The line is priced by Alfa Commerce at the current prices, for this order.

```json
{"id_item": 1, "quantity": 2}
```

The order after it, shortened:

```json
{
  "order_total": {"amount": "39.80", "formatted": "39,80 €", "minor_units": 3980},
  "balance": {"amount": "39.80", "formatted": "39,80 €", "minor_units": 3980},
  "lines": [{
    "id": 1, "id_item": 1, "name": "Cordless drill", "sku": "DRILL-18V", "quantity": 2,
    "unit_price_tax_incl": {"amount": "19.90", "formatted": "19,90 €", "minor_units": 1990},
    "total_price_tax_incl": {"amount": "39.80", "formatted": "39,80 €", "minor_units": 3980},
    "custom_unit_price_tax_incl": null,
    "manual_discount_percent": "0",
    "manual_discount_scope": "exclude_custom_price",
    "tax_rate": "0"
  }]
}
```

You may also send `custom_unit_price_tax_incl` (your own unit price), `manual_discount_percent` (0 to 100) and
`manual_discount_scope` (`exclude_custom_price` or `apply_to_custom_price`).

The calculated figures cannot be sent:

```json
{"errors":[{"title":"unit_price_tax_incl is derived and cannot be written; send custom_unit_price_tax_incl (a number to set, null to clear, omitted to leave unchanged)","code":400}]}
```

An item with a required option cannot be added through this route (409).

**Change.** `quantity`, `custom_unit_price_tax_incl`, `manual_discount_percent`, `manual_discount_scope`. For
`custom_unit_price_tax_incl`: left out keeps the line as it is, `null` removes your price, a number sets it. The
item of a line cannot be swapped (409).

```json
{"quantity": 3, "manual_discount_percent": "10"}
```

**Remove.** Answers 200 with the order, not 204. The order's stock is brought in line with what is left.

### Payments

**Record a payment.** `amount` as text in the order's currency. Optional: `id_payment_method`,
`transaction_status` (for example `pending` or `completed`), `payment_type`, `transaction_id`, `note`.

```json
{"amount": "20.00", "id_payment_method": 1, "transaction_status": "pending", "note": "Deposit"}
```

The amount is limited to what the order still owes. A payment while a pending one already covers it is refused with
409, naming the pending payment: settle or cancel that one first.

```json
{"errors":[{"title":"The payment of 439,70 € was not recorded: payment 12 of 439,70 € is pending for what order 1234 owes. Settle or cancel it first.","code":409}]}
```

A refund, a reversal or a chargeback cannot be recorded through this route (409).

**Settle.** Moves a payment to another state exactly once. `to_status` is needed. With `from_status` you say which
state you believe the payment is in, and you are told when it is not:

```json
{"to_status": "completed", "from_status": "pending"}
```

```json
{"errors":[{"title":"payment 1 is completed, not pending","code":409}]}
```

Settling to the state the payment already has answers 200 and changes nothing. `refunded` is refused here (409).

After the payment above was settled, the order read: `payment_status` "partial", `payment_percentage` "50.25",
`balance` 19.80, `total_paid_real` 20.00.

**Refund.** Records money given back against one payment. It does not move money: return the money at the payment
provider first, then record it here. `amount` left out refunds all that is left of the payment. Optional:
`reason`, `id_document`.

```json
{"amount": "5.00", "reason": "Goodwill"}
```

Only a completed payment can be refunded:

```json
{"errors":[{"title":"payment #1 is payment/pending; only a completed payment holds money to return","code":422}]}
```

After a refund of 5.00 the order read: `payment_status` "partially_refunded", `total_refunded_real` 5.00, and a
new entry in `payments` with `payment_type` "refund" and `refund_type` "partial".

**Change a payment.** `id_payment_method`, `transaction_id` (the payment provider's reference) and `note`, as the
payment window of the order screen changes them. The order's payment method follows its latest payment that is not
failed or cancelled.

```json
{"id_payment_method": 2, "transaction_id": "PSP-77812", "note": "Paid by card at the counter"}
```

A payment its gateway collected keeps its method and its provider's reference, and a payment that refunds or the
provider's reports name keeps its method: such a change is refused with 409 and the reason. The amount and the state
are not changed here; a payment is settled with `settle` and money is returned with `refund`. Any other field is
refused with 422, and so is an `id_payment_method` that is not a payment method of the shop.

**Remove a payment.** `DELETE` removes a payment that moved no money: one that is pending, authorized, failed or
cancelled. A completed or refunded payment, a refund not settled yet (it reserves its amount), a reversal or a
chargeback the provider reported, and a payment one of them names are history: the delete is refused with 409 and
the reason. The order's `history` records the removal.

### Shipments

**Add a parcel.** `id_shipment_method`, the parcel's shipping method, is needed: a parcel without one is refused with
400. Optional: `tracking_number`, `carrier` (the carrier company's name, read back as `carrier_name`), `status`,
`weight`, the charge, and `items`, the order lines in the parcel with their quantities.

```json
{
  "id_shipment_method": 1,
  "tracking_number": "TRK-1001",
  "shipping_cost_tax_incl": "5.00",
  "items": [{"id_order_item": 1, "quantity": 1}]
}
```

A parcel with no charge needs no rate: send the method alone, or `0.00`. How the charge is taxed is its method's
**Shipping tax** (`shipping_tax_mode` of [Shipping methods](./customers-and-configuration.md#shipping-methods)):

- **Fixed** (`fixed`): the method's own tax rules. `shipping_cost_tax_incl` alone is a charge without tax, which stands
  only where no shipping tax applies. A charge with tax needs all three of `shipping_cost_tax_incl`,
  `shipping_cost_tax_excl` and `shipping_tax_rate` (text, at most three decimals), and they must agree with each other
  and with the shipping tax that applies to the order.
- **Proportional to the items** (`proportional`) or **Highest rate of the items** (`highest`): the charge is taxed by
  the order's shipped lines instead (lines with a quantity, not virtual, at the tax rate each line froze). Send the cost
  the method's prices are entered as (`shipping_cost_tax_incl` for a method whose prices include tax,
  `shipping_cost_tax_excl` for one whose prices exclude it) and leave the other cost and the rate out: they are worked
  out. A figure sent is checked exactly against the one worked out, and a mismatch is refused naming the figures and
  each part. Under Proportional, lines at several rates split the charge by their value, each part taxed at its own
  rate, and the parcel answers its `shipping_tax_parts`.

`shipping_tax_mode` and `shipping_tax_parts` in the body are not read: the parcel takes its method's setting. A charge
the shop refuses is answered 409 with the reason, for example a rate stated where no shipping tax applies. So is a
parcel whose method does not deliver one of its `items`, by the method's categories or by a product's or variant's own
shipping list, when it is added and when a change gives it another method or other `items` (see
[Shipping restrictions per category](../services/payments-and-shipments.md#shipping-restrictions-per-category) and
[Shipping methods per product and variant](../services/payments-and-shipments.md#shipping-methods-per-product-and-variant)).

The order after it, shortened. The parcel's charge is now part of the order's total:

```json
{
  "order_total": {"amount": "44.80", "formatted": "44,80 €", "minor_units": 4480},
  "shipping_total": {"amount": "5.00", "formatted": "5,00 €", "minor_units": 500},
  "shipments": [{
    "id": 1, "id_shipment_method": 1, "tracking_number": "TRK-1001",
    "shipping_cost_tax_incl": {"amount": "5.00", "formatted": "5,00 €", "minor_units": 500},
    "shipping_tax_rate": "0"
  }]
}
```

An order is charged shipping once. A parcel added while another parcel of the order that is not cancelled or returned
carries a charge goes out at 0.00, and the answer says so:

```json
{"meta": {"warnings": [{"code": "shipping_charged_once", "detail": "Shipping is charged once per order: another parcel of order #1234 already carries the charge, so this parcel's cost was set to 0.", "pointer": "/shipping_cost_tax_incl"}]}}
```

A line asked for more units than it still has to send is given what is left, and `meta.warnings` carries
`quantity_cut`. An order may have several open parcels, each with its own lines.

**Change a parcel.** `status`, `tracking_number`, `carrier`, `id_shipment_method`, `weight`, the charge fields,
`items`. A parcel has no note: a `note` is refused with 422. For `items`: left out keeps the parcel's lines, `[]`
empties the parcel, a list replaces them. The status `cancelled` cancels the parcel. A charge field the body leaves out
is the parcel's own, judged with the entry mode and the rates the parcel froze; a parcel whose charge was split over
several rates is split again as it was, by the items' value each part froze, and the cost or rate the body leaves out
is worked out, not kept.

```json
{"status": "shipped", "tracking_number": "TRK-1002"}
```

**Remove a parcel.** `DELETE` removes a parcel, as the order screen's delete does: its lines are free again for
another parcel, and the order's `history` records the removal. The carrier is not told: a parcel booked with a
carrier is removed from the order only, so cancel the booking with the carrier first.

What a single order carries:

- `fulfillment_status` and `fulfillment_percentage`, worked out as in the list of orders.
- Each payment carries `added` (when the payment was recorded) and `refund_reason` (the reason staff gave for a
  refund).
- Each shipment carries `status` (`pending`, `shipped`, `delivered`, `cancelled`, `on_hold` or `returned`),
  `shipment_method_name`, `carrier_name`, `shipped` and `delivered` (when it went out and arrived, null until then),
  `items` (the order lines in the parcel, each `{"id_order_item": 1, "quantity": 1}`), `added` (when the parcel was
  recorded), `shipping_charge_basis` (what its costs were worked out from: `tax_included`, `tax_excluded` or
  `carrier_stated`), `shipping_tax_chain` (the tax rates its charge was calculated with, in the order they apply,
  each `{"rate": "24", "name": "VAT"}`, the rate as exact decimal text; a chain stored as its rates alone gives each
  an empty name; `[]` for a charge split over several rates), `shipping_tax_mode` (how the charge's tax was decided:
  `fixed`, `proportional` or `highest`; a carrier's own restatement of a charge is `fixed`) and `shipping_tax_parts`
  (for a charge split over two rates or more, each part's `rate`, the `name` of its tax rule, the items' net it was
  split by `items_net`, its `net` and its `tax`, as exact decimal texts; `[]` for a charge at one rate or untaxed). For
  a split charge `shipping_tax_rate` holds the parts' rates weighted by the items' net, for display and reconciliation
  only: documents and the order's views read the parts.

A parcel whose charge was split, for a book of 10.00 at 6% and a lamp of 50.00 at 24%, both without tax, and a
Proportional method whose prices exclude tax, charging 5.00:

```json
{
  "id": 2, "id_shipment_method": 3, "status": "pending",
  "shipping_cost_tax_excl": {"amount": "5.00", "formatted": "5,00 €", "minor_units": 500},
  "shipping_cost_tax_incl": {"amount": "6.05", "formatted": "6,05 €", "minor_units": 605},
  "shipping_tax_rate": "21",
  "shipping_charge_basis": "tax_excluded",
  "shipping_tax_chain": [],
  "shipping_tax_mode": "proportional",
  "shipping_tax_parts": [
    {"rate": "6", "name": "VAT 6%", "items_net": "10.00", "net": "0.83", "tax": "0.05"},
    {"rate": "24", "name": "VAT 24%", "items_net": "50.00", "net": "4.17", "tax": "1.00"}
  ]
}
```


### Card disputes

What a dispute is and what Alfa books at each step: [Card disputes](../services/disputes.md). The routes run the acts
of the dispute card on the order screen, through the same model and the disputes ledger's rules, and ask Orders: Edit;
the order's `disputes` list needs Orders: View. Each answers 200 with the whole order. Amounts are decimal text; dates
are UTC `Y-m-d H:i:s`, in and out.

| Answer | When |
|---|---|
| 200 | Written, or already as asked: the same close again books nothing |
| 404 | The order does not exist, or the dispute or payment is another order's |
| 409 | A rule refused it: `errors[0].title` says why and `meta.code` is the stable code (`dispute_transition`, `dispute_closed`, `dispute_amount`, `dispute_follows_provider`, `dispute_not_collected`, `dispute_wallet` and the others of [Card disputes for payment plugins](../plugins/payment-plugin-disputes.md#the-answer-and-the-status-to-give-the-provider)). Branch on the code, never on the sentence. |
| 422 | A field: the title is led by the field's name and `errors[0].source.pointer` points at it. A key the route does not take is refused, a language-suffixed one included. An `amount` in the order's currency is read exactly, with a point: finer than the order's money or larger than an amount holds is refused in the money reader's words. |
| 503 | Another operation held the order, or the write failed: nothing was written; send it again after `Retry-After` |

**Record.** `state` (`inquiry` or `open`, a chargeback) and `amount` are required; `currency` (the ISO code of the
currency the bank or the provider stated the amount in; the order's when left out: a figure in another currency waits,
at a loss, for its amount in the order's currency), `reason` (`fraud`,
`not_received`, `not_as_described`, `duplicate`, `credit_not_processed`, `cancelled`, `unrecognised`, `other`),
`reason_text`, `reference` (the provider's dispute id, so its notifications join this record), `evidence_due_by`,
`fee`, `fee_currency`, `note`.

```json
{"state": "open", "amount": "49.90", "currency": "EUR", "reason": "not_received", "reason_text": "Bank letter 77812",
 "reference": "77812", "evidence_due_by": "2026-12-04 21:59:59", "note": "Customer says the parcel never came"}
```

**Change** (a dispute recorded by hand): any of the record's fields but `state`; a field left out keeps its value,
the amount and the currency as the dispute states them, so changing the reason or the deadline of a dispute stated in
another currency keeps it in that currency. A dispute that follows its provider answers 409
`dispute_follows_provider`. On a lost dispute stated in another currency, `{"amount_in_order_currency": "45.12"}` alone
books the loss.

**Evidence.** `{"sent_at": "2026-11-23 10:00:00", "note": "Tracking sent"}`, both optional (`sent_at` is the moment of
the request when left out). On a won or lost dispute it opens a new round under review, as Reopen does, and only when
the body asks it with `"reopen": true`; without it the answer is 422 at `/reopen` and the dispute stays as it was.
`reopen` on a dispute that is not decided, or a `reopen` that is not `true` or `false`, answers 422 too.

**Close.** `outcome`: `won`, `lost`, `inquiry_ended` (an inquiry) or `in_error` (a dispute recorded by hand); `amount`
only with `lost` on a dispute recorded by hand (a provider's dispute books the provider's amount: 409
`dispute_follows_provider`); `fee_returned`, `note`.

```json
{"outcome": "lost", "amount": "49.90", "note": "The bank decided for the customer"}
```

**Reopen.** `{"evidence_due_by": "2027-01-10 21:59:59", "note": "Second round"}` on a won or lost dispute; on an
undecided one 409 `dispute_transition`.

**Reconcile.** `{"same_as": 7}` (the dispute recorded by hand it is) or `{"different": true}`, on a provider's dispute
that waits for the answer.

**The order's `disputes`.** Each: `id`, `id_payment`, `state`, `outcome` (the bank's last decision, kept by a reopen),
`stage` (the round), `source` (`staff`, `provider`, `migrated`), `amount` (in the order's currency; `null` while only
another currency's figure is known), `currency` (the order's), `stated_amount`, `stated_currency`, `reason`,
`reason_text`, `reference`, `provider_link`, `evidence_due_by`, `evidence_sent_at`, `fee`, `fee_currency`,
`fee_returned`, `waits_for` (`same_payment`, `amount_unknown` or `null`), `booked` (what its rows book, net),
`created`, `modified`, `decided_at`.

**The list's filters.** `filter[dispute]`: `undecided` (an inquiry, open or under review), `inquiry`, `open`,
`under_review`, `won`, `lost`, `closed` or `due` (an inquiry or open chargeback with no evidence sent and a deadline
within seven days, a passed one included). `filter[dispute_due_before]`: the orders with an inquiry or open chargeback
to answer before a UTC time (`Y-m-d` or `Y-m-d H:i:s`) and no evidence sent.

### Coupons

The order screen's coupons through the API, with its rules, under Orders: Edit; each route answers 200 with the whole
order. A code is asked of the shop's cart rules as the storefront asks a cart's code: the order's customer and customer
groups, the rule's dates, targeting and usage limits, and its conditions on the order's lines as they stand. Letter case
does not count. Only the code's own rule is asked: the automatic rules frozen when the order was placed are not asked
again. The rule's discount is frozen with its share of each line. An invoice issued after states the shares of the
goods it invoices; documents issued before keep what they state, and the share of the goods they invoiced is claimed by
no sales document: the order's invoices then total that much more than the order until a credit note gives it back, and
from the moment the code is added the order's document screen names that amount under the discount. A code joins the
rules of its class already on the order only when it and every one of them combine with that class.

**Add.** `{"code": "WELCOME10"}`. With `"replaces": 7` (a coupon's `id` in the order's `coupons`) the code takes that
coupon's place in one step: when the code is refused, the coupon stays.

**Remove.** `DELETE v1/alfa/orders/:id/coupons/7`. The coupon's row stays, marked removed, for the documents that stated
it, and the rule's usage no longer counts it.

| Answer | When |
|---|---|
| 200 | Added, put in place or removed |
| 404 | The order does not exist, or the coupon removed is not on it (removed already, or never there) |
| 409 | The order does not take the code: `errors[0].title` says why in the order screen's words and `meta.code` is the stable code: `not_found`, `unpublished`, `not_yet_active`, `expired`, `usage_limit_reached`, `customer_limit_reached`, `requires_login`, `not_eligible`, `conditions_not_met`, `on_order` (the code is on the order already), `not_combinable`, `nothing_off` (the rule takes nothing off this order), `gone` (`replaces` names no coupon of the order), `shares_not_kept` (the order holds a discount frozen without its share of each line: its coupons stay as they are, so a Remove answers it too). Branch on the code, never on the sentence. |
| 422 | A field: no `code`, a `code` that is not text, a `replaces` that is not a positive whole number sent as a JSON number, a key the route does not take; `errors[0].source.pointer` points at it |

```json
{"meta": {"code": "expired"}, "errors": [{"title": "The rule with this code has ended.", "code": 409}]}
```

**The order's `coupons`.** The codes the order holds, in the order they were frozen, each: `id` (what Remove and
`replaces` take), `id_cart_rule`, `code`, `name`, `discount_class` (`product`, `order` or `shipping`), `free_shipping`
(`true` or `false`), `value_tax_incl` and `value_tax_excl` (what it takes off, as money).

### The status

`POST v1/alfa/orders/:id/status` is the only way to change an order's status through the API.

```json
{"id_order_status": 2, "note": "Picked", "note_to_customer": "Your order is being packed.", "silent": false}
```

| Field | Meaning |
|---|---|
| `id_order_status` | The status to move to. An id that is not a status answers 422. |
| `note` | The change's internal line on the order's history, for staff |
| `note_to_customer` | A note the customer reads: printed in the status e-mail where its template places the note, and kept on the history as the customer's (the read's `history` gives it as the entry's `note`) |
| `notify_customer` | `true` e-mails the customer about the change whatever the status says; `false` leaves the customer out, as `silent` does. Left out, the status decides. |
| `silent` | `true` sends no e-mail to the customer. The staff the status tells are still sent theirs, and everything else still happens. The customer is told when the status has `notify_customer`, the staff by the status's administrator recipients (see [Order statuses](#order-statuses)). |
| `force` | `true` is needed to bring a cancelled order back |

A 200 means the status changed, and that everything the change owes was recorded with it: the stock step, the
e-mails, the documents, the plugins' reactions. That follow-up work is listed in the answer's `meta.tasks`, each
entry with the state it ended in. Work that failed waits for staff on the **Background** screen. See
[Background work](../architecture/background-work.md).

A cancelled order is not brought back by accident:

```json
{"errors":[{"title":"Order is in the cancelled family; send \"force\": true to reinstate it","code":409}]}
```

### Pay from credit

`POST v1/alfa/orders/:id/credit-payments` is the payments panel's **Pay from credit**: a payment of the order from its
customer's credit account (see [A customer's credit](./customers-and-configuration.md#a-customers-credit)). It asks
**Orders: Edit**, and goes through the ledger the button runs (`CustomerCreditLedger::payOrder()`).

```json
{"amount": "12.50"}
```

`amount` is in the shop's currency, a number or a decimal string with at most that currency's decimals, never rounded.
The answer is 200 with the order, the new payment in its `payments`, and `meta.credit_payment`:

```json
{"meta": {"credit_payment": {"payment_id": 88, "amount": "12.50", "balance_after": "12.50"}}}
```

`payment_id` is the payment recorded, and `balance_after` what the customer's account holds after it.

Refused with 422 at its pointer, nothing paid: no `amount` (`/amount`: "amount: required"), an amount that cannot be
read or has too many decimals, an amount of 0 or less ("amount: an amount greater than zero"), and any other key
("not a field of this request; it takes amount"). The ledger's refusals answer 409 with its sentence: an order of a
guest, which has no account; more than the order still owes, or than the account holds; an order in another currency
than the shop's.

### Issue Document

`POST v1/alfa/orders/:id/documents` is the order's Documents panel's **Issue Document** form, run by its code
(`OrderDocumentIssue::issue()`). It asks **Orders: Edit** and **Sales Documents: Create**, as the form does. What a
document is and what the issuer checks is in [Documents](../services/documents.md).

An invoice of two lines and the shipping charge:

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/orders/1234/documents" \
  -d '{"doc_type": "core.invoice", "lines": {"4511": 1, "4512": 2}, "charges": {"shipping": [310]},
       "buyer_name": "Example Ltd", "buyer_vat_number": "EL123456789"}'
```

| Key | What it is |
|---|---|
| `doc_type` | Required. The document type's alias, for example `core.invoice`, `core.retail_receipt`, `core.credit_invoice` |
| `id_series` | The series that numbers it; left out, the type's default series |
| `lines` | Required. The order's lines by their id, each with its quantity. On a credit, the lines of the document it corrects. |
| `charges` | The charges it takes: `{"shipping": [ids], "fees": [ids]}`. A credit may also state `amounts`, `{"shipping": {"310": "4.00"}, "fees": {...}, "rules": {...}}`, as its form does. |
| `print_note` | The remark printed on the document |
| `is_combined`, `buyer_name`, `buyer_vat_number`, `buyer_tax_office`, `buyer_activity`, `buyer_email` | A sales document's: whether it also serves as the delivery note, and its buyer. A buyer field left out is the one the form opens on. |
| `id_corrects`, `credit_destination` | A credit's: the document it corrects (required), and `"credit_account"` to put the credit in the customer's credit account, or `""` (the default) to refund it by hand |
| `movement_purpose`, `carrier_name`, `vehicle_number` | The transport block, taken only by a type that shows it |

The answer is 200 with the order, and the document issued in `meta.document`:

```json
{"meta": {"document": {"id": 501, "doc_type": "core.invoice", "number": "INV-000214", "total_tax_incl": "86.80"}}}
```

A credit with `"credit_destination": "credit_account"` is then paid into the customer's account, as a step of its own
(`OrderDocumentIssue::payIn()`), and the answer adds `meta.credit_pay_in`: `state` is `paid_in` (with `balance_after`),
`already_paid_in`, `waits` (the note's row in the Documents panel offers the pay-in again) or `refused`, with `reason`.
The credit note is issued whichever it is.

Refused with 422 at its pointer, nothing issued:

| Pointer | When |
|---|---|
| `/doc_type` | Not the alias of a document type; the sentence lists them |
| `/<key>` | A key the type does not take, as the form does not show it: "not a field of a core.invoice; it takes ..." |
| `/id_series`, `/id_corrects` | Not a whole number: "an id, a whole number" |
| `/id_corrects` | A credit without it: "required: the id of the document the credit corrects" |
| `/credit_destination` | Not `"credit_account"` or `""` |
| `/lines` | Missing, or not an object: "required: the lines by their id, each with its quantity", with the example `{"12": 1}` |
| `/lines/4511` | A key that is not a line's id, or a quantity that is not above zero |
| `/charges`, `/charges/shipping/0`, `/charges/amounts` | Charges not in the shape above; `amounts` on a document that is not a credit |
| `/print_note`, `/buyer_name`, ... | Not text |

The fields are checked one at a time: the answer names the first field refused. The issuer's own refusals answer 409
in the words the form shows (see [What it refuses](../services/documents.md#what-it-refuses)). A shop whose documents are issued by an external system (Options, Documents) answers 409 ("Documents are issued
by your external system (see Options > Documents).").

### Correction

When an order changes after its documents were issued, the order screen offers a **correction**: only the difference is
issued and the documents are kept. An order now worth less than its documents cover gets a credit note against one of
them, for the difference and never for more than that document has left to credit. An order now worth more gets
another sales document of the same type, for the part not documented yet. The correction is worked out by the code of
the screen's correction window (`IncrementalCorrection`), and asks **Orders: Edit** and **Sales Documents: Create**.

`GET v1/alfa/orders/:id/correction` previews it, nothing issued. `filter[source]` names the document a credit is made
against: an order worth less needs it, and without it the answer is `no_source_document` ("A credit has to name the
issued document it corrects. Open the correction from that document."). The answer:

```json
{"data": {"type": "orders", "id": "1234", "attributes": {
  "id": 1234, "id_source": 0, "available": true, "reason": null, "sentence": null,
  "direction": "negative", "preview": {...}, "fingerprint": "9f2c41e0..."}}}
```

| Key | What it is |
|---|---|
| `available` | Whether a correction can be issued now |
| `direction` | `negative` (a credit note), `positive` (another sales document) or `none` |
| `preview` | The document as it would be issued, as [preview()](../services/documents.md#preview) gives it |
| `fingerprint` | The preview's fingerprint, sent back to issue it |
| `reason`, `sentence` | When it is not available, why: the code and the window's sentence. `no_drift` is an order its documents match ("This order is reconciled: its active documents cover exactly what it currently holds, so there is nothing to correct."); the others name a missing or disabled document type or series, a document with nothing left to credit, or a difference no amount expresses, such as a tax rate that changed (`semantic_mismatch`). |

`POST v1/alfa/orders/:id/correction` issues it:

```json
{"fingerprint": "9f2c41e0...", "id_source": 501}
```

The correction is worked out again and issued only when its fingerprint is the one sent. The answer is 200 with the
order and `meta.document`, as [Issue Document](#issue-document) gives it. When the order changed since the preview,
nothing is issued and the answer is 409 with `meta.code` `preview_changed` and the sentence "The correction changed
since it was previewed, because the order changed in the meantime. Nothing was issued. Review it again."; any other
reason the correction is not available answers 409 the same way, with its code. Refused with 422, nothing issued: no
`fingerprint` (`/fingerprint`: "required: the fingerprint of the preview read at GET .../correction"), an `id_source`
that is not a whole number, and any other key. The issuer's refusals and an external issuer answer 409, as for
[Issue Document](#issue-document).

### Plugin actions

A payment or shipment plugin may offer buttons on the order's payments and parcels: capture, refund at the provider,
print a voucher, and the like (see [Payment plugins](../plugins/payment-plugins.md) and
[Shipment plugins](../plugins/shipment-plugins.md)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/orders/:id/actions` | The actions offered now on each payment and parcel, as the order screen's buttons show them (`ActionRegistry::orderActions()`) | Orders: Edit |
| `POST v1/alfa/orders/:id/payments/:paymentId/actions/:actionId` | Runs a payment plugin's action on one payment | Orders: Edit, and what the action asks |
| `POST v1/alfa/orders/:id/shipments/:shipmentId/actions/:actionId` | Runs a shipment plugin's action on one parcel | Orders: Edit, and what the action asks |

The read gives the actions by row:

```json
{"data": {"type": "orders", "id": "1234", "attributes": {
  "id": 1234,
  "payments": {"88": [{"id": "capture", "label": "Capture", "enabled": true, "mutates": true,
                       "requires_confirmation": true, "confirmation_message": "Capture the payment?", "...": "..."}]},
  "shipments": {}}}}
```

Each action has `id`, `label`, `icon`, `class`, `requires_confirmation`, `confirmation_message`, `enabled`, `tooltip`,
`metadata`, `priority`, `button_layout`, `mutates` (whether it changes something), `data` and `starts_refund`.

A run goes through the code of the action page the button opens (`ActionRegistry::resolveActionPage()`), and takes:

```json
{"once": "capture-88-2026-12-03", "fields": {}}
```

`once` is a key of your own, up to 200 characters. An action that changes something runs once per key, as the page's
form runs once per click: a request sent again with the same key is not run again, so a retry after a lost answer
cannot capture twice. `fields` holds the action's form fields, as its form posts them, and may be left out.

The answer is 200:

```json
{"data": {"type": "orders", "id": "1234", "attributes": {
  "id": 1234, "payment_id": 88, "action": "capture", "success": true,
  "message": "Payment captured.", "refresh": true, "redirect_url": null, "layout": null}}}
```

`message` is the plugin's sentence, `refresh` whether the order screen would read the order again, and `layout` the
name of a page of the plugin's own, when the action answers with one (a form whose submit is the action's `_do`).

Refused with 422 at its pointer: no `once`, or one longer than 200 characters (`/once`: "send once, a key of your
own for this action (up to 200 characters): a request repeated with the same key is not run again."), and `fields`
that is not an object (`/fields`). The plugin's refusal answers 422 with its sentence ("The plugin refused the action."
when it gives none); a key already used answers 422 with "This action was not run again: it had already been
submitted, or it was not started from its button. ...". A payment or parcel of another order answers 404. An action
that asks more than Orders: Edit, such as a refund report form, which also asks the permission to resolve refunds, is
refused with 403 to a caller without it.

## Order statuses

`v1/alfa/orderstatuses`, the five standard routes. `name` (for staff) is needed in the default language.
`name_customer` (for the shopper) is optional: where it is empty in a language, customers read `name` of that language.
`customer_can_cancel` (0 or 1) lets customers cancel their orders in the status from their account (see [The
customer's account](../services/customer-account.md#cancelling)). `is_customer_cancel` (0 or 1) is the **Customer
cancel status** role: the status an order moves to when its customer cancels it. One status at most holds it: writing 1
on a status takes the role from the status that had it. Only a cancellation status (`is_cancelled` 1) may hold it, so
a write that would leave the role on a status that is not one, `"is_cancelled": 0` alone on the holder included, is
refused. With no status holding it, customers cannot cancel their orders.

```json
{
  "translations": {"en_gb": {"name": "Packed", "name_customer": "Being prepared"}},
  "state": 0,
  "color": "rgba(0, 0, 0, 1)",
  "bg_color": "rgba(214, 214, 214, 1)"
}
```

**A list row holds:** `id`, `name`, `color`, `bg_color`, `stock_operation`, `is_initial`, `is_cancelled`,
`is_completed`, `is_customer_cancel`, `notify_customer`, `notifies_staff`, `ordering`, `state`.

**One record holds also:** `name_customer`, `customer_can_cancel`, `admin_recipient_ids`, and with `include=translations` its
`translations`.

`notify_customer` 1 mails the customer when an order enters the status; `notifies_staff` 1 means one of its
administrator recipients (`admin_recipient_ids`, set on the status's e-mail settings or with a `PATCH` of
`admin_recipient_ids`) may receive mail. A fresh installation mails nobody until a status says so.

A status can issue sales documents when an order reaches it: a create or a `PATCH` of the status sends
`issues_doc_rules`, with or without `issues_delivery_note` (a read of the status does not return them):

```json
{
  "issues_doc_rules": [{"usergroups": [], "series": "core.invoice"}]
}
```

An order status is deleted only while it is in the trash, as in the administrator. Move it to the trash first with a
`PATCH` of `state` -2, then delete it; a status in any other state answers 409 and nothing is deleted. A status that
orders are in, and the last published status that holds the Initial, Cancellation or Completed role, are refused with
409 and the reason; such a status cannot be moved to the trash either, so its delete answers 409. The Customer cancel
status role has no such guard: its holder may give it up, be unpublished or be deleted, and then customers cannot
cancel.

## Not documented yet

- The fields of `delivery_address` and `invoice_address` one by one.
- The allowed values of `transaction_status` and `payment_type`.
- `overpaid`, `excess` and `still_held` one by one. See [Orders](../services/orders.md) for the money terms.
- How an invoice issued before a coupon was added or removed is corrected (the correction flow of
  [Documents](../services/documents.md)).
