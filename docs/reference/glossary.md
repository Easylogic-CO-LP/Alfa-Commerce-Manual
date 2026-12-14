---
sidebar_position: 1
title: Glossary
description: The words this manual uses, each in plain language with the name it has in the code.
---

# Glossary

<AlfaVersion verified="3.0.0" />

The words this manual uses, in plain language. Where a word has a name in the code, that name follows in brackets.
Each page explains a word the first time it uses it; this page collects them.

## Plugins and events

**Event.** Alfa Commerce telling plugins that something is happening, so that they can take part. See
[How events reach a plugin](../events/how-events-reach-a-plugin.md).

**Listener.** The method of a plugin that Alfa calls for an event.

**Announced to everyone (a broadcast event).** An event every enabled plugin loaded in the request may hear, whatever
its group. A plugin lists the ones it handles in `getSubscribedEvents()`.

**Addressed to one plugin (a targeted event).** An event that is the job of one named plugin. No other plugin sees
it. A plugin handles the ones it takes with public methods of their names, which Alfa calls on the plugin it
addresses; nothing lists them.

**"Before" and "after" events.** A "before" event asks whether something may happen; a listener that throws an error
stops it. An "after" event reports what already happened; a listener that fails is logged and the others still run.

**Plugin group.** The folder a plugin lives in under `plugins/`, which says what kind of plugin it is: `alfa-payments`,
`alfa-shipments`, `alfa-form-fields`, `alfa-item-fields`, `alfa-search`, `alfa-media`, `alfa-inventory` (the stock
allocation providers), `alfa`, `system` and so on. The groups whose name starts with `alfa` are Alfa Commerce's.
`system`, `console`, `task`, `content`, `editors-xtd`, `user` and the rest are Joomla's own, and a plugin of such a
group is an ordinary Joomla plugin.

**Feature plugin.** A plugin of the `alfa` group. Alfa loads the group whenever the shop runs, so it is the home of
plugins that react to shop events or add screens, cards and tools.

**Base class.** The class a plugin of an Alfa family extends: `PaymentsPlugin`, `ShipmentsPlugin`, `ItemFieldsPlugin`,
`FormFieldsPlugin` or `SearchEnginePlugin` (all in `administrator/src/Plugin`).

**Plugin name (group.element).** How a plugin names itself when it adds something to Alfa: its group and its element
joined by a dot, for example `alfa-payments.standard` (`PluginId`).

**Method.** The record a shopper picks at checkout: "Bank transfer", "Courier". A method belongs to one plugin and
carries that plugin's settings. The **plugin** is the code; the **method** is one configured use of it. One plugin
can serve several methods.

**Plugin of record.** The plugin that took an order's payment or shipment, as written on the order and on each
payment and shipment row. Alfa keeps using that plugin for the order, whatever the method's settings say later.

**Unavailable plugin.** A plugin Alfa cannot call: not installed, disabled, not loaded for the current user, or
failing to start (`PluginUnavailable`). Alfa refuses the request and tells staff. It never asks another plugin
instead.

**Standard plugins.** The payment plugin and the shipping plugin that ship with Alfa Commerce
(`alfa-payments.standard`, `alfa-shipments.standard`). The manual uses them as its examples.

## Saving

**Transaction.** A group of database changes that are stored together or not at all.

**Commit ("the save is final").** The moment a transaction's changes are stored for good. Before it, everything can
still be undone; after it, nothing can.

**After the commit.** Work that Alfa starts only once the save is final: e-mails, documents, plugin reactions,
notifications. It never runs for a change that was undone.

**Lock.** A short reservation that keeps two requests from changing the same thing at the same moment. Alfa locks an
order's row while it writes a payment or a refund (`PaymentLedger`) and while it writes a parcel (`ShipmentLedger`);
the shipment ledger's conditional write (`updateIfStatus()`) also holds the shipment's own row. Two further locks
exist for plugins: a payment plugin may hold `OrderMoneyLock` while it records and books its own capture, release or
refund, never across a call to the provider. A shipping plugin may hold `ShipmentBookingLock` around a booking, the
carrier's call included. See [Orders](../services/orders.md).

**Ledger.** The one place that writes an order's payments and refunds (`PaymentLedger`) or its shipments
(`ShipmentLedger`). Plugins reach the ledgers through their base class, never directly.

