---
sidebar_position: 4
title: Notification and setup events
description: The event announced for every staff notification, how a plugin raises its own, and the events that collect Dashboard cards, the tiles of its attention strip and the setup checks.
---

# Notification and setup events

<AlfaVersion verified="2.3.0" />

This page covers what a plugin can do around the administrator's notification bell, the Dashboard, its attention
strip and the store setup checklist. It ends with pointers to the other "collecting" events, which are described on
the administrator pages.

Read [How events reach a plugin](./how-events-reach-a-plugin.md) first. All the events on this page are **announced
to everyone** (broadcast events): list them in `getSubscribedEvents()`.

No feature plugin ships with Alfa Commerce, so there is no shipped plugin to copy from. The samples on this page follow
the classes line by line.

## What it does

| Event | In plain words | Before or after the save is final |
|---|---|---|
| `onAlfaNotificationPushed` | "A notification for staff was written." | After |
| `onAlfaCollectCards` | "The Dashboard is being built. Which cards and tiles do you add?" | Nothing is saved. A screen is being drawn. |
| `onAlfaCollectSetupChecks` | "The setup checklist's job runs. Which checks do you add?" | Nothing is saved but the checklist, by its job. |

In all three an error in your listener is logged, the next listener still runs and the screen is still shown
(`dispatchIsolated()` in the code).

## Notifications

A **notification** is a line in the bell at the top of Alfa Commerce's administrator screens: a new order, low stock,
a plugin that cannot be used. Notifications are stored in one table and written by one helper, `NotificationHelper`
(`administrator/src/Helper/NotificationHelper.php`).

### What happens

```mermaid
sequenceDiagram
    autonumber
    actor Person as Shopper or staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Person->>Alfa: Does something that is saved
    Alfa->>Alfa: Writes the change and notes "a notification is owed"
    Note over Alfa: The save is final here
    Alfa->>Alfa: Writes the notification
    Alfa->>Alfa: Finishes the rest of the save and releases its locks
    Alfa->>P: onAlfaNotificationPushed
    P->>Alfa: Finished
    Alfa->>Person: Shows the result
```

A notification raised in the middle of a save is not written at once. Alfa notes it with the save. If the save is
undone, the note is undone with it: no notification, no event. If the save becomes final, the notification is
written, and plugins hear of it only when the whole save is finished, its payment steps included, and Alfa's locks
are released.

A notification raised outside any save is written at once, unless a notification of the same key raised inside a
save is still waiting to be written: it is then written after that one. It is announced at once too, unless Alfa still
holds one of its locks or is finishing the follow-up work of a save (as it is right after an order is placed). The
event then waits for that to end.

### onAlfaNotificationPushed

**When it fires.** Once for every notification that is written, after it is written and with no save in progress.

**Who receives it.** Announced to everyone: every loaded plugin that lists it in `getSubscribedEvents()`, a `system`
plugin included. Alfa loads the `alfa` group first.

**What you are given.** `NotificationPushedEvent`
(`administrator/src/Event/Notifications/NotificationPushedEvent.php`). Its methods have no `get` in front.

| Method | Meaning |
|---|---|
| `id()` | The id of the notification. |
| `dedupKey()` | The key its producer gave it, for example `order:123`. One key is one notification. |
| `group()` | The group it is listed under: a language key such as `COM_ALFA_NOTIFY_GROUP_ORDERS` for Alfa's own, or plain text another extension gave. |
| `severity()` | `success`, `info`, `warning` or `danger`. |
| `title()` | The headline as stored: the text in the shop's default administrator language, or the plain text that was given. |
| `message()` | The message as stored, or an empty string. |
| `url()` | The link as stored, or an empty string when there is none or it was not safe. |
| `change()` | What the write did: `NotificationPushedEvent::CHANGE_NEW` (a new notification), `CHANGE_UPDATED` (an existing one was updated and keeps its read and dismissed state) or `CHANGE_REALERTED` (an existing one was raised again and is unread once more). |
| `titleKey()` | The language key of the headline, or an empty string for plain text. |
| `messageKey()` | The language key of the message, or an empty string. |
| `arguments()` | The values that fill the keys: an array with the entries `title` and `message`. Empty for plain text. |
| `textDomain()` | The extension whose language files hold the keys, for example `com_alfa`. Empty for plain text. |

