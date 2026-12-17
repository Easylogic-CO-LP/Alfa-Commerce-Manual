---
sidebar_position: 2
title: Catalogue
description: "The REST API routes for items, categories, manufacturers and item fields of Alfa Commerce, and the storefront's view of an item."
---

# Catalogue

<AlfaVersion verified="3.0.0" />

Read [the overview](./overview.md) first. It has the rules every route follows: the token, pages, languages, how
texts and money are sent, and the status codes.

The catalogue can be read in two ways, and the same item id answers differently in each. That is on purpose.

| | The back office routes | The storefront's view |
|---|---|---|
| Address | `v1/alfa/items` | `v1/alfa/catalog/items` |
| What you see | The list: published and unpublished items (`filter[state]` for the others); one item by its id, whatever its state | Only items a shopper could see: published, inside their publication dates, allowed for the token's user, with a category shown to that user (or none) while **Products of an unpublished category** is **Hidden**; the list also leaves out an item hidden while it is out of stock |
| An unpublished item | 200 | 404 |
| An item whose categories are all unpublished | 200 | 404 with **Hidden**, the default; 200 with **Shown** (see [Products of an unpublished category](../services/listing.md#products-of-an-unpublished-category)) |
| What a record holds | The stored record, as the edit form has it | The item as the shop shows it: texts in one language, the calculated price, the fields and combinations, the pictures |
| Writing | Create, change, delete | Read only |

Build a shop front or an app on the storefront's view. Edit through the back office routes.

In the lists below of what a record holds, `translations` comes only when the read asks for it with
`include=translations`, on a list row as on one record (see [Reading](./overview.md#reading)).

## Items

`v1/alfa/items`, the five standard routes.

**Create.** The name in the site's default language, a default category and a state are enough. Prices are exact
decimal text. `currency_id` 47 is the euro of a fresh installation; read `v1/alfa/currencies` for the ids of your
shop.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items" \
  -d '{
    "translations": {"en_gb": {"name": "Cordless drill"}},
    "sku": "DRILL-18V",
    "state": 1,
    "manage_stock": 0,
    "id_category_default": 1,
    "categories": [1],
    "prices": [{"id": 0, "value": "19.90", "currency_id": 47, "quantity_start": 1}]
  }'
```

The answer, status 201, shortened:

```json
{
  "data": {
    "type": "items",
    "id": "1",
    "attributes": {
      "id": 1,
      "id_category_default": 1,
      "sku": "DRILL-18V",
      "manage_stock": 0,
      "state": 1,
      "prices": [{"id": 1, "value": "19.90", "currency_id": 47, "quantity_start": 1, "state": 1}],
      "categories": [1],
      "name": "Cordless drill"
    }
  },
  "meta": {
    "tasks": [{
      "id": 2, "type": "job", "handler": "price.set.prepare", "state": "pending",
      "links": {"self": "https://your-shop.example/api/index.php/v1/alfa/tasks/2"}
    }]
  }
}
```

`meta.tasks` lists the work the save left to the shop's background work, and is there only when it left some: here
the price index prepares the prices of a currency the shop's prices did not use before. See
[Tasks](./documents-and-tasks.md#tasks).

Read it back, with every language:

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" "https://your-shop.example/api/index.php/v1/alfa/items/12?include=translations"
```

**Stock.** Stock is not a field to overwrite. A stock figure in the body is an instruction to the stock service
and counts only when the body carries `stock` or `inventory_stock`. For a product stocked at one location send
`stock`, one figure. For several locations send `inventory_stock`, an object of location id to figure, each figure
the stock to hold there: `{"manage_stock": 1, "inventory_stock": {"1": "3", "2": "2"}}`. The ids are those of
`v1/alfa/locations`. A product with combinations holds its stock on them. Another shape is refused with 422. A
product that tracks stock reads `stock` and `available_quantity` 0 when it holds no stock record; one that does not
track stock reads null for both, or the figures its stock records kept when it stopped tracking stock. See
[Stock](../services/stock.md).

**A list row holds:** `id`, `name`, `alias`, `sku`, `gtin`, `mpn`, `state`, `featured`, `stock`,
`available_quantity`, `manage_stock`, `stock_action`, `is_virtual`, `discount_rules`, `combination_count`,
`id_category_default`, `category_ids`, `manufacturer_ids`, `publish_up`, `publish_down`, `modified`,
`commerce_changed_at`, `ordering`.

**One record holds also:** `short_desc`, `full_desc`, `meta_title`, `meta_desc`, `quantity_min`, `quantity_max`,
`quantity_step`, `stock_low`, `low_stock_notify`, `backorder`, `min_qty`, `width`, `height`, `depth`, `weight`,
`meta_data`, `robots`, `prices`, `prices_state`, `categories`, `manufacturers`, `labels`, `label_corners`,
`label_list_slots`, `label_item_slots`, `hidden_labels`, `new_label`, `new_until`, `new_label_corner`, `own_labels`, `shipments_scope`,
`shipments`, `allowedUsers`, `allowedUserGroups`, `sections`, `layouts`, `stock_low_message`, `stock_zero_message`,
`field_order`, `field_required`, `medias`, `translations`, `fields`, `options`, `combinations`, `informational`,
`related`, `created`, `created_by`, `modified_by`. It has `categories` and
`manufacturers` in place of the list's `category_ids` and `manufacturer_ids`, and no `combination_count`. Each
combination in `combinations` holds its own `prices_state`, the state of its own price rows, for
[Many units in one request](#many-units-in-one-request), and its own `shipments` (below). `created` is when the
product was made, UTC.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The item's id |
| `name` | string | The name, in the request's language (see [Reading](./overview.md#reading)) |
| `alias` | string | The name in its address (the alias), in that language |
| `short_desc`, `full_desc` | string | One record only. The short and the full description, HTML, in that language |
| `meta_title`, `meta_desc` | string | One record only. The page's title and description for search engines, in that language |
| `sku` | string | The product's own SKU; `""` for none (see [SKUs and variants](#skus-and-variants)) |
| `gtin`, `mpn` | string | The product's barcode (GTIN) and the maker's part number; `""` for none |
| `id_category_default` | integer | The id of its default category |
| `state` | integer | 1 published, 0 unpublished, 2 archived (kept for the orders that hold it), -2 in the trash |
| `featured` | integer | 1 featured, 0 not (see Featured below) |
| `stock` | number or null | The stock on hand: the product's own stock records, or the sum over its variants that are not archived while it has some; see **Stock** above for 0 and null |
| `available_quantity` | number or null | What can be sold: the product's own stock records at the locations that sell, or the sum over its published variants that track stock while it has variants |
| `manage_stock` | integer | 1 the product tracks stock, 0 it does not |
| `stock_action` | integer | What the shop does when the product has no stock: -1 as the shop's setting (**Use Global**), what a create that leaves it out stores; 0 **No action**, 1 **Show notify button**, 2 **Hide when out of stock** |
| `is_virtual` | integer | 1 a virtual item, which needs no shipping; 0 not |
| `discount_rules` | integer | 1 or 0, see The discount rules switch below |
| `combination_count` | integer | List only. Its variants, published and unpublished (archived ones are not counted) |
| `category_ids`, `manufacturer_ids` | string or null | List only. The ids of its categories, and of its manufacturers, as comma separated text (`"1,3"`); null for none |
| `categories`, `manufacturers` | list of integers | One record only. The ids of its categories, and of its manufacturers |
| `quantity_min` | decimal text | One record only. **Minimum quantity**: the smallest quantity sold, exact to 8 places (`"1.00000000"`) |
| `quantity_max` | decimal text or null | One record only. **Maximum quantity** one cart line may hold; null for no limit |
| `quantity_step` | decimal text | One record only. **Quantity increment**: quantities are sold in whole multiples of it |
| `stock_low` | number or null | One record only. **Low stock value**: the product counts as low on stock at or below it; null for the shop's setting |
| `low_stock_notify` | integer | One record only. **Notify on low stock**: 1 sends a notification in the back office when the salable stock drops to `stock_low` or below; 0 not |
| `backorder` | string or null | One record only. **Backorders**, what happens when more is ordered than can be sold: `deny` (the order line is refused), `allow` (accepted and owed to the customer), `allow_notify` (accepted, and staff are notified each time); null for the shop's setting |
| `min_qty` | number or null | One record only. **Safety stock**: units the shop keeps off sale; null for the shop's setting |
| `width`, `height`, `depth`, `weight` | decimal text | One record only. The dimensions and the weight, exact to 8 places; `"0.00000000"` for none |
| `meta_data` | string | One record only. The stored metadata as JSON text, `{"robots": "noindex, follow"}`; read `robots` instead |
| `robots` | string | One record only. What search engines are told on the product's page: `""` as the shop, `index, follow`, `noindex, follow`, `index, nofollow` or `noindex, nofollow` |
| `prices` | list of objects | One record only. The product's own price rows (below) |
| `prices_state` | string | One record only. 32 hexadecimal digits, see Prices written by two systems below |
| `labels` | list of integers | One record only. The labels it ticks; see **Labels** below |
| `label_corners`, `label_list_slots`, `label_item_slots` | object | One record only. By label id; see **Labels** below |
| `hidden_labels` | list of integers | One record only. The labels it does not show, where their categories would show them; see **Labels** below |
| `new_label` | integer or null | One record only. Null as the shop, 1 always new, 0 never; see **Labels** below |
| `new_label_corner` | string or null | One record only. See **Labels** below |
| `own_labels` | list of objects | One record only. Its own labels (below) |
| `new_until` | date text or null | One record only. **New until**: while `new_label` is null, the product counts as new until this UTC time; null for the shop's days |
| `shipments_scope` | string | One record only. The item form's choice: `all` (it ships with every method) or `only` (with the methods of `shipments`) |
| `shipments` | list of integers | One record only. See The shipping methods a product ships with below |
| `allowedUsers` | list of integers | One record only. The ids of the users who alone may see and buy it; `[]` for everyone its categories allow |
| `allowedUserGroups` | list of integers | One record only. The ids of the Joomla user groups whose members alone may see and buy it; `[]` for everyone its categories allow |
| `sections` | list of objects | One record only. The rows of its **Sections** tab (below) |
| `layouts` | object | One record only. Its choices on the form's layout settings, by their names (`layout`, `card`, `card_images`, `card_images_count`, `images`, `images_grid_columns`, `manufacturers`, `categories`, `related`, `related_count`); a choice left empty, or not there, follows the category, the menu item or the shop |
| `stock_low_message`, `stock_zero_message` | string | One record only. The product's own message for low stock and for no stock, in the request's language; `""` for the shop's |
| `field_order`, `field_required` | list of integers, object | One record only. See The field order and Required below. `field_required` holds only the fields the product pins, each `true` or `false` |
| `related` | list of objects | One record only. See [Related products](#related-products) |
| `medias` | list of objects | One record only. Its pictures and links, in their order (below) |
| `translations` | object | With `include=translations`: by language (`en_gb`), the texts `name`, `alias`, `short_desc`, `full_desc`, `meta_title`, `meta_desc`, `stock_low_message` and `stock_zero_message` |
| `fields` | list of objects | One record only. The item fields its options, variants and specifications use, in the product's field order (below) |
| `options` | list of objects | One record only. Its options, in their order (below) |
| `combinations` | list of objects | One record only. Its published variants, in the variants grid's order (below). The unpublished ones are read on [Variants](./variants.md#variants) |
| `informational` | list of objects | One record only. Its specifications, in their order (below) |
| `publish_up`, `publish_down` | date text or null | UTC, `Y-m-d H:i:s`; null for no start, or no end |
| `created` | date text or null | One record only. When the product was made, UTC; null on a product made before the date was kept |
| `created_by`, `modified_by` | integer | One record only. The ids of the users who made it and who last saved it |
| `modified` | date text | When it was last saved, UTC |
| `commerce_changed_at` | date text or null | When its stock, prices or own fields last changed, UTC to the microsecond; see What changed since your last read below |
| `ordering` | integer | Its place in the order set on the Products list |

**A price row** (`prices`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The row's id |
| `item_id` | integer | The product |
| `combination_id` | null | Always null: these are the product's own rows. A variant's rows are read on its own route |
| `mode` | string | `price`: the row states the price |
| `operation` | null | Null on the product's rows; a variant's rows have their own (see [Variants](./variants.md#variants)) |
| `value` | decimal text | The price without tax, in the row's currency, with at least its decimals (`"19.90"`, `"0.125"`) |
| `override_value` | decimal text or null | The sale price; null for no sale |
| `override_type` | string | What the sale price is: `start`, a price without tax that the taxes are added to, or `final`, the price with tax the customer pays. It counts only when `override_value` is set |
| `currency_id` | integer | The currency the row applies in; 0 for any |
| `country_id` | integer | The place it applies to; 0 for any |
| `usergroup_id` | integer | The user group it applies to; 0 for any |
| `user_id` | integer | The customer (a user's id) it applies to; 0 for any |
| `publish_up`, `publish_down` | date text or null | The row's period, UTC; null for no start, or no end |
| `quantity_start`, `quantity_end` | number or null | The quantity tier the row applies to; null for no bound |
| `state` | integer | 1 the row applies, 0 it is switched off |
| `ordering` | integer | The row's ordering number |
| `created_by`, `modified_by` | integer | The users who made it and last changed it; 0 when none was recorded |

**A media entry** (`medias`), the same on a category, a manufacturer and the storefront's view:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The entry's id |
| `item_id` | integer | The record it belongs to |
| `origin` | string | What the record is: `item`, `combination`, `category` or `manufacturer` |
| `type` | string | `image`, a file the shop keeps, or `url`, an outside link shown from its address (see [Images given by their address](#images-given-by-their-address)). A write that leaves it out writes `image`. Any other word is refused with 422 at the row's `type` (`media/0/type`), and nothing is saved |
| `path` | string | The image's file from the site's root (`images/...`), or for `url` the address whole |
| `thumbnail` | string | The thumbnail's file; for an image without one of its own, the image's file; for a `url` without one of its own, the thumbnail the Options set for links |
| `url` | string | The address the file is shown from; for `url` the address as stored |
| `thumbnail_url` | string | The address the thumbnail is shown from; an image without a thumbnail of its own shows the placeholder picture |
| `color` | string or null | The image's main colour, `rgb(r,g,b)`; empty when it could not be read |
| `alt` | string or null | The alternative text |
| `ordering` | integer | Its place in the gallery |
| `thumbnail_origin` | string or null | What the thumbnail was made from: `image` (the entry's own image) or `chosen` (a picture chosen for it); null on an entry saved before this was kept |
| `source_url` | string or null | The address the shop fetched the image from; null for an image uploaded or picked |
| `source_url_hash` | string or null | The sha256 of `source_url`, by which the same address is not fetched twice for one record |

**An own label** (`own_labels`):

| Field | Type | What it is |
|---|---|---|
| `name` | object | Language to text, keyed as in `translations` (`{"en_gb": "Last pieces"}`) |
| `bg`, `color` | string | The background and the text colour, hexadecimal; `""` for the template's own |
| `class` | string | Classes of the shop's own on the label |
| `list_slot`, `item_slot` | string | The place a card, and the product page, shows it in (the places are listed under **Labels** below); `""` not shown automatically there |
| `corner` | string | The corner of the image it sits in: `top-left`, `top-right`, `bottom-left` or `bottom-right` |
| `publish_up`, `publish_down` | date text or null | When it shows, UTC; null for no limit |

**A section of the product** (`sections`), in the order the product's page shows them:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The row's id; a write sends it back to change that row |
| `page_section_id` | integer | The shop's section the row replaces on this product (see [Sections](#sections)); 0 for a section of the product's own |
| `hidden` | integer | 1 hides the shop's section it replaces on this product; 0 not |
| `placement` | string | Where the product page shows a section of the product's own, one of the places of [Sections](#sections); a row that replaces a section keeps `sections` and stands in that section's place |
| `title`, `body` | object | Language to text (`{"en_gb": "..."}`); `[]` when the row has no text |

**A field** (`fields`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The item field's id |
| `name` | string | Its name, in the request's language |
| `type` | string | The item field plugin that handles it |
| `informational` | integer | 1 a specification, 0 a field the customer chooses |
| `required` | integer | The field's own **Required**, 1 or 0; the product's own choice is in `field_required` |
| `ordering` | integer | Its place in the **Fields** list |
| `values` | list of objects | The values of the field the product uses, each with `id`, `item_field_id`, `name` (in the request's language) and `ordering` (null here) |

**An option** (`options`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The option's own row id |
| `value_id` | integer | The value offered |
| `operation` | string or null | `+`, `-`, `%` or `-%`; null for an option that changes no price |
| `amount` | decimal text or null | The change: an amount for `+` and `-`, at the shop's default currency's decimals or more; a percentage for `%` and `-%` |
| `apply_on` | string or null | `start`, `final`, or null for the shop's setting (see [Options and specifications](./variants.md#options-and-specifications)) |
| `ordering` | integer | Its place among the product's options |
| `value` | object or null | The value, with `id`, `item_field_id`, `name` and `ordering` (null here) |

**A variant** (`combinations`), as the product's record lists it:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The variant's id |
| `default_on` | integer | 1 for the variant the product opens on, 0 for the others |
| `sku`, `gtin`, `mpn` | string | The variant's own codes; `""` for none |
| `stock` | number | Its stock on hand, from its stock records; 0 for none |
| `available_quantity` | number | What can be sold of it, from its stock records; 0 for none |
| `manage_stock`, `stock_action` | integer or null | Its own settings, as the product's fields; null follows the product |
| `backorder` | string or null | `deny`, `allow` or `allow_notify`; `""` the shop's setting; null follows the product |
| `min_qty` | number or null | Its safety stock; null follows the product |
| `weight`, `width`, `height`, `depth` | decimal text or null | Its own; null follows the product |
| `quantity_min`, `quantity_max`, `quantity_step` | decimal text or null | Its own quantity rules; null follows the product |
| `in_stock` | boolean | Whether a shopper can buy it now: in stock, or on backorder |
| `value_ids` | list of integers | The values that make it, one of each variant field |
| `values` | list of objects | Those values, each with `id`, `item_field_id`, `name` and `ordering` (null here) |
| `prices_state` | string or null | The state of its own price rows (see [Many units in one request](#many-units-in-one-request)) |
| `shipments_scope` | string | `inherit` (it ships as the product), `all` or `only` |
| `shipments` | list of integers or null | Null as the product, `[]` every method, else the methods it ships with only |

**A specification** (`informational`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The value's id |
| `item_field_id` | integer | Its field |
| `value_id` | null | Always null: the value's id is `id` |
| `name` | string | The value's name, in the request's language |

**A related product** (`related`): `item_id` (integer), `combination_id` (integer or null) and `values` (an object of
field id to value id), as [Related products](#related-products) describes them.

**Related lists you can send:** `categories`, `manufacturers`, `allowedUsers`, `allowedUserGroups`, `prices`,
`robots`, `related`, `labels`, `sections`. Left out, each stays as it was.

**Featured.** `featured` is 1 for a product the shop features (the star of the Products list) and 0 for the others.
A create or change writes it as it writes `state`: only for an account with the products' Change State permission, a
value from any other account being dropped. `false` and `null` write 0, and a `PATCH` that leaves it out keeps it.
`filter[featured]=1` lists the featured products, `0` the others.

**The discount rules switch.** `discount_rules` is 1 (the product takes the discount rules that reach it, the
default) or 0 (excluded from every discount rule, whatever the rules say). A variant follows it unless the variant sets
its own (`overrides.discount_rules` of [Variants](./variants.md#variants)).

**The shipping methods a product ships with.** `shipments` lists the ids of the shipping methods the product ships
with only, or is `[]` when it ships with every method. Each combination's `shipments` is `null` when it ships as its
product, `[]` for every method, or the ids it ships with only. A create or change takes the product's list as the item
form posts it: `shipments_scope`, `all` or `only`, and `shipments`, the methods of `only`; `shipments` sent alone is
read as its choice (`[]` every method, ids those only). Refused with 422 at its pointer, nothing saved: a scope other
than the two, a `shipments` that is not a list of ids, `only` with no method, and a method that is not published, unless
the product's list holds it already. A write that sends neither keeps the list. A variant's list is written on the
variant's own route (see [Variants](./variants.md#variants)); in a product's graph, a variant that sends
`shipments` or `shipments_scope` answers 422. See [Shipping per product](../services/payments-and-shipments.md).

**Labels.** What the product's **Labels** tab keeps, in the shape a write sends back:

| Key | What it is |
|---|---|
| `labels` | The ids of the shop's labels the product ticks (see [Labels](#labels)). A label its categories alone show is not among them. |
| `label_corners` | By label id, the corner of the image this product shows that label in: `top-left`, `top-right`, `bottom-left` or `bottom-right`. A label left out takes the label's own. |
| `label_list_slots` | By label id, the place this product's cards show that label in. A label left out takes the label's own. |
| `label_item_slots` | By label id, the place this product's page shows that label in. A label left out takes the label's own. |
| `hidden_labels` | The ids of the labels this product does not show, where their categories would show them: **Hide on this product**. A label sent here and in `labels` is ticked. |
| `new_label` | The product's choice for the New label: `null` as the shop (new until `new_until`, else for the days Options sets), `1` always new, `0` never. The choice counts everywhere the shop asks whether the product is new: the label, the New arrivals filter and the discount rules that leave new products out. |
| `new_label_corner` | The New label's corner on this product, `null` for the label's own |
| `own_labels` | The product's own labels, in their order, each with `name` (an object of language to text, keyed as in `translations`), `bg` and `color` (hexadecimal, empty for the template's own), `class`, `list_slot` and `item_slot` (empty: not shown automatically there), `corner`, and `publish_up` and `publish_down` (UTC, `null` for no limit) |

A card's places are `image`, `title`, `buy-form` and `specifications`; a product page's are `image`, `title`,
`buy-form`, `short-description`, `full-description`, `near-add-to-cart` and `specifications`. A write that sends
`labels` replaces the ticks with them, each placed as `label_corners`, `label_list_slots` and `label_item_slots` name
it; those three sent without `labels` answer 422. A write that leaves `labels` out keeps the ticks, and one that
leaves `hidden_labels` out keeps the labels turned off. `null` for
`new_label`, `new_label_corner` or `own_labels` sets the New label as the shop, its corner as the label, or no own
label; a key left out keeps what is stored. An own label without a name in any language is left out, and one whose
period ends before it starts is refused, naming it.

```json
{
  "labels": [3, 7],
  "label_corners": {"7": "bottom-right"},
  "label_list_slots": {},
  "label_item_slots": {"3": "near-add-to-cart"},
  "hidden_labels": [],
  "new_label": null,
  "new_label_corner": null,
  "own_labels": [
    {"name": {"en_gb": "Last pieces", "el_gr": "Τελευταία κομμάτια"}, "bg": "#333333", "color": "#ffffff", "class": "",
     "list_slot": "image", "item_slot": "title", "corner": "top-left", "publish_up": null, "publish_down": null}
  ]
}
```

**The product's own sections.** A write may send `sections`, the rows of the product's **Sections** tab, in the order
the product's page shows them: each `{"page_section_id": 4, "hidden": 0, "title": {...}, "body": {...}}`, with `id` to
change a row the product has. `page_section_id` names the shop's section the row replaces on this product (see
[Sections](#sections)), or is 0 for a section of the product's own; `hidden` 1 hides the shop's section it replaces on
this product. `placement` is the place of a section of the product's own, `sections` when left out. `title` and `body` are objects of language to text (`{"en_gb": "..."}`); a replacing row whose title or
body is empty shows the title or body of the shop's section. A row of the product's own with no text in any language is
left out, one with a body and no title in the shop's default language is refused, and so is a row that replaces a
section the shop does not have or one an earlier row already replaces. Rows not sent are removed; a `PATCH` that leaves
`sections` out keeps them. One record carries them in `sections`, in this shape, each row with its `id` (see
**A section of the product** above), so a read can be sent back as it is; a list row does not. No other route reads
them, and the storefront's view does not carry them: the product's page on the site draws them.

**Prices.** A price row whose period ends at or before it starts, and one whose sale on the price is above the price
(`override_value` above `value` when `override_type` is `start`), are refused with 422 at `/prices`, naming the row, and
nothing is saved. The dates of a price row are UTC.

**Publish dates.** `publish_up` and `publish_down` sent with `Z` or an offset are that moment; sent without one, they
are read in the API account's time zone. The same holds for a product's own labels (`own_labels`), and for a
category's, a label's, a section's, a discount's, a tax's and a cart rule's. See [Writing](./overview.md#writing).

**Prices written by two systems.** One record holds `prices_state`, the state of the item's own price rows (32
hexadecimal digits). A `PATCH` that sends `prices` may send the `prices_state` it read with them: when the item's
prices changed since, the answer is 409 with the title "prices: the product's prices changed since you read them
(prices_state). Read it again. Nothing was saved." and nothing of the change is saved. Without `prices_state`, the
prices are written as sent. `prices_state` sent on a create, without `prices`, or in another shape answers 422. See
[Two systems that both write prices](./notifications.md#two-systems-that-both-write-prices).

**A product with its graph.** A create or change also takes `field_values`, `options`, `informational` and
`combinations` (each variant with its `stock`), written with the product in one transaction, in a fixed order: see
[A product with its graph](./variants.md#a-product-with-its-graph). The read's `fields` and the item form's own lists
(`combinations_default`, `deleted_combination_ids`, `deleted_option_value_ids`, `deleted_info_value_ids`,
`info_values`, `item_downloads`) are not keys of the API: a create or change that carries one answers 422 naming it,
and nothing is saved; the item is not locked. The downloads have routes of their own ([Downloads](#downloads)).

**The field order and Required.** A change also takes the product's field order and its **Required** choices, as its
Variants tab posts them with the product's save:

```json
{"field_order": [6, 5, 9], "field_required": {"5": true, "9": null}}
```

`field_order` is the ids of every field of the product, each once, in the order wanted. `field_required` is an object of
field id to `true` (required on this product), `false` (not required on this product) or `null` (as the field's own
setting). A read returns both. A product not saved yet has no fields, so a create that sends either is refused with
422 at its pointer ("a product not saved yet has no fields; send it with a PATCH once the product is saved."). Refused
with 422 at its pointer, nothing saved: an order that is not every field of the product once (`/field_order`, the
sentence naming the product's fields), a field that is not the product's (`/field_required/9`), and a choice other
than the three (`/field_required/5`).

**Two writes at once.** A create or change that meets another write of the same records at that moment (a deadlock,
or a lock wait that ran out) keeps nothing of itself and answers 409 with `Retry-After: 2` and the sentence "The item
was not saved: another change was writing the same records at that moment, and nothing of it was kept. Save it again
in a few seconds." Send the same request again.

The list also takes `filter[featured]`, `filter[stock]`, `filter[fields]` and `filter[changed_since]`, and at most 100
items a page. See [The filters of each list](./overview.md#the-filters-of-each-list).

**Search.** `filter[search]` reads the shop's search index: each word sent must begin a word of the product's name, its
alias or a code (the SKU, GTIN or MPN of the product or of one of its variants), in any state; letter case and accents
do not count. While the index is still being built, a search reads the products not indexed yet directly, at most 500
of them, and when more wait the answer's `meta.warnings` says so (`search_partial`); a word that begins more than
20,000 indexed words is read to that bound, and the answer says so too (`search_cut`). See
[The shape of an answer](./overview.md#the-shape-of-an-answer).

**Find a product by its SKU.** `filter[sku]` finds the product whose own SKU equals the one sent; letter case does
not count, and a part of a longer SKU finds nothing (`filter[search]` finds the products a code of which begins with
the word sent, or a part of a code after a sign). A SKU that is empty, longer than 255 characters or carries a control
character is answered 400.

```bash
curl -H "X-Joomla-Token: $TOKEN" "https://your-shop.example/api/index.php/v1/alfa/items?filter[sku]=SMX-128"
```

**A save applied with a remark.** When a create or an update is saved but part of it was not applied (a stock figure
refused once the product was written) or was applied with a remark (an address the product already shares with
another, the stock records a variant keeps when the write switches its stock tracking off), the answer is 200 or 201
with the product and `meta.warnings`, each `{"code": "not_applied", "title": "..."}` with the sentence in `title`. A
key that a part of the product's graph does not take is left out and named there too, with the code `not_a_field` and
its `pointer`. A save without such a part carries no `meta.warnings`.

**What changed since your last read.** `commerce_changed_at` is when the item's stock, its prices or the item itself
last changed: a stock move (an order's line, a stock count, a delivery), a price written on the item or on one of its
combinations, a price period stored ahead of time that has begun (of its own prices, or of a discount or a tax that
reaches it; recorded when the shop's background work next runs after it begins), a save of the item (its state
included), its publication, unpublication or trashing from the administrator's list, featuring it or taking it off the
featured ones, and a variant removed or archived. Archiving it or bringing it back
from the archive outside a save, as a delete that archives it does, leaves it as it was. It is a UTC time to the
microsecond, `2026-11-20 10:15:02.481920`. A stock move does not change `modified`, so a program that keeps stock and
prices in step with another system reads the items changed since its last read instead of every item:

```bash
curl -H "X-Joomla-Token: YOUR_TOKEN" \
  "https://your-shop.example/api/index.php/v1/alfa/items?filter[changed_since]=2026-11-20T10:00:00Z&page[limit]=100"
```

Ask from a minute before your last read: an item read twice is harmless, since a read gives the item as it is now.
A time without a zone is UTC; `Z` or an offset is read in its zone; a date alone is the start of that day; any other
value answers 400. The read lists published and unpublished items, as the list does: add `filter[state]=-2` or
`filter[state]=2` to read the trashed or archived items changed since then.
Saving a discount or a tax is not a change of the item and does not move `commerce_changed_at`; a period of one that
begins later does, as above.

**Delete.** An item is deleted only while it is in the trash. Move it there first with a `PATCH` of `state` -2; an
item in any other state answers 409 and nothing is deleted. An item that was never sold is then removed (204). An
item that an order holds stays, archived (`state` 2), and the answer is 200 with the item and `meta.note` saying
that it was archived instead of deleted. An item that still holds stock or reservations is neither removed nor
archived: the answer is 409 with the reason; bring its stock to zero first. A product that is the last product a
discount or a tax names (the rule would then reach every product its other parts take in) is refused with 409, naming
the rules.

### Related products

`related` lists the products the item's page shows as related, in their order, each an object: `item_id` (the
product), `combination_id` (the combination its card opens on; `null` for none) and `values` (an object of item field
id to value id: values of the product's variant dimensions and of the options it offers, one a field, that its card
opens with). A link with neither opens the card on the product's default, as a listing card. A `POST` or `PATCH` that
sends `related` replaces the list with it, in the order sent; a `PATCH` that leaves it out keeps it. A product is
linked at most once.

```http
PATCH /api/index.php/v1/alfa/items/120
X-Joomla-Token: YOUR_TOKEN
Content-Type: application/json

{
  "related": [
    {"item_id": 42, "values": {"5": 12, "6": 22, "7": 71}},
    {"item_id": 57, "values": {"5": 12}},
    {"item_id": 63}
  ]
}
```

The record read back:

```json
"related": [
  {"item_id": 42, "combination_id": 304, "values": {"7": 71}},
  {"item_id": 57, "combination_id": null, "values": {"5": 12}},
  {"item_id": 63, "combination_id": null, "values": {}}
]
```

Values that name every dimension of the product are stored as the combination that carries them, so the first link
comes back as combination 304 with its option kept. A link the product cannot take answers 422, each refusal led by
its row, and nothing is saved:

```json
{"errors": [{"title": "related[0]: Smartphone X has no variant White / 128 GB. Nothing was saved.", "code": 422}]}
```

Refused: the item itself, a product sent twice, a product that does not exist, a `combination_id` that is not a current
combination of the product (another product's, deleted or archived), a value that is not a value of the field named, a
value the product does not take (a field that is neither a dimension of its combinations nor the field of an option it
offers, a dimension value none of its current combinations carries, an option value it does not offer), and dimension
values that no current combination carries together. An unpublished product or combination may be linked: it shows
once published. A combination removed (the variants grid, `DELETE v1/alfa/items/:id/combinations/:combinationId`,
deleted or archived for its order history), an option removed from the product and a value deleted from its field take
the links that name them with them, in the same write.

The storefront judges every link again when it draws the item's page: a combination that is not published, a value
the product no longer offers, or a unit out of stock while the shop hides out-of-stock products skips the link, and
the next one takes its place.

### SKUs and variants

A SKU names one product or one variant: a write that gives a product a SKU another product or variant holds answers
422 at `/sku` naming the holder, nothing saved. A copy made with Save as Copy in the item screen is saved with its SKU
empty, and the screen says so, while the SKU it carries is held by another product or variant, as its original's is; the
copy takes none of its original's variants, so none of their SKUs. A product's variants, options, specifications and
item field values, and stock set or corrected by SKU or by id, have routes of their own: see
[Variants and stock](./variants.md).

### Images given by their address

An image the shop should keep as its own file can be given by its address: an entry of `media` with `"type": "image"`
and a `url`. The shop fetches the file and stores it as an upload is stored: in its image folder, with a thumbnail
and its main colour, through the media plugins' events. `"type": "url"` keeps its own meaning: an outside link,
shown from its address, never fetched.

```json
{"media": [
  {"type": "image", "url": "https://images.example.com/drill-front.jpg", "alt": "Cordless drill", "ordering": 1},
  {"type": "image", "url": "https://images.example.com/drill-side.jpg", "alt": "Side view", "ordering": 2}
]}
```

What is fetched, and what is not:

- Only an `http` or `https` address, with no user name or password, whose host resolves only to public addresses; a
  loopback, private, link-local, unique-local, shared or reserved address is refused, and so is an IPv6 address that
  carries an IPv4 address (but for the translation that
  [Set up a webhook](./notifications.md#set-up-a-webhook) names), and a redirect to any of them. The shop connects to
  the address it checked, through no proxy. At most three redirects are followed, each checked as a new address, and an
  answer that is not a success is refused.
- The file must arrive within the size and the time Options, Images, Images by URL sets (10 MB and 15 seconds by
  default), and its content, not its name or the type the server states, must be an image of a type the shop takes.
- An address the record already holds an image from is not fetched again: sending the same list again changes
  nothing.

**One or two images** are fetched with the request, and the answer carries them. **More** are fetched in the
background: the answer is the record as it is, and `meta.tasks` names the job (`media.fetch`). Read the task (see
[Tasks](./documents-and-tasks.md#tasks)) until its `state` is `done`: its `result` says what became of each image,
by its place in your request:

```json
{"result": [
  {"pointer": "/media/0/url", "url": "https://images.example.com/drill-front.jpg", "outcome": "stored", "media_id": 812, "reason": null},
  {"pointer": "/media/1/url", "url": "https://images.example.com/drill-side.jpg", "outcome": "stored", "media_id": 813, "reason": null},
  {"pointer": "/media/2/url", "url": "https://images.example.com/drill-box.tif", "outcome": "refused", "media_id": null,
   "reason": "its content is image/tiff, not an image of a type the shop takes (Options, Images, Allowed Image Types)"}
]}
```

`outcome` is `stored`, `kept` (the record already holds an image from that address) or `refused`, with the reason.

**An image the request fetches and refuses** (its address, its transfer or its content) is answered 422, one error for
each such image with its pointer, and the record is saved with everything else the request sent; `meta.id` is the
record's id, so a create that answers 422 still names the record it made:

```json
{"meta": {"id": 1201},
 "errors": [{"title": "/media/0/url: the image at http://10.0.0.5/drill.jpg was not stored: its host does not resolve, or resolves to an address that is not public (loopback, private, link-local or reserved). The record was saved with everything else the request sent.",
             "code": 422, "source": {"pointer": "/media/0/url"}}]}
```

**An address longer than 2048 characters**, the practical limit of a web address and the length the shop keeps for an
image's path, its thumbnail and the address it came from, is refused the same way, whether the image is fetched or
kept by its address (`"type": "url"`): 422 at its pointer, "... was not stored: the address is longer than the 2048
characters the shop keeps for an image", the address shown by its first 100 characters, and the record saved with
everything else. On the product's form such an address is refused with a message, "The image at ... was not saved:
its address is longer than the 2048 characters the shop keeps for an image. Everything else was saved."

An image fetched with the request that a media plugin turns down, or that the shop fails to store, is left out of the
record without an error. Each image the shop fetched carries `source_url`, the address it came from, in `medias`.

### Save as Copy

`POST v1/alfa/items/:id/copy`, with no body: the product form's **Save as Copy**. It asks **Items: Create**, as the
button does.

The product as stored is saved as a new product by the item model's save, told which product it copies
(`ItemModel::expectCopyOf()`, `ItemWriteService::asCopyOf()`), the save the form's button runs. The copy takes:

- the product's fields, its texts in every language, its categories, manufacturers, prices, labels, related products,
  sections, shipping list, who may see and buy it, and its layouts;
- its images, as rows of its own of the same files, in their order with their alt texts. The original's rows are not
  touched;
- addresses (aliases) of its own, made from the original's.

A SKU names one product, so a SKU the original holds is left empty on the copy and `meta.warnings` says so. The
variants, the options, the specifications, the downloads and the stock are not copied. Change the copy with a `PATCH`
afterwards.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" "https://your-shop.example/api/index.php/v1/alfa/items/42/copy"
```

The answer is 201 with the copy as a read gives it, and its address in `Location` (`.../v1/alfa/items/57`):

```json
{"data": {"type": "items", "id": "57", "attributes": {"id": 57, "sku": ""}},
 "meta": {"warnings": [{"code": "not_applied", "title": "The copy was saved without a SKU: SMX-128 is the SKU of Smartphone X, and a SKU names one product or variant."}]}}
```

(shortened). A body is refused with 422 ("A copy takes no body: it copies the product as stored; change the copy with a
PATCH. Nothing was saved."). A product that does not exist answers 404. A copy the item form does not validate answers
422 with the form's sentences, and one the save refuses answers 409 with its sentence; nothing is saved either way. A
copy whose save failed answers 500, "The item was not saved: the save stopped before it could finish, and nothing of it
was kept. Please try again.".

### The price preview

The prices editor shows, as you type, what a price row becomes with the taxes and the discount rules that apply. The
API asks the same code (`PricePreview::answer()`), and nothing is written:

| Route | For | Permission |
|---|---|---|
| `POST v1/alfa/items/:id/prices/preview` | A row of a saved product | Items: Edit |
| `POST v1/alfa/items/prices/preview` | A row of a product not saved yet, as its form holds it | Items: Create |

The body names the row and, where it matters, the product as its form holds it:

| Key | What it is |
|---|---|
| `currency_id`, `country_id`, `usergroup_id`, `user_id` | The row's dimensions, each an id, 0 for any. The currency 0 is the shop's default. |
| `quantity_start`, `quantity_end` | The row's quantity tier, a whole number or `null` |
| `combination_id` | A variant's own row (its Studio); left out for the product's own |
| `variant_rules` | The variant's discount rules switch as its Studio holds it now: `""` (as the product), `1` (the rules apply) or `0` (left out of every rule); left out for the one it stores |
| `id_category_default`, `categories`, `manufacturers` | The product's default category, categories and manufacturers, as ids |
| `discount_rules` | `1` (the rules apply) or `0` (the product is left out of every rule) |

The last two rows are always needed for a product not saved yet, since its price with tax depends on the taxes of its
categories. For a saved product they are sent only when the form holds other values than the product stores; the rest of
the product is then read as stored.

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/42/prices/preview" \
  -d '{"currency_id": 47, "country_id": 0, "usergroup_id": 0, "user_id": 0, "quantity_start": 1}'
```

For a product in a category taxed at 24% and no discount rule, the answer (shortened) is:

```json
{"data": {"type": "pricepreviews", "id": "42", "attributes": {
  "id": 42, "a": 1.24, "b": 0.0, "taxFactor": 1.24, "decimals": 2,
  "taxes": [{"name": "VAT 24%", "rate": 24.0}], "discounts": [], "excluded": false,
  "baseNet": 0.0, "baseSale": false}}}
```

| Key | What it is |
|---|---|
| `id` | The product's id; 0 for a product not saved yet |
| `a`, `b` | The row's price as the shop sells it is `a` times the price without tax, plus `b`. The editor shows the final price with them, and works the price without tax back from a final price you type. |
| `taxFactor` | What the taxes multiply a price by (1.24 for 24%) |
| `decimals` | The decimals of the row's currency |
| `taxes` | The taxes applied, each with `name` and `rate` (in percent) |
| `discounts` | The discount rules applied, each with `id`, `name`, `percent`, `type` and `timing` |
| `excluded` | Whether the product, or the variant, is left out of every discount rule |
| `baseNet`, `baseSale` | The price an adjusting row of a variant adds to or takes from, and whether that price is a sale |

The figures of a preview are the editor's working numbers, JSON numbers and not decimal text: `a`, `b`, `taxFactor`,
`baseNet` and each tax's `rate` (`24.0`). `id` and `decimals` are integers, `excluded` and `baseSale` booleans. A tax's
`name` is the tax's; taxes that combine are one entry, their names joined with ` + ` and their rates added. A discount
rule's entry:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The discount rule's id |
| `name` | string | The name the customer is shown, else the rule's name |
| `percent` | number | The rule's percentage; 0 for a rule of a fixed amount |
| `type` | string | `percentage` or `fixed_amount` |
| `timing` | string | `before_tax` (taken from the price without tax) or `after_tax` (taken from the price with tax) |

Refused with 422 at its pointer: an id that is not a whole number of 0 or more (`/currency_id`: "send an id, 0 for
none."), a quantity that is not whole (`/quantity_start`), `categories` or `manufacturers` that are not a list of ids,
and a `variant_rules` or `discount_rules` other than the values above. A product not saved yet without a default
category answers 422 with the editor's sentence, "Choose the item's default category first: its price with tax
depends on the taxes of its categories and manufacturer. Until then, enter the price without tax.". A variant that is
not the product's answers 422. A preview that could not be worked out answers 500, for a saved product and for one not
saved yet: "The price with tax could not be worked out; the details are in the prices log (com_alfa_prices.php). Until
then, enter the price without tax.". A saved product that does not exist answers 404.

### Downloads

A product's downloadable files, as its **Downloads** tab keeps them. Upload, Replace and Delete go through the tab's own
code (`ItemDownloadFiles`); a file's title, variant, limits and state through the item save's own writer
(`Entitlements::saveItemDownloadsMeta()`).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/items/:id/downloads` | The product's files, in the tab's order | Items: View |
| `GET v1/alfa/items/:id/downloads/:downloadId` | One file | Items: View |
| `POST v1/alfa/items/:id/downloads` | **Upload**: a new file | Items: Edit |
| `PATCH v1/alfa/items/:id/downloads/:downloadId` | A change of its title, variant, limits or state | Items: Edit |
| `POST v1/alfa/items/:id/downloads/:downloadId/file` | **Replace**: new bytes for the file. The downloads already sold then serve the new file. | Items: Edit |
| `DELETE v1/alfa/items/:id/downloads/:downloadId` | **Delete**: 204. The downloads already sold keep the file they hold. | Items: Edit |

The file goes in the JSON body as `{"file": {"name": "manual.pdf", "content": "<the bytes in base64>"}}`, or as the
part named `file` of a multipart form, the other keys then form fields. The other keys:

| Key | What it is |
|---|---|
| `title` | 1 to 255 characters. An upload without one takes the file's name. |
| `combination_id` | The variant the file belongs to, a current variant of the product; `null` for every variant |
| `max_downloads` | How many downloads a buyer has, a whole number; 0 for no limit |
| `days_valid` | How many days a buyer's download stays valid; 0 for no limit |
| `state` | 1 (published) or 0 (unpublished) |

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/42/downloads" \
  -d '{"title": "User manual", "max_downloads": 3, "days_valid": 30,
       "file": {"name": "manual.pdf", "content": "JVBERi0xLjQK..."}}'
```

The answer is 201 with the file and its address in `Location` (`.../v1/alfa/items/42/downloads/7`). A file holds
`id`, `item_id`, `combination_id`, `title`, `filename`, `mime_type`, `file_size`, `sha256`, `max_downloads`,
`days_valid`, `state`, `ordering`, `created_by` and `modified_by`; never where the store keeps it, and no date, as the
shop keeps none for a file. A `PATCH` changes only what it sends; a Replace takes `file` alone and answers 200 with the file, its new name and
hash.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The file's id |
| `item_id` | integer | The product |
| `combination_id` | integer or null | The variant the file belongs to; null for every variant |
| `title` | string | The name buyers see for it |
| `filename` | string | The file's name as buyers receive it |
| `mime_type` | string | The file's type, `application/pdf` |
| `file_size` | integer | Its size in bytes |
| `sha256` | string | The sha256 of its bytes, 64 hexadecimal digits, which proves what was sold |
| `max_downloads` | integer | How many downloads a buyer has for each piece bought; 0 for no limit |
| `days_valid` | integer | How many days a buyer's download stays valid; 0 for no limit |
| `state` | integer | 1 published, 0 unpublished |
| `ordering` | integer | Its place in the tab's list |
| `created_by`, `modified_by` | integer | The ids of the users who uploaded it and who last changed it |

Refused with 422 at its pointer, nothing written: an upload or a Replace without a file, or with bytes that are not
base64 or are empty (`/file`); a title of no or too many characters (`/title`); a limit that is not a whole number
(`/max_downloads`, `/days_valid`: "send a whole number, 0 for no limit."); a state other than 1 or 0 (`/state`); a
variant that is not a current variant of the product (`/combination_id`: "send a current variant of this product, or
null for every variant."); a `file` in a `PATCH` (`/file`, naming the Replace route). A file that is not the
product's answers 404 ("Download file not found."), and so does a product that does not exist. A file that could not be
stored answers 500 with "The file could not be stored; the log says why.", and the product's files stay as they were: a
file whose record could not be written leaves the shop's store again, and a Replace keeps the file it had.

## Many units in one request

`PATCH v1/alfa/items/units` writes the prices and the stock of up to 100 units in one request. A **unit** is a product
without combinations, or one combination of a product. It asks the permission to edit items, as a change of one item
does.

```bash
curl -X PATCH -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/items/units" \
  -d '{
    "units": [
      {"item_id": 12, "prices": [{"id": 31, "value": "21.00", "currency_id": 47, "quantity_start": 1}],
       "prices_state": "3f9c0d0b3b1e4c6c8f0a5d2e7b9a1c44", "stock": "7"},
      {"item_id": 15, "combination_id": 4, "prices": [{"mode": "price", "value": "31.00", "currency_id": 0}],
       "prices_state": "9c1e5a7d2b4f6e8a0c3d5f7b9e1a3c5d", "stock": "4"},
      {"item_id": 18, "inventory_stock": {"1": "3", "2": "2"}}
    ]
  }'
```

Each unit takes:

| Key | What it is |
|---|---|
| `item_id` | The product. Required. |
| `combination_id` | The combination; 0 or left out for the product itself. |
| `prices` | The unit's own price rows, all of them: the rows as a change of one item sends them. A row with the `id` of one of the unit's rows changes it, a row without an `id` is added, and the unit's rows not sent are removed; a combination's row without a `value` is left out. `[]` removes them all. A combination's row may be of the mode `price` (its own price) or `adjust` (a change of the product's price, with `operation` `+`, `-`, `%` or `-%`); a product's own rows are of the mode `price`. |
| `prices_state` | The state the unit's prices were read in (the item's `prices_state`, or the combination's in `combinations`). Sent only with `prices`. |
| `stock` | The unit's stock as one figure of 0 or more, at the shop's default location, for a shop that keeps stock at one location. A shop with more locations takes `inventory_stock`. |
| `inventory_stock` | The unit's stock by location, an object of location id to figure, `{"1": "3", "2": "2"}`. Not with `stock`. |

Each unit is written whole or not at all, on its own: a unit that cannot be written is refused alone, and the others
are written. A stock figure is the unit's whole stock there, not a change: the shop moves the stock to it as a stock
correction would, by the difference from the stock as it stands when the unit is written, so the stock ends at your
figure and a sale made meanwhile keeps its own movement.

The answer is 200 when the request could be read, with one answer a unit in the order of the request, shortened:

```json
{
  "data": [
    {"type": "units", "id": "0", "attributes": {"pointer": "/units/0", "status": 200, "item_id": 12,
      "combination_id": 0, "prices_state": "a41d...", "stock": "7", "available_quantity": "7"}},
    {"type": "units", "id": "1", "attributes": {"pointer": "/units/1/prices_state", "status": 409, "item_id": 15,
      "combination_id": 4, "title": "The unit's prices changed since you read them (prices_state). Read them again. Nothing of this unit was saved."}},
    {"type": "units", "id": "2", "attributes": {"pointer": "/units/2", "status": 200, "item_id": 18,
      "combination_id": 0, "prices_state": "7c02...", "stock": "5", "available_quantity": "5"}}
  ]
}
```

A written unit answers its new `prices_state` and its stock. A refused unit answers the status it would have had alone
(404 for a product or a combination that does not exist or is archived; 409 for prices changed since, or for stock the
unit cannot take as it stands: stock that orders hold, a unit that does not track stock, a location that takes no stock,
stock records busy with another change; 422 for a value that cannot be taken; 500 for a unit that could not be written
for another reason, which the shop's log names) and the reason, and its `pointer` names what was refused in the request,
as a JSON pointer: `/units/1/prices_state`, `/units/3/stock`. A unit named twice in one request is refused the second
time.

| Field | Type | What it is |
|---|---|---|
| `id` | string | The unit's place in the request, from `"0"`, as the entry's `id` |
| `pointer` | string | `/units/n` for a written unit; for a refused one, the JSON pointer of what was refused |
| `status` | integer | 200 written; else the status the unit would have had alone |
| `item_id` | integer | The product; 0 when the unit named none that could be read |
| `combination_id` | integer | The combination; 0 for the product itself |
| `prices_state` | string or null | Written units only. The state of the unit's prices now, 32 hexadecimal digits, to send with its next prices |
| `stock`, `available_quantity` | number as text, or null | Written units only. The unit's stock on hand and what can be sold, as they stand after the write (`"7"`); null for a product that holds no figure |
| `title` | string | Refused units only. The reason, ending "Nothing of this unit was saved." |

The whole request is refused with 422, and nothing is written, when the body is not `{"units": [...]}` with 1 to 100
units.

The price index, which the storefront's lists read, is brought up to date once for all the products whose prices were
written, after the last unit. A product it cannot bring up to date at once is done by the shop's background work
shortly after. Each change is told to the [outgoing notifications](./notifications.md) as a change of one item is.

## The light list of stock and prices

`GET v1/alfa/stockprices` lists what the shop has to sell and at what price, one row for each product without
combinations and for each combination of a product, published or not (an archived or trashed one is not listed). It
is for a system that keeps stock and prices in step with the shop: one read a page instead of reading every product.

Each row has the key `item_id:combination_id` as its id (the combination is 0 for a product without combinations), and:
`item_id`, `combination_id`, `sku`, `gtin`, `state` (the row's own: 1 published, 0 unpublished), `item_state` (its
product's), `manage_stock`, `available_quantity`, `stock`, `changed_at` (when the product's stock, prices or own fields
last changed, UTC) and `price` with `gross`, `net` and `currency`. The price is what a guest pays in the shop's
currency, the one the product list filters and sorts by: a published combination with prices of its own has its own; any
other combination, an unpublished one among them, has its product's. A row with no valid price (an unpublished product,
or no price row that applies) has `price` null. A price of 0 is a price. `available_quantity` and `stock` of a unit that
tracks stock and holds no stock record read 0; those of a product that does not track stock and holds no figure read
null; any other figure reads as it is stored.

| Field | Type | What it is |
|---|---|---|
| `id` | string | The row's key, `item_id:combination_id` (`"1287:0"`) |
| `item_id` | integer | The product |
| `combination_id` | integer | The combination; 0 for a product without combinations |
| `sku`, `gtin` | string | The unit's own SKU and GTIN; `""` for none |
| `state` | integer | The unit's own state: 1 published, 0 unpublished |
| `item_state` | integer | Its product's state, 1 or 0 |
| `manage_stock` | integer or null | 1 the unit tracks stock, 0 not: a combination's own setting, else its product's |
| `available_quantity` | number or null | What can be sold of the unit |
| `stock` | number or null | The unit's stock on hand |
| `price` | object or null | `gross` (decimal text, what a guest pays for one piece, tax included, exact to 8 places: `"24.67600000"`), `net` (decimal text, the same after discounts and before tax) and `currency` (string, the shop's currency's code, `"EUR"`) |
| `changed_at` | date text or null | When the product's stock, prices or own fields last changed, UTC to the microsecond; null when none is recorded |

Pages follow the rows' key, never an offset, so walking the list while products change reads each row once:
`page[limit]` from 1 to 1,000 (100 when you send none), and `page[after]`, the key the answer's `links.next` carries. A
page that is not full has no `links.next`; when the rows end with a full page, the page after it is empty.
`filter[changed_since]` keeps the rows of the products whose stock, prices or own fields changed at or after a UTC time,
as on the items list: read a little before your last read, a row read twice holds the current values. The list asks for
Items: View.

`meta.prices` says whether the prices are complete:

| `meta.prices` | What the rows hold |
|---|---|
| `read` | Each row has its price, or null where it has no valid one |
| `not prepared` | The shop still prepares the prices of its currency, in the background. While it builds all its prices again after an update, every `price` is null. While it prepares the currency's prices for the first time, after the first price in that currency was written, a price written meanwhile is missing from its row: `price` is null, or still what the row had without it. Codes and stock are complete. |

Read the prices again once the answer says `read`.

```
GET /api/index.php/v1/alfa/stockprices?page[limit]=500
GET /api/index.php/v1/alfa/stockprices?page[limit]=500&page[after]=1287:0
GET /api/index.php/v1/alfa/stockprices?filter[changed_since]=2026-11-20T09:55:00Z
```

## Categories

`v1/alfa/categories`, the five standard routes.

```json
{"translations": {"en_gb": {"name": "Tools"}}, "parent_id": 0, "state": 1}
```

**A list row holds:** `id`, `name`, `alias`, `parent_id`, `state`, `featured`, `item_count`,
`item_count_descendants`, `ancestors`, `level`, `publish_up`, `publish_down`, `modified`, `ordering`.

**One record holds also:** `desc`, `meta_title`, `meta_desc`, `new_days`, `meta_data`, `robots`, `allowedUsers`,
`allowedUserGroups`, `layouts`, `list_options`, `medias`, `translations`. It has no `modified`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The category's id |
| `name`, `alias` | string | Its name, and the name in its address, in the request's language |
| `parent_id` | integer | The category above it; 0 for a top-level category |
| `state` | integer | 1 published, 0 unpublished, 2 archived, -2 in the trash |
| `featured` | integer | 1 featured, 0 not (below) |
| `item_count`, `item_count_descendants` | integer | See The products of a category below |
| `ancestors` | list of objects | The categories above it, each `id` (integer), `name` and `alias` (string) and `state` (integer); see Where a category sits below |
| `level` | integer | 1 for a top-level category |
| `publish_up`, `publish_down` | date text or null | UTC; null for no start, or no end |
| `modified` | date text | List only. When it was last saved, UTC |
| `ordering` | integer | Its place in the order set on the Categories list |
| `desc` | string | One record only. Its description, HTML, in the request's language |
| `meta_title`, `meta_desc` | string | One record only. Its page's title and description for search engines |
| `new_days` | integer or null | One record only. **Products count as new for**: the days its products count as new; 0 none by days; null as its parent category, and at the top as the shop |
| `meta_data` | string | One record only. The stored metadata as JSON text, `{"robots": ""}`; read `robots` instead |
| `robots` | string | One record only. What search engines are told: `""` as the shop, or one of the four values of [Items](#items) |
| `allowedUsers`, `allowedUserGroups` | list of integers | One record only. The ids of the users, and of the Joomla user groups, who alone may see it and buy its products; `[]` for everyone |
| `layouts` | object | One record only. Its choices on the form's layout settings, by their names (`layout`, `card`, `card_images`, `card_images_count`, `list_categories`, `item`, `images`, `images_grid_columns`, `manufacturers`, `categories`, `related`, `related_count`); a choice left empty, or not there, follows the menu item or the shop |
| `list_options` | object | One record only. Its listing's settings by their names (`items_limit`, `items_limits`, `items_ordering`, `show_category_title`, `show_category_description`); a choice left empty, or not there, follows the menu item or the shop; `[]` when none is stored |
| `medias` | list of objects | One record only. Its pictures, each a media entry (see [Items](#items)) |
| `translations` | object | With `include=translations`: by language, `name`, `alias`, `desc`, `meta_title` and `meta_desc` |

`featured` is 1 for a category the shop features and 0 for the others, written as `state` is (only by an account with
the categories' Change State permission); `filter[featured]` lists the featured ones (1) or the others (0).

**The products of a category.** `item_count` counts the items assigned to the category itself.
`item_count_descendants` counts the items assigned to it or to any category below it, at any depth, each item once
however many of those categories it is in. Both count the items the administrator's items list shows by default,
published and unpublished; trashed and archived items are not counted. A category whose items all sit in its
sub-categories reads `item_count` 0 and `item_count_descendants` the number of those items:

```json
{"name": "Mobile phones", "parent_id": 0, "item_count": 0, "item_count_descendants": 128}
```

**Where a category sits.** `ancestors` lists the categories above it from the top down, each with `id`, `name`,
`alias` and `state`; `level` is 1 for a top-level category:

```json
{"name": "MOTOROLA", "parent_id": 7, "level": 2,
 "ancestors": [{"id": 7, "name": "ΚΙΝΗΤΑ ΤΗΛΕΦΩΝΑ", "alias": "kinita-tilefona", "state": 1}]}
```

**Related lists you can send:** `allowedUsers`, `allowedUserGroups`, `robots`.

**Delete.** Only a category in the trash is deleted; any other answers 409. Move it to the trash first (`PATCH`
with `state` -2). A category that has sub-categories, that is the default category of an item, that is the last
category a discount, a tax, a payment method or a shipping method names (the rule would then apply to every category,
and the method would serve every category once it is saved again), that a discount or a shipping method excludes, or
that a cart rule excludes, is refused with 409 and the reason, naming the rules and methods.

## Manufacturers

`v1/alfa/manufacturers`, the five standard routes.

```json
{"translations": {"en_gb": {"name": "Acme Tools"}}, "website": "https://example.com", "state": 1}
```

**A list row holds:** `id`, `name`, `alias`, `website`, `state`, `featured`, `item_count`, `modified`, `ordering`.

**One record holds also:** `desc`, `meta_title`, `meta_desc`, `meta_data`, `robots`, `medias`, `translations`. It has
no `item_count` and no `modified`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The manufacturer's id |
| `name`, `alias` | string | Its name, and the name in its address, in the request's language |
| `website` | string | Its website's address; `""` for none |
| `state` | integer | 1 published, 0 unpublished, 2 archived, -2 in the trash |
| `featured` | integer | 1 featured, 0 not (below) |
| `item_count` | integer | List only. Its products, published and unpublished |
| `modified` | date text | List only. When it was last saved, UTC |
| `ordering` | integer | Its place in the order set on the Manufacturers list |
| `desc` | string | One record only. Its description, HTML, in the request's language |
| `meta_title`, `meta_desc` | string | One record only. Its page's title and description for search engines |
| `meta_data`, `robots` | string | One record only. As on a category |
| `medias` | list of objects | One record only. Its pictures, each a media entry (see [Items](#items)) |
| `translations` | object | With `include=translations`: by language, `name`, `alias`, `desc`, `meta_title` and `meta_desc` |

`featured` is 1 for a manufacturer the shop features and 0 for the others, written as `state` is (only by an account
with the manufacturers' Change State permission); `filter[featured]` lists the featured ones (1) or the others (0).

**Delete.** Only a manufacturer in the trash is deleted; any other answers 409. Move it to the trash first (`PATCH`
with `state` -2). A manufacturer that is the last one a discount, a tax, a payment method or a shipping method names
(the rule would then apply to every manufacturer, and the method would serve every manufacturer once it is saved
again), or that a cart rule excludes, is refused with 409 and the reason.

## Labels

`v1/alfa/labels`, the five standard routes: the shop's labels, as the **Labels** screen keeps them, under the
permissions Labels: View, Create, Edit, Change State and Delete. A product shows a label it ticks on its Labels tab
(see [Items](#items)), and one whose `categories` the product is in; the storefront draws it on the product's cards
and page.

```json
{
  "translations": {"en_gb": {"name": "Bestseller"}, "el_gr": {"name": "Δημοφιλές"}},
  "bg": "#c0392b",
  "color": "#ffffff",
  "list_slot": "image",
  "item_slot": "title",
  "corner": "top-right",
  "categories": [3],
  "with_subcategories": 1,
  "excluded_categories": [],
  "filterable": 1,
  "state": 1
}
```

**A list row holds:** `id`, `name`, `bg`, `color`, `corner`, `categories`, `with_subcategories`,
`excluded_categories`, `filterable`, `state`, `publish_up`, `publish_down`, `item_count` (the products, published and
unpublished, that show it), `ordering`, `modified`.

**One record holds also:** `class`, `list_slot`, `item_slot`, and with `include=translations` its `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The label's id |
| `name` | string | Its name, in the request's language |
| `bg`, `color` | string | The background and the text colour, hexadecimal; `""` for the template's own |
| `class` | string | One record only. Classes of the shop's own on the label |
| `list_slot`, `item_slot` | string | One record only. The place a card, and a product page, shows it in; `""` **Not shown automatically** there |
| `corner` | string | `top-left`, `top-right`, `bottom-left` or `bottom-right` |
| `categories` | list of integers | The categories whose products show it by themselves; `[]` for only the products given it |
| `with_subcategories` | integer | 1 (the default) its categories reach the categories below them, 0 not |
| `excluded_categories` | list of integers | The categories where it is not shown by its categories, with every category below them. A product that ticks it shows it there too. |
| `filterable` | integer | 1 the storefront filters offer it, 0 not |
| `state` | integer | 1 published, 0 unpublished, 2 archived, -2 in the trash |
| `publish_up`, `publish_down` | date text or null | UTC; null for no start, or no end |
| `item_count` | integer | List only. The products, published and unpublished, that show it, ticked or by its categories |
| `ordering` | integer | Its place in the order set on the Labels list |
| `modified` | date text | When it was last saved, UTC |
| `translations` | object | With `include=translations`: by language, `{"name": "..."}` |

The name is needed in the shop's default content language, at most 100 characters. `bg` and `color` are hexadecimal,
empty for the template's own colours, and `class` adds classes of the shop's own. `list_slot` is the place a card shows
the label in and `item_slot` the place a product page shows it in (the places are listed under [Items](#items)); an
empty one is **Not shown automatically** there, and both are `image` when left out on a create. `corner` (`top-left`, the default,
`top-right`, `bottom-left` or `bottom-right`) counts where the label sits in the image. `filterable` 1 (the default)
lets the storefront filters offer the label; the catalogue's `filter[label]` lists the products of any label, offered
or not. `publish_up` and `publish_down` bound when it shows; an end at or before
the start is refused. A `PATCH` that leaves `categories` or `excluded_categories` out keeps it. A category newly sent,
in either list, that is archived or trashed, or inside one that is, is refused.

The list takes `filter[state]` and `filter[filterable]`; `filter[search]` finds the labels whose name holds it. A label
is deleted only from the trash: move it there first (`PATCH` with `state` -2).

## Sections

`v1/alfa/pagesections`, the five standard routes: the shop's sections, as the **Sections** screen (Product data, in the
menu) keeps them, under that screen's own permissions to view, create, edit, change the state of and delete them (see
[The product page](../services/product-page.md)). The list's order is the order the product page shows them in. A
product replaces or hides one on its own **Sections** tab (see [Items](#items)).

```json
{
  "translations": {"en_gb": {"title": "Delivery", "body": "<p>Delivered in two working days.</p><p>{aproduct weight}</p>"}},
  "placement": "price",
  "categories": [3, 8],
  "with_subcategories": 1,
  "excluded_categories": [12],
  "access": 1,
  "publish_up": "2026-12-01 09:00:00",
  "publish_down": null,
  "state": 1
}
```

**A list row holds:** `id`, `section_key`, `title`, `placement`, `categories`, `with_subcategories`,
`excluded_categories`, `state`, `publish_up`, `publish_down`, `access`, `ordering`, `modified`.

**One record holds also:** `body`, and with `include=translations` its `translations` (`title` and `body` by
language).

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The section's id; the product page names it `#section-12` |
| `section_key` | string | Its label on the **Sections** screen (below) |
| `title` | string | Its title, in the request's language |
| `body` | string | One record only. Its text, HTML with the shop's shortcodes, in the request's language |
| `placement` | string | Where the product page shows it (below) |
| `categories` | list of integers | The categories whose products show it; `[]` for every product |
| `with_subcategories` | integer | 1 its categories reach the categories below them, 0 not |
| `excluded_categories` | list of integers | The categories where it is not shown, with every category below them |
| `state` | integer | 1 published, 0 unpublished, 2 archived, -2 in the trash |
| `publish_up`, `publish_down` | date text or null | When it shows, UTC; null for no start, or no end |
| `access` | integer | The Joomla viewing access level a visitor needs; 1 for Public |
| `ordering` | integer | Its place in the order the product page shows the sections in |
| `modified` | date text | When it was last saved, UTC |
| `translations` | object | With `include=translations`: by language, `title` and `body` |

A section is a text: its `body` holds what it shows, with the shop's shortcodes, `{afield 3}`, `{aproduct weight}`,
`{apayment}` and `{ashipping}`, which each product page fills with its product's own data (see [Shortcodes in
texts](../services/shortcodes.md)). A section has no type. It needs a title in the shop's default content language,
but when its body there is one shortcode alone (`{ashipping}`, `{afield 3}`), which titles it with its own name; a
write that leaves the title or the body out is judged with the stored one. A shortcode the body holds that is not
recognised does not stop the save: the screen names it after the save, and the page prints it as typed or prints
nothing for it.

`section_key` is a label of the section, which may change at any time: nothing names the section by it, since the
product page's link and a template name a section by its id (`#section-12`). It is unique in the shop: a key sent that
another section holds, or one the page gives its own sections (`description`, `specifications`, `own-` and a number),
is saved with `-2`, `-3` and so on after it, the first that is free. The counter always goes after the key: a number
the key ends in is the key's own, so a second `offers-2026` is saved as `offers-2026-2`. A write that sends none keeps
the stored key, and a new section's is made from its title, else from its one shortcode's name, else `section`.

`categories` are the ids of the categories whose products show it, a product's main category or any other of its own;
none for every product. `with_subcategories` (1, the default, or 0) says whether they reach the products of every
category below them too. `excluded_categories` are the categories where it is not shown, with every category below
them, whatever the product's other categories. A `PATCH` that leaves a list out keeps it. A category newly sent, in
either list, that is archived or trashed, or inside one that is, is refused.

`placement` is where the product page shows the section: `sections` (with the sections under the product, the default)
or `title`, `price`, `short-description`, `full-description`, `near-add-to-cart` or `specifications` (the buy box),
where it is a small block of its title and its content, or `manual`, **Not shown automatically**: it shows only where
a text writes its code, `{asection 12}`, or a template override prints it; any other value is refused with 422 at
`/placement`. `access` is the id of a Joomla viewing access level, 1 for Public; a level the site does not have is
refused with 422 at `/access`, and a create that sends none takes the Global Configuration's default access level.
`publish_up` and `publish_down` bound when it shows, read as the publish dates of [Items](#items) are, answered in UTC
and `null` for no bound; an end at or before the start is refused with 422 at `/publish_down`. A `PATCH` that leaves any
of them out keeps it.

The list takes `filter[state]`; `filter[search]` finds the sections whose title or key holds it. A section is deleted
only from the trash; the products' own sections that replace it go with it.

## Item fields

`v1/alfa/itemfields`, the five standard routes. An item field is a property of an item that the shopper sees or
chooses, such as a colour. `type` names the item field plugin that handles it. See
[Item field plugins](../plugins/item-field-plugins.md).

```json
{"translations": {"en_gb": {"name": "Colour"}}, "type": "choice", "state": 1}
```

**A list row holds:** `id`, `name`, `type`, `informational`, `required`, `filterable`, `searchable`,
`show_on_listing`, `placement`, `state`, `ordering`.

**One record holds also:** `description`, `showon`, `showon_effect`, `categories`, `translations`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The field's number |
| `name` | string | Its name, in the request's language |
| `description` | string | One record only. Its description, in the request's language |
| `type` | string | The item field plugin that handles it; `choice` when a create leaves it out |
| `informational` | integer | **Informational only**: 1 a specification, shown and filtered on but never chosen and never a variant field; 0 a field the customer chooses, which each product makes an option or a variant field |
| `required` | integer | **Required**: 1 a buyer must choose a value before the product is added to the cart; 0 not. A product may pin its own (`field_required` of [Items](#items)) |
| `filterable` | integer | **Filterable**: 1 the shop's filters offer it |
| `searchable` | integer | **Searchable**: 1 the names and aliases of its values match a keyword search |
| `show_on_listing` | integer | **Show on listings**, 1 or 0 (below) |
| `placement` | string | Where the product page shows an informational field (below) |
| `showon` | object or null | One record only. Its visibility rule (below); null for none |
| `showon_effect` | string | One record only. `hide` or `disable` (below) |
| `state` | integer | 1 published, 0 unpublished, 2 archived, -2 in the trash |
| `ordering` | integer | Its place in the **Fields** list |
| `categories` | list of integers | One record only. **Available in categories**: the categories whose products can use it, with the categories below them; `[]` for every category |
| `translations` | object | With `include=translations`: by language, `name` and `description` |

A field is named by its `id` everywhere: in a product's graph, in a visibility rule, in a text's shortcode
(`{afield 3}`) and in a template's override. It has no key of its own. `filter[search]` finds the fields whose name
holds it, or one field by its number with `id:3`.

**Visibility** (`showon`) is the field's rule as its form's rule builder writes it, a JSON object of the shape a
checkout field's condition has (see [Field conditions](../plugins/form-field-plugins.md#field-conditions-showon)), each
operand the other item field's number and `value` (`5.value`); `null` for none. `showon_effect` is what the field does
while its rule does not hold: `hide` (the default) or `disable`. A write sends the rule as an object, its JSON text, or
`null` to remove it; anything else, or an effect other than the two, answers 422 and nothing is saved. A `PATCH` that
leaves either out keeps the stored one.

**Placement** (`placement`) is where the product page shows an informational field: `title` (under the title),
`price` (under the price), `short-description` (under the short description), `full-description` (in the description,
after its text), `near-add-to-cart` (beside add to cart), `specifications` (in the buy box, as a specification: the
default), `specifications-section` (in the Specifications section) or `manual` (not shown automatically: a template
override prints it). Another value is refused with 422 at `/placement` and nothing is saved; an empty one is the
default. A field the customer chooses (`informational` 0) has no placement: a write keeps the value on its row, and this
resource reads it back, but the product page never reads it. Such a field is drawn in the buy form while the shop sells
online; while the shop shows its catalogue only, its values are listed read only as a row of the Specifications section,
and a card lists them where its buy form would be. To show a field's values in a section of their own, a section's text
holds the shortcode `{afield 3}` (see [Sections](#sections)).

**Show on listings** (`show_on_listing`) decides what a product card draws: a field with it on is drawn on the cards of
the lists, the catalogue module and the related products, unless its display rule depends on a field the card does not draw;
a field with it off is drawn on the product page only. For a field that is a variant dimension of a product, it decides
whether that product's variants appear on its card: on, the card draws the field's selector and a shopper picks the
variant there (a field its plugin draws on the card as text only counts as off); off, the card shows the combination it
opens on (the product's default, or the one its related link names) and, when the dimension has two values or more and
the product can be bought from the card, its button reads Choose options and opens the product page on that combination.
The card's price, image, SKU and stock are those of the combination it shows either way.

**Related lists you can send:** `categories`. A field's values have routes of their own: see
[Item field values](./variants.md#item-field-values). A create or change of the field that carries `values` or
`deleted_value_ids` answers 422 naming them, and nothing is saved; the field is not locked.

**Delete.** Only an item field in the trash is deleted; any other answers 409 and nothing is deleted. Move it to the
trash first (`PATCH` with `state` -2). Deleting an item field that items still use (their combinations, offered
options or specifications) is refused with 409 and the reason, and nothing is deleted.

## The storefront's view

Two routes, read only:

| Method and address | What it does |
|---|---|
| `GET v1/alfa/catalog/items` | Lists the items a shopper could see |
| `GET v1/alfa/catalog/items/:id` | One item as the shop shows it |

The token is still needed, and its user needs the permission "Items: View".

Add `lang=` for the language of the texts, and `currency=` and `place=` with their ids for the price. Without them the
price is worked out with the shop's defaults, which is wrong for a shop that sells in several currencies.

One item, shortened:

```json
{
  "data": {
    "type": "catalogitems",
    "id": "1",
    "attributes": {
      "id": 1,
      "sku": "DRILL-18V",
      "name": "Cordless drill",
      "stockStatus": "in_stock",
      "categories": {"1": {"name": "Tools", "media": [], "layouts": [], "ancestors": [], "level": 1}},
      "cartState": {"salable": true, "showNotify": false},
      "price": {
        "base_total": {"amount": "19.90", "formatted": "19,90 €"},
        "tax_total": {"amount": "0.00", "formatted": "0,00 €"},
        "total": {"amount": "19.90", "formatted": "19,90 €"},
        "price": {"amount": "19.90", "formatted": "19,90 €", "minor_units": 1990},
        "currency": {"id": 47, "code": "EUR", "symbol": "€", "decimal_places": 2},
        "discounts": {"count": 0, "has_discounts": false, "applied": []},
        "taxes": {"effective_rate": "0", "count": 0, "applied": []}
      },
      "payment_methods": [],
      "shipment_methods": []
    }
  }
}
```

**A list row holds:** `id`, `name`, `alias`, `sku`, `stock`, `available_quantity`, `stockStatus`, `is_virtual`,
`price`, `featured`, `medias`, `labels`, `variant`, `cartState`.

**One record holds also:** `short_desc`, `full_desc`, `meta_title`, `meta_desc`, `gtin`, `mpn`, `manage_stock`,
`stock_action`, `stock_low_message`, `stock_zero_message`, `width`, `height`, `depth`, `weight`, `quantity_min`,
`quantity_max`, `quantity_step`, `discount_rules`, `categories`, `manufacturers`, `fields`, `options`, `combinations`,
`informational`, `payment_methods`, `shipment_methods`, `publish_up`, `publish_down`. Each of its `fields` carries its
`placement` (see [Item fields](#item-fields)): an informational field's, `specifications` when its row holds none, and
`null` for a field the customer chooses, whatever its row holds.

A record is the product as its page opens: on the variant the product opens on (its default variant when it can be
bought, else the first that can, in the variants grid's order, else its default, else the first), or, for one item, on
the values the request names as the product page's selectors send them, `sel[5]=12&sel[6]=22` (field id to value id),
with the options `opt[9]=71` adds. The figures of the variant shown replace the product's: its codes, stock,
dimensions, quantity rules, texts it has of its own, its pictures when it has some, and its price. A list row is the
product on the variant it opens on.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The product's id |
| `name`, `alias` | string | Its name, and the name in its address, in the request's language; the variant's own name where it has one |
| `short_desc`, `full_desc` | string | One record only. The descriptions, HTML; the variant's own where it has them |
| `meta_title`, `meta_desc` | string | One record only. The page's title and description for search engines |
| `sku` | string | The SKU of the unit shown: the variant's own, else the product's |
| `gtin`, `mpn` | string | One record only. The same for the barcode and the maker's part number |
| `stock` | number or null | The stock on hand of the unit shown, from its stock records; for a product with variants when none is shown, the total of its published variants |
| `available_quantity` | number or null | What can be sold of the unit shown; for a product with variants when none is shown, the total of its published variants that track stock |
| `stockStatus` | string or null | `in_stock`, `backorder` (it sells beyond the stock, owed to the customer) or `out_of_stock`; null while not every variant field has a value chosen |
| `manage_stock` | integer | One record only. 1 the unit tracks stock, 0 not: the variant's setting where it has one |
| `stock_action` | integer, or integer as text | One record only. What the shop does at no stock: 0 **No action**, 1 **Show notify button**, 2 **Hide when out of stock**; a product set to the shop's setting reads the shop's, as text (`"1"`) |
| `stock_low_message`, `stock_zero_message` | string | One record only. The message for low stock and for no stock: the variant's, else the product's, else the shop's |
| `is_virtual` | integer | 1 the product needs no shipping |
| `width`, `height`, `depth`, `weight` | decimal text | One record only. The unit's, exact to 8 places |
| `quantity_min`, `quantity_max`, `quantity_step` | decimal text or null | One record only. The quantity rules: the variant's where it sets one, else the product's; `quantity_max` null for no limit |
| `price` | object or null | The price (below); null as described below |
| `discount_rules` | integer | One record only. The product's discount rules switch, 1 or 0 (see [Items](#items)) |
| `featured` | integer | 1 featured, 0 not |
| `labels` | list of objects | The labels shown, each `key`, `name` and `corner` (strings; below) |
| `categories` | object | One record only. Its categories by id (below); `[]` for none |
| `manufacturers` | object | One record only. Its manufacturers by id, each `name` (string) and `media` (a list of media entries); `[]` for none |
| `medias` | list of objects | The pictures, each a media entry (see [Items](#items)): the variant's own gallery when it has one, else the product's. A list row of a product with no picture holds the placeholder picture while the Options set a **Media Placeholder Image** and **Items Placeholder Image (Items List)** is on: one entry with `id` and `item_id` 0, `type` and `origin` `placeholder` |
| `fields` | list of objects | One record only. The item fields the product uses (below) |
| `options` | list of objects | One record only. Its options (below) |
| `combinations` | list of objects | One record only. Its published variants (below) |
| `informational` | list of objects | One record only. Its specifications, each a value (below) |
| `variant` | object or null | Which variant is shown and what can be chosen (below); null for a product without variants |
| `cartState` | object | What the add to cart button shows (below) |
| `payment_methods`, `shipment_methods` | list of objects | One record only. The methods the cart would offer the token's user for this product (below) |
| `publish_up`, `publish_down` | date text or null | One record only. UTC; null for no start, or no end |

**The price** (`price`), for the quantity the product opens with:

| Field | Type | What it is |
|---|---|---|
| `quantity` | integer | The quantity priced: the product's minimum quantity, whole, and at least 1. The totals below are for it |
| `price` | object | What one piece costs the shopper, tax included, after the discounts: `amount` (decimal text, exact, finer than the currency's decimals where a piece costs that: `"0.00496"`), `formatted` (string, as the shop prints it) and `minor_units` (integer, the amount in the currency's smallest unit, `1990` for `"19.90"`; null when the amount is finer than that) |
| `base_total` | object | The price before discounts and before tax, for the quantity: `amount` (decimal text) and `formatted` (string) |
| `subtotal` | object | After the discounts taken before tax, before tax; the same two keys |
| `tax_total` | object | The tax; the same two keys |
| `total` | object | What the shopper pays for the quantity, tax included, after every discount; the same two keys |
| `currency` | object | The currency of every figure (below) |
| `savings` | object | What the discounts save (below) |
| `has_explicit_price`, `explicit_price` | boolean, null | Always `false` and null here: they state a price set by hand for a cart line, which a catalogue never has |
| `discounts` | object | The discount rules that apply (below) |
| `taxes` | object | The taxes that apply (below) |
| `breakdown` | object | `steps`: how the total was reached, in order (below) |

Each `amount` is exact decimal text at the currency's decimals (`"19.90"`), never a JSON number.

The currency (`currency`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The currency's id |
| `name` | string | Its name |
| `code` | string | Its three letter code, `EUR` |
| `number` | integer | Its numeric code |
| `symbol` | string | Its symbol, `€` |
| `decimal_places` | integer | Its decimals |
| `decimal_separator`, `thousand_separator` | string | The signs its figures are printed with |
| `format_pattern` | string | How a figure is printed, with `{number}` and `{symbol}`: `{number}{symbol}` |

The savings (`savings`), all without tax:

| Field | Type | What it is |
|---|---|---|
| `basis` | string | Always `tax_excluded` |
| `total_amount`, `total_formatted` | decimal text, string | What the discounts save for the quantity: `base_total` less `subtotal`; `"0.00"` without a discount |
| `price_amount`, `price_formatted` | decimal text, string | The same for one piece |
| `percent` | decimal text | The rate the discounts took, in percent, at most two decimals, measured on the exact price with tax before any discount and after every discount, before either is rounded: one 10 percent rule reads `"10"`, rules combined in one pool the sum of their rates, rules one after another what they come to together (`"19"` for 10 percent then 10 percent), a fixed amount its exact share of the price |
| `has_discount` | boolean | Whether a discount rule applies |

The discounts (`discounts`):

| Field | Type | What it is |
|---|---|---|
| `basis` | string | Always `tax_excluded` |
| `total` | object | What the discounts save for the quantity, without tax: `amount` (decimal text) and `formatted` (string), the same figure as `savings.total_amount` |
| `count` | integer | How many rules apply |
| `has_discounts` | boolean | Whether any applies |
| `applied` | list of objects | The rules, in the order they are taken (below) |

A rule that applies (`discounts.applied`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The discount rule's id |
| `name` | string | The name the customer is shown, else the rule's name |
| `code` | string | Always `""` here |
| `amount` | object or null | A rule of a fixed amount: its amount for the quantity, `value` (decimal text), `formatted` (string) and `basis` (`tax_excluded` for a rule taken before tax, `tax_included` for one taken after it); null for a percentage |
| `percent` | decimal text | The rule's percentage (`"10"`); `"0"` for a rule of a fixed amount |
| `type` | string | `percentage` or `fixed_amount` |
| `timing` | string | `before_tax` or `after_tax` |
| `tag_list_slot`, `tag_item_slot` | string | Where a card, and the product page, shows the rule's sale tag; `""` not shown there |
| `tag_bg`, `tag_color`, `tag_class` | string | The tag's background and text colours and its classes; `""` for the template's own |
| `tag_corner` | string | The corner of the image the tag sits in |

The taxes (`taxes`):

| Field | Type | What it is |
|---|---|---|
| `total` | object | The tax for the quantity: `amount` (decimal text) and `formatted` (string) |
| `effective_rate` | decimal text | The taxes together, in percent (`"24"`; 10% then 5% on top is `"15.5"`) |
| `count` | integer | How many entries `applied` holds |
| `applied` | list of objects | Each tax: `id` (integer), `name` (string), `rate` (decimal text, in percent), `jurisdiction` (string, always `national`) and `amount` (decimal text, what it charged; null when not worked out). Taxes that combine are one entry, their names joined with ` + `, their rates added |

A step of the breakdown (`breakdown.steps`): `description` (string, as the shop names the step: the base amount, a
discount, a tax with its rate), `amount` (an object, `value`, decimal text, and `formatted`, string) and `operation`
(string: `set` for the base amount, `subtract` for a discount, `add` for a tax).

**The variant** (`variant`):

| Field | Type | What it is |
|---|---|---|
| `selection` | object | The value chosen of each variant field, field id to value id (`{"5": 12, "6": 22}`) |
| `variantFieldIds` | list of integers | The fields the product's variants are made of |
| `availableValueIds` | object | For each variant field, the values that can still be chosen with the values chosen of the other fields: field id to an object of value id to `true` (`{"5": {"12": true, "13": true}}`) |
| `inStockValueIds` | object | The same, only the values that lead to a variant that can be bought now |
| `matchingCount` | integer | How many variants agree with the selection |
| `complete` | boolean | Whether every variant field has a value chosen |
| `canAddToCart` | boolean | Whether the selection is complete and its variant can be bought now |
| `activeCombinationId` | integer or null | The variant shown, whose figures the record carries; null while the selection is not complete |

**A variant** (`combinations`), each published variant of the product:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The variant's id |
| `default_on` | integer | 1 for the product's default variant |
| `sku`, `gtin`, `mpn` | string | Its own codes; `""` for none |
| `stock`, `available_quantity` | number | Its stock on hand and what can be sold of it, from its stock records |
| `in_stock` | boolean | Whether it can be bought now: in stock, or on backorder |
| `weight`, `width`, `height`, `depth` | decimal text or null | Its own; null as the product |
| `quantity_min`, `quantity_max`, `quantity_step` | decimal text or null | Its own quantity rules; null as the product |
| `value_ids` | list of integers | The values that make it |
| `values` | list of objects | Those values, each a value (below) |

**The add to cart button** (`cartState`):

| Field | Type | What it is |
|---|---|---|
| `salable` | boolean | Whether the unit shown can be added to the cart now: its `stockStatus` is `in_stock` or `backorder` |
| `showNotify` | boolean | Whether the notify button shows for the unit shown: it cannot be sold now, its stock action (the variant's, else the product's) is the notify button, a price applies to the caller and the shop sells online |
| `required` | object | The fields that must be answered before the product is added: `choiceIds` (list of integers, the required fields answered by choosing a value), `payloadIds` (list of integers, the required fields whose plugin takes the answer, a design for one), `missing` (list of strings, the names of the required fields not chosen yet; a field its visibility rule hides is not missing), `labels` (an object of field id to its name, a field whose plugin takes the answer reading "your design"; `[]` when no field is required) and `ready` (boolean, nothing is missing) |

**A field** (`fields`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The item field's id |
| `name` | string | Its name |
| `type` | string | The item field plugin that handles it |
| `informational`, `required`, `filterable`, `show_on_listing` | integer | As on [Item fields](#item-fields), 1 or 0 |
| `placement` | string or null | See above |
| `ordering` | integer | Its place in the **Fields** list |
| `params` | object | The display settings of the field the storefront needs, those it has of `render_as`, `unavailable_display`, `filter_render_as`, `listing_render_as`, `showon` (its visibility rule as JSON text) and `showon_effect`; `[]` for none |
| `values` | list of objects | The values of the field the product uses, each a value (below) |

**A value**, in `fields`, `options`, `combinations` and `informational`:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The value's id |
| `item_field_id` | integer | Its field |
| `name` | string | Its name, in the request's language |
| `params` | object | Its swatch, those it has of `swatch_color` and `swatch_image`; `[]` for none |

**An option** (`options`): `id` (integer), `value_id` (integer), `operation` (string or null), `amount`, `apply_on`
(string or null), `ordering` (integer) and `value` (a value, above), as on the product's [Items](#items) record.
`amount` is decimal text at the price's currency's decimals for `+` and `-`, a percentage for `%` and `-%`, and null
while the shop shows its catalogue only.

**A category** (`categories`), by its id: `name` (string), `media` (a list of media entries), `layouts` (an object of
its layout settings, `[]` for none), `ancestors` and `level` (below).

**A payment or shipping method** (`payment_methods`, `shipment_methods`):

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The method's id |
| `name` | string | Its name |
| `type` | string | The plugin that handles it |
| `color`, `bg_color` | string | The text and background colours its name is shown in |
| `show_on_product` | integer | **Show on the product page**: 1 the product page lists it, 0 not |
| `ordering` | integer | Its place in its list |

`labels` lists the labels the storefront shows on the product, the card's on a list row and the product page's on the
record, each `{"key": "7", "name": "Bestseller", "corner": "top-right"}`: the New label (key `new`), the shop's labels
the product ticks or its categories show (key: the label's id) and its own labels (keys `custom-1`, `custom-2` and so on, in the product's
order). A discount's sale tag is stated in the price's breakdown, not here.

**The list's filters** are `filter[category]`, `filter[manufacturer]`, `filter[featured]` (1 only), `filter[new]`,
`filter[label]` and `filter[discount]` (see [The filters of each list](./overview.md#the-filters-of-each-list)), and a
page holds at most 100 products, each priced. `filter[discount]` takes any discount rule, whatever its **In the shop's
filters** switch (see [Discounts](./customers-and-configuration.md#discounts)). `filter[search]` is a listing's search, as the storefront's listing runs
it: the first page is the search as sent and the next pages, asked with `page[offset]`, continue it. One search reads
at most 1,000 matches; when more products match, the list is made from the first 1,000 and `meta.warnings` says so
(`search_limit`). While the shop's search index is being built and more products wait for it than one search reads
directly (500), `meta.warnings` says that matching products may be missing (`search_partial`).

**Prices being prepared.** While the caller's own prices are not in the price index yet (a user group new to
pricing, for example), the list is neither filtered nor sorted by a price or a discount rule: `filter[discount]` lists
nothing, a sort by price or by saving falls back to the list's default order (the newest first when that default is a
sort by price too), and the answer carries
`meta.prices-pending: true`. The prices the list carries are the caller's own throughout.

The price here is worked out when you ask, by the same pricing code as the item page. See
[Pricing](../services/pricing.md).

`price` is `null` for an item with no price for the shopper (no price row applies to the currency and place asked and to
the token's user and their groups), and for an item priced only from a larger quantity than it opens with; the quantity
it is priced from is not published. Such an item is in the list, and a sort by price or by saving lists it after the
items with a price. While the shop shows its catalogue only (Options, Cart, Online sales), `price` is `null` and each
option's `amount` is `null`; the fields and their values are published as when the shop sells.

Each entry of `categories` carries `ancestors` and `level`, as [Categories](#categories) describes them; an
ancestor restricted from the token's user is listed with its `id` and `state`, its `name` and `alias` null; an
unpublished one keeps its name.
