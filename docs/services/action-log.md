---
sidebar_position: 8.5
title: The staff's action log
description: What Joomla's User Actions Log records of the staff's work in the shop, who it names, what each entry says, and what it does not record.
---

# The staff's action log

<AlfaVersion verified="3.0.0" />

Joomla keeps a list of what its users do in the administrator: **Users** > **User Actions Log**. The plugin
**Action Log - Alfa Commerce** adds the shop's records to it, so the list says who of the staff changed what in the
shop, and when.

## What it does

An entry names the person, what was done and the record, with a link to the record; an entry about a deletion names
the record without a link. Names that are translated (a product's, a status's, a method's) are written in the language
the person works in, or in the site's default one where that language has none. Each entry has the date and, when the log's own settings keep it, the network address.

### What it records

**The records of the shop**, when they are added, saved, deleted, published, unpublished, archived, moved to the trash
or taken out of it:

- products, categories and manufacturers;
- labels, sections and product fields;
- discounts, cart rules and taxes;
- payment methods and shipping methods;
- customer groups;
- places and currencies;
- stock locations.

The save of a product that changed its prices says so: "saved the product ... and changed its prices".

**The orders**: created, edited, or moved from one status to another, with both statuses named.

**The payments, refunds and shipments** that staff add to an order, change or delete, each with its number, its method
and its order. A refund the payment provider reports that staff resolve is recorded too, as already in the books or as
a duplicate or invalid report.

It is the same wherever staff work: a record's own screen, a list's quick edit, a **Batch**, the **Featured** star, or
the REST API.

### What it does not record

- What shoppers do.
- What the shop does by itself: the background work, the console commands and the installation.
- What a payment or a shipping plugin does itself. A plugin writes entries of its own.
- Moving a record in a list's order, and the stock figures. The stock has a record of its own, **Stock Movements**.
- The customers' records. An order is named by its number, never by its customer.

Card disputes, a cart taken over by staff and **Clear everything** write entries of their own, under Alfa Commerce.
Joomla records the saves of the Options.

A record saved twice in one request has one entry.

## When it is used

On every save, delete and change of state by a person signed in to the administrator or to the REST API.

## What you must provide

Two plugins, both under **System** > **Manage** > **Plugins**:

- **Action Log - Alfa Commerce**, installed and enabled with Alfa Commerce;
- **System - User Actions Log**, Joomla's own, which the log needs.

A developer whose plugin writes entries of its own uses `recordActionLog()` (see
[Payment plugins](../plugins/payment-plugins.md) and [Shipping plugins](../plugins/shipment-plugins.md)).

## What happens next

An entry is written once the change is final, so a save that failed leaves none. The entries are rows of Joomla's
`#__action_logs`, under `plg_actionlog_alfa`, and each reads in the language of the administrator who opens the log.
The names in it stand as they were written. Joomla's own export of the log (CSV) holds them too.

The plugin listens to Joomla's save, delete and change of state of the shop's records, and to three events of Alfa
Commerce: [`onAlfaRecordsChanged`](../events/item-and-catalogue-events.md#onalfarecordschanged), the change of a
product's variants, and [`onAlfaOrderActivity`](../events/order-and-cart-events.md#onalfaorderactivity).

## What can go wrong

| What you see | The usual cause |
|---|---|
| No entries of the shop | One of the two plugins above is disabled |
| The link of an earlier entry opens nothing | The record was deleted later |
| A change has no entry | It is one of those the log does not record, above |
