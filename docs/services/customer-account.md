---
sidebar_position: 4
title: The customer's account
description: "My orders, the order page, a guest's one order, cancelling, documents and ordering again: what each shows, who may open it, the settings, what a template or an extension can change, and what deleting a customer's account forgets and keeps."
---

# The customer's account

<AlfaVersion verified="3.0.0" />

A customer with an account sees their orders in the shop: a list, and a page for each order. From an order's page
they can pay what is still owed, cancel the order where the shop allows it, download its invoices, receipts and credit
notes, and put its products in the cart again. A guest reaches one order, the one an e-mail of theirs names.

The pages read an order through one class, `OrderConfirmation` (`site/src/Service/Order/OrderConfirmation.php`), the
same class the order completed page reads. They print the order through one layout, so a template override changes
the order completed page and the account's order page together.

## The pages

| Page | Address | Who opens it |
|---|---|---|
| My orders | The menu item type **My orders** (`index.php?option=com_alfa&view=orders`) | The customer logged in. A visitor who is not is sent to log in and comes back. |
| The order's page | `index.php?option=com_alfa&view=order&id=<id>`, under My orders in the address (`/my-orders/123`) | The order's customer, logged in. A visitor who is not is sent to log in and comes back; anyone else, and an order in the trash, get "Order not available" with status 404. |
| The order completed page | `index.php?option=com_alfa&view=cart&layout=default_order_completed&id=<id>&key=<key>` | A guest's order by its key alone; an account's order by its key and its customer logged in. This is the one page a guest reaches. |

An order belongs to a customer by its account (`id_user`) alone, never by an e-mail address or a name. A guest's
orders under the same e-mail address are not in that customer's list.

The setup checklist's **Customer pages** row creates My orders with the account page and, while Joomla accepts sign-ups,
the sign-up page, in every language of the site.

### My orders

Each row is one order, newest first: its number (a link to its page), the date, the status and the total in the
order's own currency. The page shows the site's list limit of orders at a time, with Joomla's page links below.

### The order's page

From top to bottom:

- **Order #n**;
- the facts: the date, the status, the shipping and payment methods, and whether it is paid (Paid, Partly paid, Awaiting
  payment, Refunded);
- **Pay now**, while the order still owes money and may be paid again (see [Payments and
  shipments](./payments-and-shipments.md));
- the payment method's own block, asked of the payment plugin the order recorded;
- **Tracking**: each parcel that has a tracking number and is not cancelled or returned, with its carrier (the
  carrier's name, else the shipping method's);
