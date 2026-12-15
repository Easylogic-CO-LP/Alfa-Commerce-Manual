---
sidebar_position: 2
title: Database Schema
description: The 140 tables of Alfa Commerce, grouped by area, with what each holds and how the schema changes between releases.
---

# Database Schema

<AlfaVersion verified="3.0.0" />

This page is a map of the database, not a copy of it. It groups the tables by area, says in one line what each table
holds, and shows the main relations in small diagrams.

The source of truth for every column, key and default is the install file:
[`administrator/sql/install.mysql.utf8.sql`](https://github.com/Easylogic-CO-LP/Alfa-Commerce/blob/main/administrator/sql/install.mysql.utf8.sql).
Its comments explain most columns. When a line below says "see the SQL", read the table there.

## What it does

The install file creates **140 tables**. Every name starts with `#__alfa_` (Joomla replaces `#__` with the site's
table prefix). On top of these come the per-language tables, made at run time, and one log table that a shipped
plugin makes for itself. Both are described after the groups.

A fresh site with one content language (English) holds 159 tables: these 140, eighteen more language tables and the
standard shipping plugin's log table.

How to read the diagrams: an arrow goes from a record to the rows that belong to it, and the label names the column
that holds the link. The database enforces only six of these links with a foreign key (they are marked "foreign
key" in the text). All the others are id columns that the code keeps in step.

## Catalogue

The item, the categories and manufacturers it belongs to, the shipping methods it ships with, and its prices. An
item's name, texts and address (alias) are not here: they are in the per-language tables. A price is a row of
`#__alfa_items_prices`. The price index is a prepared copy of the final prices, so that listings can sort and filter by
price without working each price out.

```mermaid
flowchart TB
    items["items"] ==>|item_id| links["items_categories<br/>items_manufacturers"]
    owners["categories<br/>manufacturers"] ==>|category_id<br/>manufacturer_id| links
    items ==>|item_id<br/>linked_item_id| related["items_links"]
    related ==>|item_id<br/>linked_item_id<br/>link_type| relatedValues["items_link_values"]
    items ==>|item_id<br/>combination_id| ships["items_shipments"]
    items ==>|item_id| prices["items_prices"]
    items ==>|"item_id (foreign key)"| index["items_price_index"]
    contexts["price_contexts"] ==>|"context_id (foreign key)"| index
    sets["price_group_sets"] ==>|group_set_id| contexts
    index ==>|"its index row (foreign key)"| indexRules["items_price_index_discounts"]
```

| Table | What it holds |
|---|---|
| `#__alfa_items` | The item: SKU, GTIN, MPN, size and weight, quantity rules, stock settings, default category, publish window. Its `stock` and `available_quantity` are figures kept up to date by the stock service, for display only. `opening_combination_id` is the combination its card opens on, `price_combination_id` the combination whose price the product list reads: the opening one when it is priced apart (price rows of its own, a discount rules switch of its own, or a discount rule that names it), else 0. `featured` is 1 for a featured product (the star of the Items list). `discount_rules` is 0 for a product that every discount rule leaves out. `created` is when the product was made, in UTC; a product without it never counts as new. `new_label` is its choice for the automatic New label (empty: as the shop says, 1: always, 0: never), and `label_settings` holds its own labels and the corner of its New label, as JSON. `search_build` is the build of the shop's search index the product's words were written in; 0 means its words are owed |
| `#__alfa_items_categories` | Which categories an item is in (pair key) |
| `#__alfa_items_manufacturers` | Which manufacturers an item has (pair key) |
| `#__alfa_items_shipments` | The shipping methods a product, or one of its combinations, ships with (key: the product, the combination and the method). A product with no row ships with every method; one with rows, with those only. A combination with no row ships as its product does; its row with method 0 means every method, whatever the product says. A cart is offered the methods every line allows |
| `#__alfa_items_payments` | The payment methods a product, or one of its combinations, is paid with, kept as the shipping methods are (key: the product, the combination and the method) |
| `#__alfa_items_links` | Which products a product page shows as related, in order. A row from A to B shows B on A's page only. `link_type` names the kind of link: related is the one kind Alfa Commerce writes and reads (key: the pair and the kind). `linked_combination_id` is the combination of B its card opens on, 0 for none |
| `#__alfa_items_link_values` | The values a related link opens its card with, one a field (key: the link and the field): values of the linked product's variant dimensions and of the options it offers. A link with values and no combination opens its card on those values; values naming every dimension are stored as the combination instead |
| `#__alfa_skus` | Every SKU in use, once (key: the SKU): the SKU of each product and each combination, archived ones included. One row per unit |
| `#__alfa_items_usergroups` | The user groups allowed to see an item (pair key) |
| `#__alfa_items_users` | The users allowed to see an item (pair key) |
| `#__alfa_categories` | The category tree (`parent_id`), with layouts, listing options and a publish window. `featured` is 1 for a featured category (the star of the Categories list) |
| `#__alfa_categories_usergroups` | The user groups allowed to see a category (pair key) |
| `#__alfa_categories_users` | The users allowed to see a category (pair key) |
| `#__alfa_manufacturers` | Manufacturers: website and meta data. `featured` is 1 for a featured manufacturer (the star of the Manufacturers list) |
| `#__alfa_items_prices` | Price rows of an item. A row can be limited to a combination, a currency, a user group, a user, a place (`country_id`), a quantity range and a publish window. A row is a full price or an adjustment. Its `value` and `override_value` are stored exactly as typed, to eight decimals |
| `#__alfa_items_price_index` | The price index: one row per pricing context, product or combination priced apart, and validity period, with the prepared price figures. Removed with its item and with its pricing context (foreign keys) |
| `#__alfa_items_price_index_discounts` | The discount rules that gave each price of the price index: one row per index row and rule applied to that unit in that context and period (a unit whose own sale stands in for the rules has none). Written with its index row, in the same transaction, and removed with it (foreign key). The storefront's filter by discount rule reads it |
| `#__alfa_price_contexts` | The pricing contexts of the price index: a currency, a place class, a set of pricing groups and, for a customer with prices of their own, that customer. One row per context and generation; the catalogue reads the live generation |
| `#__alfa_price_group_sets` | The sets of pricing groups that customers hold. A pricing context names one |

`#__alfa_items_price_index` holds the resolved price of what a product sells in every pricing context and period,
maintained by `PriceIndexSyncService`: a row for the product itself (`combination_id` 0), always, and one for each
published combination priced apart from it, by price rows of its own, a discount rules switch of its own or a
discount rule that names it; any other combination has its product's price, so the product's row stands for it. A
pricing context (`#__alfa_price_contexts`) is a currency, a place class and a set of user groups, and, for a
customer with prices of their own, that customer; one row per context and generation, the catalogue reading the live
generation. A unit with no valid price (no price row applies) has NULL figures; an explicit price of 0 is the figure 0.
The catalogue reads, by key, the row of `#__alfa_items.price_combination_id`: the combination a product's card opens on
(`#__alfa_items.opening_combination_id`) when it is priced apart, else 0.

## Item fields, values and combinations

A field describes items (Size, Colour). Its values live in one shared pool. An item uses values in three ways: as
information, as options the shopper picks, or as the values that make up a variant (a combination).

```mermaid
flowchart TB
    fields["item_fields"] ==>|item_field_id| values["item_field_values"]
    values ==>|value_id| uses["item_info_values<br/>item_option_values"]
    values ==>|value_id| cv["item_combination_values"]
    combos["item_combinations"] ==>|combination_id| cv
```

| Table | What it holds |
|---|---|
| `#__alfa_item_fields` | Field definitions, each named by its `id` everywhere (a field has no key column: the 3.0.0 update drops `field_name` once the visibility rules name their fields by number): the plugin type, whether the field is informational, required, used in filters, searched, shown on listings, and where the product page shows an informational field (`placement`: `title`, `price`, `short-description`, `full-description`, `near-add-to-cart`, `specifications`, `specifications-section` or `manual`, which a template override prints). The placement is not read for a field the customer chooses, whatever the column holds: such a field is in the buy box while the shop sells online, and its values are listed in the Specifications section in catalogue-only mode |
| `#__alfa_item_field_values` | The shared pool of values of each field (S, M, L or Red, Blue) |
| `#__alfa_item_field_categories` | The categories a field is offered in (pair key). No row means every category |
| `#__alfa_item_field_overrides` | Per item: the settings of a field that differ from its global ones, and the order of the fields on that item |
| `#__alfa_item_info_values` | The informational values of an item (specifications, filters), in order (pair key) |
| `#__alfa_item_option_values` | The option values an item offers, each with an optional price change on the cart line |
| `#__alfa_item_combinations` | The variants of an item, each with its own SKU, GTIN, MPN and stock figures. An empty value means "as the item". `discount_rules` is empty for a variant that follows its product, 1 when the discount rules apply to it and 0 when every discount rule leaves it out |
| `#__alfa_item_combination_values` | Which values make up a combination (pair key) |
| `#__alfa_item_combination_field_params` | Field plugin settings for one combination or one option |

## Labels and sections

A label is a badge a product is given, one by one or by its categories. A section is a block of the product page under the gallery and the buy box, after
the description and the specifications. Both are records of the shop, with their texts in the per-language tables, and
a product keeps its own choices beside them.

```mermaid
flowchart TB
    labels["labels"] ==>|label_id| itemLabels["item_labels"]
    labels ==>|label_id| labelCats["label_categories"]
    items["items"] ==>|item_id| itemLabels
    sections["page_sections"] ==>|page_section_id| sectionCats["page_section_categories"]
    sections ==>|page_section_id| itemSections["item_sections"]
    items ==>|item_id| itemSections
```

| Table | What it holds |
|---|---|
| `#__alfa_labels` | The shop's labels (the Labels screen): colours, an extra class, where each shows on a card (`list_slot`) and on the product page (`item_slot`; empty: not shown automatically there), its corner of the image, whether the storefront filters offer it (`filterable`), whether its categories reach their subcategories (`with_subcategories`, 1 by default), a publish window. The order of the rows is the order the labels stand in on a product. A label's name is in the language tables. The automatic New label is no row: it is set in the Options, and each product's choice for it is on the product |
| `#__alfa_item_labels` | The labels a product ticks (pair key), each with a corner and places on the card and on the product page of its own when they were chosen; empty means the label's own. A row with `hidden` 1 is a label its categories would show and the product does not |
| `#__alfa_label_categories` | The categories whose products show a label by themselves (pair key). A label with no row shows only on the products given it |
| `#__alfa_label_excluded_categories` | The categories a label is not shown in by its categories (pair key), with every category below them |
| `#__alfa_page_sections` | The shop's sections (the **Sections** screen), in the order the product page shows them at each place: a unique key, a label the shop may change (the page's element id is `section-<id>`, from the section's number); whether its categories reach their subcategories (`with_subcategories`, 1 by default); its placement on the product page (`placement`, `sections` for the sections under the product), its publishing dates (`publish_up`, `publish_down`, UTC, `NULL` for no bound) and the Joomla viewing access level a visitor needs (`access`, 1 for Public). Title and body (a text with the shop's variables) are in the language tables |
| `#__alfa_page_section_categories` | The categories a section applies to (pair key). A section with no row applies to every product |
| `#__alfa_page_section_excluded_categories` | The categories a section is not shown in (pair key): a product of one of them, or of a category below one of them, does not show it, whatever its other categories |
| `#__alfa_item_sections` | A product's own sections (its **Sections** tab). A row with `page_section_id` replaces that section of the shop in its place, with its own title and body where they are written, or hides it on the product's page (`hidden`); a row with 0 is a section of the product's own, at its own place on the page (`placement`), and these follow the shop's sections there in the tab's order. Title and body are in the language tables |

## Customers and form fields

Alfa keeps one row for each Joomla user and each Joomla user group. A customer's details (delivery or invoice) are
rows of `#__alfa_user_info`. The columns of that table are the form fields: when a merchant adds a field, the table
gets a column.

| Table | What it holds |
|---|---|
| `#__alfa_users` | One row per Joomla user (`id_user`), with a note |
| `#__alfa_usergroups` | One row per Joomla user group (`usergroup_id`), with its price display settings. It goes with the group |
| `#__alfa_user_info` | One row is one set of customer details. Every column except `id` and `id_user` is a form field |
| `#__alfa_form_field_groups` | Groups of form fields, with their order |
| `#__alfa_form_fields` | The definitions of the customer detail fields: type, settings, machine name, role (name, email, phone, country; address, city and postcode for the address fields a new shop ships), and where each is asked (registration, billing, shipping) |
| `#__alfa_form_fields_en_gb` | The English labels of the fields the installation creates. One of the two language tables the install file makes itself |
| `#__alfa_form_fields_usergroups` | The user groups a field is limited to (pair key) |
| `#__alfa_form_fields_users` | The users a field is limited to (pair key) |

## Cart

A cart is working data, never a record. When a cart becomes an order, the cart is deleted in the same transaction
and the order keeps no link to it. A coupon is a cart rule that is switched on by a code.

```mermaid
flowchart TB
    cart["cart"] ==>|id_cart| lines["cart_items"]
    lines ==>|id_cart_item| lf["cart_item_fields"]
    cart ==>|"id_cart (foreign key)"| codes["cart_coupons"]
    rules["cart_rules"] ==>|id_cart_rule| groups["cart_rule_groups"]
    groups ==>|id_group| conds["cart_rule_conditions"]
    conds ==>|id_condition| vals["cart_rule_condition_values"]
```

| Table | What it holds |
|---|---|
| `#__alfa_cart` | The live carts: the customer or the browser that owns it, the chosen payment and shipping method, the chosen details, the currency |
| `#__alfa_cart_items` | The lines of a cart: item, combination, quantity |
| `#__alfa_cart_item_fields` | The field choices of a cart line: the value chosen, or the composition its plugin stored (`payload`) with the words for it (`value_text`) |
| `#__alfa_cart_coupons` | The codes a shopper entered on a cart. Only the code is stored |
| `#__alfa_cart_rules` | Cart rules: coupons and automatic discounts, as one kind of record |
| `#__alfa_cart_rule_groups` | Condition groups of a rule. All groups must be met |
| `#__alfa_cart_rule_conditions` | The conditions of a group. All rows of a group must match |
| `#__alfa_cart_rule_condition_values` | The values of a condition (pair key). Any one value is enough |
| `#__alfa_cart_rules_users` | The users a rule is limited to (pair key). Empty means everyone |
| `#__alfa_cart_rules_usergroups` | The user groups a rule is limited to (pair key). Empty means every group |

## Orders

An order is self-contained: it keeps its own copy of the customer's name and e-mail, the names of the methods, and
on each line the name, the prices and the tax as they were when it was placed. Later changes to the catalogue do not
change an order. Payments, refunds, disputes and shipments are rows that belong to the order.

```mermaid
flowchart TB
    orders["orders"] ==>|id_order| lines["order_items"]
    lines ==>|id_order_item| lf["order_item_fields"]
    orders ==>|id_order| pay["order_payments"]
    orders ==>|id_order| ship["order_shipments"]
    ship ==>|id_order_shipment| si["order_shipment_items"]
    lines ==>|id_order_item| si
```

| Table | What it holds |
|---|---|
| `#__alfa_orders` | The order header: reference, customer and a copy of the name and e-mail, currency and its scale, the chosen methods with a copy of their names, status, language, notes. `customer_name_rest` is the customer's name from its second word on, a column the database keeps itself (the order's save never writes it), so that the Orders list finds an order by the beginning of a later word of the name |
| `#__alfa_order_items` | The order lines, with the name, SKU, prices, discount and tax frozen on the line, and the quantities refunded and returned. `exact_base_unit_tax_incl`, `exact_reference_unit_tax_incl` and `exact_final_unit_tax_incl` (decimal(24,8)) are one piece with tax before any discount, at the ordinary pricing and after every discount, exact; the line's `discount_percent` is measured on them. A line without whole-line money holds none. |
| `#__alfa_order_item_fields` | The field choices of an order line, copied at purchase so that they survive later changes to fields and values: the field's and the value's names, the words for what was typed or composed (`value_text`) and what the choice added to the price |
| `#__alfa_order_cart_rule` | The cart rules applied to an order, frozen with their amounts. `line_shares` = 1: the row is the sum of its shares of the lines; `deleted` = 1: a code staff removed from the order, kept with its shares |
| `#__alfa_order_item_cart_rule` | Each item or order rule's share of each order line it lowered, tax included and excluded (one row per line and rule); removed with its line (foreign key on `id_order_item`) |
| `#__alfa_order_contributions` | The amounts that plugins added to the order's totals, frozen |
| `#__alfa_orders_statuses` | The order statuses: colours, what the status does to stock, flags (initial, cancelled, completed), the customer cancel role (`is_customer_cancel`: the one status of the cancelled family an order moves to when its customer cancels it; with no status in the role, customers cannot cancel), whether customers may cancel in it (`customer_can_cancel`), e-mail layouts, document and payment rules |
| `#__alfa_orders_statuses_en_gb` | The English names and e-mail texts of the statuses the installation creates. The other language table the install file makes itself |
| `#__alfa_orderstatus_recipients` | Which users receive the staff e-mail when an order enters a status (pair key) |
| `#__alfa_order_activity_log` | The order's history: one row per event, with who did it, the status at that moment and a summary |
| `#__alfa_order_payments` | The money rows of an order: payment, refund, authorization, reversal, chargeback. The amount is always positive and the type gives the direction. A chargeback, and a reversal of one, names the dispute that booked it (`id_dispute`) |
| `#__alfa_order_disputes` | Card disputes: one case per row, tied to the disputed payment and its order: state, the bank's last decision (`outcome`, kept by a reopen), round, the amount in the order's currency and as stated, reason, deadline, evidence sent, fee and fee returned, the provider's reference (unique per payment through `reference_hash`) and link, what staff must still decide (`waits_for`). It holds no money: the money rows name it |
| `#__alfa_payment_references` | Stored payment credentials of a customer, for charges the merchant starts later. A revoked one stays, with `state` 0. The rows of a deleted account are deleted |
| `#__alfa_refund_report_outcomes` | The outcome of each refund a payment provider reported as made outside Alfa: recorded, reconciled, or duplicate or invalid |
| `#__alfa_order_shipments` | The parcels of an order: method, cost and tax, tracking number, status. How the charge's tax was decided is frozen with it (`shipping_tax_mode`: `fixed`, `proportional` or `highest`), and so are, for a charge split over several rates, its parts at each rate (`shipping_tax_parts`, a JSON list); a later change of the method's setting changes no parcel |
| `#__alfa_order_shipment_items` | Which order lines are in which parcel, and how many of each |

