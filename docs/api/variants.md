---
sidebar_position: 3
title: Variants and stock
description: "The REST API routes for a product's variants (combinations), options, specifications and item field values, a product written with its whole graph in one request, and stock: adjustments by SKU or by id, applied once under an Idempotency-Key, and the stock records."
---

# Variants and stock

<AlfaVersion verified="3.0.0" />

A product's variants (combinations), options, specifications, item field values and stock are written over the REST API
through the same services the administrator's screens use: a variant through `CombinationService`, an option or a
specification through `ItemOptionService`, a value through `ItemFieldValueService`, stock through `InventoryCommands`. The
rules, the refusals and their sentences are the screens' own.

Every refusal answers 409 when the shop's data stands in the way (a figure below what open orders reserve), 422 when a
field of the request is refused (a SKU in use among them), or 404 for a product that does not exist or a variant that is
not one of its current variants, with one error a refusal and, where it points into the request, its JSON pointer:

```json
{"errors": [{"title": "lines[1]: The stock at location Default location cannot go below zero. Nothing was changed.",
  "code": 409, "source": {"pointer": "/lines/1"}}]}
```

A key the body does not take is left out and named in `meta.warnings`, code `not_a_field`, with its pointer; the rest of
the request is applied.

## SKUs

A SKU names one product or one variant: no two hold the same SKU, letter case aside, archived ones included. A write
that gives a product or a variant a SKU another one holds answers 422 at `/sku` naming the holder, and nothing is saved:

```json
{"errors": [{"title": "sku: SMX-WHT-512 is the SKU of Smartphone X (Black / 512 GB): a SKU names one product or variant. Nothing was saved.",
  "code": 422, "source": {"pointer": "/sku"}}]}
```

