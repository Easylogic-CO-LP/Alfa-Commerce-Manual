---
sidebar_position: 6
title: Outgoing notifications
description: "How the shop tells another system of its changes: webhooks, the signed request and its body, what a receiver can count on, retries, the changes given up, and the recipe for an integrator that keeps a copy of the catalogue and the orders."
---

# Outgoing notifications

<AlfaVersion verified="3.0.0" />

The REST API answers a program that asks. Outgoing notifications go the other way: the shop tells another system
of its changes as they happen, so that system does not have to read the whole catalogue again and again.

The shop tells of five kinds of change, called **topics**:

| Topic | Told when |
|---|---|
| `stock` | The quantity a unit has for sale moves: a sale, a cancellation, a return, an adjustment, a stock correction |
| `price` | The selling price of a unit moves: a price written, a sale price or a discount saved, a price period that begins |
| `order.created` | An order is placed: in the shop, in the administrator, or over the API |
| `order.status` | An order's status changes |
| `order.dispute` | A card dispute of the order is recorded, moves or changes ([Card disputes](../services/disputes.md)) |

A **unit** is what has its own stock and price: a product without combinations, or one combination of a product.

There are two kinds of receiver, called **consumers**:

- a **webhook**: an https address of the other system, to which the shop posts the changes as signed JSON. Staff set
  it up on the Webhooks screen. This page is mostly about webhooks.