The values are the notification as it was written, not as the producer passed them. The event has no setters.

**What you are expected to do.** Your own work: pass the notification on by e-mail or to a chat tool, count it. You
cannot change or remove the notification from here.

```php
use Alfa\Component\Alfa\Administrator\Event\Notifications\NotificationPushedEvent;

public static function getSubscribedEvents(): array
{
    return [NotificationPushedEvent::NAME => 'onAlfaNotificationPushed'];
}

public function onAlfaNotificationPushed(NotificationPushedEvent $event): void
{
    if ($event->severity() !== 'danger' || $event->change() === NotificationPushedEvent::CHANGE_UPDATED) {
        return;
    }

    // Pass on $event->title(), $event->message() and $event->url() in your own way.
}
```

`NotificationPushedEvent::NAME` is the text `onAlfaNotificationPushed`.

**What happens next.** Nothing depends on your answer.

**If you are missing or you fail.** The notification stays written and staff see it in the bell. An error you throw
is written to the log (categories `com_alfa.plugins` and `com_alfa`) with your listener's name, and the next listener
runs. The event is sent once and is not repeated.

One case to know: work that runs with no Joomla application cannot load plugins. The event then reaches only the
listeners that are already registered.

### Raising a notification of your own

**What it does.** `NotificationHelper::push()` writes a notification, or updates the one that has the same key.

```php
public static function push(string $dedupKey, NotificationText|string $title, array $options = []): void
```

**When it is used.** For something staff must know that lasts longer than one request: your provider's keys stopped
working, an import failed. For a message about the click a person has just made, use Joomla's own message instead.

**What you must provide.**

| Argument | Meaning |
|---|---|
| `$dedupKey` | A key of your own that stays the same for the same matter, for example `alfa.thanks:keys`. Pushing the same key again updates the same notification. |
| `$title` | The headline: a `NotificationText`, or plain text. |
| `$options['message']` | A longer text: a `NotificationText`, or plain text. |
| `$options['severity']` | `success`, `info`, `warning` or `danger`. Anything else becomes `info`. |
| `$options['group']` | The group it is listed under: one of the `NotificationHelper::GROUP_...` constants, a language key of your own, or plain text. Without it, `GROUP_GENERAL`. |
| `$options['url']` | A link, relative or absolute http or https. |
| `$options['dismissible']` | `false` when staff may not dismiss it. Without it, `true`. |
| `$options['constant']` | `true` to show it as unread again each time it is pushed. Without it, a push of the same key keeps its read and dismissed state. |
| `$options['view']` | Who may see it: `['action' => ..., 'asset' => ...]`, a permission and what it is checked on. |
| `$options['link']` | Who may follow the link, in the same form. |
| `$options['expires']` | A date and time in SQL format after which it is gone. |

Write the title and the message as a **language key with its values**, so that each member of staff reads them in
their own language. `NotificationText::from($domain, $key, ...$values)` names the extension whose language files
hold the key. Plain text is accepted too, and is shown as written to every reader. When both the title and the
message are keys, they must be keys of the same extension.

```php
use Alfa\Component\Alfa\Administrator\Helper\NotificationHelper;
use Alfa\Component\Alfa\Administrator\Helper\NotificationText;

NotificationHelper::push(
    'alfa.thanks:keys',
    NotificationText::from('plg_alfa_thanks', 'PLG_ALFA_THANKS_NOTIFY_KEYS_TITLE'),
    [
        'severity' => 'warning',
        'message'  => NotificationText::from('plg_alfa_thanks', 'PLG_ALFA_THANKS_NOTIFY_KEYS_MESSAGE', $providerName),
        'url'      => 'index.php?option=com_plugins&view=plugins&filter[folder]=alfa&filter[element]=thanks',
    ],
);
```

