---
title: Calling core from an extension
description: "The calls of Alfa Commerce an extension may make, what each one guarantees, the hooks a gateway or carrier overrides, and what an extension never calls."
---

# Calling core from an extension

<AlfaVersion verified="3.0.0" />

An extension reaches Alfa Commerce in two ways: through the base class it extends (`PaymentsPlugin`,
`ShipmentsPlugin`, and the `Plugin` class under both), and through a few core classes it calls by name. This page lists
every such call that is part of the contract, with what it guarantees.

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first for the events themselves.

## The contract

Each call on this page carries a line `@api` in its docblock, which names its guarantee in one of these words:

| Word | What it promises |
|---|---|
| DURABLE | It writes, or it throws, so that the caller's transaction rolls back with it. |
| BEST EFFORT | A failure is logged and reported to staff, never thrown into the caller. |
| READ ONLY | It writes nothing. |
| ANSWERS | It answers a value that says what happened. |
| SESSION ONLY | It writes the visitor's session and nothing else. No table is read or written. |
| HOOK | Alfa calls it and your plugin overrides it. The line says when Alfa calls it and what its default does. |
| WRITE | It writes what the line names. The line says what is written and what the answer tells. |
| CHANGE CATALOGUE | It saves a product with the item save's rules, refusals and transaction. |
| CONTRACT | The call, the chain it hands out and that chain's constants and answer are the contract, as the line names them. |

A line on a class rather than on one call covers the class. The rows of such a class below name its calls.

A call without that line is not part of the contract, whatever its visibility: it may change or go with any update
of Alfa Commerce. If your extension needs something no call here gives, that is a request to the Alfa Commerce
project, not a query of your own.

What else the contract covers:

- An object that a call of this page or a hook hands to your plugin is inside the contract with its own public
  methods, those declared in Alfa's code, except a method whose own docblock says otherwise: `Order::row()` is not
  for plugins, and `FieldValue::column()` is for logging and diagnosis only. The methods an event inherits from
  Joomla are Joomla's contract.
- A builder's setters and its `save()`, `saveVerdict()` and `saveWithVerdict()` are covered by the call that hands
  the builder out: `payment()`, `paymentUpdate()`, `shipment()` or `shipmentUpdate()`.
- A value your plugin makes itself is inside the contract only when this page lists it: `Order::of()`,
  `Shipment::of()`, `Money` and `Currency`, `PluginPayload::of()`, and `PluginId::of()` and `PluginId::from()`. An
  `OrderDiscount` comes from `Order::discounts()` only, and an `OrderContribution` from `Order::contributions()` only.

## Core classes an extension calls by name

Most are static calls. The classes are in these namespaces:

| Class | Namespace |
|---|---|
| `ItemModel`, `OrderModel` | `Alfa\Component\Alfa\Administrator\Model` |
| `ActionLogHelper`, `AlfaHelper`, `ErrorText`, `FieldsHelper`, `MultilingualHelper`, `MysqlError`, `NotificationHelper`, `NotificationText`, `PackageHelper`, `PaymentToken`, `TransactionState` | `Alfa\Component\Alfa\Administrator\Helper` |
| `DisputeLedger`, `DisputeVerdict`, `EmailService`, `InstalmentTiers`, `LinePricing`, `MethodState`, `OrderCreateParts`, `OrderCurrencyException`, `OrderExternalReference`, `OrderMoneyLock`, `OrderPartRefusedException`, `OrderSource`, `PaymentEnvironment`, `PaymentLedger`, `PaymentReferenceVault`, `PaymentWriteVerdict`, `RefundMark`, `ShipmentBookingLock`, `Transition` | `Alfa\Component\Alfa\Administrator\Service\Order` |
| `CartResolution`, `OperatorCheckout` | `Alfa\Component\Alfa\Administrator\Service\Cart` |
| `CatalogueRevision`, `CommerceChange`, `ItemListPrices`, `ItemWriteService`, `PricesState`, `StockPriceList` | `Alfa\Component\Alfa\Administrator\Service\Catalog` |
| `StoredResult` | `Alfa\Component\Alfa\Administrator\Service\Stored` |
| `AttentionTile` | `Alfa\Component\Alfa\Administrator\Card` |
| `Storage` | `Alfa\Component\Alfa\Administrator\Service\Download` |
| `MediaFetch`, `MediaFetchRefused`, `MediaUrls` | `Alfa\Component\Alfa\Administrator\Service\Media` |
| `OutboundAddressGuard`, `OutboundAddressRefused`, `OutboundConsumers`, `OutboundFeed` | `Alfa\Component\Alfa\Administrator\Service\Outbound` |
| `AlfaInstallerGate` | `Alfa\Component\Alfa\Administrator\Service\Setup` |
| `InventoryAvailabilityService` | `Alfa\Component\Alfa\Administrator\Service\Inventory` |
| `BackgroundWork`, `TaskRequest`, `JobRequest`, `Enqueued`, `WorkStatus`, `WorkState`, `TaskDeclaration`, `JobDeclaration`, `TaskPart`, `WorkFailure` | `Alfa\Component\Alfa\Administrator\Background` |
| `DeclareWorkEvent`, `RunTaskEvent`, `RunJobEvent`, `WorkSettledEvent` | `Alfa\Component\Alfa\Administrator\Event\Background` |
| `AlfaPluginHelper`, `LoadedPlugin`, `PluginId`, `PluginLogTable`, `PluginUnavailable` | `Alfa\Component\Alfa\Administrator\Plugin` |
| `StoredCredentialIntentEvent`, `StoreReferenceEvent`, `ChargeReferenceEvent`, `ChargeQueryEvent` | `Alfa\Component\Alfa\Administrator\Event\Payments` |
| `ItemsModel` | `Alfa\Component\Alfa\Site\Model` |
| `CartService` | `Alfa\Component\Alfa\Site\Service\Cart` |
| `PluginPayload` | `Alfa\Component\Alfa\Site\Service\Data` |
| `Order`, `OrderContribution`, `OrderDiscount`, `Shipment` | `Alfa\Component\Alfa\Site\Service\Order` |
| `PlaceTree` | `Alfa\Component\Alfa\Site\Service\Place` |
| `Currency`, `Money` | `Alfa\Component\Alfa\Site\Service\Pricing` |

### The order's history and the notification bell

