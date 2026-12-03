---
sidebar_position: 3
title: Customers and configuration
description: "The REST API routes for customers, customer groups, currencies, taxes, discounts, cart rules, places, payment and shipping methods, form fields and stock of Alfa Commerce."
---

# Customers and configuration

<AlfaVersion verified="2.3.0" />

Read [the overview](./overview.md) first. It has the rules every route follows.

Every resource on this page has the five standard routes, except stock movements, which can only be listed. For
each resource this page gives a body that creates a record, the fields a read returns, and what is special.

Where a body below has `translations`, its texts are under `en_gb`: put them under the key of your shop's default
content language (`el_gr` for Greek). A change that leaves the name out keeps the stored name (see
[Writing](./overview.md#writing)).

## Customers

`v1/alfa/users`. A customer is Alfa Commerce's own row for a Joomla user. Alfa Commerce makes that row by itself
for every new Joomla user, so a create is needed only for a user that has none.

```json
{"id_user": 248, "note": "VIP customer"}
```

**A list row holds:** `id`, `id_user`, `note`, `username`, `email`, `joomla_name`, `lastvisitDate`.

`filter[search]` finds the customers whose account's name, username or e-mail begins with it.

**One record holds:** `id`, `id_user`, `note`, `joomla_name`, `joomla_username`, `joomla_email`.

A customer has no state, so it cannot be moved to the trash. Deleting the row leaves the Joomla user. To create or
remove the Joomla user itself, use Joomla's own route `v1/users`.

`id_user` is required, and a create or change is refused with 400 and the reason when it names a Joomla user that
does not exist, the id 0, or a user that another customer record already names. The administrator's customer form
follows the same rule.

### A customer's credit

The customer screen's **Credit** tab: the balance of the customer's credit account and its entries, and its **Add
credit** and **Deduct credit**. `:id` is the customer's id (the profile), not the Joomla user's; the account is the
one of the profile's Joomla user (`id_user`).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/users/:id/credit` | The account: balance and entries, newest first | Customers: View |
| `POST v1/alfa/users/:id/credit/add` | **Add credit**: an entry that adds to the balance | Customers: Edit |
| `POST v1/alfa/users/:id/credit/deduct` | **Deduct credit**: an entry that takes from it. The balance never goes below zero. | Customers: Edit |

A write takes `amount` and `reason`, and goes through the ledger's manual entry, the tab's own
(`CustomerCreditLedger::manualEntry()`):

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/users/7/credit/add" \
  -d '{"amount": "30.00", "reason": "Late delivery compensation"}'
```

The answer is 200 with the account, and the entry just written in `meta.entry`:

```json
{"data": {"type": "users", "id": "7", "attributes": {
  "id": 7, "id_user": 248, "currency": "EUR", "balance": "30.00",
  "entries": [{"id": 51, "created": "2026-12-03 10:12:40", "amount": "30.00", "source_type": "manual",
               "source_id": null, "note": "Late delivery compensation"}]}},
 "meta": {"entry": {"id": 51, "amount": "30.00", "balance_after": "30.00"}}}
```

A deduction of 5.00 then answers the entry with `"amount": "-5.00"` and `"balance_after": "25.00"`. `amount` is in the
shop's currency, a number or a decimal string with at most that currency's decimals, never rounded; it is always
positive, the route saying which way. An entry is never changed or deleted: a mistake is put right by an entry the
other way.

Refused with 422 at its pointer, nothing written: no `amount`, one that is not a number (`/amount`: "send amount, a
number in the shop's currency."), one of 0 or below ("send a positive amount; the route says which way."), one with more
decimals than the currency has; no `reason` (`/reason`: "send reason, the text the entry is shown with."). The ledger's
own refusals answer 409 with its sentence: more than 10,000 in one entry ("Manual credit entries are capped at 10,000
per entry."), a deduction of more than the account holds. A profile without a Joomla user answers 409 ("This profile
has no linked account; there is no credit account to adjust."), and so does an entry that could not be written ("The
credit entry could not be recorded just now; nothing was changed."). A customer that does not exist answers 404.

How the shop pays orders with this credit, and gives it back with a credit note, is in
[Documents](../services/documents.md#credit); an order is paid from it with
[POST v1/alfa/orders/:id/credit-payments](./orders.md#pay-from-credit).

### A customer's addresses

The customer screen's **User Info** tab: the customer's saved addresses, and its **Add**, **Edit** and **Delete**.

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/users/:id/addresses` | The addresses, newest first | Customers: View |
| `POST v1/alfa/users/:id/addresses` | **Add**: a new address | Customers: Edit |
| `PATCH v1/alfa/users/:id/addresses/:addressId` | **Edit**: a change of an address's fields | Customers: Edit |
| `DELETE v1/alfa/users/:id/addresses/:addressId` | **Delete**: 204 | Customers: Edit |

An address is its fields by their names, the names of the shop's form fields (**Alfa Commerce**, **Form Fields**). A
fresh installation has `name`, `email`, `phone`, `country` (the id of a place), `address`, `city` and `postcode`:

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/users/7/addresses" \
  -d '{"fields": {"name": "Maria Papadopoulou", "email": "maria@example.com", "phone": "2101234567",
                  "country": 85, "address": "Ermou 12", "city": "Athens", "postcode": "10563"}}'