`$providerName` stands for a value of your own that fills the `%s` of the message.

**What happens next.** Staff who may see it find it in the bell. `onAlfaNotificationPushed` is announced for it as
for any other notification, so your own listener hears your own notifications too. When the matter is over, call
`NotificationHelper::clear($dedupKey)` to move it to the history.

**What can go wrong.** If the notification cannot be written, the error reaches your code: decide there whether
your work goes on without it. If you push from inside a save that is later undone, nothing is written.

## Dashboard cards

A **card** is a box on Alfa Commerce's Dashboard: a figure, a list, a chart. Alfa's own cards are declared through
the same event as a plugin's.

Alfa's own cards read figures that their own job keeps: the row of figures (orders today, orders waiting, today's
takings, units running low) and the takings chart are worked out by the job "Compute the Dashboard's figures" every
hour, and again when the Dashboard is opened on figures that are out of date (see
[Stored results](../architecture/stored-results.md)). The latest orders and the background-work card are read live,
a few rows each.

### onAlfaCollectCards

**When it fires.** Each time the Dashboard is drawn, and each time a request needs its attention tiles (a tile's
Check again, Update all, the follow of a run while the Dashboard is open). The cards are kept for five minutes for each
viewer, language, set of permissions, reporting period and run of the kept figures, so the data of a card that is not
`live()` is worked out once in that time, and figures worked out again are never served from cards drawn over the
figures before them. Alfa's own attention strip and background-work card are live, so the event is asked again on
every draw and your handler runs each time: keep it cheap, and put the queries in the function you hand to
`setLayoutData()`.

**Who receives it.** Announced to everyone. Alfa loads the `alfa` group first.

**What you are given.** `CollectCardsEvent` (`administrator/src/Event/Card/CollectCardsEvent.php`).