## Payment and shipping methods

A method is a record that names its plugin (`type`) and holds its settings. The link tables around a method limit
where it is offered.

| Table | What it holds |
|---|---|
| `#__alfa_payments` | The payment methods: plugin type, settings, colours |
| `#__alfa_payment_categories` | Scope of a payment method by category (pair key) |
| `#__alfa_payment_fee_taxes` | The tax rules a payment method's fee is taxed with (pair key). No row means the fee is untaxed |
| `#__alfa_payment_manufacturers` | Scope of a payment method by manufacturer (pair key) |
| `#__alfa_payment_places` | Scope of a payment method by place (pair key) |
| `#__alfa_payment_shipments` | Links a payment method to shipping methods (pair key) |
| `#__alfa_payment_usergroups` | Scope of a payment method by user group (pair key) |
| `#__alfa_payment_users` | Scope of a payment method by user (pair key) |
| `#__alfa_payments_standard_logs` | The log table of the standard payment plugin |
| `#__alfa_shipments` | The shipping methods: plugin type, settings, colours, whether an entered price includes tax, and how the charge is taxed (`shipping_tax_mode`: `fixed`, by the method's own tax rules; `proportional`, split by the value of the order's shipped goods at each tax rate; `highest`, at the highest rate of those goods) |
| `#__alfa_shipment_categories` | Scope of a shipping method by category (pair key) |
| `#__alfa_shipment_excluded_categories` | The categories a shipping method does not deliver, each with the categories below it (pair key). No row means none |
| `#__alfa_shipment_manufacturers` | Scope of a shipping method by manufacturer (pair key) |
| `#__alfa_shipment_places` | Scope of a shipping method by place (pair key) |
| `#__alfa_shipment_usergroups` | Scope of a shipping method by user group (pair key) |
| `#__alfa_shipment_users` | Scope of a shipping method by user (pair key) |
| `#__alfa_shipment_taxes` | The tax rules a shipping method's charge is taxed with when its shipping tax is `fixed` (pair key). No row then means no shipping tax |

