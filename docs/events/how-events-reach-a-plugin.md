---
sidebar_position: 1
title: How events reach a plugin
description: The two ways Alfa Commerce calls a plugin, what each asks of the plugin's author, and what happens when a plugin is missing or fails.
---

# How events reach a plugin

<AlfaVersion verified="2.3.0" />

An **event** is Alfa Commerce telling plugins that something is happening: an order changed status, a page is being
drawn, a payment provider called back. A plugin that wants to take part names the events it handles, and Alfa calls it
at the right moment.

Read this page before any other page about plugins. Every plugin type follows the rules explained here.

## What it does

Alfa calls plugins in one of two ways, and every event uses exactly one of them.

| | Announced to everyone | Addressed to one plugin |
|---|---|---|
| The technical name | A **broadcast** event | A **targeted** event |
| In plain words | "This happened. Anyone who cares may react." | "This job is yours. Please do it." |
| Who is called | Every enabled plugin that asked to hear the event, whatever its group | One named plugin, and nobody else |
| Typical use | An order changed status, a list is being drawn, stock moved | Take this payment, price this parcel, draw your own panel |
| If the plugin is missing | Nothing special. The others still hear it. | No other plugin is asked instead. What follows depends on the request: see [What can go wrong](#what-can-go-wrong). |
| Where the plugin names the event | `getSubscribedEvents()` | Nowhere: its public method with the event's name is the handler (see below) |

Both ways go through one class, `AlfaPluginHelper` (`administrator/src/Plugin/AlfaPluginHelper.php`). A plugin never
calls it; it is named here so that you can find the rules in the code.

## Announced to everyone (broadcast)

### What happens

```mermaid
sequenceDiagram
    autonumber
    actor Person as Shopper or staff
    participant Alfa as Alfa Commerce
    participant A as Plugin A
    participant B as Plugin B
    Person->>Alfa: Does something (for example, changes an order's status)
    Alfa->>Alfa: Saves the change
    Note over Alfa: The save is final here
    Alfa->>A: Announces the event
    A->>Alfa: Finished
    Alfa->>B: Announces the same event
    B->>Alfa: Finished
    Alfa->>Person: Shows the result
```

Alfa calls the listeners one after the other, in Joomla's priority order, and hands each the same event object.

### When it is used

For anything more than one plugin may care about: the administrator's list, form and save events, the menu and
permissions events, media, the item page and listing events, orders placed, status changes, stock, catalogue,
document and notification events.

### Who hears it

Every enabled plugin that is **loaded** in the request and **listed the event** in `getSubscribedEvents()`, whatever
its plugin group.

| Plugin group | When it is loaded |
|---|---|
| `alfa` (feature plugins) | By Alfa Commerce, every time the component starts: on the storefront, in the administrator, in the REST API and on the command line. Not while Clear everything holds the shop in maintenance. |
| `system` | By Joomla, on every request |
| The Alfa families (`alfa-payments`, `alfa-shipments`, `alfa-item-fields`, `alfa-form-fields`, `alfa-search`, `alfa-media`), and `inventory`, the group of the stock allocation providers | By Alfa Commerce, when the work at hand needs that family: the whole group, or the one plugin of it that the work names |
| Other Joomla groups (`content`, `user`, `task` and the others) | By Joomla, when Joomla itself needs them |

If your plugin exists to react to shop events, put it in the `alfa` group: it is loaded whenever the shop runs and
only then.

### What you must provide

Your plugin class implements Joomla's `SubscriberInterface` and lists every broadcast event it handles:

```php
namespace Acme\Plugin\Alfa\Thanks\Extension;

use Alfa\Component\Alfa\Administrator\Event\Orders\OrderStatusChangeEvent;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\Event\SubscriberInterface;

final class Thanks extends CMSPlugin implements SubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return [
            'onOrderStatusChange' => 'onOrderStatusChange',
        ];
    }

    public function onOrderStatusChange(OrderStatusChangeEvent $event): void
    {
        if (!$event->enteredCompleted()) {
            return;
        }

        $order = $event->getOrder();

        // Your own work, for example with $order->id().
    }
}
```

A method that is not listed is never called, even when it has the event's name.

### What happens next, and what can go wrong

It depends on what the event is for.

| The event | If your listener throws an error |
|---|---|
| **Asks whether something may happen** (a "before" event) | The operation stops and the error reaches the person. This is how a plugin refuses something. |
| **Reports what already happened, or collects what a page shows** (an "after" or display event) | The error is written to Joomla's log with the event and your listener's name, in the category `com_alfa.plugins`. For `onOrderStatusChange` it is written in `com_alfa.orders`, and the background work that announced it stands failed on the **Background** screen, where **Run again** calls the listeners that failed. The next listener still runs, and the page is still shown. |

So a broken plugin cannot blank a screen or silence the plugins after it. It also means that an error in an "after"
listener is easy to miss: look in the log.

## Addressed to one plugin (targeted)

### What happens

```mermaid
sequenceDiagram
    autonumber
    actor Provider as Payment provider
    participant Alfa as Alfa Commerce
    participant P as The one plugin named in the request
    Provider->>Alfa: Calls back about a payment
    Alfa->>Alfa: Finds the plugin and checks it can be used
    alt The plugin can be used
        Alfa->>P: Hands it the event
        P->>Alfa: Does its job and answers
        Alfa->>Provider: Passes the plugin's answer on
    else The plugin is disabled, missing or cannot be loaded
        Alfa->>Provider: Answers "try again later"
        Alfa->>Alfa: Raises an alert for staff
    end
```

The picture shows a payment provider's callback. Every targeted event has the same shape: Alfa selects one plugin,
checks it, and calls the one method that plugin declared for the event. Other plugins never see it.

### When it is used

For work that belongs to one plugin:

- a payment or shipping plugin's part of the cart, the checkout and the order pages, its provider's return and
  callback, and its staff actions;
- an item field's part of the item page, the cart line and the price;
- a search engine's own input;
- a panel a plugin owns, a tool it runs, and clearing the data it owns;
- the plugin's own background work: the tasks and jobs it declares (`onAlfaDeclareWork`), each run of them, and the
  news that one ended.

### What you must provide

A targeted event is handled by a **public method with the event's name**. Alfa starts the one plugin it addresses and
calls that method on it, with the event. Nothing else declares it: no list and no interface. A plugin whose class has
no such method takes no part in the event.

**A payment, shipping, item-field or search plugin** extends its family's base class, which already has a method for
some of the family's events. Write the methods you need; the family's page lists its events:

```php
use Alfa\Component\Alfa\Administrator\Plugin\PaymentsPlugin;

final class Mygateway extends PaymentsPlugin
{
    // The method is the handler: Alfa calls it by the event's name.
    public function onPaymentWebhook($event): void
    {
        // Handle your provider's callback.
    }
}
```

**Any other plugin** (a feature plugin in `alfa`, or a plugin of a group Joomla loads itself) writes the method the
same way:

```php
use Alfa\Component\Alfa\Administrator\Event\Tools\ClearDataEvent;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\Event\SubscriberInterface;

final class Thanks extends CMSPlugin implements SubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return ['onOrderStatusChange' => 'onOrderStatusChange'];
    }

    // Addressed to this plugin alone: never in getSubscribedEvents().
    public function onClearData(ClearDataEvent $event): void
    {
        // Remove the data this plugin owns.
    }

    // onOrderStatusChange() as in the example above.
}
```

**A plugin of a group Joomla loads itself** (`system`, `task`, `user`, `content` and the others) names no Alfa class
in its class line, as above: the event's class appears only in the method's signature. That way the plugin still loads
on a site where Alfa Commerce was uninstalled.

Three rules apply to all of them:

1. A plugin with targeted handlers is a `SubscriberInterface` plugin, even when its `getSubscribedEvents()` returns an
   empty list. Joomla puts every public `on...` method of any other plugin on its shared dispatcher, so the same
   method would also hear an announced event of that name.
2. A targeted event is never listed in `getSubscribedEvents()`. When Alfa addresses an event to a plugin that also
   lists it there, it writes an error to the log.
3. The method is public and has the event's exact name. A method that is protected or private, or has another name,
   is never called.

### What happens next

Whatever your method does is your plugin's answer: Alfa passes it on (to the provider, to the page, to the member of
staff). An error that leaves your method is treated as your plugin's failure, and what follows depends on the
request: a provider's callback, for example, is answered "500 Internal Server Error", so that the provider tries
again.