```

The answer is 201 with the address (shortened):

```json
{"data": {"type": "users", "id": "31", "attributes": {
  "id": 31, "label": "Maria Papadopoulou, maria@example.com, 2101234567", "used_in_orders": false,
  "fields": {"name": "Maria Papadopoulou", "address": "Ermou 12", "city": "Athens", "postcode": "10563"}}}}
```

`label` is how the tab names the address (its name and the next two fields that hold something), and `used_in_orders` whether an order names it. The fields are checked by the
form the tab shows, made for this customer (`UserInfoHelper::adminValues()`): a field a condition hides is left out,
and a required field missing, or a value its field refuses, answers 422 at `/fields` with the form's sentence. `fields`
that is not an object answers 422 at `/fields` ("send fields, an object of the address's fields by their names."). The
same values as an address the customer already has name that address, and the answer is 201 with its id.

A `PATCH` takes the fields to change, merged into the address, and answers 200. An address an order names is never
changed, since the order keeps the address it was placed with: the edit is saved as a new address, the answer is 201
with it, and `meta.warnings` says so (`saved_as_new`: "The address is kept as an order names it; the edit was saved as
address 32."). A `DELETE` of an address an order names answers 409 ("This entry is used in an order and cannot be
deleted.") and keeps it. An address that is not the customer's answers 404, and so does a customer that does not
exist.

## Customer groups

`v1/alfa/usergroups`. A customer group is a Joomla user group with Alfa Commerce's price settings on it. Alfa
Commerce makes the row by itself for every new Joomla group.

A customer group's price settings are the object `prices_display`:

```json
{
  "usergroup_id": 10,
  "prices_enable": "0",
  "prices_display": {
    "base_price_show": "0",
    "base_price_show_label": "0",
    "base_price_with_discounts_show": "0",
    "base_price_with_discounts_show_label": "0",
    "discount_amount_show": "0",
    "discount_amount_show_label": "0",
    "tax_amount_show": "0",
    "tax_amount_show_label": "0",
    "base_price_with_tax_show": "0",
    "base_price_with_tax_show_label": "0",
    "final_price_show": "0",
    "final_price_show_label": "0",
    "price_breakdown_show": "0"
  }
}
```

How `prices_display` is written:

- A `PATCH` changes only the settings of `prices_display` that it names, and keeps the others.
- A setting sent empty (`""` or `null`) is removed from the group, which then takes the shop's own setting. A group
  with no setting of its own answers `{}`.
- A create that leaves `prices_display` out gets a copy of the shop's settings, as Alfa Commerce gives every new
  customer group. A create that sends `"prices_display": {}` stores no setting of the group's own.

```json
{"prices_display": {"tax_amount_show": "1"}}
```

**A list row holds:** `id`, `usergroup_id`, `prices_enable`, `core_title`.

**One record holds:** `id`, `usergroup_id`, `prices_enable`, `prices_display`, `name`.

A delete here removes Alfa Commerce's row of the group, not the Joomla group. A Joomla group that is the last customer
group of a discount, a tax, a payment method or a shipping method, or that price rows are for, is not deleted, by
Joomla's Users screen or by its route `v1/users/groups`: the refusal names the rules and methods and counts the price
rows. A Joomla account those name alone is deleted all the same, and staff are told which rules, methods and price rows
still name it; they keep naming it, so they reach nobody rather than everyone.

## Currencies

`v1/alfa/currencies`. `code` is the three-letter code and is unique in the shop.

```json
{
  "name": "Test coin",
  "code": "TST",
  "number": 999,
  "symbol": "¤",
  "decimal_separator": ",",
  "thousand_separator": ".",
  "decimal_place": "2",
  "format_pattern": "{number} {symbol}",
  "state": 0
}
```

**A record holds, in a list and alone:** `id`, `name`, `code`, `number`, `symbol`, `decimal_place`,
`decimal_separator`, `thousand_separator`, `format_pattern`, `state`, `ordering`.

A fresh installation comes with a list of currencies. In it the euro has the id 47.

Deleting a currency that orders, item prices or places use is refused with 409 and the reason, and nothing is
deleted. The shop's default currency and its last published currency stay in service: a change that gives one of them
another `state` is refused with 400 and the reason.

Currencies, taxes, discounts, places, payment and shipping methods, form fields, form field groups, cart rules and
orders are deleted only while they are in the trash, as in the administrator. Move the record
to the trash first (`PATCH` with `state` -2), then delete it; a record in any other state answers 409 and nothing is
deleted. Stock locations, customers and customer groups have no trash step and are deleted in one call.
See [Status codes](./overview.md#status-codes).

## Taxes

`v1/alfa/taxes`. The rate is exact decimal text.

```json
{"translations": {"en_gb": {"name": "Tax 24%"}}, "value": "24", "behavior": "0", "state": 0}
```

**A list row holds:** `id`, `name`, `value`, `behavior`, `state`, `ordering`, `publish_up`, `publish_down`.

**One record holds also:** `desc`, `categories`, `items`, `manufacturers`, `places`, `users`, `usergroups`, and with
`include=translations` its `translations`.

**Related lists you can send:** `categories`, `items`, `manufacturers`, `places`, `users`, `usergroups`. They limit
where the tax applies. `items` are the ids of the products the tax reaches alone, within its categories and
manufacturers; none, every product the other parts take in. To give one product another rate than its category's, a
tax names it and comes before the category's tax in the Taxes list's order. Deleting the only product a tax names is
refused, naming the tax.

A period whose end is not after its start is refused (400). A change that alters prices can leave work for the price
index; the answer's `meta.tasks` lists it.

Reading a tax that does not exist answers 404.

## Discounts

`v1/alfa/discounts`.

```json
{
  "translations": {"en_gb": {"name": "10% off"}},
  "value": "10",
  "is_amount": 0,
  "behavior": 0,
  "apply_before_tax": 0,
  "state": 0
}
```

**A list row holds:** `id`, `name`, `value`, `is_amount`, `behavior`, `apply_before_tax`, `new_products`,
`new_days`, `filterable`, `state`, `ordering`, `publish_up`, `publish_down`.

**One record holds also:** `name_customer`, `categories`, `manufacturers`, `items`, `places`, `users`, `usergroups`,
`excluded_items`, `excluded_categories`, and with `include=translations` its `translations`.

**Related lists you can send:** `categories`, `manufacturers`, `items`, `places`, `users`, `usergroups`,
`excluded_items`, `excluded_categories`.

**Products and exceptions.** `items` (the form's **Products**) and `excluded_items` (**Except: products**) read as
lists of units, each `{"item_id": 42, "combination_id": null}`: a product whole (`combination_id` null) or one of its
variants. A write takes the same objects, or plain product ids, a plain id naming the product whole. A rule that names
products reaches those alone within its other parts: a product named whole with every variant, a variant named alone
without its product's own price or its other variants. An exception always wins: a product named whole is left out
with every variant, a variant alone is left out while the rule keeps the product and its other variants.
`excluded_categories` (**Except: categories**) are the ids of categories whose products the rule never reaches. A
variant its row's product does not have is refused, naming the rows, and nothing is saved. A product's own switch
(`discount_rules` of [Items](./catalogue.md#items)), and a variant's, takes it out of every rule whatever the lists
say.

```json
{"items": [{"item_id": 42, "combination_id": null}, {"item_id": 57, "combination_id": 305}],
 "excluded_items": [{"item_id": 42, "combination_id": 301}], "excluded_categories": [12]}
