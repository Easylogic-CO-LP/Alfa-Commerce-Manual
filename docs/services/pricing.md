---
sidebar_position: 6
title: Pricing
description: How Alfa Commerce works out a price, the price rows staff type, which pricing classes an extension or a template may use, what the price data looks like, the products list's Price column, how the stored price index is kept, and how a shipping charge is taxed.
---

# Pricing

<AlfaVersion verified="3.0.0" />

Every price a shopper sees comes from one place: the pricing engine in `site/src/Service/Pricing`. This page explains
the order in which a price is worked out, the price rows staff type, the classes you may use from an extension or a
template, the shape of the price data, the products list's Price column, the stored prices that lists and filters read
(the **price index**), and the tax of a shipping charge. The discount rules and the taxes themselves, their screens and
each part of their scope, are on [Discount rules and taxes](./discounts.md); the check of the catalogue's prices is on
[The price check](./price-check.md).

The words **price index**, **user group**, **place** and **combination** are explained in the
[glossary](../reference/glossary.md#catalogue-and-prices).

## What it does

The engine takes an item, a quantity and a description of the visitor, and returns one result that holds every
figure of the line: the price before discounts, the discounts, the tax of each rate, and what the customer pays.

Not every class in the folder is meant to be called. This table says which is which.

| Class | What it is | Who it is for |
|---|---|---|
| `PriceCalculator` | The one entry that works out a price | Core calls it. The code does not say whether an extension may. See [Asking for a price](#asking-for-a-price-pricecalculator). |
| `PriceContext` | Who the price is for: currency, customer, user groups, place | Extensions may build one. A shipped module does (`mod_alfa_catalog`). |
| `PricingIntent` | Which quantities a list of items is priced at | Core's cart passes one to the site items model. The code does not say whether an extension may. |
| `PriceResult` | The answer: every figure of one line | Extensions and templates read it. Never build one. |
| `Money`, `Currency` | An amount in a currency, and the currency | Extensions and templates use them freely. The shipped payment plugin does. |
| `PriceSettings`, `PriceSettingsBuilder` (`site/src/Helper`) | Which figures a price block shows | Templates and extensions |
| `PriceUnits` (`site/src/Helper`) | The per unit figures of a result, as text | Templates |
| `PriceIndexSyncService` (`administrator/src/Service`) | Writes the stored price index | Core's own writer. See [The stored price index](#the-stored-price-index). |
| `PriceIndexWorkPolicy` (`administrator/src/Service`) | How much price work a request does, and what it leaves to the background | Core's own. See [How much a request writes](#how-much-a-request-writes). |
| `ItemListPrices`, `ItemPriceFigure`, `PriceWindow` (`administrator/src/Service/Catalog`) | The products list's Price column and its price window | Core's own; `ItemListPrices::plan()` is marked read only. See [The products list's Price column](#the-products-lists-price-column). |
| `PriceComputationEngine`, `PriceDataLoader`, `TaxChain`, `ExactAmount`, `ExactMoney`, `StoredDecimal`, `PublishedDecimal`, `PriceBreakdown`, `PriceReference`, `ChargeableQuantity` and the other classes of the folder | The inside of the engine | Core's own. They are described here only so that you understand the result. Do not call them. |
| `ExplicitPriceInstruction`, `CustomPriceCommand` | A price that staff agreed for one line of a customer's cart | Core's own. Do not build one. |

All the classes of the engine live in the namespace `Alfa\Component\Alfa\Site\Service\Pricing`.

## When it is used

| Where | What happens |
|---|---|
| An item page, a cart line, the checkout | The price is worked out live by `PriceCalculator`, for the visitor and the quantity at hand |
| A list of items | The prices shown on the cards are worked out live too, for all the items of the page in one pass |
| A price filter, an "on sale", saving or discount filter, a list narrowed to a discount rule, a sort by price or by saving | They read the stored price index, which was worked out in advance by the same engine |
| The administrator's products list (**Products**), its **Price** column | Worked out live from the price rows for the page's products, never read from the index. See [The products list's Price column](#the-products-lists-price-column). |
| The REST API's catalogue | It publishes the result's data, as `PriceResult::toArray()` gives it, with the unit figures stated exactly (see [The price data](#the-price-data-toarray)) |
| An item field plugin | It adds its own lines to the price of a configured item. See [How an item field changes a price](#how-an-item-field-changes-a-price). |

## How a price is worked out

### The order

```mermaid
flowchart TD
    A["Step 1: the price row is chosen for the quantity and the customer"] ==> B["Step 2: the line is stated exactly, unit times quantity, or a sale price"]
    B ==> C["Step 3: discounts that apply before tax are taken"]
    C ==> D["Step 4: the taxes are charged, one rate after the other"]
    D ==> E["Step 5: the amount is rounded once, at the decimals of the currency"]
    E ==> F["Step 6: discounts that apply after tax are taken"]
    F ==> G["Step 7: the net amount and each tax are worked back out of the final amount"]
    G ==> H["The result, a PriceResult"]
```

Each step in plain words:

1. **The price row.** An item can have several price rows: for a quantity range, for one customer, for a customer
   group, with or without publish dates. One row wins (see [Which price row is used](#which-price-row-is-used)). A
   row's price and sale price are stored exactly as typed, to eight decimals: a price that is not a number, has more
   than eight decimals or more than sixteen digits before the point is refused, and the save names the row (the
   product's prices) or the combination (the combinations grid) and what was typed. How staff type the rows is in
   [The price rows of a product](#the-price-rows-of-a-product).
2. **The line.** The row's unit price is multiplied by the quantity before anything is rounded. If the row carries a
   sale price (`override_value`), the sale replaces every regular discount of step 3 and step 6.
3. **Discounts before tax** are taken from that exact amount.
4. **The taxes** are charged in order. Each rate charges on what the rate before it left.
5. **One rounding.** Only now is the amount rounded to the currency's decimals. This rounded amount with tax is the
   figure everything else is derived from: the net amount and the tax of each rate are the split of it.
6. **Discounts after tax** are taken from the amount with tax.
7. **Tax follows the final amount.** When a discount after tax removed something, the net amount and each rate's tax
   are worked back out of the final amount, so the tax shown is the tax on what the customer really pays.

Staff can also set an agreed price for one line of a customer's cart. That is a separate, later stage that only core
uses (`ExplicitPriceInstruction`). With no such instruction it does not run.

### Which price row is used

Rows are first filtered by currency, customer, user group, place and period (publish dates). Among the rows whose
quantity range holds the quantity, the winner is decided in this order (`PriceComputationEngine::selectBaseRow()`):

1. A row for this customer, before a row for a user group, before a general row.
2. Between two group rows, the row of the group nearest to the customer's own group.
3. The narrower quantity range.
4. A row with a period (publish dates) before a row without one.
5. A row with a sale price before a row without one.
6. The lower price.

If no row matches, the item has no price at that quantity. A product shows no price and no add to cart, and cannot be
added to a cart, when no price row applies to the shopper (their currency, place and user group) at the quantity it
opens with or at any larger quantity. In the order builder it is added and waits for a custom price, and over the REST
API it is added only with one. The catalogue API publishes its price as null. A product whose prices begin at a larger
quantity than it opens with shows no price at that quantity, keeps its add to cart, and the cart says from which
quantity it is priced. A product whose prices all end below its minimum quantity shows no price and no add to cart.
The setup checklist names both. Every page, card and the price index price a product at the quantity it opens with,
its minimum quantity; the product page at a larger quantity when the shopper states one.

A price of 0.00 is a price: the product is free. It shows 0,00, or what **Zero price display** prints for a zero (see
[A price of zero and a product with no price](#a-price-of-zero-and-a-product-with-no-price-pricedisplay)), with its
add to cart, is sold at 0 in the cart, the order builder and the REST API, and an order whose total is 0 is placed
with nothing to collect: no payment is asked for, and the order lands in the status the Options name for it, when
they name one (see [The status an order is placed in](./cart-and-checkout.md#the-status-an-order-is-placed-in)).

In the product list a product with no price for the shopper is listed with no price; its page and its card show what
**Products without a price show** says where the price would be: **Call for price**, the default (the language string
`COM_ALFA_PRICE_ON_REQUEST`, which a language override can word the shop's way, or empty to show nothing), or nothing.
The price filters, the "on sale" and "save at least" filters and the price slider's range leave it out, and the filters'
counts beside such a listing count what it lists. A sort by price or by saving, low to high or high to low, lists it
after the products with a price; every other sort lists it as any product. A product priced at 0.00 is listed at 0,00
(printed as **Zero price display** says), kept by a price filter or range from 0, and first in a sort by price from low
to high. The list reads each product at the price of the combination its card opens on (see [The stored price
index](#the-stored-price-index)).

### Which discounts and taxes apply (the scope)

A discount and a tax each have a **scope**. Its parts are, on the product side, categories, manufacturers and
products, and, on the shopper side, places, user groups and customers. A rule applies to a unit of an item (the
item itself, or one of its variants) only when every part matches. One part matches when:

- the rule has no entry for that part, or
- the rule's entry is 0, which means "all" (the products part has no such entry: a rule that names no product takes
  in every product its other parts take in), or
- the rule names a value the item or the visitor has: one of the item's own categories or manufacturers, the item
  itself (for a discount, also one of its variants), the visitor's place or a place above it, one of the visitor's
  groups, the visitor's own account.

The rules are matched through the product's categories, so a product with no category (the product's save requires
one) is reached by none. A rule must also be published and inside its period (its publish dates). The user groups
compared are the visitor's own groups, not the groups that may see the item.

A discount then leaves units out, whatever its parts take in, and an exception always wins:

- **Except: products** leaves out a product it names whole, with every variant, or one variant it names, alone.
- **Except: categories** leaves out a product in one of its categories, also when another category of the product, or
  **Products**, takes it in.
- **Newly added products** can leave out the products that count as new, for the shop's days or the rule's own.
- The product's own **Discount rules** switch set to **Excluded from all rules** takes the product, and every variant
  that follows it, out of every rule. A variant's own switch decides for that variant: **Apply** takes the rules that
  reach it, even while its product is excluded; **Excluded from all rules** takes none.

A discount whose **Products** names one variant reaches that variant alone: not the product's own price and not its
other variants. The engine gives each unit only the rules that take it in (`PriceDataCollection::getUnitDiscountsFor()`),
so the product page, the card, the cart, the price editor's preview and the price index price a variant by one path. A
tax has the products part, whole products only, and none of the exceptions, the new products choice or the switches.
Each part as the forms word it, the switches and the new products are on
[Discount rules and taxes](./discounts.md).

A rule scoped to a place matches a visitor at that place or at any place inside it. A rule for a country reaches its regions and towns. An item's own price row for a
place applies to that place only. So publishing a region inside a country
changes the price row its customers get: a customer whose place is the region pays the region's own price, if the
item has one, otherwise the price for every place, while the country's discounts and taxes still reach them. Add
the region's own price rows, or keep the items' prices for every place.

### When several discounts or taxes apply (the behaviour)

Rules are read in one order, the same for the goods and for the shipping taxes. Rules with no place (or "every
place") keep their ordering, then id, among themselves. Rules scoped to a place come nearest place first (the visitor's own place, then
the region above it, then the country), each place's rules by ordering, then id. The two lists are then merged by
ordering and id. On a shop whose places are all countries, that is simply ordering, then id. A rule's ordering is its
place in the **Discounts** or the **Taxes** list: both lists open sorted by it, top to bottom in the order the rules
apply, under a line that says how that order decides between rules, and a row is dragged, with the list sorted by its
order, to change it. Nothing reorders the rules by itself. Each rule has a **Behavior**:

| Behavior | Value | For discounts | For taxes |
|---|---|---|---|
| **Only this discount**, **Only this tax** | `0` | The rules read before it are dropped and reading stops. This rule applies alone. | This tax applies alone |
| **Combined** | `1` | The combined rules of a stage form one pool. Their percentages are added and taken once from the amount that enters the stage. Their fixed amounts are added to that. | The combined rates are added into one rate, which is charged first |
| **One after another** | `2` | Each rule is taken from what the rule before it left | Each rate charges on the amount plus the tax of the rates before it |

**Only this discount** and **Only this tax** are decided by position, not by size: nothing compares amounts. So the
first tax that reaches a product decides its rate when it is **Only this tax**; to give one product another rate than
its category, a tax that names the product is placed above the category's tax (see
[Discount rules and taxes](./discounts.md#giving-one-product-another-rate)).

A stage is "before tax" or "after tax" (the discount's **Apply before tax**, **Before Tax** or **After Tax**,
`apply_before_tax`). Inside one stage the pool is taken first, then the rules applied one after another.

Two 10 percent discounts on 100.00 show the difference. Combined, they are one 20 percent, and 80.00 is left. One after
another, the first takes 10.00 and the second takes 10 percent of 90.00, and 81.00 is left.

The percent shown beside a saving (on a card, the product page, the cart, the cart module, the catalogue module and an
order line) is the rate the discounts took, measured on the exact price with tax before any
discount and after every discount, before either is rounded (`PriceResult::getSavingsPercent()`). A single 10 percent
rule reads 10%, the two combined above read 20%, the two one after another 19%, and a fixed amount its exact share of
the price: 2.00 off 25.338 reads 7.89%. A sale reads its share of the price it replaces. An order line keeps the
exact figures of one piece and measures its percent on them however it is written or edited (see
[Orders](./orders.md)).

Limits that always hold:

- A percentage is never above 100 and never below 0. A negative discount never becomes a surcharge.
- A fixed discount is **per unit**: it is multiplied by the quantity.
- A stage never takes more than the amount that entered it, so a price never goes below zero.

### Rounding and precision

These rules are the code's own (`PriceComputationEngine::compute()`, `Money`, `TaxChain`):

- A unit price is a decimal of at most **eight** places. It is read as text and never held as a floating point
  number.
- Inside the line nothing is rounded. The unit times the quantity, every discount and every tax are carried exactly.
- The line is rounded **once**, when it becomes money: half away from zero, at the currency's number of decimals.
- The net amount and each rate's tax are the split of that one rounded amount, so net plus tax always equals the
  amount with tax, to the last minor unit.

The code's own example: a net unit of 9.95161290 at 24 percent, quantity 3. The exact amount with tax is
37.019999988, which is 37.02. The net is 29.85 and the tax 7.17. Rounding the unit first would have charged 7.16.

A currency's number of decimals is its `decimal_place`, chosen by the shop owner, from 0 to 8
(`Currency::SCALE_MIN`, `Currency::SCALE_MAX`). A currency with no decimals is valid.

### A worked example

An item with a net unit price of 10.00, quantity 3, one discount of 10 percent that applies before tax, one tax of
24 percent, a currency with two decimals.

| Step | Calculation | Figure |
|---|---|---|
| The line | 10.00 times 3 | 30.00 |
| Discount before tax | 10 percent of 30.00 is 3.00 | 27.00 left |
| Tax | 27.00 times 1.24 | 33.48 with tax |
| Rounding | 33.48 has two decimals already | 33.48 |
| Split | 33.48 divided by 1.24 | 27.00 net, 6.48 tax |
| Price before discounts | 30.00 net, 37.20 with tax | shown struck through |

The result then gives:

| Method | Value |
|---|---|
| `getBaseTotal()` | 30.00 |
| `getSubtotal()` | 27.00 |
| `getTaxTotal()` | 6.48 |
| `getTotal()` | 33.48 |
| `getBaseTotalWithTax()` | 37.20 |
| `getSavingsTotalWithoutTax()` | 3.00 |
| `getSavingsTotalWithTax()` | 3.72 |

## The price rows of a product

A product's prices are its price rows. One editor draws them in three places: the product form, tab **Pricing &
Combinations**, under **Prices**; a variant's Studio, tab **Pricing**; and the products list's price window (see
[The price window](#the-price-window)). A row has its **Amount** (**Price**, **Final price**, **After discounts** and
**Custom discount**), its **Conditions** (**Quantity**, from and to, and **Active**) and what it **Applies to**
(**Currency**, **Country**, **User group** and **User**, each **Any** for all of them). Which row applies to a shopper
is decided as [Which price row is used](#which-price-row-is-used) says. A row's controls (its inputs and selects, every
cycle button, the segments of **Custom discount** and the calendars) stand at one height, the small Joomla control's,
and so do the controls of a variant's price cell in the variants grid.

**Price** is the price without tax, the figure stored. **Final price** is the same price with the row's own taxes:
typing it works the price back out, and it is never stored. A product not saved yet offers it once its default
category is chosen, since its taxes depend on its categories: until then the field says "Choose the item's default
category first: its price with tax depends on the taxes of its categories and manufacturer. Until then, enter the price
without tax." A variant's rows also choose **Set**, a price of the variant's own, or **Adjust**, a change of the
product's price (see [Not documented yet](#not-documented-yet)).

**Options** > **General** > **Pricing** > **Price adjustments apply to** chooses the base of a fixed-amount price
change: **Final (gross) price** (the default) or **Net (pre-tax) price**. With a 24% tax, +5 on the net price adds 6.20
to what the customer pays, and +5 on the final price adds 5. A new variant adjustment or product option starts with
this base in the product's editor and keeps the base it is saved with, so a change of the setting changes no saved
price and no stored price: its save rewrites nothing, and **Reset to default** asks for no rebuild. A price change with
no base of its own follows the setting at once, priced when it is asked: an option written through the REST API
without `apply_on`, or an extension's price change that names none.

### The period

**Active from** and **Active until** are Joomla calendars. A date is typed and shown in the signed-in operator's time
zone (their own time zone setting, else the site's) and in the date order of their administrator language, and it is
stored in UTC, which is what the engine and the price index compare. The publish dates of products, categories,
discounts and taxes are the same calendars. A save refuses a period whose end is not after its start, naming the row:
"Price row 2: the end of the period must be after its start." A period with one end, or none, is accepted. The REST
API reads and writes the dates in UTC; see [Catalogue](../api/catalogue.md).

### A sale: Custom discount

**Custom discount** gives the row a sale, which replaces every discount rule of the unit (step 2 of
[The order](#the-order)). Its three choices are **Off**, normal pricing; **Price**, the sale is a price without tax and
the taxes are added on top; and **Final price**, the customer pays exactly the sale and the tax is carved out of it.

Under **Price** or **Final price** the sale is one line: the **Amount** or **Percent** button, the input it names right
after it, then the other figure as text. With **Amount** the figure is the share the sale takes off the price it
replaces ("= 26.98%"); with **Percent** it is the amount that share gives ("= 12.34"), the price less the share, at
the decimals of the row's currency. The share is of the price without tax under **Price**, and of the price with the
row's taxes under **Final price**; the figure's tip and the percent input's name say which price ("Percent off 16.90").
The figure turns orange when the sale takes more than half of that price, or is above it. Only the amount is posted
and stored: while **Percent** is chosen the line says "The amount is what is stored: a later change of the base price
does not move this sale.", so a later change of the price keeps the sale's amount, and the percent shown follows the
new price. The button keeps one width for both words, so the input after it stays in place.

A sale above the price under **Price** is refused on save: "Price row 1: the sale price 20 is above the price 10. A
custom discount on the price must be below it." A sale equal to the price is accepted. A sale under **Final price** is
not compared on save, since the price with tax depends on the row's own dimensions; the price check lists one above
the price with tax (see [The price check](./price-check.md)).

### The rules a row takes now

Each row says which discount rules apply to it now, under its own currency, country, user group, user and quantity,
each rule by its name, a percentage rule with its rate:

- "Discount rules applied now: ..." when rules apply;
- "The sale replaces the rules ..., which would give 31.20." when the row carries a sale: the rules it replaces and the
  price with them;
- "Excluded from every discount rule." when the product's own **Discount rules** switch, or for a variant's row the
  variant's own switch, takes it out of every rule.

**After discounts** shows what the engine charges for one piece today, at the row's starting quantity and under its
dimensions: the sale when the row carries one, else the price with the rules running now. It shows only while a rule
applies. A variant's rows in its Studio follow the variant's own **Discount rules** switch as it is set on the screen,
before the save, and are worked out again when it changes. A row's figures come from the shop's own engine: two runs
of it under the row's dimensions give the row's coefficients (`AlfapricesField::rowPreview()`), from which the editor
works the figures out as the price is typed.

### The User of a row

A row's **User** is a search, not a list of every account. It offers **Any** and the account the row holds. Typing the
first 2 or more letters of a name, a username or an e-mail ("Type the first 2 or more letters of a name, a username or
an e-mail") lists the accounts whose name, username or e-mail begins with them, by name, at most 100
(`AccountSearch::MIN_TERM`, `AccountSearch::PAGE`, the page size of the REST lists); a search that finds more is
narrowed by typing more. An account deleted since shows as "#45 (deleted)" and stays on the row, so a save that changes
nothing keeps it. A copied row keeps its account. The search answers a user who may create or edit products,
categories, discounts, taxes, cart rules, payment methods, shipping methods or form fields; the users fields of those
records (**Allowed users** on a discount or a tax) search the same way.

### Saving the rows

A save of the product form or of the price window writes the rows its editor holds. Deleting every row and saving
removes them: the editor posts a marker, `jform[prices_posted]`, whatever rows it holds, so the marker with no row
means none (`ItemController::postedPriceRows()`). A form without the editor keeps the stored rows, and so does a REST
or code write that leaves `prices` out. A variant's Studio writes its rows whole.

A save refuses, before anything is written and naming the row: a price or a sale the columns cannot store (not a
number, more than eight decimals or more than sixteen digits before the point), a sale above the price under **Price**,
and a period whose end is not after its start (`ItemModel::priceRefusals()`). The rows of a variant, of the price window
and of the REST API are judged by the same rule. A save of a product's own rows marks the price check's result out of
date.

## What you must provide

### Asking for a price: PriceCalculator

`PriceCalculator` is how core asks for a price: the item models, the cart and the order screens call it. No
shipped plugin, module or template calls it, and its comments do not say whether an extension may. So this
section describes the class and does not recommend the call. A template reads the result that the item already
carries (see [In a template](#in-a-template)). The sample shows the call as core makes it.

```php
use Alfa\Component\Alfa\Site\Service\Pricing\PriceCalculator;
use Alfa\Component\Alfa\Site\Service\Pricing\PriceContext;

$calculator = new PriceCalculator();

// One item, quantity 3, for the current visitor.
$result = $calculator->calculate(12, 3);

echo $result->getTotal()->format();

// Several items, each with its own quantity. The map is keyed by item id.
$results = $calculator->calculate([12, 15], [12 => 3, 15 => 1], PriceContext::fromSession());

echo $results[15]->getTotal()->format();
```

| Method | What it does | What it guarantees | What it refuses |
|---|---|---|---|
| `__construct(?PriceDataLoader $loader = null, ?PriceComputationEngine $calculator = null)` | Builds the calculator. Core passes no arguments. | | |
| `calculate($productIds, $quantities = 1, ?PriceContext $context = null, ?VariantSelection $selection = null, ?ExplicitPriceInstruction $price = null)` | Prices one item or many | One id gives one `PriceResult`. An array of ids gives an array of results keyed by item id. A selection that is not empty prices the first id alone, through `calculateVariant()`, and gives one result. Without a context it uses the current visitor's (`PriceContext::fromSession()`). The data of all the items is loaded together. A single quantity given for all items is used as given. | An agreed price (`$price`) together with an array of ids: `InvalidArgumentException`. Also a map of quantities that leaves out one of the items, or gives one a quantity that is not a whole number of at least 1: `InvalidArgumentException` naming the item. |
| `calculateVariant(int $itemId, int $quantity, VariantSelection $selection, ?PriceContext $context = null, ?ExplicitPriceInstruction $price = null): PriceResult` | Prices one item for a chosen combination or chosen options | The item's own taxes and discounts apply as for the plain item. An empty selection gives the same as `calculate()`. | |
| `calculateBatch(array $itemIds, $quantities = 1, ?PriceContext $context = null, array $selections = []): array` | Prices many items in one pass, each with its own selection | Results keyed by item id. A fixed number of queries for the whole list. A single quantity given for all items is taken as at least 1. | A map of quantities that leaves out one of the items, or gives one a quantity that is not a whole number of at least 1: `InvalidArgumentException` naming the item |
| `calculateUnits(array $units, $quantities, PriceContext $context): array` | Prices every unit of many products in one pass: each product itself and the combinations named for it | Results by product id, then by combination id (0 for the product). A combination is priced as a chosen combination is. The price index and the outgoing notifications call it. | |
| `tierStarts(int $itemId, ?int $combinationId, PriceContext $context): array` | Lists the quantities at which the unit price of a line may change | Ascending, without repeats. It may list more quantities than really change the price. | |
| `breakdownVariant(int $itemId, int $quantity, VariantSelection $selection, ?PriceContext $context = null): array` | Gives the net base and one line for each adjustment of a variant | The keys `base_net`, `base_sale`, `tax_factor` and `lines` | |

A `VariantSelection` is built with `new VariantSelection(int $combinationId = 0, array $optionValueIds = [], array
$contributions = [])`.

Leave the last argument of `calculate()` and `calculateVariant()` out. It is core's agreed price for one line.

### Saying who the price is for: PriceContext

A `PriceContext` cannot be changed. Every `with...()` method returns a new one.

```php
use Alfa\Component\Alfa\Site\Service\Pricing\PriceContext;

$context = PriceContext::fromSession();      // the current visitor
$other   = $context->withCurrency(2);        // the same visitor, another currency
```

| Method | What it does | What it guarantees |
|---|---|---|
| `fromSession(): self` | The current visitor: currency and place from the session, the signed in account and its groups | A place that is unpublished, or inside an unpublished place, counts as "no place". The currency falls back to the shop's default. |
| `forIndex(int $currencyId, int $placeId, int $usergroupId, ?int $userId = null): self` | One user group alone, in one currency and place. It is what the index writer uses. | The group is taken with every group above it |
| `withCurrency(int $currencyId): self` | Another currency | The id is the row id in `#__alfa_currencies`, not the ISO number |
| `withLocation(?int $placeId): self` | Another place, or `null` for "no place" | A place that may not price a visitor becomes "no place" |
| `withCustomer(User $customer): self` | The price for one customer account: its id and its groups | A guest, or an account that no longer exists, is priced as a visitor with no account |
| `withUserGroups(array $groups): self` | Other user groups | The value 0 ("any group") is always added |
| `withUserId(?int $userId): self` | Another user id only. To price for an account use `withCustomer()`. | |
| `withoutUser(): self` | No account | |
| `withReferenceDate(?string $referenceDate): self`, `getReferenceDate(): ?string` | The moment the price is worked out for | |
| `getCurrencyId(): int`, `getUserId(): ?int`, `getUserGroups(): array`, `getLocationId(): ?int`, `isLoggedIn(): bool`, `hasLocation(): bool` | Read the context | |
| `toCacheKey(): string` | A text that is the same for two contexts that price alike. Use it in your own cache keys. | |
| `toArray(): array`, `getUserGroupsSql(): string`, `groupDistances(): array` | Used by the engine | |
| `customerGroups(User $customer): array`, `groupLineage(int $groupId): array`, `groupLineages(array $groupIds): array` (static) | The groups a customer holds, and a group with every group above it | |

The session keys are `alfa.currency_id` and `alfa.location_id`. A plugin that detects the visitor's country sets
the second one to the id of the place. The cart is the exception. It is priced at its delivery place once the checkout holds one; lists and item pages keep the session's place. The cart
module shows the cart's totals at that place on every page, without the cart page's sentence naming it. The order
builder in the administrator reads neither key: a cart it makes opens in the shop's default currency, and its prices
follow the cart's currency. A page priced for a visitor whose session holds either key is kept out of Joomla's page cache, whatever the state of "System - Alfa Commerce Sync".
While that plugin runs for visitors who are not logged in, such a visitor is also never given a page stored for
another visitor. See [Caches](../architecture/caches.md#the-page-cache-rule).

### Saying which quantities a list is priced at: PricingIntent

The site items model prices its list with a `PricingIntent`. By default it is `PricingIntent::catalog()`: each item
at its minimum quantity. Core's cart passes another one with the model's `setPricingIntent()` (`CartHydrator`). It
is the only caller, and the code does not say whether an extension may call it.

```php
use Alfa\Component\Alfa\Site\Service\Pricing\PricingIntent;

// The map is keyed by the item id, as an integer.
$intent = PricingIntent::cart([123 => 3, 124 => 1]);
```

| Method | What it does |
|---|---|
| `catalog(): self` | Each item at its own minimum quantity |
| `cart(array $quantities): self` | The quantities of a cart. A map of item id to quantity. |
| `checkout(array $quantities): self` | The quantities being checked out. The same map. |
| `quote(array $quantities, int $minQuantity = 1): self` | Quantities for a quote, with a minimum of your own |
| `getQuantityForItem(object $item): int` | The quantity for one item. It reads `$item->id`, and never answers less than 1. |
| `getQuantities(): array`, `getScope(): string` | Read the intent |
| `isTransactional(): bool`, `requiresStockValidation(): bool`, `isCacheable(): bool` | True or false by the kind of intent. Nothing outside the class reads them. |

A key that is not the item's integer id, such as `'item_123'`, never matches, and the item is priced at its minimum
quantity without an error.

## What happens next

### The result: PriceResult

A `PriceResult` holds the whole line. Amounts are `Money` objects.

`isPriced(): bool` tells whether a price applies at the quantity asked; `pricedFrom(): ?int` names the smallest larger
quantity from which one applies, or `null` when none does. A result with no price throws a `LogicException` from every
getter in the tables below except `getQuantity()`, `getCurrency()`, `hasExplicitPrice()` and `getExplicitPrice()`, so
ask `isPriced()` first.

| For the whole line | For one unit | Meaning |
|---|---|---|
| `getBaseTotal()` | `getBasePrice()` | Before discounts, without tax |
| `getBaseTotalWithTax()` | `getBasePriceWithTax()` | Before discounts, with tax (the struck through price) |
| `getSubtotal()` | `getSubtotalPrice()` | After discounts, without tax |
| `getTaxTotal()` | `getTaxPrice()` | The tax |
| `getTotal()` | `getPrice()` | What the customer pays |
| `getSavingsTotalWithoutTax()` | `getSavingsPriceWithoutTax()` | What the discounts saved, without tax |
| `getSavingsTotalWithTax()` | `getSavingsPriceWithTax()` | What the discounts saved, with tax |
| `getSavingsTotal()` | `getSavingsPrice()` | What the discount stages removed, each on its own basis |

Other readers:

| Method | Meaning |
|---|---|
| `hasDiscount(): bool` | Whether a discount took money from the line |
| `getSavingsPercent(): float` | The rate the discounts took, two decimals, measured on the exact amounts before rounding (see [When several discounts or taxes apply](#when-several-discounts-or-taxes-apply-the-behaviour)) |
| `getSavingsPercentBreakdown(): array` | The same by stage: `before_tax`, `after_tax`, `total` |
| `getQuantity(): int`, `getCurrency(): Currency` | The quantity and the currency of the line |
| `getDiscounts(): DiscountSummary`, `getTaxes(): TaxSummary`, `getBreakdown(): PriceBreakdown` | The rules that applied and the steps of the calculation |
| `getAuthoritativeUnit(): string` | The unit the line is priced from, exactly as stated, as decimal text |
| `getPayableUnit(): string`, `getPayableUnitExact(): string` | What one piece costs with tax before discounts, as decimal text |
| `getListUnit(): string`, `getDiscountedUnitExact(bool $withTax): ?string` | The list unit, and one piece after discounts, as decimal text |
| `getStatedOrigin(): UnitOrigin`, `getStatedAxis(): UnitAxis`, `isReduced(): bool` | Where the unit comes from and on which side of the tax it is stated. For display only. |
| `hasExplicitPrice()`, `getExplicitPrice()`, `getExplicitPriceTotal()`, `getExplicitPriceTotalWithTax()`, `getLineSaving()`, `getLineSavingWithTax()`, `getLineSavingPercent()`, `getReference()` | About a price staff agreed for the line. `hasExplicitPrice()` is false for every ordinary price. |
| `toArray(): array`, `toJson(int $options = JSON_PRETTY_PRINT): string`, `toMinimalArray(): array`, `formatAll(bool $includeSymbol = true, bool $includeUnitPrices = false): array` | The result as data. See below. |

:::warning The per unit methods lose small prices
`getBasePrice()`, `getPrice()` and the other "for one unit" methods divide the rounded line by the quantity. A unit
of 0.004 reads 0.00 through them. To print a unit price, use `PriceUnits::page()` or the layout `item.price`, as
Alfa's own templates do.
:::

### In a template

The item a template receives carries its result in `$item->price`. A product with no price applying reaches a
template with `$item->price` null, and `$item->pricedFrom` names the quantity it is priced from, if any. Alfa's own
templates print the price with the layout `item.price`, which shows the figures the shop owner switched on:

```php
use Alfa\Component\Alfa\Site\Helper\Layout;
use Alfa\Component\Alfa\Site\Helper\PriceSettings;

echo Layout::render('item.price', ['item' => $item, 'settings' => PriceSettings::get()]);
```

To print single figures yourself:

```php
use Alfa\Component\Alfa\Site\Helper\PriceUnits;

$price = $item->price;

// A line total is money: format it.
echo $price->getTotal()->format();

// A unit price is text made for display.
$unit = PriceUnits::page(price: $price, figures: ['final', 'base_with_tax']);

echo $unit['final'];

if ($price->hasDiscount()) {
    echo $unit['base_with_tax'];
}
```

The figure names `PriceUnits::page()` knows are `base`, `discount`, `subtotal`, `tax`, `base_with_tax`,
`discount_with_tax` and `final` (`PriceUnits::FIGURES`). How many decimals a unit price shows follows the shop's
setting "unit display precision" (`unit_display_precision`). Under Auto, the default, a unit shows the currency's
decimals, and more only where its line needs them at the quantity shown: a price of 25.338 shows 25,34 € for one
piece and 25,338 € beside seven. A price below the currency's smallest unit shows its own decimals (0,004 €), and an
agreed price shows as agreed. Under Currency decimals every unit shows the currency's decimals. The stored price never
changes: the price index, the API's `amount` and the price editor keep it exactly.

An order line keeps the stored price it was priced at beside its units (`stated_unit_tax_excl`,
`stated_unit_tax_incl`), so the order prints its unit as the storefront did: 25,338 € beside seven, where the line's
total per piece would print 25,339 €. The order screens, the e-mails, the customer's order pages, the REST API's
formatted units and the documents read it; a line whose quantity, custom price or discount staff change afterwards
prints its unit from its total. An invoice or receipt keeps it when it carries the whole line, a credit note when it
credits the whole corrected line; a part of a line prints its unit from its own total. A line that holds no stored
price prints its unit from its total, and an issued document is never given one afterwards. To print such a line's
unit yourself, use `Currency::formatLineUnit()` (see [Money and Currency](#money-and-currency)), or for a document
`DocumentMoney::unitFormatter()` with the stored price as its fifth argument.

Keep the attribute `data-item-prices` on the element that wraps the prices. Alfa's scripts use it to refresh the
price when the quantity or an option changes.

### A price of zero and a product with no price: PriceDisplay

`Alfa\Component\Alfa\Site\Helper\PriceDisplay` prints a price the way the shop's Options print it for the customer.
**Zero price display** (`zero_price_display`) decides a price of zero: its amount, nothing, or the text of
`COM_ALFA_PRICE_ON_REQUEST`. **Products without a price show** (`unpriced_display`) decides what a product with no price
shows where its price would be: that text, or nothing. The figure itself never changes: the cart, the order and the
REST API carry the zero. See [A catalogue with requests for offer](../getting-started/requests-for-offer.md).

| Method | What it answers |
|---|---|
| `PriceDisplay::price(Money $price): string` | The price as the customer reads it: its formatted amount, or for a zero what the Options say (`''` when hidden) |
| `PriceDisplay::figure(string $formatted, bool $zero): string` | The same for a figure already formatted: a unit by the one unit rule, a document's amount at its frozen scale |
| `PriceDisplay::zero(): ?string` | What a zero prints instead of its figure: `null` for the figure, `''` for nothing, or the text |
| `PriceDisplay::unpriced(): string` | What a product with no price shows: the text, or `''` |
| `PriceDisplay::summary(array $rows): array` | Summary rows without a zero subtotal or total when the Options hide a zero |
| `PriceDisplay::isPrice(SummaryRow $row): bool` | Whether a summary row states a price (the subtotal or the total), so it prints by this rule |

The rule covers a product's price, a line's unit and total, the subtotal and the total, on the storefront, in the cart
module, in the order e-mails and in the printed documents. Tax, shipping, fees and discounts print their amounts as
they are.

The price layout (`item/price.php`) draws, for a price of zero the Options do not show, its element with
`data-item-prices` and, inside it, `<div class="item-price-request">` with the text, or nothing, so a quantity or an
option that prices the product swaps it. For a product with no price it draws `<div class="item-price-request">` with
the text, or nothing: such a product is not bought. An override of the cart's lines, of the cart summary, of the cart
module, of the e-mail partials or of the document partials prints a zero the shop's way when it prints the price
through `PriceDisplay::price()` or `PriceDisplay::figure()` (the cart summary asks `PriceDisplay::isPrice()` which
rows those are); an override of the price layout, when it asks `PriceDisplay::zero()` and `PriceDisplay::unpriced()`
as the shipped one does.

```php
use Alfa\Component\Alfa\Site\Helper\PriceDisplay;

// A line's total in an override of the cart's lines.
echo PriceDisplay::price(price: $cartItem->data->price->getTotal());
```

Each product the storefront draws carries `$item->sellsOnline`: false in catalogue-only mode, when an override of the
product page or the card draws no buy form and asks for none of its scripts; the product's fields then arrive in the
buy form's slot as plain lists (the layout `item.fields_readonly`).

### Which figures are shown: PriceSettings

`Alfa\Component\Alfa\Site\Helper\PriceSettings` answers which figures a price block shows. The shop owner sets them
in the component's options, and can set them again for a user group. A user group's Prices decides how prices
are displayed to the group; it does not stop buying (see
[Online sales](../getting-started/store-setup.md#online-sales) on the store setup page).

```php
use Alfa\Component\Alfa\Site\Helper\PriceSettings;

$settings = PriceSettings::get();          // for the current visitor
$minimal  = PriceSettings::minimal();      // the final price only, without its label
$custom   = PriceSettings::make()->show('final_price')->show('base_price', false)->get();
```

| Method | What it does | What it guarantees |
|---|---|---|
| `PriceSettings::get(?int $userId = null): array` | The settings for the current visitor, or for one account | When several of the customer's groups have their own settings, the nearest group in the group tree decides. With none, the component's options apply. On any error it falls back to the component's options. The answer is kept for the request. |
| `PriceSettings::minimal(): array` | Only the final price, without label | |
| `PriceSettings::netSaving(array $settings): bool` | Whether a price block drawn with these settings shows the net saving first: it shows a net figure, and the saving's row sits beside one | The price block draws its saving rows by it, and the saving filter and sort compare on the same basis |
| `PriceSettings::merge(array $own, array $base): array` | Choices of your own put over a display: for each setting an own 0 or 1 counts, and an empty one takes the base's, as the cart module does over `PriceSettings::get()` | Every setting, each 0 or 1 |
| `PriceSettings::make(): PriceSettingsBuilder` | Starts a builder with everything hidden | |
| `PriceSettingsBuilder::show(string $element, bool $withLabel = true): self` | Shows one figure, with its label or without | Any name but the seven below throws `InvalidArgumentException` |
| `PriceSettingsBuilder::hide(string $element): self` | Hides one figure and its label | The same |
| `PriceSettingsBuilder::withoutLabels(): self` | Hides every label | |
| `PriceSettingsBuilder::get(): array` | The finished settings | |

`PriceSettings` has no other public method. Each figure has one name, the stem of its key in the settings array,
written exactly so:

| Name | The figure |
|---|---|
| `base_price` | The price before discounts and tax |
| `base_price_with_discounts` | The price after discounts, before tax |
| `discount_amount` | The discount |
| `tax_amount` | The tax |
| `base_price_with_tax` | The price before discounts, with tax |
| `final_price` | The price the shopper pays |
| `price_breakdown` | The breakdown of how the price is worked out (it has no label) |

Any other name is refused with an `InvalidArgumentException` that names it, lists these seven and points to this
section: a short form such as `final`, `total`, `tax` or `subtotal`, and a name written with capitals, spaces or
hyphens (`Final_Price`, `final-price`). The builder returns the keys below and no others.

The settings array has these keys (`PriceSettings::FIELDS`), each 1 or 0: `base_price_show`,
`base_price_with_discounts_show`, `discount_amount_show`, `tax_amount_show`, `base_price_with_tax_show` and
`final_price_show`, each with a `..._show_label` twin, and `price_breakdown_show`.

### The price data: toArray()

`PriceResult::toArray()` is the data the REST API's catalogue publishes. Every amount is exact decimal text, never a
floating point number, with its formatted text beside it. The catalogue replaces three unit figures with exact unit
values (`PriceUnits::published()`): `price` becomes `amount`, `formatted` and `minor_units`, and
`savings.price_amount` and `savings.price_formatted` are stated the same way.

| Key | Content |
|---|---|
| `base_total`, `subtotal`, `tax_total`, `total` | Each `['amount' => '30.00', 'formatted' => ...]`, for the whole line |
| `price` | The same pair for one unit of the final price |
| `currency` | `id`, `name`, `code`, `number`, `symbol`, `decimal_places`, `decimal_separator`, `thousand_separator`, `format_pattern` |
| `quantity` | The quantity priced |
| `savings` | `basis` (always `tax_excluded`), `total_amount`, `total_formatted`, `price_amount`, `price_formatted`, `percent`, `has_discount` |
| `has_explicit_price`, `explicit_price` | `false` and `null` for every ordinary price |
| `discounts` | `basis` (always `tax_excluded`), `total` (`amount`, `formatted`), `count`, `has_discounts`, `applied` |
| `taxes` | `total` (`amount`, `formatted`), `effective_rate`, `count`, `applied` (each `id`, `name`, `rate`, `jurisdiction`, `amount`) |
| `breakdown` | `steps`, the steps of the calculation |

Each entry of `discounts.applied` has `id`, `name`, `code`, `amount`, `percent`, `type` (`percentage` or
`fixed_amount`), `timing` (`before_tax` or `after_tax`) and the badge settings (`tag_list_slot`, `tag_item_slot`,
`tag_bg`, `tag_color`, `tag_class`, `tag_corner`): a slot is where the rule's sale badge sits on the cards or on the
product page, empty for none, and `tag_corner` is its corner of the image. For a fixed discount, `amount` is
`['value' => ..., 'formatted' => ..., 'basis' => ...]`. Its `basis` is `tax_excluded` for a rule applied before tax
and `tax_included` for a rule applied after tax. For a percentage, `amount` is `null`.

Every saving and discount figure of this data is stated without tax, and says so: `savings.basis` and
`discounts.basis` are `tax_excluded`, and `discounts.total` is the same figure as `savings.total_amount`, also for a
discount applied after tax. A discount of 5 percent applied after tax on 200.00 net under a tax of 24 percent reads
10.00.

The other forms:

| Method | Content |
|---|---|
| `toMinimalArray()` | `total` (decimal text), `formatted`, `currency` (the code), `quantity` |
| `toJson()` | `toArray()` as JSON |
| `formatAll($includeSymbol, $includeUnitPrices)` | Formatted text only: `base_total`, `subtotal`, `tax_total`, `total`, `savings_total`, and with the second argument `base_price`, `subtotal_price`, `tax_price`, `price`, `savings_price`. The savings are without tax. The code marks this method as a helper for data exports, not for templates. |

## Money and Currency

A `Money` is an amount in one currency. It is stored as a whole number of the currency's smallest unit, so it has
no rounding noise, and it cannot be changed: every operation returns a new `Money`.

```php
use Alfa\Component\Alfa\Site\Service\Pricing\Currency;
use Alfa\Component\Alfa\Site\Service\Pricing\Money;

$currency = Currency::getDefault();

$price = Money::of('19.99', $currency);
$line  = $price->multiply(3);
$parts = $line->allocate(2);         // two Money objects that add up to $line exactly

echo $line->format();                // with the currency symbol
echo $line->format(false);           // without it
```

| Method | What it does | What it refuses |
|---|---|---|
| `Money::of(string\|int\|float $amount, Currency $currency): self` | An amount in major units. Rounded once, half away from zero, at the currency's decimals. Pass text when you have text. | An amount that is not a finite number, or too large: `InvalidArgumentException` |
| `Money::ofMinor(int $minorUnits, Currency $currency): self` | An amount in the smallest unit (1999 for 19.99 at two decimals) | |
| `Money::zero(Currency $currency): self` | Zero | |
| `Money::parse(string $amount, Currency $currency, ?MoneyInputFormat $format = null): self` | Reads an amount as a person typed it, in the currency's own separators | |
| `add(Money $other): self`, `subtract(Money $other): self` | Sum and difference | Two different currencies: `InvalidArgumentException` |
| `multiply(string\|int\|float $multiplier): self` | Times a factor, rounded once | A factor that is not a finite number |
| `percentage(string\|int\|float $percent): self`, `timesRatio($numerator, $denominator): self`, `divide($divisor): self` | A percentage, a ratio or a quotient of the amount | |
| `allocate(int $n): array` | Splits the amount into `$n` parts that add up exactly | `$n` below 1 |
| `allocateByRatios(array $ratios): array` | Splits the amount by weights, with nothing lost | |
| `isZero()`, `isPositive()`, `isNegative()`, `equals()`, `compareTo()`, `greaterThan()`, `greaterThanOrEqual()`, `lessThan()`, `lessThanOrEqual()` | Comparisons | |
| `getAmount(): float`, `getMinorUnits(): int`, `getCurrency(): Currency` | Read the amount | |
| `toScale(int $scale): int` | The amount as a whole number at another number of decimals, for a provider that asks for one | |
| `format(bool $includeSymbol = true): string` | The amount as the currency writes it | |
| `Money::sum(Money ...$amounts)`, `min()`, `max()` | Over several amounts | |

`Money` has more public methods (`abs()`, `negate()`, `nonNegative()`, `round()`, `convertTo()`, `avg()`,
`allocateToTargets()`, `toArray()` and helpers the engine uses). They are listed under "Not documented yet".

| `Currency` method | What it does |
|---|---|
| `Currency::getDefault(): self` | The shop's default currency (Options, Currency, Default Currency), a published one. Throws `RuntimeException` when the stored default is not a published currency; the setup checklist's Default currency step reports it. |
| `Currency::loadById(int $id): self` | By row id. Throws `RuntimeException` when there is none. |
| `Currency::loadByCode(string $code): self`, `Currency::loadByNumber(int $number): self` | By ISO code (`EUR`) or ISO number (`978`) |
| `Currency::published(): array` | Every currency the shop trades in: the published ones, in the order the shop gave them (the currencies list's Ordering, then the id), as `Currency` objects; an empty list when none is published. An unpublished, archived or trashed currency is never listed (an order's own currency is read with `loadById()`, whatever its state). Read on each call. For an extension that checks its settings against the shop's currencies, such as a gateway's checkup. |
| `getId()`, `getName()`, `getCode()`, `getNumber()`, `getSymbol()`, `getDecimalPlaces()`, `getDecimalSeparator()`, `getThousandSeparator()`, `getFormatPattern()` | Read the currency |
| `format(float $amount, bool $includeSymbol = true): string` | A number as the currency writes it |
| `equals(Currency $other): bool`, `is(string $code): bool` | Comparisons |
| `toArray(): array` | The currency as data, as in `toArray()` above |
| `formatUnit(float\|int\|string $unit, float\|int\|string $lineTotal, float\|int\|string $quantity, float\|int\|string\|null $rate = null, bool $includeSymbol = true, ?bool $auto = null, bool $stated = false): string` | A unit price as the currency writes it beside its quantity and its line's total, with the decimals the shop's unit display precision gives (see [In a template](#in-a-template)). `$rate` is the line's agreed rate, beside a price with tax only; `$auto` true writes the Auto form whatever the setting. `stated: true` for a unit that is a stored price (a price row's own value, a sale's own price) |
| `formatLineUnit(float\|int\|string $unit, float\|int\|string\|null $stored, float\|int\|string $lineTotal, float\|int\|string $quantity, float\|int\|string\|null $rate = null, bool $includeSymbol = true, ?bool $auto = null): string` | An order line's or a document line's unit: the stored price the line carries (`$stored`, its `stated_unit_tax_*` column) by the stored-price rule, else the unit by the line rule from its total and quantity |

## The products list's Price column

The administrator's products list (**Products**, its other columns, filters and toolbar on
[Products in the administrator](./products-admin.md)) has a **Price** column between **SKU** and **Stock**. Its
heading's tip says what the figure is: "The final price with tax a visitor who is not signed in pays, as the product's
card in the shop shows it: a piece, at the product's minimum quantity, in the shop's default currency (EUR). With
variants priced differently, the lowest to the highest. Click a price to change it." The visitor has no place
(`AlfapricesField::anyContext()`, the context the product's price card shows its figures for), and the quantity is the
one the product opens with, its minimum, by the rule the shop's cards and the price index use
(`PricingIntent::catalog()`).

| The cell shows | When |
|---|---|
| `39,00` | One price |
| `50,00` struck through, then `39,00` | A sale or a running discount took something off: the price before it, with tax, then the price paid. A screen reader reads "39,00 (sale, from 50,00)". |
| `12,40 to 28,00` | The variants a visitor can buy cost different amounts: the lowest to the highest. A small `%` mark follows when some of them are on sale, read as "(some variants on sale)". |
| `no price` | No price applies |
| `34 different prices` | The published variants have more than 20 different prices (`ItemListPrices::VARIANT_PRICES`): no figure and no partial range; the price window lists them |
| `a piece, buying at least 6` | Under the figure, for a product whose minimum is above one |
| `2 variants have no price` | Under the figure, in orange, when some published variants cannot be priced; the figure leaves them out |
| `Price` | A product past the page's first 100 (below) |

The units counted are the ones the shop sells: the product itself, when it has no published variant or has a published
variant priced as the product; and each published variant priced apart from its product (with price rows of its own,
its own **Discount rules** switch set, or named by a discount rule). An unpublished variant does not count. Two variants
whose own price rows, switch and naming rules are the same cost the same everywhere, so the engine prices one of them
for all: it runs once for each different price, not once for each variant.

The figures are worked out live by the shop's engine (`PriceCalculator::calculateUnits()`) from the price rows, never
read from the price index, so a save shows at once. A page's products are priced in one batch. The column is not a sort,
since it is worked out after the page's query. Two bounds are named in the code:

- a product's figure comes from at most 20 different variant prices (`ItemListPrices::VARIANT_PRICES`), so the engine
  runs at most 21 times for one product, whatever its number of variants;
- a page prices its first 100 products (`ItemListPrices::PAGE_PRODUCTS`), whatever its list limit (All, 200, 500). A
  page that holds more says so once, above the list: "This page shows 250 products. Their prices are worked out for the
  first 100, so the page stays quick; for the others, Price opens the product's prices. A page of fewer products shows
  every price." Each product past the first 100 shows a plain **Price** link into its price window, which prices it
  there.

So one page runs the engine at most 21 times for each of 100 products. If the pricing fails (its data, its engine), the
column stays empty, the page says "The prices of this page could not be worked out; the log says why." and the reason
goes to the log (category `com_alfa.prices`); the list itself works. A user who may not edit products sees the figure
as plain text, and "not shown on this page" past the first 100.

### The price window

A click on a figure opens the product's price window in the shared modal,
`index.php?option=com_alfa&view=item&layout=prices&id=` followed by the product's id, for a user who may edit
products. Its title is "Prices: " and the product's name, and its toolbar has:

- **Save**: saves the prices and keeps the window open on them;
- **Save & Close**: saves the prices and closes the window;
- **Open in the product**: the product form, with the products list as its way back;
- **Close**: closes the window.

The window holds:

- **Prices**: the product's own price rows, in the product form's own editor, with its previews and checks (see
  [The price rows of a product](#the-price-rows-of-a-product)).
- **Variants**, for a product with up to 20 variants (`PriceWindow::GRID_VARIANTS`): a table of **Variant**, **SKU**,
  **Stock** and **Price**, whose price cells are the product's variants grid's own, with their live **Final price** and
  **After discounts** figures, each following its variant's own **Discount rules** switch. Their hint: "A variant's
  price here applies to every currency, country or region, user group and customer, at any quantity and time. A narrower
  price is set with the variant's Edit button." A cell the product form locks (two or more price rows, or one for a
  currency, a country, a user group, a user, a quantity or a period) is locked here too and says **In the product**.
- For a product with more than 20 variants: "This product has 300 variants, more than the 20 this window changes. Their
  prices are listed here; change them in the product.", the link **Open in the product**, and the first 100 variants
  (`PriceWindow::LISTED_VARIANTS`) in the grid's order, read only, each with the price a visitor pays, then "200 more
  variants are in the product."

**Save** and **Save & Close** write through the product's save (`ItemWriteService`), in one transaction, with the
product form's checks for the rows and the variants grid's for the cells. They write the variants' price cells and the
SKUs edited in their boxes, never a variant's name, stock, state, order or default, and a cell posted exactly as drawn
writes nothing. The list behind the window shows the product's new figure after either.

- After **Save** the window stays open with "Prices saved."
- After **Save & Close** it closes. It stays open when the save has something to say besides, such as a figure it left
  as it was: the message is in the window, with "Prices saved."
- A refused save, by either button, leaves the window open with the reason, and keeps the price rows as they were
  typed, for this product only.

The window takes no edit lock of its own, like the list's other quick edits. A product another user has open opens
read only, every control disabled and without **Save** and **Save & Close**, under "This record is locked: another user
has it open.", the name of that user and since when, and "Its prices are shown here and cannot be saved until it is
closed." A save while the other user holds it is refused. The window reads the state of the product's own price rows
when it opens (`PricesState`) and sends it with the save. When those rows were changed elsewhere since, nothing is
saved: "Nothing was saved: this product's prices were changed elsewhere after this window opened. The window shows them
as they are now; make your change again."

### For a developer

- The variants grid's price cell is the layout `combinations/quickprice`, drawn by the product form's grid and by the
  price window, and a product's figure is the layout `prices/figure`, both in `administrator/components/com_alfa/layouts`.
  An administrator template overrides them at `html/layouts/com_alfa/combinations/quickprice.php` and
  `html/layouts/com_alfa/prices/figure.php`, as every layout of Alfa Commerce. After a save the window sends the
  figure's markup to the list, which puts it in place of the cell.
- `ItemListPrices::forItems(array $itemIds): array` answers each product's figure by product id, an `ItemPriceFigure`:
  its `kind` (`price`, `range`, `none`, `beyond` or `deferred`), `low`, `high`, `from` (the price before a sale),
  `unpriced`, `prices`, `quantity` and `sale`. `ItemListPrices::plan(array $itemIds): array`, marked read only, answers
  the work behind them before anything is priced: `products`, `units` (the variants the engine prices, 0 for the product
  itself), `weights` (how many variants each unit stands for), `beyond` (the products past the display bound, with
  their number of different prices) and `quantities` (each product's opening quantity). `forPage()` applies the page's
  bound, and `forVariants()` prices some variants of one product.
- `ItemWriteService::expectPricesState(string $state)` has a write refused whole, with `PricesStateChanged`, when the
  product's own price rows no longer have the state read (`PricesState::ofItems()`, 32 lowercase hexadecimal digits),
  so a write made on prices someone else changed meanwhile never overwrites that change unseen. A write sent without a
  state is written as sent. See [Saving a product](./products.md).

## The stored price index

### What it does

A price filter or a sort by price has to compare the prices of every item of the catalogue, and working each one
out live would be far too slow. So Alfa works the prices out in advance and stores them in the table
`#__alfa_items_price_index`. The price filter, the "on sale", saving and discount filters, and the sorts by price and by
saving of a list read that table.

The prices are stored by pricing context. A pricing context (`#__alfa_price_contexts`) is a currency, a place class
and a set of user groups, and, for a customer with prices of their own, that customer. A context holds one
generation of rows that the lists read; a change that reaches the whole context writes the next generation beside it.
The next generations of one change switch together, in one step, once the last of them is complete, so every group of
shoppers reads the change from the same moment.

One stored row is the price of:

| Part of the key | Column | Meaning |
|---|---|---|
| The pricing context | `context_id` | A row of `#__alfa_price_contexts`. Removing a context removes its rows. |
| The item | `item_id` | |
| The combination | `combination_id` | 0 for the product itself, always present. A published combination priced apart from its product has a row of its own: one with price rows of its own, one whose own **Discount rules** switch is set (**Apply** or **Excluded from all rules**, not **As the product**), or one a discount rule names under **Products** or **Except: products**, whatever the rule's state and dates (`PriceIndexSyncService::ownPriceSql()`). Any other combination costs what its product costs, so the product's row stands for it. |
| The period | `valid_from` | When the row starts to apply. `valid_until` is its end, empty for "no end". |

Each row stores the same figures the price settings name: `base_price`, `discount_amount`,
`base_price_with_discounts`, `tax_amount`, `base_price_with_tax`, `final_price` and `discount_percent`
(`getSavingsPercent()`, the rate the card shows). They are the
price of one piece at the quantity the item opens with, its minimum quantity, as its card prints it. A unit with no
valid price (no price row applies) has empty figures; an explicit price of 0 is the figure 0. The "save at least"
filter and the sort by saving compare the saving each shopper's card shows first (`PriceSettings::netSaving()`): the
saving before tax (`base_price` less `base_price_with_discounts`) when the card's saving sits beside a figure before
tax (the subtotal is shown, or the base price is shown without the price with tax and the final price), otherwise the
saving with tax (`discount_amount`). The shopper's price display settings decide, as they decide the card. A unit with no
valid price is left out by the filter and placed last by the sort. The "on sale" filter reads `discount_amount` above
zero, which holds on either basis.

Beside each row the index records the discount rules its price came from, in `#__alfa_items_price_index_discounts`:
one row for each index row and rule the engine applied to that unit, in that context and period, written with the index
row and removed with it (its foreign key cascades). A unit whose own sale replaces the rules records none, and so does
a unit with no price. Two neighbouring periods of a unit are kept as one row only when their figures and their rules
are the same. A storefront list narrowed to a discount rule reads them: the products whose price comes from one of the
rules named, now, for the visitor; not a product the rule reaches by its scope alone, nor one whose own sale replaces
it. The **Discount** filter under a **Products** menu item's **Preset Filters**, the REST catalogue's `filter[discount]`
and the filters module's **Discount** section narrow a list this way (see [The filters module](../modules/filters.md)
and [Catalogue](../api/catalogue.md)). The filters module offers only the rules set to **In the shop's filters**, and
none while Options > General > Catalog, **Discount filter**, is **Hide**; a menu item's preset and `filter[discount]`
narrow the list by any rule, and the list's bar then carries a rule it may not show unseen, so a submit of the bar
keeps the list (see [The discount filter in the shop](./discounts.md#the-discount-filter-in-the-shop)).

The product list reads, by key, the row of `#__alfa_items.price_combination_id`: the combination the product's card
opens on (`#__alfa_items.opening_combination_id`, the default combination when it can be bought, else the first that
can, else the default one, else the first) when that combination is priced apart, else 0. When stock changes which
combination that is, the list follows once the change is saved. A customer with prices of their own is filtered and
sorted by them. The price filters, the price sort and the price range use each product's price at the quantity it is
sold from; prices for larger quantities show on the product page and in the cart.

The stored rows grow with the products, the combinations priced apart, the pricing contexts and the periods; a
combination priced as its product adds nothing. A shop of 6,500 products with 50 combinations each, 165 pricing
contexts and about one combination in sixty with its own price stores about 2 million rows (about 0.5 GB with its
keys), and about 25 million (5.6 GB) if two combinations in five carry their own prices. After a full rebuild the
index's statistics are refreshed, so the product list keeps reading it by key.

Tools > Maintenance, **Check the price index**, counts what the product list reads: every pricing context of a
user group set holds one row at this moment for each published product and for each published combination priced
apart, a customer's own context the same for the products their own prices, discounts and taxes reach, no row of a
product or combination that is unpublished or of a combination priced as its product, no gap in the periods, and each
product's stored opening and price combinations are the ones its card opens on and shows. It names the products that
could not be priced and the index's size (its rows and its megabytes with the keys), and changes nothing. During the
build after an update it says so. Run **Rebuild catalogue projections** when it finds something missing. The price
check shows the same counters (see [The price check](./price-check.md)).

The prices a shopper sees on an item page, on the cards of a list and in the cart are not read from the index.
They are worked out live.

A list reads the context of the visitor's own place, else of the nearest place above it that a discount or a tax
names, else of no place. A place above that only price rows name is passed over, because its price rows apply to it
alone.

A list filters and sorts by the index only for a visitor whose own prices it holds: the context the visitor reads is
their own (their currency class, place class and user group set) and live, and so is their own customer context
when they have one (`PriceIndexSyncService::readContext()` answers `ready`). While a context new to the data waits for
its preparation, for example the context of a user group set that no price row or rule named before, the list does
not use another context's prices for that visitor: a filter by price, sale, saving or discount rule lists no products,
a sort by price or by saving falls back to the list's default order, no price range is given to the filters, and the
page says so above the results: "Your prices are being prepared for this list. Until they are ready, it is not sorted
by price, and a filter by price or by discount shows no products. The prices on the products are already yours." A
list with no such filter or sort shows no notice, and the cards, the product page and the cart are priced live with the
visitor's own prices throughout. The REST catalogue says the same with `meta.prices-pending` (see
[Catalogue](../api/catalogue.md)); the catalogue module, which reads the same list model, follows the
same rule and shows no notice of its own. While the index is built after an update, every visitor reads the previous
index instead, as below.

### When it is rebuilt

Core rewrites the rows a change touches. A change that reaches few products is written in the request that made it; a
larger one is marked owed and the background job `catalogue.rebuild` writes it, as
[How much a request writes](#how-much-a-request-writes) says.

| What staff do | What is rewritten |
|---|---|
| Save a product or publish it, change its variants or options, run a products batch | That product's rows, or the batch's products' |
| Unpublish, trash or delete a product | Its rows are removed, in the request, 100 products at a time |
| Save, publish, unpublish or delete a discount or a tax | The products its scope names before the change and after it, in one pass. A scope that reaches more than fifty products and at least half the catalogue is written as generations (below). |
| Save, publish or rename a category, a manufacturer or an item field | The products linked to it |
| Delete a category, a manufacturer or an item field | The products that lost it, read inside the delete's transaction |
| Change which groups customers hold | The pricing contexts of the new group sets are requested, those nobody holds are removed with their rows |
| Move a place under another place, or publish or unpublish a place | The pricing contexts priced at or below it, as their next generation, by the background job `price.set.prepare` (see below). The save says so. A new place needs none. |
| Save the Options with another **A product counts as new for** or **Counted from** (**Options** > **General** > **Products**), or reset them with **Reset to default** | While a published discount rule leaves new products out: the products new as the shop has them (no **New label** choice of their own) by the settings before the save or after it, now or later, are marked owed, and `catalogue.rebuild` rewrites them in the background. For a change of **Counted from**, a rule with days of its own counts too. Nothing otherwise. A failure is logged and never breaks the save. |
| A catalogue rebuild | An unpublished item's rows are removed, and none are written |

Prices for every period a price, a discount or a tax defines are prepared ahead, so a promotion starts and ends by
the clock; the background job `price.index.tidy` removes the periods that ended, and the generations a newer one
replaced, once a day and after each switch. A write of a rule that fails is logged, and the products its scopes name
are marked owed; `catalogue.rebuild` writes them, and Tools > Maintenance, **Rebuild catalogue projections**, shows it.

A pricing context that is new to the shop (a user group set that customers hold for the first time, a currency a
price row names or a place a price row or a rule names for the first time, a customer given prices of their own) is
not written by the request that brought it. The background job `price.set.prepare` prepares it, a part of the items
at a time, its scope `price.set.prepare:<context id>`. A shop's first pricing contexts, and those new while the index
is built after an update, are read at once, and the background job `catalogue.rebuild` writes their rows. A discount
or a tax that reaches more than fifty products and at least half the catalogue, and a place moved, published or
unpublished, are prepared beside the prices the list reads, as each context's next generation, and
replace them together once the last is complete: until then the list filters and sorts by the prices from before the
change, but for a product saved meanwhile, which it reads with the change at once. A second such change before the
switch starts the preparation again, so the switch carries both. The generations of a discount or a tax are prepared
in the save's request only when every published unit of the catalogue fits the request's budget, and then within its
second; otherwise each context's `price.set.prepare` job prepares them. A rule that reaches fewer products is written
product by product. A shopper whose user groups, place or own prices change is priced live with their own prices
on the product page, the cards and the cart; the list waits for their own prepared prices before it filters or sorts
by price for them, as the paragraph on a visitor's own prices above says.

When an update changes the price index's tables, the index is built again in the background. Until it is complete,
the product list filters and sorts by the prices the shop had until the update, then it switches by itself; Tools >
Maintenance, **Rebuild catalogue projections**, says since when and how many items are still owed a rebuild. An
installation that stops part way resumes the build when the package is installed again. A product whose price cannot
be calculated does not hold the switch: it is listed with no price until it can be priced.

A failure never blocks the save. It is logged as a warning, the item is marked as owed, and the background job
`catalogue.rebuild` rebuilds it.

### How much a request writes

Every path that changes prices weighs its work before it writes. The numbers are in one class,
`PriceIndexWorkPolicy`, and there is no setting for them.

- The work is index rows: the units of the products the change reaches (each product, and each of its published
  variants priced apart) times the pricing contexts they are written in. Those are the contexts of every user group
  set that is not retired; a customer's own contexts are not counted, as they hold rows only for the products the
  customer's own prices and rules touch.
- A request writes at most 2,000 rows (`PriceIndexWorkPolicy::INLINE_ROWS`), about 0.8 seconds at the 0.41
  milliseconds a row measured on the demonstration shop. The units it may write are 2,000 divided by the contexts:
  1,000 with two contexts.
- The products are read with a limit of the units allowed plus one, and their units are counted with the same limit,
  so a large change reads no more than that to learn that it is large.
- Within the budget the request writes at once, 50 products a chunk, and starts no chunk once one second has passed
  (`PriceIndexWorkPolicy::INLINE_SECONDS`): the chunk under way finishes and the rest is owed.
- Past the budget the products are marked owed (`#__alfa_items.projection_dirty_at`, by the change's own condition
  when they are too many to read) and `catalogue.rebuild` is asked for.
- Every write marks its products owed before its first chunk and clears each chunk's marks as the chunk commits, so a
  request that stops between two chunks leaves the rest owed.
- A product's save is weighed the same way: a product whose units, in every context, are past the budget (many
  variants priced apart, many contexts) is owed whole.

Until `catalogue.rebuild` has written them, the list filters and sorts the products owed by their stored prices; the
product page, the cards and the cart charge the new prices at once. After a discount or a tax is saved, published,
unpublished or deleted, the operator is told what was done:

| The message | When |
|---|---|
| "The catalogue prices of 12 products were worked out again." ("The catalogue price of one product was worked out again.", "No product's catalogue price needed working out again.") | Information: the products written in the request |
| The same, followed by "The rest follow with the background work." | Some products were left: as information when the budget or the second left them, as a warning when a rebuild lock was not granted or a calculation failed |
| "This change reaches many products: their catalogue prices are worked out by the background work." | Information: the change was too large for the request, and none was written in it |
| "The catalogue prices could not be worked out again now; they follow with the background work." | A warning: none could be written in the request, for a lock or a failure |

A category, a manufacturer or an item field, and a products batch or publish, left to the background say "This change
reaches many products: their catalogue data (prices, filters and search) are brought up to date by the background
work." The REST API answers none of these sentences.

### The rebuild lock

Two rebuilds of one item must not overlap, or the older one could write last. So every writer of an item's rows
first takes a lock on that item (`IndexRebuildLock`), reads the item only after it holds the lock, and saves before
it lets go.

- A writer waits up to 10 seconds for the lock (`IndexRebuildLock::WAIT_SECONDS`).
- If it does not get the lock, it does not write. The item is marked as owed and the `catalogue.rebuild` job
  rebuilds it later.

`PriceIndexSyncService` takes the lock itself. A caller need not take it.

### PriceIndexSyncService

This class is the only writer of the index, and it is core's own. The code names only core callers: the item,
discount, tax, category, manufacturer, item field and place models, `ProjectionManager`, the `catalogue.rebuild`,
`price.set.prepare` and `price.index.tidy` jobs and the task runner, the Tools screen, the price check, the update
script, the readers of the index (the site items model, the catalogue API's list of stock and prices, the outgoing
notifications, `OpeningCombination`), and core's own system plugin (`alfasync`), which calls `syncGroupSets()` when
the groups customers hold change. The class comment lists a "Public API" and names, for each method, the core code
that calls it. It does not address extensions, and no shipped payment, shipping or field plugin, module or template
calls it.

So the code does not settle whether an extension may call the sync methods, and this page does not recommend it.
What the code does establish:

- An extension that changes prices through Alfa's own screens or models needs no call. Core rewrites the rows, at once
  or through the background work.
- Staff can rebuild the stored prices of every item with Tools > Maintenance, **Rebuild catalogue projections**. It
  marks every item as owed and the `catalogue.rebuild` job rebuilds them.
- A plugin that keeps its own copy of prices listens to `onAlfaPricesChanged` (below).

The methods are described so that you can read core's code and its log lines. The sync methods are **instance
methods**: core builds the service first.

| Method | What it does | What it guarantees | What it refuses |
|---|---|---|---|
| `__construct(?PriceCalculator $calculator = null, ?PriceIndexWorkPolicy $policy = null)` | Builds the service. Core passes no arguments: the standard budget. | | |
| `syncItem(int $itemId, string $cause = PricesChangedEvent::CAUSE_REBUILD, int $causeId = 0, bool $marked = false): void` | Rewrites one product's rows in every prepared context | Not weighed by the budget: a product's save is weighed before it is called. Never throws: a failure is logged and the product is owed to the background job. | An id of 0 or less does nothing |
| `syncItems(array $itemIds, string $cause = ..., int $causeId = 0, bool $marked = false): int` | Rewrites some products' rows, by the budget | Returns the rows written now. Within the budget they are written now, chunk by chunk, no chunk starting past the second; past it the products are marked owed for `catalogue.rebuild`. A discount's or a tax's cause whose products are more than fifty and at least half the catalogue, outside a caller's transaction, is written as generations. With `$marked` true the caller holds the products' marks and the budget is not applied. Never throws: a part that fails is logged and owed. | |
| `syncItemsOrFail(array $itemIds, string $cause = ..., int $causeId = 0, bool $marked = false): int` | The same, but a failure reaches the caller | Core's projection manager calls it | |
| `syncReach(array $conditions, string $cause, int $causeId = 0): int` | Rewrites what a rule's change reaches: its scopes as conditions on `#__alfa_items` (the one before a save and the one after it, or each deleted rule's), in one pass over their union | By the budget, a context-wide scope as generations. Never throws: a failure is logged and the products the conditions name are owed. | |
| `syncByDiscount(int $discountId): int`, `syncByTax(int $taxId): int` | A rule's publish or unpublish: `syncReach()` over its scope | As `syncReach()` | Not for a delete: the scope is gone by then. Core's models read the scope first with `discountScope()` or `taxScope()` and call `syncReach()` after the delete. |
| `discountScope(int $discountId): string`, `taxScope(int $taxId): string` | A rule's scope as an SQL condition on `#__alfa_items` that names its categories and products by id: every published product for a catalogue-wide rule, else the products of its categories, and only those it names when it names products. A discount's also takes in the products whose variants its **Products** or **Except: products** name. | Read before a save or a delete, it still names the old scope afterwards | |
| `outcome(): PriceIndexSyncOutcome` | What the last `syncItems()`, `syncReach()`, `syncByDiscount()` or `syncByTax()` did: `products` written now, `pending` when some were left, `large` when the budget left them | Its `message()` and `type()` are the sentence and the kind the operator is shown | |
| `syncAll(string $cause = ..., int $causeId = 0): int` | Rewrites every published product's rows in every prepared pricing context, after the contexts are aligned | Safe to run again. On a large catalogue with many pricing contexts it can exceed the request's time limit. Never throws: a failure is logged and every product is owed to the `catalogue.rebuild` job. | |
| `syncGroupSets(): int` | Brings the pricing contexts in line with the data: requests a context new to the data with its job, and drops a context the data no longer defines, with its rows | Writes no price row itself; returns the number of contexts requested | |
| `deleteForItem(int $itemId, ...): void`, `deleteForItems(array $itemIds, ...): void` | Removes the rows of items, 100 products a chunk | Outside a transaction a chunk that fails is logged and the others go; inside one the failure reaches the caller, whose transaction rolls back whole | |
| `getItemIdsForDiscount(int $discountId): array`, `getItemIdsForTax(int $taxId): array` | The products a rule can touch, by `discountScope()` and `taxScope()` | Read before the rule is deleted | |

The following public methods serve the preparation of the pricing contexts, the build after an update, the daily tidy,
the budget and the reading of the index. Do not call them: `prepareContextChunk()`, `alignContexts()`,
`queueWaitingContexts()`, `contextWaits()`, `publishedItemCount()`, `preparationState()`, `isBuilding()`,
`buildStartedAt()`, `switchedAt()`, `writeBuildFlag()`, `startBuild()`, `finishBuild()`, `completeness()`,
`switchReady()`, `oweChainRebuild()`, `accountGroupSet()`, `holdsGroupSet()`, `announcing()`, `announceOpenedWindows()`,
`tidyCount()`, `removeRetired()`, `removeEndedPeriods()`, `ownPriceSql()` (whether a combination is priced apart),
`unitsUpTo()` (the units the budget weighs), `size()`, `analyze()`, and the read helpers: `readContext()`, with which
the site items model, the catalogue API, the outgoing notifications and the price check find a shopper's pricing
context; `discountedSql()`, the storefront's discount filter; `readableSetKey()`, `slotSetJoin()`, `slotPlaces()` and
`slotRanking()`, with which the site items model reads the previous index during the build after an update;
`pricingGroups()` and `readableSetKeys()`, which the class uses itself; and `slotKey()`, which nothing calls.

### What happens next: the event

After a write to the index is saved for good, Alfa announces `onAlfaPricesChanged` once for the whole write, with
the items and the rows that changed; a write of more than 5,000 changed rows outside a larger transaction is announced
in several parts. A write that was undone is never announced. Prices prepared beside the live ones (a context's first
generation, the next generation of a change) are not announced while they are written; their switch is, once it is
committed, with the rows that differ from the prices they replaced. A plugin that keeps its own copy of prices listens
to it. A change names its pricing context and, for a customer with prices of their own, that customer; its unit is named
by its combination, 0 standing for the product and every combination of it priced as the product. The event is
described on [Item and catalogue events](../events/item-and-catalogue-events.md#onalfapriceschanged).

## How an item field changes a price

An item field plugin does not call the engine. When Alfa prices an item that the shopper configured, it hands the
event `onCalculateItemPrice` to the field's plugin, and the plugin adds **price lines**: "add 5.00 to the price
with tax", "take 10 percent off the net price". Alfa applies the lines in order and then runs the taxes and
discounts as for any item. Each line appears as a step of the price breakdown.

The event and the methods of a price line are described on
[Item field plugins](../plugins/item-field-plugin-events.md#oncalculateitemprice). A product with no price row is
priced from a field's lines only when the field says so with `suppliesBase()` on its line, as for a product priced
from what the buyer fills in; without it, a product with no price row is not priced, whatever the lines.

## A shipping charge's tax chain

The engine on this page prices items. A shipping charge is priced by the shipping classes, but it uses the same
tax rule: an ordered list of rates, each charged on what the one before left. That list is the charge's **tax
chain**. Which rates a charge is taxed at is the shipping method's **Shipping tax** setting, below.

Each entry of a chain names the tax rule of its rate:

```php
[
    ['rate' => '24', 'name' => 'VAT'],
]
```

| Where you read it | Shape |
|---|---|
| `ShippingCharge::$chain` | A list of `['rate' => string, 'name' => string]`. `name` is empty when no rule applied the rate. An empty list is an untaxed charge, or a charge split over several rates. |
| `ShippingCharge::$mode`, `ShippingCharge::$parts` | How the tax was decided (`ShippingTaxMode::Fixed`, `Proportional` or `Highest`), and for a charge split over several rates its parts (`ShippingTaxPart` objects), else an empty list |
| `CartTotals::shipmentCosts()['chain']`, `CartTotals::shipmentTaxChain()` | The same list; `shipmentTaxMode()` and `shipmentTaxParts()` beside it |
| `PlacementCart::shipmentTaxChain()` | The same list; `shipmentTaxMode()` and `shipmentTaxParts()` beside it |
| `Order::shipmentTaxChain()` | The same list, or `null` when the order states none; `shipmentTaxMode()` and `shipmentTaxParts()` beside it (see [Orders](./orders.md)) |
| The column `#__alfa_order_shipments.shipping_tax_chain` | The same entries as JSON text |

A carrier plugin that passes its own `shipping_tax_chain` to the shipment ledger writes each entry either as a rate
text (`'24'`) or as exactly the two keys `rate` and `name`. A rate is plain decimal text above zero. Anything else
is refused. A stored chain that holds the rates alone (`['10', '5']`) is read as rates with no rule named.

The shipping taxes follow the same order as the goods' taxes (see
[When several discounts or taxes apply](#when-several-discounts-or-taxes-apply-the-behaviour)).

### A shipping method's Shipping tax

Each shipping method has **Shipping tax** on its **Shipment** tab, beside **Shipping prices entered**, with three
choices:

| Choice | The charge is taxed |
|---|---|
| **Fixed** | By the tax rules chosen in **Shipping taxes**, for the destination, whatever the order holds |
| **Proportional to the items** | Split by the value of the order's shipped items at each tax rate, each part at its own rate |
| **Highest rate of the items** | Whole, at the highest rate of the order's shipped items |

**Shipping taxes** shows only while the method is **Fixed** and is read under it alone; its rules are kept under the
other two. The field's own example: a book of 10.00 at 6% and a lamp of 50.00 at 24%, both without tax, and shipping of
5.00 entered without tax. Proportional to the items charges 0.83 at 6% (tax 0.05) and 4.17 at 24% (tax 1.00), 6.05 in
all. Highest rate of the items charges 5.00 at 24%, 6.20.

What the split follows, under the last two choices:

- An item's value is its net after its own discounts: the catalogue discounts, a manual discount, a custom price. A
  coupon or a cart rule on the whole order is not counted, since the shipping is priced before the cart rules, which
  read its price.
- Only shipped items count: a product that is not shipped (a virtual product, a download) takes no part.
- The items are grouped by the rate their tax charged, the rate the order line keeps, lowest first; a group is named by
  the first tax rule of its lines. A group with no value takes no part, and a single group left taxes the whole charge
  at its rate. Items at 0% take their part untaxed. Items that all cost nothing give no value to split by, and the
  charge is taxed at the highest of their rates. With no shipped items, or with untaxed ones only, the charge is
  untaxed.
- Each part is exact and rounded once. Entered without tax, the net is shared by the groups' values with the one
  allocation of the money classes (`Money::allocateByRatios()`, so the parts add up to the net exactly), and each part's
  tax is charged on it at its rate, rounded once, as an order line's tax is. Entered with tax, the gross is shared by
  each group's value times (1 + rate / 100), each part's net is its gross divided back at its rate and its tax the rest,
  so the customer pays exactly the price entered.

A carrier that states its charge itself (net, tax, gross and rate) is taken as stated, at its one rate, whatever the
setting; a payment method's fee keeps its own tax rules. A method made on a new shop, or made after an update, starts
at **Proportional to the items**, and a REST create that leaves `shipping_tax_mode` out takes it too. An update gives
the methods a shop already has **Fixed**: their charges, and the documents of their orders, stay taxed by their
**Shipping taxes** until the shop chooses otherwise. The field's description adds: "Under the EU VAT rules, transport
the seller charges counts as part of the price of the goods, so for orders that mix tax rates Proportional to the items
is the right choice; confirm it with your accountant."

A cart reads the setting each time it is priced, so an open cart follows a change. A placed order keeps the shipping
tax it was placed with, and so do its documents. `ShippingTaxSplit::charge()` (`site/src/Service/Shipping`) is the
one calculation of a shipping charge's tax: the cart and the checkout, the order builder, the prices of the methods the
checkout lists, the parcel recorded at placement, and a charge staff or a REST client enter on an order all reach it. A
changed charge of a split parcel is split again by the values its parts were frozen with (`ShippingTaxSplit::again()`),
never by the order's lines as they stand. How the order screen, the documents, the e-mails, the REST API and a carrier
plugin show and read a split charge is on [Orders](./orders.md), [Documents](./documents.md) and
[Shipping plugins](../plugins/shipment-plugins.md).

The parcel (`#__alfa_order_shipments`) freezes how its charge was taxed:

| Column | What it holds |
|---|---|
| `shipping_tax_mode` | `fixed`, `proportional` or `highest`. A carrier's own statement of a charge is `fixed`, at one rate. A later change of the method's setting changes no parcel. |
| `shipping_tax_parts` | For a charge split over two rates or more, a JSON list of parts, each `{"rate":"6","name":"VAT 6%","items_net":"10.00","net":"0.83","tax":"0.05"}`: `items_net` is the items' net the charge was split by, and the nets add up to the parcel's net (`shipping_cost_tax_excl`) and the taxes to its tax. `[]` for a charge at one rate, or untaxed. |
| `shipping_tax_chain` | `[]` for a split charge. Under **Highest rate of the items**, or **Proportional to the items** with one rate, that one rate with the items' rule name. |
| `shipping_tax_rate` | The chain's combined rate when one rate applies. For a split charge, the parts' rates weighted by `items_net`, at three places (21.000 for the example above), for display and reconciliation only: the documents, the reconciliation and the order views read the parts. |

## What can go wrong

| What you see | The usual cause |
|---|---|
| `LogicException`: this price result carries no figure | No price row matched the quantity, the currency, the customer and the place. Ask `isPriced()` before the figures. |
| A discount never applies | One part of its scope does not match; an exception, its new products choice or the product's or the variant's own **Discount rules** switch leaves the unit out; or it is outside its period. Check the visitor's groups, not the groups that may see the item. The rule's **Reach** lists the published products it reaches (see [Discount rules and taxes](./discounts.md)). |
| An item in a list is priced at its minimum quantity although you passed a quantity | The map given to `PricingIntent::cart()` is not keyed by the integer item id |
| `calculate()` fails for an array of ids | The quantity map does not hold every id of the array. Give each id a quantity. |
| A unit price prints as 0.00 | It was printed with a per unit method of the result. Use `PriceUnits::page()`. |
| `Call to private method PriceSettings::global()` or to an unknown method | `global()` is private, and `compact()`, `full()`, `only()` and `except()` do not exist. Use `get()`, `minimal()` or `make()`. |
| `InvalidArgumentException`: Unknown price element | A name passed to `show()` or `hide()` is not one of the seven in [Which figures are shown](#which-figures-are-shown-pricesettings), for example `final` for `final_price`. Use the name as the table writes it. |
| `Non-static method ... cannot be called statically` on the index service | Its sync methods are instance methods. The service is core's own, see [PriceIndexSyncService](#priceindexsyncservice). |
| The price filter or the sort by price uses an old price after price data was written without Alfa's models | The index was not rebuilt for those items. Staff rebuild it with Tools > Maintenance, **Rebuild catalogue projections**. |
| After a save that says its products follow with the background work, the list still filters and sorts some products by their earlier prices | The change reached more than a request writes ([How much a request writes](#how-much-a-request-writes)). The `catalogue.rebuild` job writes the rest; the Background screen shows it. |
| A customer's list says their prices are being prepared, lists nothing under a price or discount filter and is not sorted by price | Their pricing context is still being prepared by the `price.set.prepare` job. The cards, the product page and the cart already charge their own prices. |
| The **Price** column shows **Price** instead of a figure | The page holds more than 100 products: the first 100 are priced. Choose a smaller list limit, or open the price window. |
| A price row's **User** finds nobody | Fewer than 2 letters were typed, or the letters are not the beginning of the name, the username or the e-mail |
| The price window refuses to save | Another user has the product open, or the product's own price rows changed since the window opened: it says which |
| A mixed order's shipping is taxed at one rate | The method's **Shipping tax** is **Fixed**, the choice an update gives a shop's existing methods, or the carrier states its charge itself |
| `add()` or `subtract()` throws | The two `Money` objects are in different currencies |

## Not documented yet

- The remaining public methods of `Money` (`abs()`, `negate()`, `nonNegative()`, `round()`, `convertTo()`, `avg()`,
  `allocateToTargets()`, `toArray()`, `perUnitAtMaxScale()`, `ofRateTimesQuantity()`, `roundToCurrency()`,
  `timesRatioSum()`, `scaleCount()`, `percentOf()`, `floatDigits()`) and of `Currency` (`atScale()`, `formatRate()`,
  `formatStored()`, `unitFigure()`, `rateDecimals()`, `groupFigure()`, `unitPrecisionIsAuto()`,
  `fromDatabase()`).
- The other methods of `PriceUnits` (`line()`, `publishedLine()`, `exact()`, `published()`).
- `DiscountSummary`, `TaxSummary` and `PriceBreakdown` beyond their data shape.
- How a combination's own price and adjustments form the unit price of a variant: a variant row's **Set** and
  **Adjust**, its operations and **Apply on**, and the variants grid's quick price cell beyond what the price window
  shows of it.
- The price staff agree for one line of a customer's cart (`ExplicitPriceInstruction`, `CustomPriceCommand`).
- The shipping classes beyond the tax of a charge: `ShippingCharge`'s other members and factories,
  `ShippingTaxResolver`, `ShippingTaxModeResolver`, `ShippingTaxBreakdown` and `ShippingTaxPart`'s methods.
- `ProjectionManager` and the `catalogue.rebuild` job.