## Stock

Stock is counted per location. `#__alfa_inventory_stock` is the stock of record. Every change of a quantity is also
written as a movement that is never edited afterwards, and every command of the stock service is written as an
operation. The stock figures on an item or a combination are copies of these rows.

```mermaid
flowchart TB
    loc["inventory_locations"] ==>|location_id| stock["inventory_stock"]
    loc ==>|location_id| mov["inventory_movements"]
    loc ==>|location_id| res["inventory_reservations"]
    ops["inventory_operations"] ==>|operation_id| mov
    ops ==>|operation_id| res
```

| Table | What it holds |
|---|---|
| `#__alfa_inventory_locations` | The stock locations. One default location is created by the installation |
| `#__alfa_inventory_stock` | The stock of record: quantity and reserved quantity per item, combination and location |
| `#__alfa_inventory_movements` | The stock ledger: one added row for every change of a quantity |
| `#__alfa_inventory_operations` | One row per command the stock service ran, for audit |
| `#__alfa_inventory_reservations` | Stock held for orders: quantity, how much was fulfilled and released, state |
| `#__alfa_inventory_effect_outbox` | Stock changes that a saved order or document still owes, kept until the movement exists |
| `#__alfa_inventory_line_resolutions` | Staff decisions about order lines whose item or combination no longer exists, or that staff classified. Rows are only added |
| `#__alfa_inventory_line_provenance` | For each order line, whether its stock was tracked when it was placed. Removed with its order line (foreign key on `order_item_id`) |
| `#__alfa_inventory_integrity_holds` | Units kept out of sale until their stock figures are repaired |
| `#__alfa_stock_alerts` | The customers' requests to be told by e-mail when a product, or a variant, can be bought again: the e-mail address, the account, the language, the place, when it was asked and sent. `waiting` is 1 until it is sent, so an address waits once for a unit (see [Back-in-stock alerts](../services/stock-alerts.md)) |