## Background work

**Background work.** Follow-up work that Alfa records together with a change and carries out afterwards, so that a
slow mail server or a closed browser cannot lose it. Staff see it on the **Background** screen (**System**,
**Background** in Alfa Commerce's menu).

**Task.** One small piece of background work: send this e-mail, issue this document. A task that fails is tried again
later when trying again is safe. Where it is not (an e-mail that may already have left, or the plugins' reaction to a
status change), it waits for staff, who run it again or mark it resolved on the **Background** screen.

**Job.** Long background work over many records, done a part at a time, which continues from where it stopped: for
example, writing the search words of every product.

**Held.** A task whose outcome cannot be known (an e-mail that may or may not have left). Alfa does not try it again
by itself; it waits for staff to decide.

**Cancelled.** An extension's task or job stopped before it finished: by its plugin, by staff, or because the plugin
was uninstalled. Alfa's own tasks and jobs are never cancelled.

**Owner.** Whose work a task or job is: `com_alfa` for Alfa Commerce's own, or the plugin of an Alfa group that
declared it in `onAlfaDeclareWork`, as `group.element`. A plugin asks for its own work through `BackgroundWork::of()`
and reaches no other owner's. See [Background work of a plugin](../plugins/background-work-plugins.md).

**Stored result.** What a shop-wide check last found, worked out by its own background job a step at a time and kept:
the price check, the stock check, the setup checklist, the orders reconciliation and the Dashboard figures. Its page,
its Dashboard tile and its bell read only what was kept, and say when it was checked, whether it is out of date and
when it runs next; **Check again** asks its job. A plugin can keep one of its own (`StoredResult`). See
[Calling core](../plugins/calling-core.md#a-result-of-your-own-and-its-dashboard-tile).

Alfa Commerce's own kinds of task and job are fixed. A plugin of an Alfa group declares tasks and jobs of its own
(`onAlfaDeclareWork`), asks for them through `BackgroundWork::of($this)`, runs them in `onAlfaRunTask` and
`onAlfaRunJob`, and is told how each ended in `onAlfaWorkSettled`.
See [Background work of a plugin](../plugins/background-work-plugins.md).

## Catalogue and prices

**Item.** What the shop sells, a product. The administrator lists them under Products; the manual says item or product
for the same thing.

**Item field.** A property of an item that the shopper sees or chooses, such as a size or a colour (plugin group
`alfa-item-fields`).

**Placement.** Where the product page shows an informational item field, set on the field as **Placement on the
product page**: under the title, under the price, under the short description, in the description, beside add to cart,
in the buy box as a specification, in the Specifications section, or not shown automatically, for a template override
to print. A field the customer chooses has no placement: it is in the buy box, and in catalogue-only mode its values
are listed in the Specifications section. See
[The product page](../services/product-page.md).

**Label.** A badge a product shows on its picture, or at another place of its card and its page. The shop's labels are
records (**Product data**, **Labels**), each with its look, its place on a card and on the product page, whether
the filters offer it, and the categories whose products show it by themselves; on its **Labels** tab a product is
given labels one by one, can hide a label its categories show, and may have labels of its own. The automatic **New** label is set in
the Options: a product shows it while it counts as new, always, or never. See [Labels](../services/labels.md).

**Section.** A block of the product page under the gallery and the buy box, after the description and the
specifications. A section of the shop is a text with variables, which each product fills with its own data: the
payment methods (`{apayment}`), the shipping methods (`{ashipping}`), a field's values (`{afield 3}`), or a sentence
around them. The shop's sections are records (**Product data**, **Sections**), each for every product or for some
categories (with their subcategories or not, and except in others), within its publishing dates, for the visitors of its access level; one can be placed elsewhere on the page, under the price
for example, as a small block. A product replaces one, hides one or adds sections of its own on its **Sections** tab.
See [The product page](../services/product-page.md).

**Shortcode.** A word in braces the shop writes in a product's text or in a section of its page, which the page fills
with the product's own data: `{afield 3}` (a field's name and values), `{aproduct weight}` (a detail of the product),
`{apayment}` and `{ashipping}` (the methods). The section's editor offers them in its **Variables** panel. See
[Shortcodes in texts](../services/shortcodes.md).

**Featured.** A product, a category or a manufacturer marked by the star of its list. A menu item or a module set to
featured ones only shows those, and the catalogue can list featured products first. See
[The product listing](../services/listing.md) and [The catalogue module](../modules/catalog.md).

**Combination.** One sellable choice of an item's field values, for example "Large, Blue".

**Form field.** A field of the customer's details at registration and checkout, such as a phone number or a country
(plugin group `alfa-form-fields`). Not to be confused with an item field.

**User group.** One of Joomla's user groups, with Alfa's own settings on it, used to give some customers their own
prices, taxes and discounts.

**Price index.** The prices of every item, worked out in advance and stored, so that the price and discount filters and
sorting by price do not have to calculate them. The prices shown on a page are still worked out when the page is
drawn. Core alone writes the index, whenever something a price depends on changes: an item, a discount, a tax, a
category, a manufacturer, a place, the customers' groups. It announces the rows each write changed, and each stored
price period that begins, with the event `onAlfaPricesChanged`. See [Pricing](../services/pricing.md).

**Projection.** Stored data that is derived from the catalogue and can always be rebuilt from it, such as the search
entry of an item or its words in the shop's search index. **Rebuild catalogue projections**, on the **Maintenance**
tab of **Tools**, rebuilds them.

**The shop's search index.** The words of every product in every content language, kept by the shop in its own table
(`WordIndex`), so that a search reads an index by the beginning of a word and never the product texts. Every save
keeps it current and a background job builds it; it answers every search while no search engine is chosen and ready.
See [Search engine plugins](../plugins/search-plugins.md#the-shops-own-search-index).

**Price window.** The window the **Price** column of the Products list opens: a product's prices and its variants', to
read or change without opening the product. See [Products in the administrator](../services/products-admin.md).

**Reach.** The products a discount, a tax rule, a label or a section applies to: those of its categories (and, for a
rule, its manufacturers and products), less what it leaves out. The **Reach** button of a discount, a label or a
section lists them, and a discount's reach check compares the saved rule with the other rules it combines with. See
[Discount rules and taxes](../services/discounts.md).

**Price check.** The shop's check of its own prices, kept as a stored result: products without a price, sales above
the price they replace or taking a large share of it, discounts and taxes published outside their period, products
no tax reaches. It opens from the **Price check** button of the Discounts and Taxes lists and from **Tools**. See
[The price check](../services/price-check.md).

**Cart rule.** A promotion applied in the cart, with or without a code the shopper types. Coupons are cart rules
with a code.

**Place.** A country, a region inside it, or a town, in one tree. Prices, taxes, discounts and payment and shipping
methods can be limited to places. A discount or a tax for a place reaches
the places inside it; an item's price for a place applies to that place only. The cart is priced at its delivery
place. The countries and their regions come from Alfa Commerce's own list, and a place's name is per language. A new
shop has every country of the list and no regions: staff publish the countries they sell to and load a country's
regions with **Load regions** on the **Countries/Regions** screen. See
[Countries and regions](../services/countries-and-regions.md).

## Stock

**Reservation.** Stock set aside for an order that has not left the warehouse yet.

**Claim.** What an order's status asks of the stock: nothing, a reservation, or the goods themselves taken from
stock. When a status changes, Alfa moves the stock to match the new status's claim.

**Stock movement.** One recorded change of stock, with its reason. The quantity shown on an item follows the
movements; it is not a figure to write to directly.

**Back-in-stock request (stock alert).** A customer's request to be told by e-mail when a product out of stock can be
bought again. See [Back-in-stock alerts](../services/stock-alerts.md).

## Documents and languages

**Document.** An invoice, a credit note or another paper issued for an order, numbered and kept as issued.

**Document type and series.** The kind of document (its **type**) and the numbered sequence it is issued in (its
**series**).

**Content language.** A language the site's content exists in, as set up in Joomla's Content Languages.

**Default content language.** The content language whose text is shown wherever a translation is missing. For the
descriptions and the other content texts on the storefront, **Options** > **General** > **Languages**, **When a
translation is missing in a text** decides: the default language's text, or nothing. Names and titles always show the
default language's text. Nothing is copied into a language on a save; **Backfill empty translations** (Tools) copies
the texts one time when staff run it.

**Language pack.** A separate, installable package with Alfa Commerce's texts in one language. Alfa Commerce itself
ships in English only.
