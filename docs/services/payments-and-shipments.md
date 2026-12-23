---
sidebar_position: 4
title: Payments and shipments
description: The two ledgers that write an order's payments and parcels, what they guarantee, which base class method a plugin uses for each task, and the rules of payment and shipping methods, from a parcel's shipping tax to the methods a product ships with.
---

# Payments and shipments

<AlfaVersion verified="3.0.0" />

An order's payments and its parcels are each written by one class, called a **ledger**. A plugin never calls a
ledger. It calls methods of the base class it extends, and the base class calls the ledger for it.

This page says what the ledgers guarantee and points to the method for each task. The methods themselves are
documented on [Payment plugins](../plugins/payment-plugins.md) and [Shipping plugins](../plugins/shipment-plugins.md).
The page then follows the rules of the methods themselves: paying an order again, a payment method's fee, a parcel's
shipping tax, the categories and the products a shipping method serves, deleting or unpublishing a shipping method,
the methods an order's payments and parcels may be on, and what a method's scope keeps.

## What it does

| Ledger | What it writes | The door for a plugin |
|---|---|---|
| `PaymentLedger` (`administrator/src/Service/Order/PaymentLedger.php`) | Payments, refunds, authorizations, reversals and chargebacks of an order (table `#__alfa_order_payments`) | The payment base class, `PaymentsPlugin` |
| `ShipmentLedger` (`administrator/src/Service/Order/ShipmentLedger.php`) | The parcels of an order and the order lines in each (table `#__alfa_order_shipments`) | The shipping base class, `ShipmentsPlugin` |

Both ledgers are **core's own**. Alfa's order screen and the REST API call them. No plugin that ships with Alfa
does.

:::warning The rule
The comment at the top of `PaymentsPlugin` states it: the base class is the supported payment API. A gateway never
calls `PaymentLedger` and never reads or writes `#__alfa_order_payments` itself. If the base class lacks something
you need, that is a request to Alfa Commerce, not a reason to query the table.

The same rule holds for shipping plugins and `ShipmentLedger`, as the comment above the parcel builders in
`ShipmentsPlugin` states: a carrier writes its parcels through `shipment()`, `shipmentUpdate()`, `deleteShipment()`
and `assignShipmentItems()`, which name it as the writer. A direct `ShipmentLedger` call names no writer and skips that
check: it is core's own path, not a plugin's.
:::

## When it is used

Every time a payment or a parcel is created, changed or deleted: by a plugin at placement, by a provider's or a
carrier's callback, by staff on the order screen.

## What a ledger guarantees

