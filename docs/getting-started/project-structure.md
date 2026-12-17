---
sidebar_position: 3
title: Project Structure
description: How the Alfa Commerce repository is laid out, with its namespaces and the files worth knowing.
---

# Project Structure

<AlfaVersion verified="3.0.0" />

How the Alfa Commerce repository is organised. Read it before contributing or writing an extension.

## Directory overview

```
Alfa-Commerce/
├── administrator/              # The administrator side, and most of the shop's logic
│   ├── src/
│   │   ├── Extension/          # Component bootstrap (AlfaComponent.php)
│   │   ├── Controller/         # Administrator controllers
│   │   ├── Model/              # Administrator models
│   │   ├── View/               # Administrator views
│   │   ├── Table/              # Database table classes
│   │   ├── Field/  Rule/  Filter/   # Form field types, validation rules, input filters
│   │   ├── Button/             # The featured star of the Items, Categories and Manufacturers lists
│   │   ├── Service/            # The shop's services (orders, documents, stock, prices, search, tasks, stored results, ...)
│   │   ├── Helper/             # Smaller shared helpers
│   │   ├── Event/              # Event classes, in one folder per area
│   │   ├── Plugin/             # Base classes for plugins, and AlfaPluginHelper
│   │   ├── Background/         # BackgroundWork: how a plugin declares and asks for background work of its own
│   │   ├── Panel/  Card/  Setup/  Toolbar/  Menu/   # What plugins add to: panels, Dashboard cards and tiles, setup checks, toolbar, menu
│   │   ├── Dispatcher/         # Request dispatcher
│   │   └── Provider/           # Interfaces a plugin implements to provide document types or stock rules
│   ├── forms/                  # XML form definitions
│   ├── tmpl/                   # Administrator templates
│   ├── layouts/                # Reusable layouts
│   ├── sql/
│   │   ├── install.mysql.utf8.sql   # The complete schema
│   │   └── updates/mysql/           # One file per release that changes the schema (<version>.sql)
│   ├── tours/                  # Guided tours (JSON)
│   ├── languages/en-GB/        # com_alfa.ini, com_alfa.sys.ini, com_alfa.tours.ini
│   ├── services/provider.php   # Registers the component with Joomla
│   ├── menu.xml                # The administrator menu
│   ├── config.xml              # The Options form
│   └── access.xml              # Permissions
│
├── site/                       # The storefront
│   ├── src/
│   │   ├── Controller/  Model/  View/
│   │   ├── Service/            # Cart, CartRules, Checkout, Pricing, Shipping, Order, Place, ...
│   │   ├── Helper/  Field/  Pagination/  Dispatcher/
│   ├── forms/  tmpl/  layouts/
│   └── languages/en-GB/        # com_alfa.ini
│
├── api/                        # The REST API
│   └── src/                    # Controller/  Model/  View/  Helper/  Dispatcher/
│
├── plugins/                    # Only what ships with core
│   ├── alfa-payments/standard/      # The reference payment plugin
│   ├── alfa-shipments/standard/     # The reference shipping plugin
│   ├── alfa-form-fields/            # text, textarea, tel, choice, country (Text, Textarea, Phone, Choice, Country)
│   ├── alfa-item-fields/choice/     # The reference item field (Choice)
│   ├── webservices/alfa/            # Registers the REST API's routes
│   ├── console/alfa/                # Console commands (alfa:tasks:run, alfa:tasks:prune, alfa:inventory:audit)
│   ├── privacy/alfa/                # Answers Joomla's privacy requests for the shop's data
│   ├── actionlog/alfa/              # Records the staff's work in the shop in Joomla's User Actions Log
│   └── system/alfasync/             # Keeps Alfa in step with Joomla (users, languages, tour texts); draws the
│                                    # shortcodes of a text
│
├── modules/
│   ├── mod_alfa_cart/          # Cart
│   ├── mod_alfa_search/        # Search
│   ├── mod_alfa_filters/       # Filters
│   ├── mod_alfa_catalog/       # Catalog
│   └── mod_easy_articles/      # Joomla articles
│
├── libraries/                  # Seven libraries: libphonenumber and giggsey/locale (phone numbers); dompdf and the
│                               # four it needs (php-font-lib, php-svg-lib, masterminds/html5, sabberworm/php-css-parser)
│
├── media/                      # Installed as media/com_alfa
│   ├── css/  js/               # Each with admin/, site/ and libraries/; a file as x.js, x.min.js, x.min.js.gz,
│   │                           # a library that ships minified as x.min.js, x.min.js.gz
│   ├── images/
│   └── joomla.asset.json       # Joomla's asset registry
│
├── build/media-min/            # build.php makes each style's and script's .min and .min.gz; media-min.lock.json
├── build/integrity/            # sign.php makes and signs a release's list of checksums; README.md says how
├── scripts/                    # Tools for the automated checks
├── tests/                      # Suites by area (api, background, cart, catalog, checkout, content, dashboard,
│                               # disputes, documents, forms, inventory, item, listing, modules, orders, outbound,
│                               # pricing, search, setup), run with PHP on a site; ci/ tests two GitHub workflows
├── alfa.xml                    # The component's manifest
├── script.php                  # Install, update and uninstall script
├── changelog.xml               # The public changelog
├── .php-cs-fixer.php           # Code style configuration
├── phpstan.neon                # Static analysis configuration (with phpstan-baseline.neon)
├── CONTRIBUTING.md  README.md  SECURITY.md  CODE_OF_CONDUCT.md  LICENSE
└── .github/workflows/          # code-quality.yml, security-scan.yml, claude-pr-review.yml
```

