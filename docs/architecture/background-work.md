---
sidebar_position: 10
title: Background work
description: How Alfa Commerce records follow-up work with a save, runs it, tries it again, finishes it and shows its outcome on the Background screen, how it keeps long work out of the requests people wait for, and what an extension can and cannot do with it.
---

# Background work

<AlfaVersion verified="3.0.0" />

**Background work** is work that Alfa Commerce owes after a change was saved, or long work that cannot fit in one
request. Alfa writes it down in the database first and carries it out afterwards. Staff see it on the
**Background** screen (System, **Background** in the Alfa Commerce menu).

Alfa has it for two reasons. So that nothing is lost and nothing is done twice: an e-mail must not go out for a change
that was undone, and a closed browser or a server restart must not lose a document, an e-mail or a plugin's reaction.
And so that nobody waits for work that is not theirs to wait for: a slow mail server must not hold an order, and a
change that reaches the whole catalogue must not hold the page that saved it.

```mermaid
sequenceDiagram
    autonumber
    actor Person as Shopper or staff
    participant Alfa as Alfa Commerce
    participant Later as A later request
    Person->>Alfa: Changes something (for example, an order's status)
    Alfa->>Alfa: Writes the change and, with it, the work it owes
    Note over Alfa: The save is final here
    Alfa->>Alfa: Carries out the work, one piece after the other
    Alfa->>Person: Shows the result
    Later->>Alfa: Any page, API call or cron run
    Alfa->>Alfa: Carries out what the first request did not finish
```

The words "the save is final" (the **commit**), "transaction" and "lock" are explained in the
[glossary](../reference/glossary.md).

## What an extension author must know first

**A plugin of an `alfa` group declares tasks and jobs of its own, asks for them through `BackgroundWork::of($this)`
and runs them in public methods named as the events. The engine runs them as it runs Alfa's own.**

- Every task and job has an **owner**: `com_alfa` for Alfa's own work, or the plugin that declared it, as
  `group.element`. A plugin reaches its own work only, never another plugin's and never Alfa's.
- A plugin declares its work in `onAlfaDeclareWork`; asking for a name it does not declare is refused at once.
- `BackgroundWork` and the classes and events beside it are what an extension uses: see
  [Background work of a plugin](../plugins/background-work-plugins.md). The other classes that make up the engine
  are internal. This page names a few files at the end so that you can find them and read them. They are not there
  to be called, and their methods and arguments can change in any release.