- a **plugin consumer**: an Alfa Commerce plugin that tells its own system through that system's own API, with the
  credentials it keeps in its settings. See [Telling through a plugin](#telling-through-a-plugin).

## Set up a webhook

1. In the administrator, open **Alfa Commerce**, **Webhooks** (under System in the menu), and press **New**.
2. On the **General** tab give it a **Name** staff will recognise, the **Address** of the receiving system (https
   only), its **Status** (**Enabled** or **Paused**) and its **Changes per request** (below). On the **Topics** tab
   tick the topics it is told of; each says when it is told.
3. Save. The shop makes the webhook's **Signing secret** (64 hexadecimal digits) and shows it once, in the message
   above the screen. Copy it and give it to the receiving system at once: it is never shown again, and no screen, list
   or read of the API returns it.
4. Press **Send test** on the webhook's row in the Webhooks list. The shop posts one change of topic `ping`, signed like
   every request, and says what the receiving system answered: "The test was taken" with a 2xx, otherwise "The test was
   not taken" with the status and the start of the answer, or why nothing could be sent. Whatever stops a test is said
   that way and written to the log `com_alfa.outbound`.

The webhook's screen has four tabs: **General** (the fields above, a note on how changes are sent and retried, and the
last request with its answer and how many milliseconds it took), **Topics**, **Security** (the secret, below) and, once
the webhook is saved, **Deliveries**: each change the shop owed this address, newest first, with its status, what the
address answered, its tries, when it was last sent and how long that took, and, folded, **What was sent**. A change
given up, or one waiting out its wait, has **Try again now** for staff with the permission **Use Maintenance Tools**.
The tab's link "Every delivery of this webhook, with the
actions on what was given up" opens the **Outgoing notifications** screen narrowed to this webhook (see
[Retries and changes given up](#retries-and-changes-given-up)).

**Changes per request** is the most changes one request carries, 1 to 100, and 100 when the webhook is made. A request
also stays at or under 262,144 bytes (256 KB): the changes past that go in the next request, at once.

The address must be https and its host must resolve to public addresses only: an address inside the shop's own network
(loopback, private, link-local, unique-local, shared address space or reserved) is refused when it is saved and again
before every request, and so is an IPv6 address that carries an IPv4 address, whatever it carries (IPv4-mapped,
IPv4-compatible, IPv4-translated, NAT64 `64:ff9b::/96` and `64:ff9b:1::/48`, 6to4 and Teredo). One is passed over
instead. On a server whose network adds an IPv6 translation of every IPv4 address to a host's name (DNS64 with NAT64),
the `64:ff9b::/96` translation of an address the name has itself is left out, and that IPv4 address is the one checked
and connected to, so a server with no IPv4 route cannot reach such a receiver. The shop connects to the address it
checked and to no other, through no proxy, whatever proxy the server's environment names. A redirect is never followed
(see [Answer the request](#answer-the-request)).

A webhook is **Enabled** or **Paused**. A paused webhook is told nothing new, and what was waiting for it is kept
and sent when it is enabled again. A save that drops a topic discards the changes still waiting for that topic, each
with the reason "The consumer no longer takes this topic".

Who may do what is set in **Options**, **Permissions**, **Webhooks**: View, Create, Edit (which covers the test and a
new secret), Change State and Delete. Deleting a webhook deletes every change still waiting for it, and the popup of the
list's **Delete** says so first.

### The secret

Every request is signed with the webhook's secret (see [Check the signature](#check-the-signature)). The shop keeps it
sealed with the site's own secret (the secret of the Global Configuration, in `configuration.php`) and opens it only to
sign a request: a copy of the database alone holds no secret a receiver trusts. Sealing needs PHP's sodium extension,
and a site with a secret of its own; without either, a webhook's save that makes a secret is refused and nothing is
sent, the reason saying which. Installing the package seals any secret still kept as it was made.

A site whose own secret changes (a copy of the shop moved under another configuration) cannot open the secrets it
kept: its webhooks send nothing, the reason says so on the Outgoing notifications screen ("press New secret and give
the new one to the receiving system"), and staff press **New secret** on each webhook and give the new secret to its
receiver.

### Replacing a secret

On the webhook's **Security** tab, choose under **When the new secret is made** what becomes of the old secret, then
press **New secret**. The webhook is saved, the new secret is shown once in the message after the save, and that
message also says what was chosen and until when:

- **Keep the old secret signing for 24 hours (a planned change; the receiver keeps working while it is updated)**, the
  default. For the next 24 hours every request is signed with both, the new one first. Give the receiving system the
  new secret within that time: whichever of the two it holds, it takes every request. The Security tab says until when
  the previous secret signs. Pressing New secret again within the 24 hours keeps the two newest: the secret that was
  current signs for 24 hours from then, and the older one stops at once. An old secret the site can no longer open is
  never kept signing.
- **Stop the old secret now (it may have leaked)**. From the next request only the new secret signs, and so does no
  secret still signing from an earlier planned change. The receiving system refuses the requests until it has the new
  secret (with 401 or 403), and they are sent again on their retries: the six retries come over at least 29 hours (the
  waits add up to 32 hours and 36 minutes, each spread by up to a tenth either way), so none is lost if it gets the new
  secret within that time.

While an old secret still signs, **Stop the old secret now** under it on the Security tab stops it at once, without
making another secret: for a planned change that turns out to be a leak.

Over the REST API, webhooks are a resource of their own (`v1/alfa/webhooks`, under the Webhooks screen's
permissions), with what the screen's buttons do: **New secret**, **Stop the old secret now**, **Send test**, and a
webhook's deliveries with **Try again now**, **Retry** and **Discard**. The answer of a create, and of a new secret,
carries the secret, that one time; no read returns it. See [Webhooks over the REST API](#webhooks-over-the-rest-api).

## The request

Changes are sent in the background by the shop's task runner (see
[Background work](../architecture/background-work.md)), never by the save that made the change, so a slow or absent
receiver never holds that save up. One request carries the oldest changes due, at most the webhook's **Changes per
request**, and its body stays at or under 262,144 bytes: the change that would take it past that bound waits for the
next request, which goes at once. A single change is sent whatever its size.

```http
POST /their/hook HTTP/1.1
Content-Type: application/json
User-Agent: AlfaCommerce-Webhook
X-Alfa-Delivery: 8812-8814
X-Alfa-Signature: t=1795096931,v1=5f2b...e9

{
  "version": 1,
  "shop": "https://your-shop.example/",
  "sent_at": "2026-11-19T14:02:11Z",
  "changes": [
    {"id": 8812, "topic": "stock", "occurred_at": "2026-11-19T14:01:58.120000Z",
     "item_id": 600, "combination_id": 0, "sku": "SMX-BLK-128", "available_quantity": "8"},
    {"id": 8813, "topic": "price", "occurred_at": "2026-11-19T14:01:59.004000Z",
     "item_id": 600, "combination_id": 0, "sku": "SMX-BLK-128",
     "price": {"net": "200.00", "gross": "248.00", "currency": "EUR"},
     "prices_state": "4f0c9a1e5d2b7c90a1b2c3d4e5f60718"},
    {"id": 8814, "topic": "order.status", "occurred_at": "2026-11-19T14:02:03.511000Z",
     "order_id": 30899, "from_status_id": 1, "to_status_id": 3}
  ]
}
```

`version` is the version of this body. It changes only when a change would make a receiver written for the version
before read the body wrongly: a field removed, renamed or given another meaning. A field added keeps the version, so a
receiver ignores the fields it does not know. A receiver that meets a version it was not written for refuses the
request with a 4xx the shop gives up at once (400 or 422, for example; see
[Answer the request](#answer-the-request)), and staff see the answer.

`X-Alfa-Delivery` names the first and the last change of the request; a test sent from the Webhooks screen carries
`test` there, and one change of topic `ping` with the id 0. `X-Alfa-Signature` is described in
[Check the signature](#check-the-signature).

### What each change holds

Every change has `id`, `topic` and `occurred_at` (when the change was made, UTC; for a stock or price change, the
first of the unit's changes it stands for). `id` is unique to the change.

| Topic | Fields |
|---|---|
| `stock` | `item_id`, `combination_id` (0 for a product without combinations), `sku`, `available_quantity`: the quantity for sale, as exact decimal text. `sku` and `available_quantity` are null when the unit no longer exists. |
| `price` | `item_id`, `combination_id`, `sku`, `price`: `net` (without tax), `gross` (with tax) and `currency` (its ISO code), at the currency's decimal places, or null when no price applies to the unit; and `prices_state`, the state of the unit's own price rows (see [Two systems that both write prices](#two-systems-that-both-write-prices)) |
| `order.created` | `order_id`, `status_id`: the status the order opened in, recorded with the change (null when none was recorded with it) |
| `order.status` | `order_id`, `from_status_id`, `to_status_id` |
| `order.dispute` | `order_id`, `dispute`: `id`, `state` (the state the change moved it to), and as they stand when the request leaves `outcome` (the bank's last decision: `won`, `lost` or null), `amount` (in the order's currency, decimal text, null while unknown), `currency`, `decided_at`. An ERP learns here that an order is owed again after a loss. |

The price is the one a guest sees: the shop's default currency, no place, the user groups of a visitor who is not
logged in, at the quantity the product opens with, as the storefront's catalogue prices it.

The body carries ids and figures only: a system that needs more of an order (its lines, its parcels with their
shipping tax per rate, its documents) reads it with `GET v1/alfa/orders/:id` (see [Orders](./orders.md)).

## What a receiver can count on

- **At least once.** A change is sent until the receiver answers 2xx for the request that carries it. When the answer
  is lost (a timeout after the receiver stored the request, a dropped connection), the change is sent again under the
  same `id`. The receiver keeps the ids it has stored and drops an order change whose id it has seen.
- **Apply the value sent.** A stock or price change carries the unit's figure as it stands when the request leaves,
  not when the change was made: a change sent again carries the newest figure, so the receiver applies it each time it
  comes, even under an id it has seen.
- **The order of an order's changes.** The changes of one order arrive in the order they happened: a later change of
  an order waits until the earlier one is taken or given up. Changes of different orders, and stock and price changes,
  may arrive in any order between them; a receiver orders by `occurred_at` when it needs to.
- **Merged units.** One change waits per unit and topic: a unit whose stock or price moves several times before the
  next request is told once, with the figure it has then. A busy product is one change, not hundreds. Order changes are
  never merged: every status move is told. A change of a unit made while its waiting change is being sent waits as a
  change of its own, and is told with the newer figure.
- **Nothing undone is told.** A change is written in the same database transaction as the change itself. A change that
  is undone (an order that fails at checkout, a save that is refused) is never told.
- **Gaps are healed by a read.** A change given up and discarded is not sent again by itself. A receiver that keeps a
  copy reads what changed since its last sure point (see [The integrator's recipe](#the-integrators-recipe)).

## Check the signature

Every request is signed with the webhook's secret. `X-Alfa-Signature` holds `t`, the moment the request was signed
in Unix seconds, and one `v1` for each secret that signs: the HMAC-SHA256, in hexadecimal, of that moment, a full stop
and the body exactly as sent, keyed with the secret. One secret signs, so there is one `v1`, except while a secret is
being replaced: during the 24 hours a replaced secret keeps signing (see [Replacing a secret](#replacing-a-secret)),
the header carries two, the new one first:

```http
X-Alfa-Signature: t=1795096931,v1=5f2b...e9,v1=a07c...31
```

The receiving system:

1. reads the body as received, before any parsing;
2. computes the HMAC over `t`, a full stop and that body, with the secret it holds;
3. compares it, in constant time, with every `v1` of the header, and accepts the request when any one is equal;
4. refuses a `t` more than 300 seconds away from its own clock, so a captured request cannot be sent again later.

In PHP, the check the shop itself holds as the reference (`WebhookSignature::verify()`):

```php
function alfaSignatureValid(string $secret, string $header, string $body, int $now): bool
{
    if (preg_match('/^t=(\d{1,12})((?:,v1=[0-9a-f]{64}){1,4})$/D', trim($header), $m) !== 1) {
        return false;
    }

    $timestamp = (int) $m[1];

    if (abs($now - $timestamp) > 300) {
        return false;
    }

    $expected = hash_hmac('sha256', $timestamp . '.' . $body, $secret);
    $valid = false;

    // Every v1 is compared, so the time taken does not say which one matched.
    foreach (explode(',v1=', substr($m[2], 4)) as $signature) {
        $valid = hash_equals($expected, $signature) || $valid;
    }

    return $valid;
}

$body = file_get_contents('php://input');

if (!alfaSignatureValid(getenv('ALFA_WEBHOOK_SECRET'), $_SERVER['HTTP_X_ALFA_SIGNATURE'] ?? '', $body, time())) {
    http_response_code(401);
    exit;
}
```

A request answered 401 is sent again later, as the next section says: a receiver whose secret was just replaced takes
the changes once it holds the secret that signs them.

## Answer the request

| The receiver answers | The shop |
|---|---|
| Any 2xx | Takes every change of the request as told |
| No answer within 15 seconds (5 to connect), a broken connection, 401, 403, 408, 425, 429 or any 5xx | Sends the changes again later. A 401 or 403 is most often a secret being replaced or a passing access problem, which the next try may no longer meet |
| A redirect (3xx) | Never follows it and does not send the changes again blindly: the address is wrong, and the next try would meet the same answer. The changes stay waiting, with no attempt counted, and the webhook is marked with the status and the `Location` the answer named, which staff see on the webhook's General tab, on the Outgoing notifications screen (with the badge **Address fault**) and in a notice. Nothing more is sent to it until staff save the webhook (with its right address) or a test sent to it is taken; then everything that waited goes |
| 413 (too large) | Sends the same changes again at once, in requests of half as many, and lowers the webhook's **Changes per request** to that half for good (staff raise it again on its screen). A single change answered 413 is given up |
| Any other 4xx (404, a wrong address, among them) | Gives the changes up at once, and keeps the status and the first 255 bytes of the answer for staff |

Answer 2xx as soon as the request is stored, and do the work afterwards. A request answered 2xx is never sent again.

An address the shop refuses when it is about to send (its host resolves, at that moment, to an address that is not
public), and a secret it cannot open, send nothing: the changes are tried again on the same waits, the reason kept for
staff.

## Retries and changes given up

A change that was not taken is sent again after about 1 minute, then 5 minutes, 30 minutes, 2 hours, 6 hours and 24
hours: each wait is spread by up to a tenth either way, so the receivers a passing fault met together do not all come
back at the same second. A `Retry-After` header, in seconds or as an HTTP date (the IMF fixed date, the RFC 850 date or
the asctime date, in GMT), that asks for longer than the next wait is the wait itself, up to 24 hours. When the sixth
retry fails too, the change is **given up**: it is not sent again by itself, and staff are told by a notice naming the
consumer and how many changes it was not told.

Staff work with the changes on the **Outgoing notifications** screen. It opens from the Webhooks list's toolbar, from
the Background screen's toolbar and its delivery job's row, from Tools, its Background tab, and from a webhook's
Deliveries tab, and it needs the Alfa Commerce permission **Use Maintenance Tools**. It shows a card of who is told,
then the list of every change owed or delivered.

On the card, each consumer shows what waits for it, what was given up, its last delivery with its answer and how long
the last request or test took, and, for a webhook whose address answered a redirect, the badge **Address fault** with
the status and the `Location`:

- **Retry** puts the consumer's changes given up back in the queue, as new, the oldest first and at most 500 at a time;
  the message says how many it put back, how many it discarded as overtaken, and whether more remain (press Retry
  again for the next ones). A stock or price change whose unit has a newer change waiting is covered by that one and is
  discarded instead, and an order's change is discarded when a later change of the same order was delivered since, so
  an older state never arrives after a newer one.
- **Discard** leaves them unsent; they stop being counted.
- **Pause** and **Resume** stop and restart a consumer, as the webhook's status does.

In the list, each change shows when it was last sent, how long the request took, what the receiver answered and,
folded, **What was sent**: the change exactly as it was told. **Try again now** on one change puts a change given up
back in the queue (or discards it as overtaken, by the same rules as Retry), or makes a change that waits out its wait
due at the next delivery, with the later changes of its order that wait with it.

The changes given up are the queue's own record of what failed, change by change. A failure of the delivery job itself
is a failed job "Outgoing notifications" on the Background screen; Retry continues it, and Mark resolved on it discards
no change. See [Background work](../architecture/background-work.md).

A stock or price change that is given up does not block its unit: the unit's next change is told with the newest
figure. Changes that were taken, or that no consumer took, are kept 7 days, and changes given up or discarded 30 days;
after that the runner's retention pass removes them, every consumer's alike, a batch at a time until none is left.

## The integrator's recipe

A system that keeps its own copy of the shop's catalogue and orders:

1. **First sync.** When it connects, it reads what it needs once through the REST API: the items with their stock
   and prices (`v1/alfa/items`, page by page, and one record per item for its prices, its `prices_state` and each
   combination's `prices_state`), and the orders it follows. See [Catalogue](./catalogue.md) and
   [Orders](./orders.md).
2. **Then it is told.** A webhook (or the integration's plugin) tells it each change from then on. It drops an order
   change whose `id` it has already seen, and applies a stock or price change each time it comes (see
   [What a receiver can count on](#what-a-receiver-can-count-on)).
3. **Catch up from a sure point.** The products and the orders that changed since a time are read with
   `filter[changed_since]` on `v1/alfa/items` and on `v1/alfa/orders`. Note the time just before the first request of
   a read, and use it, less a minute for clocks and transactions in flight, as the next read's bound: an item or order
   may be listed twice, never missed. Page through the list in a fixed order (`list[ordering]=a.id&list[direction]=ASC`)
   and to its end. On orders, the bound is read to the second, and an order counts as changed when its history has an
   entry at or after it: its placement, a status change, and a change of its details, lines, payments, parcels,
   disputes or coupons each write one. Moving an order to the trash and back writes no history entry, and the list
   leaves trashed orders out: a copy that must know them reads `filter[show_trashed]=1`, which lists only the trashed
   ones. An order deleted for good is not listed, so a copy that must forget deleted orders compares the ids it holds
   once in a while.
4. **One reconciliation read a day**, outside busy hours, through the same reads as the first sync. It heals what a
   change given up and discarded, a change whose notification could not be written (the log `com_alfa.outbound`
   names it), or a restore of the shop from a backup left behind. It replaces the periodic full read: the system does
   not need to read everything every few minutes.

### Checking a receiver before it goes live

A receiver is ready when it:

- verifies the signature over the body as received, accepts the request when any `v1` matches, and refuses a `t` more
  than 300 seconds away;
- answers 2xx once the request is stored, and before it does the work;
- drops an order change whose `id` it has seen, and applies a stock or price change each time it comes;
- ignores the fields it does not know;
- answers 413 rather than cutting a body it cannot take;
- answers 429 or 503 with a `Retry-After` when it is busy;
- is reached at the address it gives, without a redirect: one that moves answers at its new address, and staff save
  the webhook with it.

### Two systems that both write prices

When the shop and another system both change prices, neither must overwrite the other's change without seeing it:

- The item's record carries `prices_state`, the state of the product's own price rows, and every `price` change
  carries the unit's `prices_state`.
- A `PATCH` of an item that sends `prices` may send the `prices_state` it read with them. When the prices changed
  since, the change is refused with 409, the title saying "prices: the product's prices changed since you read them
  (prices_state). Read it again. Nothing was saved.", and nothing of the change is saved. The system reads the item
  again, merges, and sends again with the new state.
- A change sent without `prices_state` is written as sent: the last write wins.
- The same holds for many units in one request (`PATCH v1/alfa/items/units`): each unit may send the `prices_state`
  it read, a combination's included, and a unit whose prices changed since is refused alone with 409.

See [Catalogue](./catalogue.md#items) and [Many units in one request](./catalogue.md#many-units-in-one-request).

## Webhooks over the REST API

The Webhooks screen and its buttons, over the API, through the screen's own model, form and services: a write is the
screen's save, its address checked, its topics put in the shop's order. Every route asks the permission the screen's
action asks.

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/webhooks` | The list | Webhooks: View |
| `GET v1/alfa/webhooks/:id` | One webhook | Webhooks: View |
| `POST v1/alfa/webhooks` | A new webhook; the answer carries its secret, the one time it is given | Webhooks: Create |
| `PATCH v1/alfa/webhooks/:id` | A change of its name, address, topics, status or changes per request | Webhooks: Edit, and Webhooks: Change State for its status |
| `DELETE v1/alfa/webhooks/:id` | The webhook, with every change it was still owed: 204 | Webhooks: Delete |
| `POST v1/alfa/webhooks/:id/secret` | **New secret**; the answer carries it, once | Webhooks: Edit |
| `DELETE v1/alfa/webhooks/:id/secret/previous` | **Stop the old secret now** | Webhooks: Edit |
| `POST v1/alfa/webhooks/:id/test` | **Send test** | Webhooks: Edit |
| `GET v1/alfa/webhooks/:id/deliveries` | The changes the webhook is or was owed, newest first, as its Deliveries tab lists them | Webhooks: View |
| `GET v1/alfa/webhooks/:id/deliveries/:deliveryId` | One of them | Webhooks: View |
| `POST v1/alfa/webhooks/:id/deliveries/:deliveryId/retry` | **Try again now** on one change | Use Maintenance Tools |
| `POST v1/alfa/webhooks/:id/deliveries/retry` | **Retry**: the changes given up back in the queue | Use Maintenance Tools |
| `POST v1/alfa/webhooks/:id/deliveries/discard` | **Discard**: the changes given up, never sent | Use Maintenance Tools |
| `DELETE v1/alfa/webhooks/:id/deliveries/:deliveryId` | **Delete**: a finished change, 204 | Use Maintenance Tools |

Pause and Resume are the webhook's status: a `PATCH` of `state`.

### Make a webhook

```bash
curl -X POST -H "X-Joomla-Token: YOUR_TOKEN" -H "Content-Type: application/json" \
  "https://your-shop.example/api/index.php/v1/alfa/webhooks" \
  -d '{"name": "Warehouse system", "url": "https://wms.example.com/alfa", "topics": ["stock", "order.created"]}'
```

| Key | What it is |
|---|---|
| `name` | Required, up to 255 characters |
| `url` | Required: the receiving address, https, whose host resolves to public addresses only (see [Set up a webhook](#set-up-a-webhook)) |
| `topics` | Required: a list of one topic or more, of `stock`, `price`, `order.created`, `order.status`, `order.dispute` |
| `state` | 1 (**Enabled**, the default) or 0 (**Paused**) |
| `batch_size` | **Changes per request**, 1 to 100; 100 by default |

The answer is 201, its address in `Location`, with the webhook and its signing secret, 64 hexadecimal digits:

```json
{"data": {"type": "webhooks", "id": "3", "attributes": {
  "id": 3, "name": "Warehouse system", "url": "https://wms.example.com/alfa", "topics": ["stock", "order.created"],
  "state": 1, "batch_size": 100, "has_secret": true, "secret": "<64 hexadecimal digits>", "overlap_until": null,
  "fault_status": null, "fault_location": null, "waiting": 0, "dead": 0, "last_attempt_at": null, "last_ok": null,
  "last_result": "", "last_duration_ms": null, "created": "2026-12-03 10:30:00", "created_by": 42,
  "modified": "2026-12-03 10:30:00", "modified_by": 42}}}
```

Keep the secret and give it to the receiving system at once: no read, list or later answer returns it, and
`has_secret` alone says one is set. A read holds the fields above without `secret`: `overlap_until` is when a replaced
secret stops signing beside the new one (UTC), `fault_status` and `fault_location` a redirect the address answered,
which holds its changes until the webhook is saved or a test is taken, `waiting` and `dead` the changes waiting and
given up, and `last_attempt_at`, `last_ok`, `last_result` and `last_duration_ms` its last request. A list row holds
`id`, `name`, `url`, `topics`, `state`, `waiting`, `dead`, `last_attempt_at`, `last_ok` and `last_result`. The list
takes `filter[search]` (a word of the name or the address), `filter[state]` (1 or 0; another value answers 400),
`list[ordering]` (`name` or `id`) and `list[direction]`.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The webhook's id, which is also its id as a consumer on the [Outgoing notifications routes](#the-outgoing-notifications-screen-over-the-rest-api) |
| `name` | string | **Name** |
| `url` | string | **Address**, the https address the changes are posted to |
| `topics` | list of strings | **Topics**, of `stock`, `price`, `order.created`, `order.status` and `order.dispute`, always in this order |
| `state` | integer | 1 **Enabled**, 0 **Paused**: nothing new is queued for it, and nothing waiting is sent or lost |
| `batch_size` | integer | One record only. **Changes per request**, 1 to 100 |
| `has_secret` | boolean | One record only. Whether a signing secret is set |
| `secret` | string | Only in the answer of a create and of a new secret, see above |
| `overlap_until` | date text or null | One record only. When the replaced secret stops signing beside the new one, UTC; null when none signs |
| `fault_status` | integer or null | One record only. The redirect status (3xx) its address answered; null when none |
| `fault_location` | string or null | One record only. The `Location` that redirect named; null when none |
| `waiting` | integer | The changes waiting for it |
| `dead` | integer | The changes given up |
| `last_attempt_at` | date text or null | Its last request or test, UTC; null before the first |
| `last_ok` | boolean or null | true when that request was taken, false when it was not; null before the first |
| `last_result` | string | What the address answered (`HTTP 200`), or why nothing could be sent; `""` before the first |
| `last_duration_ms` | integer or null | One record only. The milliseconds the last request or test took; null before the first, or when nothing was sent |
| `created`, `modified` | date text | One record only. When it was made and last changed, UTC |
| `created_by`, `modified_by` | integer | One record only. The users who made it and last changed it |

`overlap_until` and `last_attempt_at` carry microseconds (`2026-12-03 10:30:00.512093`); `created` and `modified`
do not.

A `PATCH` changes what it sends; topics left out are kept. `state` changes only for a caller that also has Webhooks:
Change State; for another it is kept as stored, as the screen's form keeps it.

Refused with 422, nothing saved: a key of the secret (`secret`, `previous_secret`, `new_secret`, `rotation`,
`end_overlap`), which the shop alone makes, the sentence naming the two routes that do; `topics` that is not a list
("topics: send a list of the topics the webhook is told of, ..."), an empty list ("topics: Choose at least one
topic."), and a topic the shop does not have ("topics: these are not topics of the shop: stok. The topics are ...").
An address that is not https, or whose host is not public, is refused with 422 at `/url` and the screen's sentence, and
anything else the form refuses with 422 at its field. A webhook that does not exist answers 404.

### New secret, and stopping the old one

`POST v1/alfa/webhooks/:id/secret` makes a new signing secret, as the Security tab's **New secret** (see
[Replacing a secret](#replacing-a-secret)):

```json
{"rotation": "overlap"}
```

`overlap`, the default, keeps the secret replaced signing beside the new one for 24 hours, until `overlap_until`; `now`
stops it at once, when it may have leaked. The answer is 200 with the webhook and the new secret in `secret`, that one
time. Another `rotation` answers 422 at `/rotation` and changes nothing; a stored address the shop no longer sends to
answers 422 at `/url`, and a secret that cannot be sealed 409, each with the screen's sentence. A save that failed
answers 500 in plain words (see [Status codes](./overview.md#status-codes)).

`DELETE v1/alfa/webhooks/:id/secret/previous` stops the replaced secret now, without making another: 200 with the
webhook, `overlap_until` now `null`. When no replaced secret signs, the answer is 409 ("No secret this webhook replaced
still signs beside its secret: there is nothing to stop. Nothing was changed.").

### Send test

`POST v1/alfa/webhooks/:id/test`, with no body, posts the webhook one change of topic `ping`, signed as every request.
The answer is 200 with the webhook and its last attempt, and `meta.test`:

```json
{"meta": {"test": {"ok": true, "result": "HTTP 200", "title": "The test was taken: HTTP 200."}}}
```

`ok` is whether a 2xx came back; `result` the answer, or why nothing could be sent; `title` the screen's sentence ("The
test was taken: ..." or "The test was not taken: ..."). A test that is not taken still answers 200, with `ok` false. A
test the address takes clears a redirect fault.

### Deliveries

`GET v1/alfa/webhooks/:id/deliveries` lists each change the webhook is or was owed, newest first. It takes
`filter[work]` (`running`, `waiting`, `attention` or `finished`; another answers 400), `filter[search]` (`#id`,
`product:<id>`, `order:<id>` or a word), `filter[date_start]` and `filter[date_end]` (UTC, over when the change was made),
`page[offset]` and `page[limit]`, and `list[ordering]` and `list[direction]` as the
[list of every change](#every-change) takes them. A change:

```json
{"type": "webhookdeliveries", "id": "9071", "attributes": {
  "id": 9071, "consumer_id": 3, "consumer_kind": "webhook", "topic": "order.status", "subject_id": 1234,
  "combination_id": null, "payload": "1:2", "state": "dead", "work": "attention", "attempts": 7,
  "next_attempt_at": null, "last_error": "HTTP 503", "last_attempt_at": "2026-12-02 08:10:44.512093",
  "last_duration_ms": 812, "created": "2026-12-01 06:22:10.084311", "sent_at": null,
  "dead_at": "2026-12-02 08:10:44.512093", "sent": {...}, "retriable": true}}
```

A list row and one change hold the same fields. Its times are UTC, with microseconds.

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The change's id, the `#` the screen shows |
| `consumer_id` | integer | The consumer it is owed to; for a webhook, the webhook's id |
| `consumer_kind` | string | `webhook`, or `plugin` for a plugin that tells its system (see [Telling through a plugin](#telling-through-a-plugin)) |
| `topic` | string | `stock`, `price`, `order.created`, `order.status` or `order.dispute` |
| `subject_id` | integer | What changed: the product (`stock`, `price`) or the order (the order topics) |
| `combination_id` | integer or null | The product's combination, or `null` for a product without combinations and for an order |
| `payload` | string or null | For `order.status`, the status left and the status entered, `from:to`; for `order.created`, the id of the status the order was placed in; for `order.dispute`, the dispute and its state, `id:state`; `null` for `stock` and `price` |
| `state` | string | `pending` (waiting), `sent` (taken), `dead` (given up), `discarded` (not sent: by staff's Discard, as overtaken, or for a topic its consumer no longer takes) or `no_consumer` (**Not taken by the extension**, see [Telling through a plugin](#telling-through-a-plugin)) |
| `work` | string | `running`, `waiting`, `attention` or `finished`, as `filter[work]`: `running` is a waiting change while its consumer's delivery job runs, `waiting` any other waiting change, `attention` a change given up, `finished` the rest |
| `attempts` | integer | The attempts that failed |
| `next_attempt_at` | date text or null | Not before this time; `null` when it is due now |
| `last_error` | string or null | Why the last attempt failed, or why the change was discarded or not taken; `null` when there is nothing to say |
| `last_attempt_at` | date text or null | When it was last handed over; `null` before the first time |
| `last_duration_ms` | integer or null | The milliseconds that hand-over took: the request of its whole batch |
| `created` | date text | When the change was made |
| `sent_at` | date text or null | When it was taken, or settled as not taken; `null` before |
| `dead_at` | date text or null | When it was given up or discarded; a change given up and then discarded by staff keeps the time it was given up |
| `sent` | object or null | The change as it was sent on its last hand-over (the screen's **What was sent**); `null` before the first |
| `retriable` | boolean | Whether **Try again now** applies: given up, or waiting out a wait after a failed attempt |

`GET .../deliveries/:deliveryId` reads one; a change the webhook was not owed answers 404 ("This webhook was owed no
change #9071.").

**Try again now.** `POST .../deliveries/:deliveryId/retry`, with no body, puts a change given up back in the queue, or
discards it as overtaken when a newer change of its unit waits or a later change of its order was delivered; a change
waiting out its wait is sent with the next delivery. The answer is 200 with the change and `meta.outcome`: `code`
(`back`, `overtaken` or `due`) and `title`, the screen's sentence ("Change #9071 put back in the queue."). A change in
any other state answers 409 ("Change #9071 is not waiting: it was sent or discarded, or it is due already.").

**Retry.** `POST .../deliveries/retry` puts the webhook's changes given up back in the queue, the oldest first and at
most 500 a request, discarding the overtaken ones. The answer is 200 with `meta.retry`: `back`, `overtaken`, `more`
(whether more remain; send it again for the next ones) and `title`.

**Discard.** `POST .../deliveries/discard` leaves the changes given up unsent and no longer counted. The answer is 200
with `meta.discard`: `discarded` and `title` ("3 changes discarded.").

**Delete.** `DELETE .../deliveries/:deliveryId` removes one finished change (sent or discarded): 204. A change not
finished answers 409 ("Change #9071 is not finished: only a change sent or discarded is deleted. It was kept.").

## Telling through a plugin

When the other system offers an API of its own, an Alfa Commerce plugin can tell it instead of a webhook. Core keeps
the queue, the order, the retries, the Outgoing notifications screen and the notice; the plugin only delivers. A plugin
of the `alfa` group does two things:

- It names the topics it takes, when core asks (`onAlfaOutboundTopics`). Core asks when the plugin is saved or
  enabled, and keeps the plugin's consumer row with those topics; the changes still waiting for a topic the plugin no
  longer names are discarded, each with the reason. It pauses the row when the plugin is disabled (nothing new is
  queued, nothing waiting is lost) and removes it, with what was waiting, when the plugin is uninstalled.
- It delivers a batch when core hands it one (`onAlfaOutboundDeliver`), outside any database transaction, and
  answers each change. A batch holds at most 100 changes.

Both events are addressed to the one plugin, as the other targeted events of Alfa Commerce are: the plugin takes
part by having a public method named as the event, nothing else is declared (see
[How events reach a plugin](../events/how-events-reach-a-plugin.md)).

```php
use Alfa\Component\Alfa\Administrator\Event\Outbound\OutboundDeliverEvent;
use Alfa\Component\Alfa\Administrator\Event\Outbound\OutboundTopicsEvent;

public function onAlfaOutboundTopics(OutboundTopicsEvent $event): void
{
    $event->topic('stock')->topic('price');
}

public function onAlfaOutboundDeliver(OutboundDeliverEvent $event): void
{
    foreach ($event->getChanges() as $change) {
        // $change->id, ->topic, ->subjectId, ->unitId, ->occurredAt, ->attempts,
        // ->values: the change as a webhook's body states it.
        $answer = $this->client()->send($change->values);

        if ($answer->ok) {
            $event->delivered($change->id);
        } elseif ($answer->permanent) {
            $event->refused($change->id, 'The other system refused it: ' . $answer->code);
        } else {
            $event->retry($change->id, 'The other system did not answer.');
        }
    }
}
```

A change the plugin does not answer is sent again later, on the same waits as a webhook's. A handler that throws has
every change of the batch sent again, and the failure is written to the log `com_alfa.outbound`. The plugin is loaded
for the delivery whatever its Access, as long as it is installed and enabled, whichever request runs the delivery. A
plugin that cannot be loaded leaves the batch waiting one wait of the backoff, its attempts unchanged. Each change
handed over keeps what it was told as, which staff read under What was sent. A reason must never contain a credential:
it is stored with the change in the database, and staff read it on the Outgoing notifications screen.

A plugin that names topics but has no `onAlfaOutboundDeliver` method takes no change. Its changes are settled as **Not
taken by the extension**: they are not sent again, not given up and not counted, no notice is shown, and the card shows
its last delivery as taken, the reason naming no consumer. This is not an error: the plugin has nothing to tell.

A plugin that writes prices on its system's behalf asks first whether a price change of that unit still waits for it:
`OutboundFeed::waiting($consumerId, 'price', $itemId, $combinationId)`, where `$consumerId` is
`OutboundConsumers::ofPlugin(PluginId::from('alfa', 'yourplugin'))`, null while the plugin has no consumer row (or
`$event->getConsumerId()` inside a delivery). While one waits, it refuses its system's write for that product, so its
system first learns the shop's price.

## The Outgoing notifications screen over the REST API

The **Outgoing notifications** screen (see [Retries and changes given up](#retries-and-changes-given-up)) over the
API: its card of who is told, with **Retry**, **Discard**, **Pause** and **Resume**, and its list of every change owed
or delivered, with **Try again now** and **Delete**. Each route runs the screen's own code, and each asks what the
screen asks, the Alfa Commerce permission **Use Maintenance Tools**; a token's user without it is answered 403. The
`POST` routes take no body.

| Route | What it does | On the screen |
|---|---|---|
| `GET v1/alfa/outbound/consumers` | Every consumer: the webhooks, and the plugins that tell their systems | The card |
| `GET v1/alfa/outbound/consumers/:id` | One consumer | A row of the card |
| `POST v1/alfa/outbound/consumers/:id/retry` | Puts the consumer's changes given up back in the queue | **Retry** |
| `POST v1/alfa/outbound/consumers/:id/discard` | Leaves the consumer's changes given up unsent | **Discard** |
| `POST v1/alfa/outbound/consumers/:id/pause` | Stops telling the consumer | **Pause** |
| `POST v1/alfa/outbound/consumers/:id/resume` | Starts telling it again | **Resume** |
| `GET v1/alfa/outbound/deliveries` | Every change owed or delivered, to every consumer | The list |
| `GET v1/alfa/outbound/deliveries/:id` | One change | A row of the list |
| `POST v1/alfa/outbound/deliveries/:id/retry` | Tries one change again now | **Try again now** |
| `DELETE v1/alfa/outbound/deliveries/:id` | Removes one finished change: 204 | **Delete** |

A webhook is a consumer too, with the same id, so these routes reach its changes as its own routes
([Deliveries](#deliveries)) do. A plugin's consumer is reached only here.

### Consumers

`GET v1/alfa/outbound/consumers` lists every consumer in one answer, by name and then by id; the list is not paged
and takes no filter. Shortened:

```json
{"data": [
  {"type": "outboundconsumers", "id": "3", "attributes": {
    "id": 3, "kind": "webhook", "plugin": null, "host": "wms.example.com", "name": "Warehouse system",
    "topics": ["stock", "order.created"], "state": 1, "waiting": 0, "dead": 2,
    "last_attempt_at": "2026-12-02 08:10:44.512093", "last_ok": false, "last_result": "HTTP 503",
    "last_duration_ms": 812, "fault_status": null, "fault_location": null}},
  {"type": "outboundconsumers", "id": "5", "attributes": {
    "id": 5, "kind": "plugin", "plugin": "alfa.example", "host": null, "...": "..."}}
]}
```

`GET v1/alfa/outbound/consumers/:id` reads one, with the same fields. A list row and one consumer hold:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The consumer's id; a webhook's is the webhook's id |
| `kind` | string | `webhook` (the shop posts the changes to an address) or `plugin` (an Alfa Commerce plugin tells its system, see [Telling through a plugin](#telling-through-a-plugin)) |
| `plugin` | string or null | For a plugin, the plugin as `group.element` (`alfa.example`); null for a webhook |
| `host` | string or null | For a webhook, the host of its address; null for a plugin |
| `name` | string | A webhook's **Name**; for a plugin, its name as Joomla keeps it for the installed plugin, not translated |
| `topics` | list of strings | The topics it is told of, in the shop's order: `stock`, `price`, `order.created`, `order.status`, `order.dispute` |
| `state` | integer | 1 delivering, 0 paused (nothing new is queued for it, nothing waiting is sent or lost). A webhook's is its status, **Enabled** or **Paused** |
| `waiting` | integer | Its changes waiting |
| `dead` | integer | Its changes given up |
| `last_attempt_at` | date text or null | Its last delivery or test, UTC, with microseconds; null before the first |
| `last_ok` | boolean or null | true when that was taken, false when it was not; null before the first |
| `last_result` | string or null | What it answered, or why it failed; null before the first |
| `last_duration_ms` | integer or null | The milliseconds the last request, hand-over or test took; null before the first, or when nothing was sent |
| `fault_status` | integer or null | A webhook's **Address fault**: the redirect status (3xx) its address answered; null when none |
| `fault_location` | string or null | The `Location` that redirect named; null when none |

A consumer that does not exist answers 404 on every consumer route ("That consumer no longer exists.").

**Retry.** `POST v1/alfa/outbound/consumers/:id/retry` puts the consumer's changes given up back in the queue, as new,
the oldest first and at most 500 a request. A stock or price change whose unit has a newer change waiting, and an
order's change when a later change of the same order was delivered, is discarded as overtaken instead. The answer is
200 with the consumer and `meta.retry`: `back` (the changes put back), `overtaken` (the changes discarded as
overtaken), `more` (true when changes given up remain: send it again for the next ones) and `title`, the screen's
sentence:

```json
{"meta": {"retry": {"back": 2, "overtaken": 1, "more": false,
  "title": "2 changes put back in the queue. 1 change was discarded as overtaken: a newer change of the same unit waits, or a later change of the order was already delivered."}}}
```

When more remain, `title` ends "More changes given up remain: one request puts back at most 500, so send it again for
the next ones."

**Discard.** `POST v1/alfa/outbound/consumers/:id/discard` leaves every change given up of the consumer unsent, in one
request; they are no longer counted, and stay in the list as `discarded` until the retention removes them. The answer
is 200 with the consumer and `meta.discard`: `discarded`, how many, and `title` ("3 changes discarded.").

**Pause and Resume.** `POST v1/alfa/outbound/consumers/:id/pause` and `.../resume` set the consumer's `state` to 0 or 1.
Paused, nothing new is queued for it, and nothing waiting is sent or lost. The answer is 200 with the consumer and
`meta.message`, the screen's sentence: "Paused: nothing new is told to it until it is resumed." or "Resumed: what
waits is sent in the background." For a webhook this is its status, the same as a `PATCH` of its `state`; these routes
ask Use Maintenance Tools, as the screen does, and not the Webhooks permissions.

### Every change

`GET v1/alfa/outbound/deliveries` lists the changes of every consumer: by default the waiting first, then the given up,
then the finished, the newest first within each. Each row holds the fields of a webhook's change (see
[Deliveries](#deliveries)), as `outbounddeliveries`. The list takes:

| Parameter | What it does |
|---|---|
| `filter[consumer]` | One consumer's changes, by its id. A value that is not an id answers 400 ("filter[consumer] must be a consumer's id.") |
| `filter[kind]` | `webhook` or `plugin`: the changes of that kind of consumer. Another value answers 400 ("filter[kind] must be webhook or plugin.") |
| `filter[work]` | `running`, `waiting`, `attention` or `finished`. `running` and `waiting` both list every waiting change, whether or not its job runs now. Another value answers 400 ("filter[work] must be one of running, waiting, attention, finished.") |
| `filter[search]` | `#9071` or `9071` for one change, `product:<id>` or `order:<id>` for the changes of a product or of an order, or a word of the consumer's name, the topic or the last error |
| `filter[date_start]`, `filter[date_end]` | UTC, over when the change was made |
| `list[ordering]` | `rank` (the order above, when left out), `id`, `created` or `finished` (when it was taken or given up). Another value answers 400 ("list[ordering] must be one of id, created, rank, finished.") |
| `list[direction]` | `asc` (when left out) or `desc`. Another value answers 400 ("list[direction] must be asc or desc.") |
| `page[offset]`, `page[limit]` | 20 a page when left out, 100 at most, with the `page_limit` warning above it |

`GET v1/alfa/outbound/deliveries/:id` reads one change. A change that does not exist answers 404 on every change route
("That change no longer exists.").

**Try again now.** `POST v1/alfa/outbound/deliveries/:id/retry` puts a change given up back in the queue, or discards it
as overtaken by the rules of Retry; a change waiting out a wait is made due, and goes with the next delivery, with the
later changes of its order that wait with it. The answer is 200 with the change and
`meta.outcome`: `code` and `title`.

| `code` | `title` |
|---|---|
| `back` | "Change #9071 put back in the queue." |
| `overtaken` | "Change #9071 was discarded as overtaken: a newer change of the same unit waits, or a later change of the order was already delivered." |
| `due` | "Change #9071 is due now: it goes with the next delivery." |

A change in any other state answers 409 ("Change #9071 is not waiting: it was sent or discarded, or it is due
already.").

**Delete.** `DELETE v1/alfa/outbound/deliveries/:id` removes one finished change, sent, discarded or not taken by the
extension: 204, no body. A change not finished answers 409 ("Change #9071 is not finished: only a change sent or
discarded is deleted. It was kept.").
