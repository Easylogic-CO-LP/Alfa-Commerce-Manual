---
sidebar_position: 3
title: Customers and configuration
description: "The REST API routes for customers, user groups, currencies, taxes, discounts, cart rules, places, payment and shipping methods, form fields and stock of Alfa Commerce."
---

# Customers and configuration

<AlfaVersion verified="3.0.0" />

Read [the overview](./overview.md) first. It has the rules every route follows.

Every resource on this page has the five standard routes, except stock movements and reservations, which can only be
listed. For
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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The customer's id, Alfa Commerce's own row |
| `id_user` | integer | The id of the Joomla user the row is for |
| `note` | string | **Note**, the shop's own note on the customer; `""` for none, what a create that leaves it out stores |
| `joomla_name` | string | The Joomla user's name |
| `username`, `email` | string | List only. The Joomla user's username and e-mail address |
| `lastvisitDate` | date text or null | List only. The Joomla user's last sign-in, UTC; null for never |
| `joomla_username`, `joomla_email` | string | One record only. The Joomla user's username and e-mail address |

A customer has no state, so it cannot be moved to the trash. Deleting the row leaves the Joomla user. To create or
remove the Joomla user itself, use Joomla's own route `v1/users`.

Deleting the Joomla user (Joomla's `DELETE v1/users/:id`, or Joomla's **Users** screen) makes Alfa Commerce forget
the customer. The customer row, the saved addresses, the carts with their lines, the one-time action keys and the
user's place among the recipients of an order status's e-mail go. An address an order names stays as that order's
record, no longer the customer's, so it leaves the customer's addresses. The orders keep their customer, the name and
e-mail address they recorded, with the account link cleared. The credit account and its entries stay, with the
holder's name and e-mail address and the time of the deletion, and read at `GET v1/alfa/credit-accounts/:id` (see
[A customer's credit](#a-customers-credit)). See
[When a customer's account is deleted](../services/customer-account.md#when-a-customers-account-is-deleted).

`id_user` is required, and a create or change is refused with 422 at `/id_user` when it names a Joomla user that does
not exist, the id 0, or a user that another customer record already names. The administrator's customer form follows the
same rule.

### A customer's credit

The customer screen's **Credit** tab: the balance of the customer's credit account and its entries, and its **Add
credit** and **Deduct credit**. `:id` is the customer's id (the profile), not the Joomla user's; the account is the
one of the profile's Joomla user (`id_user`).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/users/:id/credit` | The account: balance and entries, newest first | Users: View |
| `POST v1/alfa/users/:id/credit/add` | **Add credit**: an entry that adds to the balance | Users: Edit |
| `POST v1/alfa/users/:id/credit/deduct` | **Deduct credit**: an entry that takes from it. The balance never goes below zero. | Users: Edit |
| `GET v1/alfa/credit-accounts/:id` | The account by the Joomla user id it is kept under, a deleted customer's included | Users: View |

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
  "id": 7, "id_user": 248,
  "holder": {"kind": "account", "name": "Maria Papadopoulou", "email": "maria@example.com", "deleted": null},
  "currency": "EUR", "balance": "30.00",
  "entries": [{"id": 51, "created": "2026-12-03 10:12:40", "amount": "30.00", "source_type": "manual",
               "source_id": null, "note": "Late delivery compensation"}]}},
 "meta": {"entry": {"id": 51, "amount": "30.00", "balance_after": "30.00"}}}
```

**The credit account**, as every credit answer carries it:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The route's id: the customer's id, or for `v1/alfa/credit-accounts/:id` the Joomla user id |
| `id_user` | integer | The Joomla user id the account is kept under |
| `holder` | object | Whose account it is, see below |
| `currency` | string | The code of the shop's default currency, the money of the account |
| `balance` | decimal text | The balance, at that currency's decimals; `"0.00"` for an account with no entry |
| `entries` | list of objects | The entries, newest first, see below |

**The holder** (`holder`):

| Field | Type | What it is |
|---|---|---|
| `kind` | string | `account` while the Joomla user exists; `deleted` once the Joomla user was deleted and the account is kept for the books |
| `name`, `email` | string | For `account`, the Joomla user's name and e-mail address now. For `deleted`, the ones the account kept when the user was deleted; `""` when the user is gone and the account kept neither |
| `deleted` | date text or null | When the Joomla user was deleted, UTC; null for `account`, and for a deleted holder whose time was not kept |

**An entry** (`entries`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The entry's id |
| `created` | date text | When it was written, UTC |
| `amount` | decimal text | Signed: positive adds to the balance, negative takes from it |
| `source_type` | string | What wrote it: `manual`, **Add credit** or **Deduct credit**; `credit_note`, a credit note paid into the account; `order`, an order paid from the credit, or that payment given back when it could not be completed |
| `source_id` | integer or null | The credit note's document id for `credit_note`, the order's id for `order`; null for `manual` |
| `note` | string | The text the entry is shown with: the reason of a manual entry; for `order`, a line that names the order |

A deduction of 5.00 then answers the entry with `"amount": "-5.00"` and `"balance_after": "25.00"`. `amount` is in the
shop's currency, a number or a decimal string with at most that currency's decimals, never rounded; it is always
positive, the route saying which way. An entry is never changed or deleted: a mistake is put right by an entry the
other way.

Refused with 422 at its pointer, nothing written: no `amount`, one that is not a number (`/amount`: "send amount, a
number in the shop's currency."), one of 0 or below ("send a positive amount; the route says which way."), one with more
decimals than the currency has; no `reason` (`/reason`: "send reason, the text the entry is shown with."). The ledger's
own refusals answer 409 with its sentence: more than 10,000 in one entry ("Manual credit entries are capped at 10,000
per entry."), a deduction of more than the account holds. A profile without a Joomla user answers 409 ("This profile
has no linked account; there is no credit account to adjust."). A customer that does not exist answers 404. An entry
that could not be written answers 500, "The credit entry could not be recorded just now; nothing was changed.".

`GET v1/alfa/credit-accounts/:id` reads an account by the Joomla user id it is kept under, the `id_user` of the
answers above, so it needs no customer row. It is how the account of a deleted customer is read: the account stays
for the books, its `holder` of kind `deleted`. The answer is the account as above, its `id` the route's, the user id. A
Joomla user with no entry yet reads with a balance of `"0.00"` and no entries. An id that is neither a Joomla user nor
a kept account answers 404.

A kept account takes no new entry: the ledger refuses every entry on it. **Add credit** and **Deduct credit** go by
the customer's row, which the deletion removed, so for a deleted customer they answer 404.

How the shop pays orders with this credit, and gives it back with a credit note, is in
[Documents](../services/documents.md#credit); an order is paid from it with
[POST v1/alfa/orders/:id/credit-payments](./orders.md#pay-from-credit).

### A customer's addresses

The customer screen's **User Info** tab: the customer's saved addresses, and its **Add**, **Edit** and **Delete**.

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/users/:id/addresses` | The addresses, newest first | Users: View |
| `POST v1/alfa/users/:id/addresses` | **Add**: a new address | Users: Edit |
| `PATCH v1/alfa/users/:id/addresses/:addressId` | **Edit**: a change of an address's fields | Users: Edit |
| `DELETE v1/alfa/users/:id/addresses/:addressId` | **Delete**: 204 | Users: Edit |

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

