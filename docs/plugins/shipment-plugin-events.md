---
title: Shipping plugin events
description: "Every event a shipping plugin receives: when it fires, what it is given and what it must do."
---

# Shipping plugin events

<CreatePluginButton type="shipping" />

<AlfaVersion verified="3.0.0" />

**The pages of this guide:**

- [Shipping plugins](./shipment-plugins.md): start here
- **Shipping plugin events** (this page)
- [A complete shipping plugin](./shipment-plugin-example.md)

The event classes are in `administrator/src/Event/Shipments`. Each card answers the same six questions.

## onItemView

| | |
|---|---|
| **When it fires** | When the storefront draws an item page, once for each shipping method of your plugin offered for the item that has **Show on the product page** switched on. The item's own shipping list decides which methods are offered for it (see [Shipping methods per product and variant](../services/payments-and-shipments.md#shipping-methods-per-product-and-variant)). |
| **Who receives it** | The plugin of that method. |
| **What you are given** | `ItemViewEvent`. See the table below. |
| **What you are expected to do** | Ask the event for a place, then name a layout file of your `tmpl` folder and hand it its data: `$event->shipmentMethods()->setLayout('default_item_view')->setData([...])`. Never print HTML yourself. The item page shows its shipping methods in a framed block, **Shipping methods**, one row per method. Alfa always draws the method's row: the method's image when the shop set one, its title and the description the shop wrote. Your part in `shipmentMethods()` is what the method adds: it is drawn right below the method's row, inside the block, once, wherever the block is drawn, and nowhere else. Draw only your addition, never the method's title or description again. With nothing of your own to show, draw nothing. |
| **What happens next** | Alfa draws your layout in the place you asked for. A site template can override it at `templates/<template>/html/plg_alfa-shipments_<element>/<layout>.php`. While the shop sells nothing online (catalogue only), a part next to the add to cart button is not drawn. The block is drawn while at least one shipping method shows on the item, once on a page: where the first text that holds `{ashipping}` (no method's number, no `show=`) is printed, a section of the shop's, one of the item's own or its description, else in the buy box (see [The product page](../services/product-page.md#the-payment-and-shipping-blocks)). A shortcode that names one method, `{ashipping 2}`, draws Alfa's row of that method alone, without your part. |
| **If you are missing or you fail** | A missing plugin, or one that has no `onItemView`, adds nothing, and Alfa draws the method's row as always. A thrown error is written to Joomla's log (category `com_alfa`) and the page is still shown; a place or a redirect you set before it still counts. |

| Method of the event | Meaning |
|---|---|
| `getItem()` | The item being shown |
| `getMethod()` | The method's record, an object with `name`, `description` and the other columns |
| `shipmentMethods()`, `title()`, `nearAddToCart()` | The three places on the page: the method's row in the shipping methods block, beside the item's title, next to the add to cart button. Each returns a builder: `setLayout('badge')` (the layout file, without `.php`), `setData([...])` (what the layout receives in `$displayData`); the layout is your plugin's unless you name another with `setPluginType()` and `setPluginName()`. The event has no layout of its own. |
| `setRedirectUrl($url)` | Sends the shopper elsewhere instead of showing the page |

## onCartViewAssets

| | |
|---|---|
| **When it fires** | Once per plugin, while the page of a cart that is not empty (the cart page, and the order builder in the administrator) is built as HTML. It fires for every plugin that has a published method, offered for this cart or not. It never fires inside the cart's JSON answers. |
| **Who receives it** | Each such plugin, alone. |
| **What you are given** | `CartViewAssetsEvent`: `getKind()` (the text `shipment`), `getMethods()` (your published methods, keyed by id), `getDocument()` (the page) and `getWebAssetManager()`. |
| **What you are expected to do** | Declare the script and stylesheet your cart panel needs. As dependencies, name only assets you registered yourself and Alfa's own, such as `com_alfa.cart`. Leave the method out if you have no script. |
| **What happens next** | Your assets are in the page's head before the shopper's first click. |
| **If you are missing or you fail** | The page is shown without your assets. An error is written to the log (category `com_alfa.cart`). |

## onCartView

| | |
|---|---|
| **When it fires** | Once for each offered method, every time the checkout reads its methods. That includes the JSON answers that replace the methods block after the shopper changes something. A reading without methods, such as the cart module's, does not ask. |
| **Who receives it** | The plugin of that method. |
| **What you are given** | `CartViewEvent`: `getMethod()` (a `Method` reader, see [Method settings](./shipment-plugins.md#method-settings)), `getCart()` (the cart, read only), `getRequest()` (both, as one object). On the storefront `getCart()->delivery()` holds what the shopper has typed: when they change a delivery field and leave it, the methods are read again and your panel is drawn with the new value. Read the field there and pass it to your layout; your script does not have to look for the form's inputs. |
| **What you are expected to do** | Draw your panel through the event's place: `$event->shipmentMethods()->setLayout('default_cart_view')->setData([...])`. The layout holds markup and `data-` attributes only. A script named here is lost the first time the block is replaced: declare scripts in `onCartViewAssets`. Pass only what the layout prints. With nothing to add, draw nothing. Every offered method is asked and every panel drawn is shown under its own method; a panel that belongs to the chosen method only, such as a locker picker, checks `$event->getMethod()->isSelected()` first and draws nothing for the others. |
| **What happens next** | Alfa draws your layout under the method in the cart, after the method's radio, image, title and description. |
| **If you are missing or you fail** | A method whose plugin is disabled or not installed is not offered. When you throw, the method stays offered and is drawn without your part, a panel you set before the error included, and an error is written to the log (category `com_alfa.cart`); with Joomla's Debug System on, the error is thrown instead. |

**A script of yours that holds the Place Order button.** The button of the cart's form carries
`data-cart-place-order`. When your script turns it off for a reason of its own (no pickup point is chosen yet), it
lifts only its own hold, and leaves the button off while the button carries `data-cart-place-order-held`: that is the
mark of the hold the cart itself puts on for a payment method that cannot take an order, and the cart lifts only a
hold so marked. A request can be sent without the button, so refuse the order in
[`onOrderBeforePlace`](#onorderbeforeplace) as well.

## onCalculateShippingCost

| | |
|---|---|
| **When it fires** | Before a method of your plugin is listed at the storefront's checkout, and when the cart's totals are worked out with a method of your plugin chosen. On the storefront Alfa asks for every method it would list, and again at placement; within one request it asks once for each state of the cart and keeps your answer for every later reading (see [One answer per cart state per request](./shipment-plugins.md#one-answer-per-cart-state-per-request)). Keep the answer quick and free of side effects. A method whose plugin does not answer a price is not listed there. A method that a line of the cart may not ship with (a category the method does not deliver, or the line's own shipping list, see [Shipping methods per product and variant](../services/payments-and-shipments.md#shipping-methods-per-product-and-variant)) is not listed either, and its plugin is not asked. The order builder in the administrator lists the methods without asking, and asks only the chosen one. |
| **Who receives it** | The plugin of the method being listed or chosen. `$event->getMethod()->isSelected()` says which: true only for the method the cart has chosen (or the one an order is being placed with). For any other method Alfa reads only whether you can carry the cart, so a plugin that prices through an outside service can answer a listing on its own, from what it knows, and call the service for the chosen method. |
| **What you are given** | `CalculateShippingCostEvent`: the method, and the cart with its lines and its delivery address. See the tables below. |
| **What you are expected to do** | Answer, always, with exactly one of three calls: `setShippingCost()`, `setUnavailable()` or `setShippingAmounts()`. |
| **What happens next** | Alfa turns your answer into the shipping charge: net, tax and gross. The cart shows it, and the order keeps it. |
| **If you are missing or you fail** | If you answer nothing, or throw an error, the method comes off the cart and the shopper is asked to choose another one. An error you throw is written to the log (category `com_alfa.cart`); with Joomla's Debug System on, it is thrown instead. A silent plugin is never read as free shipping. A disabled plugin is not asked at all, and the order cannot be placed with it. |

**What the event gives you**

| Call | Meaning |
|---|---|
| `$event->getMethod()` | The method being priced, as a `Method` reader: `id()`, `name()`, `param('key', $default)`, `params()` |
| `$event->getCart()` | The cart, as a `Cart` reader with no setters |
| `$cart->lines()` | The lines to carry, as `CartLine` objects: `quantity()`, `weight()`, `width()`, `height()`, `depth()` (each per unit), `isVirtual()`, `itemId()`, `name()` |
| `$cart->getSubtotal()` | What the goods come to, as `Money`. Already settled before you are asked. |
| `$cart->getTotal()` | Do not call it here. The total includes the shipping you are deciding, so it throws an error during a quote. |
| `$cart->currency()`, `customer()`, `quantity()`, `itemCount()`, `isVirtual()` | The cart's currency, customer and sizes |
| `$cart->delivery()` | The delivery address (`invoice()` is the invoice address). On the storefront, what the shopper has just typed wins over the saved row. In the order builder it is the customer's saved details and the place set in the builder; nothing typed on the storefront is read there. |
| `$cart->delivery()->places()` | Where the parcel goes: the destination place and every place that contains it, nearest first. Empty when it is not known. |
| `$cart->delivery()->places(fieldId: $id)` | The same, read from a checkout field that your method's settings name |
| `$cart->delivery()->field($id)` | One checkout field: `exists()` says whether the field is there at all, `value()` its text, or `null` while it is empty. This is how you read a postcode: Alfa does not know which field holds it, your settings say. A new shop ships a Postcode field (role `postcode`); your settings still name the field you read. |

**What you answer**

| Call | Meaning |
|---|---|
| `setShippingCost(float $cost)` | The price **as the merchant configured it**. You do not say whether tax is inside it. Alfa reads that from the method (see below) and adds or extracts the method's taxes for the destination. `0.0` means free shipping. |
| `setUnavailable(string $reasonKey)` | "I cannot carry this cart." Pass a **language key**, never a sentence: one of your own language file, or the key `refusal()` returns after `costFromZones()`, which can be one of core's. The shopper reads the translated reason. A refusal wins over a price you also set. |
| `setShippingAmounts($taxExcl, $taxAmount, $taxIncl, float $taxRate)` | Only for a carrier whose own service already splits the tax. Alfa takes the three amounts as they are, at the one rate you state: no price entry mode, no Shipping tax and no tax rule is applied, whatever the method's settings say. The net and the tax must add up to the gross exactly, in the cart's currency, and a charge with tax must name its rate. Otherwise the method comes off the cart. |

**How Alfa turns a price into a charge.** Each shipping method owns these settings, on its own form:

| Setting of the method | What Alfa does with the price you answered |
|---|---|
| Shipping prices entered: **Tax included** | Your price is what the shopper pays. Alfa works out the net and the tax inside it. |
| Shipping prices entered: **Tax excluded** | Your price is the net. Alfa adds the tax on top. |
| Shipping tax: **Fixed** | The charge is taxed with the method's **Shipping taxes**: the tax rules it names, filtered by the destination. A method with none charges no shipping tax. |
| Shipping tax: **Proportional to the items** | The charge is split by the value of the cart's goods at each tax rate (each line's net after its own discounts; a product to download takes no part), and each part is taxed at its rate. Goods at one rate tax the whole charge at it; goods at 0% take their part untaxed; untaxed goods alone leave the charge untaxed. |
| Shipping tax: **Highest rate of the items** | The whole charge is taxed at the highest rate of the cart's goods |

**Shipping taxes** is read under **Fixed** only. How a charge is split, with a worked example, is on
[Pricing](../services/pricing.md#a-shipping-charges-tax-chain). There is no shop setting behind these and nothing is
inherited. Two methods of your plugin can differ.

The quote of the standard plugin, as it ships, with its comments left out:

```php
public function onCalculateShippingCost($event): void
{
    $cost = $this->carriageFor($event->getMethod(), $event->getCart());

    if ($cost === null) {
        $event->setUnavailable($this->refusal());

        return;
    }

    $event->setShippingCost($cost);
}

private function carriageFor(Method $method, Cart $cart): ?float
{
    return $this->costFromZones(
        zones: (array) $method->param('cost-per-place', []),
        lines: $cart->lines(),
        places: $cart->delivery()->places(fieldId: $method->param('delivery_place_field')),
        postcode: $this->postcodeOf($method, $cart),
        subtotal: (float) $cart->getSubtotal()->getAmount(),
    );
}

private function postcodeOf(Method $method, Cart $cart): ?string
{
    $field = $cart->delivery()->field((int) $method->param('postcode_field'));

    return $field->exists() ? (string) ($field->value() ?? '') : null;
}
```

The postcode is an empty string while your postcode field is set but unanswered, and null when your method reads no
postcode field: `costFromZones()` tells the two apart.

`costFromZones()` belongs to the base class. It prices a cart from a table of zones and bands and returns a price,
`0.0` for free, or `null` for a refusal, whose language key `refusal()` then returns. A plugin that asks a carrier's
service for a rate does not need it.

Of the zones that name the destination or a place above it, the zone of the nearest place prices the cart, and it decides alone: a cart none of its rows fit is refused, never priced by a
farther zone. Between zones at the same distance, the one higher in the list wins. A zone with no places is used only
when no zone matches. Pass the places nearest first, as `$cart->delivery()->places()` gives them. On a shop whose zones
name countries only, the matching zones are all at the same distance, so the one higher in the list wins.

A setting of type `checkoutfield` may carry `defaultrole`, the role of a checkout field to start on. The Standard plugin's `postcode_field` declares `defaultrole="postcode"`, so a new method
of a new shop starts on its Postcode field. Only a setting that was never saved starts this way, and only on a field
the picker offers; a saved setting, "None" included, is never changed, and a shop with no field of that role starts
on nothing.

## onOrderBeforePlace

| | |
|---|---|
| **When it fires** | When an order is about to be placed with a method of your plugin, before anything is saved. |
| **Who receives it** | The plugin of the chosen method. |
| **What you are given** | `OrderBeforePlaceEvent`. `getContext()` returns the facts of the placement: `cartId`, `lines` (each with `lineId`, `itemId`, `quantity`, `combinationId`), `customerId` and `shipmentMethodId`. |
| **What you are expected to do** | Nothing, or check what you need (a pickup point was chosen, for example). To refuse the order, throw an error. You cannot change the cart from here. |
| **What happens next** | If you return quietly, Alfa saves the order. |
| **If you are missing or you fail** | An error you throw stops the placement, nothing is saved, and the error is written to the log (category `com_alfa.orders`). If your plugin is disabled, missing or cannot start, the order is refused before anything is saved. |

## onOrderAfterPlace

| | |
|---|---|
| **When it fires** | Right after the order is saved for good (after the commit), once per order. |
| **Who receives it** | The plugin of the method the order was placed with. |
| **What you are given** | `OrderAfterPlaceEvent`. `getOrder()` returns the saved order as an `Order` reader. `getShipmentId()` is the order's parcel: Alfa recorded it just before this event, pending, with the charge the customer accepted (with and without tax, its rate, its tax chain, how its figures were formed, how its tax was decided and, for a charge split over several rates, its part at each rate) and every item, on your method. |
| **What you are expected to do** | Complete that parcel with what is yours, through `$this->shipmentUpdate($event->getShipmentId())`: a tracking number, a carrier name, a locker or pickup point and your other keys in its plugin data. Record no parcel of your own: the order has its parcel. A plugin with nothing to add writes no `onOrderAfterPlace()`. |
| **What happens next** | The order shows its parcel, with what you added. The order's shipping total is the sum of its parcels' charges. A parcel you add later is charged 0: shipping is charged once per order. |
| **If you are missing or you fail** | The order stands with its parcel, its charge and its items. A method that throws is written to the log (category `com_alfa.orders`, critical), and the shopper is told that part of the order could not be set up. If Alfa cannot record the parcel at all, it does not call you (there is nothing to complete): the log says so as critical, and staff get a notice naming your method and the charge to record by hand. |

A carrier that books a label writes, for example:

```php
public function onOrderAfterPlace(OrderAfterPlaceEvent $event): void
{
    $label = $this->api()->createLabel($event->getOrder());

    $this->shipmentUpdate($event->getShipmentId())
        ->trackingNumber($label->trackingNumber)
        ->carrier('Carrier A')
        ->pluginData(['label_id' => $label->id])
        ->save();
}
```

`shipmentUpdate()` names your plugin as the writer, so it writes only a parcel of one of your methods. A carrier that
splits the order keeps in the parcel what goes now, with `assignShipmentItems($event->getShipmentId(), $order->id(),
$lines)`, and records the rest as further parcels with `$this->shipment($order)`, each with
`cost(0, 0, $order->shipmentTaxRate())` (see
[Recording and changing a parcel](./shipment-plugins.md#recording-and-changing-a-parcel)).

**The tax chain.** A shipping charge can be taxed by several rules, one after the other. The ordered list of their
rates is the charge's **tax chain**. Alfa copies it onto the parcel it records; during `onOrderAfterPlace` you can read
it on the order too:

```php
$chain = $order->shipmentTaxChain();
// [['rate' => '24', 'name' => 'Tax 24%']]   one entry per rule, in the order they apply
// []                                        the charge is untaxed
// null                                      the order states none (it is read outside onOrderAfterPlace)
```

Each entry holds the rate as exact decimal text and the name of the tax rule. You do not have to pass it on: the
parcel carries it, and `$this->shipment($order)` copies it, and how the figures were formed, onto a further parcel.

Each entry is `['rate' => ..., 'name' => ...]`.

**A charge split over several rates.** On a method whose **Shipping tax** is **Proportional to the items**, an order of
goods at more than one rate has its shipping charge split, one part a rate. Such a charge has no chain:

```php
$order->shipmentTaxMode();   // 'proportional'; 'fixed' or 'highest' for the others
$order->shipmentTaxChain();  // []
$order->shipmentTaxParts();  // [['rate' => '6', 'name' => 'VAT 6%', 'items_net' => '10.00', 'net' => '0.83', 'tax' => '0.05'],
                             //  ['rate' => '24', 'name' => 'VAT 24%', 'items_net' => '50.00', 'net' => '4.17', 'tax' => '1.00']]
$order->shipmentTaxRate();   // 21.0: the parts' rates weighted by items_net, for display only
```

The parcel Alfa recorded keeps the parts, and `$this->shipment($order)` copies them onto a further parcel with the
mode and the weighted rate, so `cost(0, 0, $order->shipmentTaxRate())` keeps working: it is the same split, at nothing.
A carrier that reports the tax to its own service rate by rate reads the parts, on the order here or on the parcel
later (`Shipment::taxParts()`), never the weighted rate.

`shipmentTaxRate()`, `shipmentTaxChain()`, `shipmentChargeBasis()`, `shipmentTaxMode()` and `shipmentTaxParts()` are
filled only on the order handed to `onOrderAfterPlace`. An order read anywhere else answers `0.0`, `null`, `null`,
`null` and `null`.

## onShipmentResponse

| | |
|---|---|
| **When it fires** | When a shopper's browser comes back to the shop from a page of the carrier (a pickup point map, for example), at the return address of your plugin. |
| **Who receives it** | The plugin named in the address. |
| **What you are given** | `ShipmentResponseEvent`. `getMethod()` is your plugin's element as text. There is no order on the event: Alfa does not know which order the return is about. Read the request yourself. |
| **What you are expected to do** | Check that the return is genuine, find the order from what the carrier sent, do your work, and call `setRedirectUrl()`. Without a redirect the shopper is sent to the cart with the message that the choice could not be confirmed with the shipping service. Set a redirect all the same: only you know where the shopper belongs. |
| **What happens next** | Alfa sends the shopper to the address you set. An address inside the shop written as `index.php?option=...` is routed by the site's router at that moment, so the shopper lands on the page under its menu item's alias and never stays on the return address. A status e-mail that an order's move made in your handler owes is not sent in the shopper's request: it is left to the background runner, due at once, so the shopper never waits for the mail server. |
| **If you are missing or you fail** | If the plugin cannot be used, the shopper is sent to the shop's home page with the message that the shipping method of the return could not be identified. If your class has no such method, the shopper is sent to the cart. An error you throw shows Joomla's error page. |

## onShipmentWebhook

| | |
|---|---|
| **When it fires** | When the carrier's server calls your plugin's webhook address: picked up, delivered, returned, a label is ready. |
| **Who receives it** | The plugin named in the address. |
| **What you are given** | `ShipmentWebhookEvent`. `getMethod()` is your element. There is no order on the event, no shopper, no session and no token. Read the request yourself. |
| **What you are expected to do** | Three duties. Check that the call is genuine (the carrier's signature or shared secret): Alfa checks nothing. Find the parcel the message names with `$this->shipmentByReference($number)`: your plugin's parcel holding that tracking number, or `null` for a parcel this shop never booked (log it and act on nothing). Cope with the same call arriving twice, with `settleAttempt()`. Both are on [The parcel a carrier's message names](./shipment-plugins.md#the-parcel-a-carriers-message-names). Then set the answer. |
| **What happens next** | Alfa sends your answer to the carrier and ends the request. A status e-mail that the order's move owes (a parcel status your method's settings map) is not sent in the carrier's request: it is left to the background runner, due at once. |
| **If you are missing or you fail** | See [Return and webhook addresses](./shipment-plugins.md#return-and-webhook-addresses). |

| Method of the event | Meaning | If you do not call it |
|---|---|---|
| `setResponseCode(int $code)` | The HTTP status. 2xx stops the carrier's retries, 5xx asks it to try again. | 200 |
| `setResponseBody(string $body)` | The body | `OK` |
| `setContentType(string $type)` | The Content-Type | `text/plain; charset=utf-8` |
| `setJsonResponse(array $payload, int $code = 200)` | Sets all three for a JSON answer | |

## onGetActions

| | |
|---|---|
| **When it fires** | Where the buttons of a shipment row are drawn or listed: on the administrator's order page, when the orders list asks for an order's buttons, and for the REST API's `GET v1/alfa/orders/:id/actions`. Again just before one of its actions runs. Loading an order does not fire it, so your handler may read its order with `getOrder()`. |
| **Who receives it** | The plugin recorded on the shipment row. |
| **What you are given** | `GetShipmentActionsEvent`: `getShipment()` (the row, with `id`, `status`, `tracking_number` and the rest), `getOrderShipment()` (the same row as a `Shipment` reader, for `pluginData()`), `getOrder()`. |
| **What you are expected to do** | Add the buttons that make sense for the row's status, with `$event->add($id, $label)`. Leave the method out for no buttons. |
| **What happens next** | Staff see the buttons in the row. An action that is no longer offered when staff press it is refused: write the method so that it answers from the row as it is now. |
| **If you are missing or you fail** | No buttons. When the plugin of record cannot be used, the row says which plugin and how to restore it. An error you throw is shown to staff as a warning. |

`add()` returns a `PluginAction` (`administrator/src/Plugin/PluginAction.php`). Chain what the button needs:

| Method of `PluginAction` | Meaning |
|---|---|
| `icon('truck')`, `css('btn-success')` | The icon and the button class |
| `confirm($message)` | Ask before running |
| `readOnly()` | The action changes nothing (details, logs). It may be opened from a link. |
| `mutating()` | The action changes something. This is the default: such an action runs only from a POST with a one-time key, so a reload cannot repeat it. |
| `data([...])` | Fields posted with the action. Read them from the request in `onExecuteAction`. |
| `priority(200)` | Higher comes first. The default is 100. |
| `tooltip($text)`, `meta($key, $value)`, `buttonLayout($layout)` | Hint, extra data, your own button layout |
| `disabled()` | Takes the action off the list: no button is drawn and the action cannot be run |

From the standard plugin:

```php
$event->add('mark_shipped', Text::_('PLG_ALFA_SHIPMENTS_STANDARD_MARK_SHIPPED'))
    ->icon('truck')->css('btn-success')
    ->confirm(Text::_('PLG_ALFA_SHIPMENTS_STANDARD_CONFIRM_MARK_SHIPPED'))
    ->priority(200);
```

## onExecuteAction

| | |
|---|---|
| **When it fires** | When staff press one of your buttons. Staff need the permission to edit orders. |
| **Who receives it** | The plugin recorded on the shipment row. |
| **What you are given** | `ExecuteShipmentActionEvent`: `getAction()` (the button's id), `getShipment()`, `getOrderShipment()`, `getOrder()`. `getData()` is always empty for shipments. |
| **What you are expected to do** | Do the action, then say what happened on the event. Check first that the row is yours: compare `$shipment->shipment_method_type` with your element. A booking with the carrier runs whole inside the shipment's booking lock (see [One booking at a time](./shipment-plugins.md#one-booking-at-a-time)). |
| **What happens next** | Staff see your message, your popup, or the reloaded order page. |
| **If you are missing or you fail** | When the plugin of record cannot be used the action is refused, staff are told which plugin and how to restore it, and no other plugin is asked. If you do not write the method, the base class answers "Unknown action". Over the REST API, `setError()` is answered with 422 and your words, and an error you throw with 500 in plain words, its reason in the orders log. |

| Method of the event | Meaning |
|---|---|
| `setMessage($text)` | The message staff read |
| `setError($text)` | The action failed, with this message |
| `setRefresh(true)` | Reload the order page afterwards |
| `setRedirectUrl($url)` | Send staff elsewhere. Wins over the reload. |
| `setLayout($name)`, `setLayoutData([...])` | Draw a layout of your `tmpl` folder in the popup, under the button's label as its title |
| `addButton($label, $opts)` | A button under the popup. `$opts` may hold `action` (run another action of this shipment), `data`, `reload`, `class`. |

**An action that answers with a file.** An action that changes something and sends a file of its own (a voucher to
print) instead of a message or a layout cannot say what it changed. When staff close its popup, the page behind is
refreshed: the order page is loaded again, the orders list reads its rows again. The same holds after
`setRedirectUrl()`, and for an action run from a button of your popup. An action declared `readOnly()`, opened from
its button on the page, refreshes nothing.

From the standard plugin, shortened to the writing part:

```php
$result = $this->shipmentUpdate((int) $shipment->id)
    ->shipped()
    ->save();

if ($result === false) {
    $event->setError(Text::sprintf('PLG_ALFA_SHIPMENTS_STANDARD_ERROR_MARK_SHIPPED', $shipment->id));
    return;
}

$event->setMessage(Text::sprintf('PLG_ALFA_SHIPMENTS_STANDARD_MSG_MARKED_SHIPPED', $shipment->id));
$event->setRefresh(true);
```

## onAdminOrderDelete

| | |
|---|---|
| **When it fires** | When an order is deleted, by staff or over the REST API, before anything is removed. Once for each shipment row of the order that records a plugin. Core answers first: an order with a parcel that left the shop (shipped, delivered or returned, now or before its status was changed), a payment that was completed or is authorized, a refund that was completed or is still open, a chargeback or a reversal, a dispute or a document is refused, and so is an order that is not in the trash, and no plugin is asked. See [Deleting an order, or cancelling it](../services/orders.md#deleting-an-order-or-cancelling-it). |
| **Who receives it** | The plugin recorded on that row. |
| **What you are given** | `AdminOrderDeleteEvent`. `getOrder()` returns the order, and `getMethod()` the shipment row your plugin recorded, the one you are asked about. `setResult(bool)`: `false` refuses the delete; the default is `true`, and `setResult(true)` takes an earlier refusal back, with its reason. `setError(string)` refuses the delete and gives the reason, plain text in the language of the person who deletes; an empty text gives none. `getError()` returns it. |
| **What you are expected to do** | Nothing, to allow the delete. Call `setError()` with the reason to forbid it, for example while a pending parcel is booked with the carrier; `setResult(false)` alone forbids it without one. You need no check for a parcel on its way: core made it. You may also tidy up at the carrier here, but the delete can still be refused after your answer. |
| **What happens next** | If no plugin forbids it, the orders are locked, core asks its own questions again, and the order is deleted. If one does, that order is kept and the others of the same delete go on: staff read "Order #1204 was not deleted. The plugin Example Courier refused: " and the reason, or "... refused and gave no reason.", and the REST API answers 409 with the same sentence. |
| **If you are missing or you fail** | The base class allows the delete. If the plugin of record is disabled, missing or cannot start, the order is **not** deleted and staff are told which plugin to restore; so it is when its **Access** is a view level their account does not hold, and they are told to give it one it holds. An error you throw ends the whole delete, and none of its orders is deleted: staff and the REST API (500) read "Could not delete the order. No changes were made.", and the error's text is in the orders log. |

## onAdminShipmentCancel

| | |
|---|---|
| **When it fires** | When staff, or a REST client, delete one shipment, set it to **Cancelled** or move it to another shipping method, before anything is written. It does not fire for a save that does none of these (a tracking number, the status **Shipped**, the shipment's own method sent again), for a new shipment, for one that is cancelled already and is saved again, or for your own `shipmentUpdate()` and `deleteShipment()`. A delete core refuses itself, of a shipment that left the shop, does not ask you either, and neither does a save core refuses for its status, one that is none of the shipment's statuses letter for letter. The delete of the whole order asks [onAdminOrderDelete](#onadminorderdelete). |
| **Who receives it** | The plugin recorded on the shipment. On a move that is the plugin the shipment leaves, never the one it goes to. |
| **What you are given** | `AdminShipmentCancelEvent`. See the table below. |
| **What you are expected to do** | Nothing, to allow the change. While the parcel is booked with the carrier, call `setError()` with the reason and with how it is cancelled there, such as your own button; `setResult(false)` alone refuses without a reason. You may also cancel at the carrier here: no transaction is open while you are asked, and no booking of the shipment runs meanwhile (see [One booking at a time](./shipment-plugins.md#one-booking-at-a-time)). The change can still be refused after your answer, so record on the shipment what you cancelled at the carrier. |
| **What happens next** | With no objection the change is written. When you refuse, nothing of the save is written: staff read "Shipment #31 was not changed. The plugin Example Courier refused: " and your reason, or "... refused and gave no reason.", and the REST API answers 409 with the same sentence. A shipment that was given another shipping method while you were asked is not written either, and staff are asked to check it. |
| **If you are missing or you fail** | The base class allows the change. When the plugin of record is disabled or not installed, the delete is refused and staff read what to do; the change to **Cancelled** and the move go on, and staff read that the carrier was not asked (over the REST API the answer's `meta.warnings` carries `carrier_not_asked`). When it is enabled and its **Access** is a view level the account does not hold, nothing is written and staff are told to give it one it holds. An error you throw stops the change: nothing is written, its text is in the orders log, and the REST API answers 500. |

| Method of the event | Meaning |
|---|---|
| `getShipment()` | The shipment as it stands, before the change, as a `Shipment` reader: `id()`, `status()`, `trackingNumber()`, and `row()` for the stored row. Not the row itself, which the action events' `getShipment()` hands out: the reader has no `->id`, and `$event->getShipment()->id ?? 0` reads as 0 with no error. |
| `getOrder()` | Its order, as an `Order` reader |
| `isDelete()` | `true` when the shipment is deleted, `false` when it stays on the order |
| `getNewMethodId()` | The shipping method it moves to, 0 when it is not moved. It may be another method of your own plugin, with another account of the carrier. |
| `setError($text)` | Refuses, with the reason: plain text, in the language of the person who makes the change |
| `setResult(false)` | Refuses without a reason |

When `isDelete()` is `false` and `getNewMethodId()` is 0, the shipment is set to **Cancelled**. A save can move a
shipment and set it to **Cancelled** at once: you are asked once, and `getNewMethodId()` names the method.

## onClearData

| | |
|---|---|
| **When it fires** | When staff run Clear Data for your plugin under Tools > Extensions, remove the plugin with its data, or run Clear everything. |
| **Who receives it** | Your plugin alone. It is started for this even when it is disabled. |
| **What you are given** | `ClearDataEvent` (`administrator/src/Event/Tools/ClearDataEvent.php`). `getSource()` says which of the three asked. |
| **What you are expected to do** | Remove the data your plugin owns (its log rows, for example). Call `setMessage()` with one translated line about what was removed. If something could not be removed, call `setError()` with a translated line and return. |
| **What happens next** | Staff see your message on the result page. |
| **If you are missing or you fail** | Without the method, staff are told that automatic Clear Data is not supported, and nothing of yours is touched. An error you throw is logged and the clear counts as failed. A transaction you leave open is rolled back, everything you deferred until a commit inside it is discarded with it, and the clear counts as failed. |
