---
sidebar_position: 3
title: Shipping plugins
description: How to write a shipping plugin for a carrier, the events it receives from the cart to the delivered parcel, and the base class methods that record a parcel.
---

# Shipping plugins

<CreatePluginButton type="shipping" />

<AlfaVersion verified="3.0.0" />

**The pages of this guide:**

- **Shipping plugins** (this page)
- [Shipping plugin events](./shipment-plugin-events.md)
- [A complete shipping plugin](./shipment-plugin-example.md)

A **shipping plugin** is the code that speaks for one carrier. It tells the cart what carrying an order costs, records
the parcel when the order is placed, follows the parcel until it is delivered, and gives staff their buttons on the
order page.

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first. This page uses its words.

## What it does

A shipping plugin lives in the plugin group `alfa-shipments` and extends the base class `ShipmentsPlugin`
(`administrator/src/Plugin/ShipmentsPlugin.php`). The shipping plugin that ships with Alfa Commerce is
`alfa-shipments.standard`. It is the reference for everything on this page.

**Plugin and method.** The plugin is the code. A [method](../reference/glossary.md#plugins-and-events) is one
configured use of it, the record a shopper picks at checkout ("Courier", "Pick up from the shop"). One plugin can
serve several methods, each with its own settings.

**Plugin of record.** When an order is placed, Alfa writes the plugin's element on the order, and again on every
shipment row (the column `shipment_method_type`). From then on Alfa asks **that** plugin about the order and its
parcels, whatever the method's settings say later: a shipment saved after its shipping method was given another
plugin keeps the plugin it was booked with. A shipment records another plugin only when staff move it to another
shipping method, the plugin of that method. See
[plugin of record](../reference/glossary.md#plugins-and-events) in the glossary.

| What Alfa wants to know | Which plugin it asks |
|---|---|
| The price for a cart, the plugin's part of the cart page and the item page | The plugin of the method |
| May this order be placed, and the order was placed | The plugin of the method the order is placed with |
| Staff buttons, a staff action, may the order be deleted | The plugin recorded on the shipment row |
| A shopper's return, a carrier's callback | The plugin named in the address (`method=<element>`) |

Once an order uses a method, the method's plugin (its Type) cannot be changed.

## When it is used

The picture shows one parcel from the cart to the door. The events are the lines that go to "Your plugin".

```mermaid
sequenceDiagram
    autonumber
    actor Shopper
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    participant C as The carrier
    Shopper->>Alfa: Picks a shipping method in the cart
    Alfa->>P: onCalculateShippingCost: what does this cart cost to carry?
    P->>Alfa: A price, or "I cannot carry this"
    Shopper->>Alfa: Places the order
    Alfa->>P: onOrderBeforePlace: may this order be placed?
    Alfa->>Alfa: Saves the order
    Note over Alfa: The save is final here
    Alfa->>Alfa: Records the order's parcel: the charge and every item
    Alfa->>P: onOrderAfterPlace: the order exists, here is its parcel
    P->>Alfa: Completes the parcel, after booking it with the carrier if it books
    C->>Alfa: Calls back: the parcel was delivered
    Alfa->>P: onShipmentWebhook
    P->>Alfa: Marks the parcel delivered and answers the carrier
    Alfa->>Alfa: Moves the order, if the method's settings say so
```

Each write your plugin makes to a parcel (steps 9 and 12) is a save of its own, final when the method returns.

All thirteen events of a shipping plugin, in the order a parcel meets them:

| Event | The moment | Must you write it? |
|---|---|---|
| `onItemView` | An item page is drawn | Yes |
| `onCartViewAssets` | The cart page is built | No |
| `onCartView` | The cart is drawn or refreshed | Yes |
| `onCalculateShippingCost` | The cart's totals are worked out | Yes |
| `onOrderBeforePlace` | Just before an order is saved | No |
| `onOrderAfterPlace` | Just after an order is saved, with the parcel Alfa recorded | Only if you add to the parcel (a booking, a locker, your data) |
| `onShipmentResponse` | The shopper comes back from the carrier's page | Only if you send shoppers away |
| `onShipmentWebhook` | The carrier's server calls the shop | Only if the carrier calls back |
| `onGetActions` | Staff open an order | No |
| `onExecuteAction` | Staff press one of your buttons | If you offer buttons |
| `onAdminShipmentCancel` | Staff, or a REST client, delete one shipment, set it to **Cancelled** or move it to another shipping method | If you book parcels with a carrier |
| `onAdminOrderDelete` | An order is deleted that core does not keep itself | No |
| `onClearData` | Staff clear your plugin's data | No |

All thirteen are **addressed to one plugin** (targeted). No other plugin sees them.

### One answer per cart state per request

`onCalculateShippingCost` is asked of every method the checkout would list, the chosen one included, and the cart is
read several times in one request: the cart module and the cart page, the method list and the totals, placement's test
of the chosen method and its pricing. Alfa asks your plugin **once per cart state in a request** and every later reading
in that request uses the same answer (`CarrierAnswers`). The state is everything the `Cart` reader gives you and your
method: the method's settings and `isSelected()`, the payable lines (product, combination, quantity, measurements, line
totals), `getSubtotal()`, the currency, the customer, the chosen shipping and payment methods, and the delivery and
invoice details as saved and as the checkout submitted them. When any of them changes you are asked again; a new
request always asks again, since nothing is kept between requests.

What is kept is your answer (the price, the amounts you stated, your refusal, your silence or the error you threw); the
method's entry mode and taxes are applied to it on every reading. So your answer must follow from the cart you are
handed: a carrier that reads state of its own (a session value, a table of its own) and changes it within the request
reads the change on the next request. A remote price call is made once per state, so a carrier with an outside
service costs one call per listed method per state, not one per reading.

## What you must provide

| File | What it is for |
|---|---|
| `<element>.xml` | The manifest: group `alfa-shipments`, your namespace, your files |
| `services/provider.php` | Tells Joomla how to create your plugin |
| `src/Extension/<Name>.php` | Your class, which extends `ShipmentsPlugin` |
| `params/params.xml` | The settings of a method of your plugin (optional) |
| `params/logs.xml` | The columns of your plugin's own log table (optional) |
| `tmpl/*.php` | The layouts your plugin draws |
| `language/en-GB/plg_alfa-shipments_<element>.ini` and `.sys.ini` | Your texts |

Your class must contain three methods: `onItemView()`, `onCartView()` and `onCalculateShippingCost()`. PHP refuses
to load the class without them, because the base classes declare them abstract.

In the cart Alfa draws the method itself: its radio, its image, its title and its description, and your plugin draws
only what it adds under them, through `shipmentMethods()`. On the item page your part in `shipmentMethods()` is the
method's whole row in the shipping methods block: when your plugin draws none, Alfa draws the method's image, title and
description there itself. Each place is a builder:
`$event->shipmentMethods()->setLayout('default_cart_view')->setData([...])`. The events have no layout of their own.
With nothing to add, a hook draws nothing.

**How you handle an event.** Write a public method with the event's name. Nothing else: Alfa calls it on the carrier
it addresses. The thirteen events are on [Shipping plugin events](./shipment-plugin-events.md).

Do not list these events in `getSubscribedEvents()`. The base class returns an empty list there. Add
to it only for an event of Joomla itself:

```php
public static function getSubscribedEvents(): array
{
    return array_merge(parent::getSubscribedEvents(), [
        'onBeforeCompileHead' => 'onBeforeCompileHead',
    ]);
}
```

A complete plugin is printed in [A complete minimal shipping plugin](./shipment-plugin-example.md).

## Recording and changing a parcel

A parcel is one **shipment row** of an order. Your plugin never writes the table. It calls the methods below, which
the base class gives it. Behind them is the [ledger](../reference/glossary.md#saving) (`ShipmentLedger`). Every call of
the base class, and the few core classes a carrier calls by name, are listed with what each guarantees on
[Calling core from an extension](./calling-core.md).

Every write made through these methods carries your plugin's name. A new row records your plugin
as its plugin of record. Every later change, delete or line assignment works only on a row recorded as yours.

### Starting a write

Both methods return a **builder**: an object on which you chain the calls listed under "What you chain on the
builder", and which writes nothing until you call `save()`.

| Method | What it does | What it refuses |
|---|---|---|
| `$this->shipmentUpdate($shipmentId)` | Starts a **change** to an existing parcel: the one a new order was given (`$event->getShipmentId()` in `onOrderAfterPlace`), or one you recorded later. Only what you set is written. Returns a builder. | Throws an error if the row does not exist. At `save()`: a parcel that is not recorded as yours, or a move to another plugin's method. |
| `$this->shipment($order)` | Starts a **further** parcel for the order (a split, a replacement). Fills in the order, the order's shipping method and the weight (weight times quantity of the order's lines). Returns a builder. Its charge is 0: the order's parcel carries the shipping. | At `save()`: a method that is not a method of your plugin. Nothing is written. |

A new order's parcel is not yours to record: Alfa records it before `onOrderAfterPlace`, with the charge and every
item, and your plugin completes it.

### What you chain on the builder

| Call | What it does |
|---|---|
| `pending()`, `shipped()`, `delivered()`, `cancelled()`, `onHold()`, `returned()` | Sets the status. `shipped()` also stamps the shipped time. `delivered()` stamps the delivered time, and the shipped time if the parcel has none. A new parcel must have a status: without one `save()` throws a `RuntimeException`. |
| `withAllItems()` | Puts every unit that is not yet in a parcel into this one. On a second parcel that is only what is left. |
| `withItems([101, 102])` | Puts these order lines in the parcel. The numbers are order line ids, not item ids. |
| `withItems([101 => 3])` | Puts exactly three units of line 101 in the parcel. A number above what is left is lowered to what is left. |
| `withNoItems()` | An empty parcel. Staff assign the lines later. |
| `cost($taxIncl, $taxExcl, $taxRate)` | The charge: gross, net and the tax rate in percent. Each amount may be `Money`, decimal text, or a number. `cost($taxIncl)` alone means an untaxed charge. |
| `trackingNumber($number)` | The carrier's tracking number |
| `carrier($name)` | The name of the carrier that handles this parcel, as free text |
| `weight($weight)` | Replaces the weight worked out from the lines |
| `method($methodId)` | Another shipping method of your plugin |
| `pluginData([...])` | Keeps facts of your own on the row. See below. |
| `removePluginData(['key'])` | Removes facts of your own |
| `set($column, $value)` | Sets any other column of the row. It refuses `plugin_data`. |
| `save()` | Writes. Returns the shipment id, or `false` when the write was refused. |
| `saveVerdict($expectedStatus)` | Writes only if the parcel still has the expected status. Use it through `settleAttempt()`. |

There is no call for a tracking link, and no column for one. The standard plugin builds the link when it is shown,
from the tracking number and a pattern in its method settings (`tracking_url_template`), so that changing the pattern
repairs every old order.

### What `save()` guarantees and what it refuses

| | |
|---|---|
| **One save** | The row, its lines and its entry in the order's History are saved together or not at all. |
| **A taxed charge names its rate** | If the gross is above the net and the rate is 0, the save is refused. The rate cannot be worked back from rounded amounts. |
| **The net is never above the gross** | Refused. |
| **Shipping is charged once per order** | The order's shipping total is the sum of its parcels. When another parcel of the order already carries a charge, the charge of a new parcel is set to 0, with a notice. |
| **The order's taxes** | A parcel recorded in `onOrderAfterPlace` keeps the taxes the order's carriage was charged with, which `$this->shipment($order)` copies from the order: its tax chain, how its tax was decided (`$order->shipmentTaxMode()`) and, for a charge split over several rates, its parts (`$order->shipmentTaxParts()`). The rate you pass must be `$order->shipmentTaxRate()`: the chain's combined rate, or the parts' weighted rate for a split charge. Another rate is refused, and so is `cost($taxIncl)` alone, or no `cost()` at all, on a taxed carriage. On a split charge the parts must add up to the cost you pass, so the parcel carries the order's charge or none. Give a further parcel `cost(0, 0, $order->shipmentTaxRate())`: on a split order it keeps the split, at nothing. |
| **A charge you change** | A change of a parcel's charge through `shipmentUpdate()` is your own statement, taxed at the one rate you pass: a parcel whose charge was split then keeps no parts and reads `fixed`. A change staff make on the order screen is split again by the parts the parcel froze (see [A parcel's shipping tax](../services/payments-and-shipments.md#a-parcels-shipping-tax)). |
| **The order's currency** | An amount in another currency is refused. For an order that names no currency, an error is thrown and nothing is written. |
| **Parcels that do not count** | A cancelled or returned parcel does not count in the order's total. |
| **The method's categories and the products' lists** | A parcel of a method that does not deliver one of the lines it carries is refused, on a new parcel and on a parcel moved to another method or given other lines: a line in a category the method does not deliver (see [Shipping restrictions per category](../services/payments-and-shipments.md#shipping-restrictions-per-category)), or a line whose product's or variant's own shipping list leaves the method out (see [Shipping methods per product and variant](../services/payments-and-shipments.md#shipping-methods-per-product-and-variant)). |
| **When a write is refused** | `save()` returns `false` and the reason is written to the log (category `com_alfa.orders`). In the administrator and the API it is also shown as an error message. Check the return value. |

### Lines and several parcels

An order can have several parcels, and one order line can be split over them: "three now, two on Monday" is two
parcels holding parts of the same line.

```php
$this->shipment($order)->pending()->withItems([101 => 3])->save();
$this->shipment($order)->pending()->withItems([101 => 2])->save();
```

Nothing marks an order as partly shipped. Alfa works it out from the units on shipped and delivered parcels.

| Method | What it does | What it refuses |
|---|---|---|
| `$this->assignShipmentItems($shipmentId, $orderId, $items)` | Replaces the lines of a parcel. `$items` is a list of order line ids or a map of line id to quantity. Quantities above what is left are lowered. Returns `true` or `false`. | A parcel that is not recorded as yours. Lines the parcel's method may not carry, judged as an operator's parcel is: a line in a category the method does not deliver, or whose product's or variant's own shipping list leaves the method out. The call then returns `false`, writes nothing, and the reason, the sentence staff read on the order screen, goes to the log (category `com_alfa.orders`). Lines of another order are skipped. |
| `$this->deleteShipment($shipmentId, $orderId)` | Deletes a parcel, its lines and writes the History entry, in one save. Returns `true` or `false`. | A parcel that is not recorded as yours. A parcel that left the shop (shipped, delivered or returned), whatever its status was changed to since: it stays on its order as its record. Cancel it with `shipmentUpdate()` when it was recorded by mistake. |
| `$this->getShipment($shipmentId)` | Reads one parcel, with its method's record on `->params`, or `null`. `->params` is `null` when the parcel names no method, when its method was deleted, and when the method could not be read (the orders log says why), so test it before you read it. It is no proof that the method is gone: `MethodState::of(MethodState::SHIPMENT, $methodId)` answers `MISSING` for that, and throws when it cannot read. | |
| `$this->getShipmentsByOrder($orderId)` | Reads the rows of an order's parcels | |
| `$this->shipmentByReference($reference)` | Reads your plugin's parcel whose tracking number is `$reference`, or `null`: the parcel a carrier's message names (see [The parcel a carrier's message names](#the-parcel-a-carriers-message-names)) | Another plugin's parcel with the same number: `null` |
| `$this->getOrder($orderId)` | Loads an order as the same `Order` reader the events hand over, or `null`. For a webhook, which has no order. | |
| `$this->orderLanguage($order)` | The language tag of the order's buyer (`el-GR`), for a message or a carrier's page | |

### Tracking and status

```php
$this->shipmentUpdate($id)->shipped()->trackingNumber('TRACK123')->carrier('Carrier A')->save();
$this->shipmentUpdate($id)->delivered()->save();
```

A carrier may send the same callback twice, or send "delivered" while staff press "Mark as delivered". Both must
change the parcel once. `settleAttempt()` does that:

```php
$write   = $this->shipmentUpdate($id)->delivered();
$verdict = $this->settleAttempt($write, $orderId, self::STATUS_SHIPPED, $reference);

if ($verdict === self::WRITE_RACED) {
    // Somebody already moved the parcel. Nothing was written. Answer the carrier 200.
}
```

| | |
|---|---|
| **Signature** | `settleAttempt(ShipmentLedger $write, int $orderId, string $expected, string $reference = ''): int` |
| **What it does** | Writes the change only while the parcel still has the status `$expected`. The check and the write happen with the row held, so of two callers exactly one writes. |
| **What it returns** | `self::WRITE_OK` (written), `self::WRITE_RACED` (the parcel had already left that status, nothing written), `self::WRITE_FAILED` (refused or failed) |
| **What it refuses** | The same as `save()`: a parcel that is not recorded as yours gives `WRITE_FAILED` while it has the status `$expected`, and `WRITE_RACED` once it has left it. |

The status names are constants of the base class: `STATUS_PENDING`, `STATUS_SHIPPED`, `STATUS_DELIVERED`,
`STATUS_CANCELLED`, `STATUS_ON_HOLD`, `STATUS_RETURNED`. A parcel's status is written only as one of these words,
letter for letter: a write that names another, your carrier's own word or one in capitals, is refused and nothing is
written.

### The parcel a carrier's message names

A carrier's message, a webhook or a status you poll, names its parcel by the number your booking stored with
`trackingNumber()`. `shipmentByReference()` finds your parcel holding it. Move the parcel with `settleAttempt()`, so
that a message delivered twice moves it once:

```php
$parcel = $this->shipmentByReference($parcelId);

if ($parcel === null) {
    // A parcel this shop never booked: log it, act on nothing.
} else {
    $verdict = $this->settleAttempt(
        $this->shipmentUpdate($parcel->id())->delivered(),
        $parcel->orderId(),
        self::STATUS_SHIPPED,
    );
}
```

| | |
|---|---|
| **Signature** | `shipmentByReference(string $reference): ?Shipment`, a protected method of the base class |
| **What it answers** | Your plugin's parcel whose tracking number is `$reference`, as the `Shipment` reader (`id()`, `orderId()`, `status()`, `trackingNumber()`, `pluginData()`), its `row()` loaded as `getShipment()` loads it, with the method's record on `->params`. `null` when none of your parcels holds it, or when the reference is empty. |
| **How it matches** | The whole reference, byte for byte: letter case and trailing spaces count. When several of your parcels hold it, the newest answers. |
| **What it never answers** | Another plugin's parcel, even one with the same number. A parcel is your plugin's when its row records your plugin, which stays so when its method is changed or deleted. |
| **What it reads** | One read on the tracking number's index: at most 20 of your parcels whose number matches with letter case set aside, newest first, of which the first that holds it exactly answers |

### Facts of your own on a parcel

A carrier has facts to remember about a parcel: a pickup point, a label address, the last thing a callback said. They
go in the row's plugin data. Alfa never looks inside.

```php
$this->shipmentUpdate($shipmentId)
    ->pluginData(['parcel_id' => $parcelId, 'status' => 'booked'])
    ->save();

$data = $event->getOrderShipment()->pluginData();
$data->has('parcel_id');
$data->getString(key: 'parcel_id', default: '');
```

| Rule | Why it matters |
|---|---|
| Pass arrays, never JSON | Alfa encodes |
| Only the keys you name change | The merge happens at `save()` with the row held, so a callback and a staff action cannot erase each other's keys |
| The merge is one level deep | A key you write replaces everything stored under it |
| Use text keys, and scalars, `null` or arrays as values | A number key, an empty key or an object makes `pluginData()` throw a `ValueException` |
| `null` keeps the key, `removePluginData()` removes it | `has()` tells them apart |
| A value that cannot be read as the type you ask for throws an error | A default answers only a missing or `null` key |

Alfa writes no key of its own in a parcel's plugin data: every key there is yours. The parcel of a new order is the
one Alfa records before [onOrderAfterPlace](./shipment-plugin-events.md#onorderafterplace) and hands you by
`$event->getShipmentId()`.

### The amount to collect

A cash-on-delivery carrier asks its base class what the courier collects:

```php
$collect = $this->amountToCollect($order);

if ($collect->isPositive()) {
    // book the parcel with cash on delivery of $collect
}
```

`amountToCollect(object $order): Money` answers what the order still owes: its total less what the shop still holds
of its payments, in the order's currency, never negative. `0.00` means nothing is owed: book the parcel without cash
on delivery. `$order` is the order reader a hook was handed, or a loaded row. Never read the payments table or
`PaymentLedger` for it yourself.

### One booking at a time

A booking reads whether the shipment is booked yet, asks the carrier and records the parcel, and the carrier can take
seconds to answer. A second booking of the same shipment in that time, from a second tab or a second member of staff,
would find it still unbooked and book a second parcel. Run the whole booking inside the shipment's booking lock:

```php
use Alfa\Component\Alfa\Administrator\Service\Order\ShipmentBookingLock;

$ran = ShipmentBookingLock::run($shipmentId, function () use ($shipmentId): void {
    // Is it booked yet? If not, ask the carrier, then record the parcel with shipmentUpdate().
});

if (!$ran) {
    // Another request is booking this shipment right now, and your work did not run:
    // tell the person who clicked, and book nothing.
}
```

`run()` takes the lock without waiting. It returns `false`, without running your function, while another request holds
the lock, and throws a `RuntimeException` when the lock cannot be taken. The base class has no method of its own for
it: call the class. The lock is described with the payment lock on [Orders](../services/orders.md#the-two-locks).

## What happens next

### A parcel's status can move the order

A merchant can decide that a delivered parcel completes the order. This is **status automation**, and your plugin
only declares it. A method setting named `status_on_<status>` holds the order status to move to. From the standard
plugin's `params/params.xml`:

```xml
<field
        name="status_on_delivered"
        type="model"
        model="orderstatuses"
        column_value="id"
        column_text="name"
        orderBy="ordering"
        label="PLG_ALFA_SHIPMENTS_STANDARD_STATUS_ON_DELIVERED_LABEL"
        description="PLG_ALFA_SHIPMENTS_STANDARD_STATUS_ON_DELIVERED_DESC"
>
    <option value="">PLG_ALFA_SHIPMENTS_STANDARD_STATUS_NO_CHANGE</option>
</field>
```

Declare one field for each status your plugin's parcels can reach, named after the status (`pending`, `shipped`,
`delivered`, `cancelled`, `on_hold`, `returned`). The standard plugin declares `status_on_shipped`,
`status_on_delivered`, `status_on_returned` and `status_on_cancelled`.

| | |
|---|---|
| **When it runs** | When a **change** to a parcel gives it a new status, and the parcel's method has a setting for that status. A new parcel never moves the order, whatever its status. |
| **What Alfa does** | Moves the order the same way a status change by staff does, so stock, e-mails, documents and History follow. |
| **When** | The move is recorded in the same save as the parcel, and carried out once that save is final: before your `save()` returns when no transaction of yours is open around it, and when yours commits otherwise. If the request stops first, [background work](../reference/glossary.md#background-work) carries it out. |
| **What it guarantees** | The same change arriving twice moves the order once. An order that staff moved in the meantime is left alone, with a line in its History. A busy order is tried again. An order in a cancelled status is never moved out of it. |
| **Its e-mail** | The move owes its status's e-mail as any move does. When your `onShipmentWebhook` made the change, that e-mail is left to the background runner, due at once: the carrier's request never waits for the mail server (see [Order e-mails](../architecture/order-emails.md#nobody-waits-for-the-mail-server)). A change made from a staff button sends it in that request. |
| **What you must not do** | Never move the order yourself for a status the settings can map. |

## Method settings

A method's settings are yours to define. Staff fill them in on the method's form under the tab your fieldset makes.

**Where they live.** Declare the fields in `params/params.xml`, inside `<fields name="shipmentsparams">`. A field
outside that group is shown, filled in and then thrown away on save. Each `<fieldset>` becomes a tab. The values are
stored as JSON in the method's row (`#__alfa_shipments.params`).

**How you read them.** Where an event hands you a `Method` reader (`onCartView`, `onCartViewAssets`,
`onCalculateShippingCost`):

| Call | Meaning |
|---|---|
| `$method->param('key', $default)` | One setting, already decoded |
| `$method->params()` | All settings, as an array |
| `$method->id()`, `type()`, `name()`, `description()`, `isSelected()` | The method's id, its plugin's element, its texts in the shopper's language, whether the cart has it chosen (true only for that method; a method asked only to be listed reads false) |
| `$method->get('column', $default)` | Any other column of the method's record |

The other events are different:

| Where | How you read a setting |
|---|---|
| `onItemView` | `getMethod()` is the method's record as an object, not a `Method` reader |
| `onGetActions`, `onExecuteAction` | The shipment row carries the method's record on `->params`, `null` when the method is gone or cannot be read. The settings are one level down: `$shipment->params->params['tracking_url_template'] ?? ''` |

**What you do not define.** The price entry mode ("Shipping prices entered"), how the charge is taxed ("Shipping
tax": Fixed, Proportional to the items or Highest rate of the items) and the tax rules of a Fixed method ("Shipping
taxes") are fields of the method's own form, not of your `params.xml`. Your plugin does not read them. Alfa applies
them to the price you answer with `setShippingCost()`; amounts you state with `setShippingAmounts()` are taken as you
state them, at your one rate, whatever they say (see
[onCalculateShippingCost](./shipment-plugin-events.md#oncalculateshippingcost)).

Field types for your settings that Alfa provides (each needs
`addfieldprefix="Alfa\Component\Alfa\Administrator\Field"`): `checkoutfield` lets the merchant pick one of the shop's
checkout fields and saves the field's id, which you read with `$cart->delivery()->field($id)`. `telephone` validates
and stores a phone number the merchant types. `decimal` is a number with decimals, an amount of money, a measure or a
rate:

```xml
<field name="cost" type="decimal" min="0"
       addfieldprefix="Alfa\Component\Alfa\Administrator\Field"
       label="PLG_ALFA_SHIPMENTS_MYCARRIER_COST_LABEL"/>
```

It takes every number from its minimum up. Joomla's own `number` field reads `step="any"` as no step at all, and the
browser then takes whole steps of 1 only, counted from the minimum: from `min="0"` it refuses 5.25, from `min="0.01"`
it refuses 0 and 5. A step you give `decimal` as a number (`step="0.001"`) is kept. It asks a phone for the keyboard
with a decimal point, shows the exact amount stored, without the zeros after its last digit, and is drawn by the
layout `form.field.decimal`.

## Return and webhook addresses

A Joomla plugin has no address of its own. Alfa provides two, and routes each by the plugin's element in `method=`.

| | Address | Build it with |
|---|---|---|
| The shopper comes back | `component/alfa?task=shipment.response&method=<element>`, in the order's language | `$this->returnUrl($order, $extra)` |
| The carrier's server calls | `index.php?option=com_alfa&task=shipment.webhook&method=<element>` | `$this->webhookUrl()` |

Both methods return a full `https` address. `returnUrl()` adds the pairs of `$extra` to the address, for a plugin whose
carrier does not send back what identifies the order. The webhook address carries nothing about an order: a carrier
is given one address and uses it for every parcel.

The webhook address is always the plain form, the site root, `https`, and
`index.php` with the query in the table above, with no language and no friendly path, whoever builds it. A POST to it
reaches your plugin. A GET reaches it too, without a redirect, while "System - Alfa Commerce Sync" is enabled with its
Access set to Public. An address a carrier holds in Joomla's friendly form reaches the same plugin.

The return address is built as the payment plugins' is, with `shipment.response` as its task: one absolute `https`
address in the order's language, the same from the site, the administrator, the REST API and the command line (see
[The return address](./payment-plugin-money.md#the-return-address)). The shopper never stays on it: Alfa redirects
to the page your `onShipmentResponse` names, routed by the site's router, so the shopper lands on its menu item's
alias.

What the carrier's server is answered:

| The case | The answer |
|---|---|
| Your handler ran | The status, body and content type you set on the event (200 and `OK` if you set nothing) |
| Your handler threw an error | 500 with an empty body, and a line in the log (category `com_alfa.plugins`). The carrier tries again. |
| Your plugin is disabled, missing or cannot start, and a shipping method uses it | **503 Service Unavailable** with the header `Retry-After: 600` and an empty body. Staff get one alert in the notification bell. Nothing is handed to the plugin. |
| The same, but no shipping method uses that plugin | 404 |
| The plugin has no `onShipmentWebhook` method, or the element is not a valid name | 404 |

Alfa never answers 2xx for a callback it did not process.

:::warning Callbacks need Access Public
The carrier's server calls as a guest. If your plugin's Access (Extensions: Plugins) is anything but Public, Joomla
does not load it for that call. The carrier is answered 503, and the alert tells staff to set the Access to Public.
:::

## Logging

You have four places to write to, each for the reader the table names.

| Call | Who reads it | Use it for |
|---|---|---|
| `$this->log([...])` | Staff, in a popup you draw on the order page | One row per thing that happened to a parcel. Your own table, `#__alfa_shipments_<element>_logs`, with the columns of your `params/logs.xml`. `id_order` is required. Returns the row id, or 0. |
| `Log::add($message, Log::ERROR, $this->logCategory())` | The developer | The carrier's answers and your errors. The file `alfa_shipments_<element>.php` in Joomla's log folder is registered for you. Never write a password or a key. |
| `NotificationHelper::push($dedupKey, $title, $options)` | Staff, in the notification bell | A problem that lasts longer than one request, such as keys the carrier no longer accepts. Withdraw it with `NotificationHelper::clear($dedupKey)` when it is over. |
| `$this->recordActionLog($languageKey, $facts, $itemId)` | The shop owner, in Joomla's User Actions Log | An act an owner audits, such as a booking sent. One row filed under your plugin, with the user of the request. |

More about the log table:

- Alfa adds four columns of its own: `id`, `id_order`, `id_order_shipment` and `id_shipment_method`.
- `$this->loadLogs($orderId, $shipmentId)` reads the rows, `$this->deleteLog($orderId, $shipmentId)` removes them,
  `$this->getLogsSchema()` returns your `logs.xml` for the popup's headings.
- `$this->logForMethod($methodId, [...])` and `$this->loadMethodLogs($methodId, $filters, $limit)` keep facts about a
  method instead of an order, such as the result of a connection test.
- Create the table when the plugin is installed, as the standard plugin does (`sql/install.mysql.utf8.sql` and
  `script.php`). Alfa can create a missing table on the first write, but never while a save is open, and then the row
  is not written.

When a staff action fails, say so on the event with `setError()`, so that the person who pressed the button is told.

Joomla's User Actions Log. Call `recordActionLog()` with a sentence of
your language file that names the facts in braces:

```php
$this->recordActionLog('PLG_ALFA_SHIPMENTS_FLAT_LOG_BOOKED', ['title' => '#' . $orderId], $orderId);
```

```ini
PLG_ALFA_SHIPMENTS_FLAT_LOG_BOOKED="User <a href=\"{accountlink}\">{username}</a> booked the parcel of order {title}"
```

The row is filed under `plg_alfa-shipments_<element>`, so the User Actions Log screen reads the sentence from your
plugin's language file. The facts are plain values by name. `userid`, `username` and `accountlink` are always those
of the user who acted (user 0 when nobody did, as for a carrier's callback), whatever your facts say. The call answers
`true` when the row is written and `false` otherwise; a failure is logged, never thrown. A row written this way is
never deleted. For an act that may still fail after its row is written, write the row with
`recordActionLogPending()` and take it back with `withdrawActionLog()` when the act did not stand, as
[Payment plugins](./payment-plugins.md#logging) shows; both are on your base class too.

An exception's text goes into a log line only through `ErrorText::of($e)`, as
[Payment plugins](./payment-plugins.md#logging) describes.

## Language

Your plugin owns its texts. Alfa Commerce does not carry them.

- The files are `plg_alfa-shipments_<element>.ini` and `plg_alfa-shipments_<element>.sys.ini`. The file name keeps the
  hyphen of the group.
- The keys start with `PLG_ALFA_SHIPMENTS_<ELEMENT>_`, with an underscore in place of the hyphen.
- The base class loads your language file when your plugin starts.
- The `COM_ALFA_` keys are core's: core keeps none for a plugin's screens, and one a plugin borrows can change or go
  with any update of Alfa Commerce. Every string your plugin shows is in its own files, under its own keys.
- A refusal reason is a key of your own file. `$this->refusalKey('TOO_HEAVY')` builds
  `PLG_ALFA_SHIPMENTS_<ELEMENT>_TOO_HEAVY` for you.
- If you use `costFromZones()`, give your file the four keys it can refuse with: `..._NO_ZONE_FOR_DESTINATION`,
  `..._NO_BAND_FITS`, `..._PARCEL_TOO_HEAVY` and `..._PARCEL_TOO_LARGE`. The last two are used only when you pass
  `limits`. The standard plugin passes none and its language file has only the first two.
- `costFromZones()` can also refuse with two reasons of core's own, worded by core: `ShipmentsPlugin::REFUSAL_NEEDS_PLACE`
  (no delivery country given yet, and no zone for an unknown one) and `ShipmentsPlugin::REFUSAL_NEEDS_POSTCODE` (your
  postcode field set but unanswered, and a postcode band would fit). Your language file needs no key for them; pass
  the refusal on with `setUnavailable($this->refusal())`, and core's text is shown wherever the reason is. On the
  storefront, a method refused for either is kept off the list until the checkout has the fact, and the list names
  the fact when nothing else can be chosen. A method the shopper had chosen is set aside meanwhile, without a notice,
  and is chosen again once the fact is given: by the shopper, or by the cart when it is then the only method offered.

## What can go wrong

| What you see | The usual cause |
|---|---|
| The method disappears from the cart with "did not return a shipping price" | `onCalculateShippingCost()` returned without calling one of the three answers |
| The method disappears with "could not work out a price" | Your quote threw an error, the price was negative, or the amounts of `setShippingAmounts()` did not add up. With Joomla's Debug System on, the error is shown instead. |
| The shopper sees a raw key such as `PLG_ALFA_SHIPMENTS_FLAT_NO_PRICE` | The key is missing from your language file |
| Shipping is free although a price is configured | Your code answered `setShippingCost(0.0)`. Zero means free. Refuse with `setUnavailable()` instead. |
| The shopper pays tax twice, or none | You added or removed tax in your price. Answer the price as configured and let the method's settings do the rest. |
| The order has no shipping charge and no parcel | Alfa could not record the parcel, and your `onOrderAfterPlace()` was not called. Staff get a notice naming the carrier and the charge to add by hand on the order's page. Look in the log, category `com_alfa.orders`. |
| Two parcels after placement, the second charged 0 | Your `onOrderAfterPlace()` recorded a parcel of its own with `$this->shipment($order)`. Complete the one you are handed, `$this->shipmentUpdate($event->getShipmentId())`. |
| `save()` returns `false` on a new parcel | The charge has tax but no rate, the net is above the gross, the order's method is not a method of your plugin, or, in `onOrderAfterPlace`, the rate is not `$order->shipmentTaxRate()`, or on an order whose shipping was split over several rates the cost is neither the order's charge nor 0 |
| `save()` throws a `RuntimeException` on a new parcel | No status was set. Call `pending()` or another status before `save()`. |
| `save()` returns `false` on a change | The parcel is not recorded as your plugin's. A plugin changes only its own parcels. |
| `shipmentByReference()` answers `null` for a parcel you booked | The reference differs from the stored tracking number, in letter case or trailing spaces too, or the parcel is recorded as another plugin's |
| The carrier holds two parcels for one shipment | The booking ran outside `ShipmentBookingLock::run()`, and a second tab or a second member of staff booked while the carrier was answering the first |
| A second parcel is saved with a charge of 0 | Shipping is charged once per order. The first parcel carries it. |
| A setting is never saved | Its field is outside `<fields name="shipmentsparams">` |
| A setting reads as `null` in a staff action | On the action events the settings are at `$shipment->params->params[...]` |
| The order does not move when a parcel is delivered | The method has no `status_on_delivered` value, the parcel was created as delivered and not changed to it, or the order was already cancelled |
| The order has not moved yet while your own transaction is open | Expected. The move runs once the save, and any transaction around it, is final. |
| The carrier's callbacks are answered 503 | The plugin is disabled, or its Access is not Public |
| The carrier's callbacks are answered 404 | The address names another element, the class has no `onShipmentWebhook()`, or the plugin is disabled and no shipping method uses it |
| An event method is never called | It is not public, or its name is not exactly the event's name |
| An order cannot be deleted, and the message names your plugin | The plugin of record is disabled or missing. Enable it again, then delete. |
| `deleteShipment()` answers `false` on your own parcel | The parcel left the shop. It stays on its order. |
| A log row is not written | The log table is missing a column and the write happened inside an open save. Create the table at install. |

## Not documented yet

- The price helpers of the base class in full: the settings format that `costFromZones()` reads (zones, bands,
  limits), `cheapestMatchingCost()`, `parcelRefusal()`, `packageOf()`, `isWithinLimits()` and `placesFor()`. The
  standard plugin's `params/params.xml` and `Standard.php` show them in use. Two rules of them: every carrier that
  prices by the shop's zones through `costFromZones()` picks the
  zone of the place nearest the delivery address, so give a narrower zone rows for every cart it should carry (see
  [onCalculateShippingCost](./shipment-plugin-events.md#oncalculateshippingcost)); and `isWithinLimits()` reads a
  postcode or a band limit made only of digits and spaces (412 22, 410 00) as that number, and a band may be whole
  postcodes (41000 to 41999) or their first digits (410 to 419).
- A booking inside `ShipmentBookingLock` and a `shipmentByReference()` call from a shipped plugin. No plugin that
  ships with Alfa books with a carrier or reads a carrier's message, so the samples on this page follow the class
  comments.
- The address reader in full (`role()`, `firstFilled()`, `fields()`, `getName()`, `getEmail()`), and the `Order` and
  `Shipment` readers.
- An address of your own for your cart script (Joomla's `com_ajax`), and the cart's script events.
- What a layout may contain on the action popup, and the script side of staff actions.
- Notifications in full (`NotificationHelper`, `NotificationText`).
- Testing a shipping plugin.