**An address:**

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The address's id |
| `label` | string | How the tab names the address, see below |
| `used_in_orders` | boolean | Whether an order names it; such an address is never changed or deleted (see below) |
| `fields` | object | Every field of the address by its form field's `field_name`, null where it holds nothing |

The `fields` of a fresh installation:

| Field | Type | What it is |
|---|---|---|
| `name`, `email`, `phone` | string or null | The name, the e-mail address and the phone number |
| `country` | integer or null | The id of a place (see [Places](#places)) |
| `address`, `city`, `postcode` | string or null | The street address, the town and the postcode |

A form field the shop adds is there under its own `field_name`.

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

## User groups

`v1/alfa/usergroups`. A user group here is one of Joomla's user groups, with Alfa Commerce's price settings on it. Alfa
Commerce makes the row by itself for every new Joomla group.

A user group's price settings are the object `prices_display`:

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
  user group. A create that sends `"prices_display": {}` stores no setting of the group's own.

```json
{"prices_display": {"tax_amount_show": "1"}}
```

**A list row holds:** `id`, `usergroup_id`, `prices_enable`, `core_title`.

**One record holds:** `id`, `usergroup_id`, `prices_enable`, `prices_display`, `name`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The row's id |
| `usergroup_id` | integer | The id of the Joomla user group the row is for |
| `prices_enable` | string | **Prices**: `"1"` the group's own price settings are used, `"0"` (the default) they are not. A group includes every group under it, and Public includes every shopper, guests too |
| `core_title` | string | List only. The Joomla group's title |
| `name` | string | One record only. The Joomla group's title |
| `prices_display` | object | One record only. The group's price settings, see below |

**The price settings** (`prices_display`). A customer's prices follow the nearest of the customer's groups whose
`prices_enable` is `"1"`: the deepest in Joomla's tree of groups, then the higher id. With none, the shop's own
settings apply (**Options**, **Price Display Settings**), where everything is hidden but the final price and its label.
Each setting is `"1"` **Show** or `"0"` **Hide**; a setting the group does not have follows the shop's.

| Setting | Type | What it shows |
|---|---|---|
| `base_price_show` | string | **Show Base Price**: the price before discounts |
| `base_price_with_discounts_show` | string | **Show Subtotal**: the price after discounts, before tax |
| `discount_amount_show` | string | **Show Discount**: the discount |
| `tax_amount_show` | string | **Show Tax**: the tax |
| `base_price_with_tax_show` | string | **Show Base + Tax**: the price before discounts, with tax |
| `final_price_show` | string | **Show Final Price**: the price the customer pays |
| `price_breakdown_show` | string | **Show Price Breakdown**: the price worked out step by step |
| each `..._show_label` | string | **Show Label**: the label next to that amount |

A delete here removes Alfa Commerce's row of the group, not the Joomla group.

**When a Joomla group is deleted**, by Joomla's Users screen or by its route `v1/users/groups`, its row here, the
group's price display, is deleted with it. Joomla deletes the groups under a group with it, and the rows of those go
too. The card **Users & groups** of Tools (**Maintenance**), and an installation or update of Alfa Commerce, remove the
row of any group that Joomla no longer has.

A Joomla group that is the last customer group of a discount, a tax, a payment method or a shipping method, or that
price rows are for, is not deleted: the refusal names the rules and methods and counts the price rows. The groups under
it are judged with it, and the refusal names them. A product, a category, a cart rule, a form field or an order
status's document rule that names a deleted group keeps its number, shown on its form as "#12 (deleted)", so saving the
form never opens it to every group. A Joomla account those name alone is deleted all the same, and staff are told which
rules, methods and price rows still name it; they keep naming it, so they reach nobody rather than everyone.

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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The currency's id |
| `name` | string | The currency's name |
| `code` | string | The three-letter code, unique in the shop |
| `number` | integer | **Global Currency Number**, the currency's number; needed |
| `symbol` | string | The symbol |
| `decimal_place` | integer | **Monetary Decimal Places**, 0 to 8: the decimals of its amounts; 2 when a create leaves it out |
| `decimal_separator`, `thousand_separator` | string | The characters a price is written with between the whole part and the decimals, and between thousands; `,` and `.` when a create leaves them out |
| `format_pattern` | string | How a price is written: `{number}` is the figure, `{symbol}` the symbol, and the pattern must hold `{number}`. One pattern serves positive and negative figures. `{number}{symbol}` when a create leaves it out |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, 2 archived, -2 in the trash |
| `ordering` | integer | The currency's ordering number |

A create that leaves out `decimal_place`, a separator or `format_pattern` gets the value the edit screen starts with,
as above. A `decimal_place` outside 0 to 8 is refused with 422 at `/decimal_place`, and a pattern without `{number}` at
`/format_pattern`, each with the sentence the screen shows: `Decimal places must be a whole number between 0 and 8`,
naming the figure sent, or `Format pattern is required to contain '{number}'`. A `PATCH` that leaves any of them out
keeps the currency's own. A `code` another currency has is refused with 422 at `/code`, on a create and on a change:
"Another currency already has the code EUR. Nothing was saved.".

A fresh installation comes with a list of currencies. In it the euro has the id 47.

Deleting a currency that orders, item prices or places use is refused with 409 and the reason, and nothing is
deleted. The shop's default currency and its last published currency stay in service: a change that gives one of them
another `state` is refused with 422 at `/state` and the reason, and its `DELETE` with 409 and the reason.

Currencies, taxes, discounts, places, payment and shipping methods, form fields, form field groups, cart rules and
orders are deleted only while they are in the trash, as in the administrator. Move the record
to the trash first (`PATCH` with `state` -2), then delete it; a record in any other state answers 409 and nothing is
deleted. Stock locations, customers and user groups have no trash step and are deleted in one call.
See [Status codes](./overview.md#status-codes).

## Taxes

`v1/alfa/taxes`. The rate is exact decimal text.

```json
{"translations": {"en_gb": {"name": "Tax 24%"}}, "value": "24", "behavior": "0", "state": 0}
```

**A list row holds:** `id`, `name`, `value`, `behavior`, `state`, `ordering`, `publish_up`, `publish_down`.

**One record holds also:** `desc`, `categories`, `items`, `manufacturers`, `places`, `users`, `usergroups`, and with
`include=translations` its `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The tax's id |
| `name` | string | The tax's name, in the request's language |
| `value` | decimal text | The rate in percent, exact, `"24"`; needed on a create, which without it is refused with 422 at `/value`, `Field required: Value` |
| `behavior` | integer | **Behavior**: 0 **Only this tax**, 1 **Combined**, 2 **One after another** (see [the behaviour](../services/pricing.md#when-several-discounts-or-taxes-apply-the-behaviour)); 0 when a create leaves it out |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, 2 archived, -2 in the trash |
| `ordering` | integer | The tax's place in the **Taxes** list, the order the taxes are read in |
| `publish_up`, `publish_down` | date text or null | The tax's period, UTC, `Y-m-d H:i:s`; null for no start, or no end |
| `desc` | string | One record only. **Description**, in the request's language |
| `categories`, `manufacturers`, `places`, `users`, `usergroups` | list of integers | One record only. The ids the tax is limited to; `[0]` for every one |
| `items` | list of integers | One record only. The products the tax reaches alone (see below); `[]` for none |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

**Related lists you can send:** `categories`, `items`, `manufacturers`, `places`, `users`, `usergroups`. They limit
where the tax applies. `items` are the ids of the products the tax reaches alone, within its categories and
manufacturers; none, every product the other parts take in. To give one product another rate than its category's, a
tax names it and comes before the category's tax in the Taxes list's order. Deleting the only product a tax names is
refused, naming the tax.

A period whose end is not after its start is refused (422 at `/publish_down`). A change that alters prices can leave
work for the price index; the answer's `meta.tasks` lists it.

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
`excluded_items`, `excluded_categories`, `tag_list_slot`, `tag_item_slot`, `tag_bg`, `tag_color`, `tag_class`,
`tag_corner`, and with `include=translations` its `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The rule's id |
| `name` | string | The rule's name, in the request's language |
| `value` | decimal text | With `is_amount` 0 the percentage, exact (`"10"`); with 1 the amount taken off each unit, in the shop's default currency at its decimals (`"5.00"`); needed on a create, which without it is refused with 422 at `/value`, `Field required: Value` |
| `is_amount` | integer | **Type**: 0 **Percentage**, what a create that leaves it out stores; 1 **Amount** |
| `behavior` | integer | **Behavior**: 0 **Only this discount**, 1 **Combined**, 2 **One after another** (see [the behaviour](../services/pricing.md#when-several-discounts-or-taxes-apply-the-behaviour)); 0 when a create leaves it out |
| `apply_before_tax` | integer | **Apply before tax**, the stage the rule is taken in: 1 **Before Tax**, 0 **After Tax** (see [the behaviour](../services/pricing.md#when-several-discounts-or-taxes-apply-the-behaviour)); 1 when a create leaves it out |
| `new_products`, `new_days` | integer | See **New products** below |
| `filterable` | integer | See **In the shop's filters** below |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, 2 archived, -2 in the trash |
| `ordering` | integer | The rule's place in the **Discounts** list, the order the rules are read in |
| `publish_up`, `publish_down` | date text or null | The rule's period, UTC, `Y-m-d H:i:s`; null for no start, or no end |
| `name_customer` | string | One record only. **Customer label**: shown to shoppers on the sale badge and the price breakdown; `""` shows the name |
| `categories`, `manufacturers`, `places`, `users`, `usergroups` | list of integers | One record only. The ids the rule is limited to; `[0]` for every one |
| `items`, `excluded_items` | list of objects | One record only. Units, see **Products and exceptions** below; `[]` for none |
| `excluded_categories` | list of integers | One record only. See **Products and exceptions** below; `[]` for none |
| `tag_list_slot`, `tag_item_slot`, `tag_corner`, `tag_bg`, `tag_color`, `tag_class` | string | One record only. See **The sale tag** below |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

**Related lists you can send:** `categories`, `manufacturers`, `items`, `places`, `users`, `usergroups`,
`excluded_items`, `excluded_categories`.

**Products and exceptions.** `items` (the form's **Products**) and `excluded_items` (**Except: products**) read as
lists of units, each `{"item_id": 42, "combination_id": null}`: a product whole (`combination_id` null) or one of its
variants. `item_id` (integer) is the product, `combination_id` (integer or null) the variant. A write takes the same objects, or plain product ids, a plain id naming the product whole. A rule that names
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
products, while the shop counts them as new (Options > General > Products, the categories' days, New until)**) or `2` (**Not applied to new products, for this many
days:**, with `new_days`, the rule's own days, a whole number of 1 or more, 30 when a create leaves it out). `new_days` is 0 with the other two. A product's own choice of the New label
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
sits in the image), `tag_bg` and `tag_color` (the background and the text colour, CSS colours, `""` for the layout's
own; a create that leaves them out takes `#c0392b` and `#ffffff`, as the form starts) and `tag_class` (classes of the shop's own on the tag). A single record returns them as it keeps them.

A period whose end is not after its start is refused (422 at `/publish_down`). Deleting the only product or the only
variant a discount names under Products is refused, naming the rule.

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
with the job's full address in `Location` (`https://your-shop.example/api/index.php/v1/alfa/tasks/40`), `Retry-After` in seconds, and
`"meta": {"reach": {"state": "working", "job_id": 40, "percent": 40}}`. Send the `POST` again after `Retry-After`: each
ask moves the job on, joins it rather than starting another, and answers 200 once the check is done. A check that cannot
be done answers 500 ("The reach check could not be done; the log says why."). A rule that does not exist answers 404.

## Cart rules

`v1/alfa/cartrules`. A cart rule is a promotion applied in the cart. `code` is unique in the shop: a code another rule
has, letter case aside, is refused with 422 at `/code`, on a create and on a change ("Another cart rule already has the
code SUMMER. Nothing was saved."). A rule without a code applies by itself.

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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The rule's id |
| `name` | string | **Name**, in the request's language: how staff refer to the rule, and what shoppers see when it has no customer label |
| `code` | string or null | **Coupon code**, kept in capitals; null for an automatic rule, which applies by itself when its conditions are met. A code sent as `""` is kept as null |
| `discount_class` | string | **Applies to**: `product` **Line items (the matching items)**, `order` **Order subtotal** (what a create that leaves it out stores), `shipping` **Shipping cost** |
| `action` | string | **Discount type**: `percent` **Percent** (what a create that leaves it out stores), `amount` **Fixed amount** |
| `action_value` | decimal text | **Value**: for `percent` the percentage, exact; for `amount` an amount with tax, in the shop's default currency at its decimals |
| `priority` | integer | **Priority**: the order among rules of the same kind, lower first; 0 when a create leaves it out |
| `highlight` | integer | **Highlight**: 1 the storefront advertises the rule on its progress surfaces; 0 it does not, what a create that leaves it out stores |
| `usage_limit_total` | integer | **Total usage limit**: how many orders may use the rule; 0 for unlimited, what a create that leaves it out stores |
| `used_count` | integer | List only. **Used**: how many orders have used it |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, -2 in the trash |
| `publish_up`, `publish_down` | date text or null | **Start** and **End**, UTC, `Y-m-d H:i:s`; null for no start, or no end |
| `name_customer` | string | One record only. **Customer label**: shown to shoppers on the cart totals row and kept on their order; `""` shows the name |
| `description` | string or null | One record only. **Internal note**, for staff only, never shown to the customer |
| `max_discount_amount` | decimal text | One record only. **Maximum discount**: the most a percentage takes off, with tax; `"0.00"` for no cap |
| `discount_base` | string | One record only. **Measured on**: `cart` **Whole cart** (what a create that leaves it out stores), `matching` **Matching lines**, `cheapest` **Cheapest matching line (one unit)**. A `product` rule left on `cart` is measured on the matching lines |
| `exclude_discounted` | integer | One record only. **Skip already-discounted lines**: 1 lines a rule of the **Discounts** screen already lowers neither receive the rule nor count toward it; 0 they do, what a create that leaves it out stores |
| `overridden_lines` | string | One record only. **Lines with a custom price**: `exclude` **Exclude overridden items**, a line whose price staff set is not reduced, what a create that leaves it out stores; `allow` **Allow on overridden items** |
| `min_amount` | decimal text | One record only. **Minimum amount** the base must reach for the rule to apply; `"0.00"` for none |
| `min_amount_tax_incl` | integer | One record only. **Minimum includes tax**: 1, what a create that leaves it out stores, or 0 |
| `min_amount_base` | string | One record only. **Minimum measured on**: `cart` **Whole cart**, what a create that leaves it out stores, or `matching` **Matching lines** |
| `combines_product`, `combines_order`, `combines_shipping` | integer | One record only. **Combines with line-item rules**, **Combines with order rules**, **Combines with shipping rules**; the form shows the one of the rule's own kind. 1 the rule can apply beside other rules of that kind; 0, what a create that leaves it out stores, when several rules of the kind qualify only the one worth most applies |
| `usage_limit_per_user` | integer | One record only. **Per-customer usage limit**: how many orders of one registered customer may use it; 0 for unlimited, what a create that leaves it out stores. A rule with a limit here applies to no guest |
| `created`, `modified` | date text or null | One record only. When the rule was made and last changed, UTC |
| `allowedUsers` | list of integers | One record only. **Only for customers**: the ids of the Joomla users the rule is for; `[]` for every customer |
| `allowedUserGroups` | list of integers | One record only. **Only for user groups**: the ids of the Joomla groups; `[]` for every group. A group includes every group under it, and Public includes every shopper, guests too |
| `groups` | list of objects | One record only. **Condition groups**, see below |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

**A condition group** (`groups`). Every group must be met: a group is met when the quantity of the cart's lines that
match every condition of the group reaches its minimum. With no group, every line matches.

| Field | Type | What it is |
|---|---|---|
| `min_quantity` | integer | **Minimum quantity**: how many matching pieces the group needs |
| `conditions` | list of objects | The group's conditions, each as below |

**A condition** (`conditions`):

| Field | Type | What it is |
|---|---|---|
| `type` | string | **Match by**: `items` **Products**, `categories` **Categories** (what a condition that leaves it out stores), `manufacturers` **Manufacturers** |
| `exclude` | integer | The operator: 0 **is one of**, 1 **is NOT one of** |
| `values` | list of integers | The ids of the products, the categories or the manufacturers |

```json
{"groups": [{"min_quantity": 1, "conditions": [{"type": "categories", "exclude": 0, "values": [12]}]},
            {"min_quantity": 1, "conditions": [{"type": "categories", "exclude": 0, "values": [15]}]}]}
```

A write that sends `groups` replaces the rule's groups, and a `PATCH` that leaves it out keeps them, as it keeps
`allowedUsers` and `allowedUserGroups`. A condition with no values is dropped, and a group left with no
condition is refused with the reason ("Condition group 2 has no condition with any values selected. Pick values, or
remove the group; a group that matches nothing cannot be saved."), and nothing is saved. A condition with values
whose `type` is none of the three, letter for letter, is refused with 422 at its type
(`/groups/0/conditions/0/type`): "Condition group 1 has a condition that matches by "Categories", which is not one of
items, categories and manufacturers. Nothing was saved.". See
[Cart rules](../services/cart-and-checkout.md#cart-rules) for how the shop applies them.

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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The place's id |
| `name` | string | The place's name, see below |
| `code2`, `code3` | string | A country's two-letter and three-letter codes; `""` for a place inside a country |
| `subdivision_code` | string or null | The ISO 3166-2 code of a place inside a country; null for a country, and for a place without one |
| `currency_id` | integer | The place's own currency; 0 for **From the parent place**, see below |
| `currency_name` | string or null | List only. That currency's name; null for 0 |
| `parent_id` | integer | The place it is inside; 0 for a country |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, 2 archived, -2 in the trash |
| `ordering` | integer | The place's ordering number |
| `source_key` | string or null | The place's key in Alfa Commerce's list, see below |
| `source_retired` | date text or null | `Y-m-d`, see below |
| `translations` | object | With `include=translations`: the names per language (see [Writing](./overview.md#writing)) |

`currency_id` and `currency_name` are the place's own currency, as stored: `0` and a null name for a place left on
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
- A place that an order or a customer's address uses is never deleted: the `DELETE` answers 409 in any state, saying how
  many orders and customer addresses use it, and nothing is deleted; unpublish it instead. Deleting a place
  that has places inside it is refused with 409, naming them, unless they are deleted with it. Deleting the last place
  a discount, a tax, a payment method or a shipping method names (the rule would then apply in every place, the method
  would serve every place once it is saved again) is refused with 409, naming them.

### Load regions

The **Countries/Regions** screen's **Load regions**, for one country at a time (see
[Loading a country's regions](../services/countries-and-regions.md#loading-a-countrys-regions)):

| Route | What it does | Permission |
|---|---|---|
| `POST v1/alfa/places/:id/regions` | **Load regions** of the country `:id`, by the button's own code (`PlaceModel::loadRegions()`) | Places: Create |

It takes no body. Every region of Alfa Commerce's list of countries and regions inside the country that the shop
lacks is added, unpublished, under its parent. The regions the shop already has keep their ids and every name or code
the shop changed.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/places/85/regions"
```

The answer is 200:

```json
{"data": {"type": "places", "id": "85", "attributes": {
  "id": 85, "name": "Greece", "outcome": "loaded",
  "added": 13, "unchanged": 0, "kept": 0, "retired": 0, "skipped": 0,
  "said": ["Greece: 13 regions added, unpublished; 0 were already there. Publish the ones you sell to."]}}}
```

| Field | Type | What it is |
|---|---|---|
| `id`, `name` | integer, string | The country |
| `outcome` | string | `loaded`, the regions were loaded; `none`, the list has no regions for this country and nothing was added |
| `added` | integer | The regions added, unpublished |
| `unchanged` | integer | The regions the shop already had |
| `kept` | integer | Regions that keep the names the shop gave them |
| `retired` | integer | Regions the list no longer has: kept as they are and marked **Retired** (their `source_retired` set) |
| `skipped` | integer | Regions not added because the region they sit in is not in the shop |
| `said` | list of strings | The screen's sentences, as it shows them after the button |

The figures are 0 with `none`. When new regions were added, `meta.message` names the languages they get their names
in, in the background.

A place that is not a country of the list, a region, a town or a country the shop made, answers 409 with the screen's
sentence ("Testland is not a country of the countries and regions list: select a country to load its regions."). When
the list cannot be read, nothing changes and the answer is 503 with the screen's sentence, which says why and what to
do. A place that does not exist answers 404, and a user without **Places: Create** gets 403.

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

**One record holds also:** `description`, `categories`, `manufacturers`, `places`, `users`, `usergroups`,
`shipments`, `fee_entry_mode`, `fee_taxes`, `medias`, and with `include=translations` its `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The method's id |
| `name` | string | The method's name, in the request's language |
| `type` | string | **Type**: the element of the payment plugin that does the work; `standard` when a create leaves it out |
| `color`, `bg_color` | string | **Color** and **Background Color** of the method's badge on the **Orders** list, CSS colours |
| `show_on_product` | integer | **Show on the product page**: 1 the product page shows the method, what a create that leaves it out stores; 0 it does not |
| `fee_amount` | decimal text | The fee's fixed amount as stored, with eight decimals (`"2.00000000"`); see **The method's fee** below |
| `fee_percent` | decimal text | The fee's percentage as stored, with four decimals (`"0.0000"`) |
| `ordering` | integer | The method's ordering number |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, 2 archived, -2 in the trash |
| `description` | string | One record only. **Description**, in the request's language |
| `categories`, `manufacturers`, `places`, `users`, `usergroups` | list of integers | One record only. Where the method is offered; `[0]` for every one |
| `shipments` | list of integers | One record only. **Shipping methods**: the method is offered only when one of these is chosen; `[0]` for every shipping method |
| `fee_entry_mode` | string | One record only. `tax_included` or `tax_excluded`, see below |
| `fee_taxes` | list of integers | One record only. The taxes the fee is taxed with; `[]` for none |
| `medias` | list of objects | One record only. The method's picture, see below |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

**A media entry** (`medias`), as a product's (see [Items](./catalogue.md#items)):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The entry's id |
| `item_id` | integer | The method it belongs to |
| `origin` | string | `payment` for a payment method, `shipment` for a shipping method |
| `type` | string | `image`, a file the shop keeps, or `url`, an outside link shown from its address |
| `path` | string | The image's file from the site's root, or for `url` the address whole |
| `thumbnail` | string | The thumbnail's file |
| `url`, `thumbnail_url` | string | The addresses the image and its thumbnail are shown from |
| `color` | string or null | The image's main colour, `rgb(r,g,b)`; empty when it could not be read |
| `alt` | string or null | The alternative text |
| `ordering` | integer | Its place among the entries |
| `thumbnail_origin` | string or null | What the thumbnail was made from: `image` or `chosen` |
| `source_url` | string or null | The address the shop fetched the image from; null for an image uploaded or picked |
| `source_url_hash` | string or null | The sha256 of `source_url` |

**Related lists you can send:** `categories`, `manufacturers`, `places`, `users`, `usergroups`, `shipments`. They
limit where the method is offered.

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

A method that an order, or a payment of one, names is never deleted: the `DELETE` answers 409 with the reason in any
state. See [Status codes](./overview.md#status-codes) for the other cases.

The payments of one order are not here. They are under the order: see
[Orders](./orders.md#payments).

### Check connection

The method's **Setup checkup** card and its **Check connection** button (see
[onPaymentCheckup](../plugins/payment-plugin-events.md#onpaymentcheckup)):

| Route | What it does | Permission |
|---|---|---|
| `POST v1/alfa/paymentmethods/:id/checkup` | **Check connection**, through the card's own code (`PaymentCheckupHelper::card()`) | Payment Methods: Edit |

The method's payment plugin is asked for its checkup with the check made: a plugin that offers the check contacts its
provider with the method's saved settings, and answers its steps. The body is optional: `{"variant": "live"}` checks
the card of one set of credentials, `sandbox` or `live`, of a method that keeps two; `general`, the card of a method
without sets, is what a request with no body checks.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/paymentmethods/3/checkup" -d '{"variant": "live"}'
```

The answer is 200 (shortened):

```json
{"data": {"type": "paymentcheckup", "id": "3", "attributes": {
  "id": 3, "variant": "live", "active": true, "notice": null,
  "steps": [{"title": "Credentials", "status": "done", "help": null, "detail": null}],
  "offered": true, "checked": "Last checked 24 Sep 13:42, all accepted",
  "webhook": "https://your-shop.example/index.php?...", "return": "https://your-shop.example/index.php?..."}}}
```

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The method |
| `variant` | string | The card checked: `sandbox`, `live` or `general` |
| `active` | boolean or null | For `sandbox` and `live`, whether this set is the one new payments use (**In use**); null for `general`, and when the saved settings cannot be read |
| `notice` | string or null | The sentence the card shows instead of steps: the plugin is disabled, it provides no checkup, or the check could not be completed; null otherwise |
| `steps` | list of objects | The plugin's steps, see below; `[]` with a notice |
| `offered` | boolean | Whether the plugin offers the check |
| `checked` | string or null | The plugin's line of when it last checked and what the answer was; null when it has none |
| `webhook` | string or null | The address the provider sends its notifications to; for `sandbox` and `live`, the address of that set |
| `return` | string or null | The address a buyer comes back to from the provider |

**A step** (`steps`):

| Field | Type | What it is |
|---|---|---|
| `title` | string | The step, as plain text |
| `status` | string | `done` **done**, `todo` **to do**, `failed` **failed**, `manual` **confirm yourself**, `unavailable` **not available**. The card's progress counts the `done` steps among those `done`, `todo` and `failed` |
| `help` | string or null | What to do, as plain text, with the shop's own webhook and return addresses in place |
| `detail` | string or null | The plugin's detail |

A `variant` other than the three answers 422 at `/variant` ("variant: one of sandbox, live, general."), and a body
key other than `variant` is named in `meta.warnings`. A method that does not exist answers 404, and a user without
**Payment Methods: Edit** gets 403.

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

**One record holds also:** `description`, `categories`, `excluded_categories`, `manufacturers`, `places`, `users`,
`usergroups`, `taxes`, `medias`, and with `include=translations` its `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The method's id |
| `name` | string | The method's name, in the request's language |
| `type` | string | **Type**: the element of the shipping plugin that does the work; `standard` when a create leaves it out |
| `color`, `bg_color` | string | **Color** and **Background Color** of the method, CSS colours |
| `show_on_product` | integer | **Show on the product page**: 1 the product page shows the method, what a create that leaves it out stores; 0 it does not |
| `price_entry_mode` | string | `tax_included` or `tax_excluded`, see above; `tax_included` when a create leaves it out |
| `shipping_tax_mode` | string | **Shipping tax**: `fixed`, `proportional` or `highest`, see above; `proportional` when a create leaves it out |
| `ordering` | integer | The method's ordering number |
| `state` | integer | 1 published, what a create that leaves it out stores; 0 unpublished, 2 archived, -2 in the trash |
| `description` | string | One record only. **Description**, in the request's language |
| `categories`, `manufacturers`, `places`, `users`, `usergroups` | list of integers | One record only. Where the method is offered; `[0]` for every one |
| `excluded_categories` | list of integers | One record only. The categories it does not deliver, see below; `[]` for none |
| `taxes` | list of integers | One record only. The taxes its charge is taxed with under `fixed`; `[]` for none |
| `medias` | list of objects | One record only. The method's picture, entries as a payment method's (see [Payment methods](#payment-methods)), `origin` `shipment` |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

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
**Unpublish**, **Archive** and **Move to trash** over REST, `POST v1/alfa/shipmentmethods/state`, ask as the back
office does: a change that would leave products with no published method changes nothing and answers 409 with the
count's sentence, then "Nothing was saved. Send the change again with force=1 to confirm."; the same request with
`?force=1` in its address makes it. See [Payments and shipments](../services/payments-and-shipments.md).

**Delete and the products' shipping lists.** A method that an order or a parcel names is never deleted: the `DELETE`
answers 409 with the reason in any state. A product, or one of its variants, can ship with chosen methods only. A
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
settings, in the request's language), `display_layout`, `showon`, and with `include=translations` its
`translations`; it has no `group_title`.
A choice field's `params.options` are the values it takes, each with its text:
`{"options0": {"value": "apodeiksi", "text": "Receipt"}, "options1": {"value": "timologio", "text": "Invoice"}}`; an
order sends the value.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The field's id |
| `group_id` | integer | **Group**: the form field group it is shown in; 0 **- Ungrouped -**, what a create that leaves it out stores |
| `field_name` | string | **Field Name**, unique: it names the column that stores the answers, and an address or an order sends the value under it |
| `name` | string | **Name**, the field's title, in the request's language |
| `type` | string | The element of the form field plugin; a fresh installation has `text`, `textarea`, `tel`, `country` and `choice`; `text` when a create leaves it out |
| `registration` | integer | **Registration**: 0 **Hidden**, what a create that leaves it out stores; 1 **Optional**; 2 **Required** |
| `billing` | integer | **Checkout: invoice details**, the same three values |
| `shipping` | integer | **Checkout: delivery details**, the same three values |
| `unique` | integer | **Unique**: 1 the value may belong to one registered customer only, checked when an order is placed; 0 not checked, what a create that leaves it out stores |
| `ordering` | integer | The field's ordering number |
| `state` | integer | 1 published, what a create that leaves it out stores (0 for an account without Change State, which cannot set it); 0 unpublished; 2 archived; -2 in the trash |
| `group_title` | string or null | List only. The group's title, in the request's language; null for a field in no group |
| `field_label` | string | One record only. **Field Label**, shown with the field in the forms, in the request's language |
| `field_description` | string | One record only. **Field Description**, in the request's language |
| `users`, `usergroups` | list of integers | One record only. Who the field is for; `[0]` for everyone |
| `role` | string or null | One record only. What the field is to the shop, see above |
| `params` | object | One record only. The type's settings, see below |
| `display_layout` | string | One record only. **Layout**: the layout the field is drawn with; `""` for the type's own |
| `showon` | object or null | One record only. **Visibility Rules**: when the field is shown (see [Field conditions](../plugins/form-field-plugins.md#field-conditions-showon)); null for always |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

**The settings of each type** (`params`), the keys of the type's settings file (see
[The settings file](../plugins/form-field-plugins.md#the-settings-file-paramsparamsxml)), with their values as the
field's form saves them:

| Type | Key | What it is |
|---|---|---|
| `text` | `filter` | **Filter**, how the value is cleaned: `safehtml`, the default; `string` **Plain text**; `raw`; `alnum`; `integer`; `float`; `tel`; Joomla's text filter; `0` none |
| `text` | `maxlength` | **Maximum Length (characters)**, 255 by default |
| `text` | `validation` | **Validation**: `""` **None**, the default; `email` **Email address**; `url` **Web address (URL)** |
| `textarea` | `rows`, `cols` | **Rows**, 5 by default, and **Columns** |
| `textarea` | `maxlength`, `filter` | As for `text`; the filter has no `string` |
| `tel` | `default_region` | **Default region**, a two-letter country code, `GR` by default |
| `tel` | `allowed_regions` | **Allowed regions (ISO codes)**; empty accepts numbers from every country |
| `tel` | `require_mobile` | **Require mobile number**: `1` or `0`, the default |
| `country` | `allowed_places` | **Offered places**: only these published places are offered; empty offers every published place |
| `country` | `default_place` | **Preselected place**, selected until the customer chooses |
| `choice` | `render_as` | **Render as**: `select` **Dropdown (single)**, the default; `multiselect` **Dropdown (multi)**; `radio` **Radio (single)**; `checkbox` **Checkbox (multi)**; `button` **Buttons (single)**; `button-multi` **Buttons (multi)** |
| `choice` | `layout_mode` | **Layout** of radios, checkboxes and buttons: `vertical`, the default; `horizontal`; `grid` |
| `choice` | `placeholder` | **Placeholder** of a dropdown, in the request's language |
| `choice` | `button_style` | **Button Style** of buttons: `solid`, the default; `chip`; `pill`; `outline` |
| `choice` | `min_selections`, `max_selections` | **Min selections** and **Max selections** of the modes that take more than one; 0, the default, for no limit |
| `choice` | `options` | **Options**, see above |
| `text`, `tel`, `country`, `choice` | `sql_type` | The column type the answers are stored in, set by the type |

`role` is the shop's: a write leaves it as it is. The `name` and `email` fields are the shop's own: a write keeps their
`type`, `field_name` and published state, so they cannot be moved to the trash or deleted.

**A save that failed.** A field's save makes or renames its column in the customers' details. When that fails the answer
is 500, "Nothing was saved: ..." with what stands: the field and the customers' details are as they were. When the
column could not be put back, the answer says that the field was not saved and names the column. The reason is in the
log. A save that waited too long for the customers' details, because other requests had them in use, answers 409 and can
be sent again.

**Delete.** A form field is deleted only from the trash, and the values customers entered in it go with it. A field that
a placed order holds a value of keeps its values in the database: it is removed from the forms only (see
[Form field plugins](../plugins/form-field-plugins.md)). A system field (`name`, `email`) is never deleted: its `DELETE`
answers 409 in any state, "System fields (the customer's identity) are always published and cannot be trashed or
deleted.", and moving it to the trash by itself with `POST v1/alfa/formfields/state` answers 409 with the same sentence.
A delete that waited too long for the customers' details, because other requests had them in use, answers 409 too:
nothing was deleted, and it can be sent again. One that failed answers 500 with a sentence that says what stands
("Nothing was deleted: ...").

**Related lists you can send:** `users`, `usergroups`.

## Form field groups

`v1/alfa/formfieldgroups`.

```json
{"translations": {"en_gb": {"title": "Contact details"}}, "state": 0}
```

**A list row holds:** `id`, `title`, `description`, `ordering`, `state`, `field_count`.

**One record holds:** `id`, `title`, `description`, `ordering`, `state`, and with `include=translations` its
`translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The group's id, a form field's `group_id` |
| `title` | string | The group's title, in the request's language |
| `description` | string | The group's description, in the request's language |
| `ordering` | integer | The group's ordering number |
| `state` | integer | 1 published, what a create that leaves it out stores (0 for an account without Change State, which cannot set it); 0 unpublished; -2 in the trash |
| `field_count` | integer | List only. How many form fields are in the group |
| `translations` | object | One record only, with `include=translations`: the texts per language (see [Writing](./overview.md#writing)) |

## Stock locations

`v1/alfa/locations`.

```json
{"title": "Warehouse", "location_type": "physical", "state": 0}
```

**A list row holds:** `id`, `title`, `name`, `location_type`, `capabilities`, `kind`, `is_default`, `state`,
`ordering`, `stock_units`, `stock_physical`, `stock_reserved`.

**One record holds also:** `owner_type`, `owner_id`, `created`, `created_by`, `modified`, `modified_by`, and
with `include=translations` its `translations`. It has no `stock_units`, `stock_physical` or `stock_reserved`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The location's id |
| `title` | string | **Title**, the label staff see in the administration |
| `name` | string or null | **Display name**, the name shoppers see (a pickup point, a store), in the request's language; empty falls back to the title |
| `location_type` | string | **Type**: `physical` holds goods, what a create that leaves it out stores; `virtual` stands for stock held elsewhere, a partner's or a supplier's |
| `capabilities` | list of strings | **Capabilities**, what the location can do: `storage` **Storage**, `fulfillment` **Fulfilment**, `sourcing` **Sourcing**, as a list in a list row and in a single record alike (`["storage", "fulfillment"]`). `storage` when a create leaves them out |
| `kind` | string | **Kind**, a label that changes no behaviour: `warehouse` **Warehouse**, `store` **Store**, `supplier` **Supplier**, `dropship` **Fulfilment partner**, `pickup_point` **Pickup point**, `other` **Other**; `warehouse` when a create leaves it out |
| `is_default` | integer | **Default location**: 1 for the one default location, 0 for the others, what a create that leaves it out stores |
| `state` | integer | 1 **Enabled**, what a create that leaves it out stores; 0 **Disabled** (see [Locations](../services/stock.md#locations-locationpolicy)) |
| `ordering` | integer | The location's ordering number |
| `stock_units` | integer | List only. How many stock records the location holds |
| `stock_physical`, `stock_reserved` | number | List only. The quantity on hand there, and the quantity reserved there, over all its stock records |
| `owner_type`, `owner_id` | string or null, integer or null | One record only. Kept for an owner other than the shop; null for a location the shop owns. A write does not set them |
| `created`, `modified` | date text or null | One record only. When the location was made and last changed, UTC |
| `created_by`, `modified_by` | integer | One record only. The users who made it and last changed it; 0 when none was recorded |
| `translations` | object | One record only, with `include=translations`: the display names per language (see [Writing](./overview.md#writing)) |

There is always one default location. A location saved with `is_default` 1 takes the role from the one that had it,
and is enabled with it. The default location cannot give the role up or be disabled: make another location the
default first. `POST v1/alfa/locations/state` with `"state": 0` that names it answers 409 with the reason, and the other
locations it names stay as they are too. Its `DELETE` answers 409, "The default location cannot be deleted.". A location
that holds stock records, reservations or movements is not deleted either, 409 with the reason; disable it instead.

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

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The movement's id |
| `item_id` | integer | The product |
| `combination_id` | integer | The variant; 0 for the product's own stock |
| `location_id` | integer | The stock location |
| `qty_change` | number | The change, signed: positive into stock, negative out of it |
| `movement_type` | string | What happened, see below |
| `source_type` | string | What made it, see below |
| `source_id` | integer or null | The source's record: the order, the document or the product; null when there is none |
| `source_line_id` | integer or null | The order line it is for; null when there is none |
| `operation_id` | string | The stock operation it is part of; the movements of one operation share it |
| `correlation_id` | string | The key a caller ties its operations together with: an adjustment over REST puts its `Idempotency-Key` here (its sha256 when longer than 64 characters); `""` for none |
| `note` | string or null | The note the operation was written with, an adjustment's `reason` or a write-off's for example |
| `created` | date text | When it was written, UTC |
| `location_title` | string or null | The location's title |
| `item_sku` | string or null | The product's SKU |
| `name` | string or null | The product's name, in the request's language |

**Movement types** (`movement_type`), with the label the **Type** filter of the **Stock Movements** screen gives them:

| Value | Label | What it is |
|---|---|---|
| `deduct` | **Deducted** | Goods left stock: an order's lines taken from stock, or a document that takes stock |
| `restore` | **Restored** | Goods came back to stock: an order's lines put back (a quantity lowered, a cancellation), or a credit document's. A negative `restore` takes back what a voided credit document put back |
| `adjust` | **Adjusted** | A quantity changed or set: by staff, over REST, by a write-off, or the opening stock of a unit that starts tracking its stock |
| `migration` | **Opening balance** | Offered by the **Type** filter; Alfa Commerce writes no new movement of this type |

**Sources** (`source_type`), every value the shop writes:

| Value | What made it | `source_id` |
|---|---|---|
| `order` | An order: its goods taken from stock, or put back | The order; `source_line_id` its line |
| `document` | A sales document that takes stock or puts it back, and the void of a credit document | The document |
| `catalog_edit` | The administrator: a product's or a variant's stock set on its edit screen or in the Products list's stock window, the opening stock when a unit starts tracking its stock; and `PATCH v1/alfa/items/units` | The product |
| `api` | `POST v1/alfa/inventory/adjustments`, and the stock a product or variant write over REST sets | The product; none for an adjustment |
| `stock_writeoff` | A write-off of stock kept only for order history, on the **Inventory audit** page, with its reason as `note` | The product |

See [Stock](../services/stock.md) for what the movements mean.

### Reservations

The **Stock Reservations** screen's list: the stock set aside for orders not yet taken from stock (see
[Reservations](../services/stock.md#reservations)). One route, a list: the stock service makes and ends reservations
as orders move.

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/inventory/reservations` | The reservations, newest first | Inventory Movements: View |

Filters, as the screen's: `filter[search]` (`id:` and a product's id, `source:` and a source's id, or a word of the
SKU, the source or the note), `filter[state]` (one of the states below, or `partial`: `active` and partly fulfilled),
`filter[date_start]` and `filter[date_end]` (when it was made, UTC). `list[ordering]` takes `id`, `created`, `state` or
`expires_at`.

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/inventory/reservations?filter[state]=active"
```

The answer is 200 (shortened):

```json
{"data": [{"type": "reservations", "id": "88", "attributes": {
  "id": 88, "item_id": 42, "combination_id": 301, "location_id": 1,
  "quantity": 2, "fulfilled_quantity": 0, "released_quantity": 0, "state": "active",
  "source_type": "order", "source_id": 1207, "source_line_id": 3310, "expires_at": null, "priority": 0,
  "created": "2026-12-03 10:12:40", "location_title": "Default location", "item_sku": "DRILL-18V",
  "name": "Cordless drill"}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The reservation's id |
| `item_id`, `combination_id`, `location_id` | integer | The product, the variant (0 for the product's own stock) and the location the stock is set aside at |
| `quantity` | number | The quantity set aside when it was made |
| `fulfilled_quantity` | number | How much of it was taken from stock so far |
| `released_quantity` | number | How much of it was let go without being taken so far |
| `state` | string | See below |
| `source_type` | string | What it is for: `order` for the shop's orders |
| `source_id` | integer | The order |
| `source_line_id` | integer or null | The order line |
| `expires_at` | date text or null | When it runs out, UTC; null for no end in time, the order deciding when it ends. The shop's orders set none |
| `priority` | integer | Its place in the queue of its stock record: the higher served first, then the older, then the lower id. 0 when made, raised only by staff on the **Inventory audit** page (see [The reservation queue](../services/stock.md#the-reservation-queue-reservationqueue)) |
| `operation_id` | string | The stock operation that made it |
| `correlation_id` | string | As a movement's; `""` for none |
| `note` | string | A note; `""` for none |
| `created`, `modified` | date text or null | When it was made and last changed, UTC |
| `created_by` | integer | The user who made it; 0 when none was recorded |
| `location_title`, `item_sku`, `name` | string or null | The location's title, the product's SKU and its name in the request's language |

**States** (`state`), with the screen's labels:

| Value | Label | What it is |
|---|---|---|
| `active` | **Active** | Set aside, still to be taken or let go. With `fulfilled_quantity` above 0 the screen shows it **Partially fulfilled** |
| `fulfilled` | **Fulfilled** | Taken from stock |
| `released` | **Released** | Let go without being taken, as the shop does when an order no longer needs it |
| `expired`, `cancelled` | **Expired**, **Cancelled** | Ends the stock service takes when an extension lets go of a reservation; the shop's own orders end theirs as `released` or `fulfilled` |

A user without **Inventory Movements: View** gets 403. The paging, the ordering and the refusals of a list are those
of every list (see [Reading](./overview.md#reading)).