In a product written with its graph a variant's SKU points at its place (`/combinations/0/sku`). A product or variant
that keeps the SKU it held before the write is never refused for it, even when another one holds the same SKU: such a
SKU stays out of the SKU registry, a stock adjustment (422 at the line's `sku`) and the stock records' `filter[sku]`
(409) find no unit by it, and the setup checklist names it until each has its own. A product saved with Save as Copy in
the item screen is saved with its SKU empty when another product or variant holds that SKU, as its original does, and
the screen says so; the copy takes none of the original's variants, so none of their SKUs.

## Variants

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/items/:id/combinations` | The product's variants, published and unpublished | Items: View |
| `GET v1/alfa/items/:id/combinations/:combinationId` | One variant | Items: View |
| `POST v1/alfa/items/:id/combinations` | A new variant, made by its values | Items: Edit |
| `PATCH v1/alfa/items/:id/combinations/:combinationId` | A change of a variant's fields | Items: Edit |
| `DELETE v1/alfa/items/:id/combinations/:combinationId` | The variant removed | Items: Edit |
| `GET v1/alfa/combinations` | Every product's variants, flat | Items: View |

**Create.** A variant is made by its values, one value of each of the product's variant fields (`field id: value id`,
ids only; a product's graph also names a value by its code), with the fields it takes. A field is always named by its
id: an item field has no key of its own.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/42/combinations" \
  -d '{
    "values": {"5": 12, "6": 23},
    "sku": "SMX-WHT-512",
    "gtin": "5201234567893",
    "mpn": "SMX512W",
    "state": 1,
    "prices": [{"mode": "adjust", "operation": "+", "value": "250.00", "currency_id": 0, "state": 1}],
    "opening_stock": [{"location_id": 1, "quantity": "5"}]
  }'
```

`opening_stock` is the new variant's first stock when its product tracks stock (`stock`, sent too, is taken instead);
for a variant that does not track stock it is not applied, and `meta.warnings` says so.

The answer is 201 with `Location` and the variant as a read gives it, shortened:

```json
{
  "data": {
    "type": "combinations",
    "id": "305",
    "attributes": {
      "id": 305,
      "item_id": 42,
      "signature": "12-23",
      "values": [{"field_id": 5, "value_id": 12}, {"field_id": 6, "value_id": 23}],
      "sku": "SMX-WHT-512",
      "gtin": "5201234567893",
      "mpn": "SMX512W",
      "state": 1,
      "default": false,
      "ordering": 4,
      "manage_stock": null,
      "stock": 5,
      "available_quantity": 5,
      "stock_by_location": [{"location_id": 1, "quantity": 5, "reserved_quantity": 0}],
      "prices": [{"id": 912, "mode": "adjust", "operation": "+", "value": "250.00000000", "state": 1}],
      "overrides": {"weight": null, "width": null, "height": null, "depth": null, "quantity_min": null},
      "translations": {}
    }
  }
}
```

**What a variant holds.** Every read of a variant gives the same fields: the product's list, one variant, the flat list,
and the answer of a create, a change or a `DELETE` that archives it. The product's list is in the variants' order
(`ordering`, then `id`); the flat list is in the order of `id`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The variant's id |
| `item_id` | integer | The product's id |
| `signature` | string | The ids of the variant's values, smallest first, joined by `-` (`"12-23"`); one product never holds two variants with the same signature, archived ones included |
| `values` | list of objects | The variant's values, one for each variant field of the product, in the order of the item fields (below) |
| `sku` | string | The variant's SKU, `""` for none (see [SKUs](#skus)) |
| `gtin` | string | Its GTIN (Global Trade Item Number), `""` for none |
| `mpn` | string | Its MPN (Manufacturer Part Number), `""` for none |
| `state` | integer | 1 published, 0 unpublished, 2 archived (kept as the stock identity of the orders that name it; read in the flat list with `filter[state]=2`, and in the answer of a `DELETE` that archives it) |
| `default` | boolean | `true` for the variant the product opens on |
| `ordering` | integer | The variant's place among the product's variants, smallest first |
| `manage_stock` | integer or null | 1 the variant tracks stock, 0 it does not, null it follows the product |
| `stock` | number | The stock on hand of the variant at every location together, kept from its stock records; read only |
| `available_quantity` | number | What can be sold of it at the enabled locations; read only |
| `stock_by_location` | list of objects | Its stock records, one a location, by location id (below); `[]` for none |
| `prices` | list of objects | Its own price rows, by id (below); `[]` for none, and the variant is then priced by the product's rows |
| `overrides` | object | What the variant sets in place of the product's (below) |
| `shipments_scope` | string | `inherit` (it ships as the product), `all` (with every shipping method, whatever the product says) or `only` (with the methods in `shipments` only) |
| `shipments` | list of integers or null | null when it ships as the product, `[]` for every method, or the ids of the shipping methods it ships with only. A create or a `PATCH` takes `shipments_scope` and `shipments` as the read gives them; a method must be a published one, or one the list holds already |
| `translations` | object | The variant's name by language, `{"en_gb": {"name": "White"}}`; `{}` for none. Every read carries it, without `include=translations` |

**An entry of `values`:**

| Field | Type | What it is |
|---|---|---|
| `field_id` | integer | The variant field, an item field |
| `value_id` | integer | The value of that field the variant carries |

**An entry of `stock_by_location`:**

| Field | Type | What it is |
|---|---|---|
| `location_id` | integer | The stock location (see [Stock locations](./customers-and-configuration.md#stock-locations)) |
| `quantity` | number | The stock on hand there |
| `reserved_quantity` | number | What open orders hold there |

**A row of `prices`:**

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The row's id; a `PATCH` that sends it keeps the row |
| `mode` | string | `price`, a price of the variant's own, or `adjust`, a change of the product's price |
| `operation` | string or null | For `adjust`: `+` adds `value`, `-` takes it off, `%` adds `value` percent, `-%` takes `value` percent off; null for `price` |
| `value` | decimal text | Exact, eight places (`"250.00000000"`): the price without tax for `price`; the amount or the percent for `adjust` |
| `override_value` | decimal text or null | The sale on the price (**Custom discount**), eight places; null for none, and always null for `adjust` |
| `override_type` | string | For `price`, what the sale is: `start` (a price without tax, the taxes added on top) or `final` (what the customer pays, the tax carved out of it). For `adjust`, the price the change is made on: `start` (the price without tax) or `final` (the price with tax). `start` when a write leaves it out |
| `currency_id` | integer | The currency the row is for; 0 for any |
| `country_id` | integer | The place the row is for; 0 for any |
| `usergroup_id` | integer | The user group the row is for; 0 for any |
| `user_id` | integer | The customer (a Joomla user) the row is for; 0 for any |
| `quantity_start`, `quantity_end` | number or null | The quantity range the row holds for; null for no bound |
| `publish_up`, `publish_down` | date text or null | The row's period, UTC, `Y-m-d H:i:s`; null for no bound |
| `state` | integer | 1 the row is used (**Active**), 0 it is not |

**`overrides`.** Each key is null while the variant follows the product's own setting:

| Field | Type | What it is |
|---|---|---|
| `weight` | decimal text or null | Its weight in kilos, eight places (`"0.25000000"`) |
| `width`, `height`, `depth` | decimal text or null | Its size in cm, eight places |
| `quantity_min` | decimal text or null | The least a shopper may buy of it, exact, eight places |
| `quantity_max` | decimal text or null | The most a shopper may buy of it |
| `quantity_step` | decimal text or null | The quantity increment it is bought in |
| `stock_low` | number or null | Its **Low stock value** |
| `low_stock_notify` | integer or null | 1 a notification in the back office when its salable stock drops to or below the low stock value, 0 none |
| `min_qty` | number or null | Its **Safety stock**: units of it the shop refuses to sell |
| `stock_action` | integer or null | **Action when out of stock**, what the storefront does while it has no salable stock: -1 **Use Global** (the shop's setting in Options), 0 **No action**, 1 **Show notify button**, 2 **Hide when out of stock** |
| `backorder` | string or null | **Backorders**, an order for more of it than can be sold: `deny`, `allow`, `allow_notify` (allowed, and the shop is notified each time), or `""` for the shop's setting, the product's left aside. A write's `null` stores `""`; `"__inherit"` makes it follow the product again |
| `discount_rules` | integer or null | 1 the discount rules that reach it apply, 0 it is excluded from every rule |

A write also takes `opening_stock`, which no read returns. The `stock` a write sends is a list of figures by location,
`[{"location_id": 1, "quantity": "7"}]`, where a read's `stock` is the total and `stock_by_location` the figures; and
the `values` a create sends is an object of field id to value id, where a read gives a list.

The values are judged as the generator judges them: a field that is an option of the product, a value that is not a
published value of its field, a field that is not a variant field of the product's categories, each answers 422
pointing at it (`/values/5`); values that are not one of each of the product's variant fields answer 422 pointing at
`/values`; values the product already has answer 409 naming that variant. An archived product answers 409, and so does
a product that still holds stock of its own: bring it to zero first. A variant the product once had with the same
values, archived since, comes back. `translations` names the variant in a content language; a variant created without
it has none.

**Change.** `PATCH` takes `sku`, `gtin`, `mpn`, `state` (1 or 0), `default` (`true` only: the variant the product
opens on), `manage_stock` (1, 0, or null to follow the product), `opening_stock` (the figures a variant starts from
when the change switches its stock tracking on), `overrides` (weight, dimensions, quantity rules, stock rules, and
`discount_rules`, the variant's own discount rules switch: 1 takes the rules that reach it, 0 is excluded from every
rule; null follows the product), `translations` (`{"en_gb": {"name": "White"}}`), `prices` (the variant's rows, a row
kept by its id, a row left out removed; `state` as the read gives it) and `stock` (`[{"location_id": 1, "quantity":
"7"}]`, the figure each location takes). `sku`, `gtin`, `mpn`, an override, a name, `manage_stock` or `prices` left out keeps what
is stored; `""` clears an identifier. A variant's values are what it is: `values` in a `PATCH` answers 422; make the
variant with the new values and remove this one. A stock figure the stock records refuse leaves the rest of the change
saved and is named in `meta.warnings`. A price row whose period ends at or before it starts, or whose sale on the price
is above the price, is refused with 422 at `/prices`, naming the row, and nothing is saved. A variant the database does
not take answers 500, "The database refused this change, so nothing was saved. The details are in the site's log.". The
answer is 200 with the variant.

**Remove.** `DELETE` answers 204. A variant that order history names is archived instead, kept as the stock identity its
orders are fulfilled against: 200 with the variant and `meta.note`. A variant that still holds stock answers 409, and so
does any variant while the product itself holds stock. The discount rules that name the variant under Products or
Except: products lose it in the same write; a rule whose Products would be left naming nothing (it named this variant
alone) refuses the removal with 409, naming the rule, since an empty Products list reaches every product. A removed or
archived variant moves its product's `commerce_changed_at`.

**The flat list.** `GET v1/alfa/combinations` lists the variants published and unpublished. It takes `filter[sku]`
(exact, letter case aside), `filter[item_id]`, `filter[state]` (1, 0 or 2 for archived) and `page[limit]` (1 to 1,000,
100 by default) with `page[after]`, the last id of the page before; `links.next` carries it. A filter or a page key
that cannot be read answers 400.

**Generate.** `POST v1/alfa/items/:id/combinations/generate` is the variants grid's **Generate**, through the code the
grid calls (`ItemFieldsAdminHelper::generateFromPanel()`), and asks **Items: Edit**. The body names the values picked of
each variant field, by the field's id:

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/42/combinations/generate" \
  -d '{"values": {"5": [12, 13], "6": [21, 22]}}'
```

Every combination of these values that the product does not have yet is made, here four; an archived variant with the
same values comes back. No variant is removed or changed. While the product has no variant yet, its variant columns
take the fields in the order the body gives them, as the Generate panel keeps the order its fields are dragged in. The
answer is 200 with the product's variants, as `GET .../combinations` lists them, and `meta.generated`:
`created`, the variants made (4 here), and
`reordered`, whether the variant columns took a new order.

Refused with 422 at its pointer, nothing written: no `values`, or `values` that is not an object (`/values`); a field
the Generate panel does not offer for the product, which is a published field of its categories that is not
informational (`/values/7`); a field without a list of one value or more (`/values/5`); a value that is not a published
value of its field (`/values/5/1`: "not a published value of this field."). The generator's own refusals answer 409
with its sentence: an archived product, a field that is one of the product's options, another set of fields than its
variants already have, and stock the product still holds. Variants the database does not take answer 500, with the
sentence of a change.

## Item field values

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/itemfields/:id/values` | The field's values in their order; `filter[code]` finds one | Item fields: View |
| `GET v1/alfa/itemfields/:id/values/:valueId` | One value | Item fields: View |
| `POST v1/alfa/itemfields/:id/values` | A new value, last in the list unless `ordering` is sent | Item fields: Edit |
| `PATCH v1/alfa/itemfields/:id/values/:valueId` | A change of the keys sent | Item fields: Edit |
| `DELETE v1/alfa/itemfields/:id/values/:valueId` | The value removed | Item fields: Edit |

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/itemfields/5/values" \
  -d '{"code": "silver", "state": 1, "translations": {"en_gb": {"name": "Silver"}, "el_gr": {"name": "Ασημί"}}}'
```

The answer is 201 with `Location` and the value: `id`, `item_field_id`, `code`, `state`, `ordering`, `params` (the field
type's settings of the value) and `name` in the request's language (`lang`, or the shop's default content language);
with `include=translations` every language's `name` and `alias`. A value's `code` is its machine key, unique in its field
(a to z, 0 to 9, `-` and `_`, at most 64 characters); a code another value of the field holds answers 409 at `/code`.
The alias is made from the name; an `alias` sent is left out and named in `meta.warnings`. A new value needs a name in
one language at least.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The value's id |
| `item_field_id` | integer | The field it is a value of |
| `code` | string or null | Its machine key (see above); null for none |
| `state` | integer | 1 published, 0 unpublished; 1 when a create leaves it out |
| `ordering` | integer | Its place in the field's list, smallest first; a create that leaves it out puts it last |
| `params` | object | The field type's own settings of the value, as the field's plugin keeps them; `[]` when it has none |
| `name` | string | Its name in the request's language; `""` when it has none there |
| `translations` | object | With `include=translations` only: every content language of the shop, each `{"name": "...", "alias": "..."}`, `""` where the value has no text |

`DELETE` answers 204. A value a product uses (a variant's value, an option, a specification) answers 409 saying how many
products use it, nothing deleted. A value of another field answers 404.

## Options and specifications

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/items/:id/options` | The product's options in their order | Items: View |
| `GET v1/alfa/items/:id/options/:valueId` | One option | Items: View |
| `POST v1/alfa/items/:id/options` | A value made an option of the product | Items: Edit |
| `PATCH v1/alfa/items/:id/options/:valueId` | Its price change, and its place | Items: Edit |
| `DELETE v1/alfa/items/:id/options/:valueId` | The option removed | Items: Edit |
| `GET v1/alfa/items/:id/informational` | The product's specifications in their order | Items: View |
| `PUT v1/alfa/items/:id/informational` | The specifications replaced | Items: Edit |

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/42/options" \
  -d '{"value_id": 71, "operation": "+", "amount": "49.00", "apply_on": "final"}'
```

An option reads `id` (`42-71`), `item_id`, `value_id`, `field_id`, `code`, `name` (the value's),
`operation` (`+`, `-`, `%`, `-%`, or null for an option that changes no price), `amount`, `apply_on` (`start`, the
net price, or `final`, the price with tax, for a fixed amount; or null to follow the shop's **Price adjustments apply
to** at the moment it is priced, see [Pricing](../services/pricing.md#the-price-rows-of-a-product)) and `ordering`; with `include=translations` the
value's texts in every language. A value is offered as an option when its field is published, not informational,
available in the product's categories and not one of the product's variant fields, and the value is published: any
other answers 422 at `/value_id`; a value that is already an option answers 409. An amount finer or larger than an
amount is kept at answers 422 at `/amount`.

| Field | Type | What it is |
|---|---|---|
| `id` | string | The product's id and the value's, joined by `-` (`"42-71"`) |
| `item_id` | integer | The product |
| `value_id` | integer | The value offered; the option's routes name it by this id |
| `field_id` | integer | The value's item field |
| `operation` | string or null | `+` adds `amount`, `-` takes it off, `%` adds `amount` percent, `-%` takes `amount` percent off; null for an option that changes no price |
| `amount` | decimal text or null | The price change, exact, eight places (`"49.00000000"`): an amount for `+` and `-`, a percent for `%` and `-%`; null for none |
| `apply_on` | string or null | See above: `start`, `final`, or null for the shop's setting |
| `ordering` | integer | Its place in the product's options, smallest first; a new option goes last |
| `code` | string or null | The value's code; null for none |
| `name` | string | The value's name in the request's language |
| `translations` | object | With `include=translations` only: the value's texts in every content language, each `{"name": "...", "alias": "..."}` |

`PATCH` changes the parts it sends (`operation`, `amount`, `apply_on`) and keeps the others; `ordering` moves the option
to that place in the list. `DELETE` answers 200 with `removed: true` and `meta.cart_selections_removed`, the selections
of the product's cart lines that chose the option (the lines stay). The removed option's answer holds `id`, `item_id`,
`value_id` and `removed`; `meta.cart_selections_removed` is a count.

`PUT v1/alfa/items/:id/informational` takes `{"value_ids": [80, 81]}`, the values the product shows as its
specifications, in that order; `[]` for none. A value the product does not show yet that is not a published value of
a published informational field answers 422 at its place (`/value_ids/1`); one it already shows is kept.

A specification reads the same on the `GET` and in the answer of the `PUT`, 200 with the product's specifications in
their order (type `iteminformational`):

| Field | Type | What it is |
|---|---|---|
| `id` | string | The product's id and the value's, joined by `-` (`"42-80"`) |
| `item_id` | integer | The product |
| `value_id` | integer | The value shown |
| `field_id` | integer | The value's item field, an informational one |
| `ordering` | integer | Its place in the product's specifications, smallest first |
| `code` | string or null | The value's code; null for none |
| `name` | string | The value's name in the request's language |
| `translations` | object | With `include=translations` only: the value's texts in every content language, each `{"name": "...", "alias": "..."}` |

## A field's visibility and actions on a product

Two buttons of a product's item fields, on the product screen:

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/items/:id/fields/:fieldId/visibility` | The field's **Visibility** on this product, as its popup shows it | Items: View |
| `PUT v1/alfa/items/:id/fields/:fieldId/visibility` | The popup's save: this product's rule for the field, or none | Items: Edit |
| `GET v1/alfa/items/:id/fields/:fieldId/actions` | The action buttons the field's plugin offers on a row of the product | Items: View |
| `POST v1/alfa/items/:id/fields/:fieldId/actions/:actionId` | One of them, run through the field's plugin | Items: Edit, and Orders: Edit for an action on an order's line |

A field is named by its id. A product that does not exist answers 404, and so does a field the product's fields popup
does not list ("The product has no item field 9.").

**Visibility.** A field may carry a rule of its own (an item field's `showon`, see [Item fields](./catalogue.md#item-fields)), and a
product may set its own rule for the field, which then applies on that product in place of the field's. The read:

```json
{"data": {"type": "productfields", "id": "6", "attributes": {
  "id": 6, "item_id": 42,
  "rule": {"action": "show", "match": "all", "rules": [{"operand": "5.value", "operator": "=", "value": [12]}]},
  "state": "set", "summary": "..."}}}
```

`rule` is the product's own rule, in the shape of a field condition (see
[Field conditions](../plugins/form-field-plugins.md#field-conditions-showon)), each operand another item field's
number and `value`; `null` when the product sets none. `state` is what the product's field shows: `set` (the product's
own rule), `inherited` (the field's rule applies), `none` or `invalid`; `summary` is the rule in words.

The `PUT` takes `{"rule": {...}}`, the rule as an object or its JSON text, or `{"rule": null}` to remove the product's
rule, so that the field's own applies again (`ItemFieldsAdminHelper::saveVisibility()`). It answers 200 with the
visibility as it now stands. A body without `rule`, or a rule that is not JSON (an object), is refused with 422 at
`/rule`. A product or a field that is not saved answers 409 ("The rule was not saved: the product and the field must
both be saved ones."). A save that failed answers 500, "Where the field shows could not be set; the log says why.".

**Actions.** A field's plugin may offer buttons on the product's rows (its
[onGetFieldActions](../plugins/item-field-plugin-events.md#ongetfieldactions), run by its
[onExecuteFieldAction](../plugins/item-field-plugin-events.md#onexecutefieldaction)). `GET .../actions` lists those it offers now on one row:
`filter[scope]` is `item` (the product, the default), `combination`, `option` or `order` (an order's line), and
`filter[scope_id]` the row's id (the product's for `item`). Another scope answers 400. Each action has `id`, `label`,
`mutates` (whether it changes something), `enabled`, `requires_confirmation`, `confirmation_message` and `data`.

`POST .../actions/:actionId` runs one through the field's plugin (`ItemFieldActions::run()`, the code of the screen's
action buttons). The body is the action's data, `{"scope": "item", "scope_id": 42}` with the plugin's own keys; the
product is the route's. The answer is 200 with `meta.action`, the plugin's answer: `success`, and as the plugin gives
them `message`, `refresh`, `html`, `redirect` and `payload`. The plugin's refusal answers 422 with its sentence. A
field whose plugin is not there, or takes no actions, answers 409. An error the plugin throws while it runs the action
answers 500, "This could not be finished, and part of it may have been done. The log says why. Check what stands before
you try again.". A caller without Orders: Edit asking an action on an order's line is refused with 403.

## A product with its graph

`POST v1/alfa/items` and `PATCH v1/alfa/items/:id` take a product's graph beside its own fields, written with it in one
transaction: `field_values`, `options`, `informational` and `combinations`, each variant with its `stock`.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items" \
  -d '{
    "sku": "SMX", "state": 1, "manage_stock": 1, "id_category_default": 3, "categories": [3],
    "translations": {"en_gb": {"name": "Smartphone X"}},
    "field_values": [
      {"field": 5, "code": "silver", "translations": {"en_gb": {"name": "Silver"}}},
      {"field": 9, "code": "2y", "translations": {"en_gb": {"name": "Two years"}}}
    ],
    "options": [{"value": {"field": 9, "code": "2y"}, "operation": "+", "amount": "49.00"}],
    "informational": [{"field": 7, "code": "aluminium"}],
    "combinations": [
      {"values": {"5": "silver", "6": "512gb"}, "sku": "SMX-SLV-512",
       "stock": [{"location_id": 1, "quantity": "5"}]}
    ]
  }'
```

- `field_values`: each
  `{"field": ..., "code": ..., "state": ..., "ordering": ..., "params": {...}, "translations": {...}}`, `field` an
  item field's id as a JSON number (here 5, the colour, and 9, the warranty). A value the field already has with that
  code is changed; any other is created.
- `options`: each `{"value_id": 71}` or `{"value": {"field": 9, "code": "2y"}}` with `operation`, `amount`
  and `apply_on`; `value_id` and `value` each take either form. A value the product already offers has its price change
  set to what is sent (a part left out is none); any other is added.
- `informational`: the specifications in order, each a value's id or `{"field": ..., "code": ...}`; they replace the
  product's list.
- `combinations`: each `{"values": {...}, ...}`, the values as field id to value (id or code), and the
  keys a variant's own route takes (`sku`, `gtin`, `mpn`, `state`, `manage_stock`, `default`, `overrides`,
  `translations`, `prices`) and `stock` (`[{"location_id": 1, "quantity": "5"}]`, the figure each location takes). A
  variant the product already has with those values is changed; any other is created.

A value is named by its id as a JSON number above 0, or by its code as text. In `options` and `informational` the code
goes in `{"field": 9, "code": "2y"}`, the field by its id as a JSON number (`"field": "9"` or a field's former key
answers 422) and the code a JSON string (`"code": 512` answers 422); a string alone, `"71"` among them, names no value
there and answers 422. In a variant's `values` the key is the field's id (`"6"`; a key that is no field's id answers
422 with `field_unknown`) and the value stands alone: a number names it by its id, text by its code, so `{"6": "512"}`
names the value whose code is `512` and `{"6": 512}` the value whose id is 512.

**The order of resolution.** The values first, then the product itself, then its options and specifications, then its
variants, then their stock: each part can name what an earlier part made, so a request can make a value and use it at
once. A part that cannot be read answers 422 at its pointer, with every other such part, before anything is written.
Then the first part refused answers its refusals, each with its JSON pointer and status, and nothing of the request is
written, the product's own fields included:

```json
{"errors": [{"title": "combinations[0].values.6.code: The field has no value with the code 512gb. Nothing was saved.",
  "code": 422, "source": {"pointer": "/combinations/0/values/6/code"}}]}
```

A written graph answers the product with `meta.written`, what each part wrote:

```json
"meta": {"written": {
  "field_values": [{"pointer": "/field_values/0", "field_id": 5, "id": 13, "created": true},
                   {"pointer": "/field_values/1", "field_id": 9, "id": 72, "created": true}],
  "options": [{"pointer": "/options/0", "value_id": 72, "created": true}],
  "informational": [80],
  "combinations": [{"pointer": "/combinations/0", "id": 305, "created": true}],
  "stock": [{"pointer": "/combinations/0/stock/0", "line": 0, "item_id": 42, "combination_id": 305, "location_id": 1,
             "before": 0, "after": 5, "delta": 5, "operation_id": "invop_8c1f2d0e5a7b9c1d3e4f"}]
}}
```

The answer's `data` is the product as a read of it gives it (see [Items](./catalogue.md#items)). `meta.written` comes
when the request sent a part of the graph, and then holds all five parts:

| Field | Type | What it is |
|---|---|---|
| `field_values` | list of objects | One entry for each value of `field_values`, in the order sent; `[]` when none was sent |
| `options` | list of objects | One entry for each option of `options`, in the order sent; `[]` when none was sent |
| `informational` | list of integers or null | The ids of the values `informational` named, in the order sent; null when the request sent no `informational` |
| `combinations` | list of objects | One entry for each variant of `combinations`, in the order sent; `[]` when none was sent |
| `stock` | list of objects | One entry for each stock figure of the variants, in the order sent; `[]` when none was sent |

**An entry of `field_values`, `options` or `combinations`:**

| Field | Type | What it is |
|---|---|---|
| `pointer` | string | The entry's place in the request, a JSON pointer (`/combinations/0`) |
| `field_id` | integer | `field_values` only: the value's field |
| `id` | integer | `field_values`: the value's id; `combinations`: the variant's id |
| `value_id` | integer | `options` only: the value the product offers |
| `created` | boolean | `true` when the request made it, `false` when it changed one the shop had |

**An entry of `stock`** holds `pointer`, the figure's place in the request (`/combinations/0/stock/0`), and the keys of
a line of a stock adjustment's answer (see [Stock adjustments](#stock-adjustments)) but `available_quantity`. Its `line`
is the figure's place among every stock figure of the request, from 0, the variants taken in the order sent.

A graph removes nothing: an option, a variant or a value goes through its own `DELETE`. The movements of the stock a
graph sets record the source `api`. The item screen's own lists (`fields`, `combinations_default`,
`deleted_combination_ids`, `deleted_option_value_ids`, `deleted_info_value_ids`, `info_values`, `item_downloads`) are
not keys of the API and answer 422 naming them. A change does take the product's `field_order` and `field_required`
(see [Items](./catalogue.md#items)).

## Stock adjustments

`POST v1/alfa/inventory/adjustments` sets or corrects stock. The body holds `reason` (at most 255 characters, left out
for none) and `lines`, 1 to 500. Each line names a unit by `sku`, or by `item_id` and `combination_id` (0 or left out
for the product itself), a `location_id` (the default location when left out) and either `set` (the figure the record
takes) or `delta` (a signed change, positive for goods received), each a decimal of at most 8 places such as `"7"`:

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  -H "Idempotency-Key: erp-stock-2026-11-23-000123" \
  "https://your-shop.example/api/index.php/v1/alfa/inventory/adjustments" \
  -d '{
    "reason": "ERP stock sync",
    "lines": [
      {"sku": "SMX-WHT-512", "location_id": 1, "set": "7"},
      {"item_id": 42, "combination_id": 301, "delta": "-2"}
    ]
  }'
```

Every line is judged first, as the stock editors judge a figure: a `set` line by its unit (the archive, the unit's
tracking, the integrity of its figures) and its figure (the location, what open orders reserve, the floor at zero); a
`delta` line by its unit, and by its location, the reservations and the floor when it is applied. All are applied in
one transaction: every line, or none. The answer, 200, gives each line's figure before and after, the change, the
operation that recorded it and the unit's available quantity:

```json
{
  "data": {
    "type": "inventoryadjustments",
    "id": "erp-stock-2026-11-23-000123",
    "attributes": {
      "id": "erp-stock-2026-11-23-000123",
      "lines": [
        {"line": 0, "item_id": 42, "combination_id": 305, "location_id": 1, "before": 5, "after": 7, "delta": 2,
         "operation_id": "invop_8c1f2d0e5a7b9c1d3e4f", "available_quantity": 7},
        {"line": 1, "item_id": 42, "combination_id": 301, "location_id": 1, "before": 9, "after": 7, "delta": -2,
         "operation_id": "invop_8c1f2d115a7b9c1d3e50", "available_quantity": 4}
      ]
    }
  }
}
```

`id` is the request's Idempotency-Key, and `lines` holds one entry for each line of the request, in its order:

| Field | Type | What it is |
|---|---|---|
| `line` | integer | The line's place in the request's `lines`, from 0 |
| `item_id` | integer | The product |
| `combination_id` | integer | The variant; 0 for the product itself |
| `location_id` | integer | The location whose stock record the line set or changed |
| `before` | number | The record's stock on hand before the line; 0 where the unit had no record there |
| `after` | number | The record's stock on hand after the line |
| `delta` | number | The change the line made, `after` less `before`; 0 for a `set` line whose figure was already true |
| `operation_id` | string or null | The stock operation that recorded the line's movement; null when the line moved nothing |
| `available_quantity` | number or null | The unit's available quantity, read when the answer is written: a replay reads it again, as it stands then; null when the shop keeps no figure for the unit |

The movements record the source `api`, the key as their correlation (its sha256 when it is longer than 64
characters), the reason as their note and the token's user:
`GET v1/alfa/inventorymovements?filter[operation_id]=invop_8c1f2d0e5a7b9c1d3e4f` lists what a line moved. A line whose
figure was already true has no operation (`operation_id` null). Each line that moved stock announces
`onInventoryAdjusted` to plugins.

**The Idempotency-Key.** Every adjustment carries one, 1 to 255 printable ASCII characters without spaces naming the
request; a request without one, or with a key of another form, answers 422. The same request sent again with the same
key answers the first one's lines with `"meta": {"replayed": true}` and changes nothing, so a request whose answer was
lost is sent again safely. The same key with another body answers 422. A request whose key's first request is still
running waits for it and answers its result, or answers 409 with `Retry-After` after ten seconds. A refused request
keeps no key: send it again, corrected, with the same key. Keys are each API user's own and are kept 30 days.

**An adjustment that failed.** When the database stops a line, the answer is 500 and names the line: "lines[0]: A
database error stopped it. The detail is in the inventory log or the orders log. Nothing was changed.". No line is
applied and the request keeps no key. Stock records another change keeps busy answer 409, and the request can be sent
again in a few seconds.

**Permission.** Items: Edit, the permission of the stock editors.

## Stock records

`GET v1/alfa/inventory/stock` lists the stock records, one a unit and location: `id`, `item_id`, `combination_id`,
`location_id`, `location_title`, `quantity` on hand, `reserved_quantity` held by open orders, and `available` there.
Filters: `filter[sku]`, `filter[item_id]`, `filter[combination_id]` (0 for the product's own records),
`filter[location_id]`; `page[limit]` (1 to 1,000, 100 by default) with `page[after]`, the last record's id;
`links.next` carries it. A SKU that names no unit answers 400, one held by more than one unit, archived or held by its
variants 409. Permission: Items: View.

The records are listed in the order of their id:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The stock record's id; `page[after]` takes it |
| `item_id` | integer | The product |
| `combination_id` | integer | The variant; 0 for the product's own record |
| `location_id` | integer | The stock location (see [Stock locations](./customers-and-configuration.md#stock-locations)) |
| `location_title` | string | The location's title; `""` when no location has that id any more |
| `quantity` | number | The stock on hand there |
| `reserved_quantity` | number | What open orders hold there |
| `available` | number | `quantity` less `reserved_quantity` |

`GET v1/alfa/inventorymovements` takes `filter[combination_id]`, `filter[operation_id]` and `filter[source_type]`
beside its other filters (see [Stock movements](./customers-and-configuration.md#stock-movements)). Movements are the
ledger's record of what a command did: they are read only.
