---
sidebar_position: 1
title: Services overview
description: What a service is in Alfa Commerce, the service areas with one line each, and which door an extension uses for each job.
---

# Services overview

<AlfaVersion verified="3.0.0" />

A **service** is a class that does one job of the shop and is the only place that does it: write an order, change
an order's status, record a payment, issue a document, calculate a cart. Screens, the REST API and plugins all end
up in the same service, so the same rules apply whoever asked.

Most services are **core's own**. An extension does not call them. It takes part through a **door**: an event it
handles, a method of the base class it extends, a reader object that Alfa hands it, or one of the few calls
[Calling core](../plugins/calling-core.md) lists. This page lists the service areas and names the door for each.

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first. The words "commit", "ledger" and
"background work" are in the [Glossary](../reference/glossary.md).

## What it does

The services live in two folders:

| Folder | What is in it |
|---|---|
| `administrator/src/Service` | The services that write: orders, payments, shipments, documents, stock, prices, search, background work. |
| `site/src/Service` | The storefront's services: the cart, the checkout, prices, and the readers that plugins receive. |

The column **For extensions?** in the tables below has three answers:

| Answer | What it means |
|---|---|
| **Yes**, with a door | An extension takes part, through the event, base class or class named |
| **Read only** | Alfa hands the extension an object of this area to read. The object has no method that changes anything. |
| **No, core's own** | This manual documents no door into the area. Do not call its classes. |

## When it is used

Use this page when you know what you want to do and need to know where to start. Use the other pages of this
section when you need to understand what a service guarantees, so that your plugin does not work against it.

## The areas under administrator/src/Service