```

**New products.** `new_products` is `0` (**Applies to new products too**, the default), `1` (**Not applied to new
products, for the days set in Options > General > Products**) or `2` (**Not applied to new products, for this many
days:**, with `new_days`, the rule's own days, a whole number of 1 or more). A product's own choice of the New label
(`new_label` of [Items](./catalogue.md#items)) counts first: a product set always new is always left out, one set never
new is always reached.

**In the shop's filters.** `filterable` (**In the shop's filters**, on the form's **Discount** tab) is `1`, the
default, or `0`. With `1` the shop's filters may offer the rule: a filters module's Discount section lists it while it
prices products of the list. With `0` it is never offered there, and the list's bar does not show it; a menu item's
preset can still list its products. A create that leaves it out takes `1`, and a `PATCH` that leaves it out keeps the
rule's own. While Options > General > Catalog, **Discount filter**, is **Hide**, no filter of the shop offers a rule,
whatever `filterable` says. Neither changes `filter[discount]` of the storefront list, which lists the products of the
rules it names whatever they say (see [The filters of each list](./overview.md#the-filters-of-each-list) and
[Discount rules and taxes](../services/discounts.md)).

**The sale tag.** A write takes the fields of the discount's sale tag as its form's Advanced tab keeps them:
`tag_list_slot` and `tag_item_slot` (the places of a card and of the product page, empty for **Not shown**, the
default), `tag_corner` (`top-left`, the default, `top-right`, `bottom-left` or `bottom-right`, counted where the tag
sits in the image), `tag_bg`, `tag_color` and `tag_class`. A read does not return them.

A period whose end is not after its start is refused (400). Deleting the only product or the only variant a discount
names under Products is refused, naming the rule.

Reading a discount that does not exist answers 404.

### Reach

The rule's **Reach**, as the card of its form shows it (see [Reach](../services/discounts.md#reach) and
[Check again](../services/discounts.md#check-again-the-reach-check)):

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/discounts/:id/reach` | The rule's reach now, and its last check | Discounts: View |
| `POST v1/alfa/discounts/:id/reach` | **Check again**, through the card's own code (`DiscountReach::checkAgain()`) | Discounts: Edit |

