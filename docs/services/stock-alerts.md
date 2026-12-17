---
sidebar_position: 7.5
title: Back-in-stock alerts
description: How a customer asks to be told when a product is back in stock, who can ask, when the e-mail goes out, what the Stock Alerts list shows, and which requests are deleted and when.
---

# Back-in-stock alerts

<AlfaVersion verified="3.0.0" />

A customer who finds a product out of stock can leave an e-mail address, and the shop writes to it once, when the
product can be bought again. This page says where the customer asks, who can ask, when the e-mail goes out, what staff
see, and what is deleted and when.

## What it does

### Where the customer asks

The product page shows the button **Notify me when available** with the add to cart button when all of
these are true:

- the product, or the variant chosen, is out of stock;
- its **Action when out of stock** is **Show notify button**, its own or the shop's (**Options** > **Stock** >
  **Default stock action**);
- a price applies to the visitor;
- the shop sells online (**Options** > **Cart** > **Online sales**).

The button opens a window, **Tell me when it is back**, which says that the shop sends one e-mail when the product can
be bought again. It has:

- **Your e-mail address**, filled in for a customer who is signed in;
- the tick **I agree that the shop keeps my e-mail address to send me this e-mail.**, which is required;
- the site's captcha, when Joomla's **Global Configuration** > **Default Captcha** names one;
- the button **Notify me**.

The answer is **We will let you know.** It is the same when the address had already asked for the same product, so the
window never says whether an address is known to the shop. The shop keeps one waiting request for an address and a
product: a customer who asked as a guest and asks again signed in has the request under the account from then on.

### Who can ask

**Options** > **Stock** > **Who can ask**:

| Choice | What it does |
|---|---|
| **Everyone** | A visitor asks with an e-mail address, signed in or not |
| **Signed-in customers only** | A visitor who is not signed in is asked to sign in, and comes back to the product |

One network address can make 10 requests an hour, and one e-mail address 5 new requests an hour. One e-mail address
can have 20 requests waiting, one for each product or variant.

### When the e-mail goes out

The e-mail goes out when the stock of the product or the variant rises, whatever raises it, and the customer who asked
can buy it: the shop sells online, the product is published and within its dates, the variant is published, the
catalogue shows it to that customer, and a price applies to them at the place they asked from. An account that is
blocked, or not activated yet, gets no e-mail. Each request gets one e-mail. It is sent in the background, so saving
the stock does not wait for it.

The e-mail is written in the language the customer asked in. Its subject is **Available again:** and the product's
name. It holds the link **See the product**, which opens it with the variant chosen, and a second link, **Delete this
request and the e-mail address kept with it**. A reply to it comes to the
[store e-mail](../architecture/order-emails.md#who-it-comes-from-and-where-a-reply-goes).

A product whose stock rose while it could not be bought, such as an unpublished one, is looked at again once a day, and
its waiting requests are sent once it can be bought.

### The Stock Alerts list

**Inventory** > **Stock Alerts** lists the requests:

| Column | What it shows |
|---|---|
| **Product** | The product and, for a variant, which one |
| **E-mail** | The address the e-mail goes to |
| **Customer** | The customer's account, or **Guest** |
| **Language** | The language the request was made in |
| **Asked on**, **Sent on** | When it was asked, and when the e-mail went out |
| **Status** | **Waiting**, **Sent**, or **Not sent**: its e-mail was written and has not gone yet, or could not be sent |

No second e-mail is written for a request that is **Not sent**. The [Background](../architecture/background-work.md)
screen says why its e-mail did not go and sends it again.

The list is filtered by product and by status, and searched by e-mail address, product name or code. **Delete** removes
the requests ticked, after a popup that asks: "Their e-mail addresses go with them, and no e-mail is sent for a request
that waits." The **Logistics** tab of a product says how many requests wait for it ("Waiting: N requests") and
opens the list on them.

The list is shown to staff with the permission **Inventory Movements: View**; deleting needs **Stock Locations: Delete**.

### What is deleted, and when

| What | When |
|---|---|
| A request that was sent | After **Keep sent requests for (days)**, 30 by default (**Options** > **Stock**) |
| A waiting request | It has no expiry: it waits until the product is back |
| A request that was not sent | Once its e-mail has left the **Background** screen too, 30 days after staff settled it there |
| Any request, waiting or sent | When the customer opens the link in the e-mail, when staff delete it from the list, when the product or the variant is deleted, when the customer's account is deleted, and when a privacy removal request of the customer is carried out (see [Privacy](./privacy.md)) |

## When it is used

On each product page whose product or variant is out of stock, and each time a product's stock rises.

## What you must provide

- **Show notify button** as the **Action when out of stock**, for the shop or for the products you choose.
- The background work must run for the e-mails to go out; it runs on the shop's visits, or from a web cron or the
  console (see [Background work](../architecture/background-work.md)).

A site template changes the button and the window by overriding the layouts `cart.notify` and `cart.notify_dialog`, at
`html/layouts/com_alfa/cart/notify.php` and `notify_dialog.php`. The e-mail is the layout `emails.stockalert.default`,
overridden in the default administrator template as the order e-mails are (see
[Overriding from a template](../architecture/order-emails.md#overriding-from-a-template)).

## What happens next

The requests are kept in `#__alfa_stock_alerts`: the product, the variant (0 for a product without variants), the
e-mail address, the account (0 for a guest), the language, the place the page was priced for, and when it was asked
and sent. The network address itself is not kept, only a code made from it (a keyed hash), which counts the requests
of the last hour.

A rise of stock starts the job `stock.alerts`, which writes one task `stock.alert_email` for each waiting request of
that product or variant. The job `stock.alerts_daily` looks again at the products in stock with requests waiting and
deletes the sent requests past their days. The service is `StockAlerts`
(`administrator/src/Service/StockAlert/StockAlerts.php`), and `BuyableUnit` beside it answers whether the customer who
asked can buy the product now.

## What can go wrong

| What you see | The usual cause |
|---|---|
| The button does not show on a product out of stock | Its **Action when out of stock** is not **Show notify button**, no price applies to the visitor, or the shop does not sell online |
| "Requests for this product are closed now" | The product came back in stock, or stopped offering the button, while the window was open |
| A request stays **Waiting** although the product is in stock | The product is unpublished, outside its dates, not shown to that customer, or has no price for them. It is looked at again once a day. |
| A request is **Not sent** | Its e-mail is on the **Background** screen, with the reason |
| The e-mails wait | The background work is not running, or Joomla's **Send Mail** is No. The **Background** screen says which. |

## Not documented yet

- An editor for the e-mail's text in the administrator. There is none: its words are language strings
  (`COM_ALFA_STOCK_ALERT_MAIL_...`), which a language override changes, and its frame is the layout above.