| Call | What it guarantees |
|---|---|
| `OrderModel::logOrderActivityStrict($orderId, $event, $summary, $context, $entityId, $actorId, $refuseOversize)` | **DURABLE.** Writes the entry or throws, so a caller whose own write is still open rolls back with it. Call it inside your open transaction. |
| `OrderModel::logOrderActivity($orderId, $event, $summary, $context, $entityId, $actorId)` | **BEST EFFORT.** Answers the entry's id, or `null`. A lost entry is logged CRITICAL and raised as a notification; only a failure that ended the caller's transaction is thrown. For work that already happened, such as a callback or a status change. For both calls: the History shows `$summary` as you wrote it, to every reader, and the facts of `$context` under **Details** (see [Notes and the History](../services/orders.md#notes-and-the-history)). |
| `NotificationHelper::push(string $dedupKey, NotificationText\|string $title, array $options = []): void` | **DURABLE.** Raises the notice of the key, or replaces the content of the one the key holds, which keeps its read and dismissed state unless `constant` is set. The title, and the `message` of `$options`, is a `NotificationText` (below) or literal text: a text is kept as its key, its parameters and its domain and is said in each reader's language; literal text is shown as written. A title and a message of two domains are refused when the notice is written. A failure to write the row, or its journal entry, reaches the caller; a listener's failure never does. Inside a transaction the notice is written after the outermost commit, and discarded on a rollback. Decide whether your work stands without the notice. |
| `NotificationText::from(string $domain, string $key, mixed ...$args): NotificationText` | **READ ONLY.** A notice's title or message for `push()`: a key of your extension's language files and its parameters. `$domain` is your extension's name as its language file names it (`plg_<group>_<element>`); a domain that is not an extension's name (lower-case letters, digits, `_`, `.` and `-`, never `..`) throws an `InvalidArgumentException`. The text is said in each reader's language when it is shown; the row also keeps it said in the shop's default administrator language, shown when the reader's language cannot say it. `of()` and `sentences()` are Alfa's own texts. |
| `NotificationText::key(string $key, mixed ...$args)`, `plural(string $key, int $count, mixed ...$args)`, `date(string $utc)`, `number(int\|float $number, int $decimals = 0)`, `content(array $byLanguage)`, `join(array $items, string $separator = ' ', ?string $and = null)`, `items(array $items)`, each `: array` | **READ ONLY.** A parameter of a text, said when the text is shown. `key()`: a nested key with its own parameters. `plural()`: the key chosen by the count as Joomla's `Text::plural()` chooses it. `date()`: a UTC time (`Y-m-d H:i:s`) in the reader's short date and time format. `number()`: the number with the separators of the reader's language. `content()`: a `{language: text}` map, said in the reader's content language, else the shop's default one, else the first entry. `join()`: the items joined by `$separator`, with the word of the `$and` key before the last one. `items()`: items that may hold commas of their own, joined by the mark the reader's language uses between them (a semicolon in English). Text and numbers are said as they are. |
| `NotificationText::pack(mixed $text): mixed` | **READ ONLY.** For one use: a text as a fact of an order's History entry, in the `$context` of `OrderModel::logOrderActivity()`. The entry's **Details** say it in each reader's language. |
| `NotificationHelper::clear($dedupKey, $hard = false, $historyDays = null)` | **DURABLE.** Archives the notice, or deletes it with `$hard`. Inside a transaction it joins the notice journal, as `push()` does. |
| `NotificationHelper::exists($dedupKey)`, `isOpen($dedupKey)` | **READ ONLY.** `exists()`: a row carries the key, an archived one included (the cheap check before `clear()`). `isOpen()`: a notice of the key is raised and neither dismissed nor cleared. Both count a notice of the key that is still owed. |
| `ActionLogHelper::write($extension, $languageKey, $facts, $itemId, $actor)` | **ANSWERS.** `true` when the row is written, `false` when not. Every failure, a refused argument included, is caught, logged in `com_alfa.orders` and answered `false`. A plugin reaches it through `recordActionLog()` (below). |
| `ActionLogHelper::writePending($extension, $languageKey, $facts, $itemId, $actor): ?int`, `ActionLogHelper::withdraw($extension, $rowId): bool` | **ANSWERS.** `writePending()`: the row written as `write()` writes it, and its id; `null` when it is not written (logged). `withdraw()`: `true` when the row is gone; only a row the same extension wrote with `writePending()` in the same request may be withdrawn, any other answers `false` and nothing is deleted; a failed delete answers `false` (logged). A plugin reaches both through its base class: `recordActionLogPending()` and `withdrawActionLog()`. |
| `EmailService::orderNumber(Order\|stdClass $order): string` | **READ ONLY.** The number the customer knows the order by. Pass the `Order` reader you were handed: `orderNumber(order: $order)`. |

### Locks and transactions

| Call | What it guarantees |
|---|---|
| `OrderMoneyLock::run(int $orderId, callable $work): bool` | **ANSWERS.** `false` when another request holds the lock and the work did not run. Throws a `RuntimeException` when the lock cannot be taken, and for an order id under 1. Re-entrant for its connection; work deferred inside runs after the release. A gateway's way to the order's money lock. |
| `ShipmentBookingLock::run(int $shipmentId, callable $work): bool` | **ANSWERS.** As `OrderMoneyLock::run()`, for the booking of one parcel. |
| `ShipmentBookingLock::name(DatabaseInterface $db, int $shipmentId): string` | **READ ONLY.** The name of the server-wide named lock of one parcel's booking on this site, `alfa.booking.<site>.<shipment id>`. The site part is a hash of the database name and the table prefix, so two sites on one server never share a lock. Read it to name or look up the lock (a line of your own log, `IS_USED_LOCK` in a diagnosis). Take and release the lock only through `run()`. |
| `TransactionState::driver(DatabaseInterface $db): DatabaseDriver` | **ANSWERS.** The same connection, as the driver whose levels `TransactionState` keeps. A connection that is not a driver is refused with a `LogicException`. Narrow a connection through it once, in your constructor, before `commitLevel()` or `rollBackLevel()`. Every connection Joomla's container hands out is a driver. |
| `TransactionState::isOpen(DatabaseDriver $db): bool` | **READ ONLY.** Whether the driver counts an open transaction or savepoint on the connection. Inside Alfa's own transaction (a hook Alfa runs while its write is open) it answers `true`: the open level is Alfa's, not yours. |
| `TransactionState::commitLevel(DatabaseDriver $db): void` | **DURABLE.** Closes the level you opened with `transactionStart(true)`. At the outermost level it commits and then runs the work deferred inside; a COMMIT that fails is rolled back, that work discarded, and the failure thrown. Below it, the savepoint is released and its work goes to the level around it, which decides. Throws when no level is open. |
| `TransactionState::rollBackLevel(DatabaseDriver $db, ?Throwable $failure = null): bool` | **ANSWERS.** Closes only the level you opened with `transactionStart(true)`: back to that level's savepoint, or the whole transaction when yours is the outermost. Two cases roll back the whole transaction, Alfa's levels included: the server already ended it (a deadlock), or the savepoint cannot be rolled back to. Work held for the levels rolled back is discarded. Answers `true` when no transaction is left on the connection: inside Alfa's transaction, `true` means Alfa's work is gone too, and you rethrow your failure, never answer a refusal. |
| `MysqlError::number(Throwable $error): int` | **READ ONLY.** The MySQL error number of a failed statement (1062 a duplicate key, 1205 a lock wait, 1213 a deadlock), 0 when the failure is not a statement's. Read it instead of parsing a message. |
| `ErrorText::of(Throwable\|string $failure): string` | **READ ONLY.** An exception's text (or a text in hand) made safe for a log line, a staff message or a log row: the site's database user, host and schema, the database password, the site's secret and the mail password, the site's folder in a path, any `'name'@'host'` account, an address's user and password, Bearer and Basic credentials and named secrets replaced by placeholders; one line; at most 1,000 characters. Never throws. The rule Alfa's own ledgers and base classes apply. The rule in full: [Payment plugins](./payment-plugins.md#logging). |
| `MethodState::of(string $kind, int $methodId): MethodState` | **READ ONLY.** A payment (`MethodState::PAYMENT`) or shipping (`MethodState::SHIPMENT`) method's state, read now: `PUBLISHED`, `UNPUBLISHED`, `ARCHIVED`, `TRASHED`, or `MISSING` when no method has the id (an id under 1 included); `isPublished()`. Another kind throws `InvalidArgumentException`; a stored state that is none of Joomla's four throws `UnexpectedValueException`. |

### Payments

| Call | What it guarantees |
|---|---|
| `PaymentEnvironment::active($params)`, `credentials($params, $environment, $keys)`, `assert($environment)`, `fromAddress(Input $input)` | **READ ONLY.** `active()`: `LIVE` only when the saved switch is exactly 1, else `SANDBOX`. `credentials()`: one set, without its prefix, in the order of `$keys`; the other set is never read; an unknown environment or an empty key throws an `InvalidArgumentException`. `assert()`: the value, or an `InvalidArgumentException`. `fromAddress()`: the set a notification address names, compared exactly, or `null`. See [Sandbox and live](./payment-plugins.md#sandbox-and-live). |
| `PaymentReferenceVault::store($userId, $paymentMethodId, $gateway, $originOrderId, $reference, $label, $expiresAt): int` | **DURABLE.** Writes the reference and answers its row's id. For a gateway that keeps saved cards or mandates. The row goes with its customer: it is deleted with the customer's account, and by a removal request of Joomla's privacy tools. |
| `PaymentReferenceVault::findActive(int $id, ?string $gateway = null): ?object` | **READ ONLY.** An active reference by its row's id, with your reference decoded in `->reference`. With `$gateway`, the row must be that gateway's. `null` for a reference that was revoked, one that went with its customer, another gateway's, and one that could not be read: treat each alike, as a credential that is gone, and let the customer pay by hand. |
| `PaymentReferenceVault::findForUser(int $userId): array` | **READ ONLY.** A customer's active references, newest first, each reference decoded. |
| `RefundMark::of(int $paymentId): int` | **READ ONLY.** The payment's refund mark: the newest refund row's id, 0 while there is none. A refund form carries it, and Alfa refuses a form drawn before a later refund, so the double submit of one form reserves once. |
| `InstalmentTiers::maxCount(array $params, Money $amount, int $ceiling): int` | **READ ONLY.** The highest instalment count the method's tiers allow for an amount. |
| `InstalmentTiers::amounts(Money $total, int $max): array` | **READ ONLY.** What one instalment costs for each count, as a disclosure. |
| `InstalmentTiers::selected(int $max): int` | **READ ONLY.** The count to show as chosen: this request's choice, else the remembered one. |
| `InstalmentTiers::remember(int $count): void` | **SESSION ONLY.** Keeps the buyer's choice for the visit to the gateway. |
| `InstalmentTiers::take(): int` | **SESSION ONLY.** Reads the remembered choice and clears it; 1 when there is none. |
| `PaymentToken::for(int $orderId, string $secureKey): string` | **READ ONLY.** The order's payment token, for a return address that names the order; `orderFromReturnLink()` checks it on the way back. |

### Asking the other plugins

A plugin that needs another plugin's answer asks it through one helper, never by loading it itself:

| Call | What it guarantees |
|---|---|
| `AlfaPluginHelper::get(): self` | **READ ONLY.** The shared plugin helper. The calls below are made on it. |
| `dispatch(EventInterface $event): EventInterface` | **ANSWERS.** Sends the event to every enabled plugin that listens and answers it as they left it. An exception a listener throws reaches you. |
| `bootSingle(PluginId $id): LoadedPlugin` | **ANSWERS.** Loads one plugin, for the three calls below. One that cannot be used is a `PluginUnavailable`, whose `reason` says why: `DISABLED`, `NOT_LOADED` (its **Access** is a view level the current user does not hold), `MISSING`, `UNLOADABLE`, `WRONG_FAMILY` or `NO_APPLICATION`. |
| `declares(LoadedPlugin $plugin, string $eventName): bool` | **READ ONLY.** Whether the plugin handles the event. |
| `dispatchTo(LoadedPlugin $plugin, EventInterface $event): EventInterface` | **ANSWERS.** Sends the event to that plugin alone and answers it as its handler left it. An exception the handler throws reaches you. Ask `declares()` first: a plugin with no handler for the event is a `PluginUnavailable` (`NO_HANDLER`). |
| `invoke(LoadedPlugin $plugin, string $operation, mixed ...$arguments): mixed` | **ANSWERS.** Calls one of the operations the plugin's base class offers to others and answers what it answers: `renewalsAllowed`, `supportsPayAgain`, `supportsOperatorPlacement` and `unbookedProviderRefunds` of a payment plugin, `prepareDom` of a form field plugin. An exception it throws reaches you; any other operation is a `PluginUnavailable` (`NO_HANDLER`). |

The events of a card or mandate that is charged again:

| Event | What it guarantees |
|---|---|
| `StoredCredentialIntentEvent` | **CONTRACT.** A gateway sends it with `dispatch()`, to every enabled plugin that listens. `setRequired()` and `isRequired()` are its answer. |
| `StoreReferenceEvent`, `ChargeReferenceEvent`, `ChargeQueryEvent` | **CONTRACT.** The extension that charges again sends each with `dispatchTo()`, to the one gateway that stored the credential. Their setters are the answer. |

When each is sent, and what it carries, is on
[Payment plugin events](./payment-plugin-events.md#onpaymentstorereference-and-onpaymentchargereference).

### Installing an extension and keeping its files

| Call | What it guarantees |
|---|---|
| `AlfaInstallerGate::rangeRefusal(string $name, string $route, SimpleXMLElement $manifest): ?string` | **READ ONLY.** Why your installer must refuse now, read from the range of Alfa Commerce lines your manifest declares (on an install, update or discover install: Alfa Commerce missing, its line outside the range, or a range that cannot be read), or `null`. A manifest with no range, and an uninstall, are never refused. See [The Alfa Commerce lines your extension is built for](./overview.md#the-alfa-commerce-lines-your-extension-is-built-for). |
| `PluginLogTable::ofPlugin(DatabaseDriver $db, string $type, string $name): ?self` | **READ ONLY.** Your plugin's log table as its `logs.xml` declares it, or `null` when it declares none. |
| `PluginLogTable::complete(Closure $report): bool` | **ANSWERS.** Creates the table, or adds the columns and the index it lacks. Each failure is told to `$report` and the others go on; `false` only when the table cannot be created. Run it outside any transaction: inside one it throws a `RuntimeException` before any statement runs. For your install and update script. |
| `PackageHelper::contentHash(string $path): string\|false` | **READ ONLY.** A file's content hash as Alfa's removal of obsolete files compares it (runs of whitespace collapsed in a text file), or `false` when the file cannot be read. |
| `Storage::root(): string` | **ANSWERS.** The download store's absolute root, provisioned with deny-all guards. A path the Options name is recorded and answered. Throws when neither a recorded root nor the Options name one (install Alfa Commerce again), or when the root cannot be created or written. It is the one place for your extension's own files: see below. |

**Keeping your extension's files.** Files of your extension that the web must not serve (a carrier's labels and
vouchers, a gateway's statements) go under `Storage::root()`, in a folder named as Joomla names your extension, which
you create:

```php
$folder = Storage::root() . '/plg_alfa-shipments_example';  // a plugin: plg_<group>_<element>
$folder = Storage::root() . '/mod_alfa_example';            // a module: mod_<name>
```

- The element alone is not enough: two plugins of different groups can share one (`standard` is both a payment and a
  shipment plugin).
- Never a folder named with two hex characters (`3f`): that is the shape of Alfa's own folders there.
- The root's guard files cover every folder under it, so the web server serves none of your files: your own code
  serves them, as Alfa serves a purchased file.
- Clear everything removes Alfa's own files only. Remove your folder in your `onClearData`; a folder left there is
  reported after the clear as not a file of Alfa.
- A new storage path in the Options moves no file, Alfa's or yours: `Storage::root()` answers the new path from then
  on and your files stay where you wrote them. Keep the full path of a file you must reach again.
- `Storage::currentRoot()` is not for extensions: it creates nothing and answers `null` before a store exists.

### A page of your own on the storefront

| Call | What it guarantees |
|---|---|
| `PageCache::excludeResponse(): void` | **BEST EFFORT.** Keeps this request's response out of Joomla's page cache (System - Page Cache), and nothing more. Alfa's own views and modules call it; your extension calls it only for a response of its own (its view, module or plugin output) that holds one visitor's data at an address every visitor shares. It cannot keep a page stored earlier from being served, nor a server's, a CDN's or a browser's cache from keeping the response. Call it while the response is drawn, any number of times. A failure is logged in `com_alfa` and never thrown into your code. `Alfa\Component\Alfa\Site\Helper\PageCache`. |

### The shop's data

| Call | What it guarantees |
|---|---|
| `AlfaHelper::can(string $section, string $action, ?User $user = null): bool` | **READ ONLY.** Whether the user holds `alfa.<section>.<action>` on `com_alfa` (a Super User always does). The one permission check an extension's back-office screen or download asks. |
| `AlfaHelper::getOrderStatuses(): array` | **READ ONLY.** Every order status by id, active and inactive, for naming a status. |
| `OperatorCheckout::authorized(User $actor): bool` | **READ ONLY.** Whether the user may place orders on a customer's behalf (checkout authority only). Taking over a storefront shopper's cart is asked separately. |
| `CartService::ambient(): self` | **READ ONLY.** The cart service of the visitor's own cart. Its readings are on [Cart and checkout](../services/cart-and-checkout.md#reading-the-cart-in-a-module): `counts()` for how much the cart holds, `openCheckout()` and its `settleMoney()` for the lines and the totals with no offers, and `read()` for the reading with the offers, which asks every carrier it would list for its price. |
| `FieldsHelper::columnForField(int $fieldId): ?string` | **READ ONLY.** The checkout column a saved checkout field id names, or `null` when the field is gone or unpublished, or when the read fails. |
| `PlaceTree::countryOf(int $placeId): ?array` | **READ ONLY.** The country a place belongs to: the place at the top of its chain, as `id`, `code2` and `code3`, its ISO 3166-1 codes in capitals, published or not; `null` for 0 or an id that does not exist. `code2` and `code3` are empty when the top place carries none (a chain cut from its country by a parent that no longer exists, a top place stored without codes, or a place 8 levels or more below its country, at level 9 or deeper: the chain read is 8 places at most, so its top is a place inside the country, see [The tree](../services/countries-and-regions.md#the-tree)), and you then have no country. The chain of the place asked about is read one level at a time, by the primary key, and kept for the PHP process (one request on the web), so a place changed later in the same process may not be seen. A failed read throws the database's exception: `null` only ever means no such place. |
| `PlaceTree::name(int $placeId): ?string`, `PlaceTree::names(array $placeIds): array` | **READ ONLY.** A place's name, or several places' names read together (id to name, for the ids that exist), in the language of the request, else the shop's default content language; `null` from `name()` for 0 or an unknown id. A place's name is not a column of `#__alfa_places`: it is per language in `#__alfa_places_<language>` (`id_place`, `name`). Kept for the process, per language. |
| `PlaceTree::label(int $placeId): string` | **READ ONLY.** A place's name followed by the names of the places above it, five names at most with its own, joined by a comma, in the language of the request; a place of any state is labelled, so a stored address keeps its label. `''` for a place that does not exist. |
| `MultilingualHelper::resolveLangMap($map, string $lang = ''): string` | **READ ONLY.** One text from a `{language: text}` map, in the language given (an empty language is this request's), else the default language, else the first entry that is not empty. |
| `MultilingualHelper::aliasOf(string $text, string $langCode): string` | **READ ONLY.** The alias a save makes of a text in one language's row (`el_gr` or `el-GR`), `''` when nothing of the text can stand in one. Nothing is written, and the alias may be taken. See [Aliases](../architecture/multilingual.md#aliases). |
| `PluginPayload::of(?string $json, string $source = ''): self` | **READ ONLY.** A plugin payload read from a stored column: empty for `NULL`, `''` or `'null'`; a column that holds anything else throws. |
| `PluginId::of(string $id): self`, `PluginId::from(string $group, string $element): self` | **READ ONLY.** A plugin's identity, from its string form `group.element` (for example `alfa-payments.standard`) or from its group and element; `of()` throws an `InvalidArgumentException` for a string that is not `group.element`, and both throw one for a part that is not lower-case letters, digits, `_` or `-`. `OutboundConsumers::ofPlugin()` takes it. A plugin's own background work takes the plugin itself, `BackgroundWork::of($this)`, not its identity. |
| `Currency::published(): array` | **READ ONLY.** Every published currency, in the order the shop gave them (the currencies list's Ordering, then the id); never an unpublished, archived or trashed one. Read on each call. |
| `Order::discounts(): array`, `Order::contributions(): array`, `Shipment::taxRate(): string` | **READ ONLY.** The order's frozen discounts as `OrderDiscount` readers (`amount()`, `amountExcl()`, `tax()`, `kind()`, `name()`, `code()`, `freeShipping()`), in the order they applied; the charges it carries beside its goods and shipping as `OrderContribution` readers (`amount()`, `amountExcl()`, `tax()`, `taxRate()`, `name()`, `code()`, `source()`), in the order the totals show them; a parcel's frozen tax rate as exact decimal text. See [Orders](../services/orders.md#the-order-reader). |

### Products, their stock and their prices

| Call | What it guarantees |
|---|---|
| `ItemWriteService::create()`, `change(int $id)`, then `set($field, $value)`, `with(array $fields)` and `save(): ItemWriteResult` | **CHANGE CATALOGUE.** Saves a product with the item save's rules, refusals and transaction: the one way the item screen and the REST API save one. The fields are the item form's. A change keeps the stored value of what it leaves out. The answer's `saved`, `id`, `refusals`, `warnings` and `tasks` say what the save came to. The service writes what it is given: your code checks the permission first. See [Saving a product](../services/products.md). |
| `ItemModel::withoutUnsentStock(array $data, array $sent): array` | **READ ONLY.** A product write's data without the stock figures (`stock`, `inventory_stock`) its caller did not name, and never with the available quantity or the edit form's baseline. Call it before the save when your write starts from a product you read. |
| `PricesState::ofItems(array $itemIds): array` | **READ ONLY.** Each product's `prices_state`, the digest of its own price rows, by product id, as the item read publishes it. A product with no row has the state of no rows. |
| `StockPriceList::page(int $limit, int $afterItem = 0, int $afterCombination = 0, ?string $changedSince = null): array`, `key(string $key): ?array` | **READ ONLY.** One page of units in key order: a product without combinations, else each of its combinations, published or unpublished, with its codes, its stock figures and the price a guest pays at no place in the shop's currency. The answer holds `rows`, `next` (the key `<item>:<combination>` the next page starts after, when the page is full), `currency` and `priced`. `$limit` is held to 1 to `PAGE_MAX` (1000), and a page holds at most that many units. `key()` reads a page key back, or `null`. |
| `CommerceChange::COLUMN`, `now(): string`, `bound(string $bound): ?string`, `mark(DatabaseInterface $db, array $itemIds): void` | **WRITE.** The time a product's stock or prices last changed is its `commerce_changed_at` (`COLUMN`), in UTC to the microsecond; `mark()` sets it to now on the products given, in the caller's transaction; `now()` gives now in that form. `bound()` reads a `changed_since` bound as the column compares it (a bound without a zone is UTC), or `null` when it is not a date and time. |
| `MediaFetch::fetch(string $url, array $allowedMimes): array` on a `new MediaFetch()`, `MediaFetch::urlHash(string $url): string` | **READ ONLY.** An image fetched from an outside address into a temporary file you store and remove: `file`, `name` and `mime`. Only http and https, every address of the host public (`OutboundAddressGuard`), at most `MAX_REDIRECTS` (3) redirects, each vetted, the size and the seconds of the Options, the type read from the content. A refusal throws `MediaFetchRefused`. `urlHash()` is the hash a media row keeps of its address. |
| `MediaUrls::prepare(array $rows, string $origin, int $recordId, ?MediaFetch $fetch = null): array`, `refusals(): array` | **WRITE.** The images a write gives as addresses, brought to the upload path: an address the record already holds an image from, or one the write names twice, is dropped; a write that gives at most `INLINE` (2) has them fetched at once; a write that gives more has none fetched, and the save queues them all for one background job. `refusals()` names each refused image by its JSON pointer, once. |
| `InventoryAvailabilityService::lowStockThreshold(?float $combination, ?float $item): float` | **READ ONLY.** The low-stock level that applies to a unit: its own (`$combination`), else its product's (`$item`), else the shop's; 0 when none applies. `null` is the one spelling of "not set". The one rule an extension that judges low stock follows. |
| `ItemListPrices::plan(array $itemIds): array` | **READ ONLY.** The work the Price column of the Items list asks of the pricing engine for some products, before anything is priced: `products`; `units`, for each product the units priced (0 for the product itself when it sells as itself, else one variant for each different price of its published variants); `weights`, how many variants each unit stands for; `quantities`, each product's opening quantity, at which it is priced; and `beyond`, the products whose published variants have more different prices than `VARIANT_PRICES` (20), with that number, which are not priced. The column prices the first `PAGE_PRODUCTS` (100) products of a page. |
| `CatalogueRevision::current(?DatabaseInterface $db = null): int` | **READ ONLY.** The catalogue's revision: a number that moves once the change has committed, after every write of the price index (a price period that begins included), every save, state change or delete of a product, a category, a manufacturer, an item field, a label or a discount through the administrator, every change of who may see products and of categories and manufacturers from any other path, and products owed a rebuild; 0 before anything moved it. Stock has a number of its own, the inventory version. For an extension that stores a figure of the storefront's lists of products and serves it only while this number, and the inventory version for stock, are the ones it was stored under. |
| `ItemsModel::getFacetKey(): string`, `getFacetStamp(): array`, on the storefront's items model | **READ ONLY.** `getFacetKey()`: the key of the facets of the current result, made of every filter state they are read under, the language, what the visitor may see, the prices the visitor reads, the stock settings, whether the shop sells online and the shop's Options: two requests with the same key are answered the same facets while the stamp is the same. `getFacetStamp()`: `[the catalogue revision, the inventory version]`. A figure stored from the facets, as the filters modules store their counts, is served while both numbers are the ones it was stored under; what moves neither (a publish window that opens as time passes) is bounded by the store's own age. |

### Orders, payments and statuses

| Call | What it guarantees |
|---|---|
| `OrderCreateParts::read(array $data): array`, `lineData()`, `shipmentData()`, `paymentData()`, `amount()`, `rate()` | **READ ONLY.** The parts of an order create's data (lines, shipment, payment), checked and turned into the data `OrderModel::saveOrderItem()`, `saveOrderShipment()` and `saveOrderPayment()` take. Every part is optional. A refused part throws an `OrderPartRefusedException` that names it as a JSON pointer (`/lines/1/quantity`); `amount()` and `rate()` throw an `InvalidArgumentException` that names the field. |
| `LinePricing::fromPayload(array $payload): array` | **READ ONLY.** A line's pricing instructions (`custom_unit_price_tax_incl`, `manual_discount_percent`, `manual_discount_scope`), checked, as `OrderModel::saveOrderItem()` takes them. `unit_price_tax_incl` and `discount_percent` are refused as inputs. A refusal throws an `InvalidArgumentException` that names the field. |
| `OrderSource::ofClient(mixed $value): string` | **READ ONLY.** The source a REST API client may give an order: lower-case letters, digits, `_` and `-`, 1 to 32 characters, none of core's own (`storefront`, `admin`, `renewal`); `api` when it gives none. A refusal throws an `OrderPartRefusedException`. |
| `OrderExternalReference::read(array $data): ?array`, `source()`, `reference()`, `orderWith(DatabaseInterface $db, string $source, string $reference, int $except = 0): ?int`, `takenBy()` | **READ ONLY.** The shape of an order's external reference, sent together or not at all: `external_source` a lower-case name of up to 32 characters, `external_reference` the other system's id, up to 64 characters. `orderWith()` gives the order a pair names, or `null`. |
| `Transition::leavesCancelledFamily(int $fromStatusId, int $toStatusId): bool` | **READ ONLY.** Whether a move from the one status to the other brings a cancelled order back, which only a move with `force()` may do. Ask it before you move an order, to say why a move is refused. |
| `PaymentLedger::staffSettle(object $payment, int $orderId, string $toStatus, string $fromStatus = '', ?string $transactionId = null, ?string $note = null): StaffSettleResult` | **WRITE.** Settles a payment as staff, the settle of the REST API: the payment moves to `$toStatus` once, held to the staff guard; the transaction id and the note are written only when given. A `$fromStatus` you state must be the payment's own. `refunded` is never a status write, and a reversal or a chargeback has no status to settle. The result's `outcome` says whether it is settled and, when refused, its `sentence` says why. |

### Outgoing changes and background work

| Call | What it guarantees |
|---|---|
| `OutboundFeed::record(DatabaseDriver $db, string $topic, int $subjectId, int $unitId = 0, string $payload = ''): void` | **WRITE.** Owes the consumers of a topic one change of a subject. The change's own writer calls it inside the change's transaction. A stock or price change waits once a consumer and unit; order changes are each kept. A failure that ended the caller's transaction is thrown; any other is logged CRITICAL, and the change commits without its notification. |
| `OutboundFeed::wants(DatabaseDriver $db, string $topic): bool` | **READ ONLY.** Whether a delivering consumer takes the topic; `false` when the consumers cannot be read. |
| `OutboundFeed::waiting(int $consumerId, string $topic, int $itemId, int $unitId = 0): bool`, `OutboundConsumers::ofPlugin(PluginId $plugin): ?int` | **READ ONLY.** `waiting()`: whether a consumer still owes the telling of a unit's change of a topic. `ofPlugin()`: the consumer id of a plugin consumer, what `waiting()` asks with, or `null` when the plugin consumes no change. See [Two systems that both write prices](../api/notifications.md#two-systems-that-both-write-prices). |
| `OutboundAddressGuard::vet(string $url, bool $httpsOnly = true): array`, `isPublicHost(string $host): bool` | **READ ONLY.** The check of an outside address before you connect: the scheme (https only, or http too), the host resolved and every address it resolves to public and routable. `vet()` answers `host`, `port` and `ip`, the one address to connect to, and throws `OutboundAddressRefused` for an address it refuses. Connect to that address and no other, and vet a redirect's address as a new one. |
| `BackgroundWork::of(CMSPlugin $plugin): self`, then `task(string $name): TaskRequest`, `job(string $name): JobRequest`, `find(int $id): ?WorkStatus` and `cancel(int $id): bool` | **WRITE.** The background work an `alfa` plugin declared in `onAlfaDeclareWork`. `of()` takes the plugin itself, `$this`: installed, enabled, of an `alfa` group and the very instance Joomla booted; anything else throws an `InvalidArgumentException`. It reaches that plugin's own work only. `task()` and `job()` throw an `InvalidArgumentException` for a name the plugin does not declare as that kind. `find()` reads one of its tasks or jobs as it stands, or `null` for another owner's, one that never existed, or one deleted 30 days after it was done, resolved or cancelled (a failed or held one stays until staff act, or, for a failed job, until a later job of its scope ends done and resolves it). `cancel()` answers `true` when a waiting task or job is cancelled, or a running job is asked to stop once its step has ended; `false` for a running task, a finished one and another owner's. See [Background work of a plugin](./background-work-plugins.md). |
| `TaskRequest`: `about(string $type, int $id)`, `with(array $data)`, `once(string $key)`, `enqueue(): Enqueued` | **WRITE**, DURABLE: the task is written in the transaction open on the shop's connection, commits or rolls back with it, and runs right after the outermost commit, in the same request. Close a transaction of your own with `TransactionState::commitLevel()`: a plain driver commit keeps the task but leaves its run to the engine, two minutes later. With no transaction open it is written and run before `enqueue()` returns. Data that is not JSON-safe or is larger than 16 KiB, and an `about()` or a `once()` key of another shape, throw an `InvalidArgumentException`. With `once()`, a second request with the same subject and data joins the waiting or running task, and one with other data writes nothing and is answered refused. |
| `JobRequest`: `scope(string $scope)`, `with(array $data)`, `notBefore(DateTimeInterface $when)`, `enqueue(): Enqueued` | **WRITE**, DURABLE: the job is born with the transaction open, or committed at once when none is, and runs at the runner's next turn, never before `enqueue()` returns. One waiting or running job a plugin, name and scope: a second request joins it, its data unchanged, and makes a running one run once more from the start. A moment more than 365 days ahead writes nothing and is answered refused. Data that is not JSON-safe or is larger than 16 KiB, and a scope that is not 1 to 100 of `a` to `z`, `0` to `9`, `_`, `.`, `:` and `-`, throw an `InvalidArgumentException`. |
| `Enqueued` | **ANSWERS.** `id` (the row written or joined; the waiting or running task when refused for its data; 0 when nothing was written), `joined`, `refused`, and `reason` (`Enqueued::OTHER_DATA`, `Enqueued::TOO_FAR` or `''`). A refusal is a value, never an exception, so it never rolls back your own save. |
| `WorkStatus`, `WorkState` | **READ ONLY.** What `find()` answers and `onAlfaWorkSettled` hands over: `id`, `name`, `state` (a `WorkState`: `Waiting`, `Running`, `Done`, `Failed`, `Held`, `Resolved`, `Cancelled`), `done`, `total`, `percent`, `result`, `failure`, `finishedAt` in UTC, and `isFinished()`. |
| `WorkFailure::retry(string $why, ?Throwable $previous = null, int $after = 0)`, `WorkFailure::failed(string $why, ?Throwable $previous = null)` | **WRITE.** Thrown by `onAlfaRunTask()` or `onAlfaRunJob()` to say how a run failed: `retry()` when nothing took effect, tried again later on the work's waits and after at least `$after` seconds; `failed()` when another try cannot help, failed at once for staff. Any other exception retries a job or a `repeatable()` task and holds any other task. Staff read `$why`: no password, host or database text. |
| `TaskDeclaration` and `JobDeclaration` (from `DeclareWorkEvent`), `TaskPart` (from `RunTaskEvent::part()`) | **WRITE.** A declaration of one task or job, read when the plugin is installed, updated, saved or enabled. A part of a running task, recorded at once: `isDone()`, `done()`, `failed()`, `unknown()`. See [Background work of a plugin](./background-work-plugins.md). |

### A result of your own and its Dashboard tile

| Call | What it guarantees |
|---|---|
| `StoredResult`, extended by your class | **CONTRACT.** What a shop-wide check of your plugin last found, kept in `#__alfa_meta`, and the only thing its tile reads: nothing is worked out while a page is drawn. Your class names the prefix of its rows in `key()` (lower-case letters and underscores, beginning with your plugin's element), the job that computes it in `handler()` (one job for the whole shop, declared in your plugin's `onAlfaDeclareWork`), your plugin in `owner()` (`group.element`), its sections of finding rows in `sections()` and what there is to act on in `counts()`. The job's last step keeps the result with `store($summary, $rowsBySection)`; finding rows are kept in pieces of at most `PIECE_ROWS` (500). `markStale()` marks it out of date with one write (`markStaleAfterCommit()` once the transaction of the change has committed), `owe(int $minutes = 0)` asks its job, joining one already waiting (a run already under way checks once more from the start when it ends), and `status()` says where it stands: `STATE_NEVER`, `STATE_RUNNING`, `STATE_COMPLETE`, `STATE_FAILED` or `STATE_STALE`, with the last summary, the failure and the next scheduled run. See [Background work of a plugin](./background-work-plugins.md) for the job. |
| `CollectCardsEvent::attention(string $contributor, string $id): AttentionTile`, then the tile's `reads(StoredResult $result)`, `when(callable $visible)`, `ordering(int $ordering)` and `shows(callable $content)` | **HOOK.** A tile of the Dashboard's attention strip, declared in `onAlfaCollectCards`, as core's own tiles are. `reads()` names the stored result it shows: its state is the tile's "Checked ..." line and its job the tile's Check again. `when()` says who sees it. `ordering()` places it among the tiles, ascending; without it, `ORDERING_DEFAULT` (5000), after core's, which run from 100 to 1100. `shows()` is handed the tile and the result's `status()`, and fills it with `kind()`, `figure()`, `sentence()`, `line()` and `link()`, and `severity()` (`danger`, `warning`, the default, or `info`); a tile given no `kind()` is not drawn, which keeps a result with nothing to act on off the strip. The strip reads each stored result's status once a request and shows three lines of detail and "and N more". A tile whose `shows()` or `when()` throws is left out and logged. |

## The payment and shipping base classes

Your plugin calls these on `$this`. They are protected unless the row says otherwise. The base class is the whole
payment and parcel API: a gateway never calls `PaymentLedger` and never writes `#__alfa_order_payments` itself, and a
carrier never calls `ShipmentLedger`. The pages of each family show the calls at work:
[Payments, refunds and webhooks](./payment-plugin-money.md) and [Shipping plugins](./shipment-plugins.md).

### Writes and attempts

| Call | What it guarantees |
|---|---|
| `payment($order)`, `paymentUpdate($paymentId)`; on `ShipmentsPlugin`, `shipment($order)` and `shipmentUpdate($shipmentId)` | **ANSWERS.** The builder, naming your plugin as the writer: its write acts only on your own methods and rows and refuses any other. It is finished with `save()` (the row's id, or `false`), with `saveVerdict()` (`WRITE_OK`, `WRITE_RACED` or `WRITE_FAILED`; it needs `expectStatus()`, and the parcel builder's takes the expected status), or on a payment builder with `saveWithVerdict()` (a `PaymentWriteVerdict`). `paymentUpdate()` throws when the payment is not found, and `shipmentUpdate()` when the shipment is not found. |
| `settleAttempt($write, ...)` on both base classes | **ANSWERS.** `WRITE_OK`, `WRITE_RACED` or `WRITE_FAILED`. Your plugin data staged on the builder is written by the same compare-and-set as the status, or not at all. It takes the builder, never an array of columns. |
| `settleAttemptVerdict(PaymentLedger $write, int $orderId, string $reference = '')` | **ANSWERS.** A `PaymentWriteVerdict` for the settle: written, raced, refused, lock not taken, or write failed. |
| `supersedeAttempt(int $paymentId, string $reason = '', ?string $expectedReference = null): int` | **ANSWERS.** `WRITE_OK`, `WRITE_RACED` or `WRITE_FAILED`, on your own attempts only: another gateway's row is `WRITE_FAILED`. Closes an attempt nobody will pay, so that it stops holding its slice of the order's total. It is not a cancellation: no `status_on_cancelled`, no move of the order. With `$expectedReference`, the provider's reference the attempt held when you decided (`''` for none), an attempt that holds another one is left open and the answer is `WRITE_RACED`: another visit has sent it to the provider meanwhile. |
| `supersedeAttemptVerdict(int $paymentId, string $reason = '', ?string $expectedReference = null)` | **ANSWERS.** A `PaymentWriteVerdict` for the close; `$expectedReference` as above, answered `VERDICT_RACED`. Another gateway's row is refused with `REFUSAL_NOT_WRITER`. |
| `claimPendingAttempt(int $paymentId, string $reference): bool` | **ANSWERS.** `true` when this call claimed the attempt; `false` when the row is not, or no longer, your pending attempt without a reference. Throws an `InvalidArgumentException` for an id under 1 or a blank reference, and a `RuntimeException` when the order cannot be locked (nothing is written). |
| `claimPendingAttemptVerdict(int $paymentId, string $reference)` | **ANSWERS.** A `PaymentWriteVerdict` for the claim. Another gateway's row is refused with `REFUSAL_NOT_WRITER`. |
| `refundPayment()`, `reserveRefund()`, `settleRefund()`, `holdRefund()`, `releaseRefund()`, `failRefundAttempt()` | **ANSWERS.** An array whose `outcome` is one of the `OUTCOME_` constants of the base class, with the refund's or the reservation's id and a `reason` in words for staff: decide by the `outcome`, never by the text. See [Refunds](./payment-plugin-money.md#refunds). |
| `refundReservation(int $reservationId): ?array` | **READ ONLY.** The reservation, or `null`. |
| `dispute(int $paymentId, string $reference): DisputeLedger` | **CONTRACT.** A card dispute of one of your payments under the provider's dispute id, found or started: its state (`inquiry()`, `open()`, `evidenceSent()`, `won()`, `lost()`, `closed()`) and its facts told with the chain, written with `save()`, which answers a `DisputeVerdict`. Answer your provider with `$verdict->providerStatus()`: 503 when nothing was written for a reason a later delivery can overcome, 200 otherwise. The money moves only at the bank's decision: a loss books the chargeback, a win after a loss its return. Another plugin's payment, one that collected nothing and one paid from the wallet are refused. See [Card disputes](./payment-plugin-disputes.md). |
| `recordReversal(int $rowId, ?Money $amount = null, array $options = []): array` | **ANSWERS.** `['outcome', 'row_id', 'reason', 'amount', 'reopened']`. A new `reversal` row names the refund, which is never edited; a chargeback row is refused (it follows its dispute). Never throws; your own rows only. Answer your provider 200 on `OUTCOME_RECORDED`, `OUTCOME_DUPLICATE` and `OUTCOME_NOTHING_LEFT`, 200 and a report to staff on `OUTCOME_REFUSED`, and 503 on `OUTCOME_FAILED`, so that the provider delivers again. |
| `recordActionLog($languageKey, $facts, $itemId)` on both base classes | **ANSWERS.** As `ActionLogHelper::write()`, the row filed under `plg_<group>_<element>`. Never throws. |
| `recordActionLogPending($languageKey, $facts, $itemId): ?int`, `withdrawActionLog(int $rowId): bool` on both base classes | **ANSWERS.** As `ActionLogHelper::writePending()` and `withdraw()`, filed under `plg_<group>_<element>`: the row of an act about to be made, and its withdrawal when the act did not stand; only your own pending row of the same request. Never throw. |
| `failCapture(int $paymentId, string $reason): PaymentWriteVerdict` (final) | **ANSWERS.** Your completed payment whose capture did not stand moves to failed, as bookkeeping (no status map, no e-mail, no change of download access); the order is owed its amount again; staff are told by a notice on the order. Raced when no longer completed; refused with `REFUSAL_NOT_WRITER` (another plugin's row, or not a payment) or `REFUSAL_HISTORY_LOCKED` (a live refund or a chargeback names it). |
| `withLockWait(int $seconds, Closure $work): mixed` (final) | **ANSWERS.** What `$work` returns. Inside it, every write of the books waits at most `$seconds` (1 to 30) for an order's lock, then answers as for a lock it could not take (`VERDICT_LOCK_NOT_TAKEN`, nothing written). A bound inside a bound keeps the shorter; a bound outside 1 to 30 throws `InvalidArgumentException` before the work runs. |
| `chargeAttempt(ChargeReferenceEvent $event): PaymentLedger` (final) | **ANSWERS.** The builder of a renewal attempt's pending payment: your plugin as the writer, the charge's amount, its reference `renewalReference()`; finish it with `saveWithVerdict()`. The same attempt sent again answers the same row. See [onPaymentChargeReference](./payment-plugin-events.md#onpaymentstorereference-and-onpaymentchargereference). |

A `PaymentWriteVerdict` or a `DisputeVerdict` is a value: decide on its `kind`, then on its `code`; answer a provider
with its `providerStatus()`. A code's value never changes and, within a major version, is never used for anything
else. Codes may be added, kinds never: handle a code you do not know as its kind. See
[Why a write did not write](./payment-plugin-money.md#why-a-write-did-not-write).

### Readers

| Call | What it guarantees |
|---|---|
| `gatewayPayments(int $orderId, int\|array $methodId = 0): array` | **READ ONLY.** Only the rows your plugin wrote (by the row's own `payment_method_type`: any of your methods, deleted ones included), newest first. Throws an `OrderCurrencyException` when rows are found and their order cannot be read. |
| `gatewayPaymentByReference(array $references, int $orderId = 0, int\|array $methodId = 0): ?object` | **READ ONLY.** Scoped as `gatewayPayments()`. The reference is matched byte for byte; `null` when nothing matches; an `OrderCurrencyException` as above. |
| `latestPendingPayment(int $orderId, int $methodId = 0): ?object` | **READ ONLY.** Your newest pending row of the order, or `null`; an `OrderCurrencyException` as above. |
| `getPaymentsByOrder(int $orderId): array` | **READ ONLY.** Every payment row of the order whatever the gateway, newest first. Read it to refuse or to explain, never to pick a row to write. |
| `getPayment(int $id): ?object` | **READ ONLY.** One row by id, not scoped to your plugin: check the row's plugin before you act. Its method's record is on `->params`, `null` there when the payment names no method, when the method is gone and when it cannot be read (`MethodState::of()` tells which); read your own method with `getPaymentMethod()`. Throws an `OrderCurrencyException` when the row is found and its order cannot be read. |
| `getPaymentMethod(int $orderId = 0, int $methodId = 0): ?object` | **READ ONLY.** Your plugin's method only (another plugin's answers `null`), its settings decoded. By id: that method in any state, trashed included. By order alone: the order's chosen method, while the order records your plugin. Never a fallback or a sibling method. |
| `ownMethods(bool $publishedOnly = true): array` | **READ ONLY.** Your plugin's methods only, keyed by id in ascending order. |
| `orderBalance()`, `amountToCollect()`, `bookedRefundable()`, `refundableNow()`, `refundableRemainder()`, `refundFormMaximum()`, `refundStartRefusal()`, `countReferenceHolders()`, `refundTypeFor()` | **READ ONLY.** Money or a value. `orderBalance()` is signed and never clamped; `amountToCollect()` is clamped at zero. `orderBalance()` throws an `InvalidArgumentException` for an order id under 1. `orderBalance()`, `bookedRefundable()` and `refundableNow()` throw an `OrderCurrencyException` for an order that does not exist or names no currency (`refundableNow()` of an order without an id answers zero). |
| `collectableNow(int $paymentId): Money` (final) | **READ ONLY.** What one of your open payments (pending or authorized) may still collect when it is settled: the order's total less what the order holds against it with this row left out, never below zero, in the order's currency. The rule the settle checks under the lock, read without it: ask it before a capture or a charge, never `orderBalance()`. Zero for another gateway's row, a row that is not a payment, or a payment no longer pending or authorized. Throws an `OrderCurrencyException` when the row's order does not exist or names no currency. |
| `renewalReference(Order $order, array $credential, int $attempt): string` (final) | **READ ONLY.** A renewal attempt's reference: `rn-<order>-<16 hexadecimal digits of the credential's SHA-256>-a<attempt>`, the same for the same order, credential (its keys in any order) and attempt, at most 60 characters. An order without an id, an empty credential or an attempt under 1 throws `InvalidArgumentException`. |
| `reportOutcome(int $paymentId, string $reportId): ?array` | **READ ONLY.** The outcome Alfa keeps for one of your provider refund reports, or `null`. It never asks your plugin, so `unbookedProviderRefunds()` may call it. |
| `unbookedProviderRefundsOfPayment(int $paymentId): array` (final) | **READ ONLY.** The core's side of one of your payments' provider refunds, as the core reads them (`refunds`, `reserved`, `unread`). It writes nothing, takes no lock, never calls the provider, and asks your `unbookedProviderRefunds()` once. Another gateway's payment, or a row that is not a payment, answers the empty shape. Called from `unbookedProviderRefunds()` itself, it throws a `LogicException` and the core reads the payment as unread. |
| `findLinkedRow(int $paymentId, string $type, string $reference): ?object` | **READ ONLY.** The refund or chargeback row of a payment that carries exactly this reference, byte for byte. A failed or cancelled row is never returned. |
| `paymentEnvironment(object $payment): ?string` | **READ ONLY.** The set the payment's attempt recorded (`SANDBOX` or `LIVE`), or `null` when none was recorded; then no follow-up action is offered. Throws an `InvalidArgumentException` when the recorded value is neither. |
| `renewalsAllowed(int $methodId): bool` (final, public) | **READ ONLY.** Whether the gateway can renew at all (`supportsRecurring()`), the method is published (`MethodState`), and its settings allow it (`methodAllowsRenewals()`). Another gateway's method, a method that is not published, or none, is `false`. A caller that is not a payment plugin asks it with `AlfaPluginHelper::get()->invoke($plugin, 'renewalsAllowed', $methodId)`. |
| `ShipmentsPlugin::costFromZones()` (final, public) | **READ ONLY.** The price, or `null` when this carrier cannot carry the cart (the nearest zone decides alone). The reason is then read with `refusal()`: a key of your carrier's language namespace, or Alfa's own `REFUSAL_NEEDS_PLACE` or `REFUSAL_NEEDS_POSTCODE` for a fact the shopper has not given yet. Alfa words those two (`COM_ALFA_SHIPMENT_NEEDS_PLACE`, `COM_ALFA_SHIPMENT_NEEDS_POSTCODE`): your carrier adds no key for them and passes the refusal on with `setUnavailable($this->refusal())`. Pass the postcode as `''` while the carrier's postcode field is unanswered, and `null` when your carrier reads none. |
| `ShipmentsPlugin::amountToCollect(object $order): Money` | **READ ONLY.** What the courier collects, never negative. See [The amount to collect](./shipment-plugins.md#the-amount-to-collect). |
| `ShipmentsPlugin::getShipment(int $id): ?object`, `getShipmentsByOrder(int $orderId): array` | **READ ONLY**, and not scoped: any carrier's rows. `getShipment()`: one shipment with its method's record on `->params` (`null` there when the shipment names no method, when the method is gone and when it cannot be read; `MethodState::of()` tells which), or `null`. `getShipmentsByOrder()`: every shipment of the order, whatever the carrier. |
| `ShipmentsPlugin::shipmentByReference(string $reference): ?Shipment` | **READ ONLY.** Your own shipment holding the reference a carrier's message names in its tracking number (the number your booking stored with `trackingNumber()`), as the `Shipment` reader, its row loaded as `getShipment()` loads it; `null` when none of yours holds it, or for an empty reference. Only a shipment recorded as your plugin's own answers, even after its method was changed or deleted, never another carrier's with the same number. The reference is matched whole and byte for byte, letter case and trailing spaces included; when several of yours hold it, the newest answers. One read on the tracking number's key, of at most 20 rows, newest first. Move the shipment it gives with `shipmentUpdate()` and `settleAttempt()`, so a message delivered twice moves it once. |
| `ShipmentsPlugin::packageOf(array $products): array` (final, public) | **READ ONLY.** The parcel the products make: widths summed by quantity, height and depth the largest, weight summed by quantity; a virtual line is skipped. |
| `ShipmentsPlugin::refusal(): string` (final, public), `refusalKey(string $reason): string` (final) | **READ ONLY.** `refusal()`: the reason key the last pricing call recorded, for `setUnavailable()`. `refusalKey()`: the reason as a key of your carrier's language namespace. |

### The order and its addresses

| Call | What it guarantees |
|---|---|
| `getOrder(int $orderId): ?Order` | **READ ONLY.** The order as the `Order` reader the events hand over; `null` when the id names nothing. |
| `orderLanguage(Order\|int $order): string` | **READ ONLY.** The order's full language tag; the language of the current request when the order names none. |
| `returnUrl(object $order, array $extra = []): string` | **READ ONLY.** The absolute return address, always https, in the order's language, the same from the site, the administrator, the REST API and the command line. It carries only `&method=`; the rest is yours to add. See [The return address](./payment-plugin-money.md#the-return-address). |
| `webhookUrl(?string $environment = null): string` | **READ ONLY.** The absolute notification address, always https. Throws an `InvalidArgumentException` for an environment other than `sandbox` or `live`. |
| `PaymentsPlugin::getProcessPageUrl()`, `getCompletePageUrl()` (public) | **READ ONLY.** The addresses of the process page and of the completion page. |
| `PaymentsPlugin::authenticatedReturnFor(int $orderId)` (final, public) | **SESSION ONLY.** Points the visitor's session at the order and its mark. Idempotent; reads no table; outside a storefront request it sets nothing; an id below 1 throws an `InvalidArgumentException`. Call it from `onPaymentResponse` once the return is authenticated, for every authentic return whatever its result. |
| `orderFromReturnLink(): ?Order` | **READ ONLY.** The order a browser-return link names when its payment token proves the browser may see it; never proof that a payment was made. |

### The plugin's own log

These come from the `Plugin` class, so every Alfa plugin has them.

| Call | What it guarantees |
|---|---|
| `log(array $data): int` | **ANSWERS.** Inserts a row of your log table (no `id`), or changes one (an existing `id`, only the columns passed); `id_order` is required. The row's id, or 0 when it could not be written; a change answers the `id` it was given. |
| `logForMethod(int $methodId, array $data): int` | **ANSWERS.** A row about a method and no order (`id_order` 0). The row's id, or 0. |
| `loadLogs(int $orderId, int $identifierId = 0, array $filters = [], bool $asArray = true): ?array` | **READ ONLY.** The order's rows, or `null` when the table does not exist. |
| `loadMethodLogs(int $methodId, array $filters = [], int $limit = 0): array` | **WRITE.** The method's own rows only, newest first; empty when there are none or the read failed. Its first call in a request creates or completes your log table when it lacks something, never inside a transaction. |
| `logCategory(): string` | **READ ONLY.** Your plugin's own Joomla Log category (`com_alfa.payments.<element>` for a payment plugin). |
| `getLogTableName(int $prefix = 2): string`, `getLogsSchema(): ?SimpleXMLElement` | **READ ONLY.** Your log table's name; your parsed `logs.xml`, or `null`. For the layout that shows the rows. |

## What an extension never calls

| Call | Use instead |
|---|---|
| `PaymentLedger` (`staffSettle()` apart) and `ShipmentLedger` directly | The base classes' builders and verbs. A direct ledger call names no writer and skips the checks the base classes make. |
| `InventoryService` directly | `ItemWriteService` with the stock figures (`stock`, `inventory_stock`), which the item save hands to the inventory service. |
| `PaymentLedger::bookedRefundable()` | `PaymentsPlugin::bookedRefundable()` |
| `PaymentLedger::amountToCollect()` | `ShipmentsPlugin::amountToCollect()` for a carrier, `PaymentsPlugin::amountToCollect()` for a gateway |
| `PaymentLedger::claimReference()` | `claimPendingAttempt()` or `claimPendingAttemptVerdict()` |
| `PaymentLedger::supersedeAttempt()`, `recordReversal()`, `findLinkedRow()`, `reportOutcome()`, `failRefundAttempt()`, `collectableNow()`, `withLockWait()`, `failCapture()` | The `PaymentsPlugin` methods of the same names |
| `PaymentLedger::recordChargeback()`, `DisputeLedger::for()` and `load()` | `dispute()`: a chargeback is booked by its dispute, at the bank's decision |
| `OrderModel::getItem()` for an order on a staff page | `getOrder()`, the `Order` reader the events hand over. A field the reader lacks is a request to the Alfa Commerce project, not a reason to read the model. |
| `Order::row()` | Not for plugins. `EmailService::orderNumber()` takes the `Order` reader itself. |
| `TaskAttention` | Nothing: it is Alfa's own summary of failed and held tasks, not a way to write one. |
| `Tasks::single()`, `Runner::enqueue()`, `BackgroundWork::core()` | `BackgroundWork::of($this)` for background work of your own. The others are Alfa's own writes of its own work, marked `@internal`. |

## Hooks a gateway or carrier overrides

| Hook | Its shape | When Alfa calls it |
|---|---|---|
| `PaymentsPlugin::unbookedProviderRefunds(int $paymentId): array` (public) | The refunds your provider reported that the books do not hold, oldest first, one entry per refund: `reportId`, `id`, `amount` (`Money` or `null`), `providerAmount`, `providerCurrency`, `reportedOn`, `status`. The same signature in every gateway, with no default parameters. | Alfa asks the gateway of each payment row of an order when it decides `refundStartRefusal()` and `refundableNow()`, and for the order screen's notice. See [Telling Alfa about refunds it does not hold](./payment-plugin-money.md#telling-alfa-about-refunds-it-does-not-hold). |
| `PaymentsPlugin::methodAllowsRenewals(array $params): bool` | `false` by default | Read by `renewalsAllowed()` |
| `PaymentsPlugin::supportsPayAgain(): bool` (public) | `false` by default. `true` only when your `onOrderProcessView` opens a new attempt for an existing order that still owes money. See [Paying an order again](./payment-plugins.md#paying-an-order-again). | Whenever Pay now or the payment link is offered or used (`PayAgain::verdict()`): the order's confirmation page, the order's page in the customer's account, the order e-mail, the order screen, the link itself and the process page |
| `PaymentsPlugin::supportsRecurring(): bool`, `supportsOperatorPlacement(): bool` (public) | `false` by default. `supportsRecurring()` answering `true` commits the gateway to `onPaymentStoreReference` and `onPaymentChargeReference` (and, to be asked about an unknown outcome, `onPaymentChargeQuery`). | Before a stored credential is charged, and before staff may place an order with the method |
| `ShipmentsPlugin::parcelRefusal(array $lines, array $limits): ?string` (public) | A refusal language key, or `null` when the carrier can physically take the cart. The default judges the carrier's configured maxima: the weight summed, each dimension per single unit, an unset maximum none. An override may call `parent::parcelRefusal()` first to keep the merchant's maxima. | By `costFromZones()`, before any price is read |
| `onCartView($event)`, `onItemView($event)` (abstract) | `void`. Each draws through a place of the event (`paymentMethods()` for a gateway, `shipmentMethods()` for a carrier, then `setLayout(...)->setData([...])`), and with nothing to add draws nothing; on an item page Alfa draws the method itself and your layout adds only what is yours below it. | When the cart is drawn, for each method it offers, and when an item page is drawn, for each method offered for the item that is set to show on the item page |
| `PaymentsPlugin::onOrderProcessView($event)`, `onOrderCompleteView($event)` (abstract) | `void` | The process page (send the shopper to the provider, or show progress), the completion page and the order's page in the customer's account |
| `ShipmentsPlugin::onCalculateShippingCost(CalculateShippingCostEvent $event)` (abstract) | `void`. The answer is set on the event: `setShippingCost()` or `setShippingAmounts()`, or `setUnavailable($reasonKey)` with a key from `refusalKey()` or `$this->refusal()`. | On the storefront, for every method the checkout would list, many times a page (every listing, every change of a delivery field); in the order builder, which lists the carriers without asking them, for the chosen one only. At placement, and when the cart's totals are worked out with the method chosen. `$event->getMethod()->isSelected()` is `true` only for the chosen one. Keep the handler free of side effects (no booking, no provider write, no row written), quick and repeatable: the same cart and destination give the same answer. |
| `onGetActions($event)`, `onExecuteAction($event)`, `onAdminOrderDelete($event)` on both base classes | `void`. By default: no buttons; "Unknown action" set as the event's error; the deletion allowed. `onAdminOrderDelete()` vetoes with `$event->setError($reason)`, or with `$event->setResult(false)` when it gives no reason. | The order screen's action buttons and their clicks; before an order is deleted, once core has found no record that keeps it (see [Deleting an order, or cancelling it](../services/orders.md#deleting-an-order-or-cancelling-it)) |
| `PaymentsPlugin::onAdminPaymentCancel($event)` | `void`. By default the change is allowed. It vetoes with `$event->setError($reason)`, or with `$event->setResult(false)` when it gives no reason; `$event->setNotice($sentence)` allows and tells staff the sentence. | Before staff, or a REST client, delete one payment, set it to **Cancelled** or **Failed**, or move it to another payment method by hand (see [onAdminPaymentCancel](./payment-plugin-events.md#onadminpaymentcancel)) |
| `ShipmentsPlugin::onAdminShipmentCancel($event)` | `void`. By default the change is allowed. It vetoes with `$event->setError($reason)`, or with `$event->setResult(false)` when it gives no reason. | Before staff, or a REST client, delete one shipment, set it to **Cancelled** or move it to another shipping method (see [onAdminShipmentCancel](./shipment-plugin-events.md#onadminshipmentcancel)) |
| The other events addressed to your plugin alone: a gateway's `onCartViewAssets`, `onOrderBeforePlace`, `onOrderAfterPlace`, `onPaymentResponse`, `onPaymentWebhook`, `onPaymentCheckup`, `onPaymentStoreReference`, `onPaymentChargeReference`, `onPaymentChargeQuery`, `onAlfaDisputeRefresh`, `onAlfaDisputeAccept` and `onClearData`; a carrier's `onCartViewAssets`, `onOrderBeforePlace`, `onOrderAfterPlace`, `onShipmentResponse`, `onShipmentWebhook` and `onClearData`; for either, as for any plugin of an `alfa` group, `onAlfaDeclareWork`, `onAlfaRunTask`, `onAlfaRunJob` and `onAlfaWorkSettled` for its background work (`BackgroundWork`) | `void`, answered through the event. Each is handled by your public method of the event's name. | Each when its moment comes, addressed to your plugin alone. Alfa itself raises neither reference event: an extension's billing engine does. See [How events reach a plugin](../events/how-events-reach-a-plugin.md#addressed-to-one-plugin-targeted). |