| Area | What it is for | For extensions? | Read more |
|---|---|---|---|
| `Api` | The routes `alfa` plugins add to the REST API (`ApiRouteRegistrar`, `ApiRouteRegistry`) | Yes, through the events `onAlfaBeforeApiRoute` and `onAlfaApiRequest` | [Adding routes to the REST API](../plugins/api-route-plugins.md) |
| `Card` | The cards Alfa itself puts on the store's home screen (`CoreCardProvider`), and how many tiles a row of the Dashboard's attention strip holds (`AttentionColumns`). The tiles of the strip are `AttentionTile` objects, in `administrator/src/Card` | Yes, through the event `onAlfaCollectCards`: a card, or a tile of the attention strip that reads a stored result | [Dashboard cards](../events/notification-and-setup-events.md#dashboard-cards), [Calling core](../plugins/calling-core.md#a-result-of-your-own-and-its-dashboard-tile) |
| `Cart` | Every write to the cart tables (`CartRepository`), whose cart it is and who operates it (`CartSubject`), the cart's lifetime, and the objects that cart events hand to plugins (`Cart/Plugin`) | Read only, plus one builder (the charge a plugin declares in `onCartTotals`) and one call, `OperatorCheckout::authorized()` | [Cart and checkout](./cart-and-checkout.md), [Calling core](../plugins/calling-core.md#the-shops-data) |
| `Catalog` | Who may see which items and categories (`CatalogAccessPolicy`), the notices sent when that changes, the readers of a product's stock and price changes (`CommerceChange`, `PricesState`, `StockPriceList`), the catalogue's revision (`CatalogueRevision`), a product's labels (`ItemLabels`), the shop's sections and a product's own (`PageSectionRecords`, `ItemSections`), the shipping methods a product ships with (`ItemShipments`), the figures of the Items list's Price column (`ItemListPrices`), the accounts the pickers of the administrator find (`AccountSearch`), how a variable in a text is written and read (`TextTokens`), and what a section's **Variables** panel offers (`SectionVariables`) | Yes, through the events `onCatalogVisibilityChanged` and `onAlfaCatalogEntityChanged`, those three readers, `CatalogueRevision::current()` and `ItemListPrices::plan()` | [Item and catalogue events](../events/item-and-catalogue-events.md#keeping-your-own-copy-of-the-catalogue), [Calling core](../plugins/calling-core.md#products-their-stock-and-their-prices), [Labels](./labels.md), [The product page](./product-page.md), [Products in the administrator](./products-admin.md) |
| `Catalog` (saving a product) | The one way a product is saved, by the item screen, the REST API and an extension (`ItemWriteService`) | Yes, `ItemWriteService::create()` or `change()`, then `save()` | [Saving a product](./products.md) |
| `ClearData` | How core calls an extension's Clear Data and records it (`ClearDataExtensions`) | Yes, through the event `onClearData` | [Addressed to one plugin](../events/how-events-reach-a-plugin.md#addressed-to-one-plugin-targeted) |
| `Credit` | Customer credit, as a list of entries that is only added to (`CustomerCreditLedger`) | No, core's own | |
| `Customer` | What the shop keeps about a customer (`CustomerData`), and what goes when an account is deleted or a removal is asked (`AccountDeletion`, `UnusedGuestDetails`) | No, core's own. An extension answers Joomla's privacy events for its own data. | [Privacy](./privacy.md) |
| `Document` | Issuing and voiding sales documents (`DocumentIssuer`), drawing them as a page or a PDF | Yes, through three events. The code does not settle whether an extension may call `DocumentIssuer`. | [Documents](./documents.md) |
| `DocumentTypes` | The list of document types (`DocumentTypeRegistry`) | Yes, through the event `onCollectDocumentTypeProviders` | [Adding a document type](../events/document-events.md#the-provider-contract-adding-a-document-type) |
| `Download` | Download access for bought files: granting, removing and serving it (`Entitlements`), and the store the files are kept in (`Storage`) | Yes, one call: `Storage::root()`, the store's folder, where a plugin keeps files of its own | [Calling core](../plugins/calling-core.md#installing-an-extension-and-keeping-its-files) |
| `Inventory` | Stock. `InventoryService` is the only writer of stock. | Yes, through the stock events and a stock allocation provider | [Stock](./stock.md), [Stock events](../events/stock-events.md) |
| `ItemFields` | Turns an item field or value id into its display name (`ItemFieldDisplayResolver`) | No, core's own | |
| `Log` | Every log category Alfa writes to, registered in one place (`AlfaLog`) | No, core's own. A payment or shipping plugin logs through its base class. | [Payment plugins: Logging](../plugins/payment-plugins.md#logging) |
| `Maintenance` | "Clear everything" and "Reset to default" (`FactoryReset`, `ResetToDefault`) | No, core's own. Your data is cleared through `onClearData`. | |
| `Media` | Making the gallery thumbnails again (`ThumbnailRecreation`), and fetching the images a write gives by their address (`MediaFetch`, `MediaUrls`) | Yes, `MediaFetch` and `MediaUrls` | [Media plugins](../plugins/media-plugins.md), [Calling core](../plugins/calling-core.md#products-their-stock-and-their-prices) |
| `Order` | Writing orders (`OrderCreator`), changing their status (`Transition`), the two ledgers, the status e-mails | Yes, through the payment and shipping base classes, the order events, and the calls listed on Calling core | [Orders](./orders.md), [Payments and shipments](./payments-and-shipments.md), [Calling core](../plugins/calling-core.md#orders-payments-and-statuses) |
| `Outbound` | Telling other systems of the shop's changes: what each consumer is owed (`OutboundFeed`), the consumers (`OutboundConsumers`), the delivery (`OutboundDelivery`) and the check of an outside address (`OutboundAddressGuard`) | Yes, as a consumer plugin through the events `onAlfaOutboundTopics` and `onAlfaOutboundDeliver`, and the calls `OutboundFeed`, `OutboundConsumers::ofPlugin()` and `OutboundAddressGuard` | [Outgoing notifications](../api/notifications.md), [Calling core](../plugins/calling-core.md#outgoing-changes-and-background-work) |
| `Place` | The countries and regions list applied to the shop's places (`PlaceImport`, `PlaceDataset`), the rows an earlier installation wrote (`EarlierSeed`), and the places customers' addresses hold (`AddressPlaces`) | No, core's own | [Countries and regions](./countries-and-regions.md) |
| `PriceIndexSyncService.php` | Builds and maintains the stored prices (the price index). `PriceIndexWorkPolicy.php` decides whether a change's price work runs in its request or in the background, and `PriceIndexSyncOutcome.php` says what one sync did | Yes, through the event `onAlfaPricesChanged` | [Pricing](./pricing.md), [Item and catalogue events](../events/item-and-catalogue-events.md#onalfapriceschanged) |
| `Pricing` | The products a discount names and leaves out (`DiscountUnits`, `DiscountExclusions`), what a rule reaches (`RuleReach`) and its reach check (`DiscountReach`), the period a rule applies in (`RulePeriod`), and the price check (`PriceAudit`) | No, core's own | [Discount rules and taxes](./discounts.md), [The price check](./price-check.md) |
| `Projection` | Sends an item change to everything that stores data derived from the item (`ProjectionManager`) | Yes, through the event `onCollectCatalogProjections` | [Search engine plugins](../plugins/search-plugins.md#oncollectcatalogprojections) |
| `RecordChange.php` | Says that records of the shop changed without Joomla's own save, once the change is final | Yes, through the event `onAlfaRecordsChanged` | [Item and catalogue events](../events/item-and-catalogue-events.md#onalfarecordschanged) |
| `Search` | Catalogue search, which search engine serves it (`CatalogSearchService`, `SearchEngineRegistry`), and the shop's own search index, which answers when no engine does (`WordIndex`, `WordIndexProvider`) | Yes, as a search engine plugin | [Search engine plugins](../plugins/search-plugins.md) |
| `Setup` | The component's own setup checks and the steps of an installation | Yes, through the event `onAlfaCollectSetupChecks`, and `AlfaInstallerGate` for an extension's installer | [Setup checks](../events/notification-and-setup-events.md#setup-checks), [The installer gate](../plugins/overview.md#the-installer-gate) |
| `Stats` | The figures behind core's dashboard cards (`DashboardStatsService`), and the Dashboard's figures, kept as a stored result (`DashboardFigures`, `DashboardFiguresStore`) | No, core's own | |
| `StockAlert` | The customers' requests to be told when a product is back in stock (`StockAlerts`), and whether the customer who asked can buy it now (`BuyableUnit`) | No, core's own | [Back-in-stock alerts](./stock-alerts.md) |
| `Stored` | Stored results: what a shop-wide check last found, computed by its background job a step at a time and kept, the only thing its page, its Dashboard tile and its bell read (`StoredResult`, `StoredResultJob`). Core keeps the price check, the stock check, the setup checklist, the orders reconciliation and the Dashboard figures so | Yes: a plugin extends `StoredResult` for a result of its own, which a tile of its own reads | [Calling core](../plugins/calling-core.md#a-result-of-your-own-and-its-dashboard-tile) |
| `Task` | [Background work](../reference/glossary.md#background-work): what a change owes after its save is final, and long work done a part at a time (`Tasks`, `Runner`) | Yes, for a plugin of an `alfa` group: it declares tasks and jobs of its own and asks for them through `BackgroundWork` (in `administrator/src/Background`) | [Background work](../architecture/background-work.md), [Background work of a plugin](../plugins/background-work-plugins.md) |
| `Tools` | The component's own tools on the Tools screen (`CoreToolProvider`) | Yes, through the events `onGetToolActions` and `onExecuteToolAction` | [Other things a plugin can add](../plugins/admin-screen-plugins.md#other-things-a-plugin-can-add) |
| `ValuePool` | The values a rule builder offers for one field | No, core's own | |

## The areas under site/src/Service

| Area | What it is for | For extensions? | Read more |
|---|---|---|---|
| `Cart` | What an application may ask of a cart (`CartService`), its totals, and the cart as a plugin reads it (`Cart`, `CartLine`) | Read only in events. A module may call `CartService`. | [Cart and checkout](./cart-and-checkout.md) |
| `CartRules` | Works out which cart rules and coupons apply to a cart (`CartRulesEngine`) | No, core's own | [Cart and checkout](./cart-and-checkout.md#cart-rules) |
| `Catalog` | The related products a visitor sees on a product's page (`RelatedProducts`), and what a text's shortcodes show: a field's values (`FieldValues`), a product's details (`ProductDetails`) and the payment and shipping methods (`ProductMethods`) | No, core's own | [Shortcodes in texts](./shortcodes.md) |
| `Content` | Draws the shortcodes of a text (`TextVariables`), for the system plugin that answers Joomla's `onContentPrepare` | No, core's own. A text gets them by running Joomla's content plugins. | [Shortcodes in texts](./shortcodes.md) |
| `Checkout` | Placing an order from a cart (`OrderPlacement`) | No, core's own. A plugin takes part through the placement events. | [Cart and checkout](./cart-and-checkout.md#placing-an-order) |
| `Data` | One reader for the data a plugin keeps on a payment or shipment row (`PluginPayload`) | Read only | [Shipping plugins: Facts of your own on a parcel](../plugins/shipment-plugins.md#facts-of-your-own-on-a-parcel) |
| `Facet` | Sorts item field values into the groups a filter shows (`FacetGroupResolver`) | Yes, through an item field plugin's event `onItemFieldValueFacetGroups` | [Item field plugins](../plugins/item-field-plugin-events.md#onitemfieldvaluefacetgroups) |
| `FieldState` | The state a page builds once for fields that depend on each other (`StateBag`) | No, core's own | |
| `Head` | What a product's and a category's page tell search engines and shared links (`PageHead`) | No, core's own. A share tag your extension writes stays as it is. | [The product page](./product-page.md#search-engines-and-shared-links) |
| `Order` | The order, the payment and the shipment as a plugin reads them (`Order`, `Payment`, `Shipment`) | Read only | [Orders](./orders.md#the-order-reader) |
| `Place` | The tree of countries, regions and towns (`PlaceTree`): each question reads the chain of the places it asks about, one read per level, and keeps it for the request; `offered()` gives the places the storefront offers. `PlaceTree::countryOf()` gives the country of any place with its ISO codes, since a place inside a country carries no codes of its own; `name()`, `names()` and `label()` give names in the request's language; `PlaceTree::forget()` makes the next question read the tree again, for a process that prices in a loop. | Yes: `PlaceTree::countryOf()`, `name()`, `names()` and `label()` | [Calling core](../plugins/calling-core.md#the-shops-data) |
| `Pricing` | Price calculation, and the `Money` object every amount is handed over as | Read only: plugins receive and pass `Money` | [Pricing](./pricing.md) |
| `Router.php` | The storefront's address routing | No, core's own | |
| `Shipping` | A shipping charge with its tax (`ShippingCharge`), and which tax rules a charge carries | No, core's own. A shipping plugin answers the price in `onCalculateShippingCost`. | [Shipping plugins](../plugins/shipment-plugin-events.md#oncalculateshippingcost) |
| `ShowOn` | Decides on the server whether a conditional field is shown | No, core's own | |
| `Summary` | One labelled line of a money summary (`SummaryRow`) | No, core's own | |
| `Variant` | Finds the combination that matches a shopper's choice of field values (`CombinationResolver`) | No, core's own | |

## Which door do I use

| I want to | Use | Read |
|---|---|---|
| Record a payment, settle it, or refund it | The payment base class (`PaymentsPlugin`). Never the ledger itself. | [Payments and shipments](./payments-and-shipments.md) |
| Record a parcel, its tracking number or its status | The shipping base class (`ShipmentsPlugin`) | [Payments and shipments](./payments-and-shipments.md) |
| React to a new order | The event `onAlfaOrderPlaced` | [Order and cart events](../events/order-and-cart-events.md#onalfaorderplaced) |
| React to a status change | The event `onOrderStatusChange` | [Order and cart events](../events/order-and-cart-events.md#onorderstatuschange) |
| Refuse an order before it is placed | The event `onOrderPlaceValidate` | [Order and cart events](../events/order-and-cart-events.md#onorderplacevalidate) |
| Add a charge to the cart | The event `onCartTotals` and its builder | [Order and cart events](../events/order-and-cart-events.md#oncarttotals) |
| Read the cart in a module | `CartService::ambient()->counts()` for how much it holds; `openCheckout()` and its `settleMoney()` for the lines and the totals | [Cart and checkout](./cart-and-checkout.md#reading-the-cart-in-a-module) |
| Move an order to another status | From a payment plugin: `orderTransition()`. From a feature plugin: `Transition`, which no shipped plugin calls. For a shipping plugin the code does not settle it. | [Orders](./orders.md#transition) |
| Create an order without a cart | `OrderCreator::create()`. The code expects a plugin as a caller, and no shipped extension calls it. Read the limits first. | [Orders](./orders.md#who-may-call-it) |
| Read an order's lines, addresses, payments and parcels | The `Order` reader an event hands you | [Orders](./orders.md#the-order-reader) |
| Follow or refuse a stock movement | The stock events | [Stock events](../events/stock-events.md) |
| Change or refuse a document before it is issued | The event `onDocumentBeforeIssue` | [Document events](../events/document-events.md#ondocumentbeforeissue) |
| Add a document type | A document type provider | [Document events](../events/document-events.md#the-provider-contract-adding-a-document-type) |
| Tell staff about something that needs them | `NotificationHelper::push()` | [Notifications](./notifications.md) |
| Keep my own copy of prices or of the catalogue | `onAlfaPricesChanged`, or a projection | [Item and catalogue events](../events/item-and-catalogue-events.md#keeping-your-own-copy-of-the-catalogue) |
| Do work of my own in the background, or every so often | From a plugin of an `alfa` group: the tasks and jobs it declares in `onAlfaDeclareWork`, asked for through `BackgroundWork::of($this)` | [Background work of a plugin](../plugins/background-work-plugins.md) |

## What you must provide

Nothing for this page. Each door names what it needs on the page it links to.

## What happens next

When you go through a door, the service behind it does its checks, saves, and tells the other plugins. That is what
makes two plugins from two authors work on one order without knowing about each other.

## What can go wrong

| What you do | What happens |
|---|---|
| Write to an Alfa table yourself (`#__alfa_orders`, `#__alfa_order_payments`, `#__alfa_order_shipments`, the stock tables) | None of the service's checks run, nothing is written to the order's History, no event is announced and no follow-up work is recorded. The totals, the stock and the documents can stop agreeing with each other. |
| Call a class marked "No, core's own" | It may work today. Its methods can change in any release without a note in this manual. |
| Call a ledger from a payment or shipping plugin instead of the base class | The row does not record your plugin as its [plugin of record](../plugins/overview.md#the-plugin-of-record), so your later changes to it are refused. |

## Not documented yet

- The areas marked "No, core's own" have no page. The table gives each one line only, taken from the comment at
  the top of the area's main class.
- The task engine and the REST API have pages of their own outside this section.
- Customer credit, download access and the dashboard figures: whether an extension may read them, and how.