### What can go wrong

Before calling a targeted handler Alfa checks that the plugin can be used. These are the reasons it cannot
(`PluginUnavailable` in the code):

| Reason | What it means |
|---|---|
| `missing` | No plugin of that name is installed, or its files are gone |
| `disabled` | Installed but not enabled. A disabled plugin is never started. |
| `not_loaded` | Enabled, but its Access is a level the current user does not hold, so Joomla does not load it for this request |
| `unloadable` | Enabled, but it failed while starting |
| `wrong_family` | It does not extend the base class its group requires |
| `no_handler` | Its class has no public method with the event's name |
| `no_application` | No Joomla application runs in this process, so no plugin can be started |

Alfa never falls back to another plugin. What the person sees depends on what was asked:

| What was asked | What Alfa does when the plugin cannot be used |
|---|---|
| A new order with that payment or shipping plugin | Refuses the order before anything is saved |
| An order page that shows the plugin's part | Shows a neutral line in its place and changes nothing |
| A staff action on a payment or shipment | Refuses it, names the plugin as Extensions: Plugins does, and says how to restore it |
| A provider's or carrier's callback | Answers "503 Service Unavailable" with Retry-After, so the provider tries again, and raises one alert per plugin in the notification bell |
| A run of the plugin's own background work | A plugin disabled or missing leaves the task or job waiting, with no try counted, until it is enabled again. One that fails while starting counts a failed try, and one with no public method for the run fails the task or job at once. Access is not asked: background work runs as nobody, and the plugin is loaded for it whatever its Access. |