- **Documents**: the order's invoices, receipts and credit notes (see [Documents](#documents));
- the products, each with what the customer chose on it (see
  [What the customer chose on a line](./orders.md#what-the-customer-chose-on-a-line)), the totals and the addresses;
  when the order's shipping is charged at several tax rates, the totals
  show under the shipping row the shipping's tax at each rate ("Shipping tax 6% on 0.83" and its tax, see
  [A parcel's shipping tax](./payments-and-shipments.md#a-parcels-shipping-tax));
- **Cancel order**, where the shop allows it (see [Cancelling](#cancelling)), **Order again** while the shop sells
  online, **Print** and **My orders**.

Print opens the same address with `tmpl=component&print=1`, which shows the order alone and opens the print dialog.

### A guest's one order

A guest reaches their order on the order completed page's address, which carries the order's key. The order e-mails
the customer receives link to it (**View your order**): for a guest's order the keyed address, for an account's order
the order's page in the account, with no key. The keyed page shows the same order block as the account's page. It
never offers Cancel order. It offers **See it in your account**, and Order again while the shop sells online, to the
order's customer when they are logged in.

### What the page says of the e-mail

The order completed page says where the order's confirmation e-mail is:

| The e-mail | What the customer reads |
|---|---|
| waits to be sent | "A confirmation will be sent to anna@example.com shortly." |
| went | "A confirmation has been sent to anna@example.com.", with the address it went to |
| is not sent, or could not be sent: the order's status does not tell the customer, Joomla's mail is switched off, the mail server refused it, or its outcome is not known | Nothing |

The sentence on the links of the order's downloads, there and on the order's page in the account, follows the same rule.
How the e-mail is sent is on [Order e-mails](../architecture/order-emails.md#nobody-waits-for-the-mail-server).

### In another language

The links the order e-mails carry, **View your order**, **Pay now** and the download links, name the order's language,
so they open the page under the menu item of the language the order was placed in, whoever sends the e-mail (see
[Order e-mails](../architecture/order-emails.md#the-language-of-an-e-mail)). On a multilingual site Joomla's language
switcher keeps the customer on the page: **My orders** and an order's page open in the other language under that
language's menu item, as the account's addresses, the cart and the registration do. On the order completed page the
switch opens the cart in the other language: the order's key never leaves the customer's own address.

### Neither stored nor indexed

Every answer of these pages is the visitor's own. Each one asks Joomla's page cache not to store it
(`PageCache::excludeResponse()`), is sent with Joomla's `no-store`, and carries `noindex, nofollow` (the `X-Robots-Tag`
header and the robots meta). System - Alfa Commerce Sync also never serves a stored page for them. See [Caches and the
page cache](../architecture/caches.md).

## The name of a status

Customers read a status by its **customer-facing name**, which the status form takes for each language. The field is
optional: where it is empty in a language, customers read the status's internal name in that language; a language
that has neither reads the site's default language the same way. The internal name stays the administration's.

One method gives that name, wherever a customer reads it (My orders, the order pages, the e-mails' `{status_customer}`):

```php
use Alfa\Component\Alfa\Administrator\Helper\OrderStatusHelper;

$name = OrderStatusHelper::customerName(statusId: $statusId);              // the request's language
$name = OrderStatusHelper::customerName(statusId: $statusId, langTag: 'el-GR');
```

## Cancelling

A customer cancels an order from its page only where the shop has set two things, both on its order statuses (**Order
Statuses**, open a status):

1. **Customer cancel status**, a role on the status's **Roles** tab: the status a cancelled order moves to. Only a
   cancellation status can have it: the switch shows while **Cancellation status** is **Yes**, and a save that would
   leave the role on a status that is not a cancellation status is refused ("Only a cancellation status can have the
   Customer cancel status role. Keep Cancellation status on Yes, or turn Customer cancel status off first: it shows
   while Cancellation status is Yes."). One status at most has the role: turning it on takes it from the status that
   had it. The order statuses list marks its holder with the badge **Customer cancel** in the **Role** column.
2. **Customers may cancel** on each order status in which a customer may cancel (the status's **Order Status** tab).

Neither is ever inferred from a name or another setting, and there is no setting for either in the Options. The role is
optional: its holder may give it up, be unpublished or be deleted, and then no status can take a cancel and customers
cannot cancel. So the rule that a role keeps a last holder, which holds for **Initial status**, **Cancellation status**
and **Completed status**, does not hold for this one. A new installation, and Clear everything, give the role to the
Cancelled status and let customers cancel Pending orders. A shop that was updated starts with neither: nobody can cancel
until the shop sets them. The setup checklist has an optional row for each, **Customer cancel: the status a cancelled
order moves to** and **Customer cancel: the statuses that allow it**, each linking to Order Statuses. The REST API reads
and writes the role as `is_customer_cancel` (see [Orders](../api/orders.md)).

The cancel is refused while a payment of the order is still open at a payment provider (a gateway's payment or
authorisation pending or held), until it settles or fails. It is refused as well when the order is no longer in the
status the customer saw (someone changed it meanwhile).

What happens is the order's ordinary status change to the status that holds the role (`Transition`), attributed to the
customer, with "Cancelled by the customer" in its history: that status decides the stock, the customer's e-mail and
the staff e-mail to its recipients, as for any order moved to it. Staff also get a notification. Nothing is refunded
by the cancel: refund what was paid from the order. No parcel is cancelled and no carrier is asked either: when a
carrier may still hold a parcel of the order, the notification names it with its status and its tracking number (see
[To cancel an order](./orders.md#to-cancel-an-order)).

`CustomerCancel` (`site/src/Service/Order/CustomerCancel.php`) holds the rule:

| Method | Returns |
|---|---|
| `verdict(int $orderId, int $customerId): string` | Whether the customer may cancel the order now: `OPEN`, or why not (`NOT_AVAILABLE`, `OFF`, `NOT_ALLOWED`, `HELD`) |
| `cancel(int $orderId, int $customerId, int $shownStatusId): string` | `CANCELLED`, or why not (the above, `SUPERSEDED`, `BUSY`, `REFUSED`). Everything is asked again under the order's row lock. |
| `target(): ?int`, `allowedIn(int $statusId): bool`, `sentence(string $verdict): string` | The status that holds the Customer cancel status role, while it is published and a cancellation status (`null` otherwise, and then the verdict is `OFF`); whether a status allows the cancel; the customer's sentence |

The page posts the task `order.cancel` with the form's token; a guest cannot cancel.

## Documents

The order block lists the order's **invoices and receipts** (the sales types) and its **credit notes** (the credit
types), each as a link to its PDF. Only the current version of a document is listed: one that another document replaced
is not. A voided document is listed and marked **Voided**. A delivery note is never listed.

Each link carries a token of its own, `DocumentToken::for($documentId, $secureKey)`: an HMAC of the document's id keyed
with the order's secret, so the page never shows the secret and a link opens that one document. The download (the task
`order.document`) follows the rule of the order's page: a guest's order opens for the token alone; an account's order
for the token and its customer logged in; never an order in the trash. The PDF is sent inline and never stored. When
the PDF cannot be made now, the customer is sent back with a sentence and the reason goes to the documents log.

`OrderDocuments` (`site/src/Service/Order/OrderDocuments.php`) holds the rule: `of(object $order): array` lists them,
`open(int $documentId, string $token, int $viewerId): array` decides a download.

## Order again

**Order again** puts the order's products in the customer's cart through the cart's own add, at today's prices and
availability, never the order's. Each line is added on its own:

| The line | What happens |
|---|---|
| Its product is for sale, its options are still offered | Added with the same options |
| The stock holds fewer than the order had | Added with what is available; the message says "2 of 3 added" |
| Its product is no longer for sale to this customer | Not added: "no longer available" |
| Its price was set by the shop for that order (a price staff gave the line) | Not added: ask the shop |
| It was made to the customer's own choices (a field that took an upload or a design) | Not added: choose them again on the product's page |
| One of its options is no longer offered | Not added |
| The cart refuses it | Not added |

Every line that was not added whole is named in the message. The customer then lands on the cart when anything was
added, else on the order's page. The task is `order.reorder`, a POST with the form's token from the order's customer
logged in.

In code, `Reorder::order(int $orderId): array` does it for the visitor's own cart and returns each line's outcome;
`Reorder::sentences()` words them. Whose order it is, the caller asks first. It adds through
`CartService::addCommand()` (see [Cart and checkout](./cart-and-checkout.md#cartservice)).

## When a customer's account is deleted

A customer's account is a Joomla user. When it is deleted, from Joomla's **Users** screen or over Joomla's REST route
`DELETE v1/users/:id`, the plugin **System - Alfa Commerce Sync** hands the account to one path,
`AccountDeletion::forget()` (`administrator/src/Service/Customer/AccountDeletion.php`). It forgets the customer's own
data and keeps what the shop's books need, in one transaction. A removal request of Joomla's privacy tools takes the
same path (see [Privacy](./privacy.md)); it leaves the account in place, which Joomla empties of its name and address.

**What goes:**

- the customer's row (`#__alfa_users`), the one `v1/alfa/users` reads;
- the saved addresses, except those an order names;
- the carts, with their lines;
- the [back-in-stock requests](./stock-alerts.md), those made with the customer's e-mail address without an account
  included;
- the cart left at the checkout without an account with the customer's e-mail address, and the details typed there;
- the stored payment details (`#__alfa_payment_references`), what a payment plugin keeps to charge a saved card or a
  mandate later: the account's, active and revoked, and those stored with an order placed without an account with the
  customer's e-mail address. The shop can charge nothing with them any more. The payment provider is not told: what it
  keeps stays with it;
- the record of the one-time action keys the account has used (`#__alfa_action_once`), and the keys its REST API
  writes were made with (`#__alfa_api_keys`);
- the account's place among the staff who receive an order status's e-mail (`#__alfa_orderstatus_recipients`);
- the account's open edit locks: a record it had open for editing is released, as by a list's **Unlock**, so other staff
  can edit it.

**What stays:**

- **The orders.** Each keeps its customer as it recorded them, the name and the e-mail address. Its link to the
  account, `id_user`, is cleared, so it reads as the order of a deleted account and can never point at another
  account.
- **An address an order names.** It stays as that order's record and is no longer the customer's.
- **The credit account and its entries**, under the same number, the deleted user's id, with its balance. The account
  keeps the holder's name and e-mail address as the Joomla account held them, and when the account was deleted (UTC).
  It takes no new entry: the ledger refuses every entry on it, whatever asks for it. Its customer row is gone, and
  with it the Credit tab with **Add credit** and **Deduct credit**. **Pay from credit** on one of its orders says "The
  customer's account was deleted; its credit account is kept for the books and takes no new entries.", and a credit
  note on one of its orders cannot be paid into the customer's credit: the issue refuses it with the same reason,
  "Customer credit cannot receive this note: the customer's account was deleted; its credit account is kept for the
  books and takes no new entries." On the order screen, the credit movements of such an account read "Credit account
  of Maria Papadopoulou (maria@example.com), whose account was deleted: it is kept for the books with a balance of
  25,00 € and takes no new entries.", marked **Account deleted**. Over the REST API it reads at
  `GET v1/alfa/credit-accounts/:id`, `:id` being the deleted user's id (see
  [A customer's credit](../api/customers-and-configuration.md#a-customers-credit)). A credit account whose holder was
  deleted before the account could keep these reads as a deleted account's too, with no name and no e-mail address.
- **The rules, methods and price rows that name the account.** They keep naming it as staff set them, so they reach
  nobody, and a warning in the bell names the rules and counts the price rows (see
  [Notifications](./notifications.md)).
- **Who acted in the shop's own records**, when the account was a member of staff: who made or last changed a record,
  issued or voided a document, or recorded a payment stays as the account's number. Such a record is still saved and
  changed, in the administrator and over the REST API.

When a statement of the transaction fails, nothing of it is changed, and the failure is written in the plugin's log,
`alfa_sync.php` in Joomla's log folder. The Joomla account is deleted all the same: Joomla asks no extension before it
deletes one.

## Templates

| Override | Changes |
|---|---|
| `html/com_alfa/orders/default.php` | My orders. Its stylesheet is `media/com_alfa/css/site/orders.css` (asset `com_alfa.orders`). |
| `html/com_alfa/order/default.php` | The account's order page |
| `html/layouts/com_alfa/order/detail.php` | The order block, on the account's order page and on the order completed page |
| `html/layouts/com_alfa/order/reorder.php` | The Order again form, on both pages |

The order pages share the order completed page's stylesheet, `media/com_alfa/css/site/order-completed.css`.
