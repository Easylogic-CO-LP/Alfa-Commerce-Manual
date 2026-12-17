---
sidebar_position: 6.1
title: Discount rules and taxes
description: The Discounts and Taxes screens, what each part of a rule reaches, the exceptions and the new products a discount leaves out, a product's and a variant's own switch, Reach and its check, what a save re-prices, and the deletes that would widen a rule.
---

# Discount rules and taxes

<AlfaVersion verified="3.0.0" />

A discount rule takes something off the prices of the products it reaches; a tax rule adds its rate to them. Staff
make both in the administrator: **Discounts** under Promotions and **Taxes** under Market. The pricing engine applies
them as [Pricing](./pricing.md) explains: the order of the steps, the scope in short, how several rules combine
([When several discounts or taxes apply](./pricing.md#when-several-discounts-or-taxes-apply-the-behaviour)) and the
rounding. This page is about the rules themselves: what each part of a rule reaches, the switches on a product and on
a variant, the **Reach** of a discount, what a save does to the stored prices, and what the screens refuse.

## What it does

| Screen | What it holds |
|---|---|
| **Discounts** | The discount rules in the order they apply, top to bottom, under a line on how that order decides; a **Period** column and filter, a **Filters** column, and **Price check** in the toolbar |
| A discount, tab **Discount** | Its value, its type, when it applies, its behaviour, its period, whether the shop's filters offer it, and **Applies to**: what it reaches, part by part |
| A discount, tab **Advanced** | Its sale badge: **Catalogue card**, **Item page** and **Appearance** |
| A saved discount, toolbar **Reach** | The published products the rule reaches, listed live; **Check again** in its menu |
| **Taxes** | The tax rules in the order they apply, top to bottom, under a line on how that order decides, and **Price check** in the toolbar |
| A tax, tab **Taxes** | Its rate, its behaviour, its scope and its period |
| A product's **Pricing & Combinations** tab, a variant's Studio **Pricing** tab | The product's and the variant's own **Discount rules** switch |

**Price check** opens [The price check](./price-check.md), for a user with the component's `core.admin` permission
(Super Users), the same users who see **Options**. Over the REST API the rules are `v1/alfa/discounts` and
`v1/alfa/taxes` (see [Customers and configuration](../api/customers-and-configuration.md)).

## When it is used

A rule applies wherever the engine prices: the product page, the cards of a list, the cart and the checkout, the order
builder, the REST API, the products list's **Price** column, and the price index that lists filter and sort by. The
live prices follow a save at once; the stored prices follow as [What a save re-prices](#what-a-save-re-prices) says.

## A discount rule

### The Discounts list

The list opens sorted by the rules' order, top to bottom in the order they apply, and its sort list shows that order,
so a filter changed first keeps it. A line above the rows says how that order decides: "When several discounts match a product, they apply in their order, top to bottom. A discount set to
"Only this discount" applies alone, and when two such discounts match the same product, the higher one applies. One
exception: among discounts scoped to a place, the one of the place nearest the customer comes first. Drag a row, with
the list sorted by its order, to change it." Nothing reorders the rules by itself.

Besides the usual columns, **Period** says where each rule's period stands against the clock the pricing engine reads,
in UTC: **In its period**, "Expired on" with the date, or "Starts on" with the date, each date shown in the operator's
time zone, which is named beside it. An expired rule is marked amber and one not started yet blue. A rule whose end is
the very moment is still in its period. The filter **Select period** offers **In its period**, **Expired** and **Not
started yet**, with the engine's own conditions, so the list and the engine never disagree about a rule
(`RulePeriod`). A published rule outside its period lowers no price; the price check lists such rules too. **Filters**
says whether the shop's filters offer the rule, its **In the shop's filters** switch: a check mark, or No (see
[The discount filter in the shop](#the-discount-filter-in-the-shop)).

### The Discount tab

**Name** is the rule's name for staff; **Customer label**, when filled, is what shoppers see on the sale badge and in
the price breakdown. Then:

| Field | What it holds |
|---|---|
| **Value** | How much the rule takes off. With **Type** **Percentage**, 0 to 100; with **Amount**, 0 or more, and more than the price simply takes the whole price. Never negative: a discount is not a surcharge. |
| **Type** | **Amount** or **Percentage** (the default). An amount is taken from each piece. |
| **Apply before tax** | **Before Tax** (the default) or **After Tax**: the stage it is taken in |
| **Behavior** | **Only this discount** (the default), **Combined** or **One after another**; see [Pricing](./pricing.md#when-several-discounts-or-taxes-apply-the-behaviour) |
| **Start date**, **End date** | The period. A save refuses a period whose end is not after its start: "The end of the discount's period must be after its start." |
| **In the shop's filters** | **Yes** (the default) or **No**: whether shoppers see the rule as a choice in the shop's filters (below) |

The dates are Joomla calendars, typed and shown in the operator's time zone and in the date order of their
administrator language, and stored in UTC.

### The discount filter in the shop

A storefront list can be narrowed to the products whose price comes from chosen discount rules now (see
[The stored price index](./pricing.md#the-stored-price-index)). Two settings decide where shoppers see such a rule as
a choice:

- The rule's own **In the shop's filters**. **Yes**: shoppers see the rule as a choice in the shop's filters (the
  **Discount** section of a filters module) while it gives a price to products of the list. **No**: it is never offered
  there, and the list's bar does not show it.
- Options > General > Catalog, **Discount filter**: **Show** (the default) or **Hide**. Hidden, no filter of the shop
  shows a discount, whatever a filters module or a rule says.

Neither stops a list from being narrowed to a rule: a **Products** menu item's preset still lists the products of its
rules, and so does the REST catalogue's `filter[discount]`. The list's bar shows the rules that narrow it only when the
shop shows the discount filter and every one of them is set to **Yes**; otherwise the bar carries the filter unseen, as
a hidden field, so a submit of the bar keeps the list the menu item made. The filters module's own side is on
[The filters module](../modules/filters.md); over the REST API the switch is the discount's `filterable` (see
[Customers and configuration](../api/customers-and-configuration.md)).

### Applies to

The second part of the tab, **Applies to**, holds what the rule reaches, each kind with its exception right under it,
then the parts without one, then the new products:

| Field | What it reaches |
|---|---|
| **Categories** | The products of these categories, as the products are linked to them; **All Categories** reaches every category |
| **Except: categories** | Products in these categories are never reached, whatever the scope takes in, also when they are in a category above or under **Products** |
| **Products** | These products alone, within the rule's categories and manufacturers. A row names the whole product or one of its variants, which the rule then reaches alone. No product named: every product the other parts take in. |
| **Except: products** | Products the rule never reaches, whatever its scope takes in, also when **Products** names them. A row naming the whole product leaves it out with every variant; a row naming a variant leaves that variant out alone, and the rule keeps the product and its other variants. |
| **Manufacturers** | The products of these manufacturers; **All Manufacturers** reaches every one |
| **Places** | A visitor at one of these places or at a place inside it (a rule for a country reaches its regions and towns); **All Places** |
| **Allowed user groups** | A visitor in one of these groups. A group includes every group under it, and Public includes every shopper, guests too. **All User Groups** |
| **Allowed users** | One of these accounts; **All Users** |
| **Newly added products** | **Applies to new products too** (the default), **Not applied to new products, for the days set in Options > General > Products**, or **Not applied to new products, for this many days:** with **Days a product counts as new for this rule** (30 unless changed, at least 1) |

An exception always wins: a product or a variant that **Except: products** names, or a product in a category under
**Except: categories**, is left out whatever the other lists say. A save that names the same entry in both lists of one
kind is saved as it is, with a warning in the administrator's language that names the entries and says the exception
wins:

- for products, "These products or variants are under Products while Except: products names them, or names their whole
  product", the names, then "The rule was saved as it is; the exception wins, so the rule does not reach them.";
- for categories, "These categories are both under Categories and under Except: categories", the names, then "The rule
  was saved as it is; the exception wins, so the rule does not reach their products."

A whole product under **Products** with one of its variants under **Except: products** is no clash: the variant is left
out and the rule keeps the rest. A product under **Products** whose category is under **Except: categories** is not
warned about, as the fields' descriptions say the exception wins. A variant is named "Product: Variant". The REST API
gets no warning.

Each row of **Products** and **Except: products** has a **Product** picker and a **Variant** select. The select lists
**The whole product** and the product's current variants by their labels, an unpublished one marked "(unpublished)".
Before a product is picked it says "Pick a product to choose one of its variants; until then the row names the whole
product."; for a product without variants, "This product has no variants: the row names the whole product." When the
row's product changes, the server draws the cell again for the new product, and an answer for a product the row no
longer holds is dropped. A variant a row names that is no longer a variant of its product stays selected, marked
"(no longer a variant of this product)", and the save refuses it, naming the rows: "These rows name a variant their
product does not have now", then "Choose the variant again, or the whole product. Nothing was saved."

**Allowed users** is a search, as a price row's **User** is: type the first 2 or more letters of a name, a username or
an e-mail, and at most 100 accounts whose name, username or e-mail begins with them are offered, by name (see
[The User of a row](./pricing.md#the-user-of-a-row)). A user group or an account deleted since stays on its part,
marked "#45 (deleted)", so saving the form unchanged never widens the rule.

To leave one variant out of every rule rather than out of one, use the variant's own switch (see
[A product's and a variant's own switch](#a-products-and-a-variants-own-switch)).

### New products

Whether a product is new is one answer (`NewProducts`), read by the storefront's New label, the New arrivals filter
and the discount rules that leave new products out:

- First the product's own choice, **New label** on its **Labels** tab: **As the shop**, **Yes** (always new, however
  old) or **No** (never new, even the day it was made).
- As the shop, a product is new for the days set in Options > General > Products: **A product counts as new for**
  (days; 0: no product is new by its days) and **Counted from**, **The day it was made** or **The day it was
  published**.

A rule that leaves new products out leaves out the products that are new at the moment the price is worked out, by
the shop's days or by its own; a product set to **Yes** or **No** stands either way. The rule never changes the New
label. In the price index, the periods that end when a product stops being new are kept for a product as the shop; a
product set to **Yes** or **No** is priced the same throughout. A save of the Options that changes **A product counts
as new for** or **Counted from** has the background work rewrite the list's prices of the products it moves, while such
a rule is published (see [Pricing](./pricing.md#when-it-is-rebuilt)).

### Reach

The toolbar of a saved rule has **Reach**. It opens, in a modal, the published products the rule reaches now, as the
prices apply it: its categories, manufacturers and products, without the products it excludes, the products excluded
on their own and the new products it leaves out. Places, user groups and customers narrow the shoppers, not the
products, so they do not change the list. A product is listed when the rule takes in a unit of it: the product itself
while its own switch lets the rules apply, or a published variant the rule takes in, its exceptions do not leave out and
whose own switch takes the rules. So a product excluded from all rules is listed when a variant of it is set to
**Apply**. Under a product the rule names by its variants, the list says "Only the variants: ..." or "Except the
variants: ...".

The list is the products list's own layout, with its search, filters, ordering and paging, kept apart from the products
screen's; the rule and the published state are fixed. A product's name opens its form in a new tab, so the rule's form
stays as it is. The products list's filter **Reached by discount rule** lists the same set (see
[Products in the administrator](./products-admin.md)).

Above the list:

- the count, read live: "Reaches no published product.", "Reaches one published product." or "Reaches 12 published
  products." The count stops at 2,000 (`DiscountReach::DISPLAY_BOUND`): past it, "Reaches 2000+ published products.
  The count stops there; the list below pages through all of them.";
- the rule's standing when it lowers no price: "The rule is not published, so it lowers no price.", "The rule's period
  has ended, so it lowers no price.", or "The rule's period has not started, so it lowers no price yet.";
- "Live, from the rule as last saved: changes on the rule's form that are not saved yet are not in this list. ..."

Reach lists what the rule's scope reaches. A product whose own sale replaces the rules is listed too, though its price
does not come from the rule; the storefront's discount filter lists only the products whose price does (see
[The stored price index](./pricing.md#the-stored-price-index)).

### Check again: the reach check

For a user who may edit discounts, **Reach** is a split button whose menu holds **Check again**. It checks the saved
rule against the others, and the card **Reach check** in the form's side column shows the result with its date
("Checked on" and the date):

- "One product of its manufacturers stays out because it is not in the rule's categories." (or how many), a link to
  them, when the rule names both categories and manufacturers;
- for a rule set to **Only this discount**: "Set to only this discount, it replaces the rules before it and stacks with
  none."; otherwise each published rule in its period that it combines with on a product, "Stacks with ... on 3
  products." with **Open the rule**, or "No other rule combines with it on a product." Two rules stack on a product only
  where both take in one same unit, the product itself or a variant, and both are set to **Combined** or **One after
  another**;
- "4 products excluded by the rule, 2 excluded on their own.": by the rule, the products its exceptions or its new
  products choice leave out, and a product it names only by variants it takes in none of; on their own, the ones a
  product's or a variant's own switch leaves out. No product is counted in both.

Before the first check the card says "Not checked yet. Reach > Check again compares the saved rule with every other
combining rule in its period and counts the products its scope leaves out. A small check is done at once; a large one
is worked out in the background and shown here when it is ready." The check first weighs its work: the products the
rule reaches, read up to 2,001, times one more than the rules it is compared with. Within 2,000 such pairs
(`DiscountReach::WORK_NOW`) it is done in the request; otherwise the rule's own background job, `discount.reach`, does it
in steps (20 rules compared first, then as many as the time the last step took allows) and keeps it, and the card follows
it ("Being worked out in the background, 40% done; this card follows it."). A second ask joins the job waiting or
running. The check is of the rule as last saved, and a save, a publish, an unpublish or a delete of the rule forgets it.

## A product's and a variant's own switch

The product form's tab **Pricing & Combinations** has **Discount rules** above the price rows: **Apply** (the default)
or **Excluded from all rules**. With **Excluded from all rules** no discount rule applies to the product, whatever the
rules say: the product wins over the rules. Sales on the price rows are not rules and stay.

The variants follow the product, unless a variant has its own setting: in the variant's Studio, tab **Pricing**, above
its price rows, **Discount rules** offers **As the product** (the default), **Apply** and **Excluded from all rules**.
**Apply** takes the rules that reach the variant even while its product is excluded; **Excluded from all rules** takes
none. The variant's price rows in the Studio say which rules apply under the switch as it is set on the screen, before
the save (see [The rules a row takes now](./pricing.md#the-rules-a-row-takes-now)). In the product's variants grid, and in
the price window, each row's **After discounts** follows its own variant's switch: the grid works out the product's
figures and one more set for each switch its variants hold, at most two more whatever the number of variants.

A variant whose own switch is set, or that a rule names, is priced apart in the price index, with a row of its own (see
[The stored price index](./pricing.md#the-stored-price-index)).

## Taxes

### The Taxes list

A product's taxes are read by their ordering, then id, the rules scoped to a place nearest place first, as
[Pricing](./pricing.md#when-several-discounts-or-taxes-apply-the-behaviour) says. A tax's ordering is its place in the
**Taxes** list, which opens sorted by it (its sort list shows that order), top to bottom in the order the taxes apply,
under the line "When several taxes match a product, they apply in their order, top to bottom. A tax set to "Only this
tax" applies alone, and when two such taxes match the same product, the higher one applies. One exception: among taxes
scoped to a place, the one of the place nearest the customer comes first. Drag a row, with the list sorted by its
order, to change it." Nothing
reorders the taxes by itself.

### The tax form

The tab **Taxes** holds **Name**, **Value** (the rate, in percent), **Behavior** (**Only this tax**, the default,
**Combined** or **One after another**), **Description**, the scope (**Categories**, **Products**, **Manufacturers**,
**Places**, **Allowed user groups**, **Allowed users**) and the period, **Publish up** and **Publish down**. A save
refuses a period whose end is not after its start: "The end of the tax's period must be after its start."

**Products** reaches those products alone, within the tax's categories and manufacturers; no product named, every
product the other parts take in. A row names a whole product: a tax names no variant. A tax has no exceptions, no new
products choice and no switch.

### Giving one product another rate

The first tax that reaches a product applies when it is **Only this tax**. To give one product a rate its category
does not have, for example books at 6% and one book at 24%:

1. Make a tax of 24% whose **Products** names that book.
2. Keep it **Only this tax**.
3. Drag the new tax above the books' tax in the **Taxes** list, which opens sorted by the order (after sorting it
   another way, sort it by its order again to drag).

The book is taxed 24% and the other books keep 6%. The field's description says the same.

## What a save re-prices

A save, a publish, an unpublish or a delete of a discount or a tax rewrites the stored prices of the products it
reaches, before the change and after it, within the request's budget; the rest is left to the background work. The
operator is told what was done, for example "The catalogue prices of 12 products were worked out again." or "This
change reaches many products: their catalogue prices are worked out by the background work."; the full list and the
budget are in [How much a request writes](./pricing.md#how-much-a-request-writes). The same change marks the price
check's result out of date, and a discount's stored reach check is forgotten.

## Deletes that would widen a rule

A rule with no entry on a part reaches every value of it, so a delete that would leave a rule's part empty would widen
the rule. Such deletes are refused, naming the rules, whatever the rules' state:

| Deleting | Refused when |
|---|---|
| A category | It is the last category of a discount's or a tax's scope ("Nothing was deleted: the selection is the last category scope of" and the rules), or any discount excludes it ("Nothing was deleted: the selection is excluded by" and the rules), since its products would then be reached through their other categories |
| A place, a manufacturer | It is the last of a rule's scope on that part |
| A product | It is the last product a discount's or a tax's **Products** names, a discount's row naming one of its variants included ("Nothing was deleted: the selection is the last product scope of" and the rules) |
| A variant | A discount's **Products** names no other product or variant ("Not removed: the discount rules", their names, "name no product but these variants, and without them they would reach every product their other parts take in. Name another product or variant under each rule's Products first, or delete the rule.") |
| A user group, in Joomla | It is the last user group of a rule ("The group was not deleted: it is the last user group of" and the rules), or price rows are for it. Joomla deletes the groups under a group with it, so they are judged with it, and the message names them ("Joomla deletes the groups under a group with it, so these were judged with it:" and the groups). |

Otherwise the rows that name the deleted thing go with it: a variant deleted, or archived for its order history, leaves
both of a discount's product lists in the same transaction. Joomla does not let the delete of an account be refused: a
rule that names only a deleted account reaches nobody, its forms keep the account marked "#45 (deleted)", and a
notification, "A deleted account (#45) is still named by rules or prices", names the rules and counts the price rows
still for it.

## What can go wrong

| What you see | The usual cause |
|---|---|
| A rule never lowers a product's price | A part of its scope does not match, an exception or its new products choice leaves the product out, the product's or the variant's own switch excludes it, the product's own sale replaces the rules, or the rule is outside its period. **Reach** lists what its scope reaches. |
| A rule saved with a warning | The same product, variant or category is in both lists of one kind: the exception wins |
| "These rows name a variant their product does not have now" | A variant named was deleted, or the row's product changed: choose the variant again, or the whole product |
| A variant cannot be removed | A discount names no other product or variant: name another one under its **Products**, or delete the rule |
| The **Reach** count says 2000+ | The count stops at 2,000; the list pages through every product |
| The reach check card shows an old result | It is the check of the rule as last checked; press **Check again** |
| One product's tax rate is not the one its own tax names | A tax higher in the **Taxes** list, set to **Only this tax**, reaches it first: drag the product's tax above it |

## Not documented yet

- The **Advanced** tab's sale badge (its positions, colours, class and corner) and how the storefront draws it.
- The **Variant** cell of a product row for an override or an extension: its layout (`form/field/discountvariant`) and
  the address that draws it again (`task=discount.variantCell`).
- The columns and filters of the **Reach** list beyond those named here.