Every stylesheet and script of the component, the modules and the plugins is kept in three forms: the source, its
`.min` twin and the `.min.gz`. A library that ships already minified has no source: it is kept as its `.min` and the
`.min.gz`. Only the source is edited; `php build/media-min/build.php` makes the `.min` and the `.min.gz` (for such a
library, the `.min.gz` only). See
[You changed a stylesheet or a script](./contributing.md#you-changed-a-stylesheet-or-a-script). The `build/` folder is
not part of the installable package.

`alfa.xml` is a component manifest, not a Joomla package manifest. It lists the plugins, modules and libraries, and
`script.php` installs them.

There is no uninstall SQL file. Uninstalling keeps the shop's tables and data; see
[Installation](./installation.md#uninstalling).

## Namespaces

Alfa Commerce follows PSR-4 autoloading with Joomla's namespace conventions:

| Part | Namespace |
|---|---|
| Administrator | `Alfa\Component\Alfa\Administrator\{Controller,Model,Service,...}` |
| Site | `Alfa\Component\Alfa\Site\{Controller,Model,Service,...}` |
| API | `Alfa\Component\Alfa\Api\{Controller,Model,View,Helper,Dispatcher}` |
| Payment plugins | `Alfa\Plugin\AlfaPayments\{PluginName}\Extension` |
| Shipping plugins | `Alfa\Plugin\AlfaShipments\{PluginName}\Extension` |
| Form field plugins | `Alfa\Plugin\AlfaFormFields\{PluginName}\Extension` |
| Item field plugins | `Alfa\Plugin\AlfaItemFields\{PluginName}\Extension` |
| System plugin | `Alfa\Plugin\System\Alfasync` |
| Web services plugin | `Alfa\Plugin\WebServices\Alfa` |
| Console plugin | `Alfa\Plugin\Console\Alfa` |
| Modules | `Alfa\Module\AlfaCart`, `Alfa\Module\AlfaSearch`, `Alfa\Module\AlfaFilters`, `Alfa\Module\AlfaItems`, `Alfa\Module\AlfaManufacturers`, `Alfa\Module\AlfaCategories`, `Alfa\Module\AlfaCatalog`, `Easy\Module\EasyArticles` |

## Naming conventions

| Kind | Example |
|---|---|
| Controllers | `ItemController`, `ItemsController` |
| Models | `ItemModel`, `CategoriesModel` |
| Views | `Items\HtmlView`, `Items\JsonapiView` |
| Tables | `ItemTable` |
| Events | `OrderStatusChangeEvent`, `PaymentResponseEvent` |
| Services | `OrderCreator`, `PaymentLedger`, `CartService` |
| Helpers | `OrderHelper`, `OrderTotalHelper` |

## Key files to know

| File or folder | What it is |
|---|---|
| `administrator/src/Extension/AlfaComponent.php` | The component's bootstrap class |
| `administrator/services/provider.php` | Registers the component with Joomla |
| `administrator/src/Plugin/` | The plugin base classes (`PaymentsPlugin`, `ShipmentsPlugin`, `FormFieldsPlugin`, `ItemFieldsPlugin`, `SearchEnginePlugin`, `Plugin`) and `AlfaPluginHelper` |
| `administrator/src/Event/` | Every event class, in 25 folders by area |
| `administrator/src/View/` | One folder per administrator screen: a list and its record, such as `Labels` and `Label` or `Pagesections` and `Pagesection`, and the screens of their own, such as `Priceaudit` (the price check), `Inventoryaudit` (the inventory audit), `Tasks` (the **Background** screen), `Outbound` (the outgoing notifications), `Webhookdeliveries` (a webhook's deliveries) and `Apiroutes` (the API routes) |
| `administrator/src/Service/Order/` | Orders: `OrderCreator`, `Transition`, `PaymentLedger`, `ShipmentLedger` |
| `administrator/src/Service/Catalog/` | The catalogue: who may see what, saving a product (`ItemWriteService`), its labels, sections and shipping methods, the figures of the Items list's Price column (`ItemListPrices`), and how a variable in a text is written and read (`TextTokens`) |
| `administrator/src/Service/Pricing/` | A discount's reach and its products and exclusions (`DiscountReach`, `DiscountUnits`, `DiscountExclusions`), and the price check (`PriceAudit`) |
| `administrator/src/Service/Search/` | Search and its engines, and the shop's own search index (`WordIndex`, `WordMatcher`, `WordIndexProvider`, `WordIndexProjection`) |
| `administrator/src/Service/Stored/` | Stored results: what a shop-wide check last found, kept by its background job (`StoredResult`, `StoredResultJob`) |
| `site/src/Service/Cart/` | The cart (`CartService`) |
| `site/src/Service/Checkout/OrderPlacement.php` | Placing an order |
| `site/src/Service/Pricing/` | The pricing engine |
| `administrator/src/Service/Place/` | Countries and regions: the list the package carries and its files on `cdn.alfacommerce.gr` (`PlaceDataset`), the list applied to the shop's places and a country's regions loaded (`PlaceImport`), and the places customers' addresses hold (`AddressPlaces`). See [Countries and regions](../services/countries-and-regions.md). |
| `administrator/files/places/` | The list of countries the package carries, with their English names, and the manifest that names every file of the list, here and on `cdn.alfacommerce.gr` |
| `site/src/Service/Place/PlaceTree.php` | The tree of places as the shop reads it: a place's chain, its country, its name in each language |
| `site/src/Service/Catalog/` | The storefront's related products, labels (`Labels`), and what a text's variables show: a field's values (`FieldValues`), a product's details (`ProductDetails`), the payment and shipping methods (`ProductMethods`) and the product cards (`ProductCards`) |
| `site/src/Service/Content/TextVariables.php` | Draws the shortcodes of a text with the layouts `site/layouts/tokens/` (see [Shortcodes in texts](../services/shortcodes.md)) |
| `administrator/layouts/`, `site/layouts/` | The component's layouts. Each is rendered as Joomla renders a component's layouts, by its component (`com_alfa`) and its client, so a template overrides it at `html/layouts/com_alfa/<folder>/<name>.php`: the administrator template one of `administrator/layouts` (the Dashboard's cards, the inline editors, the price figures and the action buttons a plugin falls back to among them), the site template one of `site/layouts`, wherever it is drawn (in another component's page or a module too). The order e-mails' layouts are read from the default administrator template: see [Order e-mails](../architecture/order-emails.md#overriding-from-a-template). |
| `administrator/sql/install.mysql.utf8.sql` | The complete database schema |
| `plugins/webservices/alfa/src/Extension/Alfa.php` | The REST API's routes |
