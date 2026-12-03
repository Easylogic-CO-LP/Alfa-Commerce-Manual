---
sidebar_position: 9
title: Adding routes to the REST API
description: How a plugin of the alfa group adds addresses of its own to the REST API, with Joomla's router calls, its own permission and its own answer, how it hears the shop's changes, and how the integration account that calls it is set up.
---

# Adding routes to the REST API

<AlfaVersion verified="2.3.0" />

A plugin of the **`alfa`** group can add addresses of its own to the shop's REST API, under
`v1/alfa/ext/<element>/`, where `<element>` is the plugin's element (`example` for `plg_alfa_example`). It declares
them with Joomla's own router calls, as a webservices plugin does, and answers each request itself. An integrator that
speaks a dialect of its own (Base.com, a marketplace, an ERP) is served this way without a component of its own and
without a second plugin.

## Two ways an event reaches a plugin

Alfa Commerce delivers an event in one of two ways, and a plugin names it in one place only:

- **Announced to every plugin (broadcast):** named in `getSubscribedEvents()`. The shop's changes are announced this
  way: the stock, price, order status and placed order events below.
- **Addressed to one plugin (targeted):** handled by the plugin's public method with the event's name, never named in
  `getSubscribedEvents()`. Both route events on this page are targeted: core sends them to the plugin the address
  names and to no other. A plugin without one of the two methods takes no part, and its addresses answer 404.

[How events reach a plugin](../events/how-events-reach-a-plugin.md) tells the whole story of both.

## What it does

Joomla's API application lets only the `webservices` and `system` groups hear `onBeforeApiRoute`. Alfa Commerce's own
webservices plugin bridges it: when a request's address starts with `v1/alfa/ext/<element>/`, it boots the plugin of
that element alone and asks it, with `onAlfaBeforeApiRoute`, to write its routes on a router of its own. Every route
that keeps the rules below is put on the application's router after the core routes. A request on it then reaches the
plugin through `onAlfaApiRequest`, once Joomla has checked the token and Alfa Commerce has checked the route's
permission and the size of the body.

| Event | Class | The plugin's job |
|---|---|---|
| `onAlfaBeforeApiRoute` | `ApiRoutesEvent` | Write its routes on `getRouter()`, under `getPrefix()`, and do nothing else: it runs before the token is checked |
| `onAlfaApiRequest` | `ApiRequestEvent` | Read the request and answer it, once |

The two methods, ready to copy:

```php
use Alfa\Component\Alfa\Administrator\Event\Api\ApiRequestEvent;
use Alfa\Component\Alfa\Administrator\Event\Api\ApiRoutesEvent;

public function onAlfaBeforeApiRoute(ApiRoutesEvent $event): void
{
    // Write the routes on $event->getRouter(), under $event->getPrefix().
}

public function onAlfaApiRequest(ApiRequestEvent $event): void
{
    // Read the request and answer it with one respond...() or refuse().
}
```