## Documents

Invoices, credit notes, delivery notes and the other sales documents share one set of tables. A document type says
how a kind of document behaves, a series gives it its numbers, and an issued document keeps frozen copies of the
buyer, the seller, its lines and its tax totals.

```mermaid
flowchart TB
    types["document_types"] ==>|doc_type| series["document_series"]
    series ==>|id_series| docs["documents"]
    orders["orders"] ==>|id_order| docs
    docs ==>|id_document| lines["document_items"]
    docs ==>|id_document| taxes["document_taxes"]
```

| Table | What it holds |
|---|---|
| `#__alfa_document_types` | The document types and how each behaves. Extended by packages, not by the merchant |
| `#__alfa_document_series` | The numbering series of each type: prefix, next number, the seller's details |
| `#__alfa_documents` | The document headers. An issued document is not changed afterwards |
| `#__alfa_document_items` | The lines of a document, frozen at issue |
| `#__alfa_document_taxes` | The tax summary of a document per rate, written at issue |

## Customer credit

Store credit of a customer. The transactions are the truth: the balance is their sum. The account row holds a copy
of the balance and is the row the code locks while it writes.

| Table | What it holds |
|---|---|
| `#__alfa_customer_credit_accounts` | One row per customer: the lock point and a copy of the balance |
| `#__alfa_customer_credit_transactions` | The credit ledger. Rows are only added |

