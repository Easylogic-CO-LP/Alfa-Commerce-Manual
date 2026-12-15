---
sidebar_position: 10
title: System, console and task plugins
description: What a plugin of a group that Joomla loads itself can do with Alfa Commerce events, and what the system and console plugins shipped with Alfa Commerce do.
---

# System, console and task plugins

<CreatePluginButton type="system" />

<AlfaVersion verified="3.0.0" />

Joomla has plugin groups of its own: `system`, `console`, `task`, `user`, `content` and others. Joomla loads them,
not Alfa Commerce. A plugin of such a group can still take part in the shop. This page says how, and what such a
plugin cannot do. It also describes the two plugins of these groups that ship with Alfa Commerce.

:::note These are Joomla's plugin types, not Alfa Commerce's
A system plugin is an ordinary Joomla plugin of Joomla's own `system` group. Alfa Commerce did not invent it and
adds nothing to it. The same is true of `console`, `task`, `content`, `user`, `authentication`, `fields` and
Joomla's other groups.

A Joomla system plugin can do any work that belongs to the whole site: change the HTTP response headers, redirect
a request, add something to every page. Hearing shop events is only one more thing it may do, and the only one this
page is about. For everything else, and for choosing the Joomla plugin type that fits your purpose, read
[Joomla's documentation on plugins](https://manual.joomla.org/docs/building-extensions/plugins/).

A system plugin is not the recommended home of every customisation. For work that belongs to the shop, a plugin of
an Alfa group is the better choice: see [When it is used](#when-it-is-used).
:::

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first. The words used here are explained in
the [Glossary](../reference/glossary.md).

## What it does

| Group | Loaded by Joomla | What it is for in a shop |
|---|---|---|
| `system` | On every request of the site | Reacting to shop events from anywhere on the site, also on pages that are not Alfa Commerce's |
| `console` | When Joomla's command line runs | Adding commands to `php cli/joomla.php` |
| `task` | When Joomla's Scheduled Tasks need it | A plugin's own timed work |

## When it is used

Use the `alfa` group (a feature plugin) when the plugin exists for the shop. Alfa loads that group whenever the shop
runs and only then.

Use `system` only when the plugin must also work on requests where Alfa Commerce does not run, or when it is a
plugin of another extension that also wants to hear shop events. A system plugin is loaded on every page of the
site, so keep its start cheap.

## What you must provide

### Events announced to everyone (broadcast)

A system plugin hears every broadcast Alfa event that it lists in `getSubscribedEvents()`. Nothing else is needed:
Joomla has already loaded the plugin when Alfa announces the event.

### Events addressed to one plugin (targeted)

A targeted event is handled by a public method with the event's name, as in every plugin. A plugin of a group Joomla
loads itself keeps its class line free of Alfa Commerce classes and interfaces: Joomla loads such a plugin whether
Alfa Commerce is installed or not, and if its class line named an Alfa Commerce interface or base class, PHP could not
load the class on a site where Alfa Commerce was uninstalled. The event's class appears only in the method's
signature, which PHP reads when the method is called:

```php
public function onExecuteToolAction(ExecuteToolActionEvent $event): void
{
    // Run the tool.
}
```

Alfa checks in one place (`AlfaPluginHelper::handles()`) that the class has a public method with the event's name,
and calls it when it addresses the event to this plugin.

The three rules of the events page hold here too: the plugin is a `SubscriberInterface` plugin, a targeted event never
goes in `getSubscribedEvents()`, and a method that is not public or has another name is never called.

Alfa Commerce classes may appear inside the plugin: as the type of a method's parameter, or in a method's body. PHP
loads those only when the method runs, and the method runs only when Alfa Commerce raised the event.

### What a system plugin cannot do

| It cannot | Why |
|---|---|
| Add a charge to the cart (`onCartTotals`) | These three events are handed only to the enabled plugins of the `alfa` group that the customer's access levels admit. A plugin of another group is never asked. |
| Refuse an order before it is placed (`onOrderPlaceValidate`) | The same. |
| Add its own part to a cart line (`onCartItemDisplay`) | The same. |
| Act as a payment, shipping, item-field, form-field or search plugin | Alfa calls those by their own group, and the plugin must extend that group's base class. |
| Declare and ask for work in Alfa's own background work | Only a plugin of an `alfa` group does: `BackgroundWork::of()` takes no other. See [Task plugins](#task-plugins). |

A plugin that needs any of the first three is a feature plugin of the `alfa` group.

## What happens next

A broadcast listener in a system plugin is treated like any other: an error in a "before" event stops the
operation, an error in an "after" or display event is logged (category `com_alfa.plugins`) and the next listener
runs.

One thing catches authors of system plugins out. `onOrderStatusChange` is announced by the shop's background work,
after the status change is saved. That work can run on any request: a shopper's page, a member of staff's page, an
API call, the cron command. Your listener must not read the current user or the current page to learn who changed
the order. Use what the event carries.

## A complete system plugin

This is a normal Joomla system plugin that also listens to Alfa Commerce. It writes a line to the file
`shopnotes.php` in Joomla's log folder when an order is completed, and offers one button on Alfa's Tools screen.
It is an example of the Alfa side only: it does none of the other things a Joomla system plugin may do.
The order event is announced to everyone. The tool list (`onGetToolActions`) is announced to everyone too. Running
the tool (`onExecuteToolAction`) is addressed to this plugin alone, so it is handled by the public method
`onExecuteToolAction()` and listed nowhere.

Tools and where their buttons appear are explained in [Admin screens](./admin-screen-plugins.md). They are used here
only to show a targeted event.

```text
plugins/system/shopnotes/
    shopnotes.xml
    services/provider.php
    src/Extension/Shopnotes.php
    language/en-GB/plg_system_shopnotes.ini
    language/en-GB/plg_system_shopnotes.sys.ini
```

### shopnotes.xml

```xml
<?xml version="1.0" encoding="utf-8"?>
<extension type="plugin" group="system" method="upgrade">
    <name>plg_system_shopnotes</name>
    <author>Acme</author>
    <creationDate>2026-11-12</creationDate>
    <copyright>(C) 2026 Acme</copyright>
    <license>GNU General Public License version 3 or later; see LICENSE</license>
    <version>1.0.0</version>
    <alfacore min="3.0" max="3.0"/>
    <description>PLG_SYSTEM_SHOPNOTES_XML_DESCRIPTION</description>
    <namespace path="src">Acme\Plugin\System\Shopnotes</namespace>
    <files>
        <folder plugin="shopnotes">services</folder>
        <folder>src</folder>
    </files>
    <languages folder="language">
        <language tag="en-GB">en-GB/plg_system_shopnotes.ini</language>
        <language tag="en-GB">en-GB/plg_system_shopnotes.sys.ini</language>
    </languages>
</extension>
```

### services/provider.php

```php
<?php

\defined('_JEXEC') or die;

use Acme\Plugin\System\Shopnotes\Extension\Shopnotes;
use Joomla\CMS\Extension\PluginInterface;
use Joomla\CMS\Factory;
use Joomla\CMS\Plugin\PluginHelper;
use Joomla\DI\Container;
use Joomla\DI\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container)
    {
        $container->set(
            PluginInterface::class,
            function (Container $container) {
                $plugin = new Shopnotes(
                    (array) PluginHelper::getPlugin('system', 'shopnotes'),
                );
                $plugin->setApplication(Factory::getApplication());

                return $plugin;
            },
        );
    }
};
```

### src/Extension/Shopnotes.php

```php
<?php

namespace Acme\Plugin\System\Shopnotes\Extension;

use Alfa\Component\Alfa\Administrator\Event\Orders\OrderStatusChangeEvent;
use Alfa\Component\Alfa\Administrator\Event\Tools\ExecuteToolActionEvent;
use Alfa\Component\Alfa\Administrator\Event\Tools\GetToolActionsEvent;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Log\Log;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\Event\SubscriberInterface;

\defined('_JEXEC') or die;

// The class line names nothing of Alfa Commerce, so the plugin loads without it.
final class Shopnotes extends CMSPlugin implements SubscriberInterface
{
    protected $autoloadLanguage = true;

    // Announced to everyone.
    public static function getSubscribedEvents(): array
    {
        return [
            'onOrderStatusChange' => 'onOrderStatusChange',
            'onGetToolActions' => 'onGetToolActions',
        ];
    }

    // Addressed to this plugin alone: onExecuteToolAction() below, called by its name.

    public function onOrderStatusChange(OrderStatusChangeEvent $event): void
    {
        if (!$event->enteredCompleted()) {
            return;
        }

        $order = $event->getOrder();

        // Joomla writes a log category to a file only when a logger was added for it.
        Log::addLogger(['text_file' => 'shopnotes.php'], Log::ALL, ['shopnotes']);

        Log::add('Order ' . $order->id() . ' was completed.', Log::INFO, 'shopnotes');
    }

    public function onGetToolActions(GetToolActionsEvent $event): void
    {
        // The plugin names itself first, as group.element. The surface is the tab of the
        // Tools screen the button is drawn on: a tool without a surface is not drawn at all.
        // A name no tab of Alfa has opens a tab of its own, with surface_label as its title.
        $event->add('system.shopnotes', 'shopnotes.check', 'PLG_SYSTEM_SHOPNOTES_TOOL_LABEL')
            ->meta('surface', 'shopnotes')
            ->meta('surface_label', 'PLG_SYSTEM_SHOPNOTES_TOOL_TAB');
    }

    public function onExecuteToolAction(ExecuteToolActionEvent $event): void
    {
        if ($event->getAction() !== 'shopnotes.check') {
            return;
        }

        $event->setMessage(Text::_('PLG_SYSTEM_SHOPNOTES_TOOL_DONE'));
    }
}
```

### language/en-GB/plg_system_shopnotes.ini

```ini
PLG_SYSTEM_SHOPNOTES="System - Shop notes"
PLG_SYSTEM_SHOPNOTES_XML_DESCRIPTION="Notes completed orders in Joomla's log."
PLG_SYSTEM_SHOPNOTES_TOOL_TAB="Shop notes"
PLG_SYSTEM_SHOPNOTES_TOOL_LABEL="Check Shop notes"
PLG_SYSTEM_SHOPNOTES_TOOL_DONE="Shop notes is enabled and hears the shop's events."
```

### language/en-GB/plg_system_shopnotes.sys.ini

```ini
PLG_SYSTEM_SHOPNOTES="System - Shop notes"
PLG_SYSTEM_SHOPNOTES_XML_DESCRIPTION="Notes completed orders in Joomla's log."
```

## What can go wrong

| What you see | The usual cause |
|---|---|
| The plugin fails to load after Alfa Commerce was uninstalled | Its class line names an Alfa class or interface. |
| The tool is not listed on Tools | The plugin lists the tool and declares no `onExecuteToolAction` (Alfa shows a tool only when its plugin can run it), or the tool names no surface with `meta('surface', ...)`. |
| The targeted method is never called | The method is not public, or its name is not the event's. Listing the event in `getSubscribedEvents()` does not deliver it: Alfa calls the public method of the event's name. |
| Alfa's log says an event is listed in both places | The event is addressed to this plugin and also listed in `getSubscribedEvents()`. |
| The plugin does not appear on the Extensions tab of Tools (**Manage Alfa extensions**), so its data cannot be cleared from there | Alfa lists there the plugins of groups whose name starts with `alfa`, plugins whose namespace starts with `Alfa\`, and a plugin of any other group whose class has a public `onClearData()` method, enabled or not. If yours is missing, the method is not public or is not named `onClearData`. If it is shown as "Could not be read", its code threw while Alfa loaded it, and the maintenance log (`com_alfa_maintenance.php`) says what; when loading it stopped the request, it is not loaded again until **Try loading again**. |

## The system plugin that ships: Alfa Commerce Sync

`plugins/system/alfasync` (shown in Joomla as "System - Alfa Commerce Sync") is installed and enabled with Alfa
Commerce. It listens only to Joomla's own events and does the work that has to happen outside Alfa's pages:

| When | What it does |
|---|---|
| A Joomla user is saved or deleted, or Users > Batch changes the groups of accounts | Keeps Alfa's own user records in step, and has the price index follow a user who moved to other user groups. What the shop keeps of a deleted account goes or stays as [When a customer's account is deleted](../services/customer-account.md#when-a-customers-account-is-deleted) says. A deleted account that a rule's customer scope or price rows still name raises the notification "A deleted account (#15) is still named by rules or prices". |
| A Joomla user group is saved or deleted | Keeps Alfa's user group records in step: a deleted group takes its price display with it, and so do the groups under it, which Joomla deletes too. The delete of a group is refused, with Joomla's own error, when the group is the last user group of a discount, a tax, a payment method or a shipping method, or when price rows are for it ("The group was not deleted: ..." says which and what to do). The groups under it are judged with it, and the message names them. |
| A content language is added, saved or published | Makes that language's Alfa tables, and asks the shop's search index for a new build. A language new to the shop also gets the names of the countries and regions, as a background task (see [Countries and regions](../services/countries-and-regions.md#names-in-each-language)). A deleted content language asks for a new build of the index too. |
| An Alfa language pack is installed or updated | Has Alfa name its order statuses and system fields in the new language. |
| Joomla's registration page is opened | Sends the visitor to Alfa's own registration page. Login, profile and password pages are not touched. |
| A request on the site calls a payment or shipping webhook task (`task=payment.webhook` or `task=shipment.webhook` of `com_alfa`) | Marks the request before Joomla routes it, so that Joomla's language filter and its SEF plugin leave it alone and a provider's GET to the plain webhook address reaches the plugin without a redirect. See [Return and webhook addresses](./payment-plugin-money.md#return-and-webhook-addresses). |
| A storefront page, or an administrator page of staff who manage the shop, is drawn | Lets that page start the shop's background work when work is waiting. An administrator page drawn while nothing is due, but a job starts within 30 minutes, asks at that start, and again at each later start a turn leaves waiting. |
| An API request has been answered | Runs waiting background work for a moment. |
| Joomla's page cache asks | Keeps the cart page, and every page of a visitor who has a cart, typed checkout details, or a currency or a place of their own in the session, out of the cache. The pages that show a visitor's own data also keep themselves out of the cache without this plugin; what only this plugin does is keep such a visitor from being given a page stored for another visitor. |
| An administrator page starts | Loads the texts of Alfa's guided tours, and on Joomla's own screens the script an Alfa tour needs to step through them. |
| A text runs Joomla's content plugins (`onContentPrepare`), anywhere on the site | Draws the shop's shortcodes in it, `{afield 3}`, `{aproduct weight}`, `{apayment}` and `{ashipping}`, with the product's own data. See [Shortcodes in texts](../services/shortcodes.md). |
| A site menu item is saved or deleted, a payment or shipping plugin is saved from its form, Alfa's Options are saved, or a staff member completes, skips or puts off one of Alfa's guided tours | Has the setup checklist checked again. Also when a payment or shipping plugin is enabled or disabled from the Plugins list. A save of the Options that changes what the shop's search covers (the search settings of the Options) asks the shop's search index for a new build. |
| Clear everything is running (maintenance) | Leaves the Alfa modules out of pages, refuses a save of Alfa's Options, and tells staff on other screens. |
| An Alfa plugin or package is about to be uninstalled | Says that its data stays. See [the installer gate](./overview.md#the-installer-gate). |
| An Alfa extension is installed, updated, uninstalled, enabled or disabled (the Plugins list, Extensions: Manage, its own form) | Has the dashboard cards and the setup checklist worked out again, brings a standing notification of extensions not built for this version up to date, and keeps an `alfa` plugin's declared background work and its consumer row of the shop's changes in step with the plugin. See [The Alfa Commerce lines your extension is built for](./overview.md#the-alfa-commerce-lines-your-extension-is-built-for). |
| The administrator menu is built | Hides the Tools and Background entries from staff without the permission for them (Use Maintenance Tools). |
| A request ends in a server error | Writes one line to Alfa Commerce's error log (`com_alfa_errors.php` in Joomla's log folder) and shows the page a sentence with the error's reference instead of the error; a signed-in Super User reads what failed as well. See [The error log](../architecture/integrity-and-security.md#the-error-log). |

Its one setting is Debug Logging, which writes what it does to the file `alfa_sync.php` in Joomla's log folder.

**If it is disabled or missing.** Every Alfa Commerce administrator page shows a warning that Alfa Commerce needs
it, and says what stops: the guided tours show language keys, Alfa no longer follows Joomla's users and user groups,
the storefront and the administrator pages outside Alfa Commerce no longer start the background work, which then runs
only from Alfa Commerce's own administrator pages, the Background screen, the cron command and the web-cron address,
and a language pack installed meanwhile takes effect only after **Language tables** is run on the Maintenance tab of
Tools. Staff
who may manage plugins get a link to the plugin. The warning does not name it, but the shop's variables stop too: every
text shows them as typed, and the editors have no **Alfa Commerce** button.

The plugin must also run for visitors who are not logged in. Enabled with an Access that they do not hold (a level
other than Public or Guest), Joomla does not run it for them, its page cache rule does not apply to them, and they read
the shop's variables as typed. See
[Caches](../architecture/caches.md#the-page-cache-rule).

The warnings:

- The warning for a disabled or missing plugin says first that Alfa Commerce's own pages and modules still keep a
  visitor's cart, checkout details and order out of Joomla's "System - Page Cache", and then what is lost: a shopper
  with items in the cart, or priced in a currency or place of their own, can be shown a page the page cache stored for
  another visitor, with an empty cart and the shop's own prices. It then names what stops, as above, and one more
  thing: the setup checklist no longer updates at once when a payment or shipping plugin is saved or switched. Its
  last sentence before what to do says that a payment or shipping provider that checks its notification address with
  a GET is redirected instead of reaching its plugin, and that a POST still reaches it.
- A third case gets its own warning on every Alfa Commerce administrator page: the plugin is enabled, but its Access
  is a level that visitors who are not logged in do not hold. It says the same about the page cache and about a
  provider's GET, and to set the Access to Public.
- The notification "Joomla page cache" says each of the three cases while "System - Page Cache" is enabled.

## The console plugin that ships: three commands

`plugins/console/alfa` (shown as "Console - Alfa Commerce") adds three commands to Joomla's command line. Run them
as `php cli/joomla.php` followed by the command.

### `alfa:tasks:run`

**What it does.** Runs the shop's waiting background work for up to 25 seconds, or until nothing is due: Alfa's own
work and the work of every plugin alike.

**When it is used.** From the server's cron, every minute, on a shop that should not depend on visits to run its
background work.

**Options.** None of its own. Joomla's `--live-site` gives the site's address.

**The site's address.** Work run here writes the site's address into what it makes: an order e-mail's `{site_url}`
and its pictures, the staff link of a staff message, the payment and shipping plugins' return and webhook addresses,
the shop's address in outgoing notifications, the web-cron address. Every one of them takes the same root
(`SiteAddress::root()`): the site's own in a visit, an API request or an administrator page, and on the command line
`$live_site` of `configuration.php`, else the `--live-site` option, its scheme, host, port and folder. A cron line
that names the site gives the same addresses as a visit:

```bash
php cli/joomla.php alfa:tasks:run --live-site=https://shop.example
```

With neither, Joomla's own placeholder address (`https://joomla.invalid/set/by/console/application`) stands in it.

| Exit code | Meaning |
|---|---|
| 0 | The work ran, or nothing was due |
| 1 | Refused: the shop is in maintenance, the background work is paused during an update, or the command was called inside an open database transaction or while an order was locked |
| 2 | It failed. The Alfa Commerce log names the cause. |

### `alfa:tasks:prune`

**What it does.** Deletes finished tasks and jobs that are old enough, by the same rules as the hourly job
`tasks.prune` and **Clean up completed jobs** on the Background screen. It works for up to 25 seconds. Failed tasks and
jobs, and tasks whose outcome is unknown, stay until staff act on them on the Background screen. The same pass removes
the settled rows of the outgoing notifications past their keeping, and the previous secret of a webhook whose 24 hours
of overlap have ended.

| The task | Deleted |
|---|---|
| Done, of one of six kinds whose result the order itself shows: `order.stock`, `order.entitlements`, `order.documents`, `payment.automation`, `shipment.automation`, `payment.refund_flip` | 7 days after it finished |
| Done, of any other kind (the e-mails, the plugins' reaction to a status change, the jobs, every task and job of an extension) | 30 days after it finished |
| Resolved or cancelled | 30 days after it was resolved or cancelled |
| The newest done run of each job that covers the whole shop, Alfa's or an extension's (a job asked for with no scope, such as `catalogue.rebuild`, `stock.effects.drain`, `search.words`, the checks that keep their results and `tasks.prune` itself), and of `search.rebuild` for each search engine | Never. It is kept as the record of the last run: when it ran and what it reported. |

**Options.** None.

| Exit code | Meaning |
|---|---|
| 0 | Done. It prints how many tasks were deleted. |
| 1 | The shop is in maintenance |
| 2 | It failed. The Alfa Commerce log names the cause. |

### `alfa:inventory:audit`

**What it does.** Compares the stock figures with the stock records and reports what disagrees. It only reads:
nothing is changed or repaired. Repairs are made on the Inventory audit page.

| Option | Meaning |
|---|---|
| `item` | Audit only these item ids. Give the option once per id, or separate the ids with commas. Without it the whole catalogue is audited. |
| `json` | Print the report as JSON. |

Both are written with two leading hyphens on the command line, as every long option is.

| Exit code | Meaning |
|---|---|
| 0 | Nothing found |
| 1 | At least one finding. Lines listed "for information" do not count. |
| 2 | The audit could not run: a wrong item id, maintenance, or an error |

The console plugin is separate from Alfa Commerce Sync, so the commands keep working while that plugin is
disabled.

## Task plugins

Alfa Commerce ships no task plugin.

Alfa has background work of its own: tasks and jobs, run by its task runner and listed on the Background screen. A plugin
of an `alfa` group declares tasks and jobs of its own in `onAlfaDeclareWork`, asks for them through
`BackgroundWork::of($this)` and runs them in `onAlfaRunTask` and `onAlfaRunJob`; a job declared with `every()` is
owed by the runner itself, every 5 minutes to 30 days. See
[Background work of a plugin](./background-work-plugins.md). A plugin of a group that Joomla loads itself
(`system`, `task` and the others) owns no work: `BackgroundWork::of()` takes only a plugin of an `alfa` group.

Work at a fixed time of day, which Alfa's runner does not offer because it runs on visits and on cron, uses Joomla's
Scheduled Tasks where the shop runs Joomla's scheduler from cron: a plugin of the `task` group, written and set up the
way Joomla's documentation describes. That is Joomla's feature, not Alfa's. Its routine's whole run is one line that
asks for the job of your `alfa` plugin, handing the plugin Joomla boots for it:

```php
BackgroundWork::of($this->getApplication()->bootPlugin('example', 'alfa'))->job('report.nightly')->enqueue();
```

Joomla's scheduler says when; the job runs, is tried again and shows on the Background screen as any other. If such a plugin
also handles a targeted Alfa event, it handles it with a public method of the event's name and no Alfa interface, as
shown above.

A plugin's code can still run inside work that Alfa queues, without queuing anything itself. The clearest case is a
listener of `onOrderStatusChange`: Alfa records each listener's run as part of a task, and staff can run a failed
one again.

The background work engine is described on its own page, [Background work](../architecture/background-work.md).

## Not documented yet

- The `webservices` plugin that ships (`plugins/webservices/alfa`), which registers the REST API's routes. It
  belongs with the REST API pages.