| Guarantee | In plain words |
|---|---|
| **One place writes** | Every payment row and every parcel row goes through its ledger, so the same checks run and the same entry is written to the order's History, whoever asked. |
| **The plugin of record** | A row created through a base class records the plugin that wrote it. Later changes, deletes and line assignments made through a base class work only on a row recorded as that plugin's. See [The plugin of record](../plugins/overview.md#the-plugin-of-record). |
| **A row is settled once** | A change can be made conditional on the row's current status. Of two requests that confirm the same payment or the same delivery, exactly one writes. |
| **Money stays inside the order** | A refund cannot exceed what the order can still give back, or what is left on the payment it refunds. A payment cannot take the order past its total, counting what the shop still holds, so money a customer's bank took back, or a part refunded, is owed again and may be paid again. A refusal is told to staff in plain words, never to the shopper. |
| **Status automation** | When a change gives a payment or a parcel a new status, and the method's settings name an order status for it (`status_on_<status>`), Alfa moves the order. The move is recorded in the same save as the row and carried out after that save is final. A new row never moves the order. |
| **What happened stays** | A payment that was completed or is authorized, a refund that was completed or is still open, a reversal, a chargeback, a disputed payment and a parcel that left the shop are not deleted from their order, whoever asks: staff, the REST API or the row's own plugin. A row stays with the order it was recorded on. Such an order is not deleted either. See [Deleting an order, or cancelling it](./orders.md#deleting-an-order-or-cancelling-it). |
| **The refund block** | While a provider's report of a refund that the books do not hold is open on an order, no new refund may start on it. Staff resolve the report first. |
| **A parcel's charge is consistent** | A taxed shipping charge must name its tax rate. A charge split over several rates keeps its part at each rate, and the parts add up to the charge. Shipping is charged once per order. A cancelled or returned parcel does not count in the order's total. See [A parcel's shipping tax](#a-parcels-shipping-tax). |

How the order moves is described on [Orders](./orders.md#transition).

## What you must provide

Extend the base class of your plugin type and call its methods. Nothing else.

### I want to, for a payment plugin

| I want to | Use | Documented at |
|---|---|---|
| Know how much to charge | `amountToCollect($order)` | [The verbs](../plugins/payment-plugin-money.md#the-verbs) |
| Record a new payment attempt | `payment($order)->pending()->save()` | [Recording and settling a payment](../plugins/payment-plugin-money.md#recording-and-settling-a-payment) |
| Change a payment row | `paymentUpdate($paymentId)` and the builder | [Recording and settling a payment](../plugins/payment-plugin-money.md#recording-and-settling-a-payment) |
| Mark a payment paid when the provider confirms, once | `paymentUpdate($id)->expectStatus(...)->completed()` written with `settleAttempt()` | [The verbs](../plugins/payment-plugin-money.md#the-verbs), [Callbacks arrive twice](../plugins/payment-plugin-money.md#callbacks-arrive-twice) |
| Close an attempt nobody will pay | `supersedeAttemptVerdict($paymentId, $reason, $expectedReference)` | [The verbs](../plugins/payment-plugin-money.md#the-verbs) |
| Find my own rows on an order | `gatewayPayments()`, `latestPendingPayment()`, `gatewayPaymentByReference()` | [Reading](../plugins/payment-plugin-money.md#reading) |
| Know whether the order is settled | `orderBalance($orderId)` | [Reading](../plugins/payment-plugin-money.md#reading) |
| Know what may still be refunded | `refundableNow()`, `refundableRemainder()`, `refundFormMaximum()` | [Before the refund](../plugins/payment-plugin-money.md#before-the-refund-what-may-be-refunded) |
| Refund when my method has no provider | `refundPayment($paymentId, $amount, $options)` | [A refund with no provider](../plugins/payment-plugin-money.md#a-refund-with-no-provider) |
| Refund through a provider | `reserveRefund()`, then `settleRefund()`, `holdRefund()` or `releaseRefund()` | [A refund through a provider](../plugins/payment-plugin-money.md#a-refund-through-a-provider) |
| Tell Alfa about a refund made outside the shop | `unbookedProviderRefunds($paymentId)` | [Telling Alfa about refunds it does not hold](../plugins/payment-plugin-money.md#telling-alfa-about-refunds-it-does-not-hold) |
| Tell Alfa a card dispute's state | `dispute($paymentId, $providerDisputeId)`, its state and facts, then `save()`; answer the provider with the verdict's `providerStatus()` | [Card disputes](../plugins/payment-plugin-disputes.md) |
| Record a refund that did not stand | `recordReversal()` | [The verbs](../plugins/payment-plugin-money.md#the-verbs) |
| Move the order when a payment changes | Nothing in code. The method's settings `status_on_<status>` do it. | [The order's status](../plugins/payment-plugin-money.md#the-orders-status) |
| Move the order at a moment the settings cannot express | `orderTransition($orderId)->to($statusId)->save()` | [The verbs](../plugins/payment-plugin-money.md#the-verbs) |

### I want to, for a shipping plugin

| I want to | Use | Documented at |
|---|---|---|
| Record a new parcel | `shipment($order)->pending()->withAllItems()->cost(...)->save()` | [Starting a write](../plugins/shipment-plugins.md#starting-a-write), [What you chain on the builder](../plugins/shipment-plugins.md#what-you-chain-on-the-builder) |
| Change a parcel: status, tracking number, carrier | `shipmentUpdate($shipmentId)` and the builder | [Tracking and status](../plugins/shipment-plugins.md#tracking-and-status) |
| Change a parcel when the carrier confirms, once | `settleAttempt($write, $orderId, $expected, $reference)` | [Tracking and status](../plugins/shipment-plugins.md#tracking-and-status) |
| Split an order over several parcels | `withItems([...])`, `assignShipmentItems()` | [Lines and several parcels](../plugins/shipment-plugins.md#lines-and-several-parcels) |
| Keep my own facts on a parcel | `pluginData([...])` on the builder | [Facts of your own on a parcel](../plugins/shipment-plugins.md#facts-of-your-own-on-a-parcel) |
| Read or delete a parcel | `getShipment()`, `getShipmentsByOrder()`, `deleteShipment()` | [Lines and several parcels](../plugins/shipment-plugins.md#lines-and-several-parcels) |
| Know what a save checks | | [What save() guarantees and what it refuses](../plugins/shipment-plugins.md#what-save-guarantees-and-what-it-refuses) |
| Move the order when a parcel is delivered | Nothing in code. The method's settings `status_on_<status>` do it. | [A parcel's status can move the order](../plugins/shipment-plugins.md#a-parcels-status-can-move-the-order) |

## What happens next

The ledger checks the write, saves the row with its entry in the order's History, and records any move of the order
as [background work](../reference/glossary.md#background-work). After the save is final, the order moves, and the
move's own follow-up work runs: stock, documents, the status e-mail, `onOrderStatusChange`.

### Paying an order again

A payment that failed, that the buyer cancelled at the provider, or that the shop released leaves the order owing
money. While it does, the order's confirmation page, its page in the customer's account and the customer's order
e-mail show **Pay now**, and staff can e-mail the same link from the order screen (below). The link carries
the order's id, its payment token (`PaymentToken`, an HMAC of the order id keyed with the order's secret; the secret
itself never travels) and the order's language, and opens the existing payment step of the same order, in that
language: nothing is placed again, so there is no second order, stock movement or order e-mail. For an order of a
customer account, the customer logs in first.

Pay now is offered, and the link works, only while all of this holds; it is checked on every use of the link, under the
order's lock, and again just before the provider is asked:

| The order | Otherwise the buyer reads |
|---|---|
| is there and not in the trash | "This payment link is not valid." |
| is in a shop that sells online (**Options**, **Cart**, **Online sales** is not **Catalogue only**) | "This shop shows its catalogue only. Products cannot be ordered online." (403) |
| still owes money | "This order has nothing left to pay." |
| is neither in the cancelled nor in the completed family of statuses | "This order can no longer be paid." |
| holds no payment authorised at a provider | "A payment of this order is still being processed. Please check again later." |
| has no refund that is not settled and no dispute the bank has not decided | "This order cannot be paid while a refund of it is in progress or a card dispute of it is not decided." |
| has a published payment method whose gateway is available and declares that it opens a new payment for an existing order (`supportsPayAgain()`; core's Standard method does not) | "This order cannot be paid online. Please contact the shop." |

In code, whether a refund is not settled or a dispute not decided is one question:
`PaymentLedger::returnOpen(int $orderId): bool`.

The buyer who has just placed the order, or whom a payment provider sends back to the shop, reaches the payment step
without this link. Of the conditions above, three hold for them too, the second in part, and no provider is asked
when one does not:

- An order in the trash is not paid: they read "This order can no longer be paid."
- An order a person cancelled is not paid either, and they read the same sentence: staff, on the order screen or over
  the REST API, or the customer from their account. An order that plugins alone put in a cancelled status stays open:
  a payment that failed may have moved the order there through its method's settings, and its buyer tries again from
  the same page. In code: `Transition::cancelledByPluginsAlone()` (see [Transition](./orders.md#transition)).
- While the order owes money and a refund of it is not settled or a dispute not decided, no new payment is opened,
  and they read the sentence of that condition.

The others are the link's alone: a first visit pays by any method.

A buyer who is turned away at this step reads the reason on the order's page and, after it, what to do if they have
just paid: "If you have just paid for this order, please contact us and give order number 1204." The buyer who came
by the Pay now link reads the reason alone. The address a provider sends a buyer who paid to adds the same sentence
when the order's page will not show the order, as for one in the trash: that page says only that the order can no
longer be displayed.

A payment the provider had already taken can still come in on such an order. It is recorded, the order stays
cancelled or in the trash, and staff are told (see [Notifications](./notifications.md#what-alfa-commerce-tells-you)).

The link leads to the order's gateway of record, whose process view opens a new attempt for what is owed (the contract
is on [Payment plugins](../plugins/payment-plugins.md#paying-an-order-again)).

### Sending the payment link

On the order screen of an order that may be paid again (the conditions above), the payments panel shows **Payment
link** with the customer's address and a **Send payment link** button. It needs the Orders permission Edit. The button
e-mails the customer Pay now, the same link as the confirmation page's; staff never pay for the customer, and nothing
on the order changes.

The message is the order e-mail's layout (the one every order e-mail reads, and the administrator template's override
of it) with the Pay now block, the order's lines, totals and payments. Its subject and its opening are its own, in the
order's language: `COM_ALFA_ORDEREMAIL_PAYLINK_SUBJECT` (`Pay for your order {order_number}`) and
`COM_ALFA_ORDEREMAIL_PAYLINK_INTRO`; a shop changes them with Joomla's language overrides (Administrator). The other
positions of the layout keep their default texts. It goes to the customer alone, at once, not as a task; it carries no
download link.

The press is checked again on the server: an order that may no longer be paid, an operator without Orders: Edit, or a
request without the form token sends nothing. What the operator reads:

| Outcome | The message |
|---|---|
| Sent | "The payment link was sent to (address)." |
| Handed to the mail server with no answer | "The payment link was handed to the mail server for (address), which did not answer: it may have been delivered." |
| Mail switched off for the site | "The payment link was not sent: sending mail is switched off for the site (Global Configuration, Send Mail: No)." |
| The order names no customer address | "The payment link was not sent: the order has no customer e-mail address." |
| The mail could not be sent | "The payment link was not sent:" and the reason |
| The shop shows its catalogue only | "The payment link was not sent: the shop shows its catalogue only (Options, Cart, Online sales), so no order can be paid online." |
| The order may no longer be paid | "The payment link was not sent:" and the reason (the order owes nothing, its status is cancelled or completed, a payment is authorised, a refund is not settled (said for an undecided dispute too), its payment method cannot be paid again online, it is in the trash) |

A sent link, and one handed over with no answer, is written to Joomla's User Actions Log under Alfa Commerce: who sent
it, the order and the address.

## A payment method's fee

A payment method can charge a fee, such as a cash on delivery fee. Its **Fee** tab (and the REST resource
`v1/alfa/paymentmethods`) holds four settings:

| Setting | What it means |
|---|---|
| Fixed fee (`fee_amount`) | An amount in the order's currency. `0` for none. |
| Fee percentage (`fee_percent`) | A percentage of the order total before the fee: the goods after their discounts, the shipping after its rules and the other charges. `0` for none, at most 100. |
| Fee entered (`fee_entry_mode`) | Tax included (the customer pays the figures with the tax inside; the percentage is taken of the total with tax) or tax excluded (the tax is added on top; the percentage is taken of the total without tax). Tax included by default; a method with no fee needs none. |
| Fee taxes (`fee_taxes`) | The tax rules the fee is taxed with. Each rule's places, user groups and dates decide whether it applies, at the delivery destination, as for a shipping method's taxes. None: the fee is untaxed. |

The fee is the fixed amount plus the percentage, the percentage rounded once to the currency's decimals. It is
worked out like a shipping method's price: read through the entry mode and taxed with the rules, so its net, its tax
and its gross are exact and add up. Fixed 2.00 with tax included at 24% is 1.61 + 0.39; 3% of a total of 25.00
without tax, plus 1.50, entered without tax at 24%, is 2.25 + 0.54 = 2.79.

Where the fee appears:

- **Before the choice.** The checkout's payment list and the order builder print each method's fee beside its name
  ("Fee: 2,00 €"), the figure the totals would carry.
- **In the totals.** The chosen method's fee is its own line, "Payment fee (method name)", after the plugins' charges.
  It is a charge like theirs (code `payment_fee`; see [How the cart is added up](./cart-and-checkout.md#how-the-cart-is-added-up)),
  so the shopper pays it and the gateway is asked for a total that includes it.
- **On the order.** Placement totals the order with the fee of the method the submission names and freezes it in
  `#__alfa_order_contributions`. A later change of the order's lines by staff does not work it out again.
- **On the documents**, as the order's other charges: its own line at its rate. **In the e-mails** it is counted in
  the order's "Fees" row, the sum of its charges.
- **In the REST API**, in the order's `contributions` with its code, amounts, tax and rate. See
  [Orders](../api/orders.md).

An order with nothing to pay before the fee is charged none, so a free order or a request for an offer stays free.
Orders made without the cart (a renewal, an order created over the REST API in one call) carry no fee: they state
their amounts themselves.

## The Standard shipping method's price rows

The **Standard** shipping method works its price out from rows the shop writes, on the method's **Standard settings**
tab. The rows stand in groups, one for each set of places: **Places** names the countries, regions or towns the group is
for, and a group of **All Places** is for every destination no other group names. A group that names the nearest place of the
destination is the one read. Each row of a group has a **Cost** and the limits a cart must be within:

| Field | The limit |
|---|---|
| **Zip Start**, **Zip End** | The delivery postcode, read from the checkout field chosen in **Postcode field** |
| **Max weight** | The weight of everything in the cart, in kg |
| **Max width**, **Max height**, **Max depth** | The size of the parcel, in cm: the widths of the products added up, the tallest and the deepest of them |
| **Amount Start**, **Amount End** | The value of the goods in the cart, tax included |
| **Cost** | What the customer pays when the row is the one chosen |

A limit of 0, or an empty one, is no limit. Every box takes decimals, from 0 up. Of the rows a cart is within, the
cheapest gives the price. When it is within none, the method is not offered for that cart.

**Free shipping over an amount** is a row with a **Cost** of 0 and, in **Amount Start**, the value of the goods from
which shipping is free; its **Amount End** stays 0, which means from there up. It is the cheapest row a cart of that
value is within, so it is the one chosen, and a smaller cart takes one of the other rows. A cost of 0 is a price; a
method with no group at all carries every cart free.

A cart rule can give free shipping too, with conditions of its own (see [Cart rules](./cart-and-checkout.md#cart-rules)).

## A parcel's shipping tax

A shipping method's **Shipping tax** decides how its charge is taxed: **Fixed** (its own **Shipping taxes**),
**Proportional to the items** (the charge split by the value of the order's goods at each tax rate, each part at its
rate) or **Highest rate of the items**. The setting and the arithmetic of a split are on
[Pricing](./pricing.md#a-shipping-charges-tax-chain). Every shipping charge is worked out by that one calculation: the
cart and the checkout, the order builder, the parcel a placement records, and a charge staff or a REST client enter on
an order.

A parcel keeps how its charge was taxed, frozen with it (`#__alfa_order_shipments`):

| Column | What it keeps |
|---|---|
| `shipping_tax_mode` | `fixed`, `proportional` or `highest`. A carrier's own statement of a charge is `fixed`. |
| `shipping_tax_parts` | For a charge split over several rates, a JSON list, one entry a rate, lowest rate first: `{"rate":"6","name":"VAT 6%","items_net":"10.00","net":"0.83","tax":"0.05"}`. The nets add up to the parcel's net and the taxes to its tax. `[]` for a charge at one rate or untaxed. |
| `shipping_tax_chain` | `[]` for a split charge. Under **Highest rate of the items**, or a proportional charge whose goods have one rate, that one rate with the goods' rule name. |
| `shipping_tax_rate` | For a split charge, the parts' rates weighted by `items_net`, at three places (21.000 for goods of 10.00 at 6% and 50.00 at 24%), for display and reconciliation only: documents, reconciliation and the order's views read the parts. |

A later change of the method's setting changes no parcel: a cart reads the setting each time it is worked out, and a
placed order never again.

**A charge staff or a REST client enter.** On a method whose shipping tax follows the items (**Proportional to the
items** or **Highest rate of the items**), enter only the cost the method's prices are entered as (**Cost (Tax
Excl.)** or **Cost (Tax Incl.)**) and leave the other cost and **Tax rate (%)** empty: they are worked out from the
order's lines that are shipped, each by its net at its frozen rate. A figure that is stated is checked exactly, and a
mismatch is refused with the figures and each part, for example "This parcel's shipping tax follows the order's items,
and its charge is entered with tax excluded: a cost of 5.00 excluding tax carries 1.05 tax (0.83 + 0.05 tax at 6%,
4.17 + 1.00 tax at 24%) and is 6.05 including tax, not 6.20. Leave the cost including tax empty to take these figures.
Nothing was saved." A change of a split parcel's charge is split again by the values its parts froze, never by the
lines as they stand. On a **Fixed** method a charge entered is checked against the method's own rules by the same
calculation. The REST API's parcel routes take the same (see [Orders](../api/orders.md)).

**Where the parts show.** The order screen's **Shipments** panel shows a split charge part by part under its cost
("0.83 + 0.05 tax at 6%") with the setting that decided it ("Proportional to the items"). A document invoices it one
line per rate ([Documents](./documents.md#a-shipping-charge-split-over-several-rates)). The customer's order page and
the order e-mails show, under the shipping row, the shipping tax at each rate when the order's shipping is charged at
several rates, by a split or by parcels at different rates ("Shipping tax 6% on 0.83" and its tax),
with a shipping rule's reduction shared over the rates as the rule reduced the charge and none for free shipping; a
parcel whose figures cannot be stated per rate leaves those rows out and the log says why, and the page and the
e-mail are shown all the same. The REST order carries `shipping_tax_mode` and `shipping_tax_parts` on each parcel.

**For a shipping plugin.** A carrier that answers its price with `setShippingCost()` follows the setting. A carrier
that answers with `setShippingAmounts()` states the tax itself, and its charge is taken as stated at its one rate,
whatever the setting. See [Shipping plugins](../plugins/shipment-plugins.md#what-save-guarantees-and-what-it-refuses).

## Shipping restrictions per category

A shipping method has two lists of categories on its edit screen (and in `v1/alfa/shipmentmethods`):

| List | What it means |
|---|---|
| Categories (`categories`) | The categories the method serves only. "Every category" (`0`) is no limit. |
| Categories not delivered (`excluded_categories`) | The categories the method does not deliver. None by default. |

A category on either list covers its subcategories, at every depth; a payment method's Categories list reads the same
way. A line of the cart is refused by a method when none of its product's categories lies inside the first list, or
when any of them lies inside the second: the exclusion wins, so "only Furniture, except Outdoor furniture" is two
lists. A product to download is not shipped and is not judged. A method that refuses one line is not offered.

The rule is read in one place, `MethodCategoryScope` (`site/src/Service/Cart/`), so every path agrees:

- **The checkout** does not offer the method and says why under the offered methods: "Courier X does not deliver
  Sofa A, Lamp B." It says so only for a method that the user group, the user and the destination would have
  offered, so the shopper is never told about a method they could not have had. `CartOffersView::shipmentRefusals`
  holds the sentences by method id.
- **The order builder** shows the same sentences in its shipping section.
- **Placement** refuses a method that is not offered, as it always does.
- **The shipments ledger** refuses a parcel of such a method that carries such a line: on the order screen, through
  `POST v1/alfa/orders/:id/shipments` with its `items`, in an order created over the REST API in one call (its parcel
  carries the order's lines; the create answers 409 and no order is made), when a parcel is moved to another
  method or given other lines (`PATCH v1/alfa/orders/:id/shipments/:shipmentId`), and when a shipping plugin gives its
  own parcel lines (`assignShipmentItems()`). The reason is "Courier X does not deliver Sofa A; nothing was written." A
  product to download on the parcel is not judged, as at the checkout. Parcels already written are not judged again,
  and a parcel that carries no lines is not judged.

## Shipping methods per product and variant

A product says which shipping methods it ships with, on its **Logistics** tab, **Shipping methods**:

| Choice | What it means |
|---|---|
| **All methods** | Every method the shop offers. The default. |
| **Only these** | The methods chosen in **Allowed shipping methods**, at least one: "Only these" with none chosen is refused ("Nothing was saved: "Only these" needs at least one shipping method. Choose the methods, or choose all methods."). |

A variant chooses in its window, on its **Logistics** tab, under **Shipping methods**: **As the product** (the
default), **All methods** (every method, whatever its product says) or **Only these**, with its own list. A product to
download is not shipped and has no such choice.

The lists are kept in one table, `#__alfa_items_shipments` (`item_id`, `combination_id`, `shipment_id`), and read in
one place, `ItemShipments` (`administrator/src/Service/Catalog/`), so every reader agrees: a product with no row ships
with every method, a product with rows with those only; a variant with no row ships as its product, a variant whose row
names method 0 with every method, a variant with method rows with those only.

**Two states, never one.** A list that names methods none of which is published now is not "no list": the product
keeps its restriction and ships with no method until one of its methods is published again or it is given another.
The product form and the variant window list the published methods and, marked "(not published)", the unpublished
ones the list holds, so a save keeps them. A save that names a method that no longer exists is refused ("Nothing was
saved: a shipping method chosen for the shipping list no longer exists (ID 7). Open the product again and choose its
shipping methods."). The REST API reads a product's list and each variant's (`shipments`, see
[Catalogue](../api/catalogue.md)) and does not write them: the product screen and the variant window set them.

**In the cart and at the checkout.** A cart is offered the methods every line allows: a line's list is its variant's
own when the variant has one, else its product's, and a line with no list allows every method. A method that a line
does not allow is kept off the list, and the checkout says why under the offered methods: "Courier X is not available
for Sofa A, Lamp B." (for a method that the user group, the user, the destination and the categories would have
offered). When the lines' own lists leave no method at all, the checkout says "No shipping method is available for this
order and delivery address." and names the products that restrict their methods: "The shipping methods allowed for Sofa
A, Lamp B leave no method for this order." The order builder shows the same sentences, and placement refuses a method
that is not offered, so an order that needs shipping is not placed without one. `CartOffersView::shipmentRefusals`
holds the first sentences by method id and `CartOffersView::shipmentNotShared` the last one (`''` when the list is not
empty, or is empty for another reason). The product page shows, of the shipping methods it lists, only those its
product allows.

**On a placed order.** A parcel added to an order that is already placed, moved to another method or given other
lines is judged by the products' and variants' own lists as the cart was, whoever writes it: staff on the order
screen, a REST client (`POST v1/alfa/orders/:id/shipments`, `PATCH v1/alfa/orders/:id/shipments/:shipmentId`, answered
409) or a shipping plugin (`assignShipmentItems()`). A method that a line's list leaves out refuses the parcel, naming
the method and the products, and nothing is written: "Courier X is not available for Sofa A: the shipping methods
chosen for them leave it out; nothing was written." A product to download is not judged, and a parcel already written
is not judged again.

**In the Products list** two filters find the products limited to shipping methods: **Limited to shipping
methods** (the methods a product's own list, or a variant's, names) and **Shipping list**, which narrows them to
**Limited to the chosen methods alone**, **Limited, with no published method** or **Limited, with no published method
besides the chosen ones**. The last lists the products that taking the chosen methods out of the published state would
leave with none; with no method chosen, it lists the products of **Limited, with no published method**. A product with
no list has no restriction and is none of them. The first filter lists every method, whatever its state.

## Payment methods per product and variant

A product says which payment methods it can be paid with in the same way, beside its **Shipping methods** on its
**Logistics** tab: **Payment methods** is **All methods** (the default) or **Only these**, with its **Allowed payment
methods**, at least one. A product to download has the choice too. A variant chooses in its window: **As the product**
(the default), **All methods** or **Only these**.

A cart is offered the payment methods every line allows, each line by its variant's list, else its product's. The
checkout and the order builder say which method is not available for which products, and name the products whose lists
leave no method for the cart. A payment method that is unpublished stays on a list, marked, and is not used until it
is published again. Deleting or unpublishing a payment method takes the lists into account as it does for a shipping
method, below. The lists are kept in `#__alfa_items_payments`.

## Deleting or unpublishing a shipping method

Deleting or unpublishing a shipping method never turns a restricted product into an unrestricted one.

**Delete.** A method that an order or a parcel names is never deleted ("Shipping method #7 is used by 12 order(s) and
12 shipment record(s); deleting it would leave them unable to track or fulfil. Unpublish it instead to hide it from
checkout."), so placed orders keep the method they were shipped with, and so is a method that a payment method is
offered with ("Shipping method #7 is one of the shipping methods the payment method(s) Bank transfer are offered with;
remove it from their shipping methods first, or unpublish it instead."). Otherwise the products' lists decide, judged
on the whole selection at once:

| The products' lists | What the delete does |
|---|---|
| None names the method | Deletes it |
| Some name it beside other methods | Deletes nothing yet and asks: "Nothing was deleted yet: 3 products ship with what you chose to delete, each beside another method. Deleting takes it off their shipping lists; the products keep their other methods.", with **Show these products** and the button **Delete and take it off these lists**. The REST API's delete answers 409 with the sentence and "Send the delete again with force=1 to confirm." |
| One names nothing but the selection | Refuses, whatever is confirmed: "Nothing was deleted: 2 products ship only with what you chose to delete. Deleting it would leave them with no shipping restriction at all. Give these products another shipping method first, or set them to all methods.", with **Show these products**. Two methods that are each other's only alternative on a product are refused when both are chosen. |

**Show these products** opens the **Products** list filtered to those products, in every state. A confirmed delete
removes the method's row, its texts, its scope rows and its place on every product's and variant's list in one
transaction, so nothing of it is left behind; the method's images go after. The methods' rows are locked first and the
list rows that name them are read under a lock, and a product save reads the methods it names under a shared lock
before it writes its list, so a delete and a product save never pass each other. A product left with only unpublished
methods on its list is counted after the delete: "2 products are temporarily without an available shipping method: the
methods left on their shipping lists are not published. Their lists were not widened. ...". The REST API and a command
line run are told the sentences alone, with no link and no button.

**Unpublish.** Unpublishing, archiving or trashing a method changes no product's list, and it is warned of before it
is made. The products whose lists would keep no published method are counted first, on the whole selection: when there
are some, the **Shipping Methods** list changes nothing yet and says, as a warning, "Nothing was changed yet: taking
what you chose out of the published shipping methods would leave 3 products with no published shipping method on their
shipping lists, so they could not be shipped until one of their methods is published again or they are given another.
Their lists stay as they are.", with **Show these products** and the button that sends the same change again,
confirmed: **Unpublish anyway**, **Archive anyway** or **Move to trash anyway**. The confirmed change is made, and
nothing about the products is said after it. Here **Show these products** opens the **Products** list filtered to the
chosen methods that are published, with **Limited, with no published method besides the chosen ones**, in every state. A
method that is not published is not counted: archiving or trashing it is never held.

**The method's edit screen** says it before the save. For a published method whose products' lists keep no other
published method, choosing another **Status** shows a warning under it: "Unpublished, archived or trashed, this method
leaves 3 products with no published shipping method on their shipping lists: they cannot be shipped until one of their
methods is published again or they are given another. Their lists stay as they are.", with **Show these products**,
and the save goes ahead. When products came to name the method after the screen was opened, so that it showed no
warning, the save is not made: "Nothing was saved yet: taken out of the published shipping methods, this method would
now leave 3 products with no published shipping method on their shipping lists. The form says so under the Status:
save again to go ahead." The screen comes back with the warning under **Status**.

**Over the REST API** the change is made at once, and the answer's `meta.warnings` carries the code
`no_published_method` with the sentence "3 products now have no published shipping method on their shipping lists, so
they cannot be shipped. Their lists were not changed: they ship again when one of their methods is published, or when
they are given another." Publishing the method again restores what it served, with no list touched.

## The methods of an order's payments and parcels

The payment window and the parcel window of the order screen list the shop's methods by their state, as the product
form's lists do:

| The method | In the list |
|---|---|
| Published | Listed plainly |
| Unpublished | Listed, marked "Unpublished: not shown in the shop yet" |
| Archived, or in the trash | Listed only where it is in use already, marked "Archived" or "In the trash": on the payment or the parcel that is on it, and on a new payment of an order that is on it. A new payment's window opens on the order's payment method. |

The save holds every write to the same choice, and so does the REST API:

- A payment or a parcel that is on an archived method, or on one in the trash, keeps it when it is saved.
- A new payment or parcel takes such a method only when its order is on it.
- In every other case the write is refused and nothing is saved. The order screen names the method with its state:
  "Payment Method: not available as a new choice: Bank transfer (Archived). What is chosen already is kept." The REST
  API answers 422 at `/id_payment_method` or `/id_shipment_method`, and 409 at `/payment` or `/shipment` when an
  order is created in one call, since a new order is on no method yet.

A parcel moved off such a method cannot be moved back to it: it is then a new choice.

## What a method's scope keeps

A payment or shipping method serves the categories, manufacturers, places, user groups and customers its edit
screen names; a part with nothing chosen serves every one. So nothing deleted elsewhere silently widens a method:

| Deleted elsewhere | What happens |
|---|---|
| The last category, manufacturer or place a method names on that part | The delete is refused, naming the methods ("Nothing was deleted: the selection is the last category of the shipping method "Courier" (#3). A method with no category left would serve every category the next time it is saved. ..."); in the back office each name opens the method's editor. While another entry remains on the part, the row goes with the delete. |
| A category among a shipping method's **Categories not delivered** | The delete is refused: its products would then be delivered through their other categories. Remove it from the method's list first. |
| The last user group of a method, deleted in Joomla's Users: Groups | The delete is refused by the plugin System - Alfa Commerce Sync, naming the methods, as for a discount's or a tax's last group. Joomla deletes the groups under a group with it, so a group is judged together with them. |
| An account a method names, deleted in Joomla | Joomla deletes it (it asks nothing first). The method keeps the account on its part, shown in its picker as "#12 (deleted)", so a save that changes nothing writes the part back as it is stored, and the notification bell names the rules and methods that still name it. A deleted user group a method still names is shown the same way. |

## What can go wrong

| What you see | The usual cause |
|---|---|
| `save()` returns `false` on a row you did not create | The row is recorded as another plugin's, or as no plugin's |
| `save()` returns `false` on a new row | The order's method is not a method of your plugin |
| A payment is marked paid twice, or the order's e-mail is sent twice | The change was not written with `settleAttempt()` |
| The order did not move after `save()` | The row was new (a new row never moves the order), or the method's settings name no status. Inside a lock or a transaction of your own, the order moves after it ends. |
| A refund is refused though money is left | The refund block holds: an unresolved report of a provider refund is open on the order |
| A row you wrote with your own SQL is not counted, or breaks a total | The ledger was bypassed. Do not write these tables. |
| "Shipment #31 was not deleted: it left the shop, so it stays on the order ..." | The parcel was shipped, delivered or returned, now or before its status was changed. One recorded by mistake is set to **Cancelled**. |
| "Shipment #31 was not deleted: it has no status ...", or "... Alfa Commerce does not know its status ..." | It cannot be told whether the parcel left. When it did not, set it to **Cancelled**, then delete it. |
| "Shipment #31 was not changed. The plugin ... refused: ..." | Its shipping plugin keeps the parcel while it is booked with the carrier. The message gives its reason: cancel the booking first, with the plugin's own button on the parcel. See [A parcel's carrier is asked first](./orders.md#a-parcels-carrier-is-asked-first). |
| "Shipment #31 was not deleted. Alfa Commerce asks the shipping plugin ... before deleting one of its shipments, and that plugin ..." | The plugin recorded on the parcel is disabled or not installed. Enable or reinstall it, then delete the parcel, or set the parcel to **Cancelled**. |
| "Shipment #31 is cancelled in the order only. ...", or "Shipment #31 is moved to another shipping method in the order only. ..." | The change is made, and the parcel's plugin, disabled or not installed, could not be asked. When the parcel is booked, cancel it with that carrier yourself. |
| "Shipment #31 was not changed: its carrier is being asked about it in another window. ..." | Another tab, or another member of staff, is booking, cancelling or moving the same parcel right now. Try again in a moment. |
| "Payment #57 was not changed. The plugin ... refused: ..." | Its payment plugin keeps the payment as it is while its provider can still take the money. The message gives its reason. See [A payment's plugin is asked first](./orders.md#a-payments-plugin-is-asked-first). |
| "Payment #57 was changed in the order only. ...", or "Payment #57 was moved to another payment method in the order only. ..." | The change is made, and the payment's plugin, disabled or not installed, could not be asked. When the provider can still take the money for the payment, cancel it there yourself. |
| "Payment #88 was not deleted: ..." | The message says why the payment, refund, chargeback or reversal stays on the order, and what to do. See [A payment or a parcel of the order](./orders.md#a-payment-or-a-parcel-of-the-order). |
| "Payment #88 was not deleted: the payment provider holds its money ..." | The payment is **Authorized**. Release the money with the payment's own actions, the button its plugin shows. Then it can be deleted. |
| "Payment #88 was not deleted: its status is Authorized ..." | The payment was recorded by hand. When its money will not come in, set it to **Cancelled**, then delete it. |
| "Payment #88 was not deleted: it has no status ...", "... Alfa Commerce does not know its status ..." or "... it has no type ..." | It cannot be told whether money moved. When it did not, set the payment or refund to **Cancelled**, then delete it. One with no type: choose its type and save it first. |
| The checkout offers no shipping method for a product | Its own list, or its variant's, names only unpublished methods, or the cart's lines share no method. The checkout names the products; the **Products** list's filter **Limited, with no published method** finds them. |
| A shipping method cannot be deleted | An order or a parcel names it, a payment method is offered with it, or a product ships with it alone. Unpublish it instead, or give the products another method. |
| Unpublishing, archiving or trashing a shipping method changes nothing and shows a warning | Products' lists would keep no published method. Give the products another method first, or press **Unpublish anyway** (**Archive anyway**, **Move to trash anyway**). |
| Saving a shipping method answers "Nothing was saved yet" | Products came to name the method after its edit screen was opened. The screen shows the warning under **Status**: save again to go ahead. |

## Not documented yet

- The ledgers' own public methods. They are core's own and are not an API for extensions.
- Recording a payment or a parcel from an extension that is not the order's payment or shipping plugin.
- The locks `OrderMoneyLock` and `ShipmentBookingLock` are described on [Orders](./orders.md#the-two-locks).