## Downloads

Files sold with an item. One table says what a future buyer gets, the other records what each buyer was given.

| Table | What it holds |
|---|---|
| `#__alfa_item_downloads` | The files attached to an item, with the limits for future buyers (number of downloads, days valid) |
| `#__alfa_order_downloads` | The download right a purchase gave: one row per order line and file, with the terms frozen when it was granted |

## Media

| Table | What it holds |
|---|---|
| `#__alfa_media` | Pictures and other media: path, thumbnail, alt text, colour, order. `origin` and `item_id` say what a row belongs to; see the SQL |

## Search and projections

A projection is a prepared copy of catalogue data that makes reading fast. The price index in the catalogue group is
one. The filter index is another, and the shop's own search index a third. The two rebuild tables let a search engine
plugin rebuild its index over many requests.

| Table | What it holds |
|---|---|
| `#__alfa_item_field_value_index` | The filter index: flat rows of item, field and value, used by the catalogue filters |
| `#__alfa_search_words` | The shop's own search index: one row per word of a product in a content language (key: the language, the word and the product), the word folded (lower case, marks removed, the Greek final sigma written as a sigma), the parts of the product it comes from as bits (1 name, 2 alias, 4 code, 8 variant code, 16 variant name, 32 field value, 64 brand, 128 category, 256 short description, 512 full description, 1024 meta text) and the weight of the best of them. Every product is held, whatever its state. `#__alfa_items.search_build` names the build each product's words were written in. See [The shop's own search index](../plugins/search-plugins.md#the-shops-own-search-index) |
| `#__alfa_search_rebuilds` | An index rebuild in progress: one row per search engine, with its position |
| `#__alfa_search_rebuild_items` | Items saved while a rebuild is walking, so that they are written again before the new index is used (pair key) |

## Tasks and jobs

Work that runs after a save or in the background. See [Background work](background-work.md).

| Table | What it holds |
|---|---|
| `#__alfa_tasks` | Tasks of two kinds. A single is one thing a change owes after its commit (an e-mail, a plugin's reaction, a notice). A job is long work done in steps. Each row has its owner: `com_alfa`, or the plugin that declared the work. `background` is 1 on a single that the request which wrote it left to the background instead of running it (the e-mails of a request somebody waits for, such as an order's placement): the runner takes it at once. `rank`, kept by the database from the state, is the Background screen's order (running, waiting, needs attention, finished) |
| `#__alfa_work_declarations` | The background work each owner declares, as Alfa last read it: Alfa's own from its classes, a plugin's from its `onAlfaDeclareWork`, with its kind, label, Covers text, weight, schedule and whether the plugin is enabled (key: the owner and the name). Written by Alfa only. See [Background work of a plugin](../plugins/background-work-plugins.md) |
| `#__alfa_task_slots` | Named slots: the one that lets one heavy job run at a time, and the three gates that let a shop page, the address it calls and an API request start a turn of the engine at most once a span |
| `#__alfa_api_keys` | The idempotency keys of REST API writes, kept 30 days (key: the user, the scope and the key's hash). Those of a deleted account are deleted with it |
| `#__alfa_outbound_consumers` | Who the shop tells of its changes: a webhook (an https address, its signing secret, its topics) or a plugin consumer, delivering or paused, with its last delivery, the answer and how long it took. A webhook also keeps its batch size (1 to 100, halved by a 413 answer), the secret it replaced while that still signs beside the new one and until when, and the redirect its address answered, which holds its deliveries until staff save the webhook or a test is taken. See [Outgoing notifications](../api/notifications.md) |
| `#__alfa_outbound_deliveries` | What each consumer is owed: one row a change, written in the transaction of the change; a stock or price change waits once per unit; pending, sent, taken by no consumer (a plugin with no delivery), given up or discarded, with its attempts, the last error, when it was last handed over, how long that took and the change as it was sent (`sent_json`). `rank`, kept by the database from the state, is the Background screen's order (waiting, given up, finished) |

## Notifications

| Table | What it holds |
|---|---|
| `#__alfa_notifications` | The notifications shown to staff in the back office: text as a language key with its parameters, severity, link, who may see it, read and dismissed marks |

## Maintenance and setup

| Table | What it holds |
|---|---|
| `#__alfa_meta` | Facts Alfa keeps beside its data, one row a fact, by name, its value a MEDIUMTEXT: `schema_version`, the download store and its protection, the background runner's own facts (`runner.` names), the state of the shop's search index (`search.words`), the catalogue's revision (`catalogue.revision`), and the stored results. A stored result (the price check `price_audit`, the stock check `stock_audit`, the setup checklist `setup_checklist`, the orders reconciliation `order_reconciliation`, the Dashboard figures `dashboard_figures`) is a summary row `<key>.result` and its finding rows in pieces of at most 500 rows, `<key>.rows.<section>.<n>`; a run gathers its rows beside them (`<key>.next.`) and puts them in place with the summary in one transaction at its end |
| `#__alfa_maintenance` | One row: the state of Clear everything (running, paused, failed) and what the last run left on record |
| `#__alfa_action_once` | Keys of one-time actions already used, per user, so that the same action cannot run twice |

## Places, currencies, taxes and discounts

The shop's reference data. A tax rule or a discount applies everywhere unless its link tables limit it to
categories, manufacturers, products, places, user groups or users. A discount can also leave products and categories
out, whatever the rest of its scope takes in.

| Table | What it holds |
|---|---|
| `#__alfa_places` | Places (countries and their parts, through `parent_id`), each with its default currency (`currency_id`, 0 for none of its own: the place then takes the currency of the nearest place above it that has one). A country carries its ISO 3166-1 codes (`code2`, `code3`); a place inside one carries none, and may carry its ISO 3166-2 code (`subdivision_code`). The name is per language, in the language tables. A place of Alfa Commerce's list of countries and regions carries its key there (`source_key`, unique), the day the list dropped it (`source_retired`) and what the list last gave it (`source_record`, JSON, so a name or a code the shop changed is never written over); a place the shop made carries none. Keyed on `parent_id` and `state` together, for the reads that walk down from the countries. See [Countries and regions](../services/countries-and-regions.md). |
| `#__alfa_places_tree` | The order of the places in each content language: every country by its name in that language, each followed by the places inside it. The **Countries/Regions** list pages through it |
| `#__alfa_currencies` | Currencies: code, symbol, decimal places, separators, format |
| `#__alfa_taxes` | Tax rules: rate, how the rule combines with others, publish window |
| `#__alfa_tax_categories` | Scope of a tax rule by category (pair key) |
| `#__alfa_tax_manufacturers` | Scope of a tax rule by manufacturer (pair key) |
| `#__alfa_tax_places` | Scope of a tax rule by place (pair key) |
| `#__alfa_tax_usergroups` | Scope of a tax rule by user group (pair key) |
| `#__alfa_tax_users` | Scope of a tax rule by user (pair key) |
| `#__alfa_tax_items` | The products a tax rule names (pair key): the rule reaches these alone, within the rest of its scope. No row means every product the rest of the scope takes in |
| `#__alfa_discounts` | Discounts: a percentage or an amount, whether it applies before tax, publish window, the new products it leaves out (`new_products`: 0 none, 1 those new within the shop's days, 2 those new within its own `new_days`), whether the shop's filters offer the rule (`filterable`, the switch In the shop's filters: the Discount section of a filters panel and the listing's bar; a menu item's preset and the REST API's `filter[discount]` may name it all the same, and **Options**, **General**, **Catalog**, **Discount filter** hides every rule from the filters), and its tag: where it shows on a card and on the product page (`tag_list_slot`, `tag_item_slot`; empty: no tag there), its colours, its class and its corner of the image (`tag_corner`) |
| `#__alfa_discount_categories` | Scope of a discount by category (pair key) |
| `#__alfa_discount_manufacturers` | Scope of a discount by manufacturer (pair key) |
| `#__alfa_discount_places` | Scope of a discount by place (pair key) |
| `#__alfa_discount_usergroups` | Scope of a discount by user group (pair key) |
| `#__alfa_discount_users` | Scope of a discount by user (pair key) |
| `#__alfa_discount_items` | The products a discount names, each whole (`combination_id` empty) or one of its variants: the rule reaches these alone, within the rest of its scope, and a variant row that variant alone. No row means every product the rest of the scope takes in |
| `#__alfa_discount_excluded_items` | The products a discount never reaches, whatever its scope takes in, each whole or one of its variants: a variant row leaves that variant out and keeps the others |
| `#__alfa_discount_excluded_categories` | The categories whose products a discount never reaches (pair key) |

## Tables made at run time

### The per-language tables

Text that can be translated is not stored in the tables above. For each translatable table Alfa makes one more
table per published content language, named `<base table>_<language>`, for example `#__alfa_items_en_gb` and
`#__alfa_items_el_gr`. Each has the id of the base record and one column per translated field.

Twenty base tables have language tables: `cart_rules`, `categories`, `discounts`, `document_types`,
`form_field_groups`, `form_fields`, `inventory_locations`, `item_combinations`, `item_field_values`, `item_fields`,
`item_sections`, `items`, `labels`, `manufacturers`, `orders_statuses`, `page_sections`, `payments`, `places`,
`shipments` and `taxes`.

The install file itself makes only two of them, `#__alfa_form_fields_en_gb` and `#__alfa_orders_statuses_en_gb`, so
that the fields and statuses it creates have English names from the first minute. All the others are made by code.
[Multilingual](multilingual.md) explains when, and how they are read.

### A plugin's log table

A payment or shipping plugin may keep a log table named `#__alfa_{family}_{name}_logs`. The standard payment
plugin's table, `#__alfa_payments_standard_logs`, is in the component's install file and is counted among them. The
standard shipping plugin makes its own, `#__alfa_shipments_standard_logs`, from
`plugins/alfa-shipments/standard/sql/install.mysql.utf8.sql`. It is the one table a shipped plugin creates itself.
A plugin declares the columns of its log in its `params/logs.xml` file. The plugin types are introduced in
[Plugins overview](../plugins/overview.md).

## Rules that hold for every table

### Pair keys on the link tables

A link table has two id columns and one row per link. The primary key of every link table is the pair of ids, so the
database itself refuses the same link twice. The tables above marked "pair key" are these tables.
An insert of a pair that is already there is refused by the database.

Two link tables of a discount's scope, `#__alfa_discount_items` and `#__alfa_discount_excluded_items`, name a product
whole or one of its variants, so one product can stand in several rows of one rule. Their key is a row id, and a
unique key over the rule, the product and the variant refuses the same variant twice in a rule.

### One collation

Every table is `utf8mb4_unicode_ci`, as Joomla's own tables are, so a text column of one table can be
compared with a text column of any other. Only a few columns carry a binary collation of their own: nine hash and
key columns that must compare bytes, three texts compared exactly (`#__alfa_media.source_url`,
`#__alfa_orders.external_reference` and the e-mail address of `#__alfa_stock_alerts`), and the `params` column of
`#__alfa_payments`. One table is binary as a whole: `#__alfa_search_words`, the shop's search index, whose words are
folded before they are written and compared byte for byte (`utf8mb4_bin`), with its language column `ascii_bin`. If
your plugin creates a table, give it the same collation as Alfa's tables, or a query that joins it to an Alfa table
can fail with "Illegal mix of collations".

### Wide record numbers

The tables that grow fastest have a `bigint` id: `#__alfa_inventory_movements`, `#__alfa_inventory_operations`,
`#__alfa_order_activity_log`, `#__alfa_tasks` and `#__alfa_outbound_deliveries`. Do not store these ids in a 32-bit
integer column or variable.

## How the schema changes between releases

### What it does

Joomla records the schema version of the component. On an update it runs every file in
`administrator/sql/updates/mysql/` that is newer than the recorded version, in order. A change to the schema is
therefore written twice: in the install file, for new shops, and in a new update file, named after its release, for
shops that already exist.

The installer's own script, `script.php`, works beside these files, on every installation and every update. It drops
the columns no code reads; creates each table of the release that the site lacks (its list `NEW_TABLES`), adds each
column a table lacks (`NEW_COLUMNS`) and each key a table lacks (`NEW_KEYS`), every one from the install file's own
definition; then records the schema version among the Alfa tables. It reads the database's own catalogue first, so it
adds nothing twice, and it decides by what the tables hold, never by the version recorded. That matters because
Joomla runs an update file once for each schema version it records: a table or a column added to a release's file
after a site recorded that version would otherwise never be made there. The script also queues the job of the shop's
search index, which writes in the background the words of every product it owes, and starts the rebuild of the stored
prices in the background when a release changes how they are worked out.

### What can go wrong

| What happens | Why |
|---|---|
| The installer refuses to install over kept tables | The tables are at another schema version than the one this install file creates. The version is read from `#__alfa_meta` before anything is changed |
| A statement in an update file fails and the update goes on | The statement carries Joomla's marker `/** CAN FAIL **/`. It is used where a second run must not stop, for example a key that already exists |
| The installation page shows "could not create tables this version needs" or "could not add columns this version needs" | A table refused the change. The message and the maintenance log (`com_alfa_maintenance.php`) name each table and the database's reason; the screens that read it need it. Install the package again: the step adds what is still missing |

### Uninstalling keeps the tables

There is no uninstall SQL, on purpose. Uninstalling Alfa Commerce keeps every Alfa table and its rows, and
installing the same schema again connects to them. For that reason the install file can run over kept tables: every
table is created only if it does not exist, with its keys inside the statement, and every starting row is written
only into an empty table, or, in `#__alfa_meta` and `#__alfa_maintenance`, only when that row is missing. Removing
the shop's data is a separate action that staff start themselves, Clear everything under Tools. The standard shipping
plugin follows the same rule for its log table.

## Not documented yet

- The columns of each table. The install file is the reference, and its comments explain them.
- What each `origin` value of `#__alfa_media` means.
