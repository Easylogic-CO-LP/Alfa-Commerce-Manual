---
sidebar_position: 7
title: Stock
description: How Alfa Commerce keeps stock, which stock classes an extension may read, what each command of the stock service does and refuses, and how owed stock movements and the stock audit work.
---

# Stock

<AlfaVersion verified="3.0.0" />

Alfa Commerce keeps stock through one service, `InventoryService`. Nothing else writes a stock quantity. This page
explains how stock is recorded, what an extension may read, what each command of the service does, guarantees and
refuses, and what happens when a stock movement cannot be made at once.

Read [Stock events](../events/stock-events.md) first. It explains, in plain words, what can happen to stock (set
aside, taken from stock, given back) and the events a plugin hears. This page is about the service behind those
events. The words **reservation**, **claim** and **stock movement** are in the
[glossary](../reference/glossary.md#stock).

:::warning "Commit" has two meanings
In the stock code, "commit" means **take the goods from stock** (`commitReservation()`). Everywhere else in this
manual "the commit" is the moment a save becomes final. This page says "taken from stock" for the first and "the
save is final" for the second.
:::

## What it does

### The record of truth

| What | Table | In plain words |
|---|---|---|
| A **stock record** | `#__alfa_inventory_stock` | How much of one unit is at one location (`quantity`), and how much of it is set aside (`reserved_quantity`) |
| A **stock movement** | `#__alfa_inventory_movements` | One change of a quantity, with its reason. Movements are only ever added. This is the ledger. |
| A **reservation** | `#__alfa_inventory_reservations` | A quantity set aside for an order line. It moves no goods. |
| A **location** | `#__alfa_inventory_locations` | A warehouse or a shop. Exactly one is the default. |
| An **operation** | `#__alfa_inventory_operations` | One row for each command that was carried out |

Each movement has a kind (`movement_type`), which **Stock Movements** names: Adjusted (`adjust`), Deducted (`deduct`),
Restored (`restore`), Opening balance (`migration`) and Received (`receive`, a kind no command of the service writes;
the list names the movements that hold it).

A **unit** is what is stocked: an item without combinations, or one combination of an item that has them. An item
with combinations holds stock only through its combinations. A unit is **tracked** when its "manage stock" setting
is on (a combination's own value, otherwise the item's).

### The figure on the item is a copy

The columns `stock` and `available_quantity` of an item and of a combination are **projections**: figures derived
from the stock records, kept for display and for sorting. The service updates them with each command.

- Do not write them. A figure that disagrees with the records is reported as a fault, and the unit can be locked
  until staff repair it.
- Do not use them to decide whether something can be sold. That is always answered from the stock records.

### The classes

All are in `Alfa\Component\Alfa\Administrator\Service\Inventory` (`administrator/src/Service/Inventory`).

| Class | What it is | Who it is for |
|---|---|---|
| `InventoryService` | Every command that changes stock | Core's own. Described here so that you understand what happens. See [What you must provide](#what-you-must-provide). |
| `InventoryCommands` | Stock set or corrected: figures and signed changes, in one transaction | The one way an extension moves stock. See [Setting or correcting stock](#setting-or-correcting-stock-inventorycommands). |
| `InventoryAdjustment` | What an adjustment of `InventoryCommands` came to | Returned by `InventoryCommands::apply()`. Readable. |
| `StockRecords` | The stock records, a page at a time | Readable: `StockRecords::page()`. The REST API's `GET v1/alfa/inventory/stock` reads it. |
| `InventoryAvailabilityService` | Every question about stock | Templates compare with its status constants, as the shipped layout does. For its methods the code names only core callers. See [Reading stock](#reading-stock). |
| `InventoryContext` | Who is acting, with a note | Passed to the commands. Plugins receive it in `onInventoryBeforeReserve` and in a stock allocation provider's `allocate()`. |
| `CommitmentRequest` | What is to be taken from stock | Plugins receive it in `onInventoryBeforeCommit` and may replace it |
| `BackorderPolicy` | What happens when a unit cannot cover a line | Core's own. Readable. |
| `LocationPolicy` | What an enabled location is | Core's own. Readable. |
| `ReservationQueue` | In which order a stock record serves its reservations | Core's own |
| `InventoryEffectOutbox` | Stock movements that are owed and not made yet | Core's own. Do not call. |
| `InventoryIntegrityReader` | The read-only stock audit | Core's own. The console command and the inventory audit's job run it. |
| `OpenLineClaims`, `QuantityDecimal`, `CombinationState`, `ReconciliationIntent`, `InventoryIntegrityNotice`, `DefaultReservationPolicy` and the exception classes | Parts of the service | Core's own. Do not call. |

What a customer sees of a product without stock, and how they ask to be told when it is back, is on
[Back-in-stock alerts](./stock-alerts.md).

## When it is used

| What happens in the shop | Who calls the service | Which command |
|---|---|---|
| An order is placed | The order code (`InventoryBridge`) | `recordPlacement()`, `reserve()`, and `commitReservation()` when the first status takes goods |
| An order's status changes, a line is edited, an order is cancelled or deleted | The order code (`InventoryBridge`) | `commitReservation()`, `restore()`, `release()`, `releaseLine()`, `reserve()` |
| A document that moves stock is issued or voided | The document code (`StockBridge`, `DocumentIssuer`) | `commitReservation()`, `restore()`, `reverseRestores()` |
| Staff change a stock figure, a tracking setting or a combination on the item screen, or a stock figure in the items list | The item model, the items list's Stock cell and its stock window, and the combinations editor, each stock figure through `InventoryCommands` | `adjustTo()`, `changeTracking()`, `changeCombinationState()`, `archiveUnits()`, `retireUnits()` and others |
| An API client sets or corrects stock (`POST v1/alfa/inventory/adjustments`) | The REST API, through `InventoryCommands` | `adjustTo()` for a figure, `adjust()` for a signed change |
| An API client writes the stock of units (`PATCH v1/alfa/items/units`) | The REST API (`UnitBatch`), through `InventoryCommands` | `adjustTo()` |
| Staff enable or disable a location | The location model | `changeLocationState()` |
| Staff repair a fault on the Inventory audit page | The audit controller, and for more than 50 products or a whole section the job `stock.repair` | `reconcile()`, `resolveLine()`, `writeOffStock()`, `prioritiseReservations()` |
| The storefront decides how many can go in the cart | The cart | `purchasableCeiling()` |

## What you must provide

What an extension does depends on what it wants.

| You want to | Do this |
|---|---|
| React when stock moves, or stop a movement | Listen to the stock events. See [Stock events](../events/stock-events.md). |
| Decide which location an order's stock comes from | Offer a stock allocation provider. See [Stock events](../events/stock-events.md#the-provider-contract-where-the-stock-comes-from). |
| Show stock in a template | Use what [Reading stock](#reading-stock) lists |
| Change a quantity | Build an adjustment with `InventoryCommands`: `set()` for the figure a unit's record at a location takes, `delta()` for a signed change, positive for goods received, negative for goods gone. See [Setting or correcting stock](#setting-or-correcting-stock-inventorycommands). Never write to the stock tables or to the item's stock figure. |

The commands of `InventoryService` are core's own. `InventoryCommands` runs `adjustTo()` and `adjust()` for an
extension; the code addresses none of the commands to extensions, and no shipped plugin calls one. They are described
below because a plugin author must understand them to read the stock events correctly.

Two small objects travel with the commands and reach your plugin through the events:

| Class | How it is built | Its properties (all read-only) |
|---|---|---|
| `InventoryContext` | `new InventoryContext(int $userId = 0, string $correlationId = '', string $note = '', array $metadata = [])`, or `InventoryContext::ambient()` for the signed-in user (0 when nobody is signed in) | `userId` (0 is the system), `correlationId`, `note`, `metadata` |
| `CommitmentRequest` | `new CommitmentRequest(string $sourceType, int $sourceId, array $lines)` | `sourceType`, `sourceId`, `lines`. The keys of a line are on the stock events page. |

## The commands of the stock service

Every command runs as one save: either all of it is stored, or none of it. A command that runs inside a larger save
(an order being placed) becomes part of that save. The "after" events of a command are announced only when the
outermost save is final.

A command that changes stock, a reservation or the structure of an item's stock writes one row to
`#__alfa_inventory_operations` and returns its `operation_id`. Three exceptions: `recordPlacement()` writes no
operation, `changeLocationState()` writes one for each location whose state changed and returns what the caller's
save returned, and `changeItemArchive()` writes one for each item and returns them as `operation_ids`. A command that
found nothing to change (`adjustTo()` with an equal figure) returns `operation_id` as `null`.

"No caller" means that nothing in Alfa Commerce calls the method.

### Reservations

| Method | What it does | What it guarantees | What it refuses |
|---|---|---|---|
| `reserve(array $lines, string $sourceType, int $sourceId, ?InventoryContext $context = null, ?string $expiresAt = null, bool $additive = false): array` | Sets quantities aside for the lines of a source (an order). Decides the location of each. | Moves no goods. Running it twice sets a line aside once. A line on an untracked unit is skipped. Returns `reserved`, `skipped`, `operation_id`. | A line the unit cannot cover when backorders are denied (`RuntimeException`). A line whose unit is gone or archived (`InventoryLineUnresolvedException`). A unit whose figures claim stock it has no records for (`InventoryIntegrityException`). Any of these refuses the whole call. |
| `release(string $sourceType, int $sourceId, string $toState = self::STATE_RELEASED, ?InventoryContext $context = null): array` | Lets go what is still set aside for a source | Running it twice changes nothing more. Returns `released_quantity`, `reservations`, `operation_id`. | A `$toState` that is not released, cancelled or expired (`RuntimeException`) |
| `releaseLine(string $sourceType, int $sourceId, int $lineId, ?float $quantity = null, string $toState = self::STATE_RELEASED, ?InventoryContext $context = null, ?int $onlyItemId = null, ?int $onlyCombinationId = null): array` | Lets go up to a quantity of one order line | The line gives up what it reserved last and keeps its first place in the queue. Announces no event. | A `$toState` that is not released, cancelled or expired (`RuntimeException`) |
| `prioritiseReservations(string $sourceType, int $sourceId, ?int $lineId, string $reason, InventoryContext $context): array` | Puts one order's reservations first in the queue of their stock records | Moves no stock. A repeat changes nothing. | No signed-in member of staff, a reason that is not 1 to 255 characters, or nothing set aside for the source (`RuntimeException`) |
| `recordPlacement(array $lineIds, InventoryContext $context): int` | Notes, for each new order line, whether its unit tracks stock at that moment | That note later decides whether the line takes goods from stock, whatever the unit's setting is by then | An order line that does not exist (`RuntimeException`) |

### Taking from stock and putting back

| Method | What it does | What it guarantees | What it refuses |
|---|---|---|---|
| `commitReservation(CommitmentRequest $request, ?InventoryContext $context = null): array` | Takes goods from stock: the reservations of the lines become stock movements. The one entry for orders and documents. | Running the same request twice takes the goods once. Goods are taken from the locations the reservation was placed on. It never takes stock that is set aside for an order ahead in the queue. Returns `deducted_quantity`, `over_shipment`, `lines`, `operation_id`. | More than was ordered while the shop's over-shipment setting is strict, or stock below zero while that is not allowed (a `RuntimeException`; `InventoryPhysicalFloorException` where one stock record falls short). Stock that other reservations hold (`InventoryReservedFloorException`). A line whose unit is gone (`InventoryLineUnresolvedException`). Any of these undoes the whole call. |
| `restore(string $sourceType, int $sourceId, array $lines, ?InventoryContext $context = null): array` | Puts goods that were taken back on the shelf | At most what was taken and not yet put back, to the locations it left from. Works on archived units too. Announces `onInventoryRestored` after the save is final. Returns `restored_quantity`, `lines`, `operation_id`, `held_units`. | A line whose unit is gone (`InventoryLineUnresolvedException`). A return that would leave a record below zero or below its reservations. |
| `reverseRestores(string $sourceType, int $sourceId, ?InventoryContext $context = null): array` | Undoes what one source (a voided credit document) put back | A second call finds nothing left and does nothing. Announces `onInventoryRestored` with `isReversal()` true and negative quantities, after the save is final. | Goods that were sold again in the meantime: a record would go below zero (`InventoryPhysicalFloorException`) or below its reservations (`InventoryReservedFloorException`) |
| `scrapRestored(string $restoreOperationId, string $sourceType, int $sourceId, InventoryContext $context): array` | Writes off exactly what one restore put back (returned goods that are discarded) | A repeat writes off only what is left. No caller. | A record that would go below its reservations (`InventoryReservedFloorException`) |

### Changing a quantity by hand

| Method | What it does | What it guarantees | What it refuses |
|---|---|---|---|
| `adjustTo(int $itemId, ?int $combinationId, int $locationId, float $target, string $sourceType, int $sourceId, InventoryContext $context): ?array` | Sets the quantity of one unit at one location to a figure. `InventoryCommands` runs it for a set line, the way every stock editor of Alfa and `PATCH v1/alfa/items/units` set a figure; nothing else calls it. | The figure is compared with the record as it is now, so only the difference moves. An equal figure writes nothing. Returns `null` when the unit is not a tracked, current unit. | Adding stock at a disabled location. A figure below what is set aside there (`InventoryReservedFloorException`). A figure below zero while that is not allowed (`InventoryPhysicalFloorException`). |
| `adjust(int $itemId, ?int $combinationId, float $quantityDelta, ?int $locationId = null, string $sourceType = 'manual', int $sourceId = 0, ?InventoryContext $context = null): array` | Changes a unit's stock at one location by a signed amount: a positive one for goods received, a negative one for goods gone. | Without a location it uses the default one. Its one caller is `InventoryCommands`, for a delta line (the REST API's adjustments, an extension's); no stock editor of Alfa makes one, every one sets a figure. Returns `operation_id`. | An untracked or missing unit (`InventoryUnitException`). A change of zero. The same limits as `adjustTo()`. |
| `writeOffStock(int $itemId, int $combinationId, string $reason, InventoryContext $context): array` | Sets to zero the stock left on a unit that can no longer be sold (an archived combination, an archived item, stock left on an item that now has combinations) | One adjustment for each record. The records stay, at zero. | A unit that is still for sale. No reason or no signed-in member of staff. Stock that is set aside or that open order lines still wait for. |

### Setting or correcting stock: InventoryCommands

Every stock editor of Alfa (the item's stock figure, the items list's Stock cell and stock window, the variants' grid,
the variant window) and the REST API (its adjustments, the units batch, a product written with its variants' stock) set or
correct stock one way: an adjustment built with `InventoryCommands`.
It is the one way an extension (a return, an import, a receipt of goods) moves stock, and its code builds the same:

```php
use Alfa\Component\Alfa\Administrator\Service\Inventory\InventoryCommands;
use Alfa\Component\Alfa\Administrator\Service\Inventory\InventoryContext;

$result = InventoryCommands::adjust()
    ->set(itemId: 42, combinationId: 304, locationId: 1, quantity: 7)       // the figure the record takes
    ->delta(itemId: 42, combinationId: 301, locationId: 1, quantity: -2)    // a signed change
    ->by(new InventoryContext(userId: 5, note: 'Stock take'))
    ->apply();

if (!$result->applied) {
    foreach ($result->refusals as $refusal) {
        echo $refusal->sentence;    // the editors' own sentence; $refusal->code, ->pointer, ->status
    }
}
```

| Call | What it does |
|---|---|
| `InventoryCommands::adjust()` | A new adjustment |
| `set(int $itemId, ?int $combinationId, int $locationId, float $quantity)` | A line: the figure a unit's record at a location takes |
| `delta(int $itemId, ?int $combinationId, int $locationId, float $quantity)` | A line: a signed change, positive for goods received |
| `lines(array $lines, string $pointer = '/lines')` | Lines as the REST API takes them, 1 to 500: by `sku`, or `item_id` and `combination_id`; `location_id` (the default location when left out); `set` or `delta`, a decimal of at most 8 places. A line that cannot be read is refused, pointing at it. |
| `source(string $type, int $id = 0)` | What the movements record as their source (`catalog_edit` for the editors and the units batch, `api` for the REST API's adjustments, `manual` when not given) |
| `by(InventoryContext $context)` | Who adjusts and why: the movements' user, correlation and note (`InventoryContext::ambient()` when not given) |
| `once(int $userId, string $key, array $request)` | Applied once under a client's key: the same request again answers its lines and applies nothing |
| `apply(): InventoryAdjustment` | Judges every line as the editors do (a set line's figure, a delta line's unit), then applies every line in one transaction, or none |

`apply()` answers an `InventoryAdjustment`: `applied`; `lines`, each with its figure `before` and `after`, the
`delta` and the `operation_id` that recorded it (`null` when the figure was already true); `replayed` when `once()`
found the same request applied before; or `refusals` (each a `Refusal`: code, sentence, the line's JSON pointer, the
HTTP status the REST API answers it with), `problems` (the dry run's findings as `validateTargets()` states them) and
`failure` (the exception that ended the transaction). `warnings` names the keys of a line it does not take. The lines
are applied in product, combination and location order, the products' stock records locked first. A delta line's
location and floors are judged when it is applied, and a refusal there undoes every line. Each line that moved stock
announces `onInventoryAdjusted` once the outermost save is final.

### The stock window of the items list

In the items list, the Stock cell of a product with variants opens a window, and so does the Stock cell of any product
on a shop with several enabled locations (on a shop with one, a product without variants keeps its figure edited in
the cell). The window shows the product's own stock as the product form's stock field does (one figure for each
location on a shop with several), and below it the variants, each with its SKU, which can be changed here too:

| The shop and the product | The variants in the window |
|---|---|
| One enabled location | Each variant's stock cell, as the product form's variants grid draws it |
| Several enabled locations | Each variant's figure at each location, as its Edit window edits them |
| More cells than the window edits | The first 100 variants, each with its stock on hand, read only, and how many more there are: they are changed in the product |

The window edits at most 100 cells, a variant's figure at one location each (`StockWindow::CELLS`): 100 variants on a
shop with one location, 50 with two. Every change is a stock instruction the product's save hands to the stock ledger,
as the product form's are, never a write of a stock column. A product another user has open opens read only,
without **Save** and **Save & Close**. The stock is read with its state: a save made on stock that moved since, at any
location, is refused whole, and nothing of it is kept.

Its toolbar has:

- **Save**: saves the stock and keeps the window open on it, with "Stock saved.";
- **Save & Close**: saves the stock and closes the window. The window stays open when the save has something to say
  besides, such as a figure it left as it was;
- **Open in the product**: the product form, on the tab of its variants or of its own stock;
- **Close**: closes the window.

After either save the list behind the window shows the product's new **Stock** and **Available**. A refused save, by
either button, leaves the window open with the reason.

### One SKU, one unit: SkuIndex

A SKU names one product or variant. Every SKU in use is kept once (table `#__alfa_skus`), a product's own and each
variant's, archived ones included, compared without regard to letter case. `SkuIndex` is in
`Alfa\Component\Alfa\Administrator\Service\Catalog`. `SkuIndex::unit('SMX-WHT-256')` gives the unit it names
(`SkuUnit`: `itemId`, `combinationId`, 0 for the product itself) or a `Refusal` saying why none: malformed, unknown,
held by more than one unit, archived, or a product whose stock its variants hold. `unit()` and `holder()` are for
reading. Every writer of a SKU in core keeps the registry in its own transaction: it reads the product's SKUs before
its write (`SkuIndex::skusOf()`) and calls `SkuIndex::keep(itemId: $itemId, before: $before)` after it.

A write that gives a product or a variant a SKU another unit holds is refused: `keep()` throws `SkuInUseException`,
the write rolls back and nothing of it is saved. Its sentence (`COM_ALFA_SKU_IN_USE`) names the product or variant
that holds the SKU; the REST API answers it with a 409. A copy made with Save as Copy on the item screen is saved with
its SKU empty, and a message names the product or variant that holds the original's SKU. A unit that keeps a SKU it
already shared before the registry is saved and stays out of it, named by the setup checklist until each has its own.

### The structure of an item's stock

| Method | What it does | What it refuses |
|---|---|---|
| `changeTracking(int $itemId, ?int $combinationId, ?int $value, ?array $openingTargets, InventoryContext $context): array` | Switches "manage stock" on or off for an item or one combination. Switching on sets the opening quantity of each location. | Switching off while something is set aside or open order lines rely on the unit. Switching on without an opening quantity. Figures that disagree with the records (`InventoryProjectionMismatchException`). A unit that is gone or archived (`InventoryUnitException`). A unit going on that is held (`InventoryIntegrityException`). An opening quantity below what is set aside (`InventoryReservedFloorException`). The other cases are `InventoryTrackingException`. |
| `changeCombinationState(int $itemId, array $states, InventoryContext $context): ?string` | Publishes or unpublishes combinations | An archived combination. A state other than 0 or 1. |
| `changeLocationState(array $locationIds, callable $write, InventoryContext $context): mixed` | Runs the caller's save of locations and corrects the available figures of the units stocked there | |
| `archiveUnits(int $itemId, array $combinationIds, string $sourceType, int $sourceId, InventoryContext $context): array` | Takes combinations out of the catalogue and keeps them for the orders that name them | A combination that still holds stock, a reservation or an owed movement (`InventoryUnitRetirementException`) |
| `reactivateUnits(int $itemId, array $combinationIds, InventoryContext $context): ?string` | Brings archived combinations back, with the stock records they kept | A combination that is not archived. An archived item. |
| `retireUnits(int $itemId, ?array $combinationIds, string $sourceType, int $sourceId, InventoryContext $context): array` | Deletes the stock records of units, once every one is at zero | A unit that still holds stock (`InventoryUnitRetirementException`). It never writes stock off. |
| `changeItemArchive(array $itemIds, bool $archive, callable $write, InventoryContext $context): array` | Archives items, or brings archived items back, around the caller's own save | An item that still holds stock, reservations or open order lines. Figures that disagree with the records. |
| `recordSaleRules(int $itemId, InventoryContext $context): string` | Notes that an item's quantity rules, backorder setting or safety stock changed, so that stored answers are worked out again | No item named (`RuntimeException`) |

### Repair

| Method | What it does | What it refuses |
|---|---|---|
| `reconcile(int $itemId, string $sourceType, int $sourceId, InventoryContext $context): array` | Sets the stock figures of an item and its combinations to what the stock records say. Ends every lock on the item's units. Writes no stock record and no movement. | An item that does not exist (`InventoryUnitException`) |
| `resolveLine(int $orderItemId, string $action, int $resolvedCombinationId, string $reason, ?int $supersedes, InventoryContext $context): array` | Records which unit an order line acts on when the combination it was sold as no longer exists. Nothing is ever mapped by itself. | Every case it does not accept: `InventoryLineResolutionException`, with nothing written |

### Questions the service answers

These change nothing.

| Method | What it answers |
|---|---|
| `purchasableCeiling(int $itemId, ?int $combinationId = null): ?float` | How many of a unit can be added to a cart now. `null` means no limit. |
| `defaultLocationId(): int` | The id of the default location. It creates one when the table has none. |
| `commitmentProblems(CommitmentRequest $request): array` | What would stop `commitReservation()` for this request, one entry for each problem (below). An empty array means it would go through. |
| `validateCommitment(CommitmentRequest $request): array` | The same problems as plain texts. No caller. |
| `restoreProblems(string $sourceType, array $lines): array` | What would stop `restore()`, one entry for each problem (below). It knows one problem, `identity_gone`. |
| `validateRestore(string $sourceType, array $lines): array` | The same problems as plain texts |
| `validateTargets(int $itemId, ?int $combinationId, array $targets, bool $assumeTracked): array` | What would stop stock figures typed in an editor, with codes such as `not_tracked`, `location_disabled`, `reserved_floor`, `negative_floor` |
| `lineIdentities(array $lines, bool $current): array`, `lineRole(int $lineId, int $itemId, int $combinationId, bool $current, bool $lockIdentity): string` | Which unit an order line acts on, and whether that unit is current, kept for history only, or gone (`ROLE_CURRENT`, `ROLE_HISTORICAL`, `ROLE_UNRESOLVED`) |
| `sourceLineState(string $sourceType, int $sourceId, ReconciliationIntent $intent, array $lineIds = [], bool $current = false): array`, `lineUnitNets(string $sourceType, int $sourceId, array $lineIds = [], bool $current = false): array`, `foreignUnitNets(string $sourceType, int $sourceId, array $lineIds = [], bool $current = false): array` | For each line of a source: what is still set aside and what is out of stock |
| `retirementBlockers(int $itemId, ?array $combinationIds): array`, `assertUnitsClear(int $itemId, array $combinationIds): void` | Which units still hold stock or claims and so cannot be deleted or archived |
| `countActiveReservations(int $itemId, array $combinationIds, bool $lock): int`, `relyingOpenLines(int $itemId, array $combinationIds, bool $lock): array` | How many open reservations name the units, and how many open order lines (`lines`), of how many orders (`orders`), still wait for them |
| `projectionCorrections(int $itemId, bool $lock): array`, `assertProjectionsAgree(int $itemId): void` | Where an item's stock figures disagree with its stock records |
| `lockItemStock(int $itemId): array`, `lockedUnitTracking(array $units): array` | Take database locks for a caller's own save. Only meaningful inside a save. |
| `effectiveResolutionSql(DatabaseInterface $db, string $alias): string`, `resolutionConsumedSql(DatabaseInterface $db, string $resolutionAlias): string` (static) | SQL fragments for core's own queries |

**An entry of `commitmentProblems()` and `restoreProblems()`** is an array. Each has `line_id` (the order line, or
null), `code` and `text`, an English text for the log. By its code it also has the figures, so that you can word the
problem yourself:

| `code` | What is wrong | Also in the entry |
|---|---|---|
| `identity_gone` | The line's product or combination no longer exists, and nobody has recorded which unit it acts on | `item_id` and `combination_id` (0 for none), as the line was sold |
| `over_shipment` | The line asks for more than was ordered, and the shop does not allow it | `beyond`: how many more |
| `physical_floor` | There is less in stock than the line needs, and stock below zero is not allowed | `needed` and `present` |
| `reserved_floor` | The line would take stock that other reservations hold | `refusal`: the `InventoryReservedFloorException` the command would throw |

## Reading stock

### In a template

The item a storefront template receives already carries the answer for the unit on display:

| Property | Meaning |
|---|---|
| `$item->stockStatus` | `in_stock`, `backorder` or `out_of_stock`. `null` while the shopper has not finished choosing a combination. |
| `$item->stockSalable` | How much can be sold, for a tracked unit. Otherwise `null`. |
| `$item->stockLowAt` | The quantity at or below which the unit counts as low, for a tracked unit. Otherwise `null`. |

Alfa's own layout `item.stock_info` prints the message from them. A template compares the status with the constants
of the availability service:

```php
use Alfa\Component\Alfa\Administrator\Service\Inventory\InventoryAvailabilityService;

if ($item->stockStatus === InventoryAvailabilityService::STATUS_OUT_OF_STOCK) {
    echo $item->stock_zero_message;
}
```

Keep the attribute `data-item-stock-info` on the element that wraps the message, as the layout does.

### The availability service: InventoryAvailabilityService

What the code establishes about who uses this class:

- A shipped layout compares with its status constants (`site/layouts/item/stock_info.php`), as the sample above
  does. A template may do the same.
- The shipped console plugin calls `formatQuantity()`.
- Every caller of its other methods is core: the item screens and stock editors, the storefront's item and cart code,
  the order code, the stock audit and the REST API. The class comment does not address extensions.

So the code does not settle whether a plugin may call the methods below, and this page does not recommend it. They
are described so that you understand the figures. This is how core reads the figures of one unit:

```php
use Alfa\Component\Alfa\Administrator\Service\Inventory\InventoryAvailabilityService;

$figures = (new InventoryAvailabilityService())->availability(itemId: 12, combinationId: 34);

// $figures['salable'] is what the shop may sell.
```

| Method | What it gives |
|---|---|
| `availability(int $itemId, ?int $combinationId = null, ?int $locationId = null, ?InventoryContext $context = null): array` | The figures of one unit: `rows` (how many stock records), `physical` (on the shelves, every location), `reserved`, `available` (physical less reserved, every location) and `salable` (what may be sold: enabled locations only) |
| `byLocation(int $itemId, ?int $combinationId = null): array` | The same for each location: `location_id`, `physical`, `reserved`, `available` |
| `locationBreakdown(int $itemId, ?int $combinationId = null): array` | Each location with its `title`, `published`, `is_default` and figures. For a screen that edits stock by location. |
| `unitFactsForItems(array $itemIds): array` (static) | For many items at once, for each unit: `rows`, `physical`, `reserved`, `salable`, `held` |
| `combinationAggregate(int $itemId): array` (static) | The totals of an item over its current combinations |
| `statusFrom(float $salable, bool $managed, bool $ledgerPresent, bool $projectionNonZero, bool $integrityHold, ?string $backorder, float $minQty, ?int $saleMinimum): string` (static) | The status of a unit from its facts: one of `STATUS_IN_STOCK`, `STATUS_BACKORDER`, `STATUS_OUT_OF_STOCK`, `STATUS_LEDGER_MISSING` |
| `sellableStatus(string $status): bool` (static) | Whether a status lets a shopper buy: in stock or on backorder |
| `isSellable(...)`, `ceilingFrom(...)` (static) | The same rule as yes or no, and as the most that can be sold. `isSellable()` takes the facts `statusFrom()` takes, `ceilingFrom()` all of them but `$saleMinimum`. |
| `formatQuantity(float $value): string` (static) | A quantity as the administrator prints it, without rounding noise |
| `quantitiesAgree(float $a, float $b): bool` (static) | Whether two stock quantities are the same within the tolerance (`QUANTITY_TOLERANCE`) |
| `lowStockThreshold(?float $combination, ?float $item): float`, `safetyStockBinds(?string $itemBackorder, float $minQty): bool` (static) | The low stock level that applies to a unit, and whether safety stock holds anything back |
| `inventoryVersion(DatabaseInterface $db): int` (static) | The id of the last command. It changes whenever stock or a stock rule changed, so it can be part of a cache key. |

`STATUS_LEDGER_MISSING` is for the administrator. The storefront shows such a unit as out of stock.

The other public static methods (`sellableSql()`, `ledgerSalableSql()`, `integrityHoldSql()`, `backorderActionSql()`,
`projectionNonZeroSql()`, `ledgerMissingSql()`, `wholeUnits()`, `wholeUnitsSql()`, `projectionNonZero()`) build the
same rule for core's own queries.

### When a unit can be sold

One rule decides, and every screen uses it (`statusFrom()`). In this order:

1. A unit that is locked until its figures are repaired cannot be sold.
2. A unit whose quantity rules accept no quantity cannot be sold.
3. A unit that is not tracked can always be sold.
4. A tracked unit with no stock record, whose figure still shows stock, is a fault and cannot be sold.
5. Otherwise the backorder setting decides (next section).

## The rules behind the commands

### Backorders: BackorderPolicy

A **backorder** is an order for goods the shop does not have on the shelf.

| Value | Constant | Meaning |
|---|---|---|
| `deny` | `InventoryService::BACKORDER_DENY` | A line the unit cannot cover is refused. The unit is in stock while the quantity above its safety stock covers the smallest quantity that can be bought. |
| `allow` | `BACKORDER_ALLOW` | The line is accepted. The unit shows "backorder" when the shelf does not cover it. |
| `allow_notify` | `BACKORDER_ALLOW_NOTIFY` | Accepted, and staff get a notice |

The value is looked up in this order: the combination, then the item, then the shop's setting (`backorder` in the
component's options). `BackorderPolicy` has four public methods: `__construct(?string $global = null)`,
`globalAction(): string`, `effective(?string $stored): string` and `normaliseStoredValue(mixed $value): ?string`
(static).

**Safety stock** (`min_qty`) is a quantity kept back from sale. It only has an effect when backorders are denied.

### Locations: LocationPolicy

A location can be disabled. `LocationPolicy` holds what that means:

| For a disabled location | |
|---|---|
| Its stock counts toward what the shop can sell | No |
| New reservations are placed there | No |
| Stock can be added or moved in | No |
| Stock can be moved out | Yes |
| Reservations already placed there can be taken from stock | Yes |
| It is shown in the administrator, with its stock | Yes |

Its public methods are static: `enabledIds(DatabaseInterface $db): array` (enabled location ids, the default
first), `isEnabled(DatabaseInterface $db, int $locationId, bool $lockInShareMode): bool` (pass `false` as the last
argument when you only read) and `enabledPredicate(DatabaseInterface $db, string $column): string` (an SQL
condition).

A location that holds stock, reservations or movements cannot be deleted. Disabling is how it is retired.

### The reservation queue: ReservationQueue

When backorders are allowed, a stock record can have more set aside than it holds. Its reservations are then served
in one order: the higher priority first, then the older, then the lower id. Every reservation starts at priority 0,
so the first to reserve is the first served. Only `prioritiseReservations()`, used by staff on the Inventory audit
page, raises a priority.

Taking goods from stock respects the queue: an order never takes the stock that backs a reservation ahead of its
own.

Its public methods are static: `orderSql()`, `compare()`, `sorted()` and `backing()`.

### The floor under a record

The quantity set aside on a stock record is a floor. No command lowers the record below it: not an adjustment, not
a write-off, not a reversal. The refusal is an `InventoryReservedFloorException`.

## What happens next

### The events

| Command | "Before" event, which can refuse | "After" event |
|---|---|---|
| `reserve()` | `onInventoryBeforeReserve` | `onInventoryReserved` |
| `commitReservation()` | `onInventoryBeforeCommit` | `onInventoryCommitted` |
| `release()` | `onInventoryBeforeRelease` | `onInventoryReleased` |
| `adjustTo()`, `adjust()` (so each line of an `InventoryCommands` adjustment that moved stock), `changeTracking()` when it sets opening quantities | None | `onInventoryAdjusted` |
| `restore()`, `reverseRestores()`, when they moved something | None | `onInventoryRestored` |

No other command announces an event. A plugin reacts to stock through these events and nowhere else. See
[Stock events](../events/stock-events.md).

### Stock movements that are owed: the outbox

When an order's status changes, or a document is issued, the stock does not move in the same save. Alfa writes one
row that says "a stock movement is owed" together with the change (table `#__alfa_inventory_effect_outbox`, class
`InventoryEffectOutbox`). Then it makes the movement. If the request dies in between, the row is still there, and
the movement is made later. A movement is never lost and never made twice.

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant Stock as The stock service
    participant Job as The background job
    Staff->>Alfa: Changes an order's status
    Alfa->>Alfa: Writes the status and one row "a stock movement is owed"
    Note over Alfa: The save is final here
    Alfa->>Stock: Make the owed movement
    Stock->>Alfa: Fails this time
    Alfa->>Alfa: Marks the row as failed and raises a notice for staff
    Alfa->>Staff: Shows the order with its new status
    Job->>Alfa: Runs later and takes the row
    Alfa->>Stock: Make the owed movement
    Stock->>Alfa: Done
    Note over Alfa: The save is final here
    Alfa->>Alfa: Marks the row as applied
```

A row is in one of five states:

| State | Meaning |
|---|---|
| `pending` | Written, not tried yet |
| `claimed` | One worker is making the movement now. A claim older than 300 seconds counts as abandoned and can be taken again. Such a claim is settled as a failed try ("The process that was applying it stopped before it finished, for example because it ran out of time or memory.") and follows the waits and the limit of `failed`. |
| `applied` | The movement exists. Final. |
| `failed` | The try failed. It is tried again after 1 minute, 5 minutes, 30 minutes, 2 hours, 6 hours and 24 hours, seven tries in all, then waits for staff with a notice. A new status of the order tries its own movement again at once, and **Apply outstanding stock movements** on the Background screen tries every failed one, each with a full set of tries again. |
| `refused` | An order line names a unit that no longer exists, so trying again cannot help. The row waits until staff say which unit the line acts on, on the Inventory audit page. Also a movement that a stock plugin refused on purpose (`InventoryRefusedException`); its notice and the order's History carry the plugin's sentence. See [Stock events](../events/stock-events.md). |

Until its row is applied, an owed movement counts as a claim on the units of its order: such a unit cannot be
deleted or archived.

### The job that makes owed movements

The background job `stock.effects.drain` (`StockEffectsDrainJob`, "Apply outstanding stock movements") makes the
movements that are still owed. It is asked for whenever a movement is found owed. Staff can also apply them on the
Background screen (System, Background): **Run pending** applies the ones still pending, and **Apply outstanding
stock movements** in its list, the action the notices name, tries the failed ones too. A failed
or refused movement raises a notice in the notification bell for the order or the document. A document's movement that
a stock plugin refused waits as a task on the Background screen, and only its Run again tries it.

For a plugin this means that a stock event can arrive in a later request than the one in which a person acted, with
nobody signed in.

## The stock audit

### What it does

The audit compares every stock figure with the stock records and reports what the service could not have produced:
a figure with no records behind it, a figure that disagrees with its records, stock on a unit that can no longer be
sold, a reservation on a unit that is gone, an order line whose unit is gone, and others. It only reads. It never
repairs.

`InventoryIntegrityReader` has three public methods: `__construct(?DatabaseInterface $db = null)`,
`audit(?array $itemIds): array`, which returns `findings`, `classifications` and `scanned`, and
`idsAfter(int $after, int $limit): array`, the next item ids the whole audit covers after a cursor, ascending, so that
the catalogue is audited a batch at a time without reading the whole list.

### How to run it

From the command line, with Joomla's console:

```bash
php cli/joomla.php alfa:inventory:audit
```

The command has two options, written as every option of Joomla's console is, with two hyphens in front of the
name: `item` takes an item id and limits the audit to that item (it can be given several times), and `json` prints
the report as JSON.

| Exit code | Meaning |
|---|---|
| 0 | Nothing found |
| 1 | At least one finding |
| 2 | The audit could not run |

The command has no option that repairs. It suits a scheduled check.

### The Inventory audit page

In the administrator the same audit is a [stored result](../architecture/stored-results.md): the background job
`stock.audit` ("Audit the inventory") runs it over the whole catalogue in batches (the first of 100 items, then sized
by the time a batch takes) and keeps what it found, and the **Inventory audit** page, its tile on the Dashboard and
the notification bell read only that. Nothing is audited while the page is served. Each batch is read inside its
step's transaction, so every figure of a batch is read at one moment.

| Question | Answer |
|---|---|
| Who sees it | Staff who hold the administration permission of Alfa Commerce (`core.admin` on `com_alfa`), and only they take the repairs |
| Where it opens | **Stock Movements** (in the menu, under Inventory), its toolbar button **Inventory audit**. The page's way back leads there: its toolbar's **Stock Movements**. **Stock Reservations** opens from Stock Movements too, and leads back the same way. |
| When it runs | Once a day by itself, when staff press **Check again** on the page or on the Dashboard's Stock tile, and after each repair made on the page. One run at a time: a second ask joins the one that waits, and one made once a run has started has it run once more from the start when it ends, so it covers what changed meanwhile. While a run waits for a start ahead (a try after a failed step, for one), the button reads **Check now** and starts it at once. |
| When it is out of date | As soon as a stock command is journaled after the stock version its run began at (every stock command writes one row of `#__alfa_inventory_operations`). The page then says changes were made after the check. |
| What it shows | First where the check stands (see [Stored results](../architecture/stored-results.md#where-a-result-stands)), then one folded section for each category of fault, with its count in its title and a page of its rows (as many as Joomla's list limit, 20 unless changed), each row with the repair that applies to it. After them, under "For information: not inconsistencies", the order lines classified there and the stock records whose reservations hold more than they have on hand. |
| What it tells | The bell carries a notice (key `stock-audit`) for staff with `core.admin` while the kept audit has something to act on, and the Dashboard's Stock tile shows the same |

**Repair all.** The sections of figures that disagree with their records (stock figure without stock records, stock
figure or available figure that differs from the records, stock figure that differs while tracking is off, and units
unavailable until their figures are repaired) offer **Repair all N products**, which asks first. It sets the stock
figures of every product the section lists to what their stock records say, one product after the other, each repair
recorded under the name of the person who asked; the stock records are not changed, and the run stops at the first
product that refuses. A repair the database stopped is not a refusal of the product: the job's step is tried again, as
any step of a job that failed. A selection of up to 50 listed products (`StockRepairJob::INLINE_MAX`) is repaired in the
request; more, and a whole section, is the background job `stock.repair` ("Repair the stock figures of the products a
stock audit section lists"), which walks the shop's products by id and repairs the ones the section lists. Its
progress opens on the Background screen, whose **Back** returns to the audit page.

### A unit that is locked

When goods come back (a return, a cancellation) to a unit whose figure claims stock it has no records for, the
goods are recorded and the unit is **held**: it cannot be sold and takes in no stock until staff repair its figures
(`reconcile()`). Staff are told by a notice.

## What can go wrong

Each refusal of the service is its own exception class, in the same namespace.

| Exception | What it means |
|---|---|
| `InventoryIntegrityException` | The unit's figures claim stock its records do not hold, or the unit is held |
| `InventoryUnitException` | The unit is not a tracked, current unit |
| `InventoryLineUnresolvedException` | An order line names a unit that is gone. Nothing of the command moves. |
| `InventoryReservedFloorException` | A record would go below what is set aside on it |
| `InventoryPhysicalFloorException` | A record would go below zero while **Allow negative physical stock** (Options, General, Stock) is off |
| `InventoryClaimUnheldException` | The order's status sets stock aside, and a line of the order was sold from tracked stock while its unit does not track stock now. Nothing is set aside, and the order still owes the movement. |
| `InventoryTrackingException` | "Manage stock" cannot be switched as asked |
| `InventoryUnitRetirementException` | A unit still holds stock or claims and cannot be deleted or archived |
| `InventoryProjectionMismatchException` | An item's figures disagree with its records, so its structure cannot change |
| `InventoryLineResolutionException` | The unit named for an order line was not accepted |
| `InventoryOpenLinesException` | Open order lines still wait for the stock that was to be written off |
| `AllocationRefusedException` | A stock allocation provider refused. See the stock events page. |

| What you see | The usual cause |
|---|---|
| The stock figure on an item is not what you wrote into it | It is a copy. The next command writes it from the stock records again, or the audit reports it. |
| An order changed status but its stock did not move | The movement is owed. Look for the notice in the bell, and at the Inventory audit page. |
| An item that has stock shows as out of stock | The unit is held, its location is disabled, or its quantity rules accept no quantity |
| Your stock event listener runs with no user | The movement was made by the background job |

## Not documented yet

- Calling a method of `InventoryAvailabilityService` from a plugin. The code does not say whether that is supported.
  The commands of `InventoryService` are core's own: an extension moves stock through `InventoryCommands`.
- The lock order of the commands, which matters only to code that runs several commands in one save.
- The classes `OpenLineClaims`, `QuantityDecimal`, `CombinationState`, `ReconciliationIntent`,
  `InventoryIntegrityNotice` and the public methods of `InventoryEffectOutbox`.
- The categories of the audit one by one, and the repairs of the Inventory audit page.
- `ReservationPolicyInterface`: it exists, and Alfa always uses its own rule, "set aside when the order is placed".