```json
{"data": {"type": "discounts", "id": "9", "attributes": {
  "id": 9,
  "reached": {"count": 214, "more": false},
  "standing": {"published": true, "period": "active"},
  "check": {"id": 9, "behavior": 1, "outside": 3,
            "exclusions": {"by_rule": 4, "own": 2},
            "stacks": [{"id": 12, "name": "Winter sale", "count": 3, "url": "..."}],
            "compared": 2, "computed_at": "2026-12-03 09:40:11"}}}}
```

| Key | What it is |
|---|---|
| `reached` | The published products the rule reaches now, read live: `count`, up to 2,000, and `more`, true past it |
| `standing` | `published`, and `period`: `active`, `expired` or `upcoming`. A rule not published or out of its period lowers no price. |
| `check` | The last check, `null` before the first. A save, a publish, an unpublish or a delete of the rule forgets it. |
| `check.behavior` | The rule's behaviour when it was checked: 0 **Only this discount** (it is then compared with no rule), 1 **Combined**, 2 **One after another** |
| `check.outside` | The products of the rule's manufacturers that its categories leave out; `null` when it does not name both |
| `check.exclusions` | `by_rule`, the products its exceptions or its new products choice leave out; `own`, the products a product's or a variant's own switch leaves out |
| `check.stacks` | Each rule it combines with on a product: `id`, `name`, `count` (the products), `url` (the rule's form in the administrator) |
| `check.compared`, `check.computed_at` | How many rules it was compared with, and when the check was made (UTC) |

A `POST` with no body checks the rule as last saved. A small check is done in the request: the answer is 200, the read
above with the new check. A large one is worked out by the rule's background job (`discount.reach`): the answer is 202,
with the job's address in `Location` (`v1/alfa/tasks/40`), `Retry-After` in seconds, and
`"meta": {"reach": {"state": "working", "job_id": 40, "percent": 40}}`. Send the `POST` again after `Retry-After`: each
ask moves the job on, joins it rather than starting another, and answers 200 once the check is done. A check that cannot
be done answers 409 ("The reach check could not be done; the log says why."). A rule that does not exist answers 404.

## Cart rules

`v1/alfa/cartrules`. A cart rule is a promotion applied in the cart. `code` is unique in the shop; a rule without
a code applies by itself.

```json
{"translations": {"en_gb": {"name": "Summer offer"}}, "code": "SUMMER", "discount_class": "order", "state": 0}
```

**A list row holds:** `id`, `name`, `code`, `discount_class`, `action`, `action_value`, `priority`, `highlight`,
`usage_limit_total`, `used_count`, `state`, `publish_up`, `publish_down`.

**One record holds also:** `name_customer`, `description`, `max_discount_amount`, `discount_base`,
`exclude_discounted`, `overridden_lines`, `min_amount`, `min_amount_tax_incl`, `min_amount_base`,
`combines_product`, `combines_order`, `combines_shipping`, `usage_limit_per_user`, `created`, `modified`,
`allowedUsers`, `allowedUserGroups`, `groups`, and with `include=translations` its `translations`. It has no
`used_count`.

**Related lists you can send:** `allowedUsers`, `allowedUserGroups`, `groups`.

A cart rule is published (1), unpublished (0) or in the trash (-2). A rule in the trash applies to no cart; orders
placed with it keep what it gave them. The list leaves the trash out unless `filter[state]` is -2. A rule is deleted
only from the trash: move it there first (`PATCH` with `state` -2), then delete it. Reading a cart rule that does not
exist answers 404.

## Places

`v1/alfa/places`. A place is a country, a region inside it or a town, in one tree (see
[Countries and regions](../services/countries-and-regions.md)).

```json
{"translations": {"en_gb": {"name": "Testland"}}, "code2": "QZ", "code3": "QZL", "state": 0}
```

**A list row holds:** `id`, `name`, `code2`, `code3`, `subdivision_code`, `currency_id`, `currency_name`,
`parent_id`, `state`, `ordering`, `source_key`, `source_retired`.

**One record holds:** the same without `currency_name`, and with `include=translations` its `translations`; a list
takes `include=translations` too.

`currency_id` and `currency_name` are the place's own currency, as stored: `0` and an empty name for a place left on
**From the parent place**, which takes the currency of the nearest place above it that has one (see
[Countries and regions](../services/countries-and-regions.md#the-countriesregions-screen)). A write sends `0` to have
the place take its parent's.

- `name` follows the request's language, else the shop's default content language. A write gives the name per
  language in `translations`, as every translated resource does; a create needs it in the shop's default content
  language.
- `source_key` is the place's key in Alfa Commerce's list of countries and regions, `null` for a place the shop made,
  and `source_retired` the day the shop learned the list no longer has the place, `null` while it has it. Both are read
  only: a write that sends either is refused with 422, and nothing is saved.
- A country (no `parent_id`) needs `code2` (two letters) and `code3` (three letters), stored in capitals, and has
  no `subdivision_code`. A place inside a country (`parent_id` set) stores neither `code2` nor `code3`: codes sent
  for it are dropped. It may carry `subdivision_code`, its ISO 3166-2 code: its country's two letters, a hyphen and
  one to three letters or digits. A country sent without its codes, or a code of another country, is refused with the
  reason.
- `filter[search]` finds the places whose name, in the request's language, holds it, or whose code is it; a
  country's two letters followed by a hyphen, and more, find the regions whose ISO 3166-2 code begins with it.
- A place that an order or a customer's address uses is never deleted: the `DELETE` answers 409 naming each such place
  with how many orders and customer addresses use it, and nothing is deleted; unpublish it instead. Deleting a place
  that has places inside it is refused with 409, naming them, unless they are deleted with it. Deleting the last place
  a discount, a tax, a payment method or a shipping method names (the rule would then apply in every place, the method
  would serve every place once it is saved again) is refused with 409, naming them.

## Payment methods

`v1/alfa/paymentmethods`. A payment method is the record a shopper picks at checkout. `type` is the element of
the payment plugin that does the work. See [Payment plugins](../plugins/payment-plugins.md).

```json
{
  "translations": {"en_gb": {"name": "Bank transfer"}},
  "type": "standard",
  "state": 0,
  "show_on_product": 1,
  "color": "rgba(0, 0, 0, 1)",
  "bg_color": "rgba(214, 214, 214, 1)"
}
```

A create without `color` and `bg_color` takes the colours the method's edit form sets by default.

**A list row holds:** `id`, `name`, `type`, `color`, `bg_color`, `show_on_product`, `fee_amount`, `fee_percent`,
`ordering`, `state`.

**One record holds also:** `categories`, `manufacturers`, `places`, `users`, `usergroups`, `fee_entry_mode`,
`fee_taxes`, `medias`, and with `include=translations` its `translations`.

**Related lists you can send:** `categories`, `manufacturers`, `places`, `users`, `usergroups`. They limit where
the method is offered.

**The method's fee.** `fee_amount` is a fixed amount in the order's currency and `fee_percent` a percentage of the
order total before the fee; the fee is both added together, and `0` for both means no fee. `fee_entry_mode` says what
the figures mean: `tax_included` (the customer pays them with the tax inside, and the percentage is taken of the
total with tax) or `tax_excluded` (the tax is added on top, and the percentage is taken of the total without tax).
`fee_taxes` lists the tax rules the fee is taxed with (none: no tax on it). None of the four is needed: a method
created without them charges no fee, a `PATCH` keeps each of the four it does not send, and `fee_entry_mode` left
out or sent empty is `tax_included` for a new method and the method's own otherwise. A figure below 0, or a
percentage above 100, is refused with the reason and nothing is saved. See
[A payment method's fee](../services/payments-and-shipments.md#a-payment-methods-fee).

```json
{"fee_amount": "2.00", "fee_percent": "0", "fee_entry_mode": "tax_included", "fee_taxes": [3]}
```

Deleting a method that an order used is refused with 409 and the reason, and nothing is deleted. See
[Status codes](./overview.md#status-codes) for the cases.

The payments of one order are not here. They are under the order: see
[Orders](./orders.md#payments).

## Shipping methods

`v1/alfa/shipmentmethods`. As payment methods, with three more fields: `price_entry_mode` says whether the method's
prices were typed with tax (`tax_included`) or without (`tax_excluded`), `shipping_tax_mode` (**Shipping tax**) says
how the tax on its charge is worked out, and `taxes` lists the taxes its charge is taxed with under `fixed` (none: no
tax on it).

`shipping_tax_mode` is `fixed` (the tax rules of `taxes`, whatever the order holds), `proportional` (**Proportional to
the items**: the charge is split by the value of the order's items at each tax rate, each item after its own discounts,
and each part is taxed at its own rate) or `highest` (**Highest rate of the items**: the whole charge at the highest
rate in the order). With these two, items with no tax take their part untaxed, an order of untaxed items only pays no
shipping tax, and products that are not shipped (downloads) take no part. A create that leaves it out takes
`proportional`, and a `PATCH` that leaves it out keeps the method's own. A cart reads the setting each time it is
priced; a placed order and its parcels keep the shipping tax they were placed with (see
[Orders](./orders.md#shipments)).

```json
{
  "translations": {"en_gb": {"name": "Standard delivery"}},
  "type": "standard",
  "price_entry_mode": "tax_included",
  "state": 0,
  "show_on_product": 1,
  "color": "rgba(0, 0, 0, 1)",
  "bg_color": "rgba(214, 214, 214, 1)"
}
```

**A list row holds:** `id`, `name`, `type`, `color`, `bg_color`, `show_on_product`, `price_entry_mode`,
`shipping_tax_mode`, `ordering`, `state`.

**One record holds also:** `categories`, `excluded_categories`, `manufacturers`, `places`, `users`, `usergroups`,
`taxes`, `medias`, and with `include=translations` its `translations`.

**Related lists you can send:** `categories`, `excluded_categories`, `manufacturers`, `places`, `users`,
`usergroups`, `taxes`. `categories` are the categories the method serves only (`0`: every category) and
`excluded_categories` the ones it does not deliver (none by default); each covers its subcategories. A `PATCH` that
does not send `excluded_categories` keeps them. See
[Shipping restrictions per category](../services/payments-and-shipments.md#shipping-restrictions-per-category).

**Taking a method out of the published state.** A `PATCH` that sets `state` to `0`, `2` or `-2` on a published method
is made at once, even when products' shipping lists then hold no published method. Those products cannot be shipped
until one of their methods is published again or they are given another; their lists do not change. The answer then
says how many in `meta.warnings`, `{code, title}`:

```json
{"meta": {"warnings": [{"code": "no_published_method", "title": "One product now has no published shipping method on its shipping list, so it cannot be shipped. Its list was not changed: it ships again when one of its methods is published, or when it is given another."}]}}
```

The back office asks before such a change; a `PATCH` over REST does not ask, and the answer says it. The list's
**Unpublish**, **Archive** and **Trash** over REST, `POST v1/alfa/shipmentmethods/state`, ask as the back office does:
a change that would leave products with no published method changes nothing and answers 409 with the count's
sentence, then "Nothing was saved. Send the change again with force=1 to confirm."; the same request with `?force=1` in
its address makes it. See [Payments and shipments](../services/payments-and-shipments.md).

**Delete and the products' shipping lists.** A product, or one of its variants, can ship with chosen methods only. A
`DELETE` of a method no such list names deletes it, once it is in the trash. One that lists name beside other methods
is refused with 409, saying how many products ship with it, until the request confirms it with `force=1`
(`DELETE v1/alfa/shipmentmethods/9?force=1`): it is then taken off those lists, and the products keep their other
methods. One that is the only method a product's list names is refused with 409 whatever is sent, since a list left
with no method would mean every method: give those products another method first, or set them to all methods.

## Form fields

`v1/alfa/formfields`. A form field is a field of the customer's details at registration and checkout. `type` is
the element of the form field plugin. `field_name` is unique in the shop. Both `name` and `field_label` are
needed in the default language. See [Form field plugins](../plugins/form-field-plugins.md).

```json
{
  "translations": {"en_gb": {"name": "Phone", "field_label": "Phone"}},
  "field_name": "phone_2",
  "type": "tel",
  "state": 0
}
```

**A list row holds:** `id`, `group_id`, `field_name`, `name`, `type`, `registration`, `billing`, `shipping`,
`unique`, `ordering`, `state`, `group_title`.

**One record holds also:** `field_label`, `field_description`, `users`, `usergroups`, `role` (what the field is to
the shop: `name`, `email`, `phone`, `country`, `address`, `city`, `postcode`, or null), `params` (the field type's
settings, in the request's language), and with `include=translations` its `translations`; it has no `group_title`.
A choice field's `params.options` are the values it takes, each with its text:
`{"options0": {"value": "apodeiksi", "text": "Receipt"}, "options1": {"value": "timologio", "text": "Invoice"}}`; an
order sends the value.

`role` is the shop's: a write leaves it as it is. The `name` and `email` fields are the shop's own: a write keeps their
`type`, `field_name` and published state, so they cannot be moved to the trash or deleted.

**Related lists you can send:** `users`, `usergroups`.

## Form field groups

`v1/alfa/formfieldgroups`.

```json
{"translations": {"en_gb": {"title": "Contact details"}}, "state": 0}
```

**A list row holds:** `id`, `title`, `description`, `ordering`, `state`, `field_count`.

**One record holds:** `id`, `title`, `description`, `ordering`, `state`, and with `include=translations` its
`translations`.

## Stock locations

`v1/alfa/locations`.

```json
{"title": "Warehouse", "location_type": "physical", "state": 0}
```

**A list row holds:** `id`, `title`, `name`, `location_type`, `capabilities`, `kind`, `is_default`, `state`,
`ordering`, `stock_units`, `stock_physical`, `stock_reserved`.

**One record holds also:** `owner_type`, `owner_id`, `created`, `created_by`, `modified`, `modified_by`, and
with `include=translations` its `translations`. It has no `stock_units`, `stock_physical` or `stock_reserved`.

## Stock movements

`GET v1/alfa/inventorymovements`. One route, a list. A stock movement is one recorded change of stock. Movements
are never changed or deleted: a correction is a new movement in the other direction, so there is nothing to write
here.

Filters: `filter[search]`, `filter[movement_type]`, `filter[location_id]`, `filter[date_start]` and
`filter[date_end]` (the movement's date, in UTC), `filter[item_id]` (the movements of one item),
`filter[combination_id]` (of one variant, 0 for the product's own), `filter[operation_id]` (of one stock operation,
the `operation_id` an adjustment answers) and `filter[source_type]` (of one source: `api`, `catalog_edit`, `order`
and the others).

**A row holds:** `id`, `item_id`, `combination_id`, `location_id`, `qty_change`, `movement_type`, `source_type`,
`source_id`, `source_line_id`, `operation_id`, `correlation_id`, `note`, `created`,
`location_title`, `item_sku`, `name`.

See [Stock](../services/stock.md) for what the movements mean.

## Not documented yet

- The meaning and the allowed values of fields such as `behavior`, `discount_class`, `action` and
  `location_type`. They are the values of the administrator form of the same record.