:::warning Callbacks need Access Public
A payment provider or a carrier calls your plugin as a guest. A payment or shipping plugin whose Access (Extensions:
Plugins) is a level a guest does not hold (anything but Public or Guest) is not loaded for those calls, and they are
answered "try again later".
:::

## Addressed to several plugins in turn

Three events about the cart are handed to each feature plugin in turn, the same event object to each:
`onCartTotals` (add a charge, one event for the whole cart), `onOrderPlaceValidate` (check the order before it is
placed, one event for the placement) and `onCartItemDisplay` (one event for each cart line).

- They go to the enabled plugins of the `alfa` group that the **customer's** access levels admit, in their order,
  each once.
- Each plugin handles them with public methods of their names, as above.
- A `system` plugin cannot add a charge or refuse a placement.

When staff operate a customer's cart and one of those plugins has an Access the customer holds but the staff account
does not, Joomla does not load it for the staff member. A member of staff with the permission "Carts: Check out on
behalf" still places the order with the plugin's part, because Alfa starts the plugin for the customer with its own
settings, in the staff member's request. For staff without that permission the cart shows its totals without that
plugin's part, says so, and the order cannot be placed from that screen. See
[When staff operate a customer's cart](./order-and-cart-events.md#when-staff-operate-a-customers-cart).

## Where the save becomes final

Many mistakes come from assuming that a change is already saved when it is not, or the other way round. Alfa saves a
change as one unit: either all of it is stored, or none of it. The moment it is stored for good is called the
**commit**. In this manual's diagrams it is the line "The save is final here".

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant L as Your listener
    Staff->>Alfa: Saves a record
    Alfa->>L: "Before" event: may this happen?
    L->>Alfa: Says nothing, or refuses
    Alfa->>Alfa: Writes the change
    Note over Alfa: The save is final here (the commit)
    Alfa->>L: "After" event: this happened
    L->>Alfa: Finished
    Alfa->>Staff: Shows the result
```

| Your listener runs | What it can rely on |
|---|---|
| In a "before" event | Nothing is saved yet. Refusing here stops the change. |
| In an "after" event | The change is saved for good, and the locks Alfa holds on an order are released. It is never called for a change that was undone. |

These events are announced only after the save is final: `onAlfaAdminAfterSave`, `onAlfaAdminAfterDelete`,
`onOrderStatusChange`, `onAlfaNotificationPushed` and `onAlfaPricesChanged`.

:::note What "saved" covers for an item, a discount, a tax, a label and a page section
`onAlfaAdminAfterSave` is announced once the whole save is final. For an item, a discount, a tax, a label and a page
section that save holds the rest of the record too (an item's prices, images and categories, the scope of a discount
or a tax, a label's name in each language, a page section's title and body in each language and its categories). The
stored prices are worked out afterwards. For an item, a listener that needs those uses `onItemAfterSave`. A discount and a
tax have no later event of their own: `onAlfaPricesChanged` follows only when a stored price changed. See
[Item and catalogue events](./item-and-catalogue-events.md).
:::

An "after" listener can be called a second time for the same change, for example when staff run a failed step again.
Write it so that running it twice does no harm.

## Naming your plugin

Whenever a plugin adds something to Alfa (a column, a row action, a menu entry, a dashboard card, a permission), it
names itself first, as **group.element**: the plugin's group (its folder under `plugins/`) and its element, in lower
case, joined by a dot. For example `alfa.thanks` or `alfa-payments.standard`.

Alfa uses the name to say in its logs and messages which plugin added what. It is a label, not a permission. A
contribution without it is refused.

## If nothing happens

| What you see | The usual cause |
|---|---|
| Your method is never called | The event is not listed in `getSubscribedEvents()` (broadcast), or the method of a targeted event is not public or its name is not the event's |
| The log says your plugin "lists" an event "both as a targeted handler and on the shared dispatcher" | The targeted event is also listed in `getSubscribedEvents()`. Alfa still calls your method for it and logs an ERROR (category `com_alfa.plugins`), and the method also hears any announced event of that name. Remove it from the list. |
| It works for you and not for guests or providers | The plugin's Access is not Public |
| A page shows without your part and without an error | Your listener threw an error in an "after" or display event. Look in Joomla's log, category `com_alfa.plugins`. |
| An order page shows a neutral line where your part was | Your plugin is disabled, missing or failed to start |

## Where to go next

- [Event flows](./flows.md) shows the order of events in nine flows, from placing an order to a search.
- [Event index](./event-index.md) lists every event with its way of delivery and the page that documents it.
- The events of one plugin type are on that type's page under Plugin Development.