| Method | Meaning |
|---|---|
| `screen()` | The screen being built. It is `dashboard` (`CardRegistry::SCREEN_DASHBOARD`). |
| `top($contributor, $id, $title)` | A card across the full width, above everything. |
| `metrics($contributor, $id, $title)` | A card in the row of figures. |
| `main($contributor, $id, $title)` | A card in the wide column. |
| `side($contributor, $id, $title)` | A card in the narrow column beside it. |
| `bottom($contributor, $id, $title)` | A card across the full width, at the end. |
| `addCard($contributor, DashboardSurface $surface, $id, $title)` | The same, with the place held in a variable. The places are the cases of `DashboardSurface`: `Top`, `Metrics`, `Main`, `Side`, `Bottom`. |
| `attention($contributor, $id)` | A tile of the attention strip. See [The attention strip](#the-attention-strip). |
| `getCards()`, `tiles()` | For Alfa. Do not call them. |

`$contributor` is your plugin's name, `group.element`. `$id` is a name of your own for the card. `$title` is a
language key. Each of the card methods returns the card, an `AdminCard` (`administrator/src/Card/AdminCard.php`), and
you go on with:

| Method on the card | Meaning |
|---|---|
| `setLayout($name)` | The layout that draws the card. Required: a card without a layout is dropped. `card.metric` is Alfa's own figure tile, which you may use. A layout of your own is a file under your plugin's `layouts` folder: `cards.notes` is `layouts/cards/notes.php`, and it is read there first. Alfa's own card layouts are found as Joomla finds the component's layouts, so an administrator template overrides one at `html/layouts/com_alfa/card/metric.php`, for core's cards and for yours that use it. |
| `setLayoutData($data)` | What the layout draws from: an array, or a function that returns one. Prefer a function, so that the queries run only when the card is drawn. |
| `ordering($number)` | The position in its place, lower first. Alfa's own cards use numbers between 90 and 400. Without it, 500. |
| `width($percent)` | How much of the row the card asks for, 5 to 100. Without it, 25. |
| `subtitle($key)` | A language key for the line under the heading. |
| `icon($name)` | An icon the layout knows. `card.metric` knows `receipt`, `clock`, `coins`, `box` and `list`. |
| `url($url)` | Where the card links. |
| `when($function)` | A function that returns `false` to hide the card from the current viewer, for example by a permission. |
| `live()` | Work the card out on every request and never from the five minute copy. |

**What you are expected to do.** Return at once when the screen is not one you know. Otherwise declare your cards.

```php
use Alfa\Component\Alfa\Administrator\Card\CardRegistry;
use Alfa\Component\Alfa\Administrator\Event\Card\CollectCardsEvent;

public function onAlfaCollectCards(CollectCardsEvent $event): void
{
    if ($event->screen() !== CardRegistry::SCREEN_DASHBOARD) {
        return;
    }

    $event->metrics('alfa.thanks', 'thanks.sent', 'PLG_ALFA_THANKS_CARD_TITLE')
        ->ordering(600)
        ->setLayout('card.metric')
        ->subtitle('PLG_ALFA_THANKS_CARD_SUB')
        ->setLayoutData(fn (): array => ['value' => (string) $this->countThanks()]);
}
```

`countThanks()` stands for a method of your own. The layout `card.metric` shows the entry `value` as the figure. A
card that reads the whole shop in a request makes the Dashboard as slow as that reading: for a figure over the whole
shop, keep it as a stored result and show it as a tile (below).

**What happens next.** Alfa drops the cards the viewer may not see, sorts the rest and draws each with its layout.
It loads your plugin's language file when it draws your card.

**If you are missing or you fail.**

| What happened | What Alfa does |
|---|---|
| Your handler throws an error | Logs it (categories `com_alfa.plugins` and `com_alfa.cards`). The other cards are drawn. |
| Your data function throws an error | Hides your card and logs it (category `com_alfa.cards`). |
| Your data function returns an empty array | Does not draw the card. This is how a card says "nothing to show". |
| The card has no layout | Drops the card. |

## The attention strip

The attention strip is the card at the top of the Dashboard, **Worth a look**: one tile for each thing that asks for a
decision, core's and the plugins' alike. A tile is drawn only while its result has something to act on, and the strip
only while at least one tile is: a quiet shop opens on its figures.

### What staff see

**One shape for every tile.** What kind of trouble it is (a few words above the figure), how much (the figure), what
that means (one sentence), at most three lines of detail, the largest first, then "and N more" leading to the tile's
link, and a foot: when its data was taken, **Check again**, and last the link to where it is dealt with, with its
arrow. Its tint is its weight: red, amber or blue.

**When its data was taken.** The foot's first line says where the tile's stored result stands: "Checked 9 minutes ago
(30/11, 12:30)", "Checked 9 minutes ago (30/11, 12:30); changed since" when it is out of date, "Waiting; starts at 30/11, 12:35"
or "Waiting; starts shortly" while its job waits, "A check is running, 40% done." while it runs, "The last check failed:" and the
reason, or "Not checked yet.".

**Check again.** It runs the job of that tile's result alone, due at once, as the result's owner (a plugin's job as the
plugin), or joins the run that already waits (a run already under way checks once more from the start when it ends),
and comes back to the Dashboard. The tile then shows its check
running, and its new result once it ends. While its check waits for a start ahead, the button reads **Check now** and
starts that run at once. While its check runs, or is due and waits to be picked up, the tile offers no button.

**The line under the title.** It says how fresh everything the page shows is, as one moment: the oldest finish of the
checks the page reads (its figures, and the stored check of each tile the viewer may see), so it never claims more
than is true: "Dashboard figures updated 9 minutes ago (30/11, 12:30)." It adds "Changes were made since." when one
is out of date, and the check's name with "failed last time:" and the reason when one failed. After a dot comes **Update all**,
whose title says what it does. Update all runs every check the page reads, each due at once and each joining a run
of its kind that already waits or runs; it starts them in the background and says how many it started. While any check
runs, the line counts them ("Updating: 3 of 5 checks done.") and offers no Update all. A check whose job waits for a
start ahead is not counted as running: its tile says when it starts, and a change it waits to take in counts as
"Changes were made since."

**The page follows the runs.** While a check runs, the open Dashboard asks every 3 seconds, for at most 30 minutes,
whether one has ended, and draws the tiles and the line again in place as each ends. A check that waits for a start
within 30 minutes is followed from that start, so looking at the page never starts it early; one that starts later is
followed by the next load of the page. A page hidden and shown again asks for a new stretch of 30 minutes. The runs
themselves are worked by the engine, which the open page asks for at each start (see
[Background work](../architecture/background-work.md#what-makes-the-engine-run)).

**Tiles per row.** The strip puts as many tiles in a row as its width holds at a tile's least width (16.25rem, about
260 pixels), chosen among the counts that keep its rows balanced for its number of tiles: one or two a row, every count
that fills all its rows, half the number rounded up, or all of them in one row. Six tiles go one, two, three or six a
row as the strip widens; five go one, two, three or five; seven go one, two, four or seven. From two a row up, every
row is as tall as its tallest tile; in one column, as at a phone's width, each tile keeps its own height. A row holds
at most 16 tiles.

### Core's tiles

Core declares its tiles through the same event, a hundred places apart:

| Place | Owner and id | The tile | What it reads | Who sees it |
|---|---|---|---|---|
| 100 | `core.com_alfa:unfulfilled` | Paid, not shipped | The Dashboard's figures | Who may view orders |
| 200 | `core.com_alfa:promo` | Promotion losing money | The Dashboard's figures | Who may view orders and cart rules |
| 300 | `core.com_alfa:unpaid` | Placed, not paid | The Dashboard's figures | Who may view orders |
| 400 | `core.com_alfa:gateway` | One gateway failing | The Dashboard's figures | Who may view orders |
| 500 | `core.com_alfa:failed` | Failed payments | The Dashboard's figures | Who may view orders |
| 600 | `core.com_alfa:refunds` | Refunds rising | The Dashboard's figures | Who may view orders |
| 700 | `core.com_alfa:reconciliation` | Reconciliation | The orders' reconciliation check | Who may view orders |
| 800 | `core.com_alfa:bestseller` | Bestseller running out | The Dashboard's figures | Who may view orders and items |
| 900 | `core.com_alfa:outofstock` | Out of stock | The Dashboard's figures | Who may view orders and items |
| 1000 | `core.com_alfa:prices` | Prices | The price check | Who holds `core.admin` on Alfa Commerce |
| 1100 | `core.com_alfa:stock` | Stock | The inventory audit | Who holds `core.admin` on Alfa Commerce |

A tile that reads the figures shows the finding the figures keep for the viewer's reporting period (7, 30 or 90 days),
or for no period. The best seller running out is looked for among every product sold in the period, and the promotion
losing money among every rule used in it; each names the worst one and how many more there are. The tiles of the
three checks list their largest kinds of finding as lines, each leading to its own part of the check (a section of the
price check or of the inventory audit, the orders list with its Reconciliation or Overpaid filter), and the check's
page as their link.

### A tile of your own

A plugin's tile is declared with the same calls core's are, and reads a [stored result](../architecture/stored-results.md)
of its own: a result that the plugin's own job keeps. The example plugin, `plg_alfa_example`, shows the shop's units
low on stock this way:

```php
use Acme\Plugin\Alfa\Example\Result\LowStockResult;
use Alfa\Component\Alfa\Administrator\Card\AttentionTile;
use Alfa\Component\Alfa\Administrator\Card\CardRegistry;
use Alfa\Component\Alfa\Administrator\Event\Card\CollectCardsEvent;
use Alfa\Component\Alfa\Administrator\Helper\AlfaHelper;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Router\Route;

public function onAlfaCollectCards(CollectCardsEvent $event): void
{
    if ($event->screen() !== CardRegistry::SCREEN_DASHBOARD) {
        return;
    }

    $event->attention('alfa.example', 'lowstock')
        ->reads(new LowStockResult())
        ->ordering(950)
        ->when(static fn (): bool => AlfaHelper::can(section: 'items', action: 'view'))
        ->shows(static function (AttentionTile $tile, array $status): void {
            $low = LowStockResult::counts(summary: (array) ($status['summary'] ?? []))['low'] ?? 0;

            if ($low === 0) {
                return;
            }

            $tile->severity('info')
                ->kind(Text::_('PLG_ALFA_EXAMPLE_TILE_KIND'))
                ->figure(number_format($low, 0, Text::_('DECIMALS_SEPARATOR'), Text::_('THOUSANDS_SEPARATOR')))
                ->sentence(Text::plural('PLG_ALFA_EXAMPLE_TILE_SENTENCE', $low))
                ->link(Text::_('PLG_ALFA_EXAMPLE_TILE_GO'), Route::_('index.php?option=com_alfa&view=items&filter[stock]=low', false));
        });
}
```

`attention()` returns an `AttentionTile` (`administrator/src/Card/AttentionTile.php`). Declare it once:

| Method on the tile | Meaning |
|---|---|
| `reads(StoredResult $result)` | The stored result the tile reads. Its state is the tile's "Checked ..." line, and its job is what the tile's Check again and the Dashboard's Update all run. Required. |
| `shows(callable $content)` | How the tile reads the result: `fn(AttentionTile $tile, array $status): void`, given the result's status (`StoredResult::status()`: `state`, `summary`, `failure` and the rest). It fills the tile with the calls below. Required. A tile it leaves without a kind is not drawn, which is how a result with nothing to act on stays off the strip. |
| `when(callable $visible)` | `fn(): bool`. `false` hides the tile from this viewer, who then has no Check again of it either, and Update all does not run its check for that viewer. |
| `ordering(int $place)` | Its place among the tiles, ascending. Core's run from 100 to 1100 in hundreds, so a number between two of them places a tile between them: 950 goes between Out of stock and Prices. Without it, 5000, after core's. |

And inside `shows()`, on the tile it is handed:

| Method | Meaning |
|---|---|
| `kind(string $kind)` | What kind of trouble it is, in a few words: the line above the figure. Plain text, in the reader's language. Without it, the tile is not drawn. |
| `figure(string $figure)` | How much, grouped as the reader's language groups numbers. |
| `sentence(string $sentence)` | What the figure means, in one sentence. |
| `line(string $text, string $url = '')` | One line of detail, the largest first; the strip shows three and "and N more", which leads to the tile's link. A line may lead somewhere of its own. |
| `link(string $label, string $url)` | Where to go and deal with it, routed: the tile's link, last in its foot. `''` leaves the tile without a link, for a viewer who may not open the page. |
| `severity(string $severity)` | Its weight, as its tint: `danger` (red), `warning` (amber, the default) or `info` (blue). Any other word throws an `InvalidArgumentException`. |

Tiles are drawn by their place, then by contributor, then by id. The first tile an owner declares under an id is the
one kept.

**Bounded.** The strip reads each stored result's status once a request, for every tile that reads it, and `shows()`
reads nothing else: it is handed everything it may read. Work over the whole shop belongs in the result's job.

**If you are missing or you fail.** A tile whose `shows()` or `when()` throws is left out, and the failure is written to
the log once a request (category `com_alfa.cards`); the strip is drawn without it. A tile without `reads()` and
`shows()` is never drawn. A result never worked out has no summary, so a tile that reads only its counts stays off the
strip until the first run.

## Setup checks

The **setup checklist** is the card on the Dashboard, **Finish setting up**, that tells a new shop owner what is still
missing before the shop can take an order. A **check** is one line of it. A check does not remember that it was done:
each time the checklist's job runs, the check looks at what is true then.

The checklist is a [stored result](../architecture/stored-results.md): its job, "Check the store setup", runs every
check one at a time and keeps each line, and the card, the tick beside the Dashboard's title and the notification of
missing required steps read what it kept. No page runs a check.

### onAlfaCollectSetupChecks

**When it fires.** When the checklist's job runs: every 6 hours, at once after a change that may alter a check (a save
in the administrator that may change it, a save of Alfa Commerce's Options or of a site menu item, a plugin saved or
switched, an Alfa extension installed, updated, uninstalled, enabled or disabled), 5 minutes after a product's save,
and when staff press **Check again** on the card or a line's **Create for me**. See
[Stored results](../architecture/stored-results.md#when-it-is-used).

The job runs under whatever gives the engine its turn: an administrator page, a storefront page, an API call or the
console command. So a check reads the database, the component's or Joomla's configuration and its own settings, never
the request, the session or the administrator's router.

**Who receives it.** Announced to everyone. Alfa loads the `alfa` group first. Alfa's own checks are already in the
event when you receive it.

**What you are given.** `CollectSetupChecksEvent` (`administrator/src/Event/Setup/CollectSetupChecksEvent.php`).

| Method | Meaning |
|---|---|
| `add($contributor, $id, $label)` | Adds one check and returns it. `$contributor` is your plugin's name, `$id` a name of your own such as `thanks.message`, `$label` a language key. |
| `getChecks()` | For Alfa. Do not call it. |

On the check, a `SetupCheck` (`administrator/src/Setup/SetupCheck.php`), you go on with:

| Method on the check | Meaning |
|---|---|
| `probe($function)` | The test. Required: a check without one is dropped. The function returns `true` (done) or `false` (missing), or one of `SetupCheck::STATE_PASS`, `STATE_FAIL`, `STATE_WARN`. Keep it cheap. |
| `tier($tier)` | `SetupCheck::TIER_REQUIRED` (the shop cannot take an order without it), `TIER_RECOMMENDED` or `TIER_OPTIONAL`. Without it, required. |
| `reason($key)` | A language key that says why it is missing and what to do. |
| `cta($url)` | The administrator address where the task is done, as a plain `index.php?...` address. |
| `priority($number)` | The position in the list, higher first. |
| `tour($uid)` | The id of a guided tour that teaches the task. |
| `note($function)` | A sentence the line says in every state, done or not: `fn(): string`, a language key, or `''` for none. |
| `provision($function)` and `choice($name, $label, $options)` | A one-click fix and the questions it asks first. See "Not documented yet". |
| `reasonArguments($arguments, $unnamed)` | Names what the reason is about. `$arguments` is a function that returns the values for the placeholders of the reason's language string: each a plain text (a name, a code; the checklist escapes it) or a value made by `NotificationText` (`key()`, `plural()`, `number()`, `content()`, `join()`), which is said in the language of whoever reads the checklist. The job keeps the values when it runs, so words that are the shop's own are best given as keys. `$unnamed` is a language key without placeholders, said instead when the values cannot be read. `reasonFor()` and `reasonArgumentsNow()` are for Alfa: do not call them. |

**What you are expected to do.** Add a check only for something the shop owner must set up for your plugin to work.

```php
use Alfa\Component\Alfa\Administrator\Event\Setup\CollectSetupChecksEvent;
use Alfa\Component\Alfa\Administrator\Setup\SetupCheck;

public function onAlfaCollectSetupChecks(CollectSetupChecksEvent $event): void
{
    $event->add('alfa.thanks', 'thanks.message', 'PLG_ALFA_THANKS_SETUP_LABEL')
        ->tier(SetupCheck::TIER_RECOMMENDED)
        ->reason('PLG_ALFA_THANKS_SETUP_REASON')
        ->cta('index.php?option=com_plugins&view=plugins&filter[folder]=alfa&filter[element]=thanks')
        ->probe(fn (): bool => trim((string) $this->params->get('message', '')) !== '');
}
```

The sample tests one of the plugin's own settings, `message`.

**What happens next.** The job runs every test, one step for each check, and keeps the lines as language keys with
their values, so one kept checklist serves every administrator language. The card shows your line as done or as
missing, with your reason and a link to your address, and says when the checklist was checked.

**If you are missing or you fail.**

| What happened | What Alfa does |
|---|---|
| Your handler throws an error | Logs it (categories `com_alfa.plugins` and `com_alfa.setup`). The other checks are collected. |
| Your test throws an error, or your line cannot be read (its choices or its reason's values) | Keeps the check as not checked: the state `warn`, never done, so a required one counts as missing; the reason "This step could not be checked:", why in short, and "The next check of the setup tries it again."; no fix offered. The failure is logged (category `com_alfa.setup`) with your plugin's name. The other checks run and the run finishes. |
| The check has no test | Drops the check. |

## The other collecting events

These events also ask "who adds something?". Each is described where it is used.

| Event | What a plugin adds | Where it is described |
|---|---|---|
| `onAlfaBuildMenu` | An entry or a heading in the Alfa Commerce menu | [Creating an Admin Panel](../plugins/admin-panels.md#onalfabuildmenu) |
| `onAlfaGetAccessActions` | A permission on the Permissions tab | [Creating an Admin Panel](../plugins/admin-panels.md#onalfagetaccessactions) |
| `onGetToolActions` | A tool on the Tools screen | [Extending Admin Screens](../plugins/admin-screen-plugins.md#other-things-a-plugin-can-add) |
| `onExecuteToolAction` | Runs that tool. Addressed to your plugin alone. | [Extending Admin Screens](../plugins/admin-screen-plugins.md#other-things-a-plugin-can-add) |
| `onClearData` | Removes the data your plugin owns. Addressed to your plugin alone. | [How events reach a plugin](./how-events-reach-a-plugin.md#addressed-to-one-plugin-targeted) |
| `onCollectDocumentTypeProviders` | Document types | [Document events](./document-events.md#oncollectdocumenttypeproviders) |

## What can go wrong

| What you see | The usual cause |
|---|---|
| `onAlfaNotificationPushed` arrives later than the push | The push was made inside a save. The event waits for the whole save to finish. |
| Your card or your check shows `PLG_...` | Your plugin's language file does not hold the key, or is not loaded. See [Extending Admin Screens](../plugins/admin-screen-plugins.md#your-own-language-file). |
| Your card does not change for some minutes | The Dashboard keeps its cards for five minutes. Use `live()` only for a card that must be current. |
| Your card is missing and there is no error on the page | Its data failed or was empty, or it has no layout. Look in the log, category `com_alfa.cards`. |
| Your tile never shows | Its result has nothing to act on, was never worked out (its job has not run yet), or `shows()` left the tile without a kind. A tile without `reads()` or `shows()` is never drawn. |
| Your tile is missing and the log, category `com_alfa.cards`, says it "is left out" | Its `shows()` or `when()` threw an error |
| Check again on your tile says "The check could not be started; the log says why." | Your result's job could not be asked for: your plugin is disabled, or does not declare the job its result names |
| Your check says "This step could not be checked" | Its test threw an error, or its line could not be read. The log, category `com_alfa.setup`, says why; the next run of the checklist tries it again. |
| Your check answers differently on a storefront page than in the administrator | It reads the request, the session or the administrator's router. The checklist's job runs under whatever gives the engine its turn. |

## Not documented yet

- The other methods of `NotificationHelper` (reading, dismissing, the bell itself). The builders of
  `NotificationText` are on [Notifications](../services/notifications.md#the-words-notificationtext).
- The data a card layout of your own receives, beyond the entry `value` that `card.metric` reads.
- The one-click fix of a setup check (`provision()`, `choice()`) and guided tours.
- Tools in full (`onGetToolActions`, `onExecuteToolAction`) and `onClearData` in full.
- A plugin's own setup step that must read the administrator application: no way is offered; such a step fails alone
  under another trigger and is kept as not checked.
