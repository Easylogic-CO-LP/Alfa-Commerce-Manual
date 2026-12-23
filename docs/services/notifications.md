---
sidebar_position: 8
title: Notifications
description: How an extension raises, updates and clears a notification for staff, how its text is shown in each reader's language, and who sees it in the bell.
---

# Notifications

<AlfaVersion verified="3.0.0" />

A **notification** is a line for staff in the bell at the top of Alfa Commerce's administrator screens: a new
order, low stock, a plugin that cannot be used. This page is about the helper that writes and clears them,
`NotificationHelper`, and about `NotificationText`, which carries a notification's words.

A plugin that wants to **hear** about notifications uses the event `onAlfaNotificationPushed`. It is described on
[Notification and setup events](../events/notification-and-setup-events.md#onalfanotificationpushed), with a picture
of the order of steps.

## What it does

All notifications live in one table, `#__alfa_notifications`, and every producer writes it through one class:
`Alfa\Component\Alfa\Administrator\Helper\NotificationHelper` (`administrator/src/Helper/NotificationHelper.php`).
Every method is static.

Each notification has a **key** that its producer chooses (the code calls it the dedup key). One key is one
notification: pushing the same key again updates it and never makes a second one.

| What | Who it is for |
|---|---|
| `push()`, `clear()` | Extensions. Raise a notification and take it away. |
| `exists()`, `isOpen()`, `keys()` | Extensions. Ask about your own notifications. |
| `NotificationText` and its builders | Extensions. The words of a notification. |
| The `GROUP_...` constants, `VIEW_ACTION`, `STATE_ACTION`, `PANEL_LIMIT` | Readable by anyone |
| `markRead()`, `dismiss()`, `find()`, `canView()`, `canChangeState()`, `canSee()`, `canUseLink()`, `summary()`, `toolbarBadge()`, `renderBadge()`, `safeUrl()` | Core's own screens: the bell, its panel and the Notifications list. Described so that you understand who sees what. |
| `applyJournal()`, `purge()`, `purgeThrottled()`, `pluginUnavailable()`, `unexpired()`, `visiblePairs()`, `visibilityCondition()` | Core's own. Do not call them. |

What this rests on: `push()`, `clear()`, `exists()` and `isOpen()` each carry an `@api` line, and so does the class
`NotificationText`, whose line covers its calls. They are calls of the contract on
[Calling core](../plugins/calling-core.md#the-orders-history-and-the-notification-bell). `keys()` carries none: it may
change or go with any update.

## When it is used

Raise a notification for something staff must know that lasts longer than one request: your provider's keys stopped
working, an import failed, a record needs attention. For a message about the click a person has just made, use
Joomla's own message instead.

Clear it when the matter is over.

## What you must provide

### push()

```php
public static function push(string $dedupKey, NotificationText|string $title, array $options = []): void
```

This is how core raises "a new order arrived" when an order is placed (`site/src/Service/Checkout/OrderPlacement.php`):

```php
use Alfa\Component\Alfa\Administrator\Helper\NotificationHelper;
use Alfa\Component\Alfa\Administrator\Helper\NotificationText;

NotificationHelper::push(
    dedupKey: 'order:' . $orderId,
    title: NotificationText::of('COM_ALFA_NOTIFY_NEW_ORDER_TITLE', (int) $orderId),
    options: [
        'group' => NotificationHelper::GROUP_ORDERS,
        'severity' => 'info',
        'url' => 'index.php?option=com_alfa&task=order.edit&id=' . $orderId,
        'view' => ['action' => 'alfa.orders.view', 'asset' => 'com_alfa'],
        'link' => ['action' => 'alfa.orders.edit', 'asset' => 'com_alfa'],
    ],
);
```

A plugin does the same with its own key and its own language file. Use `NotificationText::from()` in place of
`of()`. A full plugin sample is on
[Notification and setup events](../events/notification-and-setup-events.md#raising-a-notification-of-your-own).

| Argument | Meaning |
|---|---|
| `$dedupKey` | Your key. Keep it the same for the same matter, and start it with a name of your own, for example `alfa.thanks:keys`. |
| `$title` | The headline: a `NotificationText`, or plain text |
| `$options['message']` | A longer text: a `NotificationText`, or plain text |
| `$options['severity']` | `success`, `info`, `warning` or `danger`. Anything else becomes `info`. |
| `$options['group']` | The heading it is listed under. Without it, `GROUP_GENERAL`. |
| `$options['url']` | A link: a relative address, or an absolute `http` or `https` address. Any other kind is dropped. |
| `$options['dismissible']` | `false` when staff may not dismiss it. Without it, `true`. |
| `$options['constant']` | `true` to raise it again each time it is pushed: unread, and back in the bell if it was dismissed |
| `$options['view']` | Who may see it: `['action' => ..., 'asset' => ...]`. Without it, everyone who may open the bell. |
| `$options['link']` | Who may follow the link, in the same form. Without it, everyone who sees the notification. |
| `$options['expires']` | A date and time in SQL format after which it is gone |

| What `push()` guarantees | What it refuses |
|---|---|
| One key is one notification, also when two requests push the same key at the same moment | A title and a message that are keys of two different extensions: `InvalidArgumentException`, raised when the notification is written. For a push inside a save that is after the save, not at your call. |
| Pushing a key that is already there updates its text, severity and link, and keeps whether it was read or dismissed | A `NotificationText` whose extension name is not made of `a` to `z`, `0` to `9`, `_`, `.` and `-`, or holds `..`: `InvalidArgumentException` |
| A push made inside a save that is later undone writes nothing | |
| An error while writing reaches your code. An error in a plugin that listens to the notification never does. | |

### Severity and groups

The four severities, from mildest to worst: `success`, `info`, `warning`, `danger`. The bell takes the colour of
the worst unread notification the member of staff may see.

The groups core uses are language keys, shown translated:

| Constant | Language key |
|---|---|
| `NotificationHelper::GROUP_GENERAL` | `COM_ALFA_NOTIFY_GROUP_GENERAL` |
| `GROUP_ORDERS` | `COM_ALFA_NOTIFY_GROUP_ORDERS` |
| `GROUP_INVENTORY` | `COM_ALFA_NOTIFY_GROUP_INVENTORY` |
| `GROUP_DOCUMENTS` | `COM_ALFA_NOTIFY_GROUP_DOCUMENTS` |
| `GROUP_PAYMENTS` | `COM_ALFA_NOTIFY_GROUP_PAYMENTS` |
| `GROUP_SHIPPING` | `COM_ALFA_NOTIFY_GROUP_SHIPPING` |
| `GROUP_SETUP` | `COM_ALFA_NOTIFY_GROUP_SETUP` |
| `GROUP_SECURITY` | `COM_ALFA_NOTIFY_GROUP_SECURITY` |

An extension may use one of them, a language key of its own, or plain text.

### The words: NotificationText

A notification's title and message are stored as a **language key with its values**, not as finished
text. Each member of staff then reads the notification in their own language. Plain text is accepted too, and is
shown as written to every reader.

`Alfa\Component\Alfa\Administrator\Helper\NotificationText` (`administrator/src/Helper/NotificationText.php`):

| Method | What it makes |
|---|---|
| `NotificationText::of(string $key, mixed ...$args): self` | A text of Alfa Commerce's own language files (`com_alfa`) |
| `NotificationText::from(string $domain, string $key, mixed ...$args): self` | A text of another extension's language files. `$domain` is the extension's name, for example `plg_alfa_thanks`. |
| `NotificationText::sentences(mixed ...$sentences): self` | A message made of several sentences, joined by a space. It is a text of `com_alfa`, so it cannot go with a title made by `from()` for another extension (see the two rules below). |

The values after the key fill the `%s` places of the language string, in order. A value is plain (an order number,
a name) or one of these, so that it too is shown in the reader's language:

| Method | The value it makes |
|---|---|
| `NotificationText::key(string $key, mixed ...$args): array` | Another language key, translated too |
| `NotificationText::plural(string $key, int $count, mixed ...$args): array` | A key chosen by a count, as Joomla's plural texts are |
| `NotificationText::number(int\|float $number, int $decimals = 0): array` | A number, grouped as the reader's language groups it |
| `NotificationText::date(string $utc): array` | A date and time given in UTC (`Y-m-d H:i:s`), shown in the reader's time zone. |
| `NotificationText::content(array $byLanguage): array` | A text that exists in several content languages, such as an item's name: `['en_gb' => 'Shirt']` |
| `NotificationText::join(array $items, string $separator = ' ', ?string $and = null): array` | Several values joined. `$and` is a language key whose text, such as "and", stands before the last value. |
| `NotificationText::items(array $items): array` | Several values that may hold commas of their own, as one list. Between two stands the mark the reader's language uses there (`COM_ALFA_LIST_SEPARATOR`): a semicolon in English. |

```php
$message = NotificationText::from(
    'plg_alfa_thanks',
    'PLG_ALFA_THANKS_NOTIFY_IMPORT_MESSAGE',
    NotificationText::number(1250),
    NotificationText::date('2026-11-12 09:30:00'),
);
```

Here the language string `PLG_ALFA_THANKS_NOTIFY_IMPORT_MESSAGE` has two `%s` places.

Two rules:

- When both the title and the message are keys, they are keys of the same extension. `of()` and `sentences()`
  make keys of `com_alfa`.
- Alfa also stores the text once in the shop's default administrator language. That copy is shown only when the
  key can no longer be found, for example after your plugin was uninstalled.

`NotificationText::pack(mixed $text): mixed` is yours for one use: to keep such a text as a fact of an order's History
entry (`OrderModel::logOrderActivity()`), which the entry's **Details** read in each reader's language (see
[Notes and the History](./orders.md#notes-and-the-history)).

The class has more public methods (`unpack()`, `columns()`, `snapshot()`, `renderIn()`, `title()`, `message()`,
`group()`, `arguments()` and others). They are how core stores and prints a text. Do not call them.

### clear() and the three questions

| Method | What it does | What it guarantees |
|---|---|---|
| `clear(string $dedupKey, bool $hard = false, ?int $historyDays = null): void` | Takes a notification out of the bell. By default it moves to the history. With `$hard = true` it is deleted. | A key that has no notification changes nothing. Inside a save it waits for the save, as `push()` does. |
| `exists(string $dedupKey): bool` | Whether a notification with this key is there, in the bell or in the history | An expired one does not count. One that a save in progress still owes does count. |
| `isOpen(string $dedupKey): bool` | Whether it is in the bell now: raised and not dismissed or cleared | The same |
| `keys(string $prefix): array` | Every key that starts with `$prefix` | An empty prefix gives an empty list. The characters `%` and `_` in the prefix are taken as written. |

Use a hard clear for a state that comes and goes often, so that the history does not fill up with it.

```php
if (NotificationHelper::isOpen('alfa.thanks:keys')) {
    NotificationHelper::clear('alfa.thanks:keys');
}
```

## What happens next

### A push during a save

A push made while a save is in progress (inside a transaction) is not written at once.

| When you push | What Alfa does |
|---|---|
| With no save in progress | Writes the notification at once |
| Inside a save | Notes "a notification is owed" with the save. When the outermost save is final, the notification is written, before any other follow-up work. |
| Inside a save that is then undone | Nothing. The note is undone with the save. |

The same holds for `clear()`. Until an owed notification is written, `exists()`, `isOpen()` and `keys()` already
count it. Several pushes of one key are written in the order they were made.

Plugins hear `onAlfaNotificationPushed` only after the notification is written and the whole save is finished.

### The life of a notification

| State | Where staff see it | How it gets there |
|---|---|---|
| Active | In the bell and its panel | `push()` |
| History | In the Notifications list only | Staff dismiss it, or `clear()` without `$hard` |
| Gone | Nowhere | Its `expires` time has passed, or `clear()` with `$hard = true` |

The Notifications list names these two scopes "Not dismissed" and "All, dismissed ones included" (its default), and
the bell's figure counts the unread notifications that are not dismissed.

- A dismissed or cleared notification is kept as history for 7 days by default. The shop owner changes that in the
  component's options (`notifications_history_days`, 1 to 365), and `$historyDays` of `clear()` sets it for one
  call.
- Pushing the key of a notification that is in the history updates it and leaves it in the history. To bring it
  back into the bell, push with `'constant' => true`, or clear it with `$hard = true` first.
- Pushing the key of a notification that has expired makes a new one.
- Expired rows are deleted at most once an hour, from the bell's background refresh. No page waits for it.

### What Alfa Commerce tells you

Alfa Commerce raises some notifications of its own about the site, in the Setup group, for administrators. They tell
you something you may want to know; none is a step to complete. Each follows what it reports: it appears when the
condition starts, appears again, unread, when something new or worse holds, and goes when nothing does. When things
get better it is brought up to date in place and stays read or dismissed as you left it. Dismiss one and it stays
dismissed until something new or worse holds.

| Notification | When |
|---|---|
| Joomla page cache | System - Page Cache is enabled. A note while System - Alfa Commerce Sync runs for visitors who are not logged in, a warning while it does not: the plugin is disabled or missing, or visitors who are not logged in do not hold its Access. It comes back unread when it turns into a warning, or from one of these warnings into the other; put right, the note replaces the warning in place. |
| PDF library for sales documents | dompdf, or a library it needs, is missing or disabled. Sales documents are not made into PDFs until it is back. |
| Phone number library | libphonenumber is missing or disabled. Until it is back, phone numbers are refused at the checkout, at sign-up, in the account forms and in the telephone fields of the back office's settings (a shipping method's contact phone). |
| Alfa Commerce extensions to update | An installed Alfa extension needs a build for this version of Alfa Commerce, or does not say which versions it works with. It names them, comes back unread when an extension is newly named or another line of Alfa Commerce is installed, and opens the Extensions tab of Tools. |
| Online sales | The shop shows its catalogue only (Options, Cart, Online sales). A note; it opens the Options. |
| Products priced at the quantity they sell from | Published products sell from a minimum quantity no price covers for every shopper of a currency. It names how many and the first ten, which show no price at the quantity they sell from; raise their minimum or add a price from it. |
| Sections the site template's product pages do not show | A published section is placed where an override of the product page in the site template prints nothing. It names each such page and the places it leaves out, opens the Sections list, and is seen by staff who may view the sections. It follows each save, delete, change of state or order of the sections, and the setup checklist's run every six hours; dismissed, it stays dismissed while the same pages leave out the same places, and it is withdrawn when none is left. See [The product page](./product-page.md#when-the-site-templates-product-page-leaves-a-place-out). |

A card dispute has one notice of its own, `payments.dispute.<id>` in the Payments group, said again at each step of
the case (an inquiry, a chargeback to answer by its deadline, under review, won, lost, closed, the question staff must
answer). At each step it comes back unread while the case needs staff. A provider's dispute word that Alfa did not
record is kept for staff as `payments.dispute.refused.<payment>.<key>`. See [Card disputes](./disputes.md#telling-staff).

Money that comes in on an order that is cancelled or in the trash has a notice too, `payments.closed_order.<payment>`
in the Payments group: a warning that opens the order, "Order #1204: a payment came in while the order is cancelled"
(or "... is in the trash"), with the amount and the payment. There is one for each payment or authorization that a
payment provider's write records as completed or authorized on such an order. A payment that staff record or change
by hand raises none, and neither does one that core's Standard method writes. The order stays as it is: return the
money from the order, or move the order to another status or take it out of the trash.

### What the checks and the background work tell you

The checks that keep their results (see [Stored results](../architecture/stored-results.md)) and the background work
have notices of their own. A check's notice is written by its job from the result it has just kept, never by a page:
it is raised when the kept result has something to act on or its last run failed, brought up to date when that
changes, and withdrawn when neither is left, and a check that never ran raises nothing. Its words name the kinds of
finding, not their counts, so a count that moves within the same kinds does not ring the bell again; a new kind, or a
failure, does, unread, also when the last notice was dismissed.

| Notification | Key | Who sees it | Weight | When, and where it leads |
|---|---|---|---|---|
| "The prices need a look" | `price-audit` | Whoever holds `core.admin` on Alfa Commerce (Super Users, and a group given **Configure ACL & Options**) | Warning | The price check found something, or its last run failed. Opens the price check. |
| "The stock figures need a look" | `stock-audit` | Whoever holds `core.admin` on Alfa Commerce | Warning | The inventory audit found something, or its last run failed. Opens the Inventory audit. |
| "Orders need a look against their documents and payments" | `order-reconciliation` | Staff who may view orders | Danger while orders need reconciliation, else warning (orders overpaid) | The reconciliation check found orders, or its last run failed. Opens the orders list with the filter of the first kind found. |
| "Store setup incomplete: 2 required step(s) remaining" | the setup checklist's | Everyone; the link to the Dashboard for staff with the Tools permission | Warning, cannot be dismissed | A required step of the setup checklist is not done. It comes back unread only when the number of steps changes, and is deleted when none remains. See [Your first shop](../getting-started/store-setup.md). |
| "Background work needs attention" | `alfa.tasks.attention` | Staff with the Tools permission | Danger while a failed or held task is an order's or a dispute's e-mail, the announcement of an order's status or of a dispute to plugins, or a plugin's urgent task, or while a failed job is a plugin's urgent one; else warning. Cannot be dismissed. | Background work failed or is held and waits for staff. Opens the Background screen. See [Background work](../architecture/background-work.md). |
| "Background work is waiting" | `alfa.runner.health` | Staff with the Tools permission | Warning, cannot be dismissed | Due work has waited more than a day and no turn of the engine ran for a day: nobody visited the shop or used the administrator, and no cron runs. Opens the Background tab of Tools, with the cron command and the web-cron address. |
| "A deleted account (#15) is still named by rules or prices" | `scope.account_deleted.<id>` | Everyone who may open the bell | Warning | A deleted user account is still named by the customer scope of a rule, or by price rows of its own. It names them; each form shows the account as deleted until it is changed. |

A record opened from the bell's panel or from the Notifications list carries the page it was opened from as its way
back, so its Save & Close and Close return there.

**The orders list's mark.** Beside the number of an order that needs a look, the orders list shows one badge with the
number of reasons and, in its title, the reasons: "No currency", "Reconciliation drift", "Overpaid", "Unsettled credit
note". It is red for a defect (an order that names no currency, or needs reconciliation) and amber for work (overpaid,
or a credit note not settled).

### The bell and the Notifications list

The dashboard and the list screens of Alfa Commerce show the bell in their toolbar. Its number is the count of
unread notifications the member of staff may see. Its panel lists the first 10 (`NotificationHelper::PANEL_LIMIT`),
the most urgent and newest first, with a link to the full list. The Notifications list shows the active ones and the
history.

### Who sees a notification

Four checks apply.

| Check | Permission | What it decides |
|---|---|---|
| `canView()` | `alfa.notifications.view` on Alfa Commerce | Whether the bell, its panel and the Notifications list exist at all for this member of staff |
| `canSee($notification)` | The `view` option of the push | Whether this one notification is shown and counted. Without the option, yes. |
| `canUseLink($notification)` | The `link` option of the push | Whether its link can be followed. Without it the notification is shown with no link. |
| `canChangeState()` | `alfa.notifications.edit.state`, and `canView()` | Whether this member of staff may mark it read or dismiss it |

Marking a notification read or dismissing it changes it for every member of staff, not only for the one who
clicked.

So a notification about payments should carry a `view` option that names a payments permission. Otherwise everyone
who may open the bell reads it.

## What can go wrong

| What you see | The usual cause |
|---|---|
| The notification shows `PLG_...` in place of words | The language key is not in the language files of the extension named in `from()` |
| `InvalidArgumentException` on push | The title and the message are keys of two extensions (a `from()` title with a `sentences()` or `of()` message is one such case), or the extension name has a character that is not allowed |
| Nothing appears after a push | The push was made inside a save that was undone. Or the reader lacks the permission of the `view` option, or `alfa.notifications.view`. |
| A notification that was dismissed does not come back when the problem returns | A plain push updates it in the history. Push with `'constant' => true`. |
| The same matter appears twice | Two different keys were used for it |
| The link is missing | The address was not relative, `http` or `https`. Or the reader lacks the permission of the `link` option. |
| Your push throws an error | The notification could not be written. Decide in your code whether your work goes on without it. |

## Not documented yet

- The methods core's own screens use (`markRead()`, `dismiss()`, `find()`, `summary()`, `toolbarBadge()`,
  `renderBadge()`, `safeUrl()`) beyond what the table above says, and whether an extension's own administrator
  screen may show the bell with `toolbarBadge()`.
- `pluginUnavailable()`, the alert core raises when a provider's callback reaches a plugin that cannot be used.
- The columns of `#__alfa_notifications`.
- The methods of `NotificationText` that store and print a text.
