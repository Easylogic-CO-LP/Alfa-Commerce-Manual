---
sidebar_position: 4.5
title: Privacy
description: What the shop keeps about a customer, what an export request of Joomla's privacy tools gives, what a removal request deletes, what stays and why, and how a customer without an account confirms a request.
---

# Privacy

<AlfaVersion verified="3.0.0" />

Joomla has tools for the requests a person may make about the data a site keeps: to be given a copy of it, or to have
it removed. The plugin **Privacy - Alfa Commerce** answers them for the shop. This page says what the shop keeps about
a customer, what each request gives or deletes, and what stays.

## What it does

### The requests

A request is made and worked in Joomla: **Users** > **Privacy** > **Requests**. There are two kinds:

- an **export** request gives the person a file with everything the site keeps about them;
- a **removal** request deletes what the site keeps about them, except what it must keep.

Joomla carries a request out only once the person confirmed it. Joomla writes to the e-mail address of the request, and
the person confirms it while signed in to an account with that address. So a customer who bought without an account
makes an account with the same e-mail address first, and confirms the request with it. That is why the shop can also
give, or delete, what was done with the same address without an account: the address is proven.

**Users** > **Privacy** > **Capabilities** lists, under **Alfa Commerce**, what the shop keeps, what an export gives,
what a removal deletes and what stays.

### What the shop keeps

| About | What is kept |
|---|---|
| A customer with an account | The customer's record and store credit, the saved addresses, the stored payment details, the carts, the orders and the back-in-stock requests |
| Stored payment details | What a payment plugin keeps to charge a saved card or a mandate later: the name it shows, such as the last digits of a card, the dates, and the payment provider's reference |
| An order | The customer's name, e-mail address, network (IP) address and note, the delivery and invoice details, the products bought, the payments, the shipments and the documents; for a product with files, the network address and the browser of the last download too. A customer who buys without an account is kept on the order alone. The order keeps the network address only when the customer placed it: one made by staff, by a subscription's renewal or by another system over the REST API has none. |
| A cart | The products and what was chosen on each, and the details typed at the checkout |
| A back-in-stock request | The e-mail address, the product, the language and the place the product page was priced for |

### What an export gives

The export gives all of the above, each kind of record in a part of its own:

- the customer's record;
- the saved addresses, and the details typed at a checkout;
- the orders with their amounts, and their lines with what was chosen on each;
- the payments, the shipments, the documents and the downloads of the orders;
- the stored payment details: the name each shows, whether it is active or revoked, and its dates. The payment
  provider's reference, what a charge is made with, is never given;
- the entries of the store credit;
- the carts and their lines;
- the back-in-stock requests.

It holds what belongs to the account, and what was done with the same e-mail address without an account: the orders,
the back-in-stock requests, and a cart left at the checkout with the details typed there.

Left out: the staff's notes, the payment providers' references and security keys. What another extension keeps about
the customer is given by that extension.

### What a removal deletes

| What | Note |
|---|---|
| The customer's record | |
| The saved addresses | Except an address an order names |
| The stored payment details | Active and revoked, also those stored with an order placed without an account with the same e-mail address. The shop can charge nothing with them any more. The payment provider is not told: what it keeps stays with it. |
| The carts, with their lines | |
| The details typed at a checkout that was not finished | Also those typed without an account with the same e-mail address |
| The back-in-stock requests | Waiting and sent |

Joomla itself keeps the account, blocked, and replaces its name and its e-mail address with others that name nobody.
The deletion of a customer's account deletes the same things (see
[When a customer's account is deleted](./customer-account.md#when-a-customers-account-is-deleted)).

### What stays after a removal

The shop must keep its books, so these stay:

- the orders, with the customer's name, e-mail address, network address and addresses;
- their payments, shipments and documents;
- the entries of the store credit, with the name and the e-mail address of their holder.

They are no longer linked to the account. Prices, discounts and methods that staff set for one account keep the
account's number until staff change them.

### What is deleted without a request

| What | When |
|---|---|
| A cart with products | After 90 days in which nobody touched it |
| An empty cart | After 7 days |
| The details a visitor without an account typed at the checkout | With their cart, unless an order, another cart or an account uses them |
| A back-in-stock request that was sent | After **Keep sent requests for (days)** (see [Back-in-stock alerts](./stock-alerts.md)) |
| A back-in-stock request whose e-mail could not be sent | Once that e-mail has left the **Background** screen too |

## When it is used

When a confirmed request is carried out in **Users** > **Privacy** > **Requests**, and when the **Capabilities** page
is opened.

## What you must provide

The plugin **Privacy - Alfa Commerce** (**System** > **Manage** > **Plugins**, in the group `privacy`) is installed
and enabled with Alfa Commerce. Joomla's own privacy tools must be set up for its e-mails to go out.

An extension that keeps data about a customer answers for it with a privacy plugin of its own, on Joomla's events
`onPrivacyCollectAdminCapabilities`, `onPrivacyExportRequest` and `onPrivacyRemoveData`.

## What happens next

The export's parts are named `alfa_customer`, `alfa_addresses`, `alfa_orders`, `alfa_order_lines`,
`alfa_order_payments`, `alfa_order_shipments`, `alfa_order_documents`, `alfa_order_downloads`, `alfa_stored_payments`,
`alfa_store_credit`, `alfa_carts`, `alfa_cart_lines` and `alfa_stock_alerts`. The class `CustomerData`
(`administrator/src/Service/Customer/CustomerData.php`) reads them, and names every column it gives, so a column added
to a table is never given by itself. Dates are in UTC, and an amount stands beside its currency.

A removal runs `AccountDeletion::forget()` (`administrator/src/Service/Customer/AccountDeletion.php`), the one path
the deletion of an account takes too, in one transaction: when something of it fails, nothing is deleted.

The details typed without an account are deleted by `UnusedGuestDetails`
(`administrator/src/Service/Customer/UnusedGuestDetails.php`), with their cart, with their order, or by the daily job
`cart.retention` when they were left behind.

## What can go wrong

| What you see | The usual cause |
|---|---|
| The request waits and cannot be carried out | The person has not confirmed it, or the time Joomla gives to confirm it has passed |
| A customer without an account cannot confirm a request | The confirmation needs an account with the same e-mail address |
| The export has nothing of the shop | The plugin **Privacy - Alfa Commerce** is disabled, or the shop keeps nothing under that account and address |
| "Alfa Commerce is being maintained (Clear everything), so the customer's data cannot be read or deleted now." | **Clear everything** runs. The request is carried out again when it has ended. |
| An order still names the customer after a removal | Orders stay, as above |
| The payment provider still has the customer's card after a removal | The shop deletes what it keeps and does not write to the provider, which keeps its own |
