---
sidebar_position: 10.5
title: Stored results
description: How a shop-wide check or reading is worked out by its own background job and kept, so that its page, its Dashboard tile and its bell notice read only what was kept, and how a plugin keeps a result of its own.
---

# Stored results

<AlfaVersion verified="3.0.0" />

A **stored result** is what a check or a reading over the whole shop last found, kept beside the shop's other facts in
`#__alfa_meta`. Its own background job works it out in bounded steps (see [Background work](./background-work.md)).
The page that shows it, its tile on the Dashboard and its notice in the bell read only what was kept. No page runs the
check while it is being served, however large the shop is.

The classes are in `administrator/src/Service/Stored/`: `StoredResult` (the store), `StoredResultJob` and
`StoredStep` (the job of a core result) and `StoredMoment` (how its moments are said).

## What it does

### The stored results of Alfa Commerce

| Result | Its job, as the Background screen names it | Runs by itself | Kept under | What reads it |
|---|---|---|---|---|
| The price check | `price.audit`, "Check the prices" | Once a day | `price_audit` | The **Price check** page (the Taxes toolbar, and a card on Tools' Maintenance tab for whoever holds `core.admin` on Alfa Commerce), the Prices tile and the bell notice `price-audit`. See [Pricing](../services/pricing.md). |
| The inventory audit | `stock.audit`, "Audit the inventory" | Once a day | `stock_audit` | The **Inventory audit** page, the Stock tile and the bell notice `stock-audit`. See [Stock](../services/stock.md#the-stock-audit). |
| The setup checklist | `setup.checklist`, "Check the store setup" | Every 6 hours | `setup_checklist` | The Dashboard's setup card and the tick in its title, the notification `alfa.setup`, and every Alfa Commerce administrator page, which reads its summary once. See [Your first shop](../getting-started/store-setup.md). |
| The orders' reconciliation | `order.reconciliation`, "Check the orders against their documents and payments" | Once a day | `order_reconciliation` | The orders list's **Reconciliation** and **Overpaid** filters (and the REST API's orders list under those filters), the Reconciliation tile and the bell notice `order-reconciliation`. The rows of the list show each order as it stands, read live. |
| The Dashboard's figures | `dashboard.figures`, "Compute the Dashboard's figures" | Every hour | `dashboard_figures` | The Dashboard's row of figures, its takings chart and the attention tiles that read figures. See [Notification and setup events](../events/notification-and-setup-events.md#the-attention-strip). |

A plugin keeps a result of its own the same way, and its Dashboard tile reads it: see
[A stored result of a plugin](#a-stored-result-of-a-plugin).

### What is kept

A run gathers what it finds a step at a time and keeps it whole at its last step:

- **The summary**: the moment the run began, which is the moment the result is said to judge the data at, when it
  finished, each section's count, and what else the result says. It is one row, `<key>.result`.
- **The rows of each section**, in pieces of at most 500 rows (`StoredResult::PIECE_ROWS`), `<key>.rows.<section>.<n>`.
  A page of a section reads the one or two pieces it covers, never the whole list.

While a run is on, its rows gather beside the kept ones (`<key>.next.<section>.<n>`). At its last step they take the
place of the kept rows, with the summary, in one transaction. Until then the previous complete result stays readable,
and a reader meets the previous result or the new one, never a mix of the two. A run that begins clears what an
abandoned run gathered.

The job's own result, which the Background screen prints as its report, holds the counts and one sentence. It never
holds a list.

**Words are kept as language keys with their values.** A run keeps no word of the language it happened to run in (a
run can start under a storefront page in a visitor's language). Every page, tile, report and notice says what was kept
in the language of the person who reads it, numbers grouped as that language groups them.

### Where a result stands

Every place that shows a result says where it stands, read from the result and from its job's rows:

| State | What it means | What the page says, in its own words or these |
|---|---|---|
| Never | No run has finished yet | "Not checked yet." |
| Running | Its job waits or runs. The last complete result is shown until the run ends. | "A check is running; the last complete result is shown below until it ends.", or, while the job waits to start, "A check is waiting to start; ..." or "A check starts at 30/11, 12:35; ..." |
| Complete | The last run finished and nothing it read changed since | "Checked 9 minutes ago (30/11, 12:30)" |
| Failed | The last run failed after the last complete one | "The last check failed:" and the reason |
| Out of date | Something it reads changed at or after the moment its run began | "Changes were made 2 minutes ago (30/11, 12:37), after the check: the result may be out of date." |

Under that line the page says when the schedule runs the check next ("The next scheduled check: 01/12, 12:30."), or
"The scheduled check is off (Background)." when its job has no schedule or its owner is disabled.

A moment is said as how long ago (just now, then whole minutes, hours or days) and then the moment itself, in the
reader's time zone and the short date format of the language (`COM_ALFA_STORED_DATE_FORMAT`, `d/m, H:i` in English).

**A result rests on the data as of its run's start.** Each step judges the data as it is when the step runs, and a
change made while the run is on is not in what it kept. So a change marked at or after the moment the run began leaves
the result out of date, from that change on. The run it asks for is not a second run: the run under way checks once
more from the start when it ends, so the result kept last has the change in it. For example, a payment recorded
while the reconciliation runs is in the result the list shows once that second pass ends.

### Check again

Each page and each tile that shows a result offers **Check again**. It is a form that posts to its own task:

| Where | The task | Who may press it |
|---|---|---|
| The price check page | `priceaudit.recheck` | Whoever holds **Configure ACL & Options** (`core.admin`) on Alfa Commerce, Super Users and any group given it |
| The Inventory audit page | `inventoryaudit.recheck` | The same |
| The orders list, while the Reconciliation or Overpaid filter is set | `orders.recheckReconciliation` | Whoever may view orders |
| A tile of the Dashboard | `dashboard.recheck`, naming the tile | Whoever sees the tile |
| The Dashboard's setup card | `setup.card`, which also draws the card again | Whoever sees the Dashboard |

It queues the result's job, due at once, or joins the run that already waits; a run already under way checks once more
from the start when it ends, so it covers what changed meanwhile. There is one run of a result at a time. A run that waits for a start ahead is so started at once: on a page and on a tile the button then reads
**Check now**. While a run is on, or due and waiting to be picked up, a tile offers no button. Then it comes back to
the page it was pressed on (the form carries that page as `return`); the setup card is drawn again in place.

While the run is on, each place follows it in its own way:

- The price check page and the Inventory audit page show the run's progress card under the state line, for a user who
  may use Tools (`alfa.tools`), since the card asks the Background screen's own address. The card works the job while
  the page is open and draws the page again when the job ends. Anyone else sees the state line, and the next page load
  shows the new result.
- The orders list's note says where the check stands, with no progress card.
- The Dashboard follows the runs of its checks for every viewer: it asks every 3 seconds whether one has ended, for at
  most 30 minutes, and draws each tile, and the line under its title, again in place as its check ends.
- The setup card works its run itself, with the runner's turn that an open administrator page asks for, and then asks
  for itself: at once, then every 2.5 seconds while the run is on, at most 120 times. An answer that says the same
  leaves the card on the page as it is.

A job that waits for a start ahead of now (a burst of changes gathered into one run) is never said to run. Its tile,
its page, the Background card of the Dashboard and the Price check card of Tools say when it starts ("Waiting; starts
at 30/11, 12:35"), and the Dashboard does not count it among the checks that run. An administrator page left open asks
for the runner's turn at that moment, and again at each later start that a turn leaves waiting, so each run starts on
time with no cron and no other page load (see
[What makes the engine run](./background-work.md#what-makes-the-engine-run)). The places that follow a run follow a
waiting one from its start, so looking at it never starts it early: the Dashboard when the start comes within 30
minutes (a later one is followed by the next page load), the progress card of a page, and the setup card.

## When it is used

Each result is worked out by its own schedule, and again soon after the data it reads changes.

| Result | Out of date when | A run is asked |
|---|---|---|
| The price check | A price, a discount rule or a tax is saved, published, unpublished or deleted | By its schedule, and by Check again |
| The inventory audit | A stock command is journaled after the stock version the run began at (one row of `#__alfa_inventory_operations` for each command; nothing is written for the result) | By its schedule, by Check again, and after every repair made on the Inventory audit page |
| The setup checklist | A save, publish, unpublish or delete of a payment method, a shipping method, a tax, a category, a product, a form field, a form field group, a document series, a currency or an order status; a site menu item saved or deleted; Alfa's Options saved; a plugin saved from its form or switched from the Plugins list; an Alfa extension installed, updated, uninstalled, enabled or disabled; the state of an Alfa Commerce guided tour saved; the shop's search index built, or a pass of its job that wrote words; Clear everything | At once after such a change, 5 minutes after a product's save (`SetupChecklistStore::PRODUCT_SAVE_MINUTES`), so a burst of product saves is checked by one run; by its schedule; by Check again and by a row's **Create for me** |
| The orders' reconciliation | After the commit of: a payment or shipment row written or deleted, a payment's status moved or a refunded payment reopened, a document issued, voided or replaced, an order line saved or deleted, a coupon added to or removed from an order | 10 minutes after such a change (`ReconciliationStore::CHANGE_MINUTES`), so a burst is checked by one run; by its schedule; by Check again |
| The Dashboard's figures | After the commit of an order placed or a status moved, of a write of the money the reconciliation reads, of an administrator save, publish, unpublish or delete of an order, a product or its variants, a payment method, an order status, a discount or a tax; an Alfa extension installed, updated, uninstalled, enabled or disabled; a stock command journaled after the stock version the run began at; the shop's next day | By its schedule; when the Dashboard is opened on figures never worked out, worked out on another day, or out of date for more than 5 minutes (`DashboardFiguresStore::REFRESH_MINUTES`); by the Dashboard's **Update all** |

The changes are marked once their transaction has committed: the shop's busy saves (an order, a payment) never hold the
mark's row. A change made while a run is on owes the next run.

The setup checklist's Ignore and Show again change nothing that is kept: the steps the merchant ignored are applied
when the checklist is read, so an ignore shows at once.

## What you must provide

For Alfa Commerce's own results, nothing. The rest of this page is for a plugin that keeps a result of its own, which
is the way to give it a Dashboard tile.

### A stored result of a plugin

`StoredResult` is an abstract class (`administrator/src/Service/Stored/StoredResult.php`) that a plugin extends. The
example plugin, `plg_alfa_example`, keeps the shop's units low on stock this way and shows them on the Dashboard:

```php
use Alfa\Component\Alfa\Administrator\Service\Stored\StoredResult;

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

| Method | What you give |
|---|---|
| `key()` | The prefix of the result's rows: lower case letters and underscores. Begin it with your plugin's element. |
| `handler()` | The name of the job that works it out, one job for the whole shop, declared by your plugin in `onAlfaDeclareWork` (see [Background work of a plugin](../plugins/background-work-plugins.md#declaring-the-work)). Give it `every()` for a schedule. |
| `owner()` | Your plugin, as `group.element`. Without it the job is taken for core's. |
| `sections()` | The sections of finding rows, in the order a page shows them |
| `counts(array $summary)` | What there is to act on in a summary: each kind of finding with its count, only those above zero. An empty answer means nothing to act on. |

Your job's last step keeps the result:

```php
(new LowStockResult())->store(
    summary: ['now' => $begun, 'finished_at' => gmdate('Y-m-d H:i:s'), 'sections' => ['low' => ['count' => $low]]],
    rowsBySection: [],
);
```

`now` is the moment the run began, in UTC (`Y-m-d H:i:s`): the moment the result judges the data at. `store()` lays
the rows of each section in pieces and keeps them with the summary in one transaction. A job that finds its rows over
many steps can gather them as it goes instead: `clearStaged()` when the run begins, `append($section, $rows, $pieces)`
at each step (it answers where the section's rows are, which the step keeps in its bookmark), and `publish($summary)`
at the last step, the summary naming those pieces under `pieces`.

What the rest of Alfa Commerce gives your result:

| Call | What it does |
|---|---|
| `status()` | Where it stands: `state` (`never`, `running`, `complete`, `failed`, `stale`), `summary`, `stale_since`, `job` (the run that waits or runs, with its progress), `failure`, `next_run_at` and `scheduled` |
| `rows($section, $offset, $limit)` | One page of a section's rows and the section's total, read from the pieces the page covers |
| `markStale()` | What the result reads changed: it is out of date from now. One write. |
| `markStaleAfterCommit()` | The same, written once the transaction the change is written in has committed |
| `owe($minutes = 0)` | Asks for a run of the job, or joins the one that waits; asked once a run has started, it has that run check once more from the start when it ends. With minutes, not before then, so a burst of changes is gathered into one run. Your plugin must be installed and enabled. |
| `attention($status)` | What there is to act on, judged from a status alone: the counts of the kept summary, and the failure of the last run in short. The rule a tile and a notice follow. |

A result never worked out has no summary; its tile and its notice stay off.

## What happens next

A run's last step keeps the result and brings what follows it in line: core's checks raise, update or withdraw their
bell notice by the same rule as their tile, and only when there is something to act on (the counts of
`attention()`, or a last run that failed). See [Notifications](../services/notifications.md#what-alfa-commerce-tells-you).

The Background screen keeps the newest finished run of every job whose scope is its name beyond the 30 days that other
finished jobs are kept, so each result's last run can always be read there, with its report. See
[How long a finished job is kept](./background-work.md#how-long-a-finished-job-is-kept).

## What can go wrong

| What you see | The usual cause |
|---|---|
| "Not checked yet." on a page, and no tile | The result's job has not finished a run yet, for example right after an installation or an update. It runs by itself; Check again asks for it at once. |
| A result stays out of date | Its job waits for the runner's turn. Nothing runs it while nobody visits the shop and no cron runs: see [What makes the engine run](./background-work.md#what-makes-the-engine-run). |
| "The last check failed:" | The job failed. The Background screen shows the job with its error, and Retry. A failure that stays raises the attention notice of the background work. |
| A run's progress is not shown on the page | The reader may not use Tools. The state line still says that a check runs, and the next page load shows the result. |
| A plugin's `owe()` throws `InvalidArgumentException` | The plugin `owner()` names is not installed and enabled, or does not declare the job |

## Not documented yet

- `StoredResultJob` and `StoredStep`, the job shape of core's own results. They are core's own classes; a plugin's job
  runs as described on [Background work of a plugin](../plugins/background-work-plugins.md#running-a-job) and keeps
  its result with `store()` or `publish()`.
- A plugin's own notice that follows its result. A plugin raises one with `NotificationHelper`, from its job's last
  step.
