---
sidebar_position: 4
title: Orders
description: "The REST API routes for orders and order statuses of Alfa Commerce, and the operations on an order: lines, payments, refunds, shipments and the status change."
---

# Orders

<AlfaVersion verified="3.0.0" />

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
[Shipping methods per product and variant](../services/payments-and-shipments.md#shipping-methods-per-product-and-variant)). A
`shipment` or a `payment` on an id that is no shipping method or payment method of the shop is refused with 409 at
`/shipment` or `/payment`, and so is one on an archived method or on a method in the trash (see
[The methods of an order's payments and parcels](../services/payments-and-shipments.md#the-methods-of-an-orders-payments-and-parcels)).
An order takes its payment and shipping methods from its payments and parcels: send them
inside `payment` and `shipment`. `id_payment_method`, `payment_method_name`, `id_shipment_method` or `shipment_method_name` at the top
level of the body is refused with 422, and nothing is created.

A part in a shape the create does not take is refused with 422, a part the shop refuses with 409. The answer names
the part with a JSON pointer into your body, and no order is created:

```json
{"errors":[{"title":"/lines/1: Item not found in catalog (ID: 99). The order was not created.","code":409}]}
```

A create or a change that failed, as when the database stops it, is not refused: it answers 500, "The order could not be
saved. Nothing was changed.", the reason in the orders log (`com_alfa_orders.php`).

An order does not start in a status that requires payment, unless the status allows an unpaid exception (see
[Order statuses](#order-statuses)), nor in one that is gone or not published. The answer is 422 at `/id_order_status`,
says why and what to do, and nothing is created, also when the body carries a `payment`:

```json
{"errors":[{"title":"id_order_status: The order was not saved: the status \"Shipped\" requires payment, and an order that is being created has none yet. Choose another status, and change it once the payment is recorded. Nothing was saved.","code":422,"source":{"pointer":"/id_order_status"}}]}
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
id) is refused with 422 at `/id_currency`, and no order is made. The details go in `alfa_form_fields`, keyed by the
names of the shop's checkout fields. On a fresh installation `name`, `email`, `country`, `address`, `city` and
`postcode` are needed, unless the shop sets some of them Optional in Form Fields, and `country` is the id of a
published place. A shop that was installed earlier keeps its own fields (an update adds none), and needs those its
own fields require. A `PATCH` that does not send `alfa_form_fields` does not ask for them. An update that sends the
delivery details needs the fields of the shop's own that it requires there, and a required field left out keeps its
stored value; the name, e-mail, phone, country, address, city and postcode are not asked on an update.

A phone number is read with the order's country when it has no country code: a number typed as the country's own
people write it, with spaces or hyphens or without, is stored in one international shape, `+`, the country's calling
code and the number. `00` at the start is read as `+`, and a number with `+` keeps its own country. A number that is
not valid for that country is refused with 422 at its field.

A choice field takes one of its values, as `GET v1/alfa/formfields/:id` lists them in `params.options` (see
[Form fields](./customers-and-configuration.md#form-fields)); any other value is refused with 422 at the field, naming
the choices. A field the shop's display rules hide for the details you send, and a key that is no field of the section,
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
`id_address_invoice`, `contributions_total`, `customer_note`, `note`, and the lists `lines`, `payments`, `disputes`
([Card disputes](#card-disputes)), `coupons` ([Coupons](#coupons)), `shipments`, `contributions` and `history`, and the
objects `delivery_address` and `invoice_address`. The order's number is its `id`. `note` is the internal note staff
keep on the order screen: one order's read returns it, and a create or a `PATCH` writes it.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The order's id, which is also its number |
| `reference` | string or null | The order's reference code; null when it has none. `filter[search]` finds an order by its beginning. |
| `id_user` | integer or null | One record only. The customer's Joomla account: 0 for a guest's order, null for an order whose customer's account was deleted (see below) |
| `customer_name` | string | The customer's name as the order recorded it when it was placed (for an order that recorded none, the account's name) |
| `customer_email` | string | The customer's e-mail address, recorded the same way |
| `id_order_status` | integer or null | The order's status (see [Order statuses](#order-statuses)) |
| `status_name` | string | The status's name; `""` when the status is gone |
| `id_payment_method`, `payment_method_name` | integer or null, string | The order's payment method; see above |
| `id_shipment_method`, `shipment_method_name` | integer or null, string | The order's shipping method; see above |
| `payment_status` | string or null | Where the order's payments stand, below; null for an order that names no currency |
| `payment_percentage` | decimal text or null | The share of `order_total` received (completed payments), in percent, at most two decimals, `"50.25"`; null for an order that names no currency |
| `balance` | money or null | What the order still owes: `order_total` less `still_held`. Signed: below zero when the order is overpaid. Null for an order that names no currency. |
| `overpaid` | boolean or null | `true` when the shop holds more than the order's total (`balance` below zero); null for an order that names no currency |
| `excess` | money or null | How much more than its total the order holds: `balance` without its minus sign when the order is overpaid, 0 otherwise; never below zero. Null for an order that names no currency. |
| `still_held` | money or null | The money the shop holds for the order: its completed payments, less what was refunded of them, less what the customer's bank took back by chargebacks (net of reversals). Null for an order that names no currency. |
| `fulfillment_status` | string | `unfulfilled` (no unit has gone out, an order without units included), `partial` (some units have gone out, not all) or `fulfilled` (every unit has gone out). A unit has gone out when its parcel is `shipped` or `delivered`. |
| `fulfillment_percentage` | decimal text | The share of the order's units that have gone out, in percent, `"50"` |
| `order_total` | money | The order's total with tax: its goods, shipping and contributions, less its discounts |
| `order_total_tax_excl` | money | The same total without tax |
| `items_total` | money | The goods, with tax |
| `shipping_total` | money | The shipping, with tax |
| `discount_total` | money | What the discounts take off, with tax |
| `contributions_total` | money | One record only. The sum of `contributions`, with tax |
| `total_paid_real` | money or null | The money received: the completed payments. Null for an order that names no currency. |
| `total_refunded_real` | money or null | The money given back: the settled refunds, net of reversals. Null for an order that names no currency. |
| `id_currency` | integer | The order's currency, stated when the order is created and never changed |
| `currency` | object or null | The order's currency, below; null when the order names none |
| `conversion_rate` | decimal text | One record only. The conversion rate at the time of the order, `"1"` |
| `delivery_date` | date text or null | One record only. When the order was delivered, UTC `Y-m-d H:i:s`; null when it is not set |
| `id_address_delivery` | integer or null | One record only. The id of the order's delivery details record (`delivery_address`) |
| `id_address_invoice` | integer or null | One record only. The id of the order's invoice details record; the same id as `id_address_delivery` when the order invoices to its delivery details |
| `customer_note` | string or null | One record only. The customer's note to the shop |
| `note` | string or null | One record only. The internal note staff keep on the order screen |
| `source` | string | The channel the order comes from; see [Where an order comes from](#where-an-order-comes-from) |
| `external_source`, `external_reference` | string or null | The other system's name and its id of the order, null for none; see [Where an order comes from](#where-an-order-comes-from) |
| `state` | integer | 1, or -2 for an order in the trash; see below |
| `created` | date text | When the order was placed, UTC `Y-m-d H:i:s` |
| `modified` | date text | When the order was last saved, UTC `Y-m-d H:i:s` |
| `lines`, `payments`, `shipments`, `contributions` | list of objects | One record only. Below |
| `disputes` | list of objects | One record only. See [Card disputes](#card-disputes) |
| `coupons` | list of objects | One record only. See [Coupons](#coupons) |
| `history` | list of objects | One record only. The history, below |
| `delivery_address`, `invoice_address` | object or null | One record only. Below |

**`payment_status`.** It is worked out on every read from the order's payments, never stored, in this order:

| Value | When |
|---|---|
| `refunded` | Money was given back, and none of what was paid is still held (chargebacks aside) |
| `partially_refunded` | Money was given back, and some of what was paid is still held |
| `unpaid` | Nothing was received |
| `partial` | Money was received and the order still owes some (`balance` above zero). An order charged back and never refunded reads `partial` too: a chargeback is not a refund. |
| `paid` | The order owes nothing. An overpaid order reads `paid`, and says so with `overpaid` and `excess`. |

**Money.** Every amount of an order is an object:

| Field | Type | What it is |
|---|---|---|
| `amount` | decimal text | The amount, exact, at the currency's decimals, `"32.50"` |
| `formatted` | string | The amount as the shop writes it in that currency, `"32,50 €"`. For an order that names no currency, the notice `"No currency"`, and `amount` is the stored figure. |
| `minor_units` | integer or null | The amount in the currency's smallest unit, `3250`; null for an order that names no currency, and for a figure finer than the currency's smallest unit |

**`currency`:**

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The currency's id |
| `code` | string | Its ISO code, `"EUR"` |
| `symbol` | string | Its symbol |
| `decimal_places` | integer | The decimals its amounts carry |
| `decimal_separator`, `thousand_separator` | string | The separators `formatted` uses |
| `format_pattern` | string | How `formatted` is written: `{number}` is the amount, `{symbol}` the symbol, `"{number} {symbol}"` |

**Each of `lines`:**

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The line's id |
| `id_item` | integer or null | The product sold |
| `id_combination` | integer or null | The variant sold |
| `name` | string | The product's name as the line froze it when it was sold, in the request's language where the line holds it |
| `sku` | string | The SKU as the line froze it |
| `quantity` | number | The units sold, a whole number |
| `unit_price_tax_incl`, `unit_price_tax_excl` | money | One unit's price, with and without tax |
| `total_price_tax_incl`, `total_price_tax_excl` | money | The line's total, with and without tax |
| `custom_unit_price_tax_incl` | money or null | Your own unit price with tax, null for none (see [Lines](#lines)). Its `amount` keeps its own decimals, and `minor_units` is null when it is finer than the currency's smallest unit. |
| `manual_discount_percent` | decimal text | The line's manual discount in percent, 0 to 100, `"10"`; `"0"` for none |
| `manual_discount_scope` | string | `exclude_custom_price` (the manual discount does not reduce your own price) or `apply_to_custom_price` (it does) |
| `tax_rate` | decimal text | The tax rate the line froze, in percent, `"24"` |
| `choices` | list of objects | What the customer chose on the line, every choice (below) |

**Each of a line's `choices`:**

| Field | Type | What it is |
|---|---|---|
| `id_item_field` | integer or null | The item field; null once the catalogue no longer has it |
| `id_item_field_value` | integer or null | The value chosen; null for what was typed or composed, and once the catalogue no longer has it |
| `label` | string | The field's name, in the request's language |
| `value` | string | The value's name, or the words for what was typed or composed, in the request's language; `""` for a field whose plugin gives none |
| `price_impact_tax_incl` | decimal text | What the choice added to one unit's price, with tax |
| `in_name` | boolean | Whether the line's `name` already says the choice |

**Each of `payments`:**

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The payment row's id |
| `id_payment_method` | integer or null | The payment method |
| `payment_type` | string | What the row is, below |
| `transaction_status` | string | Where it stands, below |
| `transaction_id` | string or null | The payment provider's reference |
| `amount` | money | The amount; a refund's is what was given back |
| `conversion_rate` | decimal text | The conversion rate recorded with the payment |
| `refund_type` | string or null | A refund's: `full` (all that was left of the payment) or `partial`; null for the other rows |
| `refund_reason` | string or null | The reason staff gave for a refund |
| `note` | string or null | The shop's own label of the payment, `"Deposit"`. It holds 255 characters: of a longer one sent, the first 255 are kept |
| `id_document` | integer or null | A refund's: the credit note it settles; null otherwise |
| `added` | date text | When the payment was recorded, UTC `Y-m-d H:i:s` |

| `payment_type` | What the row is |
|---|---|
| `payment` | Money the customer pays; it counts as received once it is `completed` |
| `refund` | Money given back against one payment |
| `authorization` | Funds held at the provider, to be captured later |
| `reversal` | The provider undid a refund or a chargeback; written only from the provider's report |
| `chargeback` | The customer's bank took the money back; written only from the provider's report |

| `transaction_status` | Where it stands |
|---|---|
| `pending` | Waiting for confirmation, such as a bank transfer or an offline payment. A refund not settled yet holds its amount back from what can still be refunded. |
| `authorized` | The funds are reserved at the provider and not captured yet |
| `completed` | Done: a payment's money was received, a refund's was given back |
| `failed` | Declined, timed out, or not enough funds |
| `cancelled` | Cancelled before it was completed, by the customer or by staff |
| `refunded` | A payment refunded in full; a refund row recorded as settled is `refunded` too |

**Each of `shipments`** (see [Shipments](#shipments) for each field's values):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The parcel's id |
| `id_shipment_method` | integer or null | The parcel's shipping method |
| `status` | string | Where the parcel stands |
| `shipment_method_name` | string or null | The method's name as the parcel froze it |
| `carrier_name` | string or null | The carrier company's name |
| `shipped`, `delivered` | date text or null | When the parcel went out and arrived, UTC; null until then |
| `items` | list of objects | The order lines in the parcel, each `id_order_item` and `quantity` (integers) |
| `tracking_number` | string or null | The tracking number |
| `shipping_cost_tax_incl`, `shipping_cost_tax_excl` | money | The parcel's charge, with and without tax |
| `shipping_tax_rate` | decimal text | The tax rate of the charge, in percent |
| `shipping_charge_basis` | string or null | What the costs were worked out from |
| `shipping_tax_chain` | list of objects or null | The tax rates of the charge, each `rate` (decimal text) and `name` (string) |
| `shipping_tax_mode` | string or null | How the charge's tax was decided |
| `shipping_tax_parts` | list of objects or null | A split charge's parts, each `rate`, `name`, `items_net`, `net` and `tax`; null for an order that names no currency |
| `weight` | number or null | The parcel's weight |
| `added` | date text | When the parcel was recorded, UTC |

**Each of `contributions`** (see below for what they are):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The contribution's id |
| `code` | string | What the charge is: a plugin's own code, or `payment_fee` |
| `name` | string | Its name, frozen when the order was placed |
| `amount_tax_incl`, `amount_tax_excl`, `tax_amount` | money | The charge with tax, without tax, and its tax |
| `tax_rate` | decimal text | Its tax rate, in percent, `"24"` |

**`delivery_address` and `invoice_address`** are the order's delivery and invoice details, the records `id_address_delivery`
and `id_address_invoice` name: an object of the details record's fields, or null when the order has no such record.
`invoice_address` is null too when the order invoices to its delivery details. Each holds:

| Field | Type | What it is |
|---|---|---|
| `id_user` | integer | The account the record was typed for; 0 for a guest's, and for a record kept for an order after its customer's account was deleted |
| `name`, `email`, `phone`, `address`, `city`, `postcode` | string or null | The details as typed, a phone number in its international form (see above) |
| `country` | integer or null | The id of the place (see [Places](./customers-and-configuration.md#places)) |
| one key for each checkout field the shop added | as stored, or null | The value typed in that field, under the field's name (see [Form fields](./customers-and-configuration.md#form-fields)) |

The record's own id is not in it: it is `id_address_delivery` or `id_address_invoice`.

**An order whose customer's account was deleted.** When a customer's Joomla account is deleted, their orders keep the
customer they recorded: `customer_name` and `customer_email` read as before, and `id_user` reads null (a guest's
order reads 0). The order's delivery and invoice
details stay as the order's record, with their `id_user` 0. The customer's credit account is kept for the books and
takes no new entry, so [Pay from credit](#pay-from-credit) and a credit note sent to the customer's credit account (see
[Issue Document](#issue-document)) are refused for such an order. See
[When a customer's account is deleted](../services/customer-account.md#when-a-customers-account-is-deleted).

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
list answers from finished, null when none has; both times are UTC. A check is asked at once with
[Check the reconciliation again](#check-the-reconciliation-again).

`state` is the order's trash flag, not its status. The Orders list's **Move to trash** and **Restore from the trash**
change it, over the API their route: `POST v1/alfa/orders/state` with `{"cid": [2], "state": -2}` moves order 2 to the
trash, and `"state": 1` takes it out (see
[Change status, Feature and Check-in](./overview.md#change-status-feature-and-check-in)). It needs Orders: Change State,
as the list's buttons do. A `PATCH` that sends `state` is refused with 422:

```json
{"errors":[{"title":"state cannot be changed via PATCH; use POST v1/alfa/orders/state with {\"cid\": [<order id>], \"state\": -2} to move the order to the trash, or 1 to take it out, as the Orders list's Move to trash and Restore from the trash do. Nothing was saved.","code":422}]}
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

A `PATCH` writes the order's internal `note`, its `customer_note`, its delivery and invoice details (`alfa_form_fields`, and
`alfa_form_fields_billing` with `invoice_differs`) and, once, `external_source` with `external_reference`, and
nothing else. Each details section is an object of field name to value: a field left out keeps its value, and
`{}` changes nothing. A section sent as `null`, a string or a number is answered 422 at its name, and nothing is saved.
A body that carries any other field the order publishes, such as `customer_email`, `id_address_delivery`, `created` or
`order_total`, is refused with 422 before anything is saved, and the answer names the fields:

```json
{"errors":[{"title":"customer_email cannot be written through the API: an order's update writes its internal note (note), its customer_note and its delivery and invoice details (alfa_form_fields, and alfa_form_fields_billing with invoice_differs); its status changes through POST v1/alfa/orders/:id/status, its lines, payments and shipments through the order operations, and the other fields are worked out from them or fixed when the order is placed. Nothing was saved.","code":422}]}
```

A `PATCH` changes only the detail fields it sends: in `alfa_form_fields` and `alfa_form_fields_billing`, a field
left out keeps its value, and the details are then checked whole, so a `PATCH` can be refused for a stored value it
did not send. The invoice details are written with `invoice_differs`, with or without the delivery details: send
`invoice_differs` with the invoice details; invoice details without it answer 422 at `/invoice_differs`, and
nothing is saved. `invoice_differs` 1 without the invoice details keeps the order's own invoice details (422 at
`/alfa_form_fields_billing` when it has none); `invoice_differs` 0 invoices to the delivery details.

Change the delivery details through `alfa_form_fields`, never by the id of an address record. A guest order's
e-mail stays required: emptying it is refused with 422 at its field. The invoice details are kept unless the body sends
`invoice_differs` 0 or new invoice details. A fresh installation's invoice details have no e-mail field.

Details that change are kept in a new details record, so the order's `id_address_delivery` or `id_address_invoice`
changes with them, and the order's history names the fields that changed. Details sent as they are stored write
nothing: the record and its id stay, and the history gains no entry for them. A value is the stored one when it is
the same text, so a postcode `01234` is not `1234`; only a field kept as a number, such as `country`, is compared as
a number.

**Delete.** 204. An order that is a record of what happened is never deleted, whether it is in the trash or not: one
with a document, a payment that was completed or is authorized, a refund that was completed or is still open, a
chargeback or a reversal, a dispute, decided or not, or a parcel that left the shop (`shipped`, `delivered` or
`returned`). The answer is 409, names the order and these records, and nothing is deleted. Cancel such an order
instead, with [Change status](#the-status):

```json
{"errors":[{"title":"This order cannot be deleted. Order #1204 has payment #88 (Completed), shipment #31 (Shipped). An order with a document, a payment that was completed or is authorized, a refund that was completed or is still open, a chargeback, a dispute or a shipment that left the shop is kept on record, also when a status was changed later. It can be cancelled, not deleted.","code":409}]}
```

A payment or a refund that was completed, one recorded by hand too, and a parcel that left keep the order also when
their status was changed afterwards (see
[Deleting an order, or cancelling it](../services/orders.md#deleting-an-order-or-cancelling-it)).

Every other order is deleted from the trash only, as in the administrator: move it there first
(`POST v1/alfa/orders/state` with `"state": -2`); an order that is not in the trash answers 409 and nothing is deleted.
The popup the Orders list shows before a delete, with the orders that can be deleted and the ones that are kept, has no
route: a `DELETE` names one order and is answered by the same rules.
An order that names no currency is never deleted either, whether it is in the trash or not: 409 with the reason. From
the trash, an order is refused with 409 when its payment or shipping plugin refuses, the answer naming the order and the
plugin with the plugin's reason ("Order #1204 was not deleted. The plugin Example Pay refused: ...", or "... refused and
gave no reason."). So it is when that plugin cannot be asked: it is disabled, missing or cannot start, or its **Access**
(Extensions, Plugins) is a view level the API's account does not hold. The answer names the order and the plugin, and
says what to change. It is refused too when a payment or a parcel of it changed meanwhile: "Nothing
was deleted: a payment or shipment changed while the delete was running. Check the order and try again.". A delete that
failed, a plugin that throws an error while it is asked included, answers 500, "Could not delete the order. No changes
were made.", and deletes nothing; its reason is in the orders log. With the order go its lines, payments, parcels and
history, and its stock goes back.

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

### Check the reconciliation again

`POST v1/alfa/orders/reconciliation` is the orders list's **Check again**, shown above the list while the
Reconciliation or the Overpaid filter is on: it asks the reconciliation check to run now, as a task of the shop's
background work (see [Background work](../architecture/background-work.md)). A check that already waits or runs is
joined, not asked twice. It takes no body and asks Orders: View.

The answer is 202, with `Location` naming the task at its full address (`https://your-shop.example/api/index.php/v1/alfa/tasks/:id`). Its data is the task, as
[Tasks](./documents-and-tasks.md#tasks) reads it, with `joined`: `true` when the request joined a check that already
waited or ran. Shortened:

```json
{"data": {"type": "tasks", "id": "7310", "attributes": {
  "id": 7310, "handler": "...", "state": "pending", "done_units": 0, "total_units": 0, "percent": 0, "joined": false}},
 "meta": {"message": "Queued: Check the orders against their documents and payments. The task named in Location shows where it stands."}}
```

`last_error` is given only to a caller with the **Use Maintenance Tools** permission, null otherwise. When the check cannot be asked,
the answer is 500, "Not queued: Check the orders against their documents and payments. The server's log says why." The
list's `meta.reconciliation` shows the new check once it ends.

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
shipment, dispute or coupon of another order, answers 404. They do what the order screen does, with its rules, and ask the
permission it asks: Orders: Edit, and for the status Orders: Change State with Orders: View.

What the shop refuses answers 409 or 422 with the reason. What failed, as when the database does not take it, is not a
refusal: a line, a payment, a settle, a refund, a parcel, a change of the status or a coupon that could not be written
answers 500, "The order could not be saved. Nothing was changed.", and the reason is in the orders log
(`com_alfa_orders.php`) or in the payments log (`alfa_payments.php`). A refund that was written, and whose payment could
not be marked refunded after it, answers 500 with "This could not be finished, and part of it may have been done. The
log says why. Check what stands before you try again.": read the order's payments before you send it again.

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
| `DELETE v1/alfa/orders/:id/payments/:paymentId` | Removes a payment that moved no money and holds none |
| `POST v1/alfa/orders/:id/shipments` | Adds a parcel |
| `PATCH v1/alfa/orders/:id/shipments/:shipmentId` | Changes a parcel |
| `DELETE v1/alfa/orders/:id/shipments/:shipmentId` | Removes a parcel that has not left the shop |
| `POST v1/alfa/orders/:id/status` | Changes the order's status |

More of the order screen's operations have sections of their own below, with the permissions they ask:
[Preview a line](#preview-a-line), [Send payment link](#send-payment-link),
[Send the status e-mail again](#send-the-status-e-mail-again), [Pay from credit](#pay-from-credit),
[Issue Document](#issue-document), [Pay in a credit note](#pay-in-a-credit-note), [Correction](#correction) and
[Plugin actions](#plugin-actions). The orders list's **Check again** of the reconciliation check is in
[Check the reconciliation again](#check-the-reconciliation-again).

### Lines

**Add.** `id_item` and `quantity` (a whole number, 1 or more). An item with combinations also needs its variant:
`id_combination`, or the variant's values in `selection` (below). The line is priced by Alfa Commerce at the current
prices, for this order.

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
{"errors":[{"title":"unit_price_tax_incl is derived and cannot be written; send custom_unit_price_tax_incl (a number to set, null to clear, omitted to leave unchanged). Nothing was saved.","code":422,"source":{"pointer":"/unit_price_tax_incl"}}]}
```

**The product's choices.** The line's configuration is chosen as the order line popup chooses it, each part an object
by the field's id:

| Key | What it takes |
|---|---|
| `selection` | The variant's values, `{"12": 34}`: field 12 takes its value 34 |
| `options` | The options chosen, `{"15": 41}`, in the same shape |
| `payloads` | What a field's plugin takes for the field, `{"18": ...}`, as the plugin reads it |

A field's id is a whole number above 0, and in `selection` and `options` a value's id is a whole number above 0 sent
as a JSON number; anything else is refused with 422 at its pointer (`/options/15`: "a value's id, a whole number above
0"). A part that is not an object is refused with 422 ("an object by field id, `{"12": 34}`"). A variant is sent either as
`id_combination` or by its values in `selection`: both at once is refused with 422 at `/id_combination`. A line
missing a required option is refused with 409, as adding it to a cart is. A field that takes a file is not chosen
through the API.

```json
{"id_item": 7, "quantity": 1, "selection": {"12": 34}, "options": {"15": 41}}
```

**Change.** `quantity`, `custom_unit_price_tax_incl`, `manual_discount_percent`, `manual_discount_scope`, and the
product's choices (`selection`, `options`, `payloads`). For `custom_unit_price_tax_incl`: left out keeps the line as
it is, `null` removes your price, a number sets it. Each part of the choices sent replaces that part whole (an option
left out of `options` is no option chosen); a part not sent keeps the line's own. A change that makes the choices
differ from those sold needs `custom_unit_price_tax_incl`, a price or `null` to price the line again, and is refused
with 409 without it. The item of a line cannot be swapped (422 at `/id_item`).

```json
{"quantity": 3, "manual_discount_percent": "10"}
```

**Remove.** Answers 200 with the order, not 204. The order's stock is brought in line with what is left.

#### Preview a line

`POST v1/alfa/orders/:id/lines/preview` and `POST v1/alfa/orders/:id/lines/:lineId/preview` are the order line
popup's **After save** figures: what adding the line, or changing line `:lineId`, would write, worked out by the code
the popup runs for them. Nothing is written. The body is the add's or the change's, as above, and a part the change
leaves out is the line's own. They ask Orders: Edit.

```json
{"quantity": 3, "manual_discount_percent": "10"}
```

The answer is 200, shortened:

```json
{"data": {"type": "orders", "id": "1234", "attributes": {
  "id": 1234, "line_id": 1,
  "columns": {"quantity": 3, "manual_discount_percent": 10, "manual_discount_scope": "exclude_custom_price",
              "total_price_tax_incl": "53.73000000", "...": "..."},
  "display": {"changed": true, "command": "leave", "quantity": "3", "unit_price_tax_incl": "19,90 €",
              "total_price_tax_incl": "53,73 €", "discount_percent": "10%", "tax_rate": "24%", "...": "..."}}}}
```

| Key | Type | What it is |
|---|---|---|
| `id` | integer | The order |
| `line_id` | integer or null | The line changed; null for a new line |
| `columns` | object | The columns the save would write on the line, by their names, below; `[]` when the save changes nothing (`display.changed` false) |
| `display` | object | The figures the popup shows, formatted in the order's currency, below |

| Key of `columns` | Type | When it is there |
|---|---|---|
| `quantity` | integer | Whenever something changes |
| `manual_discount_percent` | integer or decimal text | Whenever something changes. The manual discount in percent: an integer when it is whole (`10`), else decimal text (`"12.5"`) |
| `manual_discount_scope` | string | Whenever something changes: `exclude_custom_price`, or `apply_to_custom_price` when the manual discount also reduces your own price |
| `total_price_tax_excl`, `total_price_tax_incl`, `custom_total_tax_excl`, `custom_total_tax_incl`, `payable_unit`, `stated_unit_tax_excl`, `stated_unit_tax_incl`, `unit_price_tax_excl`, `unit_price_tax_incl` | decimal text or null | Whenever something changes. Money and units at eight places (`"19.90000000"`); null where the line has no such figure |
| `custom_unit_price_tax_incl` | decimal text or null | When the body sends `custom_unit_price_tax_incl`, and on a new line: your own unit price, null for none |
| `base_total_tax_excl`, `base_total_tax_incl`, `reference_total_tax_excl`, `reference_total_tax_incl`, `discount_amount_tax_excl`, `discount_amount_tax_incl`, `original_product_price` | decimal text or null | Whenever something changes, at eight places, except one case: your own price set on a line whose product can no longer be priced as it was sold, when the line's stored `base_total_tax_excl` is null |
| `exact_base_unit_tax_incl`, `exact_reference_unit_tax_incl`, `exact_final_unit_tax_incl` | decimal text or null | As the row above. One piece with tax, exact at eight places: before any discount, at the ordinary pricing, and after every discount |
| `discount_percent` | decimal text | As the columns above. The discount in percent, with no padding zero (`"10"`), measured on the three exact figures of a piece: the rate a freshly priced line reads, the cart's among them |
| `tax_rate`, `tax_name` | decimal text, string | When the line is priced again: a new line, or `custom_unit_price_tax_incl` sent on a line whose product can still be priced as it was sold. The rate with no padding zero (`"24"`) and the applied tax's name, `""` for none |
| `id_combination`, `name`, `sku`, `gtin`, `mpn`, `weight` | integer or null, string, string, string, string, decimal text | When the line is priced again and its combination changes, and on every new line: the combination (null for a product with none), the name in every language as JSON text, the codes (`""` for none) and the weight in kilos with no padding zero |
| `id_item`, `id_order` | integer | On a new line only: the product and the order |

| Key of `display` | Type | What it is |
|---|---|---|
| `changed` | boolean | Whether the save would change anything; false where the popup says "Nothing changes." |
| `command` | string | What the save does with your own price: `leave` (`custom_unit_price_tax_incl` not sent), `set` or `clear` (`null` sent) |
| `name` | string | The line's name |
| `quantity` | string | The units |
| `unit_price_tax_incl`, `unit_price_tax_excl` | string | One unit's price, with and without tax |
| `total_price_tax_incl`, `total_price_tax_excl` | string | The line's total, with and without tax |
| `discount_amount_tax_incl`, `discount_percent` | string | The discount on the line, as an amount with tax and in percent, `"10%"` |
| `tax_rate` | string | The tax rate, `"24%"` |
| `custom_unit_price_tax_incl` | string | Your own unit price |
| `manual_discount_percent` | string | The manual discount |
| `manual_discount_scope` | string | "applies to the custom price" or "does not apply to the custom price"; `""` without your own price |

Refused as the add and the change refuse, nothing written: 422 at its field for an `id_item` or a `quantity` missing
or not a quantity ("id_item is required", "quantity is required: a whole number of 1 or more", "quantity must be a whole
number of 1 or more"), for a price field that cannot be read, for another product on a line ("A line's product cannot be
changed; remove the line and add the new product") and for a choice that is not one; 409 with the sentence for a line
the order refuses, a required option missing included; 404 for an order that does not exist or a line of another
order. A preview that failed answers 500, "The preview could not be calculated.".

### Payments

**Record a payment.** `amount` as text in the order's currency and `id_payment_method`, a payment method of the
shop, are needed: a payment without a method, or on an id that is no payment method of the shop, is refused with 422
at `/id_payment_method`. So is an archived payment method, or one in the trash, unless the order itself is on it (see
[The methods of an order's payments and parcels](../services/payments-and-shipments.md#the-methods-of-an-orders-payments-and-parcels)).
Optional: `transaction_status` (for example `pending` or `completed`), `payment_type`,
`transaction_id`, `note`. Left out, `payment_type` is `payment` and `transaction_status` is `pending` (the values are
in the order's payments, above). Both are sent exactly as written there, in small letters: a `payment_type` that is
none of the types, or a `transaction_status` that is none of the six, is refused with 422 at `/payment_type` or
`/transaction_status`.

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
{"errors":[{"title":"Payment #1 is now Completed, not Pending as the request says.","code":409}]}
```

Settling to the state the payment already has answers 200 and changes nothing. `refunded` is refused here (409), and a
`to_status` that is no payment status answers 422 at `/to_status`, with the list of them.

After the payment above was settled, the order read: `payment_status` "partial", `payment_percentage` "50.25",
`balance` 19.80, `total_paid_real` 20.00.

A payment or an authorization settled to `cancelled` or `failed` is asked first of the payment plugin it records,
which may refuse while its provider can still take the money. The answer is then 409 with its reason, and nothing is
written: "Payment #57 was not changed. The plugin Example Pay refused: ...". When the plugin allows the change and has
something to say about it, `meta.warnings` carries its sentence with the code `gateway_notice`. When that plugin is
disabled or not installed the change is made, and `meta.warnings` carries `gateway_not_asked`:

```json
{"meta": {"warnings": [{"code": "gateway_not_asked", "detail": "Payment #57 was changed in the order only. Its payment plugin Example Pay is disabled, so its payment provider was not asked. If the provider can still take the money for this payment, cancel it there.", "pointer": ""}]}}
```

A payment that changed while its plugin was asked is not settled (409): read the order and send the change again. A
settle the order's own rules refuse is answered with that refusal, and the plugin is not asked. See
[A payment's plugin is asked first](../services/orders.md#a-payments-plugin-is-asked-first).

**Refund.** Records money given back against one payment. It does not move money: return the money at the payment
provider first, then record it here. `amount` left out refunds all that is left of the payment. Optional:
`reason`, `id_document`.

```json
{"amount": "5.00", "reason": "Goodwill"}
```

Only a completed payment can be refunded:

```json
{"errors":[{"title":"Payment #1 is not completed (Pending), so there is nothing to refund.","code":422}]}
```

After a refund of 5.00 the order read: `payment_status` "partially_refunded", `total_refunded_real` 5.00, and a
new entry in `payments` with `payment_type` "refund" and `refund_type` "partial".

**Change a payment.** `id_payment_method`, `transaction_id` (the payment provider's reference) and `note`, as the
payment window of the order screen changes them. The order's payment method follows its latest payment that is not
failed or cancelled.

```json
{"id_payment_method": 2, "transaction_id": "PSP-77812", "note": "Paid by card at the counter"}
```

A payment or an authorization its gateway collected keeps its method and its provider's reference, and a payment that
refunds or the provider's reports name keeps its method: such a change is refused with 409 and the reason. The amount
and the state are not changed here; a payment is settled with `settle` and money is returned with `refund`. Any other
field is refused with 422, and so is an `id_payment_method` that is not a payment method of the shop, or that is an
archived one or one in the trash the payment is not on already.

A payment or an authorization that may change its method is asked first of the payment plugin it records, as a settle
to `cancelled` is: a refusal answers 409 with the plugin's reason, and what the plugin says when it allows is in
`meta.warnings` (`gateway_notice`). While that plugin is disabled or not installed the method is changed, and
`meta.warnings` carries `gateway_not_asked`:

```json
{"meta": {"warnings": [{"code": "gateway_not_asked", "detail": "Payment #57 was moved to another payment method in the order only. Its former payment plugin Example Pay is disabled, so its payment provider was not asked. If the provider can still take the money for this payment, cancel it there.", "pointer": ""}]}}
```

A payment that changed while its plugin was asked is not changed (409): read the order and send the change again.

**Remove a payment.** `DELETE` removes a payment that moved no money: one that is pending, failed or cancelled and
was never completed. The answer is 200 with the order as it now stands, and the **History** tab of the order screen
keeps the removal. Refused with 409 and the reason, and nothing is deleted:

- a completed or refunded payment, and one that was completed before its status was changed, recorded by hand or not.
  A completed one is refunded when the money goes back to the customer;
- an authorized payment. When the payment provider holds its money, release the money with the payment's own actions,
  then it can be removed. One recorded by hand is settled to `cancelled` when its money will not come in, and can be
  removed then;
- a refund that was completed, and one that is still open, which keeps its amount set aside until it is completed, or
  set to failed or cancelled;
- a payment or a refund with no status, or with one Alfa Commerce does not know: it is not known whether its money
  moved. Settled to `cancelled` when it did not, it can be removed. A row with no type stays until its type is chosen
  on the order screen;
- a reversal or a chargeback the provider reported, a refund that a reversal names, and a payment that a chargeback, a
  dispute, or a refund that is not failed or cancelled names.

```json
{"errors":[{"title":"Payment #88 was not deleted: the payment provider holds its money. Release the money with the payment's own actions; then the payment can be deleted.","code":409}]}
```

A payment that may be removed is asked first of the payment plugin it records, as a settle to `cancelled` is: a refusal
answers 409 with the plugin's reason, and what the plugin says when it allows is in `meta.warnings`
(`gateway_notice`). While that plugin is disabled or not installed the payment is not removed (409): the answer says
to enable or reinstall the plugin, or to settle the payment to `cancelled`.

#### Send payment link

`POST v1/alfa/orders/:id/payment-link` is the payments panel's **Send payment link**: it e-mails the customer the link
to pay the order online, the confirmation page's Pay now, and nothing on the order changes (see
[Sending the payment link](../services/payments-and-shipments.md#sending-the-payment-link)). It takes no body and asks
Orders: Edit. A link sent, or handed to the mail server with no answer, is written to Joomla's User Actions Log in the
caller's name.

The answer is 200:

```json
{"data": {"type": "orders", "id": "1234", "attributes": {"id": 1234, "outcome": "sent", "recipient": "maria@example.invalid"}},
 "meta": {"message": "The payment link was sent to maria@example.invalid."}}
```

`outcome` is `sent`, or `unknown` when the mail server took the message and did not answer, so it may have been
delivered. `meta.message` is the screen's sentence.

| Answer | When |
|---|---|
| 404 | The order does not exist |
| 409 | The order is not one its customer may pay again: "The payment link was not sent:" and the reason (the shop shows its catalogue only, the order owes nothing, its status is cancelled or completed, a payment is authorised and not captured, a refund or a card dispute is not settled, its payment method cannot be paid again online, it is in the trash) |
| 409 | Sending mail is switched off for the site, or the order has no customer e-mail address, with the screen's sentence |
| 502 | The mail server refused the e-mail: "The payment link was not sent:" and the mail server's words |
| 500 | The shop's own work stopped the e-mail: "The payment link was not sent: the log says why." |

### Shipments

**Add a parcel.** `id_shipment_method`, the parcel's shipping method, is needed: a parcel without one, or on an id that
is no shipping method of the shop, is refused with 422 at `/id_shipment_method`. So is an archived shipping method, or
one in the trash, unless the order itself is on it (see
[The methods of an order's payments and parcels](../services/payments-and-shipments.md#the-methods-of-an-orders-payments-and-parcels)).
Optional: `tracking_number`, `carrier`
(the carrier company's name, read back as `carrier_name`), `status`, `weight`, the charge, and `items`, the order lines
in the parcel with their quantities. `status` is one of `pending` (when left out), `shipped`, `delivered`, `cancelled`,
`on_hold` and `returned`, exactly as written here: another value is refused with 422 at `/status`.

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
empties the parcel, a list replaces them. The parcel and its lines are written together: when the lines cannot be
written, a new parcel is not added, and a changed one keeps all it had. The status `cancelled` cancels the parcel; a
`status` that is none of the parcel's statuses, letter for letter, is refused with 422 at `/status`. A
charge field the body leaves out is the parcel's own, judged with the entry mode and the rates the parcel froze; a
parcel whose charge was split over several rates is split again as it was, by the items' value each part froze, and the
cost or rate the body leaves out is worked out, not kept.

```json
{"status": "shipped", "tracking_number": "TRK-1002"}
```

An `id_shipment_method` that is no shipping method of the shop is refused with 422 at `/id_shipment_method`, and
nothing of the body is written. So is an archived shipping method, or one in the trash, that the parcel is not on
already.

The status `cancelled` and another `id_shipment_method` are asked first of the shipping plugin the parcel records,
which may refuse while the parcel is booked with its carrier. The answer is then 409 with its reason, and nothing of the
body is written: "Shipment #31 was not changed. The plugin Example Courier refused: ...". When that plugin is disabled or
not installed the change is made, and `meta.warnings` carries `carrier_not_asked`, its `pointer` `/status` for the
cancel and `/id_shipment_method` for the move:

```json
{"meta": {"warnings": [{"code": "carrier_not_asked", "detail": "Shipment #31 is cancelled in the order only. Its shipping plugin Example Courier is disabled, so its carrier was not asked. If the parcel is booked, cancel it with the carrier.", "pointer": "/status"}]}}
```

While the same parcel is being booked, cancelled or moved by another request the answer is 409 as well: send the change
again in a moment. See [A parcel's carrier is asked first](../services/orders.md#a-parcels-carrier-is-asked-first).

**Remove a parcel.** `DELETE` removes a parcel that has not left the shop, as the order screen's delete does: its lines
are free again for another parcel, the **History** tab of the order screen keeps the removal, and the answer is 200
with the order as it now stands. The shipping plugin the parcel records is asked first, as above. Its refusal is a 409
with its reason, and so is the delete of a parcel whose plugin is disabled or not installed: set such a parcel to
`cancelled` instead.

A parcel that left (`shipped`, `delivered` or `returned`), whatever its status was changed to since, stays on the order
as its record. The delete answers 409: "Shipment #31 was not deleted: it left the shop, so it stays on the order (its
status now: Shipped). If it was recorded by mistake, set its status to Cancelled." Set the status with the `PATCH` above.
A parcel with no status, or with one Alfa Commerce does not know, is refused too, since it is not known whether it left:
when it did not, set it to `cancelled`, then delete it.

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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The dispute's id |
| `id_payment` | integer | The payment disputed |
| `state` | string | `inquiry`, `open` (a chargeback), `under_review`, `won`, `lost` or `closed` |
| `outcome` | string or null | `won` or `lost`, the bank's last decision; null when none was made, or a record by hand was closed in error |
| `stage` | integer | The round; see above |
| `source` | string | Who made the record: `staff` (by hand), `provider` (a payment plugin, from its provider) or `migrated` (from an older chargeback row) |
| `amount` | decimal text or null | The disputed amount in the order's currency; see above |
| `currency` | string or null | The order's currency code |
| `stated_amount`, `stated_currency` | decimal text, string | The amount and its ISO currency code as the bank or the provider stated them |
| `reason` | string | The reason; the values are those of **Record** above |
| `reason_text` | string | The reason in words |
| `reference` | string or null | The provider's dispute id |
| `provider_link` | string | The address of the case at the provider; `""` for none |
| `evidence_due_by`, `evidence_sent_at` | date text or null | When the evidence is due, and when it was sent, UTC |
| `fee`, `fee_returned` | decimal text or null | The dispute's fee, and what of it was given back |
| `fee_currency` | string or null | The fee's currency code |
| `waits_for` | string or null | What staff must decide before the record books money: `same_payment` (whether it is the dispute recorded by hand for the same payment) or `amount_unknown` (its amount in the order's currency); null for nothing |
| `booked` | decimal text or null | What its rows book, net, in the order's currency; null for an order that names no currency |
| `created`, `modified` | date text | When the record was made and last changed, UTC |
| `decided_at` | date text or null | When the last outcome was given, UTC |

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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The coupon's id on the order, what Remove and `replaces` take |
| `id_cart_rule` | integer | The cart rule |
| `code` | string | The code, as the rule holds it |
| `name` | string | The rule's name, frozen on the order |
| `discount_class` | string | `product` (it reduces products), `order` (it reduces the order) or `shipping` (it reduces the shipping) |
| `free_shipping` | boolean | Whether the rule ships the order free |
| `value_tax_incl`, `value_tax_excl` | money | What it takes off, with and without tax |

**The documents issued before a code was added or removed.** They are corrected with a [Correction](#correction), by
the rules of [Discounts, line by line](../services/documents.md#discounts-line-by-line):

- **A code added.** While goods of the order are still to be invoiced, the correction proposes no credit note for it:
  the discount still due goes on the invoice of the remaining goods. Once every line is fully invoiced, the correction
  proposes a credit note (`direction` `negative`) that grants what the order gives of the code and no document gives
  yet. It is made against the sales document `filter[source]` names, for no more than that document has left to
  credit.
- **A code removed.** The documents state a discount the order no longer gives. The correction proposes another sales
  document (`direction` `positive`), of the same type as the order's sales documents, that takes back what they gave
  of the code.
- When both are due, the credit note is proposed first, and the other sales document once it is issued.
- A change no amount can correct is not proposed: once any goods of the order were credited, the discount's share of
  the goods kept is stored nowhere (`goods_credited`); and a discount kept as one figure whose tax no longer matches the
  documents' (`tax_changed`). Such a discount alone answers `reason` `discount_not_additive`, and `sentence` names each
  discount with its cause, `"WELCOME10 (goods_credited)"`. Beside other changes it is left out of the proposal.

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

A status the order may not enter answers 409, and the order stays as it was. The answer names the two statuses and says
why, in the language of the API's messages, with what to do:

```json
{"errors":[{"title":"Order #7 was not moved from Pending to Shipped: the status \"Shipped\" requires payment, and 40,00 € is still due. Record the payment, or choose another status.","code":409}]}
```

It says so too when the status is not published, when a line of the order has a product that does not track stock now
and the status would set stock aside for it, and when someone else is changing the order at that moment ("order #7 is
being changed by someone else at this moment; try again"). Where there is nothing more to tell it says "the reason is in
the orders log". An order that someone else moved to the same status in the meantime is answered 200, as it stands.

Moving an order to a cancelled status cancels none of its parcels and asks no carrier. When a carrier may still hold
some of them, the answer names them in `meta.warnings` with the code `shipments_left_open` and the `pointer`
`/id_order_status`: the parcels that left the shop and are neither delivered nor returned (`shipped`), and the ones
still in the shop (`pending` or `on_hold`) that have a tracking number. A move from one cancelled status to another
carries no such warning.

```json
{"meta": {"warnings": [{"code": "shipments_left_open", "detail": "One shipment of order #1204 was not cancelled with the order, and no carrier was asked: shipment #31 (Shipped, tracking number TRK-1002). If the parcel is with a carrier, cancel it there, or set the shipment to Cancelled, which asks its shipping plugin.", "pointer": "/id_order_status"}]}}
```

Set such a parcel to `cancelled` with its own `PATCH`, which asks its shipping plugin first (see
[Shipments](#shipments)).

#### Send the status e-mail again

`POST v1/alfa/orders/:id/status-email` is the **Status e-mail** card's **Send the status e-mail again**: it sends the
e-mail of the order's current status again, with the order's lines, totals, payments and parcels as they stand now,
to the customer and to the staff the status tells. It asks Orders: Edit. The body is optional: `note`, a note to the
customer of this send, put into the e-mail after its opening text and kept on the order's `history` as a
`status_email_again` entry (plain text). A request without a body sends no note.

```json
{"note": "Your parcel leaves today."}
```

The e-mail is sent by a task of the shop's background work, as a status change's is (see
[Background work](../architecture/background-work.md)). The answer is 201, with `Location` naming that task
(`v1/alfa/tasks/:id`, see [Tasks](./documents-and-tasks.md#tasks)):

```json
{"data": {"type": "orders", "id": "1234", "attributes": {
  "id": 1234, "task_id": 5521, "state": "done", "failure": null, "status": "Shipped", "recipient": "maria@example.invalid"}},
 "meta": {"message": "The e-mail for the status Shipped was sent again to maria@example.invalid."}}
```

| Key | What it is |
|---|---|
| `task_id` | The task that sends the e-mail |
| `state` | Where the task stands when the answer is written: `done` (sent), `failed` or `held` (not sent: staff decide on the **Background** screen), or another state of the task, such as `pending` while it waits to run (the order's history shows the outcome) |
| `failure` | Why it was not sent, null otherwise |
| `status` | The status's name |
| `recipient` | The customer's address, `""` when the order has none |

An order without a customer e-mail address is still sent to the staff the status tells, and `meta.warnings` carries
`no_address` ("The order has no customer e-mail address, so its status e-mail cannot be sent."). A body that is not a
JSON object is refused with 422 ("Send a JSON object, `{"note": "Your parcel leaves today."}`. Nothing was saved."), a
`note` that is not text or null with 422 at `/note`; another key is left out and named in `meta.warnings`
(`not_a_field`). An order that does not exist, or has no status, answers 404. An e-mail the mail server refuses is not
an error of the route: the answer is 201, with the reason in `failure`. When the shop's own work fails the answer is
500, "This could not be finished, and part of it may have been done. The log says why. Check what stands before you try
again.".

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
than the shop's. An order whose customer's account was deleted is refused with 409 too: "The customer's account was
deleted; its credit account is kept for the books and takes no new entries." (see
[When a customer's account is deleted](../services/customer-account.md#when-a-customers-account-is-deleted)). A payment
that failed answers 500, "The order was not paid from the customer's credit. The reason is in the customer credit log.
Look at the order's payments and the customer's credit before you try again.".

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
`already_paid_in`, `waits` (the note's row in the Documents panel offers the pay-in again, see
[Pay in a credit note](#pay-in-a-credit-note)) or `refused`, with `reason`. The credit note is issued whichever it is.

A credit sent to the customer's credit account on an order without an account is refused before it is numbered, with
409: on a guest's order "Customer credit cannot receive this note: the order was placed without a customer account, so
it has no credit account.", on an order whose customer's account was deleted "Customer credit cannot receive this note:
the customer's account was deleted; its credit account is kept for the books and takes no new entries."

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
in the words the form shows: what was not done, why, and what to do (see
[What it refuses](../services/documents.md#what-it-refuses)). They name the document type, the order's charges and the
buyer's fields as the form does:

```json
{"errors":[{"title":"A document of the type Invoice needs more of the buyer's details. Missing: Tax/VAT number. Nothing was issued or changed. Enter what is missing, then try again.","code":409}]}
```

So does what a plugin that is asked before the issue refuses, in its words (see
[onDocumentBeforeIssue](../events/document-events.md#ondocumentbeforeissue)). A shop whose documents are issued by an
external system (Options, Sales Documents) answers 409 ("Documents are issued by your external system (see Options >
Sales Documents).").

An issue that failed answers 500, its reason in the documents log. Read the order's documents before you repeat the
request:

| What failed | The sentence |
|---|---|
| The database | "A database error stopped this. Check the order's documents before you try again. The detail is in the documents log." |
| Something that gave no reason | "This stopped without a reason. Check the order's documents before you try again. Where it stopped is in the documents log." |
| Anything else | "This could not be finished, and part of it may have been done. The log says why. Check what stands before you try again." |

### Pay in a credit note

`POST v1/alfa/orders/:id/documents/:documentId/pay-in` is **Pay in the customer credit** on the Documents panel, on
the row of a credit note that waits for its pay-in: a note issued to the customer's credit account whose pay-in did
not land when it was issued (`meta.credit_pay_in` `waits`, above). It pays the note into the customer's credit
account, as the issue would have, and asks **Orders: Edit** and **Sales Documents: Create**. It takes no body.

The answer is 200 with the order, `meta.credit_pay_in` and `meta.message`, the screen's sentence:

```json
{"meta": {"credit_pay_in": {"state": "paid_in", "balance_after": "25.5"},
          "message": "12,50 € added to the customer's credit account; new balance 25,50 €."}}
```

`state` is `paid_in`, with `balance_after`, what the account holds after it, or `already_paid_in`: the note's credit
is already in the account or was refunded, nothing more is added, and `balance_after` is null.

| Answer | When |
|---|---|
| 404 | The order does not exist |
| 409 | The document is not a credit note of this order issued to customer credit: "Nothing was paid in: this is not a credit note of this order that was issued to customer credit. ..." |
| 409 | The pay-in did not land and the note still waits for it: "The customer credit was NOT paid in:" and the reason; the note keeps waiting, and the request can be sent again once the reason is resolved |
| 409 | The note no longer stands (voided, or gone): "Customer credit cannot receive this note:" and the reason |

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
| `reason`, `sentence` | When it is not available, why: the code, for a program, and the window's sentence with its detail after it, in words (below). `no_drift` is an order its documents match ("This order is reconciled: its active documents cover exactly what it currently holds, so there is nothing to correct."); the others name a missing or disabled document type or series, a document with nothing left to credit, or a difference no amount expresses, such as a tax rate that changed (`semantic_mismatch`). |

The detail names what the sentence is about, as the window does: the permissions ("Permissions needed: Orders: Edit,
Sales Documents: Create."), the document type that has no series ("Document type: Invoice."), what differs ("They differ
in: Tax rate."), the buyer's details that are missing ("Missing: Tax/VAT number.") or the documents. What the issuer
itself refuses (`issuer_refused`) is said in its own sentences alone.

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
that is not a whole number, and any other key. The issuer's refusals and an external issuer answer 409, and a failure
500, as for [Issue Document](#issue-document).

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
that is not an object (`/fields`). The plugin's refusal answers 422 with its sentence ("The action was not done: a
plugin refused it and gave no reason." when it gives none); a key already used answers 422 with "This action was not run
again: it had already been submitted, or it was not started from its button. ...". A payment or a parcel that records no
method type has no plugin to act on it and answers 409. A payment or parcel of another order answers 404. An action that
asks more than Orders: Edit, such as a refund report form, which also asks the permission to resolve refunds, is refused
with 403 to a caller without it.

An error the plugin throws while it runs the action answers 500, "This could not be finished, and part of it may have
been done. The log says why. Check what stands before you try again.", and so does an action that was not done because
its payment or its parcel could not be written. The payment provider or the carrier may have done its part already.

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

**One record holds also:** `name_customer`, `customer_can_cancel`, `admin_recipient_ids`, the Documents tab's
`issues_doc_rules`, `issues_delivery_note`, `requires_paid`, `allow_unpaid_exception`, `documents_require_paid`,
`attach_document_pdf` and `grants_downloads`, the Emails tab's `email_layout_customer`, `email_positions_customer`,
`email_layout_admin` and `email_positions_admin`, and with `include=translations` its `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The status's id |
| `name` | string | The name staff read, in the request's language |
| `name_customer` | string or null | One record only. The name the customer reads, in the request's language; where it is empty, customers read `name` |
| `color`, `bg_color` | string | **Color** and **Background Color** of the status's badge, as CSS colours; the form starts on `"rgba(0, 0, 0, 1)"` and `"rgba(214, 214, 214, 1)"` |
| `stock_operation` | integer | **Stock Operation**: 0 **Remove from stock** (the order's goods are taken from stock), 1 **Keep in stock** (they stay on the shelf, set aside for the order); 0 when a create leaves it out. A cancellation status holds nothing back whatever it says. See [StockPolicy](../services/orders.md#stockpolicy). |
| `is_initial` | integer | **Initial status**, 1 or 0: the status new orders start in. One status holds it: writing 1 takes it from the one that had it. |
| `is_cancelled` | integer | **Cancellation status**, 1 or 0: one of the statuses of a cancelled order (Cancelled, Refunded, and the like), read by the release of the order's stock and by the refund rules |
| `is_completed` | integer | **Completed status**, 1 or 0: one of the statuses of an order that ended well (Delivered, and the like) |
| `is_customer_cancel` | integer | The **Customer cancel status** role, 1 or 0; see above |
| `customer_can_cancel` | integer | One record only. **Customers may cancel**, 1 or 0; see above |
| `notify_customer` | integer | **Notify customer**, 1 or 0; see below |
| `notifies_staff` | integer | 1 when one of the status's administrator recipients may receive mail; see below. Read, never written. |
| `admin_recipient_ids` | list of integers | One record only. **Admin recipients**: the Joomla user ids the status's staff e-mail goes to |
| `issues_doc_rules` | list of objects | One record only. **Issue sales document**: the rules, below; `[]` for none |
| `issues_delivery_note` | integer | One record only. **Issue delivery note**, 1 or 0: a delivery note is issued when an order enters the status |
| `requires_paid` | integer | One record only. **Requires payment**, 1 or 0: an order that still owes money cannot enter the status |
| `allow_unpaid_exception` | integer | One record only. **Allow unpaid exception**, 1 or 0: with `requires_paid`, an unpaid order enters all the same, and the change is recorded on the order's timeline as an unpaid exception |
| `documents_require_paid` | integer | One record only. **Documents require payment**, 1 or 0: the documents of `issues_doc_rules` are issued only for an order fully paid; otherwise the issue is skipped and logged, and the status changes all the same |
| `attach_document_pdf` | integer | One record only. **Attach document PDF to email**, 1 or 0: the issued documents' PDFs go with the status's e-mail |
| `grants_downloads` | integer | One record only. **Grants downloads**, 1 or 0: an order that enters the status gets its downloads. A completed status gives none without it. |
| `email_layout_customer`, `email_layout_admin` | string | One record only. **Customer email layout** and **Admin email layout**: the layout of the customer's and of the staff's e-mail, `"emails.order.default"` (see [Order e-mails](../architecture/order-emails.md#layouts-and-how-a-template-changes-them)) |
| `email_positions_customer`, `email_positions_admin` | object | One record only. The texts of the customer's and of the staff's e-mail in each content language, below |
| `ordering` | integer | The status's place in the list |
| `state` | integer | 1 published, 0 unpublished, 2 archived, -2 in the trash |
| `translations` | object | One record only, with `include=translations`: `name` and `name_customer` in each content language, `{"en_gb": {"name": "Packed", "name_customer": "Being prepared"}}` |

**Each of `issues_doc_rules`.** The rows are read from the top for an order that enters the status, and the first
row whose groups match the order's customer decides the document; no rows, or no row that matches, issues no sales
document:

| Field | Type | What it is |
|---|---|---|
| `usergroups` | list | The ids of the Joomla user groups the row is for, as written; `[]` for every customer |
| `series` | string or integer | The numbering series of the document: a series's id, or a sales document type's alias for that type's default series, `"core.invoice"` |

**`email_positions_customer` and `email_positions_admin`.** An object of content language (`en_gb`) to that
language's texts: `subject`, one entry for each position of the layout (`header`, `intro`, `outro`, `legal` in the
shipped layout), and the show or hide setting of each block, `_show_<block>`, `"1"` or `"0"`. Every value is a string.
A language with no texts is left out.

```json
{"email_positions_customer": {"en_gb": {"subject": "Your order {order_number} is on its way",
                                         "intro": "<p>Good news.</p>"}}}
```

A create or a `PATCH` writes them in the same shape. A language sent is laid over its stored texts, so a part left out
keeps its text, and a language left out is not touched. A language must be a content language of the shop, each
part's name letters, digits, `_` and `-`, and each text a string; anything else is refused with 422, naming the
place, and nothing is saved. See [Order e-mails](../architecture/order-emails.md#where-the-texts-are-stored) for the
positions, blocks and tokens.

`notify_customer` 1 mails the customer when an order enters the status; `notifies_staff` 1 means one of its
administrator recipients (`admin_recipient_ids`, set on the status's e-mail settings or with a `PATCH` of
`admin_recipient_ids`) may receive mail. A fresh installation mails nobody until a status says so.

A status can issue sales documents when an order reaches it: a create or a `PATCH` of the status sends
`issues_doc_rules`, with or without `issues_delivery_note`:

```json
{
  "issues_doc_rules": [{"usergroups": [], "series": "core.invoice"}]
}
```

An order status is deleted only while it is in the trash, as in the administrator. Move it to the trash first with a
`PATCH` of `state` -2, then delete it; a status in any other state answers 409 and nothing is deleted. A status that
orders are in is refused with 409 and the reason. The last status that holds the Initial, Cancellation or Completed
role, and the last published one, are kept for good: their `DELETE` answers 409 with the role's rule in any state, and
the last published one cannot be moved to the trash either. The Customer cancel status role has no such guard: its
holder may give it up, be unpublished or be deleted, and then customers cannot cancel.

### Preview email and Send test

The order status form's **Preview email** and **Send test** over the API (see
[Preview and Send test](../architecture/order-emails.md#preview-and-send-test)). Both ask **Order Statuses: Edit** and
**Orders: View**, as the buttons do, and a status that does not exist answers 404.

| Method and address | What it does |
|---|---|
| `GET v1/alfa/orderstatuses/:id/email-preview` | Draws the status's e-mail, nothing sent |
| `POST v1/alfa/orderstatuses/:id/test-email` | Sends the status's e-mail for one order to one address |

**Preview email.** `recipient` is `customer` (the default) or `admin`, the staff's e-mail; `lang` a content language
of the shop, `en-GB` or `en_gb`, the request's language when left out. The e-mail is filled from the newest order that
has lines, or the newest order, or a made-up order on a shop without one.

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/orderstatuses/3/email-preview?recipient=customer&lang=en-GB"
```

The answer is 200, shortened:

```json
{"data": {"type": "orderstatuses", "id": "3", "attributes": {
  "id": 3, "recipient": "customer", "language": "en-GB", "html": "<!DOCTYPE html>..."}}}
```

`language` is the language's Joomla tag, and `html` the whole e-mail. Another `recipient` answers 400 ("recipient:
send customer or admin. Nothing was read."), and so does a language the shop does not have ("lang: send a content
language of the shop (en-GB, ...). Nothing was read.").

**Send test.** `order_id` (the order whose data fills the e-mail) and `destination` (the address) are needed;
`recipient` and `lang` as for the preview. The e-mail goes to that one address, its subject led by `[TEST]`, whatever
**Notify customer** says; it creates no task and writes nothing on the order's history.

```json
{"order_id": 12, "destination": "test@example.invalid", "recipient": "customer", "lang": "en-GB"}
```

The answer is 200:

```json
{"data": {"type": "orderstatuses", "id": "3", "attributes": {
  "id": 3, "order_id": 12, "recipient": "customer", "language": "en-GB", "destination": "test@example.invalid"}},
 "meta": {"message": "Sent to test@example.invalid. Check the inbox (and spam folder) to verify how it renders in your email client."}}
```

| Answer | When |
|---|---|
| 404 | The status does not exist |
| 409 | Joomla's mail is switched off (Joomla's sentence) |
| 422 | At its pointer: a `recipient` that is not `customer` or `admin`, or whose e-mail has no texts in that language ("This recipient variant has no positions filled in for the chosen language."), a language the shop does not have, an `order_id` that is not a positive whole number sent as a JSON number, no `destination` or one that is not an address ("Please provide a valid destination email address."), an order that does not exist ("Order #12 was not found."), a body that is not a JSON object. A key the route does not take is left out and named in `meta.warnings` (`not_a_field`). |
| 502 | The mail server refused the e-mail: "Could not send the test" and the mail server's words |
| 500 | The shop's own work stopped the e-mail: "Could not send the test: the log says why." |
