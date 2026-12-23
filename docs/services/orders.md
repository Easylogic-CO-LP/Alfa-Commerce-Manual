---
sidebar_position: 3
title: Orders
description: The services that write an order, change its status and read it, with what each guarantees, what it refuses and which of them an extension may call, an order's notes, its History and what the orders list and the order screen show, and which orders are deleted and which are only cancelled.
---

# Orders

<AlfaVersion verified="3.0.0" />

An order is written by one class, changes status through one class, and is handed to plugins as one read-only
object. This page describes those three, the helpers around them and the two locks, then an order's notes and History,
what the orders list and the order screen show, and
[which orders are deleted and which are only cancelled](#deleting-an-order-or-cancelling-it).

The events an order announces are on [Order and cart events](../events/order-and-cart-events.md). Payments and
parcels are on [Payments and shipments](./payments-and-shipments.md).

## What it does

| Class | In plain words | For extensions? |
|---|---|---|
| `OrderCreator` (`administrator/src/Service/Order/OrderCreator.php`) | Writes a new order and its lines from plain data, without a cart | **Yes, with limits.** The code's comments expect a plugin as a caller. No extension that ships with Alfa calls it. See [Who may call it](#who-may-call-it). |
| `Transition` (`administrator/src/Service/Order/Transition.php`) | The single way an order changes status | **Yes** for a payment plugin, through `orderTransition()`. For a feature plugin the class comment expects the call and nothing shipped shows it. For a shipping plugin the code does not settle it. See [Transition](#transition). |
| `Order` (`site/src/Service/Order/Order.php`) | The order as a plugin reads it | **Read only.** Events hand it to you. |
| `OrderStatusHelper` (`administrator/src/Helper/OrderStatusHelper.php`) | Answers "which status is the first one, which are cancelled, which are completed" | **Read only**, called directly |
| `OrderTotalHelper` (`administrator/src/Helper/OrderTotalHelper.php`) | The one formula of an order's total | Core's own. Described so that you can read a total correctly. |
| `OrderHelper` (`administrator/src/Helper/OrderHelper.php`) | Reads an order's lines for the order screen | Core's own |
| `OrderHistoryHelper` (`administrator/src/Helper/OrderHistoryHelper.php`) | Turns a stored History entry into the line staff read | Core's own |
| `StockPolicy` (`administrator/src/Service/Order/StockPolicy.php`) | What an order status asks of the stock | Core's own. Described so that you can follow the stock events. |
| `OrderEvidence` (`administrator/src/Service/Order/OrderEvidence.php`) | Why an order may not be deleted | Core's own. Described so that you know what is refused before your plugin is asked. See [Deleting an order, or cancelling it](#deleting-an-order-or-cancelling-it). |
| `OrderTrash` (`administrator/src/Service/Order/OrderTrash.php`) | Whether an order is in the trash, the only place it is deleted from | Core's own |
| `OrderDeleteCheck` (`administrator/src/Service/Order/OrderDeleteCheck.php`) | What the delete of the ticked orders would do, for the popup of the orders list | Core's own. It reads `OrderEvidence` and `OrderTrash`, and asks no plugin. |
| `OrderMoneyLock`, `ShipmentBookingLock` (`administrator/src/Service/Order/`) | One capture at a time per order, one booking at a time per shipment | Their class comments address a payment plugin and a shipping plugin, and the comment of the shipping plugins' base class shows the booking lock. Nothing in Alfa Commerce calls them, so there is no shipped example. See [The two locks](#the-two-locks). |

## When it is used

- Your extension creates orders that do not come from a cart, for example a renewal.
- Your extension must move an order to another status.
- Your plugin is handed an order in an event and you want to know what you can read.
- You show or compare an order's total and want the same figure as Alfa.

## OrderCreator

### What it does

`OrderCreator::create()` writes one order row, its lines, sets the stock aside, writes the "order created" entry
of the order's History, and records the `order.created` change for
[outgoing notifications](../api/notifications.md). It reads no cart, no request and no catalogue price: every figure
is in the data you pass.

The checkout itself uses it: [`OrderPlacement`](./cart-and-checkout.md#placing-an-order) builds the data from the
cart and calls `create()`. The back office's order model uses it for a manual order and for an order the REST API
creates.

It is deliberately narrow. It sends **no e-mail**, announces **no order event**, and writes **no payment row and no
parcel**. `onAlfaOrderPlaced` is announced by the checkout, not by `OrderCreator`. Its stock claim announces the
[stock events](../events/stock-events.md) that any claim announces (`onInventoryBeforeReserve` and the others).

### When it is used

When an order has to exist and there is no shopper at a checkout. The class comment names renewals and manual
orders next to the checkout.

### Who may call it

| | |
|---|---|
| **What the code says** | The class comment calls it the writer "for every non-checkout order source" and names renewals. A comment inside `create()` speaks of a plugin that supplies the `source`, and the comment of `clampTaxName()` calls that method "a helper for a plugin". So the code expects a plugin as a caller. |
| **What the code does not give you** | No plugin or module that ships with Alfa Commerce calls `create()`: its two callers are the checkout and the back office's order model, which the REST API's create runs too. There is no shipped example and no base class method that reaches it. |
| **No permission is checked** | `create()` checks no user right. Alfa's own callers check the person before they call. Your code must do the same. |
| **It is not a complete order** | It writes no payment row and no parcel. The back office's order model writes an order with its lines, its parcel and its payment in one transaction, as the REST API's create does; that save is not part of the contract. See [Not documented yet](#not-documented-yet). |

### What you must provide

```php
public static function create(array $draft, bool $manageTransaction = true): object
```

The **draft** is a plain array. Keys marked required must be there; the others have the default shown.

| Key | Meaning | Default |
|---|---|---|
| `source` | **Required.** Where the order comes from: `storefront`, `admin`, `renewal` or `api`. It is stored on the order and in its History. Only its presence is checked. | |
| `lines` | **Required**, at least one line, unless `allow_empty` is true | |
| `id_address_delivery` | The id of an existing address row (`#__alfa_user_info`). Required when the draft names a shipping method (`id_shipment_method`), and checked; an order with no shipping method needs none. | none |
| `id_address_invoice` | The same for the invoice address | none |
| `id_user` | The customer's user id | 0, a guest |
| `id_order_status` | The status the order starts in | The shop's first status |
| `id_currency` | The currency | The shop's default currency |
| `conversion_rate` | | 1.0 |
| `id_payment_method`, `id_shipment_method` | The methods | 0, none |
| `payment_method_name`, `shipment_method_name` | The methods' names as kept on the order | empty |
| `id_language` | The language the customer is addressed in | 1 |
| `customer_note`, `note` | The customer's note to the shop, and staff's internal note (see [Notes and the History](#notes-and-the-history)) | empty |
| `ip_address` | The network address of the customer, when the customer places the order themselves | none |
| `created_by` | Who created it | The current user |
| `deduct_stock` | Whether the order claims stock | `true` |
| `allow_empty` | Allows an order without lines | `false` |
| `nothing_due` | The caller's statement that the order's total is zero (lines, carriage, fees and rules): nothing is due, so the order is paid and a starting status that requires payment takes it. The checkout sets it from the cart's total. | `false` |
| `external_source`, `external_reference` | The other system the order comes from and its id of the order there, stored on the order. The pair is unique: a pair another order holds makes the write fail. | none |

Each line:

| Key | Meaning | Default |
|---|---|---|
| `id_item` | **Required.** The item | |
| `quantity` | **Required**, above 0 | |
| `total_price_tax_excl`, `total_price_tax_incl` | **Required.** The line's whole amounts as charged. A line is never priced as its unit times its quantity. | |
| `base_total_tax_excl`, `base_total_tax_incl` | The line before any discount. Or, in their place, `discount_amount_tax_excl` and `discount_amount_tax_incl`, the saving. | The totals as charged, plus the saving when one is given |
| `reference_total_tax_excl`, `reference_total_tax_incl` | What the ordinary pricing charged | The totals as charged |
| `custom_unit_price_tax_incl` | Your own unit price with tax | none |
| `payable_unit` | What a piece is paid before any discount | The custom unit price, else the line before discounts over the quantity, at eight places |
| `money` | In place of every money key above: the line's `OrderLineMoney`, as the checkout makes it from the engine's `PriceResult`. Every money column is written from it alone. | |
| `id_combination` | The combination | none |
| `name` | The name kept on the line | Taken from the catalogue |
| `sku`, `gtin`, `mpn`, `weight` | | empty, 0 |
| `tax_rate`, `tax_name` | The line's tax. A gross is split at the rate. | 0, empty |
| `id_shipment_method` | A method for this line | The order's |

Each pair is given whole or not at all; half a pair is refused. The units (`unit_price_tax_excl`,
`unit_price_tax_incl`), the price before discounts (`original_product_price`) and the discount in percent
(`discount_percent`) are worked out from the whole line, and a value sent for one of them is not read. The line also
keeps the exact figures of one piece with tax, at eight places: `exact_base_unit_tax_incl` (before any discount),
`exact_reference_unit_tax_incl` (what the ordinary pricing charges) and `exact_final_unit_tax_incl` (after every
discount). The percent is measured on them, what a piece's final takes off its base, of the base, never below 0
(`OrderLineMoney::statedRate()`). Every write and every edit of a line, from the checkout, the order screen, the REST
API or this call, measures it that way, so a line reads the rate a freshly priced line reads: a 10 percent rule on
25.338 with 24 percent tax reads 10, where its money rounded to cents (28.28 of 31.42) would read 9.99. A line without
whole-line money (an empty `base_total_tax_excl`, `base_total_tax_incl` or `reference_total_tax_incl`) holds no exact
figures, and keeps the percent stored on it.

A minimal call:

```php
use Alfa\Component\Alfa\Administrator\Service\Order\OrderCreator;

$created = OrderCreator::create(draft: [
    'source'              => 'api',
    'id_user'             => $customerId,
    'id_address_delivery' => $addressId,      // an existing #__alfa_user_info row
    'lines'               => [
        [
            'id_item'              => $itemId,
            'quantity'             => 2,
            'total_price_tax_excl' => 20.00,
            'total_price_tax_incl' => 24.80,
            'tax_rate'             => 24.0,
        ],
    ],
]);

$orderId  = $created->orderId;
$statusId = $created->statusId;                // where the order landed, see below
```

`$manageTransaction`: leave it `true` and `create()` saves as one unit of its own. Pass `false` only when your code
has already opened a database transaction and will make the save final itself.

### What happens next

`create()` returns an object with `orderId`, `lineIds` (in the order of your lines) and `statusId`.

What it guarantees:

| | |
|---|---|
| **All or nothing** | The order, its lines, the stock claim and the History entry are saved together. If one fails, none is kept. |
| **The stock follows the status** | The order claims stock as its starting status asks: nothing for a cancelled status, a reservation, or the goods themselves. See [StockPolicy](#stockpolicy). A claim that fails makes the whole creation fail. |
| **A status that does not exist does not lose the order** | If `id_order_status` names a status that does not exist or is unpublished, the order lands in the shop's first status and staff get a notice. Read `statusId` to see where it landed. |
| **Prices are kept as given** | `create()` never prices a line again. |

After it returns, the rest is the caller's. At the checkout the payment plugin of the order's method writes the
payment row, and core records the parcel before the shipping plugin completes it. A status change goes through
[`Transition`](#transition).

### What can go wrong

`create()` refuses by throwing a `RuntimeException`. When it owns the transaction, everything is undone first.

| It refuses | Message starts with |
|---|---|
| A draft without `source` | `OrderCreator: a draft must name its source` |
| `lines` that is not an array | `OrderCreator: lines must be an array` |
| No lines, without `allow_empty` | `OrderCreator: a draft needs at least one line` |
| A line without `id_item` or with a quantity of 0 or less | `OrderCreator: line N needs id_item and a positive quantity` |
| A line without both unit prices | `OrderCreator: line N needs explicit unit prices` |
| A line without `total_price_tax_excl` or `total_price_tax_incl`. Nothing is written. | `OrderCreator: line N needs its totals,` followed by the missing keys and "(a line is never priced as its unit times its quantity)." |
| A starting status that requires the order to be paid, unless that status allows an unpaid exception or the draft says `nothing_due` | `OrderCreator: status N requires payment` |
| A shop with no order status at all | `OrderCreator: no target status and no is_initial status exists` |
| A draft that names a shipping method and no existing delivery address. Nothing is written. | `OrderCreator: id_address_delivery must name an existing delivery record` |
| Any write that fails, the stock claim included | `OrderCreator: order creation failed:` |

Two more public methods:

| Method | What it does |
|---|---|
| `mayCreateInto(int $statusId): bool` | Whether a new order may start in this status. `false` for a status that requires payment and allows no unpaid exception. It asks about orders with money due: a draft with `nothing_due` enters such a status all the same. Ask it before you offer a status as a starting status. |
| `clampTaxName(string $name, string $context): string` | Shortens a tax name to 255 characters (`OrderCreator::TAX_NAME_MAX`) and logs when it had to. For a plugin that keeps a tax name in a column of its own of that width. Core does not call it: an order line keeps the tax name whole. |

## Transition

### What it does

`Transition` is the single way an order changes status. Staff, a payment, a parcel and a plugin all end here, so the
follow-up work is the same whoever asked: the stock moves, download access is granted or removed, documents are
issued, the status e-mail is sent and `onOrderStatusChange` is announced.

The picture of a status change is on [Event flows](../events/flows.md#changing-an-orders-status). The listener's
side is on [Order and cart events](../events/order-and-cart-events.md#onorderstatuschange).

### When it is used

| You are | Use |
|---|---|
| A payment or shipping plugin, and the move follows a payment or parcel status | Nothing. The method's settings `status_on_<status>` move the order. See [The order's status](../plugins/payment-plugin-money.md#the-orders-status) and [A parcel's status can move the order](../plugins/shipment-plugins.md#a-parcels-status-can-move-the-order). |
| A payment plugin, for a moment the settings cannot express | `$this->orderTransition($orderId)->to($statusId)->save()` |
| A feature plugin | `Transition::for($orderId)->to($statusId)->byPlugin($element)->save()`. The class comment counts a plugin that is not a payment plugin among its callers. No plugin that ships with Alfa makes this call, and no base class offers it, so there is no shipped example. |
| A shipping plugin, for a moment the settings cannot express | The code does not settle it. `ShipmentsPlugin` has no `orderTransition()`. This manual documents only the settings for a shipping plugin. |

`Transition` checks no user right. Alfa's own callers check the person before they call. A plugin that moves an
order because a person asked must check that person's rights itself.

Never write the column `id_order_status` yourself. The status would change and none of the follow-up work would
happen.

### What you must provide

```php
use Alfa\Component\Alfa\Administrator\Service\Order\Transition;

$transition = Transition::for($orderId)
    ->to($statusId)
    ->byPlugin('thanks')                       // your plugin's element
    ->note('Loyalty tier reached');

$moved = $transition->save();

if (!$moved && $transition->refusedBusy()) {
    // Another request held the order. Asking again later may move it.
}
```

The calls you chain, each returning the same object:

| Call | Meaning |
|---|---|
| `Transition::for(int $orderId): self` | Starts a change for an order |
| `to(int $statusId)` | The status to move to. Required. |
| `byPlugin(string $pluginName)` | Records your plugin as the one that moved the order. Pass the plugin's element. |
| `byUser(int $userId)` | Records a user instead. Without either, the current user is recorded. |
| `note(string $note)` | A sentence for the order's History, for staff. The customer is never sent it. |
| `customerNote(string $note)` | A note to the customer about this change, plain text: printed in the change's status e-mail after its opening text (the layout's `note` position, see [Order e-mails](../architecture/order-emails.md#a-note-to-the-customer)) and kept on the History entry of the change. The staff the status tells read it in their copy too. The order screen's **Note to the customer** and the REST API's `note_to_customer` use it. |
| `tellCustomer()` | E-mails the customer about this change even when the status does not e-mail the customer by itself. The order screen's ticked **Notify the customer by e-mail** box and the REST API's `notify_customer` set to true use it. `silent()` and `silentCustomer()` win over it. |
| `silent()` | Sends no status e-mail |
| `silentCustomer()` | Sends the status e-mail to the staff the status tells only, not to the customer. The REST API's `silent`, its `notify_customer` set to false and the order screen's unticked **Notify the customer by e-mail** box use it. |
| `expectStatus(int $statusId)` | Moves the order only if it is still in this status. Use it when your move was decided earlier and the order may have moved since. |
| `force()` | Allows the order to leave a cancelled status. That is a decision for a member of staff. Automatic code must never call it. |
| `from(int $statusId)` | For Alfa's own order screen, which writes the status itself first. Do not call it. |
| `save(): bool` | Makes the change. `true` when the order moved. |

### What happens next

`save()` does this, in this order, with the order's row held so that no other request can change it meanwhile:

1. Reads the order's status as it is now.
2. Checks that the target status exists, is published, and that the order may enter it.
3. Writes the new status.
4. Records, in the same save, the History entry (with the note to the customer, and whether the customer is e-mailed
   when the change said so), the `order.status` change for [outgoing notifications](../api/notifications.md) and the
   follow-up work the change owes.
5. Makes the save final and releases the order.
6. Carries out the follow-up work.

What it guarantees:

| | |
|---|---|
| **The same move twice moves once** | A second request for the status the order already has returns `false` and does nothing: no second e-mail, no second document. This is what makes a provider callback that arrives twice harmless. |
| **The change and what it owes are saved together** | If the change is undone, no follow-up work is left behind. If the request stops after the save, the work is still recorded and Alfa carries it out later. |
| **Work only where there is work** | A step is recorded only when it has something to do: the stock step when the new status asks something else of the stock or an earlier change left a stock movement owed, the documents step when the status issues documents, the e-mail when the status notifies or the change asks for the customer's (`tellCustomer()`), `onOrderStatusChange` when a plugin listens. |
| **The follow-up work runs after the save is final** | And after Alfa's locks are released. When you call `save()` inside a database transaction of your own, the work waits until your transaction is final. Until then the order has its new status and nothing else has happened. |
| **A refusal that matters is visible** | A change refused because of the target status, because the order is cancelled, or because the order was busy is written to the log (category `com_alfa.orders`). The first and the last are also written to the order's History, which tells each reader why in their own language. |

The follow-up work, in the order it runs: stock, download access, documents, the status e-mail,
`onOrderStatusChange`. Each step is a save of its own. A step that fails leaves the status as saved.

### What can go wrong

`save()` returns `false` and moves nothing when:

| The reason | How to tell |
|---|---|
| No target was given | `Transition::refusalReason($orderId, 0)` says so |
| The order does not exist | `refusal()` says so |
| The order is already in that status | |
| The target status does not exist or is unpublished | `Transition::isValidTarget($statusId)` is `false` |
| The status requires the order to be paid, the order is not, and the status allows no unpaid exception | `refusal()` gives the reason, `Transition::refusalReason($orderId, $statusId)` before you ask for the change |
| The order names no currency | The same |
| The target status keeps the goods set aside, and a line of the order has a unit that does not track stock now | The same |
| The order is in a cancelled status, the target is not, and `force()` was not called | `Transition::leavesCancelledFamily($fromStatusId, $toStatusId)` is `true` |
| The order was no longer in the status named with `expectStatus()` | `refusedSuperseded()` is `true` |
| Another request held the order's row for too long, or the database stopped the change twice | `refusedBusy()` is `true`. Asking again later may work. |

`outcome(bool $moved): string` turns the answer of `save()` into one of four constants: `Transition::OUTCOME_MOVED`,
`OUTCOME_UNMOVED`, `OUTCOME_BUSY` and `OUTCOME_SUPERSEDED`.

**Why, in words.** Two calls say why an order does not enter a status, with what to do:

| Call | What it gives |
|---|---|
| `Transition::refusalReason(int $orderId, int $toStatusId): ?string` | Asked before the change, it writes nothing. The reason in the reader's language, as it follows another sentence: it begins with a small letter and has no full stop at its end (a reason about the order's lines is one or more whole sentences and begins with a capital). `null` when the order may enter the status. With 0 for the order it answers for an order that is being created. |
| `refusal(): ?NotificationText` | Asked after `save()` returned `false`. The reason as a language key with its values, so that you can keep it and read it later in each reader's language; `NotificationText::read($refusal)` gives its words now. `null` when there is nothing to tell: the order had the status already, was in another one than `expectStatus()` named, or is cancelled and `force()` was not called. |

```php
$why = Transition::refusalReason($orderId, $statusId);

if ($why !== null) {
    // PLG_ALFA_THANKS_NOT_MOVED="The order was not moved: %s."
    $message = Text::sprintf('PLG_ALFA_THANKS_NOT_MOVED', $why);
}
```

`$message` then reads: "The order was not moved: the status "Shipped" requires payment, and 40,00 € is still due.
Record the payment, or choose another status." Both are plain text: escape them before you show them in a page.

Any other error is thrown. When `save()` runs inside your transaction and the database stops it to resolve a
deadlock, that error is thrown to you as well, because your own work is lost with it.

Reading what the stock did, after `save()` returned `true`:

| Method | Meaning |
|---|---|
| `getStockResult(): ?array` | `['action' => ..., 'count' => ...]` with the action `deducted`, `reserved`, `restored` or `none`. `null` when the stock step has not been applied: it is still owed, or it was refused. While a transaction of your own is open and a stock step is owed, it is `null` too. |
| `getStockRefusal(): ?string` | Why the stock step was refused for good, or `null`: a sentence for each order line whose goods are gone, or the own words of the stock plugin that refused it |
| `stockRefusedByPlugin(): bool` | Whether a stock plugin refused the stock step. Staff then decide on the order, and there is no order line to put right on the Inventory audit page. |
| `getStockReservedFloor(): ?string` | Why the stock step waits for stock that other orders hold, or `null` |
| `getStockFailure(): ?string` | What the stock step failed with, when a later attempt can still apply it, or `null` |

The three texts are whole sentences in the reader's language, and plain text: escape them before you show them in a
page. A database failure is said as one sentence, and its detail is in the log.

Reading the parcels a cancel left with their carriers, after `save()` returned `true`:

| Method | Meaning |
|---|---|
| `shipmentsLeftOpen(): ?NotificationText` | When the change moved the order into a cancelled status and a carrier may still hold parcels of it: one sentence that names the order and each such parcel with its status and its tracking number, as a language key with its values (`NotificationText::read()` gives its words now). `null` when the order did not enter a cancelled status, or has no such parcel. The change cancels no parcel and asks no carrier, so tell whoever made it; the order screen, the REST API and the customer's own cancel do. |

Asking who cancelled an order, at any time:

| Method | Meaning |
|---|---|
| `Transition::cancelledByPluginsAlone(int $orderId): bool` | For an order in a cancelled status: whether plugins alone put it there. It reads the status changes of the order's History, newest first, through those made since the order last entered a cancelled status. `true` when there is at least one and each was a plugin's: a payment's or a parcel's `status_on_<status>` settings, or a move a plugin made with `byPlugin()`. `false` when a person made one of them (staff on the order screen or over the REST API, the customer from their account), and `false` when the History holds none, as for an order created in a cancelled status. The storefront's payment page asks it: an order a failed payment cancelled is tried again there, one a person cancelled is not. |

The two static methods `drainFor()` and `deliverStockOutcome()` are for Alfa's own background work. Do not call
them.

## The order reader

### What it does

`Order` is what every order event hands a plugin. It answers with named methods and has no method that changes
anything. Everything it gives is what the **order** recorded, not what the customer's account says today.

You get it from `getOrder()` of an event, for example `onAlfaOrderPlaced`, `onOrderStatusChange`,
`onOrderAfterPlace` and the staff action events of a payment or shipping plugin. A payment or shipping plugin can
also load one with `$this->getOrder($orderId)`.

### What you are given

| Method | Returns | Meaning |
|---|---|---|
| `id()` | `int` | The order's id |
| `reference()` | `string` | The order's `reference` column. Alfa Commerce writes none, so it is empty. The number the customer knows the order by is below. |
| `secureKey()` | `string` | The key a return link is signed with |
| `customerId()` | `int` | The account that placed it. 0 for a guest and for an account deleted since. |
| `isGuest()` | `bool` | Placed without an account, as recorded when it was placed |
| `getName()` | `string` | The name of the person who placed the order. The buyer, not the recipient of the parcel. |
| `getEmail()` | `string` | The buyer's e-mail address, a guest's and a signed-in customer's alike. Read it here, not from `delivery()`: an address carries an e-mail only for a guest. |
| `languageId()` | `int` | The language to address the buyer in. 0 when the order names none. |
| `delivery()` | `AddressView` | The delivery address the order was placed with. Who the parcel is for. |
| `invoice()` | `AddressView` | The invoice address, or the delivery address when they are the same |
| `currency()` | `Currency` | The order's currency. Throws `OrderCurrencyException` when the order names none. |
| `total()` | `Money` | What the customer pays in total, tax included |
| `hasComputedTotal()` | `bool` | Whether `total()` is a calculated total and not a bare stored figure. It matters at placement only. |
| `shipmentTotal()`, `shipmentTotalExcl()` | `Money` | The shipping the order charges, with and without tax: its parcels that count, less its shipping discounts. At placement (`onOrderAfterPlace`) it is the carrier's charge before them, the figure the parcel is recorded with. |
| `shipmentTaxRate()` | `float` | The tax rate of the shipping cost in percent: the combined rate of its tax chain, or, for a charge split over several rates, the parts' rates weighted by the value of the goods each part was split by, rounded once at the third place (21.000 for goods of 10.00 at 6% and 50.00 at 24%), a figure no amount is worked out from. Stated at placement, for the parcel core records before the shipping plugin's `onOrderAfterPlace`. 0.0 anywhere else. |
| `shipmentChargeBasis()`, `shipmentTaxChain()` | | How the shipping figures were formed, and the rates its tax was charged with. The chain is empty for an untaxed charge and for a charge split over several rates. Stated at placement only, for the parcel row. |
| `shipmentTaxMode()` | `?string` | How the shipping's tax was decided, the shipping method's **Shipping tax** at placement: `fixed`, `proportional` or `highest`. Stated at placement only; `null` anywhere else. |
| `shipmentTaxParts()` | `?array` | For a charge split over several rates, its part at each rate, lowest rate first, as the parcel keeps them: `rate`, `name` (the tax rule of the goods at that rate), `items_net` (the goods' value it was split by), `net` and `tax`, each as exact decimal text. Empty for a charge at one rate. Stated at placement only; `null` anywhere else. |
| `paymentMethodId()`, `shipmentMethodId()` | `int` | The chosen methods, 0 for none |
| `paymentMethod()` | `?object` | The record of the chosen payment method |
| `items()` | `array` | The order's lines |
| `payments()` | `Payment[]` | Every payment, refund and authorization row of the order, in the order written |
| `shipments()` | `Shipment[]` | The order's parcels, oldest first |
| `discounts()` | `OrderDiscount[]` | The discounts the order froze when it was placed, in the order they applied. A discount staff took out of the order is not listed. Throws `OrderCurrencyException` when the order names no currency. |
| `contributions()` | `OrderContribution[]` | The charges the order carries beside its goods and its shipping, frozen when it was placed, in the order the totals show them: those plugins added in `onCartTotals`, and the payment method's fee. Throws `OrderCurrencyException` when the order names no currency. |
| `row()` | | For Alfa. Do not call it. |

`Order::of(object $row): self` makes a reader from an order row. Core uses it. An order handed to you is already a
reader.

The number the customer knows the order by: `EmailService::orderNumber(order: $order)`, with the reader you were handed
(`Alfa\Component\Alfa\Administrator\Service\Order\EmailService`). It is the order's id.

A `Payment` reader has `id()`, `orderId()`, `methodId()`, `methodType()`, `type()`, `status()`, `transactionId()`,
`amount()` and `pluginData()`. A `Shipment` reader has `id()`, `orderId()`, `methodId()`, `methodType()`,
`status()`, `trackingNumber()`, `weight()`, `cost()`, `costExcl()`, `taxRate()`, `taxMode()`, `taxParts()` and
`pluginData()`. Both also have
`of()`, which makes a reader from a row as `Order::of()` does, and `row()`, the stored row: on a `Shipment`, for a
carrier that reads a column the reader has no method for.

`Shipment::cost()` and `costExcl()` are what the carrier charged for the parcel. A shipping discount is not in them: it
is one of the order's discounts, and the order's `shipmentTotal()` has it taken off.

`Shipment::taxRate(): string` is the rate the parcel's carriage was taxed at, frozen with its amounts, in percent as
exact decimal text: `'24.000'` for 24 percent, `'13.000'` for a reduced 13 percent, `'0.000'` untaxed. When several
taxes applied it is their combined rate. Read it instead of working a rate out from the rounded amounts, which gives
a wrong rate for a reduced one.

`Shipment::taxMode(): string` says how the parcel's charge was taxed, frozen with it: `'fixed'` (one chain: its
method's own tax rules, or the rate its carrier stated), `'proportional'` (split by the order's goods at each tax
rate) or `'highest'` (the highest rate of the goods). `Shipment::taxParts(): array` is the charge at each rate when it
was split over several, frozen with it: each part as `['rate' => '6', 'name' => 'VAT 6%', 'items_net' => '10.00',
'net' => '0.83', 'tax' => '0.05']`. The nets add up to `costExcl()` and the taxes to the parcel's tax. It is empty for a
charge at one rate, and `taxRate()` is then that rate; for a split charge `taxRate()` is the parts' weighted rate, so a
carrier that reports the tax per rate reads `taxParts()`. It throws `OrderCurrencyException` when the order names no
currency. How a split is worked out is on [Pricing](./pricing.md#a-shipping-charges-tax-chain).

An `OrderDiscount` (`Alfa\Component\Alfa\Site\Service\Order\OrderDiscount`) is one frozen discount. Its money is the
rule's own, frozen at placement, never re-derived from the items' rates, in the order's currency:

| Method | Returns | Meaning |
|---|---|---|
| `amount()` | `Money` | What came off, tax included: the figure the order's totals subtract. A row frozen with no figure tax included answers its figure tax excluded, as the totals read it. |
| `amountExcl()` | `Money` | What came off, tax excluded |
| `tax()` | `Money` | The discount's own tax: `amount()` less `amountExcl()` |
| `kind()` | `string` | `OrderDiscount::KIND_PRODUCT`, `KIND_ORDER` or `KIND_SHIPPING`. A shipping discount reduces the carriage in the order's totals; the others reduce the goods. |
| `name()`, `code()` | `string`, `?string` | The rule's name as it applied; the code the customer entered, `null` for an automatic rule |
| `freeShipping()` | `bool` | Whether the rule granted free shipping |
| `id()`, `cartRuleId()` | `int` | The frozen discount's id; the cart rule it was frozen from (which may have changed or gone since) |

The figures are positive: what came off.

An `OrderContribution` (`Alfa\Component\Alfa\Site\Service\Order\OrderContribution`) is one frozen charge, its money in
the order's currency:

| Method | Returns | Meaning |
|---|---|---|
| `amount()` | `Money` | The charge, tax included: the figure the order's totals add |
| `amountExcl()` | `Money` | The charge, tax excluded |
| `tax()` | `Money` | The charge's own tax: `amount()` less `amountExcl()` |
| `taxRate()` | `string` | The rate it was taxed at, in percent as exact decimal text: `'24.000'`, `'0.000'` untaxed |
| `name()` | `string` | The name the customer read in the totals, in the language of the request |
| `code()` | `string` | The charge's fixed name, as its plugin gave it; `payment_fee` for the payment method's fee |
| `source()` | `string` | Who added it, `group.element.code`. The fee names the payment method's plugin. |
| `id()` | `int` | The frozen charge's id |

A gateway that sends its provider order lines with their tax sends, beside the goods, one line for the shipping, one
per discount and one per charge from these figures, so the tax it tells the provider is the order's. On the order that
`onOrderProcessView` hands you:

```php
$shipping = $order->shipmentTotal(); // the shipping discounts are already off it

if ($shipping->isPositive()) {
    $lines[] = ['name' => $shippingName, 'total' => $shipping, 'tax' => $shipping->subtract($order->shipmentTotalExcl())];
}

foreach ($order->discounts() as $discount) {
    if ($discount->kind() === OrderDiscount::KIND_SHIPPING) {
        continue; // already off shipmentTotal()
    }

    $lines[] = ['name' => $discount->name(), 'total' => $discount->amount()->negate(), 'tax' => $discount->tax()->negate()];
}

foreach ($order->contributions() as $charge) {
    $lines[] = ['name' => $charge->name(), 'total' => $charge->amount(), 'tax' => $charge->tax()];
}
```

A gateway that sends one shipping line per parcel, to state the tax at each rate, reads each parcel's `cost()`, without
the `cancelled` and `returned` parcels, and sends the shipping discounts as lines too, for no more than those costs
together: the order's total never takes the shipping below zero.

Compare the sum of your lines with `$order->total()` before you send them.

### What can go wrong

| What you see | The cause |
|---|---|
| A property such as `$order->total_shipping` is empty | Read with the methods. The reader has no properties. |
| `shipmentTaxRate()` is 0.0, and `shipmentTaxMode()` and `shipmentTaxParts()` are `null`, in a staff action | They are stated only at placement. An order can hold several parcels at different rates. Read the parcel: `taxRate()`, `taxMode()` and `taxParts()`. |
| `getName()` is empty | The order was created without a customer name, for example by an import |

## The total of an order

The orders table has no column for a total. Every total is added up from the order's rows by one formula, in
`OrderTotalHelper`:

```text
total = lines + shipping + plugin charges - cart rules
```

| Part | Where it comes from |
|---|---|
| Lines | The line totals of the order (`#__alfa_order_items`) |
| Shipping | The charges of the order's parcels (`#__alfa_order_shipments`). A cancelled or returned parcel does not count. A cart rule of the shipping class lowers this part, never below 0. |
| Plugin charges | The charges plugins added in `onCartTotals`, stored with the order (`#__alfa_order_contributions`) |
| Cart rules | The item and order rules stored with the order (`#__alfa_order_cart_rule`, not removed), each with its own tax-included figure: for a rule held per line, the sum of its shares of the lines |

Plugin charges are part of the total. Each stored cart rule carries its own tax-included amount; it is never
worked out from the items' average tax.

`OrderTotalHelper` is core's own. A plugin reads the total from the reader (`$order->total()`), and a payment
plugin reads what is still to collect from its base class (`amountToCollect()`, `orderBalance()`), and a carrier
reads it from its own base class too (`amountToCollect()`, as `Money`; see
[Shipping plugins](../plugins/shipment-plugins.md#the-amount-to-collect)). Its public methods, so that you can follow
the code:

| Method | Returns |
|---|---|
| `computeFromArrays(array $items, array $shipments, array $discounts, array $contributions = []): object` | The formula, on rows already loaded. Ten figures as floats: `items_tax_incl`, `items_tax_excl`, `shipping_tax_incl`, `shipping_tax_excl`, `contributions_tax_incl`, `contributions_tax_excl`, `discount_tax_incl`, `discount_tax_excl`, `grand_total_tax_incl`, `grand_total_tax_excl`. |
| `exactFromArrays(...)` | The same ten figures as exact decimal texts |
| `getBreakdown(int $orderId, ?object $order = null): object` | The same from the database, plus `cart_rules` and the shipping cost before shipping rules (`shipping_gross_tax_incl`, `shipping_gross_tax_excl`) |
| `getExactBreakdown(int $orderId, ?object $order = null): object` | The ten figures from the database, as exact decimal texts |
| `getExactTotals(array $orderIds): array` | The totals of several orders, tax included, each an exact decimal text keyed by the order's id: the `grand_total_tax_incl` of `getExactBreakdown()`, read with four queries however many orders there are |
| `getOrderTotal(int $orderId, ?object $order = null): Money` | The total, tax included, in the order's currency, rounded once at the order's scale. An order that names no currency is refused with `OrderCurrencyException`. |
| `getItemsTotal()`, `getShippingTotal()`, `getDiscountTotal()`, `getDiscountTotalExcl()` | One part each, as `Money` in the order's currency. `getShippingTotal()` is the shipping the order charges, after the shipping rules (the breakdown's `shipping_tax_incl`, the figure the order's total and its documents use). The charge before the rules stays in `getBreakdown()` as `shipping_gross_tax_incl`. |
| `activeShipments(array $shipments): array`, `activeShipmentsWhere($db, string $prefix = ''): string` | The parcels that count: all but cancelled and returned ones |

## What a card dispute does to an order's money

The order's money changes at a dispute's **decision**, never while the bank decides: an inquiry, an open chargeback
and a case under review leave the order paid as it was. A loss books a chargeback of the disputed amount and the order
reads owed again by it (its balance is positive; with no refund its payment status reads partial, never refunded); a
win books nothing, and a win after a loss reverses that chargeback. A case opened again keeps its last decision until
the bank decides again. No order status moves at any step. See [Card disputes](./disputes.md).

## Coupons on a placed order

### What it does

`OrderCoupons` (`administrator/src/Service/Order`) adds a coupon code to a placed order, puts a code in place of one
the order holds, or removes one. Staff use it on the order screen: the Coupons card beside the totals lists the codes
on the order, each with what it takes off and a Remove button, and has a code field with the choice of the code it
replaces.

A code added is asked of the rules engine as the storefront asks it: for the order's customer and user groups,
with the rule's dates, targeting and usage limits, and its conditions read on the order's lines as they stand. Only
the code's own rule is asked; the automatic rules were stored when the order was placed. The rule takes off what each
line has left after the discounts already on the order, a line an item rule of the order already lowers is not
lowered by another item rule, and the rule is stored with its share of each line as a rule of the checkout is. It
joins the rules of its class already on the order only when it and every one of them combine with that class.

A code removed keeps its row, marked removed, and its shares: the documents that stated it read them, and the rule's
usage no longer counts it. A code put in place of another is the removal and the addition in one step; when the
addition is refused, the code on the order stays.

### When it is used

The order screen's Coupons card calls it (the tasks `order.addCoupon` and `order.removeCoupon`, which ask the
permission Orders: Edit). `OrderCoupons` itself checks no user right. It carries no `@api` line, so it is core's own:
a call from an extension is outside [the contract](../plugins/calling-core.md#the-contract).

### What you must provide

| Method | Returns |
|---|---|
| `add(int $orderId, string $code, int $replaces = 0): object` | `outcome`: `CouponOutcome::APPLIED` when the code was added, or the reason it was not; `rule`: the `AppliedCartRule`; `ruleId`: its row in `#__alfa_order_cart_rule`; `replaced`: the code it replaced. `$replaces` names the row of the code it replaces, 0 to add it. |
| `remove(int $orderId, int $orderRuleId): string` | `OrderCoupons::REMOVED`, or the reason it was not removed |
| `onOrder(int $orderId): object` | `coupons`: the codes on the order (`id_order_cart_rule`, `id_cart_rule`, `name`, `code`, `value_tax_incl`, `value_tax_excl`, `discount_class`, `free_shipping`, `line_shares`); `changeable`: whether they may change |

```php
use Alfa\Component\Alfa\Administrator\Service\Order\OrderCoupons;
use Alfa\Component\Alfa\Site\Service\CartRules\CouponOutcome;

$result = OrderCoupons::add(orderId: $orderId, code: 'WELCOME10');

if ($result->outcome !== CouponOutcome::APPLIED) {
    // $result->outcome says why: a CouponOutcome constant, or one of OrderCoupons' own.
}
```

### What happens next

The change is made under the order's row lock (and the rule's, for a code added, so that two uses of a rule's last
use queue), written with an entry in the order's History (`coupon.added`, `coupon.edited`, `coupon.deleted`), and
commits whole or not at all. The order's total follows at once: it is added up from the stored rules.

Documents already issued keep what they state. The next invoice states each line's share of the order's rules for the
quantity it invoices. What an invoice issued before the change stated against the order now is the correction's: a
credit note grants a code added, another sales document reverses one removed ([Documents](documents.md#discounts-line-by-line)).

### What can go wrong

| Outcome | Meaning |
|---|---|
| `CouponOutcome::NOT_FOUND`, `UNPUBLISHED`, `NOT_YET_ACTIVE`, `EXPIRED` | No rule has the code, or its rule is not live |
| `CouponOutcome::USAGE_LIMIT_REACHED`, `CUSTOMER_LIMIT_REACHED` | The rule's uses are spent, in all or for this customer |
| `CouponOutcome::REQUIRES_LOGIN`, `NOT_ELIGIBLE` | The rule is limited per customer and the order is a guest's, or the rule is for other customers or groups |
| `CouponOutcome::CONDITIONS_NOT_MET` | The order's lines do not meet the rule's conditions. Nothing is kept for later. |
| `OrderCoupons::ON_ORDER` | The code is already on the order |
| `OrderCoupons::NOT_COMBINABLE` | A rule of the code's class is on the order and the two do not both combine with that class |
| `OrderCoupons::NOTHING_OFF` | The rule takes nothing off the order: the lines it covers are left out of it or have nothing left |
| `OrderCoupons::SHARES_NOT_KEPT` | The order holds an item or order discount stored as one figure for the whole order, without shares of its lines; its codes stay as they are |
| `OrderCoupons::GONE` | The code named is not on the order |

An exception means the change was not written; nothing on the order moved.

## Notes and the History

### What it does

An order carries three kinds of note, each for its own reader, and a History of what happened to it.

| Note | Written by | Read by | Kept in |
|---|---|---|---|
| The customer's note to the shop | A REST client that creates or changes the order (`customer_note`, a marketplace order's note for example) | Staff, in the orders list's **Quick view**, and the REST API | `#__alfa_orders.customer_note` |
| The internal note | Staff, on the order screen: **Order details**, **Internal Note**, also when they create an order | Staff alone. The orders list marks an order that has one with a note icon beside its number, whose hover text is the note, and the **Quick view** prints it in full. It is never in an e-mail, on the customer's pages or in the REST API, which refuses a create or an update that carries `note`. | `#__alfa_orders.note`. Each save of it is a History entry. |
| A note to the customer | Staff, with a status change on the order screen or with the status e-mail sent again; a REST client with a status change (`note_to_customer`, see [Orders](../api/orders.md)) | The customer, in that one e-mail, after its opening text; the staff the status tells, in their copy | The History entry of the change or of the send, and the task of the e-mail |

### When it is used

- Staff move an order to another status and tell the customer something with it: a delivery date, a parcel split in two.
- Staff send the e-mail of the order's present status again, with or without a note, for example after the customer
  lost it.
- Staff keep a note on the order for each other.

### What you must provide

**A status change with a note.** On the order screen, choose another status in the status field of **Order details**.
While the chosen status differs from the stored one, two fields show under it:

| Field | What it does |
|---|---|
| **Note to the customer** | Plain text, at most 2,000 characters. It goes into the e-mail of this status change, after its opening text, and is kept on the History. Empty for none. |
| **Notify the customer by e-mail** | Ticked by itself when the chosen status e-mails the customer, each time the status field is changed. Untick it to make this change without the customer's e-mail: the staff the status tells still get theirs. Tick it on a status that does not e-mail the customer to send that status's e-mail to the customer this once. |

Saving the order makes the change, which needs the permission **Orders: Change State**. In code the same two choices
are `Transition::customerNote()` and `tellCustomer()` or `silentCustomer()` (see [Transition](#transition)); a
change made without the box (the orders list's status select, the REST API without `notify_customer`) leaves the
customer's e-mail to the status.

**The status e-mail sent again.** While the status field holds the stored status, the **Status e-mail** card under
**Order details** sends the e-mail of the present status again: to the customer, whatever the status says about the
customer, and to the staff the status tells, with the order as it stands now. Its **Note to the customer** goes into
that e-mail alone, after the opening text, and is kept on the History. The button is **Send the status e-mail again**.
The card needs **Orders: Edit**; for an order with no customer e-mail address it says "The order has no customer
e-mail address, so its status e-mail cannot be sent." and offers no button. The send is recorded on the History in the
operator's name before the e-mail's own entry, and written to Joomla's User Actions Log with the address. The operator
then reads where it ended: sent ("The e-mail for the status Shipped was sent again to anna@example.com."), not sent,
with the reason and the number of the task, or still being sent, with the number of the task.

**The internal note.** **Order details**, **Internal Note**, saved with the order.

### What happens next

The order screen's **History** tab lists the order's entries newest first, at most 100 (`OrderModel::HISTORY_SHOWN`).
When the order has more, a line under the list says so: "The newest 100 of this order's 140 history entries are shown:
the history shows at most 100." The older entries stay stored. Buttons above the list show one kind at a time: **All**,
**Order**, **Products**, **Payments**, **Shipments** and **Coupon**.

Each entry carries a badge of what was done, so a status change and its e-mails are told apart at a glance: a status
change, a refused status change, and an e-mail sent, sent again, held, failed, or not sent to a recipient who can no
longer log in to the administrator, each in a colour of its own. Beside it stand a badge of what the entry is about (the
order, a product, a payment, a shipment, a document, the stock, the downloads, a coupon or a dispute) and the status the
order had at that moment. Under them stand the entry's line, who did it, and **Details**, which opens the entry's facts.

Every entry Alfa Commerce writes reads in the language of the administrator who opens the tab. The lines say what was
told:

| Entry | Its line |
|---|---|
| The order was created | "Order created in the status New", and "from a customer's cart that staff took over" when staff had taken over the cart |
| An unpaid order in a status that requires payment | "Order created unpaid in the status Shipped, which requires payment", or "The order entered the status Shipped, which requires payment, with 40,00 € still due" |
| The customer's name or e-mail corrected | "Customer details corrected:", then each one with its value before and after |
| An edit of the order | "Order edited:", then each field: the payment and the shipping method with the one before and the one after, every other field by its name alone |
| A product added, edited or removed | "Product added: Shirt x2 at 12,40 € each", "Product Shirt edited:" and what changed, or "Product removed: Shirt x2 at 12,40 € each. Its stock was put back." |
| A coupon added, replaced or removed | "Coupon SPRING added:", "Coupon SUMMER added in place of SPRING:" or "Coupon SUMMER removed, with what it gave:", then the discount, free shipping or both |
| A payment or a shipment edited | "Payment #7 edited:" or "Shipment #4 edited:", then what changed |
| A document issued, voided or replaced | "Invoice INV-12 issued", "Invoice INV-12 voided:" and the reason, or "Invoice INV-12 replaced by INV-13:" and the reason |
| The stock moved for a status change | "Stock for the change from New to Shipped:" or "Stock matched to the status Shipped:", then the quantity deducted, the quantities put back and released from hold, or "held for the order, not deducted" |
| The purchased files | "Downloads granted: 2", "Downloads revoked: 2", or "Downloads of Shirt reduced or revoked after a change to it: 1" |
| A status change | "Status changed from Processing to Shipped by Anna", then "Note to the customer:" and the note when there is one, and "The customer is e-mailed about it." or "The customer is not e-mailed about it." when the change chose for the customer |
| A status change that was refused | "Status change from Processing to Shipped by Anna refused: the status "Shipped" requires payment, and 40,00 € is still due. Record the payment, or choose another status." |
| A status change whose stock was not moved | "Stock was not moved for the change from Processing to Shipped:", then why, and what brings the movement: **Apply outstanding stock movements** in **Background**, or a stock identity recorded for the product on the **Inventory audit** page. When a stock plugin refused it, the line says so and quotes the plugin's own words. |
| A status change whose follow-up work failed | "The order entered the status Shipped, but the work that follows the change failed. The reason is in the orders log." |
| The e-mail of a change | Who it reached and when, with the note it carried |
| The status e-mail sent again | "Staff sent the e-mail for the status Shipped again (task #12).", with the note when there is one |
| A save of the internal note alone | "Internal note saved:" and the note, or "Internal note cleared." |
| A refund of the payment provider that is not in the books | What the provider reports, with its refund ID, and why the books do not take it where the entry holds it, then "No other refund starts on this order until report reservation:8 is recorded, reconciled to an existing refund, or resolved as a duplicate or invalid report." |
| A refund the payment provider could not make | "Refund #8: the provider's refund re_1 failed", with the provider's reason when it gives one, then "The amount stays reserved for the next try, refund request rk-1." |
| A refunded payment set back to completed | Which refund no longer stands, that the refunds that stand no longer cover the payment, and that what the refund set off earlier was not reversed |
| A refund the payment provider reports, resolved by staff | That it was resolved as one of the order's refunds, already in the books, or as a duplicate or invalid report, with the note of who resolved it |

An edit says each field it changed and, where the value can be said, from what to what: "Payment #7 edited: Amount from
20,00 € to 25,00 €; Payment method from Bank transfer to Card". An amount is in the order's currency, a status, a method
and a document stand by their name or number, a product by the name the order holds, and an empty value is "None".

**Details** lists the entry's facts, each field by its label; for an edit it is a table of every field it changed, with
its value before and after. What a fact says there:

| Fact | How it reads |
|---|---|
| A code of Alfa Commerce: a discount's class, a payment's type and state, a price change, where the order was placed from, what the shipping was charged on | The words its own screen has for it |
| An order status, a document's type, a payment plugin, who did it | Its name |
| Facts kept together: the order's totals, a customer's name and e-mail, a status with its claim on the stock, the changes an entry holds | One by one, each with its label: "Order total with tax: 37.2; Order total without tax: 30". A change reads from what to what. |
| Anything else: an amount, a number, a reference, a rule of the shipping tax | As it is stored |

An entry an earlier version wrote reads the same way where it holds what the line needs, else in the words it was stored
with. The entry of an extension always keeps the extension's own words.

The e-mail entries themselves are listed on [Order e-mails](../architecture/order-emails.md#the-entries-on-the-orders-history).

**Where it is kept, for developers.** Every entry is a row of `#__alfa_order_activity_log`: `id_order`, `event`
(`entity.action`, for example `order.status_changed`, `order.email_resent`), the status and the employee as they were,
a `summary` (core's in English), and `context`, the entry's facts as JSON. A status change's context holds `old_status`,
`new_status`, `actor`, `note` (the History's sentence), `note_to_customer` when there is one, and `customer_emailed`
when the change chose for the customer (`tellCustomer()`, `silentCustomer()` or `silent()`). The e-mail task carries
the note in its payload, so a retry sends the same note.

The readers are core's own: `OrderModel::getOrderActivityLog()` reads the newest entries, by default
`HISTORY_SHOWN` of them, `countOrderActivity()` counts them all, `getOrderActivityByEvents()` reads every entry of named
events with no limit (the REST API reads the History the customer may see that way), and `OrderHistoryHelper::line()`
words an entry. The note to the customer of a change reaches no event: `onOrderStatusChange` carries the History's note
alone.

**The entry of an extension.** An extension writes an entry of its own with `OrderModel::logOrderActivity()` (see
[The order's history and the notification bell](../plugins/calling-core.md#the-orders-history-and-the-notification-bell)).
What staff then read:

| Part | How it reads |
|---|---|
| The line | Core's own events are said from the event and its context, in the reader's language. The event of an extension shows its `summary` as it was stored, to every reader: write it as staff should read it. |
| The badges | The two parts of `event`. A name core knows (`payment`, `captured`) reads by its label, any other as you wrote it. |
| **Details** | Each value of `context` beside the name of its field. A field core writes shows by its label, one of your own by the name you gave it. A value kept with `NotificationText::pack()` is said in the reader's language, and so are `true` and `false`. Under a field name of core's own, a code core knows reads by its label (`transaction_status`: `completed`). Any other value, and a group of facts, shows as it was stored. |

```php
use Alfa\Component\Alfa\Administrator\Helper\NotificationText;
use Alfa\Component\Alfa\Administrator\Model\OrderModel;

OrderModel::logOrderActivity($orderId, 'payment.captured', 'Payment captured at the bank', [
    'reason' => NotificationText::pack(NotificationText::from('plg_alfa_thanks', 'PLG_ALFA_THANKS_CAPTURE_REASON')),
], $paymentId);
```

### What can go wrong

| What you see | The cause |
|---|---|
| The fields **Note to the customer** and **Notify the customer by e-mail** do not show | The status field holds the order's stored status: there is no change to tell. Use the **Status e-mail** card. A new order, which opens in its status, has neither. |
| The box was ticked and the customer got nothing | The status has no customer e-mail texts in the order's language or in the default content language. The customer's part of the e-mail fails with "The status #N has no customer e-mail texts (Order statuses, the Customer tab), so nothing was composed for the customer." and the History says **E-mail failed**. |
| The **Status e-mail** card is missing | The operator does not hold **Orders: Edit**, or the order is not saved yet |
| An old entry is not on the **History** tab | The tab shows the newest 100. The entry is still stored. |
| A REST create or update is refused for `note` | The internal note is written on the order screen only |

## What the customer chose on a line

### What it does

A line of an order keeps what the customer chose on the product: the variant's values, the options from a list, and
what was typed or composed in a field of an extension. The order keeps them as they were when it was placed, in every
language of the shop, so a later change of the catalogue does not change the order. They show under the product's name:

| Where | What shows |
|---|---|
| The order's page and the order completed page | Each choice by its name and its value |
| The order's e-mails | The same, in the language of the e-mail |
| The documents | The same, in the language of the document, on the documents issued from the order (see [Documents](./documents.md#what-the-customer-chose-on-each-line)) |
| The order screen and the order builder | Every choice of the line |

On the customer's page, in the e-mails and on the documents, a value of the variant that the product's name already
says is not printed again under it. The order screen and the REST API give every choice.

What a customer typed or composed in a field of an extension shows in the words that extension gives for it. A field
whose extension gives no words shows by its name alone; on the order screen it reads "Configured".

### For a template override

The choices are the rows of `#__alfa_order_item_fields`. One reader gives them everywhere, `LineChoices`
(`administrator/src/Service/Order/LineChoices.php`), and an override of the order's page or of the e-mail's products
table calls it as the shipped layouts do:

| Method | What it gives |
|---|---|
| `LineChoices::of(object $line): array` | Every choice of the line, in order, each an object: `id_item_field` and `id_item_field_value` (either `null` once the catalogue lost it), `label`, `value` (empty for a field with nothing to say), `impact_amount` (what it added to the unit price, a stored decimal) and `in_name` (whether the line's name already says it) |
| `LineChoices::printed(object $line): array` | Those the name does not say, each as a text, `Label: value` or the label alone |
| `LineChoices::sentence(object $line): ?string` | The same as one text on one line, cut after 1000 characters, for a document's line; `null` when there is none |

`$line` is a line of `OrderHelper::getOrderItems()`, which attaches its choices in the language of the request.
`OrderHelper::linesIn(array $items, string $language): array` gives copies of those lines, their names and their
choices, in another language of the shop, as the e-mails and the documents ask for them.

The texts are plain, and customers type some of them: a layout that prints one escapes it.

```php
use Alfa\Component\Alfa\Administrator\Service\Order\LineChoices;

foreach (LineChoices::printed($line) as $choice) {
    echo '<li>' . htmlspecialchars($choice, ENT_QUOTES, 'UTF-8') . '</li>';
}
```

An item field plugin says the words with `setWords()` in `onPrepareForCart` (see
[Item field plugins](../plugins/item-field-plugin-events.md#onprepareforcart)). Over the REST API each line of an
order has `choices` (see [Orders](../api/orders.md)).

## The orders list and the order screen

### What it does

**The orders list** (Sales, **Orders**) marks an order that needs a look with one badge beside its number, with no
column of its own. The badge counts the order's reasons, its hover text names them, and it is red for a defect and
amber for work:

| Reason | Colour | When |
|---|---|---|
| **Reconciliation drift** | Red | The order's documents do not match its lines and charges (see below) |
| **No currency** | Red | The order names no currency, so none of its figures can be stated |
| **Overpaid** | Amber | The shop holds more than the order asks |
| **Unsettled credit note** | Amber | A credit note of the order is not settled (refunded, or paid into the customer's credit), or only in part |

The badge of each row is worked out from the order's own facts while the page is drawn, for all the page's orders at
once. An order with an internal note carries a note icon beside its number too (see
[Notes and the History](#notes-and-the-history)).

**The Reconciliation and Overpaid filters** (**Needs reconciliation**, **Overpaid**) read a stored result instead: the
orders that the reconciliation check found when it last ran. The check is a background job, "Check the orders against
their documents and payments" (`order.reconciliation`), that walks every order by id, a batch at a time (100 orders in
its first step, then as many as the runner sizes by the time the last batch took), judges each order that can carry a
verdict (one with an issued document or a completed payment) with the facts the order screen reads, and keeps the
orders that need reconciliation, with the orders that name no currency, and the overpaid orders. While either filter
is on, a note above the list says "The orders this filter lists are those the reconciliation check found when it last
ran; each row shows its order as it stands now.", then where the check stands: when it last ran ("Checked 5 minutes
ago (30/11, 14:05)"), that it is running or waits to start, that the result may be out of date ("Payments, documents
or order lines changed 2 minutes ago (30/11, 14:08), after the check: the result may be out of date."), or that it
failed, with the next scheduled check and **Check again**. A change to an order's payments, documents or lines marks
the result out of date and owes a run 10 minutes later (`ReconciliationStore::CHANGE_MINUTES`); the changes made
before it starts join it, so that a burst of changes is judged once, and a change made while it runs has it check once
more from the start when it ends. While that run waits, the note says when it
starts ("A check starts at 30/11, 14:18; the last complete result is shown below until it ends.") and the button reads
**Check now**: it makes the waiting run due at once, with no second run. An administrator page left open asks for the
run at its start, so it starts on time with no cron. The Dashboard's **Reconciliation** tile and the notification bell
read the same stored result, and the tile offers **Check now** too while the run waits. How a stored result is kept
and read is on [Background work](../architecture/background-work.md).

**The order screen** has two tabs, **Order** and **History**, and one tab for each fieldset a plugin adds. The **Order**
tab holds the addresses, **Order details** (the status, its note and e-mail box, the internal note) with the **Status
e-mail** card, and the panels of the order's lines, totals, parcels, payments, disputes, documents and
reconciliation. The **History** tab is described under [Notes and the History](#notes-and-the-history).

The **Reconciliation** panel says whether the order's documents match it (**Reconciled** or **Needs reconciliation**)
and why, and under the reasons it names each issued document that differs, as a link to what corrects it: "From
document INV-0007: issue a correcting document" opens that document's correction, the one the **Documents** panel
offers on its row; "From document INV-0007: Void & Replace" opens its Void & Replace, for a document that states
another tax rate or another item than the order holds, since no amount corrects that (when Void & Replace is not
offered for it, the link is its correction, which says why none is issued). The documents named are the issued sales
documents whose lines claim more than the order holds (a line removed or a charge lowered after the invoice), every
sales document when no document names what differs (a discount given after the invoice), and the documents a mismatch
names. A document whose action is not on the page, for an operator who may not issue documents or a shop whose
documents an outside system issues, is named with no link. See [Documents](./documents.md#kept-as-issued).

On a phone, below 480 px wide, the order's tables fold: each row's cells wrap onto as many lines as the screen needs,
each with its heading above its value, and the row's buttons take a line of their own. The order builder's tables fold
the same way.

### What can go wrong

| What you see | The cause |
|---|---|
| An order is in the list under **Needs reconciliation** and its row shows no red badge | The filter lists what the check found when it last ran, and the order was corrected since: each row shows its order as it is now. Press **Check again**, or **Check now** while a run waits for its start. |
| An order needs reconciliation and is not under the filter | The check has not run since the order changed: a change owes a run 10 minutes later. The note above the list says when the check ran, when the owed run starts, and whether the result may be out of date. |

## Deleting an order, or cancelling it

### What it does

An order that is a record of what happened is **never deleted**. It can only be cancelled. A sale, the money that came
in or went back and the goods that left must stay readable for the shop's books, for the customer and for the bank, and
a document's number may not go missing from its series.

Any one of these keeps the order:

| What the order has | When it keeps the order |
|---|---|
| A document | Always, of any type, a voided one too: it holds its number in the series |
| A payment | When it was completed (**Completed**, or **Refunded** since) and while it is **Authorized**, through a payment provider, from the customer's credit or recorded by hand |
| A refund | When it was completed, and while it is still open: always, except one that failed or was cancelled before it was completed |
| A chargeback or a reversal | Always |
| A [dispute](./disputes.md) | Always, before the bank decides and after |
| A parcel | When it left the shop: **Shipped**, **Delivered** or **Returned** |
| The customer's credit | While the order holds money of it |

A payment, a refund or a parcel in a status Alfa Commerce does not know, or with no status, keeps the order too, and so
does a payment with no type, since what it did cannot be told.

**A status changed afterwards does not undo what happened.** A parcel that left keeps its order when it is set to
another status later, and so does a payment or a refund that was completed, through a payment provider, from the
customer's credit or recorded by hand (one of the Standard method, or with no plugin): the order's History holds each
change. A payment typed as completed by mistake is still corrected, by setting it to **Cancelled**. It stays on the
order, and the order can then only be cancelled.

Every other order may be deleted: one that was never paid, or whose payment failed or was cancelled, with nothing
sent and no document. An order that is a record may still be put in the trash: it leaves the list, and stays there.

### To delete an order

1. In the orders list, tick the order and choose **Move to trash** under **Actions**. It needs the permission Orders:
   Change State. An order with a dispute the bank has not decided stays out of the trash: a warning names it, and the
   other orders ticked go.
2. Show the trash: in **Filter Options**, choose **Trashed orders**.
3. Tick the order and press **Delete Permanently**. It needs the permission Orders: Delete.
4. A popup says what the delete will do. Press its red button.

The popup has, for the orders ticked:

- **the question**, in its header, with how many orders will be deleted ("Delete 2 orders permanently?"), and under it
  "This cannot be undone.";
- **"Will be deleted: 2"**, the orders that go;
- **"Cannot be deleted: 1"**, the orders that are kept, each with the records that keep it. An order that names no
  currency is kept too, and so is one that somebody restored from the trash after it was ticked ("Order #1204 is no
  longer in the trash."): an order is deleted from the trash only;
- **what goes with an order.** Its products, payments, shipments, notes and history go, and its files can no longer be
  downloaded. The details a guest gave go too, unless another order or a cart uses them. Its stock goes back: what was
  taken for it returns, and what is reserved for it is released. The customer's account stays.

Each order is shown with its number, its customer, its total, its date and its status. Each of the two lists names the
first 10 of its orders and says how many more there are.

The red button says how many orders it deletes ("Delete 2 orders permanently") and deletes those alone, so an order that
is kept does not hold back the others. When none of them can be deleted, the header says so and there is only
**Close**. When the server does not answer, nothing is deleted, and the popup says "The server did not say which of the
selected records can be deleted. Try again."

Each order is judged again when it is deleted, and its payment and shipping plugins are asked then, not by the popup. An
order one of them refuses is left out, with the reason. When one of the orders became a record after the popup opened,
none is deleted, and the message names it and what keeps it: "None of the selected orders were deleted. Order #1204 has
document INV-000012, payment #88 (Completed), shipment #31 (Shipped). An order with a document, a payment that was
completed or is authorized, a refund that was completed or is still open, a chargeback, a dispute or a shipment that
left the shop is kept on record, also when a status was changed later. It can be cancelled, not deleted. The other
selected orders can be deleted on their own."

None is deleted either when somebody restored one of the orders from the trash after the popup opened, and the message
names it: "None of the selected orders were deleted. Order #1204 is no longer in the trash."

**To take an order out of the trash,** show the trash, tick the order and choose **Restore from the trash** under
**Actions** (Orders: Change State). An order whose status keeps stock reserved stays in the trash when the product of
one of its lines stopped tracking stock meanwhile: the message names it and says why, and the other orders ticked are
restored.

### To cancel an order

Open the order and give it a status that has the role **Cancellation status**. The stock it held goes back, its
downloads stop, it no longer counts as a sale and its customer is no longer offered **Pay now**. Its lines, payments,
parcels, documents and History stay.

Cancelling returns no money: refund what was paid from the order, or void a payment the provider holds with the
payment plugin's own button.

A cancelled order takes no new payment from the shop's pages: the payment page turns away the buyer who placed it
too (see [Paying an order again](./payments-and-shipments.md#paying-an-order-again)). A payment the provider had
already taken can still come in. It is recorded, the order stays cancelled, and staff get a notification of the
Payments group ("Order #1204: a payment came in while the order is cancelled") with the amount and the payment:
return the money from the order, or move the order to another status. The same is said of an order in the trash.

Cancelling cancels no parcel either, and asks no carrier. When a carrier may still hold a parcel of the order, the
save says so in a warning that names each one with its status and its tracking number: the parcels that left the shop
and are neither delivered nor returned (**Shipped**), and the ones still in the shop (**Pending** or **On Hold**) that
have a tracking number ("One shipment of order #1204 was not cancelled with the order, and no carrier was asked:
shipment #31 (Shipped, tracking number 1234567890). ..."). A parcel that waits in the shop with no tracking number is
not named. Cancel such a parcel with its carrier, or set it to **Cancelled** in its window, which asks its shipping
plugin (see [A parcel's carrier is asked first](#a-parcels-carrier-is-asked-first)). The warning comes when the order
enters a cancellation status, not when it moves from one to another. The REST API says the same in `meta.warnings`
(see [The status](../api/orders.md#the-status)), and when a customer cancels their own order the notification staff
get names the parcels too.

### A payment or a parcel of the order

A payment or a parcel is deleted from its own window, with the permission Orders: Edit. The window's **Delete** asks in
a popup first; of a parcel it says that the products in it stay on the order and are then in no shipment. What makes the
order a record stays on it there too, and the message says what stands in the way and what to do:

| The row | Deleted from its order | Otherwise |
|---|---|---|
| A payment | When it is pending, failed or cancelled and was never completed | One that was completed stays, whatever its status is changed to later. It is refunded when the money goes back to the customer, and set to **Cancelled** when it was recorded by mistake. One that is **Authorized** stays while its money is expected: when the provider holds the money, release it with the payment's own actions; one recorded by hand is set to **Cancelled** when the money will not come in. It can be deleted then. |
| A payment that a refund names | When every such refund failed or was cancelled, and the row above allows it | A refund that did not go through is set to **Failed** or **Cancelled** first |
| A refund | When it failed or was cancelled, and was never completed | One that is still open keeps its amount set aside: set it to **Failed** or **Cancelled** when it will not be completed. While a provider refund report about it is open, the report is settled first. One that was completed stays; when the provider reports that it failed, use its action **Record failed refund**. |
| A payment or a refund with no status, or with one Alfa Commerce does not know | Never as it is | It stays until its status is set: when its money did not move, set it to **Cancelled**, then delete it. One with no type stays until its type is chosen and saved. |
| A reversal, a chargeback, a payment one of them names, and a payment with a dispute | Never | |
| A parcel | While it has not left: pending, on hold, or cancelled before it left | One that left stays ("Shipment #31 was not deleted: it left the shop, so it stays on the order (its status now: Shipped). ..."). One recorded by mistake is set to **Cancelled**. One with no status, or with one Alfa Commerce does not know, stays until its status is set: when it did not leave, set it to **Cancelled**, then delete it. |

A payment or a parcel also stays with the order it was recorded on: its window never saves it under another order
("Shipment #31 belongs to order #1204 and stays there. Nothing was saved.").

### A parcel's carrier is asked first

Before staff delete a parcel, set it to **Cancelled** or move it to another shipping method, in its window or over the
REST API, Alfa Commerce asks the shipping plugin recorded on it. While the parcel is booked with its carrier the plugin
may refuse, and staff read its reason ("Shipment #31 was not changed. The plugin Example Courier refused: ..."). With
no objection the change is made. A parcel recorded with no plugin is changed without a question, and so is a parcel the
plugin changes itself. A save whose status is none of the parcel's statuses, letter for letter, is refused and the
plugin is not asked, about a move in the same save either.

When that plugin is disabled or not installed, nobody can be asked:

- the delete is refused, and the message says to enable or reinstall the plugin, or to set the parcel to **Cancelled**;
- the change to **Cancelled** and the move are made, and staff read that the carrier was not asked: when the parcel is
  booked, cancel it with that carrier.

A shipping plugin answers in [onAdminShipmentCancel](../plugins/shipment-plugin-events.md#onadminshipmentcancel).

### A payment's plugin is asked first

Before staff delete a payment, set it to **Cancelled** or **Failed**, or move it to another payment method by hand, in
its window or over the REST API, Alfa Commerce asks the payment plugin recorded on it. While its provider can still
take the money the plugin may refuse, and staff read its reason ("Payment #57 was not changed. The plugin Example Pay
refused: ..."). With no objection the change is made, and when the plugin has something to say about it staff read that
as a warning ("Payment #57, from the plugin Example Pay: ..."). A payment recorded with no plugin, a refund and a
payment the plugin changes itself are changed without a question, and so is a payment that is cancelled or failed
already and is saved again on its own payment method. A change Alfa Commerce's own rules refuse is refused in its own
words and the plugin is not asked: the plugin may cancel at its provider when it answers, so it is not asked about a
change those rules keep from being made.

A payment or an authorization that its gateway collected, or that carries the provider's transaction id, keeps its
payment method by those rules. So the move that asks is the move of one the provider has not named yet: a card payment
that still waits, given to a method whose payments staff record by hand. After the move the payment is the new
method's: its plugin is the one asked from then on. One save can move a payment and change its amount, its status or
its type: the order's money rules judge that as the save is written, after the plugin's answer.

When that plugin is disabled or not installed, nobody can be asked:

- the delete is refused, and the message says to enable or reinstall the plugin, or to set the payment to
  **Cancelled**;
- the change to **Cancelled** or **Failed**, and the move to another payment method, are made, and staff read that the
  provider was not asked: when the provider can still take the money for the payment, cancel it there.

A payment that changed while its plugin was asked is not written: staff are asked to open the order again.

A payment plugin answers in [onAdminPaymentCancel](../plugins/payment-plugin-events.md#onadminpaymentcancel).

### For developers

`OrderEvidence::refusal(array $orderIds, int $selected = 1, bool $locked = false): ?DeleteRefusedException` is the
rule of the records. It answers `null`, or the refusal with every reason of every order in one sentence: `getMessage()`
is escaped for the back office, `plain` is the text. It only reads. It carries no `@api` line: a plugin has no need to
ask it, since core refuses such an order before the plugin is asked.

`OrderEvidence::records(array $orderIds, bool $locked = false): iterable` reads the same rule for each order: the
records that keep it, in words, keyed by the order's id. An order that nothing keeps is not in it.

`OrderTrash::refusal(array $orderIds, int $selected = 1, bool $locked = false): ?DeleteRefusedException` is the other
rule, that an order is deleted from the trash only. It answers `null`, or the refusal that names the orders outside the
trash. `OrderTrash::outside(array $orderIds, bool $locked = false): array` gives the ids of those orders. Both only
read, and both are core's own.

The popup of the orders list is the answer of `OrderDeleteCheck::answer(array $orderIds): array`: `deletable` (the ids
the red button sends), `title`, `confirm` (the red button's words, `''` when no order can be deleted) and `html`. The
list asks for it with the task `orders.deleteCheck`, a POST of `cid` with the form token, by a user with Orders: View
and Orders: Delete. It writes nothing and asks no plugin. The layout of the popup's body is the administrator layout
`order.delete_check`.

A delete of orders runs in this order, from the list and over the REST API:

1. The permission Orders: Delete.
2. `OrderEvidence::refusal()`. An order that is a record is refused here, with the whole selection, and no plugin is
   asked. An order that names no currency is refused next, and then, by `OrderTrash::refusal()`, one that is not in the
   trash.
3. `onAdminOrderDelete`, for each payment and each parcel of each order, at the plugin recorded on it (see
   [Payment plugins](../plugins/payment-plugin-events.md#onadminorderdelete) and
   [Shipping plugins](../plugins/shipment-plugin-events.md#onadminorderdelete)). An order a plugin refuses is left
   out, and the others go on. The list and the REST API name the order, the plugin and the plugin's reason. A plugin
   that throws an error ends the whole delete and nothing is deleted: "Could not delete the order. No changes were
   made.", its reason in the orders log.
4. `onAlfaAdminBeforeDelete`, then Joomla's `onContentBeforeDelete` for each order. A refusal here stops the whole
   delete, and so does a listener that fails: "Could not delete the order. No changes were made.", its reason in the
   orders log.
5. The orders are locked, and `OrderEvidence::refusal()` and `OrderTrash::refusal()` are asked again, so that a payment
   completed meanwhile keeps its order, and an order restored meanwhile is not deleted. A payment or a parcel written or
   changed since its plugin was asked stops the delete ("Nothing was deleted: a payment or shipment changed while the
   delete was running. Check the order and try again.").
6. The stock goes back, the order's rows are removed, and the delete is committed.

Two methods that each answered a part of the rule no longer exist: `OrderModel::ordersWithDocuments()` and
`PaymentLedger::orderDeleteRefusal()`. `PaymentLedger::returnOpen(int $orderId): bool` answers the other question the
second one was used for: whether money of the order may still go back on its own, because a refund is not settled or
the bank has not decided a dispute. [Pay now](./payments-and-shipments.md#paying-an-order-again) asks it, and so does
the payment step of an order just placed. All of them are core's own.

### What can go wrong

| What you see | The cause |
|---|---|
| "This order cannot be deleted. Order #1204 has ..." | The order is a record. Cancel it. |
| The popup of **Delete Permanently** lists an order under "Cannot be deleted" | The order is a record, and the popup names what keeps it: cancel it. Or somebody restored it from the trash after it was ticked, and the popup says so. The red button deletes the other orders. |
| "None of the selected orders were deleted. ..." after the popup's red button | One of the orders became a record while the popup was open, or somebody restored it from the trash, and the message names it. Tick the other orders and press **Delete Permanently** again. |
| "Order #1204 was not deleted. Alfa Commerce asks the payment or shipping plugin ... before deleting one of its orders, and that plugin ..." | The plugin recorded on a payment or a parcel is disabled, missing or cannot start: enable or reinstall it. Or it is enabled, and its **Access** is a view level your account does not hold: give it one your account holds. Then delete the order again. |
| "Order #1204 was not deleted. The plugin ... refused: ..." | The payment or shipping plugin recorded on the order refused the delete, and the message gives its reason, or says that it gave none. The other orders you ticked are deleted. |
| "Could not delete the order. No changes were made." | A plugin that is asked before a delete failed, or the delete itself did. Nothing is deleted, none of the other orders you ticked either. The orders log (`com_alfa_orders.php`) has the reason. |
| A payment or a parcel set to **Cancelled** still keeps its order | The payment had come in, or the parcel had left the shop, before. The History holds it. Cancel the order. |

## OrderStatusHelper

Order statuses are made by the merchant. No status has a fixed id. Code that needs "the first status" or "is this
order cancelled" asks this helper. It only reads, and it remembers its answers for the rest of the request.

| Method | Returns |
|---|---|
| `getInitialId(): ?int` | The status a new order starts in. When none is marked, the first published status in the merchant's order. `null` when there is no status. |
| `isInitial(?int $statusId): bool` | Whether this is that status |
| `getCancelledIds(): array`, `isCancelled(?int $statusId): bool` | The cancelled statuses. There can be several: "Cancelled", "Returned", "Refunded". |
| `getCompletedIds(): array`, `isCompleted(?int $statusId): bool` | The completed statuses. There can be several. |
| `getCustomerCancelId(): ?int` | The status that holds the **Customer cancel status** role, as stored, whatever its state: the status a customer's cancel moves an order to. `null` when no status holds it; there is no fallback. Whether a cancel may move an order there is `CustomerCancel::target()`'s question (see [The customer's account](./customer-account.md#cancelling)). |
| `getById(?int $statusId): ?object` | One status row, or `null` |
| `customerName(int $statusId, string $langTag = ''): string` | The name customers read: the customer-facing name in that language, else the internal name in that language, then the default language the same way. See [The customer's account](./customer-account.md#the-name-of-a-status). |
| `getAll(?string $orderBy = null): array` | Every status row, keyed by id |
| `clearCache(): void` | Forgets the remembered answers. For code that has just changed a status row. |

In a listener of `onOrderStatusChange` you do not need it: the event has `enteredCompleted()`, `enteredCancelled()`,
`leftCompleted()` and `leftCancelled()`.

## OrderHelper and OrderHistoryHelper

Both are core's own and serve the order screen of the back office.

| Class | Public methods | What they do |
|---|---|---|
| `OrderHelper` | `getOrderItems(int $orderId, ?Currency $currency = null): array`, `attachOrderItemFields(array $items): void`, `buildOrderPriceContext(int $orderId)`, `searchProducts(string $searchTerm, PriceContext $context, int $limit = 20): array`, `getProductById(int $productId, PriceContext $context, int $quantity = 1): ?object` | Read an order's lines with their amounts as `Money`, attach the field values kept on each line, and price an item for the order's customer when staff add a line. It reads only: order lines are written by the order model. |
| `OrderHistoryHelper` | `line(object $entry, object $order): string`, `details(array $context, string $event = ''): array`, `fieldValue(string $name, mixed $value, string $event = ''): string`, `fieldLabel(string $name): string` | Turn one stored History entry into the sentence and the details staff read. They change nothing. `details()` gives each field of the context as its label (`fieldLabel()`) and what it says (`fieldValue()`), both in the reader's language. `$event` is the entry's event: only with an event of core's own are the facts kept together taken apart, and the words used that core alone stores a code for. A field your extension writes into an entry keeps its own name, so name it in words if staff read it. |

`OrderHelper` has no `getOrder()` and no `setOrderItems()`: read an order through [the order reader](#the-order-reader).

An extension writes an entry of its own to an order's History with `OrderModel::logOrderActivity()` or
`logOrderActivityStrict()`. See
[The order's history and the notification bell](../plugins/calling-core.md#the-orders-history-and-the-notification-bell).

## StockPolicy

Every order status carries a **claim**: what an order in that status asks of the stock. `StockPolicy::claimFor()`
is the one place that answers it.

| `claimFor(int $statusId)` returns | When | What it means |
|---|---|---|
| `StockPolicy::CLAIM_NONE` | A cancelled status | The order holds nothing. What was taken is put back and every reservation is let go. |
| `StockPolicy::CLAIM_RESERVATION` | A status that keeps the goods in stock | The goods stay on the shelf, set aside for the order |
| `StockPolicy::CLAIM_PHYSICAL` | A status that removes the goods from stock, and any status Alfa does not know | The goods are taken from stock |

`StockPolicy` never writes a stock figure itself. It tells the stock service what to do, and the stock service
announces the stock events. See [What decides which of them happens](../events/stock-events.md#what-decides-which-of-them-happens).

It is core's own. `OrderCreator` and `Transition` call it for you. Its other public methods
(`getDefaultOrderStatus()`, `shouldDeductStock()`, `handleStatusTransition()`, `reconcileOrderClaim()`,
`deductOrderStock()`, `restoreOrderStock()`) move stock and are not for an extension.

There is no `OrderStockHelper`, and the `stock` column of an item is written by the stock service alone.

## The two locks

### What they are

A **lock** makes a second request wait or step back, so that two requests do not do the same thing at the same
moment. These two step back at once: they do not wait.

| Lock | What it guards | Signature |
|---|---|---|
| `OrderMoneyLock` | One capture or release of a payment at a time, per order | `OrderMoneyLock::run(int $orderId, callable $work): bool` |
| `ShipmentBookingLock` | One booking with the carrier at a time, per shipment | `ShipmentBookingLock::run(int $shipmentId, callable $work): bool` |

Both run your function while holding the lock, and return `false`, without running it, when another request holds
the lock.

### When they are used

Their class comments address plugins: a gateway for `OrderMoneyLock`, a carrier for `ShipmentBookingLock`. The comment
of `ShipmentsPlugin`, the shipping plugins' base class, shows a carrier's booking inside `ShipmentBookingLock::run()`
(see [One booking at a time](../plugins/shipment-plugins.md#one-booking-at-a-time)). Core itself takes neither, and
the standard plugins do not take them either: neither `run()` has a caller anywhere in the code. The base classes have
no method that reaches them, so a plugin that uses one calls the class. There is no shipped example of either.

| Your plugin | What the class comment says |
|---|---|
| A payment plugin that captures or releases an authorized payment | `OrderMoneyLock`. The gateway takes the lock with `run()`, checks the payment's state, records the operation it is about to send and books it, and releases the lock before any call to the provider: "the lock is never held across a call to the provider". |
| A shipping plugin that books a parcel with the carrier | `ShipmentBookingLock`. The comment says the carrier runs the whole booking inside `run()`: it reads whether the shipment is booked, asks the carrier and records the parcel. |

**A refund needs no such lock.** A refund is set aside in the books before the provider is asked
(`reserveRefund()`), and no lock is held while the provider is called. The class comment adds that a gateway may
still hold `OrderMoneyLock` around its own log write and booking, never across the call to the provider. See
[A refund through a provider](../plugins/payment-plugin-money.md#a-refund-through-a-provider).

### What you must provide

```php
use Alfa\Component\Alfa\Administrator\Service\Order\OrderMoneyLock;

$ran = OrderMoneyLock::run($orderId, function () use ($paymentId): void {
    // The work that must not run twice for this order: check that the payment
    // can still be captured, and book the result.
});

if (!$ran) {
    // Another request is working on this order's money. Nothing ran. Tell staff to try again.
}
```

### What happens next, and what can go wrong

| | |
|---|---|
| **What they guarantee** | The same request may take the same lock again. A request that stops frees its lock. Follow-up work that Alfa records while the lock is held (an order moved by a settled payment, an e-mail) runs after the lock is released. |
| **What they refuse** | An id of 0 or less: `RuntimeException`. A lock the database gives no answer for: `RuntimeException`, and your function does not run. |
| **What to remember** | Inside the lock the order has not moved yet when a payment's `save()` returns. Do not read the order's new status there. |

## Not documented yet

- Creating a complete order from an extension: `OrderCreator` writes the order and its lines. The back office's order
  model (`OrderModel::save()`) writes an order with its lines, its parcel and its payment in one transaction, and the
  comment of `OrderCreateParts` names an extension that creates an order through it. That save carries no `@api`
  line (see [The contract](../plugins/calling-core.md#the-contract)), so this page does not document it as a call.
- The draft keys `customer_name`, `customer_email`, `customer_is_guest`, `actor_name`, `payment_method_type` and
  `shipment_method_type`, which the checkout and the back office pass to `OrderCreator::create()` and the method's
  comment does not list, and the line keys of the price engine's figures (`base_total_tax_excl` and the others).
- The properties of the line objects that `Order::items()` returns.
- The address reader (`AddressView`) in full.
- A sample of `OrderCreator::create()`, of a direct `Transition` call and of either lock taken from a shipped
  extension. No extension that ships with Alfa makes these calls, so the samples on this page follow the
  signatures and comments only.
- Whether a shipping plugin may call `Transition`. The code does not settle it.
- `OrderFacts`, `OrderIdentity`, `InventoryBridge` and the other classes of `administrator/src/Service/Order` that
  carry no `@api` line. They are core's own. Those that carry one, `EmailService::orderNumber()` among them, are on
  [Calling core](../plugins/calling-core.md#core-classes-an-extension-calls-by-name).
- The rest of the orders list (its columns, its search, its other filters and the **Quick view** beyond the notes) and
  the order screen's other panels one by one (lines, totals, parcels, payments, documents). This page describes the
  attention badge, the reconciliation filters, the reconciliation panel, the notes and the History.
- Which History entries `getOrderActivityByEvents()` is asked for when the REST API reads the History the customer may
  see: that list is the REST API's (see [Orders](../api/orders.md)).