What an extension can do is listed under [What an extension can do](#what-an-extension-can-do). In short: its code
can run inside work that Alfa creates, and a plugin of an `alfa` group runs work of its own, once or every so often.

## What it does

There are two shapes of background work.

| | A task | A job |
|---|---|---|
| In plain words | One small piece of follow-up work that a saved change owes: "this order changed status, so send this e-mail" | Long work over many records, done a part at a time: "rebuild the search entry of every item" |
| The technical name | A **single** (the table says `type = single`) | A **job** (`type = job`) |
| Tied to a save | Yes. It is written in the same save as the change. If the change is undone, the task is gone with it. | Only when it is asked for inside a save: then it is written with that save. Otherwise it stands on its own. |
| When it first runs | In the same request, right after the save is final. An e-mail of a request somebody waits for is the exception: the engine sends it (see [When it first runs](#when-it-first-runs)). | When the engine next runs (see [What makes the engine run](#what-makes-the-engine-run)) |
| How it runs | In one go | In parts (**chunks**), each part's progress saved as a whole or not at all |
| How many at once | Any number | One waiting or running job for each thing it covers. A second request for the same thing joins the first. |
| If the outcome cannot be known | It is **held** for staff | Cannot happen: an unfinished part is done again from the last saved place |

Both are rows of one table, `#__alfa_tasks`. The [database page](./database-schema.md) describes the tables.

### What a request does, and what it leaves to the background

A request that somebody waits for (a shopper's page, a member of staff's save, an API call) does only work whose cost
is known before it starts, and leaves the rest to the background:

- **Bounded work in the request.** Work a request may do is weighed first against a bound that the code names. A
  change of prices works out the price index rows it reaches in its own request only while they fit 2,000 rows
  (`PriceIndexWorkPolicy::INLINE_ROWS`) and one second (`INLINE_SECONDS`); past that, the products are marked owed and
  the job "Rebuild catalogue projections" works them (see [Pricing](../services/pricing.md)). The Inventory audit
  repairs a listed selection of up to 50 products in the request (`StockRepairJob::INLINE_MAX`); more than that, and a
  whole section, is a job (see [Stock](../services/stock.md#the-stock-audit)).
- **Everything longer is a job.** A job runs in parts of about 100 milliseconds each, in the turns of the engine,
  never in the request that asked for it. The request answers at once; where staff asked for the work, the message
  says that it follows in the background.
- **No mail server in a request somebody waits for.** The e-mails of an order's placement, of an order created over
  the REST API and of a payment provider's return or notification are sent by the engine (see
  [When it first runs](#when-it-first-runs)).
- **Pages read what was kept.** The Dashboard's figures and tiles, the price check, the Inventory audit, the setup
  checklist and the orders' reconciliation filters read results their own jobs keep. No page works out a check of the
  whole shop while it is served: see [Stored results](./stored-results.md).
- **Every limit has a name and a kind.** A limit is a constant in the code: a work bound of one request (as above), a
  display limit (a list that shows its first rows says how many more there are), a retention (how long something is
  kept) or a safety limit (a run stops after so many steps that only failed). The engine's own turns are bounded the
  same way (see [What makes the engine run](#what-makes-the-engine-run)).

## When it is used

Alfa creates tasks at these moments:

| Moment | The tasks written with it |
|---|---|
| An order's status changes | Up to five, in this order: the stock movement, the download access, the documents, the status e-mail, the plugins' reaction. Each is written only when it has something to do: no e-mail task for a status that tells nobody, no plugin task when no plugin listens. |
| An order is placed | The download access of its first status, and the order confirmation e-mail |
| A payment that takes money in changes its status | The download access, when the payment became completed. The documents of the status the order is in. And, when the payment method maps that payment status to an order status, the move of the order's status. The status change it makes then writes its own tasks. |
| A shipment changes its status and the shipping method maps that status to an order status | The move of the order's status. The status change it makes then writes its own tasks. |
| A refund of a payment is settled, or a settled refund's amount changes | Marking that payment refunded, when its settled refunds cover it |
| A stock plugin refuses on purpose the stock movement of a document | One task for that document, which waits for staff |
| A card dispute of a payment is saved | The plugins' reaction (`onAlfaDisputeChanged`), when a plugin listens. When the shop has a store e-mail address: the staff e-mail of the dispute when it is first recorded and when it is decided, and the job that reminds staff three days before its evidence is due. |
| A notification is raised while something is being saved | The notification, written as soon as the save is final |
| A task or job of a plugin ends, and the plugin has a public `onAlfaWorkSettled` | The task that tells it (`work.settled`), written in the same save that ends the work |

Alfa creates these jobs. The name in quotes is the one the Background screen shows.

| Job | What it does | When it is asked for |
|---|---|---|
| `price.set.prepare`, "Prepare the list prices of a pricing context" | Prepares the list prices of a pricing context that is new to the shop, or its next generation | One job a context, its scope `price.set.prepare:<context id>` |
| `price.index.tidy`, "Remove the price index's replaced and ended prices" | Removes the generations of the price index that a newer one replaced and the periods that ended. It also switches live the prepared generations that wait for nothing. | Once a day, and after each switch |
| `catalogue.rebuild`, "Rebuild catalogue projections" | Rebuilds the catalogue entries (prices, item field values, search entries) of the items that are owed | When a change leaves items owed, and from Tools |
| `search.rebuild`, "Rebuild the search index" | Rebuilds the index of the search engine set in Options | When staff ask for it on Tools, one job an engine |
| `search.words`, "Build the shop's search index" | Writes the words of every product the shop's own search index owes | Every hour, after a change of the search settings, and from Tools |
| `stock.effects.drain`, "Apply outstanding stock movements" | Applies the stock movements that are still owed | Whenever a movement is found owed |
| `stock.repair`, "Repair the stock figures of the products a stock audit section lists" | Repairs the stock figures of the products an Inventory audit section lists, one after the other. It stops at the first product that refuses; a repair the database stopped is tried again | Repair all on the Inventory audit page |
| `media.thumbnails.recreate`, "Recreate thumbnails" | Makes the gallery's thumbnails again, missing ones or all | From Tools |
| `media.fetch`, "Fetch images given by address" | Fetches the images a REST API write gave by their address (see [Catalogue](../api/catalogue.md#images-given-by-their-address)) | One job a write |
| `tasks.prune`, "Delete finished tasks" | Deletes the finished tasks and jobs that are old enough | Every hour |
| `order.dispute.remind`, "Dispute deadline reminder" | Reminds staff three days before a card dispute's evidence is due | One job a deadline |
| `outbound.deliver`, "Outgoing notifications" | Tells a consumer of the shop's changes what it is owed (see [Outgoing notifications](../api/notifications.md)) | One job a consumer |
| `discount.reach`, "Check a discount rule's reach" | Counts the products a discount rule reaches | When the Reach card's estimate is more work than the form's request may do |
| `places.names`, "Download the names of the countries and regions in a language" | Writes the names of the countries and regions in one content language other than English, from that language's file on `cdn.alfacommerce.gr`, never over a name the shop changed. A download that fails changes nothing: the language keeps its names, and the job is tried again an hour later, a day later after that, and once a day after the runner gives up, until the names come. | One job a language, about "The names of the countries and regions in ...", the language named by its title: at the installation and at an update that brings another version of the list, when a content language is added, and after a country's regions are loaded |
| `places.regions`, "Bring a new version of the countries and regions list to the regions of a country" | Loads a country's regions again from its file on `cdn.alfacommerce.gr`: the regions the new version adds come unpublished, the names and codes the shop changed stay, nothing is deleted. A download that fails changes nothing and is tried again an hour later, then at longer waits, and once a day after the runner gives up, until the file comes. | One job a country whose regions the shop loaded, about "The regions of ...", the country named in the screen's language: at the update that brings another version of the list |
| `places.order`, "Order of the countries and regions in a language" | Makes the order the **Countries/Regions** list pages through in one content language: every country by its name in that language, each followed by the places inside it. Until it is made, the list shows the places in the order of their ids | One job a content language, when its order was never made: a new shop, the update that brings it, a content language added |
| `cart.retention`, "Delete the carts past their retention" | Deletes every cart nobody has touched for longer than its retention: 7 days for an empty cart, 90 days for a cart with items; and the checkout details a visitor without an account left, once nothing uses them | Once a day, and **Purge expired carts** on the Carts list |
| `stock.alerts`, "Back-in-stock e-mails of a product" | Writes the back-in-stock e-mail of each waiting request of one product or variant (see [Back-in-stock alerts](../services/stock-alerts.md)) | One job a product or variant, when its stock rises while somebody waits |
| `stock.alerts_daily`, "Daily check of back-in-stock requests" | Deletes the sent requests past the days they are kept and those whose e-mail can no longer be sent, and looks again at the products that came back in stock while they could not be bought | Once a day |
| `price.audit`, `stock.audit`, `setup.checklist`, `order.reconciliation`, `dashboard.figures` | Work out the price check, the inventory audit, the setup checklist, the orders' reconciliation and the Dashboard's figures, and keep them | By their schedules and after the changes they read: see [Stored results](./stored-results.md) |

The changes a consumer is owed are written in the save of the change itself, as a task is. A plugin of an `alfa`
group asks for the tasks and jobs it declares, under its own names (see
[Background work of a plugin](../plugins/background-work-plugins.md)).

**The cart retention.** One run measures every cart's silence from the same moment, read when it begins, and walks
the expired carts in bites, after the last cart of the bite before. A cart a shopper touches while it runs is left
alone. Each cart goes, with its lines, its chosen options and its held coupon codes, in a transaction of its own; an
order is never touched, since a cart that became an order was removed when the order was placed. The details a visitor
without an account typed at its checkout go with it, unless an order, another cart or an account uses them, and the
run then takes such details left behind with no cart. Its report says how
many carts it deleted, how many it left in use and how many it examined. **Purge expired carts** asks first, then asks
for the job at once (or joins the run that waits or runs) and opens its progress on the Background screen.

**The search index rebuild's finish.** When the walk of the catalogue ends, the finish takes three steps: what was
saved while the walk ran is written again; then the engine is waited for until it has applied what it acknowledged,
each step waiting at most what its turn of the engine has left, in a window of 20 seconds
(`SearchRebuildJob::FINISH_TIMEOUT`) counted across the steps from the first; last, the new index is switched in once.
A window that ends with the engine still unsettled fails the step ("... had not applied the new search index within
20 seconds; it is waited for again on the next try, and the index in use stays until then."), and its retry waits in
a window of its own.

The picture of a status change, with each task in its place, is on [Event flows](../events/flows.md).

## The life of a task

### The states

The column `state` holds one of these words. The Background screen shows a failed task as **Failed** and a held one
as **Outcome unknown**.

| State | What it means |
|---|---|
| `pending` | Written and waiting: for its first run, or for its next try |
| `running` | One worker has taken it and is doing it now |
| `done` | The work ended normally |
| `failed` | The work failed and Alfa will not try it again by itself. It waits for staff. |
| `held` | Nobody can know whether the work took effect. Alfa will not try it again by itself. It waits for staff. |
| `resolved` | Staff closed it: by Resend, by Run again, or by Mark resolved |
| `cancelled` | A plugin's task cancelled while it waited: by the plugin, by staff (**Cancel**), or because the plugin was uninstalled |

```mermaid
stateDiagram-v2
    [*] --> pending: written in the same save as the change
    pending --> [*]: the change is undone, the task is gone with it
    pending --> running: taken right after the save is final, or later by the engine
    running --> done: the work ended normally
    running --> pending: it failed, this kind is tried again, a wait follows
    running --> failed: it failed for good, or this kind is never tried again
    running --> held: the outcome cannot be known
    failed --> resolved: staff Resend, Run again or Mark resolved
    held --> resolved: staff Resend, Run again or Mark resolved
    pending --> cancelled: a plugin's task, cancelled by the plugin, by staff or at its uninstall
    done --> [*]: deleted after 7 or 30 days
    resolved --> [*]: deleted after 30 days
    cancelled --> [*]: deleted after 30 days
```

Alfa's own tasks are never cancelled. A kind of work may be cancelled only when its policy says so
(`TaskPolicy::$cancellable`, `JobPolicy::$cancellable`): a plugin's task and a plugin's job always do (`PluginTask`,
`PluginJob`), and none of Alfa's own work does, so the shop's own work is never stopped half way.
`WorkCancel::cancellable()` reads it, for staff and for the plugin alike.

### When it first runs

1. The task is written inside the save of the change. It is part of that save.
2. When the save is final, and Alfa's locks are released, the tasks of that save run in the order they
   were written, in the same request. The person who made the change waits for them, and sees the order with its
   stock moved and its documents issued.
3. If the request stops before that (a timeout, a closed connection, a server restart), the tasks stay `pending`.
   The engine picks up a task that never ran once it is 120 seconds old.
4. A request that is still busy with its own tasks keeps them for itself. If that request dies while it holds a
   task, the hold runs out after 15 minutes (900 seconds).

**The one exception: e-mails a request leaves to the background.** Nobody waits for a mail server. In a request that
somebody waits for, an e-mail task (the order confirmation, a status e-mail, a dispute e-mail) does not run at step 2:

| The request | Who would wait |
|---|---|
| An order is placed at the checkout, or from the order builder | The customer, or the member of staff |
| An order is created with its lines over the REST API | The other system |
| A customer comes back from a payment provider, and the order's pages ask the provider whether it was paid | The customer |
| A customer comes back from a carrier's page to the shipping plugin's return address | The customer |
| A payment or shipping provider sends its notification to the shop | The provider |

The e-mail task stays `pending`, marked as left to the background (the column `background` of `#__alfa_tasks`), and
is due for the engine at once: the 120 seconds of step 3 do not apply to it. The next turn of the engine sends it with
everything a task has (each recipient recorded as it is sent and never sent again, the tries, the hold for staff, the
entry on the order's History). The page the customer lands on asks for that turn once it has loaded, and so does
every other trigger of [What makes the engine run](#what-makes-the-engine-run), the turn an API request runs after
its answer among them. The tasks around it run in the request as before, in their order, and an e-mail that waits for
the one before it still waits.

A process that sends no mail (Joomla's **Send Mail** set to No) waits for no mail server: there the e-mail tasks run in
the request as before and record at once that nothing was sent, so that no other process sends them in its place.

A task is never scheduled for a later time on purpose. Running later is only the rescue, and the e-mails above.

### If it fails: each kind has its own rule

**Not every task is tried again.** Whether Alfa tries again by itself depends on the kind of task, and on what is
known about the failure:

| What happened | What Alfa does |
|---|---|
| The work failed and it is certain that nothing took effect, and this kind allows another try | Waits, then tries again |
| The same, but this kind never tries again | `failed` |
| The work says that another try cannot help | `failed` |
| Nobody can know whether the work took effect (an e-mail handed to the mail server with no answer) | `held` |
| The request stopped in the middle of the work, and doing this kind twice is harmless | Runs it again |
| The request stopped in the middle of the work, and doing this kind twice is not harmless | `held` |

Where a kind is tried again, the waits are fixed:

| Try that failed | Wait before the next try |
|---|---|
| 1st | 1 minute |
| 2nd | 5 minutes |
| 3rd | 30 minutes |
| 4th | 2 hours |
| 5th | 6 hours |
| 6th | 24 hours |
| 7th | No further try. The task is `failed`. |

So a task of such a kind is tried at most seven times.

### The kinds of task and their rules

The name in the first column is what the Background screen shows. The name in code style is what the API shows in the
field `handler`.

| Kind of task | What it does | Tried again by itself after a failure | If the request stopped in the middle | What staff can do when it is failed or held | Kept when done |
|---|---|---|---|---|---|
| Stock movement after a status change (`order.stock`) | Applies the stock movement the status change asks for. What it cannot apply is left to the job "Apply outstanding stock movements". | Yes, with the waits above, and a failure that stays raises a notice in the bell and stands on the Background screen under Needs attention. | Run again | Mark resolved | 7 days |
| Stock movement of a document that a stock plugin refused (`order.document_stock`) | Stands for a document whose stock movement a stock plugin refused on purpose. Run again tries the movement once the plugin allows it. | No. Its first run fails with the plugin's words and waits for staff. | Run again | **Run again**, Mark resolved | 30 days |
| Download access after a status change or a payment (`order.entitlements`) | Gives or takes away the order's download access, by the status the order is in when it runs | Yes | Run again | Mark resolved | 7 days |
| Documents after a status change or a payment (`order.documents`) | Issues the documents the status issues | Yes, for a failure such as a busy database. A document the shop's data refuses (no series, a missing tax number) raises its own alert and is not tried again. | Run again | Mark resolved | 7 days |
| Status e-mail (`order.status_email`) | Sends the e-mail of the status the order entered | Only for a recipient the mail server refused. Never for a recipient whose outcome is unknown, and never when Joomla's mail is switched off. | Held | **Resend**, Mark resolved | 30 days |
| Order confirmation e-mail (`order.placement_email`) | Sends the e-mail of the status the order was placed in | The same as the status e-mail | Held | **Resend**, Mark resolved | 30 days |
| Plugin reactions to a status change (`order.status_event`) | Calls each listener of `onOrderStatusChange`, one at a time | **Never** | Held | **Run again**, Mark resolved | 30 days |
| Dispute e-mail (`order.dispute_email`) | Sends staff the e-mail of a card dispute, to the shop's store e-mail address | The same as the status e-mail | Held | **Resend**, Mark resolved | 30 days |
| Plugin reactions to a dispute (`order.dispute_event`) | Calls each listener of `onAlfaDisputeChanged`, one at a time | **Never** | Held | **Run again**, Mark resolved | 30 days |
| Order status after a payment (`payment.automation`) | Moves the order to the status the payment's state asks for | Yes | Run again | Mark resolved | 7 days |
| Order status after a shipment (`shipment.automation`) | Moves the order to the status the shipment's state asks for | Yes | Run again | Mark resolved | 7 days |
| Payment refunded once its refunds cover it (`payment.refund_flip`) | Marks a payment refunded when its settled refunds cover it | Yes | Run again | Mark resolved | 7 days |
| Back-in-stock e-mail (`stock.alert_email`) | Sends the back-in-stock e-mail of one request, once. A customer who cannot buy the product now is sent nothing and the request waits again. | Only when the mail server refused it. Never when its outcome is unknown, and never when Joomla's mail is switched off. | Held | **Resend**, Mark resolved | 30 days |
| Notification after a save (`notice`) | Writes a notification raised during a save | Yes. A failure is only written to the log. | Written later by the engine | Mark resolved. It raises no notice, so only the Background screen shows it. | Deleted as soon as it is written |
| An extension told how its task or job ended (`work.settled`) | Calls the plugin's `onAlfaWorkSettled` with the task or job as it ended | Yes, with the waits above | Run again | **Run again**, Mark resolved | 30 days |
| A plugin's own task (the name it declares, under its own label) | What the plugin's `onAlfaRunTask` does | When the plugin says so (`WorkFailure::retry()`), and for an unexpected error when it declares the task `repeatable()` | Run again when `repeatable()`, otherwise held | **Run again**, Mark resolved | 30 days |

**A task of a deleted order.** The twelve kinds that belong to an order, every kind above but `stock.alert_email`,
`notice`, `work.settled` and a plugin's own task, follow one rule. When a run starts and the task's order no longer exists, the
task does none of its work and ends done, and its own history reads "not run, the order no longer exists": no e-mail
is sent, no listener is called, no stock moves. An order deleted after the run started is met as a failure of the
work (the status e-mail, the confirmation e-mail and the plugins' reaction to a status change fail that run), and the
next run, by itself or by staff's **Run again**, ends done by the rule. `payment.refund_flip` also ends done when its payment was removed. A dispute missing
while its order still exists fails `order.dispute_email` and `order.dispute_event`, for staff to see. A plugin's own
task about an order is not under this rule: `onAlfaRunTask` is called, and the plugin reads whether the order still
exists.

Why two kinds are never repeated by Alfa itself:

- **An e-mail whose outcome is unknown** may already be in the customer's inbox. Sending it again could deliver it
  twice. See [Order e-mails](./order-emails.md).
- **The plugins' reaction** runs code Alfa does not know. Alfa cannot tell what a listener that failed, or was
  interrupted, has already done. See `onOrderStatusChange` on
  [Order and cart events](../events/order-and-cart-events.md).

### Parts of a task

Three kinds of task have parts, and each part is recorded on its own as soon as its outcome is known:

- An e-mail task: one part for each recipient.
- The plugins' reaction: one part for each listener.
- A plugin's own task: the parts it names (see
  [Running a task](../plugins/background-work-plugins.md#running-a-task)).

A part recorded as done is never done again, not by an automatic try and not by Resend or Run again.

### What staff can do on the Background screen

A task that is `failed` or `held`, and a job that is `failed`, raise a standing notification, "Background work needs
attention", that links to the Background screen. It is a danger notice while an e-mail or a plugin reaction is among
them, otherwise a warning. Only staff who may use Tools see it.

| Button | Offered for | What it does |
|---|---|---|
| **Resend** | A failed or held e-mail task | Writes a new task that sends only to the recipients not recorded as sent. The old task becomes `resolved`. |
| **Run again** | A failed or held plugin reaction, a document's refused stock movement, a plugin's own task, or the task that tells a plugin how its work ended | Writes a new task that does only the parts not recorded as done: for a plugin reaction, it calls only the listeners not recorded as done. The old task becomes `resolved`. |
| **Mark resolved** | Every failed or held task | Closes the task with no action. A reason must be typed ("Why nothing more is needed", at most 500 characters). |
| **Cancel** | A plugin's task that waits | Cancels it at once, with a reason that must be typed, and tells the plugin how it ended (`onAlfaWorkSettled`). The row shows the button while the task runs too, but a running task is refused: it is done in one go, and stopping it half way would leave its effect unknown. A waiting task that a worker has just taken is refused the same way. |

A plugin's task or job is listed with its label in the plugin's own words and the plugin's name beneath it, and a
done job with its result. When the plugin cannot run a job, its row says why: the extension is disabled, or no longer
declares this work. A failed or held task, or a failed job, of a plugin that declares it urgent makes the notice a
danger notice.

Each button needs the permission to use Tools (`alfa.tools`). Nothing failed or held is ever run again without one of
these buttons.

### How its final state can be understood

**The task's own history.** Every task keeps a list of what happened to it: every try, every part, every button
staff pressed, with the time, what started it and the user. The Background screen shows it, folded under "History"
and its number of entries. The entries are:

| Entry | Written when |
|---|---|
| `done`, `failed` or `unknown` with the name of a part | A recipient or a listener ended |
| `done` | The whole task ended normally |
| `retry`, with the wait in seconds | The task failed and will be tried again |
| `failed` | The task failed and will not be tried again |
| `held` | The outcome cannot be known |
| `interrupted` | The engine found a task whose request stopped in the middle of it |
| `resent` or `run again`, with the id of the new task | Staff pressed Resend or Run again |
| `resolved`, with the reason | Staff pressed Mark resolved |
| `cancelled`, with the reason when one is given | A plugin's waiting task was cancelled: by the plugin, by staff (always with a reason), or because the plugin was uninstalled |

**The order's History tab.** For a task about an order, Alfa also writes on the order's own History: an e-mail that
was sent (naming each recipient), an e-mail or a plugin reaction that failed or is held, a Resend, a Run again and a
Mark resolved, with who did it. These entries stay after the task itself is deleted.

**The end of Alfa's own tasks is announced by no event.** A plugin is told the end of its own tasks and jobs through
`onAlfaWorkSettled` (see [Background work of a plugin](../plugins/background-work-plugins.md#told-when-it-ends)).

### How long a finished task is kept

| Task | Deleted |
|---|---|
| `pending` or `running` | Never while it is active |
| `failed` or `held` | Never by age. It stays until staff act. |
| `resolved` | 30 days after staff acted |
| `done`, of the kinds marked "7 days" in the table above | 7 days after it finished |
| `done`, of every other kind (the e-mails, the plugins' reaction, a plugin's own tasks) | 30 days after it finished |
| `cancelled` | 30 days after it was cancelled |

The deletion is itself a job, "Delete finished tasks", which runs about once an hour. Staff can also start it on the
Background screen (**Clean up completed jobs**, after the divider in the list of **Run pending**, which asks first),
and a server can run it with the console command `alfa:tasks:prune` (see
[System, console and task plugins](../plugins/system-console-task-plugins.md)). Staff can also delete the finished
entries they check on the Background screen, whatever their age.

### Example: a status change with one listener that fails

1. Staff move order 15 to "Shipped". In this example the status moves stock, issues a document, tells the customer,
   and two plugins listen. Alfa writes the new status and four tasks with it: stock, documents, the status e-mail,
   the plugins' reaction.
2. The save is final. The four tasks run in that order, in the same request.
3. The stock moves, the document is issued, the e-mail is sent. Those three tasks are `done`.
4. The first listener of `onOrderStatusChange` ends normally. The second throws an error.
5. The fourth task is `failed`. Its history says: first listener `done`, second listener `failed` with the error.
   The order's History says "Plugin reaction failed". A danger notification appears.
6. Nothing more happens by itself. Staff open the Background screen and press **Run again**. A new task calls the
   second listener only. If it ends normally, the new task is `done`.

## The life of a job

### The states

A job uses `pending`, `running`, `done`, `failed` and `resolved`, and a plugin's job also `cancelled`. A job is never
`held`.

```mermaid
stateDiagram-v2
    [*] --> pending: asked for, or joined by a second request for the same thing
    pending --> running: taken by the engine
    running --> pending: the time of this run is used up, the place is remembered
    running --> pending: a part failed, a wait follows
    running --> pending: finished, but asked again meanwhile, so it starts over
    running --> done: the last part says it is finished
    running --> failed: 8 failures in a row, 6 for a plugin's job that calls another system
    running --> failed: 3 runs in a row that finished no part
    failed --> pending: staff Retry
    failed --> resolved: staff Mark resolved
    failed --> resolved: a later job for the same thing ended done
    pending --> cancelled: a plugin's job, cancelled by the plugin or by staff
    running --> cancelled: a plugin's job cancelled: its step keeps nothing, then it ends
    done --> [*]: deleted after 30 days
    resolved --> [*]: deleted after 30 days
    cancelled --> [*]: deleted after 30 days
```

### How it is asked for, and joining

Each job covers one thing (its **scope**): "the search index", or "the list prices of this combination of customer
groups". Only one job for a scope can be waiting or running. A second request for the same scope does not make a
second job. It joins the first. If the first has already started, most kinds then run once more from the start when
they finish, so that nothing the second request meant is missed; every job a plugin declares does, and so do the jobs
of the stored results: a change made while one runs has it check once more from the start when it ends (see
[Stored results](./stored-results.md)).

### Parts, progress and continuing

- The engine first asks the job how many records it expects in all. That is the **total**.
- Then it lets the job do one part (a **chunk**) after the other. The first part of a run has a size fixed for its kind.
  After that the engine measures how long a record takes and aims each part at about 100 milliseconds of work.
- Each part ends with the place the job has reached (its **checkpoint**) and the count of records done, saved in
  one transaction. The search engine's index rebuild, the deletion of tasks, the dispute reminder, the stock repair,
  the cart retention, the inventory audit, the setup checklist, the orders' reconciliation, the Dashboard's figures
  and a plugin's job that calls no other system write their part in that same transaction, so a part that fails is
  undone as a whole. The other kinds write through transactions of their own first (the price lists, the catalogue
  entries, the stock movements, the thumbnails, the images fetched, the deliveries, the tidy of the price index, the
  price check, a discount rule's reach, the shop's search index and a plugin's job declared `callsOtherSystems()`),
  because their services take locks of their own or call another system. Each of them is made so that doing a part
  a second time does no harm, and a plugin's own job must be made so too.
- Progress is `done_units` out of `total_units`. The percentage shown is done divided by total, 100 when the job is
  done, and 0 when the total is 0.
- When the time of a run is used up, the job goes back to `pending` and the next run continues from the checkpoint.
- If the server stops in the middle of a part, the job stays `running` for at most 30 seconds. Then the engine takes
  it again. The lost part's checkpoint was never saved, so it still points at the last saved part, and that part is
  done again.
- Jobs marked heavy (price lists, catalogue entries, the search engine's index, the shop's search index, thumbnails,
  and a plugin's job declared `heavy()`) run one at a time across the whole shop.

### If a part fails

| What happened | What Alfa does |
|---|---|
| A part fails | Undoes what the part wrote in the engine's transaction. Waits 30 seconds, then tries again. Each further failure in a row doubles the wait: 30 seconds, 1, 2, 4, 8, 16 and 32 minutes. |
| The 8th failure in a row | The job is `failed` and waits for staff |
| A part of a plugin's job that calls another system fails | Its bookmark does not move. It waits as a task does: 1 minute, then 5 and 30 minutes, 2, 6 and 24 hours; the 7th failure in a row makes the job `failed`. |
| A part that writes through transactions of its own leaves one open | The engine rolls it back, so nothing of that part is kept, and counts a failure: "A step of this job left a database transaction open. It was rolled back, so nothing of that step was kept. It is tried again." |
| A part succeeds | The count of failures starts again at zero |
| The process dies inside a part three runs in a row (usually at PHP's memory or time limit), so that nothing could be recorded | The job is `failed` with the error "Stopped after 3 runs that each ended before finishing a step, usually at the server's PHP memory or time limit. Raise the limit, then Retry." The jobs behind it can then run. |

### What staff can do

| Button | Offered for | What it does |
|---|---|---|
| **Process now** | A waiting job | Opens the job's progress card on the Background screen, which works the job in steps of 2 seconds while the page is open, and shows how far it is |
| **Follow** | A waiting or running job that something already drives (another page, the engine) | Opens the same progress card, to follow it |
| **Retry** | A failed job | Puts it back in the queue with its failures reset. It continues from where it stopped. Refused when another job for the same thing is already waiting or running. |
| **Mark resolved** | A failed job | Closes it, with a reason |
| **Cancel** | A plugin's job that waits or runs | Closes it, with a reason that must be typed, and tells the plugin how it ended (`onAlfaWorkSettled`). A waiting job is cancelled at once. A running one finishes no further part: its row says "Cancel asked: it stops once its current step has ended." and offers no second Cancel; the part in progress keeps nothing, then the job is `cancelled`, or, when it was asked for again meanwhile, starts again from the beginning. |

Alfa's own jobs cannot be cancelled: none of them declares that it may be (see the task states above). A Cancel that
comes too late, on a job that has meanwhile ended, failed or been resolved, is refused and changes nothing. The
refusal reads "The task is no longer failed or held: someone has already handled it, or it no longer exists.", the
sentence of the other refused actions, and a Cancel with no reason is refused with "Say why the task needs nothing
more before you mark it resolved.". Over the REST API these are 409 and 422 at `/reason` (see
[Documents and tasks](../api/documents-and-tasks.md#tasks)).

### How long a finished job is kept

A `done` or `resolved` job is deleted after 30 days. One exception: the newest `done` run of every job that covers
the whole shop is never deleted by age, so that the Background screen can always show its last run and what it
reported. Such a job is one whose scope is its own name, Alfa's or an extension's: the stock movements, the catalogue
entries, the shop's search index, thumbnails, the deletion of tasks, the tidy of the price index, the cart retention,
the five stored results, and a plugin's job asked for without a scope. The search engine's index rebuild counts too,
one for each engine. A plugin's other `done`, `resolved` or `cancelled` jobs are deleted after 30 days. A `failed` job
stays until staff act, or until a later job for the same thing ends done, which closes it.

### Where a job's state is read

**The Background screen.** Its list shows what each job covers, how far it is, when it started and finished, its
last error and what it reported (see [The Background screen](#the-background-screen)).

**The REST API.** The tasks have nine routes under `/api/index.php/v1/alfa/tasks`. The three that read and work them
are below; the others, which resend, run again, resolve, retry, cancel and delete a task as the Background screen does,
are in [Tasks](../api/documents-and-tasks.md#tasks).

| Request | Who may call it | Answer |
|---|---|---|
| `GET v1/alfa/tasks` | A user with the Tools permission. Anyone else: 403. | The tasks and jobs, newest first, 20 to a page, 100 at most (`page[limit]`, `page[offset]`; a `page[limit]` above 100 is answered with 100 and a `page_limit` entry in `meta.warnings`). Filters: `filter[state]`, `filter[type]` (`single` or `job`), `filter[owner]` (`com_alfa`, or a plugin as `alfa.example`). |
| `GET v1/alfa/tasks/{id}` | The user who created it. For an Alfa task about an order: also anyone who may view orders. For anything else, a plugin's task about an order included: also anyone with the Tools permission. | One task or job. For everyone else, and for a task that no longer exists: 404, so that nobody learns whether a task exists. |
| `POST v1/alfa/tasks/{id}/process` | A user with the Tools permission who may read it | Works that job for up to 2 seconds. **200** with the job when it is no longer waiting or running. **202** with the headers `Location` (the job's address) and `Retry-After: 5` while it still is. **409** when the id is a task and not a job. **403** without the Tools permission. |

The fields of one task in an answer:

| Field | Meaning |
|---|---|
| `id` | Its number |
| `type` | `single` or `job` |
| `handler` | The kind, for example `order.status_email` or `search.rebuild`; for a plugin's work, the name it declares |
| `owner` | `com_alfa` for Alfa's own work, or the plugin that declared it, as `group.element` (`alfa.example`) |
| `scope` | What it covers: a job's scope, or for a task its subject, for example `order:15` |
| `state` | One of the states above |
| `done_units`, `total_units`, `percent` | Progress |
| `run_after`, `created_at`, `started_at`, `finished_at`, `updated_at` | Times, in UTC |
| `origin` | Where it was created: `admin`, `site`, `api` or `cli` |
| `last_error` | The last error, shortened to 200 characters. Shown only to a caller with the Tools permission, otherwise `null`. |
| `result` | For a `media.fetch` job, what became of each image the write gave by its address (see [Catalogue](../api/catalogue.md#images-given-by-their-address)). For a `stock.repair` job, the repair's counts and the product it stopped at, while it runs and once it is done. For a plugin's done task or job, what it reported. `null` for every other kind. |

The answer of an API request that saves something also lists, under `meta.tasks`, the jobs that request started or
joined. An order's answer lists the order's tasks too, each in the state it is in at that moment.

### Example: rebuilding the search index

1. Staff press the search engine's rebuild button on the Maintenance tab of Tools. Alfa writes one job,
   `search.rebuild`, in state `pending`, and the button's card follows it while the page is open.
2. The page asks for 2 seconds of work at a time. Each call does some parts and reports the new progress.
3. Staff close the page at 40 percent. The job is `pending` with its checkpoint. Nothing is lost.
4. The next shop page, staff page, API call or cron run continues it from 40 percent.
5. The last part says it is finished. The job is `done` and shows 100 percent. `finished_at` holds the time.
6. Had a part failed eight times in a row, the job would be `failed`, a notification would say so, and staff would
   press Retry after fixing the cause.

## The Background screen

**System, Background** (`index.php?option=com_alfa&view=tasks`) is one list of the shop's background work: every task
a save left and every job, Alfa's own and its extensions', in every state. It needs the permission to use Tools
(`alfa.tools`). Without it the menu entry is hidden and the screen answers 403.

### The list

| Column | What it shows |
|---|---|
| Work | The kind, as the language files name it ("Status e-mail", "Audit the inventory"), its number, whether it is a "task after a save" or a "background job", and an extension's name for an extension's work. A job of an extension that cannot run says why ("Waits: the extension is disabled. ..."). |
| About | A job's scope, as its kind words it ("The whole shop", "The search index of ..."); a task's subject, an order as a link to it ("Order #15") |
| State | **Running now**, **Waiting**, **Failed** or **Outcome unknown**, or how a finished row ended (Done, Resolved, Cancelled). A job's progress, "640 of 1500 (43%)" with a bar; before its total is known, "Waiting; the progress shows once it starts" or "Started; counting how much work it has". After a failure, "Failed 2 time(s). Next try after ...". When it started, and when it finished or stopped. |
| What happened | The last error, what a job reported (a stored result's job reports its counts in one sentence, or "Nothing found."), the parts done, failed and with an unknown outcome, and the history, folded |
| Created | When it was written |
| What to do | The buttons of [What staff can do](#what-staff-can-do-on-the-background-screen) and of a job's [What staff can do](#what-staff-can-do), and for a consumer's delivery job a link to its outgoing notifications |

**The order.** The rows are sorted by their state of work: running now, waiting, needs attention, finished. Each row
keeps the rank of its state in a column of its own (`rank`, with an index), so the order is read, not worked out.
Within each state the newest comes first. The sort list also offers newest first, oldest first, and the times of
creation and of finishing in either direction.

A waiting job counts as running now while something drives it: it has started, it is due, and it moved within the last
30 seconds (the progress card and the open administrator pages drive a job in steps a few seconds apart).

**A check waiting for its start.** A job asked for a moment ahead of now (a check that gathers a burst of changes
into one run, see [Stored results](./stored-results.md)) is waiting, never running: its row, the Background card of
the Dashboard and the tile of its check say "Waiting; starts at 30/11, 12:35", the Dashboard does not count it among
the checks that run, and an administrator page open at that moment asks for the engine's turn then, so the job starts
on time. A job whose extension is disabled, or no longer declares it, promises no start: its row says why it waits.

**The filters.** A search box takes an id (`#12`), `order:15` for an order's tasks, or a word of the work's name, its
scope, its owner or its error. **State** chooses Running now, Waiting, Needs attention or Finished, **Work** one kind
of work, and a date range the time of creation. Each list's first option names it ("- State -", "- Kind of work -").

### The toolbar

| Button | What it does |
|---|---|
| **Run pending** | A split button. Its main part runs everything pending (below). Its list offers each kind on its own: **Run pending jobs** (the tasks a save left, and the tries whose wait is over), **Apply outstanding stock movements**, **Update catalog prices** (the list prices that wait to be prepared), then any other tool registered for this screen, and after a divider **Clean up completed jobs**, which asks first: "Delete the completed jobs that are old enough? Failed and held work stays, and the last run of each shop-wide job is kept." Each shows its progress and its result under the toolbar. |
| **Delete** | Deletes the finished entries checked, after a popup that asks and says how many are checked. Only a finished row has a box to check; anything running, waiting or needing attention is kept, and the message says how many were kept. |
| **Outgoing notifications** | Opens the screen of the outgoing notifications (below), with this page as its way back |

While a tool has something waiting for it, a notice above the list says so, in the words of its Tools card: tasks
after a save that have not run yet, stock movements that were never applied, list prices that wait to be prepared.

### What Run pending runs

Run pending works in steps, each a request of its own, while the page shows its progress. Each step takes the first
kind that has work, in this order:

1. The tasks a save left, and the tries whose wait is over: one sweep of up to 3 seconds.
2. The stock movements still owed: a step of 2 seconds of the job "Apply outstanding stock movements".
3. The list prices that wait to be prepared: a step of 2 seconds of the oldest waiting pricing context's job.

Each kind runs as it does on its own, with its own limits, and work another process already runs is not started
twice. It processes only what is pending: a stock movement that failed keeps waiting for its own next try. **Apply
pending stock movements** alone brings every failed movement forward, with a full set of tries again.

The run goes on as long as its steps make progress, however long that is. It stops when no kind can move (what is left
is held by another process, or waits for its next try), and at a safety limit: after 3 steps in a row that ended in an
error and did nothing else (`PendingRun::ERROR_STEPS_MAX`). The background work then goes on by itself, with its own
tries, and the row names the failure. One message says what the run did, in the lines that apply: "The run
finished." or "The run stopped at a limit: pending records remain.", then "Jobs run:", "Stock movements applied:",
"Products with updated prices:", "Still pending:" and "Errors:" with their counts. A run that found nothing says
"Nothing was pending."

### A job's progress card

**Process now**, **Follow**, and the pages that start a job for staff (Repair all on the Inventory audit page, Purge
expired carts on the Carts list) open the Background screen with the job's progress card above the list
(`&job=` and its id). The card works the job in 2-second turns while the page is open, and says why it waits when it
cannot (the job is worked elsewhere, another large job runs, an update has paused the engine, the shop is in
maintenance, a failed part waits for its retry). Closing the page loses nothing: the job goes on with the engine's next
turn. When the job ends, the card says how, prints what the job reported, and loads the page again. Its **Back**
returns to the page that started the job when that page named itself, otherwise to the list.

The page of a stored result (the price check, the Inventory audit) shows the same card for its check's job, to staff
with the Tools permission. A job there that waits for a start ahead says when it starts ("Waiting; starts at 30/11,
12:35") and is followed from that moment, so looking at the page never starts it early; its **Check now** starts it at
once, and so does **Process now** on the Background screen.

### The outgoing notifications

**Outgoing notifications** (`index.php?option=com_alfa&view=outbound`) lists every change the shop tells a webhook or
an extension of: one row a change. It is reached from the Background screen's toolbar, from the row of a consumer's
delivery job (filtered to that consumer), from the Background tab of Tools and from a webhook's Deliveries tab. It is
at home with the webhooks: its **Back** returns to the page that opened it when that page named itself, otherwise to
the Webhooks list, and its **Webhooks** button leads to the Webhooks list. It needs the permission to use Tools.

- **The card of who is told**, above the list: each consumer, what waits for it and what was given up after the last
  retry. **Retry** puts a consumer's changes given up back in the queue, at most 500 at a time
  (`OutboundConsumers::RETRY_BATCH`), and says how many it put back, how many it discarded as overtaken (a newer change
  of the same unit waits, or a later change of the order was delivered), and when more remain ("press Retry again for
  the next ones"). **Discard** leaves them unsent, **Pause** and **Resume** stop and start telling the consumer
  anything new.
- **The list**, in the same states of work as the Background screen and in the same order: running now, waiting,
  needs attention (given up), finished (Taken, Discarded, or Not taken by the extension), the newest first within
  each.
- **The filters**: a search box (`#12`, `product:42`, `order:15`, or a word of the consumer's name, the topic or the
  error), **State**, **Destination** (Webhook address or Extension), **Told to** (one consumer) and a date range.
- **Each row** says when the change was taken ("Taken on ..."), when it was last sent and how long that took ("Last
  sent ..., in 120 ms."), and folds "What was sent", the change as it was told. A change given up, or one that waits
  out a backoff, offers **Try again now**: a change given up goes back in the queue, a waiting one is due at once.
- **Delete** removes the finished entries checked, after a popup that asks.

What a change holds, how a receiver answers and how the retries go are on
[Outgoing notifications](../api/notifications.md).

## What makes the engine run

No cron job is needed. Each of the following gives the engine a short turn with a time limit (its **budget**). In a
turn it first runs the tasks that a stopped request left behind and the tries whose wait is over, then the jobs that
are due. When a job is due, the tasks get at most half of the budget, so that a job always moves forward.

| What starts a turn | When | Budget |
|---|---|---|
| A page of the shop | When work is due, one page in 30 seconds carries a small script that asks for a turn after the page has loaded. The address it calls works at most once in 5 seconds, whoever calls it. | 1 second |
| A page of the administrator | For a user who may manage Alfa Commerce: after the page has loaded, and again every 3 seconds while work remains and the tab is shown, for at most 30 minutes. A page loaded while nothing is due, but a job is to start within those 30 minutes (a check that gathers a burst of changes into one run), asks at that job's moment instead. A turn that leaves nothing due, but another job starting within 30 minutes, says when (the answer's header `X-Alfa-Work-Starts-In`, in milliseconds), and the page asks again at that moment, for a new stretch of at most 30 minutes; so a page left open reaches each start. A hidden tab waits, and asks at once when it is shown again after the moment. | 1 second each time |
| The notification bell | On Alfa Commerce's own administrator pages, when work is due. It also works while the plugin "System - Alfa Commerce Sync" is disabled. | 1 second |
| An API request | After its answer is sent, when work is due, at most once in 5 seconds | 1 second where the server can finish the answer first, a quarter of a second where it cannot |
| Cron with the console command | `php cli/joomla.php alfa:tasks:run`, for 25 seconds or until nothing is due | 25 seconds |
| Web cron | The address `index.php?option=com_alfa&task=runner.cron&key=` followed by the shop's secret key. A wrong key gets 403. | 20 seconds |
| The progress page and the API's process route | On one job, when staff ask | 2 seconds each time |

Work is also due when a price period stored ahead of time began at least a minute ago and has not been announced
yet: the turn announces it to the listeners of
[`onAlfaPricesChanged`](../events/item-and-catalogue-events.md#onalfapriceschanged).

The console command and its exit codes are on
[System, console and task plugins](../plugins/system-console-task-plugins.md).

The turns from shop pages, from administrator pages and from API requests are started by the plugin "System - Alfa
Commerce Sync". While that plugin is disabled, the bell, cron and web cron still work.

The engine has two ways to be started and needs no other: the plugin "System - Alfa Commerce Sync" on the shop's and
the administrator's visits, and the console command `alfa:tasks:run` in the server's cron. Where work must run even
when nobody visits, add the console command to cron; Joomla's Scheduled Tasks are not needed for it.

**The web cron key.** Staff with the Tools permission make it on the **Background** tab of Tools, in the card **How the
background work runs**, with **Generate a new web-cron address**. The full address is shown once. Alfa keeps only a
fingerprint of the key, never the key. Making a new key stops the old address; the card asks first when a key exists, and the REST route
`POST v1/alfa/runner/cron-key` replaces it at once (see [Shop tools and health](../api/shop-tools.md)). The
key is part of the address, so the web server's access log records it. The same card shows the engine's last turn and
the cron command.

**A turn does nothing** in four cases: while a save is open on the same database connection, while one of Alfa's
locks is held, while the shop is in maintenance (Clear everything), and while an update has paused the engine.

**The pause during an update.** Before an update of Alfa Commerce starts, the installer pauses the engine for at
most ten minutes. When the update finishes it ends the pause. An update that dies half way leaves the pause to run
out by itself.

**Nobody is logged in during a turn.** For the length of a turn Alfa replaces the request's user with an empty user
and puts the real user back afterwards. Background work never runs with the rights of the visitor or the member of
staff whose request happened to carry it.

**If nothing runs it.** When due work has waited more than 24 hours and no turn has run for 24 hours, a notification
("Background work is waiting") says so and points to the Background tab of Tools, which shows the cron command and the
web cron address.

## What an extension can do

| You want to | Use | Where it is explained |
|---|---|---|
| React to an order's status change, reliably, after the save is final | Listen to `onOrderStatusChange`. Alfa records each listener as a part of a task, and staff can run a failed one again. | [Order and cart events](../events/order-and-cart-events.md) |
| Keep your own data that is derived from the catalogue in step with it | Add a projection through `onCollectCatalogProjections`. Alfa calls it whenever it rebuilds an item's own entries, in a save and in the job "Rebuild catalogue projections". | [Search engine plugins](../plugins/search-plugins.md) |
| React when stock is set aside, taken, given back, corrected or moved | Listen to the stock events. They are also announced when the job "Apply outstanding stock movements" applies a movement later. | [Stock events](../events/stock-events.md) |
| Do work of your own in the background (tell another system of a change, work that does not fit in a request) | From a plugin of an `alfa` group: declare a task or a job in `onAlfaDeclareWork`, ask for it with `BackgroundWork::of($this)`, run it in `onAlfaRunTask` or `onAlfaRunJob`. It is listed on the Background screen under the plugin's own label and name. | [Background work of a plugin](../plugins/background-work-plugins.md) |
| Keep the result of a check over the whole shop, and show it as a tile on the Dashboard | Extend `StoredResult`, keep the result from your job's last step, and declare a tile in `onAlfaCollectCards` | [Stored results](./stored-results.md#a-stored-result-of-a-plugin), [Notification and setup events](../events/notification-and-setup-events.md#the-attention-strip) |
| Do work of your own every so often (a sync every six hours, a report once a day) | Declare the job with `every()`: the engine asks for it by itself, once a span. | [Background work of a plugin](../plugins/background-work-plugins.md#a-job-every-so-often) |
| Do work of your own at a fixed time of day (a report at 03:00) | Joomla's Scheduled Tasks, where the shop runs Joomla's scheduler from cron: a routine of your own `task` plugin whose whole run is one line, `BackgroundWork::of($app->bootPlugin('example', 'alfa'))->job('report.nightly')->enqueue()`. Joomla's scheduler says when; the work runs, is tried again and shows in Alfa's engine. | [System, console and task plugins](../plugins/system-console-task-plugins.md) |

The first three let a plugin's code run inside work that Alfa queues. `BackgroundWork::of($this)` is the one way a
plugin puts work of its own in Alfa's queue.

## What you must provide

Nothing is registered. A plugin that declares work provides the public methods `onAlfaDeclareWork()`, and
`onAlfaRunTask()` or `onAlfaRunJob()`, which the engine calls on that plugin alone. What matters is how your listener,
or those methods, behave when they are called from background work.

### What a listener that runs under background work must expect

1. **It can be called again for the same change.** If your listener of `onOrderStatusChange` fails, or the request
   stops while it runs, staff may press Run again and it is called again. A projection is called every time an item
   is rebuilt. Before you write, check whether you already did.
2. **Nobody may be logged in.** When the engine carries the work, the current user is an empty user with id 0. Take
   who and what from the event you are given, never from the current user.
3. **It can run on any kind of request.** A shopper's page, another member of staff's page, an API call, the web
   cron or the console command. Do not read the request's input, the session or the current menu item, and do not
   redirect or print.
4. **The change is already final.** A listener of `onOrderStatusChange` sees the order as saved. It cannot undo or
   steer the change.
5. **An error is recorded, not shown.** If your listener throws, the person who made the change does not see your
   message. The task's history and the log (category `com_alfa.orders`) hold it.
6. **Be quick.** In the normal case the person who made the change waits for you. Do not make them wait for a slow
   remote system. If you call one, set a short time limit.
7. **The process can be long.** The console command, a scheduler and the web cron run many tasks in one PHP
   process, and Joomla's `Factory::getDate()` keeps the time of its first call for the whole process. Where you
   measure a window (an expiry, an age, a start or an end), read the time again: `new Date('now', 'UTC')`, or
   `UTC_TIMESTAMP()` in SQL where the row is compared with the database's clock. Compare like with like: a row
   stamped by PHP's clock with PHP's, one stamped by the database with the database's. Alfa's own windows do so
   (document issue dates, entitlement expiries, notifications, the price index and the stock outbox).

## What happens next

When a task ends `done`, nothing more happens and nothing depends on it. When it ends `failed` or `held`, a
notification stands until staff act, and for an order the order's History says so. When a job ends `done`, what it
rebuilt is in use at once: the new search index answers searches, the prepared prices are read.

## What can go wrong

| What you see | The usual cause |
|---|---|
| An error "... declares no background work named ..." | The plugin asked for a name it does not declare in `onAlfaDeclareWork`, or its declaration was left out (the log `com_alfa.tasks` says why). |
| An extension's job says "Waits: the extension is disabled. It runs once the extension is enabled." or "Waits: the extension no longer declares this work. Cancel it, or update the extension." | Enable the plugin, or update it; staff cancel a job that is no longer declared. |
| A job of an extension fails with "The plugin ... has no public onAlfaRunJob() method." | The plugin declares the job but has no method to run it. Add it, then Retry. |
| Your `onOrderStatusChange` listener ran twice for one change | Staff pressed Run again. Make the listener safe to repeat. |
| Your listener sees a user with id 0 | The engine carried the work on some other request. Take the actor from the event. |
| A task "Plugin reactions to a status change" stays Failed | A listener threw an error. Alfa never repeats this kind by itself. Fix the cause, then Run again or Mark resolved. |
| An e-mail task shows "Outcome unknown" | The mail server took the message and never answered. Staff decide whether to Resend. |
| Tasks stay waiting for hours | Nothing gives the engine a turn: no visits, no staff, no cron. Set up the console command or the web cron. |
| The console command ends with exit code 1 | The shop is in maintenance or an update has paused the engine |
| A job is Failed with "Stopped after 3 runs ..." | PHP's memory or time limit ends the process inside a part. Raise the limit, then Retry. |
| An e-mail or plugin task does not run from a plain PHP script | These kinds need a Joomla application. The Joomla console command provides one; a bare script does not. |
| An order's confirmation e-mail shows Waiting for a moment after the order was placed | The placement left it to the background. The next turn of the engine sends it, usually the one the page the customer lands on asks for once it has loaded. |
| Run pending ends with "The run stopped at a limit: pending records remain." | What is left is held by another process, waits for its next try, or failed three steps in a row. The rows on the list say which and why. |
| The progress card says the job is worked elsewhere, or waits for another large job | Another page, the console command or a visit drives the job, or a heavy job holds the one heavy slot. The card asks again every few seconds. |
| The Background or Tools entry is missing from the menu | The user lacks the permission to use Tools (`alfa.tools`). |

## Where it lives in the code

For reading only. These classes are internal; an extension uses `BackgroundWork` and the classes and events beside it
(`administrator/src/Background/`, `administrator/src/Event/Background/`).

| What | File |
|---|---|
| Tasks: writing, running, trying again | `administrator/src/Service/Task/Tasks.php` |
| Jobs and the turns of the engine | `administrator/src/Service/Task/Runner.php` |
| The kinds of task about an order | `administrator/src/Service/Order/Task/` |
| The kinds of job | `administrator/src/Service/Task/Job/` |
| The work each owner declares | `administrator/src/Service/Task/WorkDeclarations.php` |
| How long finished work is kept | `administrator/src/Service/Task/TaskRetention.php` |
| What staff can do | `administrator/src/Service/Task/TaskStaff.php` |
| The Background screen and its toolbar | `administrator/src/View/Tasks/HtmlView.php`, `administrator/tmpl/tasks/`, `administrator/src/Controller/TasksController.php` |
| Run pending | `administrator/src/Service/Tools/CoreToolProvider.php` (`tasks.pending`), `administrator/src/Service/Tools/PendingRun.php` |
| The outgoing notifications screen | `administrator/src/View/Outbound/HtmlView.php`, `administrator/tmpl/outbound/default.php`, `administrator/src/Controller/OutboundController.php` |
| The stored results | `administrator/src/Service/Stored/` |
| The REST routes | `api/src/Controller/TasksController.php` |
| The console commands | `plugins/console/alfa/src/Console/` |

## Not documented yet

- The engine's PHP classes as something to call. They are internal, and this manual does not describe their methods.
- The data each kind of task carries with it (its payload). It is internal and has no stated contract.
- The exact JSON envelope of the three REST routes beyond the fields listed above.
- The order in which jobs of different kinds are taken when several are due, beyond "heavy jobs run one at a time"
  and Run pending's own order.