A plugin adds addresses of its own; it never replaces, removes or shadows a core address. No core route is registered
under `v1/alfa/ext/`. To change what a core address does, a plugin listens to the events of the services behind it
([Listening to the shop's changes](#listening-to-the-shops-changes)), which run the same whichever door the change
came through.

## A complete plugin: plg_alfa_example

The smallest plugin that uses everything on this page: one address, `GET v1/alfa/ext/example/hello`, behind its own
permission, answering plain JSON; one setting; one stock event heard. It also checks the product's stock 15 minutes
after it moved, in a background job, and shows the shop's units low on stock as a tile on the Dashboard, counted by a
second job once a day; both jobs are walked on
[Background work of a plugin](./background-work-plugins.md#the-example-plugins-job-line-by-line). Copy it, rename
`example` and `Acme`, and it installs and answers.

```
plg_alfa_example/
    example.xml                              the manifest
    services/provider.php                    Joomla's service provider: builds the plugin
    src/Extension/Example.php                the plugin
    src/Result/LowStockResult.php            the stored result the Dashboard tile reads
    language/en-GB/plg_alfa_example.ini      the setting's, the permission's, the jobs' and the tile's texts
    language/en-GB/plg_alfa_example.sys.ini  the name in the extension lists
    language/el-GR/...                       the same keys in Greek
```

### example.xml

The group is `alfa`; the element is the folder of `<folder plugin="example">`; `<namespace path="src">` maps `src/` to
the namespace, so `src/Extension/Example.php` is `Acme\Plugin\Alfa\Example\Extension\Example`. The `<config>` fields
are the plugin's settings, read as `$this->params`.

```xml
<?xml version="1.0" encoding="utf-8"?>
<extension type="plugin" group="alfa" method="upgrade">
    <name>plg_alfa_example</name>
    <author>Acme</author>
    <creationDate>2026-11</creationDate>
    <copyright>(C) 2026 Acme</copyright>
    <license>GNU General Public License version 3 or later</license>
    <version>1.2.0</version>
    <alfacore min="2.3" max="2.3"/>
    <description>PLG_ALFA_EXAMPLE_XML_DESCRIPTION</description>
    <namespace path="src">Acme\Plugin\Alfa\Example</namespace>
    <files>
        <folder plugin="example">services</folder>
        <folder>src</folder>
    </files>
    <languages folder="language">
        <language tag="en-GB">en-GB/plg_alfa_example.ini</language>
        <language tag="en-GB">en-GB/plg_alfa_example.sys.ini</language>
        <language tag="el-GR">el-GR/plg_alfa_example.ini</language>
        <language tag="el-GR">el-GR/plg_alfa_example.sys.ini</language>
    </languages>
    <config>
        <fields name="params">
            <fieldset name="basic">
                <field name="greeting" type="text" default="hello" required="true"
                       label="PLG_ALFA_EXAMPLE_GREETING" description="PLG_ALFA_EXAMPLE_GREETING_DESC"/>
            </fieldset>
        </fields>
    </config>
</extension>
```

### services/provider.php

Joomla calls it to build the plugin: the plugin's row (its saved settings) from `PluginHelper::getPlugin()`, the
application, and the database the job reads. This is Joomla 6's form, the settings alone; a constructor given the dispatcher first is deprecated and
goes in Joomla 7.

```php
<?php

\defined('_JEXEC') or die;

use Acme\Plugin\Alfa\Example\Extension\Example;
use Joomla\CMS\Extension\PluginInterface;
use Joomla\CMS\Factory;
use Joomla\CMS\Plugin\PluginHelper;
use Joomla\Database\DatabaseInterface;
use Joomla\DI\Container;
use Joomla\DI\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container): void
    {
        $container->set(PluginInterface::class, static function (Container $container): PluginInterface {
            $plugin = new Example((array) PluginHelper::getPlugin('alfa', 'example'));
            $plugin->setApplication(Factory::getApplication());
            $plugin->setDatabase($container->get(DatabaseInterface::class));

            return $plugin;
        });
    }
};
```

### src/Extension/Example.php

```php
<?php

namespace Acme\Plugin\Alfa\Example\Extension;

\defined('_JEXEC') or die;

use Acme\Plugin\Alfa\Example\Result\LowStockResult;
use Alfa\Component\Alfa\Administrator\Background\BackgroundWork;
use Alfa\Component\Alfa\Administrator\Card\AttentionTile;
use Alfa\Component\Alfa\Administrator\Card\CardRegistry;
use Alfa\Component\Alfa\Administrator\Event\Access\GetAccessActionsEvent;
use Alfa\Component\Alfa\Administrator\Event\Api\ApiRequestEvent;
use Alfa\Component\Alfa\Administrator\Event\Api\ApiRoutesEvent;
use Alfa\Component\Alfa\Administrator\Event\Background\DeclareWorkEvent;
use Alfa\Component\Alfa\Administrator\Event\Background\RunJobEvent;
use Alfa\Component\Alfa\Administrator\Event\Card\CollectCardsEvent;
use Alfa\Component\Alfa\Administrator\Event\Inventory\InventoryAdjustedEvent;
use Alfa\Component\Alfa\Administrator\Helper\AlfaHelper;
use Alfa\Component\Alfa\Administrator\Service\Inventory\InventoryAvailabilityService;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Log\Log;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\CMS\Router\Route as AdminRoute;
use Joomla\Database\DatabaseAwareInterface;
use Joomla\Database\DatabaseAwareTrait;
use Joomla\Database\ParameterType;
use Joomla\Event\SubscriberInterface;
use Joomla\Router\Route;

final class Example extends CMSPlugin implements SubscriberInterface, DatabaseAwareInterface
{
    use DatabaseAwareTrait;

    protected $autoloadLanguage = true;

    /** @return array<string, string> */
    public static function getSubscribedEvents(): array
    {
        return [
            'onAlfaGetAccessActions' => 'onAlfaGetAccessActions',
            'onInventoryAdjusted' => 'onInventoryAdjusted',
            'onAlfaCollectCards' => 'onAlfaCollectCards',
        ];
    }

    public function onAlfaGetAccessActions(GetAccessActionsEvent $event): void
    {
        $event->action('alfa.example', 'alfa.example.hello', 'PLG_ALFA_EXAMPLE_ACCESS_HELLO', 'PLG_ALFA_EXAMPLE_ACCESS_HELLO_DESC');
    }

    public function onAlfaBeforeApiRoute(ApiRoutesEvent $event): void
    {
        $event->getRouter()->addRoute(new Route(['GET'], $event->getPrefix() . '/hello', 'example.hello', [], [
            'component' => 'com_alfa',
            'alfa_permission' => 'alfa.example.hello',
            'format' => ['application/json'],
        ]));
    }

    public function onAlfaApiRequest(ApiRequestEvent $event): void
    {
        // One route, so the task is always 'hello'.
        $event->respondJson([
            (string) $this->params->get('greeting', 'hello') => (string) ComponentHelper::getParams('com_alfa')->get('store_name', ''),
            'account' => $event->getIdentity()->username,
        ]);
    }

    public function onInventoryAdjusted(InventoryAdjustedEvent $event): void
    {
        Log::addLogger(['text_file' => 'plg_alfa_example.php'], Log::ALL, ['plg_alfa_example']);
        Log::add(sprintf(
            'Stock of item %d, combination %d, location %d changed by %s.',
            $event->argument('itemId'),
            $event->argument('combinationId'),
            $event->argument('locationId'),
            $event->argument('quantityDelta'),
        ), Log::INFO, 'plg_alfa_example');

        // The product's stock moved: check it in 15 minutes. Every change of the same product in those minutes joins
        // this one waiting job, so a busy product is checked once. A change that comes once the check has started
        // makes it run once more from the start when it finishes, so the check always ends having seen the last one.
        $itemId = (int) $event->argument('itemId');

        BackgroundWork::of($this)
            ->job('stock.check')
            ->scope((string) $itemId)
            ->with(['item' => $itemId])
            ->notBefore(new \DateTimeImmutable('+15 minutes'))
            ->enqueue();
    }

    /**
     * The plugin's tile on the Dashboard's attention strip: the units low on stock as the job lowstock.count last
     * counted them, at place 950, between core's Out of stock (900) and Prices (1000). It shows only while there is
     * something to act on; its Check again and the Dashboard's Update all run its job.
     */
    public function onAlfaCollectCards(CollectCardsEvent $event): void
    {
        if ($event->screen() !== CardRegistry::SCREEN_DASHBOARD) {
            return;
        }

        $event->attention('alfa.example', 'lowstock')
            ->reads(new LowStockResult())
            ->ordering(950)
            ->when(static fn (): bool => AlfaHelper::can(section: 'items', action: 'view'))
            ->shows(static function (AttentionTile $tile, array $status): void {
                $low = LowStockResult::counts(summary: (array) ($status['summary'] ?? []))['low'] ?? 0;

                if ($low === 0) {
                    return;
                }

                $tile->severity('info')
                    ->kind(Text::_('PLG_ALFA_EXAMPLE_TILE_KIND'))
                    ->figure(number_format($low, 0, Text::_('DECIMALS_SEPARATOR'), Text::_('THOUSANDS_SEPARATOR')))
                    ->sentence(Text::plural('PLG_ALFA_EXAMPLE_TILE_SENTENCE', $low))
                    ->link(Text::_('PLG_ALFA_EXAMPLE_TILE_GO'), AdminRoute::_('index.php?option=com_alfa&view=items&filter[stock]=low', false));
            });
    }

    public function onAlfaDeclareWork(DeclareWorkEvent $work): void
    {
        $work->job('stock.check')
            ->label('PLG_ALFA_EXAMPLE_JOB_STOCK_CHECK')
            ->covers('PLG_ALFA_EXAMPLE_JOB_STOCK_CHECK_COVERS');

        // The count the Dashboard tile reads, once a day, and whenever Check again or Update all asks for it.
        $work->job('lowstock.count')
            ->label('PLG_ALFA_EXAMPLE_JOB_LOW_COUNT')
            ->every(days: 1);
    }

    public function onAlfaRunJob(RunJobEvent $job): void
    {
        match ($job->getWorkName()) {
            'stock.check' => $this->checkStock($job),
            'lowstock.count' => $this->countLow($job),
        };
    }

    /**
     * One step of the shop's count of the units low on stock: first the published products without published
     * variants, then the published variants of published products, at most getUnits() rows a step after the bookmark
     * (the phase, the last row read, the count so far and the moment the count began). The last step keeps the result
     * for the tile (LowStockResult::store()) and reports the count.
     */
    private function countLow(RunJobEvent $job): void
    {
        $db = $this->getDatabase();
        $units = $job->getUnits();
        $mark = $job->getCheckpoint() + ['phase' => 'products', 'after' => 0, 'low' => 0, 'begun' => gmdate('Y-m-d H:i:s')];
        $noVariants = 'NOT EXISTS (SELECT 1 FROM ' . $db->quoteName('#__alfa_item_combinations', 'v')
            . ' WHERE ' . $db->quoteName('v.item_id') . ' = ' . $db->quoteName('i.id') . ' AND ' . $db->quoteName('v.state') . ' = 1)';

        if ($job->getCheckpoint() === []) {
            $products = (int) $db->setQuery($db->getQuery(true)->select('COUNT(*)')->from($db->quoteName('#__alfa_items', 'i'))->where($db->quoteName('i.state') . ' = 1')->where($noVariants))->loadResult();
            $variants = (int) $db->setQuery(
                $db->getQuery(true)
                    ->select('COUNT(*)')
                    ->from($db->quoteName('#__alfa_item_combinations', 'c'))
                    ->join('INNER', $db->quoteName('#__alfa_items', 'i'), $db->quoteName('i.id') . ' = ' . $db->quoteName('c.item_id'))
                    ->where($db->quoteName('c.state') . ' = 1')
                    ->where($db->quoteName('i.state') . ' = 1'),
            )->loadResult();
            $job->total($products + $variants);
        }

        if ($mark['phase'] === 'products') {
            $rows = $db->setQuery(
                $db->getQuery(true)
                    ->select($db->quoteName(['i.id', 'i.manage_stock', 'i.stock_low', 'i.available_quantity']))
                    ->from($db->quoteName('#__alfa_items', 'i'))
                    ->where($db->quoteName('i.state') . ' = 1')
                    ->where($db->quoteName('i.id') . ' > :after')
                    ->where($noVariants)
                    ->bind(':after', $mark['after'], ParameterType::INTEGER)
                    ->order($db->quoteName('i.id'))
                    ->setLimit($units),
            )->loadObjectList();

            foreach ($rows as $product) {
                $mark['low'] += self::isLow($product, null) ? 1 : 0;
            }

            // The products done, the variants next; else the next products after the last one read.
            $mark = \count($rows) < $units ? ['phase' => 'variants', 'after' => 0] + $mark : ['after' => (int) end($rows)->id] + $mark;
            $job->walked(\count($rows))->next($mark);

            return;
        }

        $rows = $db->setQuery(
            $db->getQuery(true)
                ->select($db->quoteName(['c.id', 'c.manage_stock', 'c.stock_low', 'c.available_quantity']))
                ->select($db->quoteName(['i.manage_stock', 'i.stock_low', 'i.available_quantity'], ['item_manage_stock', 'item_stock_low', 'item_available_quantity']))
                ->from($db->quoteName('#__alfa_item_combinations', 'c'))
                ->join('INNER', $db->quoteName('#__alfa_items', 'i'), $db->quoteName('i.id') . ' = ' . $db->quoteName('c.item_id'))
                ->where($db->quoteName('c.state') . ' = 1')
                ->where($db->quoteName('i.state') . ' = 1')
                ->where($db->quoteName('c.id') . ' > :after')
                ->bind(':after', $mark['after'], ParameterType::INTEGER)
                ->order($db->quoteName('c.id'))
                ->setLimit($units),
        )->loadObjectList();

        foreach ($rows as $variant) {
            $product = (object) ['manage_stock' => $variant->item_manage_stock, 'stock_low' => $variant->item_stock_low, 'available_quantity' => $variant->item_available_quantity];
            $mark['low'] += self::isLow($product, $variant) ? 1 : 0;
        }

        if (\count($rows) === $units) {
            $job->walked(\count($rows))->next(['after' => (int) end($rows)->id] + $mark);

            return;
        }

        // Every unit read: the count kept where the tile reads it, as of the moment the count began.
        (new LowStockResult())->store(
            summary: ['now' => $mark['begun'], 'finished_at' => gmdate('Y-m-d H:i:s'), 'sections' => ['low' => ['count' => $mark['low']]]],
            rowsBySection: [],
        );
        $job->walked(\count($rows))->finished(['low' => $mark['low']]);
    }

    /**
     * One step of a product's check: the product alone when it has no variants, else its published variants from the
     * bookmark on. The bookmark holds the last variant read and the count so far.
     */
    private function checkStock(RunJobEvent $job): void
    {
        $db = $this->getDatabase();
        $itemId = (int) $job->getData()['item'];
        $after = (int) ($job->getCheckpoint()['after'] ?? 0);
        $low = (int) ($job->getCheckpoint()['low'] ?? 0);

        $product = $db->setQuery(
            $db->getQuery(true)
                ->select($db->quoteName(['state', 'manage_stock', 'stock_low', 'available_quantity']))
                ->from($db->quoteName('#__alfa_items'))
                ->where($db->quoteName('id') . ' = :id')
                ->bind(':id', $itemId, ParameterType::INTEGER),
        )->loadObject();

        if ($product === null || (int) $product->state !== 1) {
            $job->walked(0)->finished(['low' => 0]);

            return;
        }

        $variants = $db->setQuery(
            $db->getQuery(true)
                ->select($db->quoteName(['id', 'manage_stock', 'stock_low', 'available_quantity']))
                ->from($db->quoteName('#__alfa_item_combinations'))
                ->where($db->quoteName('item_id') . ' = :item')
                ->where($db->quoteName('state') . ' = 1')
                ->where($db->quoteName('id') . ' > :after')
                ->bind(':item', $itemId, ParameterType::INTEGER)
                ->bind(':after', $after, ParameterType::INTEGER)
                ->order($db->quoteName('id'))
                ->setLimit($job->getUnits()),
        )->loadObjectList();

        if ($after === 0 && $variants === []) {
            $job->total(1)->walked(1)->finished(['low' => self::isLow($product, null) ? 1 : 0]);

            return;
        }

        if ($after === 0) {
            $job->total((int) $db->setQuery(
                $db->getQuery(true)
                    ->select('COUNT(*)')
                    ->from($db->quoteName('#__alfa_item_combinations'))
                    ->where($db->quoteName('item_id') . ' = :item')
                    ->where($db->quoteName('state') . ' = 1')
                    ->bind(':item', $itemId, ParameterType::INTEGER),
            )->loadResult());
        }

        foreach ($variants as $variant) {
            $low += self::isLow($product, $variant) ? 1 : 0;
        }

        if (\count($variants) < $job->getUnits()) {
            $job->walked(\count($variants))->finished(['low' => $low]);
        } else {
            $job->walked(\count($variants))->next(['after' => (int) end($variants)->id, 'low' => $low]);
        }
    }

    /**
     * Whether a unit is low as core decides it: its stock managed, a threshold above zero (the variant's own, else the
     * product's, else the shop's), and a salable quantity above zero and at or below it.
     */
    private static function isLow(object $product, ?object $variant): bool
    {
        $managed = (int) ($variant?->manage_stock ?? $product->manage_stock);
        $threshold = InventoryAvailabilityService::lowStockThreshold(
            combination: $variant?->stock_low !== null ? (float) $variant->stock_low : null,
            item: $product->stock_low !== null ? (float) $product->stock_low : null,
        );
        $salable = (float) ($variant?->available_quantity ?? $product->available_quantity);

        return $managed === 1 && $threshold > 0 && $salable > 0 && $salable <= $threshold;
    }
}
```

What each part does:

- **`$autoloadLanguage = true`** loads the plugin's language files when the plugin is booted, so the permission's
  title and description show in Options, Permissions. (`$this->loadLanguage()` inside the handler does the same.)
- **`onAlfaGetAccessActions`** (broadcast) declares the permission. The first argument of `action()` is the plugin's
  own id, `<group>.<element>` (`alfa.example`), the second the permission, `alfa.<element>.<word>`, then its title's
  and description's language keys. A Super User grants it in Alfa Commerce, Options, Permissions.
- **`onAlfaBeforeApiRoute`** (targeted) writes the route on the router the event carries, under `getPrefix()`
  (`v1/alfa/ext/example`). The controller `example.hello` gives the task `hello`.
- **`onAlfaApiRequest`** (targeted) answers it. The shop's name is Alfa Commerce, Options, General, Store name:
  `ComponentHelper::getParams('com_alfa')->get('store_name', '')`, empty while it is not set.
- **`onInventoryAdjusted`** (broadcast) is a stock adjustment, announced once it is committed. The stock events'
  names carry no `onAlfa` prefix. It logs the adjustment and asks for the product's check, 15 minutes ahead. A change
  of the same product while the check waits joins it; one that comes once the check has started makes it run once
  more from the start when it finishes.
- **`onAlfaCollectCards`** (broadcast) declares the plugin's tile on the Dashboard's attention strip, at place 950,
  between core's Out of stock (900) and Prices (1000). The tile reads the stored result `LowStockResult`, shows to an
  account that may view products, and is drawn only while the last count found units low on stock. See
  [Notification and setup events](../events/notification-and-setup-events.md).
- **`onAlfaDeclareWork`** and **`onAlfaRunJob`** (targeted) declare the jobs `stock.check` and `lowstock.count` (once
  a day, `every(days: 1)`) and run their steps; `checkStock()`, `countLow()` and `isLow()` are the jobs' own code. See
  [Background work of a plugin](./background-work-plugins.md#the-example-plugins-job-line-by-line).

### src/Result/LowStockResult.php

The count the tile reads, kept by core beside the shop's other facts under the plugin's own key, with where it stands:
when it was counted, a count running, the last count failed. See
[Stored results](../architecture/stored-results.md).

```php
<?php

namespace Acme\Plugin\Alfa\Example\Result;

\defined('_JEXEC') or die;

use Alfa\Component\Alfa\Administrator\Service\Stored\StoredResult;

/**
 * The shop's units low on stock, as the plugin's job lowstock.count last counted them: the stored result the plugin's
 * Dashboard tile reads. Core keeps it beside the shop's other facts (#__alfa_meta, under the key) and says where it
 * stands: when it was counted, a count running, the last count failed.
 */
final class LowStockResult extends StoredResult
{
    /** The prefix of its rows, beginning with the plugin's element so it is the plugin's own. */
    public static function key(): string
    {
        return 'example_low_stock';
    }

    /** The job that counts it, declared in onAlfaDeclareWork. */
    public static function handler(): string
    {
        return 'lowstock.count';
    }

    /** The plugin whose job it is, as group.element. */
    public static function owner(): string
    {
        return 'alfa.example';
    }

    /** One section, the count; the job keeps no list of rows. */
    public static function sections(): array
    {
        return ['low'];
    }

    /** What there is to act on: the units low on stock, when there are any. */
    public static function counts(array $summary): array
    {
        $low = (int) ($summary['sections']['low']['count'] ?? 0);

        return $low > 0 ? ['low' => $low] : [];
    }
}
```

### Calling it

Give an account the permission (see [The integration account](#the-integration-account)) and call it with its token,
as `X-Joomla-Token` or `Authorization: Bearer`:

```bash
curl -H "X-Joomla-Token: <the account's token>" https://shop.example/api/index.php/v1/alfa/ext/example/hello
```

```json
{"hello":"My shop","account":"example-connection"}
```

The route answers in its one format, `application/json`, so the request needs no `Accept` header. It also takes
`Accept: application/vnd.api+json`, the header an integrator sends to the whole API, and answers the same JSON, its
errors too; a type it takes neither way answers 406. A JSON:API route (the default format) answers
`curl -H "Accept: application/vnd.api+json" ...` with a JSON:API document. Without the
token the answer is 401; with an account that lacks `alfa.example.hello`, 403.

## The rules of a route

The router a plugin writes on is its own for that call and starts empty. `createCRUDRoutes()`, `addRoutes()`,
`addRoute()`, `get()`, `post()`, `patch()`, `put()` and `delete()` work as on Joomla's router. Alfa Commerce adds a
route only when it keeps every rule; a route that breaks one is not added, the plugin's other routes are. The **API
routes** page lists the refused ones with their rule, and listing them writes each to the log `com_alfa_api.php`
(WARNING, naming the plugin, the pattern and the rule); nothing is logged while a request is routed.

| Part | The rule |
|---|---|
| Owner | A plugin of the `alfa` group whose element is not a name of Alfa Commerce's own (below), so `alfa.<element>.<word>` is never a core permission. |
| Pattern | `v1/alfa/ext/<element>/`, then one to six segments, each lower-case `a` to `z`, `0` to `9` and `-`, or a variable `:name`. No empty segment, no `.` or `..`, no `*`. |
| Variables | Each has a rule: `\d+` (it arrives as a whole number) or `[A-Za-z0-9_-]{1,64}` (it arrives as text). One outer pair of parentheses is taken off, so `(\d+)`, as `createCRUDRoutes()` writes it, is taken. |
| Methods | GET, POST, PATCH, PUT and DELETE. |
| Controller | `<element>.<task>`: the task (`hello`, `displayList` and the others) is what `getTask()` gives the plugin. |
| `component` | Required: `com_alfa`. |
| `alfa_permission` | Required: `alfa.<element>.<word>`, a permission the plugin declares with `onAlfaGetAccessActions`. |
| `format` | Optional, a list of one media type: `application/vnd.api+json` (the default, a JSON:API answer), `application/json` (plain JSON in the plugin's own shape) or any other `type/subtype` (bytes of that type). The route takes `Accept: application/vnd.api+json` too, whatever it declares, and answers in its own format. |
| `alfa_max_body` | Optional: the largest body the route takes, from 1 to 8,388,608 bytes; 1,048,576 when not given. |
| `public` | Only `false`. Every route takes the Joomla API token. |
| Other keys | None. |
| Unique | One route a method and pattern. |

The names a plugin's element cannot take, Alfa Commerce's permission sections and screens: `cart`, `cartrule`, `cartrules`, `carts`, `categories`, `category`, `currencies`, `currency`, `data`, `discount`, `discounts`, `document`, `documents`, `documentseries`, `documenttype`, `documenttypes`, `formfield`, `formfieldgroup`, `formfieldgroups`, `formfields`, `inventorymovement`, `inventorymovements`, `item`, `itemdownload`, `itemdownloads`, `itemfield`, `itemfields`, `items`, `label`, `labels`, `location`, `locations`, `manufacturer`, `manufacturers`, `notification`, `notifications`, `order`, `orders`, `orderstatus`, `orderstatuses`, `pagesection`, `pagesections`, `payment`, `payments`, `place`, `places`, `reservation`, `reservations`, `series`, `shipment`, `shipments`, `tax`, `taxes`, `tools`, `user`, `usergroup`, `usergroups`, `users`, `webhook`, `webhookdeliveries`, `webhookdelivery`, `webhooks`.

`createCRUDRoutes()` makes five routes at once (`displayList`, `displayItem`, `add`, `edit`, `delete`), each with the
permission given, so that permission must be declared like any other, and the plugin answers every one of the five
tasks (a read only set refuses the three writes with 405).

## Answering a request

What the plugin reads:

| Method | Gives |
|---|---|
| `getTask()` | The task of the route's `controller.task` |
| `getMethod()` | The HTTP method |
| `getVariables()` | The path's variables by name; a `\d+` one as a whole number |
| `getQuery()` | The query string, decoded |
| `getHeader($name)` | One request header, '' when it was not sent; the token's headers always answer '' |
| `getRawBody()` | The body as sent |
| `getJsonBody()` | The body decoded as JSON, null when it is not a JSON object or list |
| `getForm()` | The fields of a form-encoded body, without the keys Joomla's router writes beside them |
| `getIdentity()` | The account of the token, a `Joomla\CMS\User\User` |

How the plugin answers, exactly once:

| Method | For a route whose format is | Writes |
|---|---|---|
| `respondData($type, $attributes, $id, $meta, $status)` | `application/vnd.api+json` | One JSON:API resource |
| `respondList($type, $rows, $meta, $status)` | `application/vnd.api+json` | A JSON:API list; each row's `id` is its resource id |
| `respondJson($payload, $status)` | `application/json` | The plugin's JSON, `Content-Type: application/json; charset=utf-8` |
| `respondRaw($body, $status)` | Any other type | The bytes, with the route's media type |
| `refuse($status, $sentence)` | Any | 400, 403, 404, 405, 409, 422 or 429 with one sentence: a JSON:API error, `{"errors":[{"code":422,"title":"..."}]}` in plain JSON, or the sentence as text |
| `header($name, $value)` | Any | `Location`, `Retry-After`, `ETag`, `Cache-Control` or `Content-Disposition` |

The respond methods take 200, 201 or 202. A respond method that does not fit the route's format, a second answer or no
answer at all is the plugin's mistake: the caller gets 500 and the log says why.

Before the plugin acts, it asks the core permission of what it does, with the one check Alfa Commerce uses:

```php
use Alfa\Component\Alfa\Administrator\Helper\AlfaHelper;

if (!AlfaHelper::can(section: 'orders', action: 'create', user: $event->getIdentity())) {
    $event->refuse(403, 'The account may not create orders.');

    return;
}
```

Taking a core permission away then stops that act through every door at once, the plugin's included.

## Listening to the shop's changes

The shop announces its changes to every plugin of the `alfa` group once they are committed (never after a rollback).
A plugin names each in `getSubscribedEvents()`. The ones an integration usually needs:

| Event | Class | What it carries |
|---|---|---|
| `onInventoryAdjusted` | `InventoryAdjustedEvent` | `argument('itemId')`, `argument('combinationId')`, `argument('locationId')`, `argument('quantityDelta')`, `argument('sourceType')`, `argument('sourceId')` |
| `onInventoryReserved` | `InventoryReservedEvent` | `argument('lines')`: each line's `item_id` and `combination_id`; `argument('sourceType')`, `argument('sourceId')` |
| `onInventoryCommitted` | `InventoryCommittedEvent` | `argument('request')`, a `CommitmentRequest` whose `lines` name `item_id` and `combination_id` |
| `onInventoryReleased` | `InventoryReleasedEvent` | `argument('sourceType')`, `argument('sourceId')` (an order's lines are read from the order) |
| `onInventoryRestored` | `InventoryRestoredEvent` | `movements()`: each `itemId`, `combinationId`, `locationId`, `quantity`; `isReversal()` |
| `onAlfaPricesChanged` | `PricesChangedEvent` | `itemIds()`, `cause()` |
| `onOrderStatusChange` | `OrderStatusChangeEvent` | `getOrder()->id()`, `getPreviousStatusId()`, `getNewStatusId()` |
| `onAlfaOrderPlaced` | `OrderPlacedEvent` | `getOrderId()`, `getOrder()` |

The classes are under `Alfa\Component\Alfa\Administrator\Event\` (`Inventory\`, `Catalog\`, `Orders\`). Every stock
event and its moment are on [Stock events](../events/stock-events.md); every event of the shop is in the
[Event index](../events/event-index.md). A listener never writes stock itself: it asks the inventory service, or owes
background work (below).

## Failures and their answers

| Case | Answer | Said by |
|---|---|---|
| The shop in maintenance (Clear everything) | 503 with the maintenance sentence; no plugin is loaded | Alfa Commerce |
| No installed, enabled plugin of that element, one whose Access is not Public, one whose element is a name of Alfa Commerce's own, or no route that matches | 404 | Joomla |
| The plugin has no `onAlfaBeforeApiRoute()` method, so it adds no routes | 404 | Joomla |
| The plugin has no `onAlfaApiRequest()` method | 404, and a warning naming the route in `com_alfa_api.php` | Alfa Commerce |
| No `Accept` header, `*/*`, the route's own type or `application/vnd.api+json` | Answered in the route's one format, its errors too. Any other type answers 406. A core address without an `Accept` header still answers 406: send `Accept: application/vnd.api+json` or `*/*` | Alfa Commerce |
| No token, a wrong token, an account outside the token plugin's groups or without Web Services Login | 401, in every format | Joomla |
| The account lacks the route's permission | 403 | Alfa Commerce |
| A body larger than the route takes | 413 | Alfa Commerce |
| The plugin is enabled but cannot be loaded, or throws while it declares its routes | 503 with `Retry-After: 600`, and one notification for staff | Alfa Commerce |
| The plugin's handler throws | 500 "The extension could not answer; the server's log says why." The log `com_alfa_api.php` names the plugin, the route, the exception's class and message; the answer never does | Alfa Commerce |
| The plugin refuses | Its status and sentence | The plugin |

On a plain JSON route every one of these answers has the same body, `{"errors":[{"code":403,"title":"..."}]}`, so a
caller reads one shape; on a JSON:API route each is a JSON:API error.

## The integration account

An integrator calls with the Joomla API token of an account of its own, never a Super User:

1. A user group of its own (for example "Example connection", under Public), and one account in it alone.
2. Global Configuration, Permissions, that group: **Web Services Login** allowed. **Administrator Login** too, only so the
   account can sign in to read its own token; nothing else.
3. The plugin **User - Joomla API Token**: **Allowed User Groups** includes the group. Its default is Super Users only.
4. Alfa Commerce, Options, Permissions, the group: the route's permission and the core permissions of what the
   integrator does (for example Orders: Create), nothing else.
5. The account signs in once, enables its token on its profile's **Joomla API Token** tab and copies it.

The **API routes** page lists every Alfa Commerce endpoint: the plugin's endpoints in a section of their own beside
core's, each with its method, its full address and the permission it asks, the routes refused with their rule, and a
mark when the plugin cannot be loaded; its filters narrow it by who adds an endpoint, by permission or by a word. Its
**API internals** name the groups that hold each permission, whether each has Web Services Login and is in the token
groups, the accounts in them with an enabled token, and each endpoint's format and largest body. It opens from
**Tools**, its **Security** tab, which shows the counts, and from the Webhooks list's toolbar, for staff with the
permission **Use Maintenance Tools**. See
[The REST API's endpoints](../architecture/integrity-and-security.md#the-rest-apis-endpoints).

## Background work of a plugin

A plugin of an `alfa` group declares tasks and jobs of its own and asks for them with `BackgroundWork::of($this)`: see
[Background work of a plugin](./background-work-plugins.md).
