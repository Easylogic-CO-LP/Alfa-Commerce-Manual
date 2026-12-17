---
sidebar_position: 7
title: "Shop tools and health"
description: "The REST API routes of the administrator's own screens: the Dashboard, the setup checklist, Tools, the price and stock checks, media, extensions, the bell's notifications and the carts' purge."
---

# Shop tools and health

<AlfaVersion verified="3.0.0" />

Read [the overview](./overview.md) first. It has the rules every route follows.

The routes on this page are the administrator's own screens. Each runs the code its screen's button runs, asks the
permission the screen asks, and says in `meta.message` what the screen says. What a screen is for is on the page its
section links to; this page gives the routes.

What they have in common:

- A body is a JSON object. Anything else answers 422, "Send a JSON object, ...", with an example of the body the
  route takes. A key the route does not take is left out, with a `not_a_field` warning in `meta.warnings`.
- A refusal below is quoted as the code words it. A 422, and a 409 the route answers itself, add "Nothing was
  saved." to it, unless it already says that nothing was saved or changed (see
  [Status codes](./overview.md#status-codes)). The 409 of a tool that says it did not finish, a 403, a 404, a 500 and a
  503 are given as they are.
- A route that starts background work answers 202, and `Location` names the task at its full address
  (`https://your-shop.example/api/index.php/v1/alfa/tasks/41`), read at that address (see
  [Tasks](./documents-and-tasks.md#tasks)). No route on this page sends `Retry-After`.
- A list is read a page at a time with `page[offset]` and `page[limit]` (20 when left out, 100 at most, with the
  `page_limit` warning above it), and `meta.total` says how many there are.

## Where a check stands

The Dashboard's checks, the price check and the stock check are results a background job keeps (see
[Where a result stands](../architecture/stored-results.md#where-a-result-stands)). Their routes say where each
stands in the same fields:

| Field | Type | What it is |
|---|---|---|
| `id` | string | The result's key: `dashboard_figures`, `price_audit`, `stock_audit`, or the key of the result a Dashboard tile reads |
| `state` | string | `never` (no result kept yet), `running` (a run waits or runs), `complete`, `stale` (the shop changed after the result was kept), `failed` (the last run failed after the last complete result) |
| `checked_at` | date text or null | The moment the last complete result read the shop at, when its run began, UTC, `Y-m-d H:i:s`; null before the first |
| `finished_at` | date text or null | When that run ended, UTC |
| `stale_since` | date text or null | When the shop changed after the result, UTC; null while it is current |
| `job` | object or null | The run waiting or running: `id` (its task), `state` (`pending` or `running`), `starts_at` (date text, UTC, while it waits for a start ahead of now, else null); null when there is none |
| `failure` | string or null | Why the last run failed, in short; null when it did not fail |
| `next_run_at` | date text or null | When the schedule runs it next, UTC; null when no schedule runs it |
| `scheduled` | boolean | Whether a schedule runs it |

A check asked for while one waits or runs joins that run, and a run already under way checks once more from the start
when it ends (see [Check again](../architecture/stored-results.md#check-again)).

## Dashboard

The Dashboard as it reads for the account that asks: its figures, its checks and its attention tiles (see
[The attention strip](../events/notification-and-setup-events.md#the-attention-strip)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/dashboard` | The Dashboard | Any account that may sign in to the API |
| `POST v1/alfa/dashboard/update` | **Update all**: every check the Dashboard reads, started in the background | The same |
| `POST v1/alfa/dashboard/tiles/:tile/recheck` | A tile's **Check again**, `:tile` its key, `core.com_alfa:prices` | The same |

The figures answer to Orders: View, and each tile to its own permission, as on the page: a tile the account may not
see is left out.

```json
{"data": {"type": "dashboard", "id": "dashboard", "attributes": {
  "id": "dashboard",
  "figures": {"date": "2026-12-03",
              "tiles": {"orders_today": 4, "orders_awaiting": 2,
                        "takings_today": {"amount": 312.5, "currency": 1, "others": 0}, "low_stock": 3},
              "any": [{"key": "outofstock", "count": 2, "money": 0, "extra": []}],
              "periods": {"7": {"money": {"total": 1840.2, "orderCount": 19, "...": "..."}, "signals": []},
                          "30": {"...": "..."}, "90": {"...": "..."}}},
  "checks": [{"id": "dashboard_figures", "state": "complete", "checked_at": "2026-12-03 09:00:02",
              "...": "...", "key": "dashboard_figures", "label": "Compute the Dashboard's figures",
              "when": "Checked ..."}],
  "tiles": [{"tile": "core.com_alfa:prices", "severity": "warning", "kind": "Prices",
             "value": "3", "text": "...", "lines": ["..."], "when": "...", "recheck": true}]}}}
```

| Field | Type | What it is |
|---|---|---|
| `id` | string | Always `dashboard` |
| `figures` | object or null | The figures of the cards, below; null for an account without Orders: View, and before they are first worked out |
| `checks` | list of objects | Each check the Dashboard reads, the figures first, then the result of each tile shown: the fields of [Where a check stands](#where-a-check-stands), and `key` (the result's key), `label` (the name of its job) and `when` (the Dashboard's line of it: when it was checked, how far a run is, or why it failed) |
| `tiles` | list of objects | The attention tiles the account sees, in the strip's order, below |

**A tile holds:**

| Field | Type | What it is |
|---|---|---|
| `tile` | string | Its key, `group.element:name` (`core.com_alfa:prices`) |
| `severity` | string | `danger`, `warning` or `info` |
| `kind` | string | What it is about, in a few words |
| `value` | string | Its figure |
| `text` | string | Its sentence, as plain text |
| `lines` | list of strings | Its lines: at most 3, and one more saying how many more there are |
| `when` | string | When its data was taken, as the tile says it |
| `recheck` | boolean | Whether its **Check again** is offered now: false while its check waits or runs |

**The figures hold:**

| Field | Type | What it is |
|---|---|---|
| `date` | date text | The shop's day the figures were worked out on, `Y-m-d`, in the site's time zone |
| `tiles` | object | The four cards: `orders_today` (integer, orders placed since the site's midnight, not in the trash), `orders_awaiting` (integer, orders in the initial status, not in the trash), `takings_today` (object: `amount`, a number, what was taken today in the default currency; `currency`, that currency's id; `others`, how many other currencies took money today), `low_stock` (integer, the units at or below their low stock mark) |
| `any` | list of objects | The signals that have no period: `unfulfilled` and `outofstock` |
| `periods` | object | Keyed `7`, `30` and `90` (days), each `money` and `signals` |

`money` holds per day lists, oldest first, of `labels` (the day, `d/m`), `revenue`, `refunds` and `chargebacks`
(numbers, settled money in the default currency) and `orders` (integers, orders placed); the window's totals
`total`, `refunded`, `chargedBack`, `orderCount` and `paidOrders`; `revenueDelta` and `ordersDelta`, the change in
percent against the window before it, one decimal, 100 when it grew from nothing; and `others` (how many other
currencies took money) and `noCurrency` (how many orders name no currency), which the sums leave out.

A signal is `key`, `count`, `money` (a number) and `extra`, and is listed only when it has something to say. The
period's signals are `unpaid`, `failed` (or `gateway`
when at least 3 failures happened and 60% or more of them on one payment method), `bestseller`, `promo` and
`refunds`. `extra` holds, for `unfulfilled` and `unpaid`, `hours`, `others` and `noCurrency`; for `failed` and
`gateway`, `gateway`, `method_id`, `share` and `total`; for `bestseller`, `name`, `id` and `more`; for `promo`,
`name`, `id`, `revenue` and `more`; for `refunds`, `previous`. A `name` comes as stored, its texts by language under
`ml`.

**Update all.** No body. The answer is 202 with the Dashboard as above, without `Location`: the runs are in
`meta.update`, `{"queued": 4, "joined": 1, "failed": 0, "jobs": [52, 53, 54, 41]}` (the checks asked for, those that
joined a run already there, those that could not be started, and the tasks). `meta.message` is "One check of the
Dashboard started in the background. Its tile updates once it ends." or "4 checks of the Dashboard started in the
background. Each tile updates once its check ends.", followed by "One could not be started; the log says why." when
one failed. When none could be started the answer is 500, "The Dashboard's checks could not be started; the log says
why."

**Check again on a tile.** No body. The answer is 202 with the check the tile reads (the fields of `checks` above) and
`Location` naming its run. `meta.message` is "Check the prices: started in the background. Its tile shows the result
once it ends.", or, when a run was already waiting or running, "Check the prices: already waiting or running; a run
already under way checks once more from the start when it ends, so it covers what changed meanwhile. Its tile shows
the result once it ends." A run that waited for a start ahead of now starts now. A tile the account does not see, or
one that reads no kept result, answers 404, "That tile is no longer on your Dashboard."; a check that could not be
queued answers 500, "The check could not be started; the log says why."

## Setup checklist

The checklist of the Dashboard's setup card (see
[Follow the setup checklist](../getting-started/store-setup.md#follow-the-setup-checklist), and
[Setup checks](../events/notification-and-setup-events.md#setup-checks) for how a plugin adds a step).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/setup` | The checklist as last kept | Access Administration Interface (`core.manage`) of Alfa Commerce |
| `POST v1/alfa/setup/check` | The card's **Check again** | The same |
| `POST v1/alfa/setup/ignore` | **Ignore** a step | Configure (`core.admin`) of Alfa Commerce |
| `POST v1/alfa/setup/show-again` | **Show again** an ignored step | The same |
| `POST v1/alfa/setup/provision` | A step's fix | The same |

```json
{"data": {"type": "setup", "id": "1", "attributes": {
  "id": 1, "state": "complete", "checked_at": "2026-12-03 08:00:11", "stale_since": null,
  "job": null, "failure": null,
  "counts": {"total": 14, "done": 11, "required": 5, "required_missing": 0,
             "recommended_missing": 2, "optional_missing": 1, "ignored": 1},
  "ready": true,
  "steps": [{"id": "storefront.menu", "owner": "core.com_alfa", "tier": "recommended",
             "label": "...", "state": "fail", "reason": "...", "note": null,
             "link": "index.php?option=...", "tour": null, "priority": 80,
             "ignorable": true, "ignored": false, "provisionable": true,
             "choices": [{"name": "menutype", "label": "...",
                          "options": [{"value": "mainmenu", "text": "..."}]}]}]}}}
```

| Field | Type | What it is |
|---|---|---|
| `id` | integer | Always 1 |
| `state` | string | Where the kept checklist stands: `never`, `running`, `complete`, `stale` or `failed`, as in [Where a check stands](#where-a-check-stands) |
| `checked_at` | date text or null | When the checklist was last kept, UTC; null before the first |
| `stale_since` | date text or null | When the shop changed after it, UTC |
| `job` | object or null | The run waiting or running: `id`, `state` and `task`, the task's full address, in the form the request was made in (`https://your-shop.example/api/index.php/v1/alfa/tasks/52`); null when there is none |
| `failure` | string or null | Why the last run failed |
| `counts` | object | `total` (the steps not ignored), `done`, `required`, `required_missing`, `recommended_missing`, `optional_missing` (the steps of each tier not done) and `ignored`. An ignored step counts in `ignored` only. |
| `ready` | boolean | True when a checklist was kept and no required step is missing |
| `steps` | list of objects | The steps, the highest `priority` first, below |

**A step holds:**

| Field | Type | What it is |
|---|---|---|
| `id` | string | The step's id, `mail.configured` |
| `owner` | string | Who adds it, `group.element`: `core.com_alfa` for core's steps |
| `tier` | string | `required`, `recommended` or `optional` |
| `label` | string | Its title, in the reader's language |
| `state` | string | `pass` (done), `warn` or `fail` |
| `reason` | string or null | Why it is not done; null when it is |
| `note` | string or null | A further word, when the step has one |
| `link` | string or null | The administrator address where the task is done, not routed (`index.php?option=...`) |
| `tour` | string or null | The guided tour that teaches it, by its uid (`com_alfa.*`) |
| `priority` | integer | Its place, higher first |
| `ignorable` | boolean | Whether **Ignore** is offered |
| `ignored` | boolean | Whether it is ignored |
| `provisionable` | boolean | Whether the step has a fix the API can run |
| `choices` | list of objects | The questions its fix asks: `name`, `label` and `options`, a list of `value` and `text`; `[]` for a step without a fix |

A checklist never kept is asked for by the first read, which answers with no step until its run ends. A step whose
check failed is kept as `warn` with the reason "This step could not be checked: ... The next check of the setup tries
it again."

**Check again.** No body. The answer is 202 with the task (the fields of [Tasks](./documents-and-tasks.md#tasks),
`last_error` only for an account with Use Maintenance Tools) and `joined`, a boolean, true when a run was already
waiting or running. `Location` names the task. `meta.message` is "Queued: Check the store setup. The task named in
Location shows where it stands." or "Already waiting or running: Check the store setup. This ask joined it; the task
named in Location shows where it stands." A run that could not be queued answers 500, "Not queued: Check the store
setup. The server's log says why."

**Ignore and Show again** take `{"owner": "core.com_alfa", "check": "mail.configured"}`, as the step names them, and
answer 200 with the checklist. Show again of a step that is not ignored leaves it as it is. Refused:

| Status | Pointer | Sentence |
|---|---|---|
| 422 | `/owner` | "owner: send the step's owner, group.element (core.com_alfa for core's steps), as GET v1/alfa/setup names it." |
| 422 | `/check` | "check: send the step's id, as GET v1/alfa/setup names it." |
| 422 | `/check` | "This step is not on the checklist any more. Refresh the checklist." (Ignore) |
| 409 | | "A required step cannot be ignored." (Ignore) |
| 409 | | "This step is done: there is nothing to ignore." (Ignore) |
| 409 | | "The checklist could not be changed just now; nothing was changed. Try again." |

**A step's fix** takes `{"check": "storefront.menu", "answers": {"menutype": "mainmenu"}}`: the step's id, and for
each question its `choices` list, the `value` chosen, by the question's `name`. A fix that worked answers 200 with the
checklist, and the checklist's run is due at once (`job`). Refused: no `check` (422 at `/check`, "check: send the
step's id, as GET v1/alfa/setup names it."), `answers` that is not an object of texts (422 at `/answers`, "answers:
send an object of the step's questions (choices, by name) and the value chosen for each."), no step with a fix of that
id (422 at `/check`, "check: no step of the checklist has a fix with this id."), and a fix that says why it cannot be
done (409, in its own words). A fix that failed is not refused: it answers 500 in plain words, the reason in the log
(see [Status codes](./overview.md#status-codes)).

## Tools

The tool cards of Tools and of the Background screen's toolbar, core's and those of extensions, run through the
registry their buttons run (see
[The other tabs of Tools](../architecture/integrity-and-security.md#the-other-tabs-of-tools)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/tools` | Every tool as its card shows it | Use Maintenance Tools |
| `POST v1/alfa/tools/run` | Runs a tool that works in one request | The same |
| `POST v1/alfa/tools/plan` | Sizes the work of a tool that works in steps | The same |
| `POST v1/alfa/tools/chunk` | Does one step of it | The same |

```json
{"data": [{"type": "tools", "id": "core/com_alfa:tasks.prune", "attributes": {
  "id": "core/com_alfa:tasks.prune", "action": "tasks.prune", "owner": "core/com_alfa",
  "title": "...", "button": "...", "description": "...", "notice": null, "status": null,
  "surface": "background", "runs": "chunked", "mutates": true, "enabled": true,
  "confirm": null, "priority": 90}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | string | `owner:action` |
| `action` | string | The tool's action, sent back as `action` |
| `owner` | string | Who adds it, `group/name`: `core/com_alfa` for core's tools |
| `title`, `button` | string | The card's title and its button's words |
| `description`, `notice`, `status` | string or null | The card's description, its notice and its status line, as plain text |
| `surface` | string | The tab it stands on: `maintenance`, `background`, `development`, or a tab a plugin names |
| `runs` | string | `single` (one request, `run`), `chunked` (in steps, `plan` then `chunk`), or `page` (a page of its own, never run here: the price check, below) |
| `mutates` | boolean | Whether it changes the shop. Such a tool asks a one-time key, below. |
| `enabled` | boolean | Whether it can run now |
| `confirm` | string or null | The question its button asks first; null when it asks none |
| `priority` | integer | Its place on its tab, higher first |

The list is grouped by `surface`, and within each the higher `priority` first.

**The body** of the three `POST` routes: `action` (required), `owner` (the tool's `group/name`, which tells two tools
of the same action apart, or left out), `once` (the one-time key) and `data` (an object of the tool's own fields, or
left out). `chunk` also takes `offset`, an integer: 0 for the first step, then the `next` of the step before.

```json
{"action": "tasks.prune", "owner": "core/com_alfa", "once": "prune-2026-12-03-1", "offset": 0}
```

**The one-time key.** A tool that changes the shop (`mutates` true) asks a key of your own in `once`, up to 200
characters, on every request: `run`, `plan` and each `chunk`. A key is used up when the request is accepted, whether
the tool then succeeds or not, so send a new one each time. A tool that only reads asks none.

**The answers**, each with `id`, `action` and `owner`:

| Route | Status | What else it holds |
|---|---|---|
| `run` | 200 | `message` (what the tool said) and `refresh` (boolean, whether the screen showing it would reload) |
| `plan` | 200, or 202 | `total` (integer, the units of work), `job` (integer or null) and `message`. A tool that hands its work to a background job names the job in `job`, and the answer is then 202 with `Location` naming its task; each `chunk` then moves that job on. |
| `chunk` | 200 | `processed` (the units this step did), `next` (where the next step starts), `total`, `done` (boolean, true when there is no next step), `message` and `refresh` |

Refused:

| Status | Pointer | Sentence |
|---|---|---|
| 422 | `/action` | "send the action of a tool GET v1/alfa/tools lists, "tasks.prune"." |
| 422 | `/owner` | "send the group/name GET v1/alfa/tools names for the tool, "core/com_alfa", or leave it out." |
| 422 | `/once` | "send a key of your own for this request, up to 200 characters: a request repeated with the same key is not run again." |
| 422 | `/data` | "send an object of the tool's fields, or leave it out." |
| 422 | `/offset` | "send where this step starts: 0 first, then the last step's next." |
| 422 | `/action` | "no tool tasks.prun is listed: send the action of a tool GET v1/alfa/tools lists." (at `/owner`, "no tool ... of ... is listed: ...", when an owner was sent) |
| 422 | `/action` | "pricing.audit is a page of its own, not a tool to run: GET v1/alfa/tools lists it with runs "page"." |
| 422 | `/once` | "a state-changing action must carry a one-time key." |
| 409 | `/once` | "this action was already submitted; it has not been run again." |
| 409 | | "Tool action is disabled: ...", for a tool that cannot run now |
| 409 | | The tool's own sentence, when it says that it did not finish. It may have done part of its work, so nothing is added to it. |
| 500 | | "This could not be finished, and part of it may have been done. The log says why. Check what stands before you try again.", when the tool failed, or the plugin that adds it cannot be loaded now. The log is `com_alfa_tools.php`, in Joomla's log folder. A rebuild of the search index that failed says "The search index could not be rebuilt: the log says why. The previous index is untouched and customers are unaffected.", its reason in `com_alfa_search.php`. |

## The Tools page's own buttons

The buttons of Tools that are not tool cards.

| Route | What it does | Permission |
|---|---|---|
| `POST v1/alfa/runner/cron-key` | The Background tab's **Generate a new web-cron address** | Use Maintenance Tools |
| `POST v1/alfa/integrity/recheck` | The Security tab's **Recheck** | The same |
| `POST v1/alfa/downloads/protection/check` | The download store's **Check again** | The same |
| `GET v1/alfa/package` | The Development tab's **Download package zip**, and with `?changed=1` **Download changed files only** | The same |

**A new web-cron address.** No body. A new secret key replaces the old one at once, so an address a web-cron service
calls stops working; the API asks nothing first. The answer, type `cronkey`, holds the whole new address, shown this
once, and whether an address was replaced:

```json
{"id": 1, "address": "https://your-shop.example/index.php?option=com_alfa&task=runner.cron&key=...", "replaced": true}
```

`meta.message` is "Copy it now. It is shown only this once, and the old address no longer works." See
[What makes the engine run](../architecture/background-work.md#what-makes-the-engine-run).

**Recheck.** No body. The install is checked now against the official release's signed checksums (see
[The outcomes](../architecture/integrity-and-security.md#the-outcomes)). The answer, type `integrity`:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | Always 1 |
| `status` | string | `official`, `modified`, `ahead`, `unreachable` or `bad_signature` |
| `sentence` | string | The card's sentence, as plain text |
| `site_version`, `official_version` | string or null | The installed version, and the version of the list compared |
| `fell_back` | boolean | True when no list exists for the installed version and the latest release's list was used |
| `modified`, `missing`, `injected` | list of strings | The files changed, missing, and added, by path |
| `reason` | string or null | Why the list could not be used: `no_sodium`, `unparseable` or `unknown_hash`; null otherwise |
| `checked_at` | date text or null | When it was checked, UTC |

`meta.message` is "Re-checked against the signed checksums."

**The download store's Check again.** No body. The web server is asked now for a test file in the store (see
[The download store check](../getting-started/installation.md#the-download-store-check)). The answer, type
`downloadprotection`:

| Field | Type | What it is |
|---|---|---|
| `id` | integer | Always 1 |
| `state` | string | `verified`, `exposed`, `unverified`, or `outside` (the store is outside the public web root) |
| `root` | string | The store's folder |
| `url` | string | The address asked |
| `checked_at` | date text | When it was checked, UTC |
| `detail` | string | What the check found |
| `warning` | string or null | For a store that is exposed or unverified, the warning's sentence; null otherwise |
| `rule` | string or null | With the warning, the nginx `location` rule that refuses the folder; null otherwise |

`meta.message` is "The download store was checked again." A check that failed answers 500, "Security warning: the
download store could not be checked. Until it can, treat purchased files as downloadable without paying. The reason is
in Alfa Commerce's downloads log; press Check again once it is fixed."

**Export package.** The answer is the archive itself, `application/zip`, as an attachment named
`com_alfa-<version>.zip`. With `?changed=1` it carries only the files the integrity check finds changed. Refused with
409:

- "No changes detected against the official release; nothing to export."
- "The official checksums could not be verified (offline, or a failed validation), so a changed-only export is
  unavailable. Check the connection and recheck."
- "None of the changed files belongs to the Alfa Commerce package, so there is nothing to download. The Security tab
  lists them."

An export that failed answers 500, "The package export failed. The reason is in Alfa Commerce's tools log,
com_alfa_tools.php in Joomla's log folder."

## API routes list

The Security tab's **API routes** page: every endpoint of Alfa Commerce and of its extensions, and who may call it
(see [The REST API's endpoints](../architecture/integrity-and-security.md#the-rest-apis-endpoints) and
[Permissions](./overview.md#permissions)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/api-routes` | The page, with its filters | Use Maintenance Tools |

Filters, as the page's: `filter[source]` (`core`, or `plugin.` and an extension's element), `filter[permission]` (a
permission an endpoint asks, `alfa.orders.view`) and `filter[search]` (words of the address, case ignored). A filter
sent as a list answers 400, "filter[search] takes one value."

```json
{"data": {"type": "apiroutes", "id": "1", "attributes": {
  "id": 1, "filtered": false,
  "summary": {"addresses": 412, "plugins": 6, "accounts": 2, "super_users": 1},
  "token_sign_in": true, "webservices": true,
  "token_groups": {"every": false, "titles": ["Shop API"]},
  "sources": [{"source": "core", "name": "Alfa Commerce", "endpoints": 406, "refused": [], "unavailable": null}],
  "endpoints": [{"source": "core", "methods": ["GET"], "pattern": "v1/alfa/orders",
                 "address": "https://your-shop.example/api/index.php/v1/alfa/orders",
                 "permissions": [{"name": "alfa.orders.view", "title": "Orders: View"}],
                 "per_record": false, "declared": true, "media_type": "application/vnd.api+json",
                 "max_body": null, "groups": ["..."], "accounts": ["..."]}],
  "holders": [{"permissions": ["..."], "endpoints": 12, "groups": ["..."], "accounts": ["..."]}]}}}
```

| Field | Type | What it is |
|---|---|---|
| `filtered` | boolean | Whether a filter was sent |
| `summary` | object | Counted over every endpoint, whatever the filters: `addresses`, `plugins` (those extensions add), `accounts` (accounts with an enabled token that hold the permission of at least one endpoint) and `super_users` (those of them that are Super Users) |
| `token_sign_in` | boolean | Whether Joomla's plugin "API Authentication - Web Services Joomla Token" is enabled, so an account can sign in with a token |
| `webservices` | boolean | Whether Alfa Commerce's Web Services plugin (`webservices`, `alfa`) is enabled |
| `token_groups` | object | The groups whose accounts may sign in with a token, as the plugin "User - Joomla API Token" allows them: `every` (boolean, true when its Allowed User Groups is stored empty, so every group) and `titles` (list of strings, the groups named; the Super Users group when the plugin is not enabled or its setting was never saved) |
| `sources` | list of objects | Who adds endpoints, core first, named "Alfa Commerce": `source`, `name`, `endpoints` (how many it adds), `refused` (its declarations refused: `methods`, `pattern`, `rule` and `detail`, why) and `unavailable` (why it cannot answer now, or null) |
| `endpoints` | list of objects | The endpoints the filters keep, below |
| `holders` | list of objects | For each set of permissions the endpoints kept ask: `permissions` (`name` and `title`), `endpoints` (how many ask it), `groups` and `accounts` |

**An endpoint holds:** `source`; `methods` (list of strings, upper case); `pattern` (`v1/alfa/...`); `address` (the
full address); `permissions` (list of objects, `name` and `title`, the title null when none is known), each required;
`per_record` (boolean, whether the record decides who may act); `declared` (boolean, false for a task no Alfa
permission check maps); `media_type` (the one media type it answers); `max_body` (integer or null, the largest body it
takes in bytes, null when the server's own limit applies); `groups`, the groups that hold every permission it asks;
and `accounts`, the accounts in them with an enabled token.

**A group holds** `id`, `title`, `super_users` (boolean, whether it holds Super User rights), `api_login` (boolean,
whether it holds Web Services Login), `token_group` (boolean, whether that plugin allows it, a group above it
counting) and `accounts`. **An account holds** `id`, `name`, `username` and `super_user` (boolean).

A reading that failed answers 500, "The endpoints could not be read. The log com_alfa_api.php says why."

## Reset to default

The **Reset to default** page of Tools: Alfa's Options and the user groups' price display given back their
default values, the shop and its data kept (see
[The other tabs of Tools](../architecture/integrity-and-security.md#the-other-tabs-of-tools)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/reset-defaults` | What a reset would change, as the page lists it before the confirmation | Use Maintenance Tools and Configure (`core.admin`) of Alfa Commerce |
| `POST v1/alfa/reset-defaults` | The reset, `{"confirm": true}` | The same |

```json
{"data": {"type": "resetdefaults", "id": "1", "attributes": {
  "id": 1,
  "options": [{"key": "cart_added_pos", "current": "bottom-left", "default": null}],
  "groups": [{"id": 2, "title": "Registered",
              "current": {"enable": 1, "display": {"...": "..."}},
              "default": {"enable": 0, "display": {"...": "..."}}}]}}}
```

| Field | Type | What it is |
|---|---|---|
| `options` | list of objects | Each Option that changes, by key: `key` (as `v1/config/com_alfa` names it), `current` (its value now) and `default` (after the reset). null means not set, so the Option reads its built in default. |
| `groups` | list of objects | Each user group whose price display changes: `id`, `title`, `current` and `default`, each `enable` (integer, 1 the group's own display, 0 the shop's Options) and `display` (the display settings, an object, `[]` when empty) |

Two empty lists mean that every setting already has its default.

**The reset.** The settings are saved through Joomla's own Options save. The answer is 200, type `resetdefaults`,
`{"id": 1, "options": 3, "groups": 1, "keys": ["cart_added_pos", "..."]}`: how many Options and user groups
changed, and the Options' keys. `meta.message` is "Reset to default: 3 Options and the price display of 1 customer
groups have their default values." When the audit record could not be written the settings are reset all the same,
with the warning `audit_not_written`, "The settings were reset, but the audit record could not be written; the log says
why.".
Refused:

| Status | Pointer | Sentence |
|---|---|---|
| 422 | `/confirm` | "the reset of the settings GET v1/alfa/reset-defaults lists was not confirmed. Nothing was saved. Send "confirm": true to reset them." |
| 409 | | "Alfa Commerce is in maintenance: Clear everything is running, paused or did not finish. Nothing was changed." |
| 500 | | "This could not be finished, and part of it may have been done. The log says why. Check what stands before you try again." The Options and the groups' price display are saved one after the other: read them again. |

While Clear everything runs or is paused, every route answers 503 first (see
[Maintenance during Clear everything](../architecture/integrity-and-security.md#maintenance-during-clear-everything)).
The API leaves out Clear everything itself.

## Price check

The **Price check** page: where the check stands, and each section's findings (see
[The sections](../services/price-check.md#the-sections)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/priceaudit` | Where the check stands, with each section's count | Configure (`core.admin`) of Alfa Commerce, which a Super User holds |
| `GET v1/alfa/priceaudit/findings?filter[section]=unpriced` | One section's findings, a page at a time | The same |
| `POST v1/alfa/priceaudit/recheck` | **Check again** | The same |

```json
{"data": {"type": "priceaudit", "id": "price_audit", "attributes": {
  "id": "price_audit", "state": "complete", "checked_at": "2026-12-03 06:00:04", "...": "...",
  "sections": {"unpriced": {"count": 2, "available": true},
               "untaxed": {"count": 0, "available": true, "taxes": 3},
               "sale_above": {"count": 1, "available": true}}}}}
```

The answer holds the fields of [Where a check stands](#where-a-check-stands), and `sections`, null before a first
result, else an object by section in the page's order: `unpriced`, `sale_above`, `sale_large`, `sale_below_rules`,
`sale_open_ended`, `rules_out_of_period`, `untaxed`, `stacked`, `inverted_rows`. Each holds `count` (integer, the
findings kept) and `available` (boolean, false when the section could not be read: `unpriced` and `stacked` read the
price index, and need it prepared); `untaxed` adds `taxes`, how many published taxes are in their period.

**The findings.** `filter[section]` is required; another value answers 400, "filter[section] must be one of unpriced,
sale_above, ...". `meta.total` is the section's count.

```json
{"data": [{"type": "priceaudit", "id": "sale_above:1", "attributes": {
  "id": "sale_above:1", "section": "sale_above",
  "item": {"id": 12, "name": "Cordless drill", "sku": "DR-18", "combination_id": 0},
  "rule": null, "row_id": 340,
  "detail": {"sale_price": "89.00", "replaced_price": "79.00", "sale_pins": "start"}}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | string | `section:n`, the finding's place in its section, from 1 |
| `section` | string | Its section |
| `item` | object or null | The product: `id`, `name` (in the reader's language), `sku`, and `combination_id` (the variant, 0 for the product itself); null for a finding about a rule |
| `rule` | object or null | The rule: `kind` (`discount` or `tax`), `id` and `name`; null for a finding about a product |
| `row_id` | integer or null | The price row the finding is about |
| `detail` | object | The section's facts, below |

| Section | `detail` holds |
|---|---|
| `unpriced` | `kind`: `no_price` (no price row) or `zero` (a price of zero), with `final_price` (decimal text) for `zero` |
| `sale_above`, `sale_large` | `sale_price`, `replaced_price` (decimal text) and `sale_pins` (`start`, a sale price without tax, or `final`, a sale price with tax); `sale_large` adds `share_percent` (a number, one decimal) |
| `sale_below_rules` | `sale_final_price` and `rules_final_price` (decimal text, with tax), and `rules`, the names of the discount rules, joined with commas |
| `sale_open_ended` | `sale_price`, `sale_pins` and `starts_at` |
| `rules_out_of_period` | `status` (`expired` or `upcoming`), `starts_at` and `ends_at` |
| `untaxed` | Nothing: `[]` |
| `stacked` | `rules` (the names, joined with commas), `rule_count` (integer) and `discount_percent` (decimal text) |
| `inverted_rows` | `sale_row` (integer, the sale's price row), `period_price`, `sale_price`, `sale_pins`, `starts_at` and `ends_at` (null for none) |

**Check again.** No body. The answer is 202 with where the check stands and `Location` naming its run. `meta.message`
is "The price check is queued; this page follows it." or "A price check is already waiting or running; a run already
under way checks once more from the start when it ends, so it covers what changed meanwhile. This page follows it." A
check that could not be queued answers 500, "The price check could not be queued; the log says why."

## Stock check

The **Inventory audit** page: where the check stands, each section's findings, and the page's repairs (see
[The Inventory audit page](../services/stock.md#the-inventory-audit-page)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/inventoryaudit` | Where the check stands, with each section's count | Configure (`core.admin`) of Alfa Commerce, which a Super User holds |
| `GET v1/alfa/inventoryaudit/findings?filter[section]=physical_mismatch` | One section's findings, a page at a time | The same |
| `POST v1/alfa/inventoryaudit/recheck` | **Check again** | The same |
| `POST v1/alfa/inventoryaudit/repair` | **Repair stock figures** of one product | The same |
| `POST v1/alfa/inventoryaudit/repair-all` | **Repair all** of a section, or of the products named | The same |
| `POST v1/alfa/inventoryaudit/write-off` | **Write off** the stock of a stock identity kept only for order history | The same |
| `POST v1/alfa/inventoryaudit/resolve-line` | **Record resolution** of an order line's stock identity | The same |
| `POST v1/alfa/inventoryaudit/serve-first` | **Serve this order first** | The same |

The answer of the read holds the fields of [Where a check stands](#where-a-check-stands), and `sections`, null before
a first result, else an object by section, each `count` (the findings kept) and `products` (the products it names).
The sections, in this order, are the inconsistencies `ledger_missing`, `integrity_hold`, `physical_mismatch`,
`salable_mismatch`, `stranded_parent`, `untracked_stock`, `archived_stock`, `untracked_projection`,
`orphan_stock_row`, `retired_ledger_unbalanced`, `orphan_reservation`, `reserved_mismatch`, `excess_reservation`,
`short_deduction`, `unexplained_quantity`, `unresolved_line` and `untracked_claim_line`, then the classifications,
for information only: `historical_parent_line`, `resolved_line` and `reservation_queue`.

**The findings.** `filter[section]` is required; another value answers 400, "filter[section] must be one of
ledger_missing, ...". `meta.total` is the section's count.

```json
{"data": [{"type": "inventoryaudit", "id": "physical_mismatch:1", "attributes": {
  "id": "physical_mismatch:1", "section": "physical_mismatch", "category": "physical_mismatch",
  "key": "physical_mismatch|12|0||item", "item_id": 12, "combination_id": 0, "location_id": null,
  "unit": "item", "projection": 5, "canonical": 3, "drift": 2,
  "detail": {"...": "..."}}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | string | `section:n`, the finding's place in its section, from 1 |
| `section`, `category` | string | Its section |
| `key` | string | The finding's own key |
| `item_id` | integer | The product |
| `combination_id` | integer | The variant, 0 for the product itself |
| `location_id` | integer or null | The stock location; null for a finding about the whole unit |
| `unit` | string | What it is about: `item`, `combination`, `parent` (a product with variants) or `line` (an order line) |
| `projection` | number or null | The figure found |
| `canonical` | number or null | The figure it should be, the authoritative one |
| `drift` | number | The quantity at issue, signed |
| `detail` | object | The section's own facts, below |

Quantities in `detail` are numbers. A finding about an order line holds the line's facts: `order_id`, `line_id`,
`order_open` (boolean), `ordered`, `delivered`, `returned`, `deducted_net` (delivered less returned), `outstanding`,
`active_reservations` (integer) and `placed_tracked` (boolean, whether the line was placed while its unit tracked
stock). `recorded` is the resolution recorded for the line, or null: `resolution_id`, `action`, `created`,
`created_by`, `reason`, `revision`, `resolved_combination_id`, `consumed` (boolean, stock reserved or moved on it
since) and `superseded` (the resolutions it replaced). `candidates` lists the variants a resolution may name:
`combination_id`, `archived` (boolean) and `sku`; `parent` (boolean) says whether the product itself may be named.

| Section | `detail` holds |
|---|---|
| `ledger_missing`, `untracked_projection` | `stock` and `available` (the figures stored, or null), `physical` and `salable` (what the stock records give) and `rows` (the stock records counted) |
| `integrity_hold` | The same, and the hold: `hold_id`, `created`, `created_by`, `operation_id`, `source_line_id` (or null), `stock_figure` and `available_figure` (the figures when it was set, or null) |
| `physical_mismatch` | `rows`; for a product with variants (`unit` `parent`), `combinations` (its current variants) and `counting` (those published and tracking stock) instead |
| `salable_mismatch` | `rows` and `reserved`; for a product with variants, `combinations` and `counting` |
| `stranded_parent` | `stock_id`, `reserved`, `rows`, `parent_on_hand`, `parent_reserved`, `combination_on_hand`, `combination_salable`, `excluded` (true), `active_reservations`, `pending_effects`, `open_lines` and `outstanding` |
| `untracked_stock` | `stock_id`, `on_hand`, `reserved`, `active_reservations` and `open_order_lines` (integer) |
| `archived_stock` | `stock_id`, `on_hand`, `reserved`, `active_reservations`, `pending_effects`, `open_lines`, `outstanding`, `archived_item` (boolean) and `excluded` (true) |
| `orphan_stock_row` | `stock_id`, `reason` (`item_gone`, `combination_gone` or `combination_foreign`), `owner_item_id` (the product the variant belongs to, or null), `quantity` and `reserved` |
| `retired_ledger_unbalanced` | `movements` (integer) and `net` |
| `orphan_reservation` | `reason` (as for `orphan_stock_row`), `reservations` (integer) and `remainder` |
| `reserved_mismatch` | `stock_id` (null when the location has no stock record), `reserved`, `active_remainder` and `active_reservations`; for a record held below its reservations where no backorder is allowed, the facts of `reservation_queue` instead |
| `excess_reservation` | `order_id`, `line_id`, `ordered`, `delivered`, `outstanding`, `reserved`, `order_cancelled` (boolean), `pending_effects` and `reservations` (a list of `combination_id`, `location_id` and `reserved`) |
| `short_deduction` | `order_id`, `line_id`, `ordered`, `delivered`, `returned`, `outstanding` and `reserved` |
| `unexplained_quantity` | `stock_id`, `quantity`, `movements_net` and `movements` (integer) |
| `unresolved_line` | The line's facts, `refused_effects` (integer), `reason` (as for `orphan_stock_row`), `candidates`, `parent` and `recorded` |
| `untracked_claim_line` | The line's facts and `on_hand` |
| `historical_parent_line` | The line's facts, `parent_on_hand`, `parent_salable`, `candidates`, `parent` and `recorded` |
| `resolved_line` | The line's facts, `candidates`, `parent` and `recorded` |
| `reservation_queue` | `stock_id`, `on_hand`, `reserved`, `waiting` and `reservations`, in the order they are served: `order_id` and `line_id` for an order (`source`, its kind and id, for another claim), `reserved`, `backed` (what the stock covers), `waiting`, and `served_first` (the reason) for one served first |

**Check again.** No body. The answer is 202 with where the check stands and `Location` naming its run. `meta.message`
is "The inventory audit is queued; this page follows it." or "An inventory audit is already waiting or running; a run
already under way checks once more from the start when it ends, so it covers what changed meanwhile. This page follows
it." A check that could not be queued answers 500, "The inventory audit could not be queued; the log says why."

### The repairs and the other actions

Each action is recorded under the account's name, answers 200 with what it did and the page's sentence in
`meta.message`, and asks the check again. An id that is not a whole number above 0 answers 422 at its key, "send an
id." (for `combination_id`, "send an id, or 0 for the product itself."); a `reason` that is not text answers 422 at
`/reason`, "send the reason as text."; a refusal for the state of the stock answers 409, in the page's words. An action
that failed answers 500, "This could not be finished, and part of it may have been done. The log says why. Check what
stands before you try again.", its reason in the log `com_alfa_inventory.php`.

**Repair stock figures**, `{"item_id": 12}`: the product's and its variants' stock figures set to what the stock
records say, and any hold that keeps them from sale ended. The answer is
`{"id": 12, "item_id": 12, "operation_id": "...", "corrected": 2, "released": 0}` (the figures corrected and the
units offered for sale again), with "Stock
figures of item 12 repaired (operation ...): 2 figures corrected." or "Stock figures of item 12 already matched its
stock records (operation ...).", then "Units no longer held back from sale: ...". A product that is gone answers 422 at
`/item_id`.

**Repair all** takes one of `{"section": "physical_mismatch"}` or `{"item_ids": [12, 14]}`:

- A section is repaired by a background job (`stock.repair`): 202, with `Location` naming its task. The sections a
  repair fixes are `ledger_missing`, `physical_mismatch`, `salable_mismatch`, `untracked_projection` and
  `integrity_hold`.
- Up to 50 products named are repaired in the request, one after the other, and the run stops at the first product
  that refuses: 200. More than 50 go to the same job, 202.

The answer is `id` (the section, or `products`), `job` (integer or null), `joined` (boolean), `repaired`,
`corrected`, `released`, `total`, `stopped` (boolean), `stopped_at` (the product it stopped at, or null) and
`refusal` (why, or null). The job's own counts are in its task's `result` (see
[Tasks](./documents-and-tasks.md#tasks)). `meta.message` is "The repair runs in the background: this page follows it,
one product after the other, each repair recorded under your name. It stops at the first product that refuses.",
"The same repair is already running in the background: this page follows that run.", "12 products repaired: 30
figures corrected, 0 units no longer held back from sale." or "Stopped at item 14 after 1 of 2 products were repaired
(3 figures corrected): ...". Refused, with 422:

| Pointer | Sentence |
|---|---|
| | "send a section of the check, `{"section": "physical_mismatch"}`, or the products, `{"item_ids": [12, 14]}`, one of the two." |
| `/section` | "send a section of the check, as GET v1/alfa/inventoryaudit names them." |
| `/section` | "No product was named to repair.", for a section no repair fixes |
| `/item_ids` | "send the ids of the products, [12, 14]." |
| `/item_ids` | "No product was named to repair.", for an empty list |
| `/item_ids` | "More products were named than one request carries. Use the section's Repair all, which takes the section itself." (code `too_many`) |

**Write off**, `{"item_id": 12, "combination_id": 0, "reason": "Counted none left"}`: each stock record of the stock
identity set to zero, as adjustments with the reason. `combination_id` is 0 for the product itself, also when left
out. The reason is required, 1 to 255 characters. The answer is
`{"id": "12:0", "item_id": 12, "combination_id": 0, "operation_id": "...", "rows": 2, "written_off": 4}`
(`written_off`, a number, the quantity written off), with "Stock held on ... written off (operation ...): 2 stock
records set to zero." Refused:

| Status | Pointer | Sentence |
|---|---|---|
| 422 | `/reason` | "A reason is required to write stock off." |
| 422 | `/reason` | "The reason is longer than 255 characters: shorten it. Nothing was changed." |
| 422 | `/item_id` (`/combination_id` when one is named) | "The item no longer exists" or "The combination no longer exists" |
| 409 | | "The stock held on ... cannot be written off while it is claimed: ... The reservations must be released and the stock effects applied first." |
| 409 | | "The stock held on ... cannot be written off while ... open order lines whose stock moves against it still need it: ... Fulfil or cancel those orders first." |
| 409 | | "... is still part of the current catalogue, so it cannot be written off here; change its stock in the item's editor instead." |
| 409 | | The stock service's own sentence, when it would bring a stock record below what its reservations hold |

**Record resolution**, `{"line_id": 7, "action": "bind_unit", "combination_id": 31, "reason": "Sold as blue"}`: the
stock identity an order line's stock moves against. `action` is `historical_parent` (the line moves the
product's own stock) or `bind_unit` (a variant of the same product, `combination_id`). `supersedes`, the id of the
resolution recorded before, corrects it. The answer is `resolution_id` (also the `id`), `operation_id`, `order_id`,
and the stock movements of the order queued again: `queued`, `applied`, `refused` and `waiting`. A reason is
required, 1 to 255 characters: 422 at `/reason`, "A reason is required to resolve an order line." (a longer one as
for Write off). An `action` that is not text answers 422 at `/action`, "send historical_parent (the line moves the
product's own stock) or bind_unit (a combination of the same product, with combination_id)." The stock service's
refusals are "Order line #7 was not resolved: ...", followed by why: 422 at `/action` ("The chosen resolution is not
one that can be recorded."), `/line_id` ("The order line no longer exists.") or `/combination_id` ("The chosen stock
identity does not belong to the same item, or it is the item itself while the item has combinations."); 409 at
`/supersedes` ("A resolution was recorded or corrected for it after this page was loaded. Reload the page and review
it before recording again."), and 409 for the others.

**Serve this order first**, `{"order_id": 9, "reason": "Promised for Friday"}`: every open reservation of the order
moved ahead of the others on the stock records it stands on, and its stock movements still owed applied where the
stock allows. The reason is required, 1 to 255 characters: 422 at `/reason`, "A reason is required to serve an
order first." The answer:

```json
{"id": 9, "order_id": 9, "operation_id": "...", "records": 2, "ahead_of": [{"source_type": "order", "source_id": 8}], "owed": 0, "applied": 0}
```

`records` is the stock records it moved ahead on, `ahead_of` the claims it moved ahead of, and `owed` and `applied`
its stock movements still owed and those applied now. `operation_id` is null and
`meta.message` "Order #9 already comes first on every stock record its reservations stand on; nothing was changed."
when there was nothing to move. Refused with 409, "Order #9 was not served first: its stock was in use by another
stock change at that moment, so nothing was changed. Try again." or "Order #9 was not served first: ...".

## Media

Tools, **Media maintenance**: the shop's media entries, and the uploaded files no entry names (see
[The other tabs of Tools](../architecture/integrity-and-security.md#the-other-tabs-of-tools)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/media` | The media entries, newest first | Use Maintenance Tools |
| `DELETE v1/alfa/media/:id` | **Delete** an entry and its files | The same |
| `GET v1/alfa/media/untracked` | **Untracked files**: the files of the upload folder no entry names | The same |
| `POST v1/alfa/media/untracked/delete` | **Delete** the untracked files named | The same |
| `POST v1/alfa/media/clean` | **Delete all** of a kind | The same |

The entries' filters: `filter[status]` (`orphan`, the entries whose record is gone, or `missing`, the entries whose
file is gone; another value answers 400, "filter[status] must be orphan or missing.") and `filter[search]` (words of
the path or of the origin, or a number, the id of the record the entry belongs to). `list[ordering]` is one of `id`
(the default), `item_id`, `origin`, `type`, `ordering`, `path` and `has_parent`, and `list[direction]` is `asc` or
`desc` (`desc` by default); another value answers 400, "list[ordering] must be one of id, item_id, origin, type,
ordering, path, has_parent." or "list[direction] must be asc or desc."

```json
{"data": [{"type": "media", "id": "88", "attributes": {
  "id": 88, "origin": "item", "item_id": 12, "type": "image",
  "path": "images/commerce/drill.webp", "thumbnail": "images/commerce/thumbs/drill.webp",
  "url": "https://your-shop.example/images/commerce/drill.webp?...", "thumbnail_url": "...",
  "alt": null, "ordering": 0, "is_orphan": false, "file_missing": false}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The entry's id |
| `origin` | string | What kind of record it belongs to: `item`, `category`, `manufacturer`, `combination`, `payment` or `shipment` |
| `item_id` | integer | The id of that record |
| `type` | string | `image` for a file of the site, `url` for an image at an outside address, which has no file of its own. A write, in the administrator or over the REST API, takes only these two |
| `path` | string | The file, from the site's root, or for `url` the outside address whole |
| `thumbnail` | string or null | The thumbnail's file, from the site's root |
| `url`, `thumbnail_url` | string, string or null | Their addresses, versioned, so a file written again is not shown from a cache |
| `alt` | string or null | The image's alternative text |
| `ordering` | integer | Its place among the record's images |
| `is_orphan` | boolean | True when the record it belongs to is gone |
| `file_missing` | boolean | True when its file is gone (never for `url`) |

**Delete** answers 204. The entry's files go with it, unless another entry names the same file. An entry that does not
exist answers 404, "No item(s) selected."

**Untracked files** are the files in the upload folder of the Options (`images/commerce` by default) that no entry
names as its file or its thumbnail, by path, `asc` by default; `filter[search]` keeps the paths that hold its words
and `list[direction]` turns the order. A file holds `id` and `path` (the same, from the site's root), `size` (integer,
bytes), `modified` (date text, UTC) and `url`.

**Delete the untracked files** takes `{"paths": ["images/commerce/old.webp"]}`. Each path is checked again: a file
outside the upload folder, or one an entry names, is not deleted. A list that is empty or holds anything but paths
answers 422 at `/paths`, "send the paths of untracked files GET v1/alfa/media/untracked lists,
["images/com_alfa/items/old.webp"]."

**Delete all** takes `{"kind": "orphan"}`: `orphan` (every entry whose record is gone), `missing` (every entry whose
file is gone) or `untracked` (every untracked file). Another kind answers 422 at `/kind`, "send what to delete all
of: orphan (rows whose product, category, manufacturer, combination or method is gone), missing (rows whose file is
gone) or untracked (files no row names)."

The two answer 200 with `{"id": "orphan", "kind": "orphan", "deleted": 3}`, the same count in `meta.deleted`, and
`meta.message` "Media entries deleted: 3." (for files, "3 file(s) deleted from disk.").

## Extensions

Tools, Extensions, **Manage Alfa extensions**: the separately installed Alfa extensions, their **Clear Data**, and
their removal (see [The other tabs of Tools](../architecture/integrity-and-security.md#the-other-tabs-of-tools)).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/extensions` | The extensions, as the screen lists them | Use Maintenance Tools |
| `POST v1/alfa/extensions/clear` | **Clear Data** of the extensions named | Use Maintenance Tools, Access Administration Interface (`core.manage`) of Alfa Commerce, and Clear Alfa data |
| `POST v1/alfa/extensions/remove` | **Remove extension only**: Joomla uninstalls them, their data stays | Use Maintenance Tools, and Access Administration Interface and Delete of the Extension Manager |
| `POST v1/alfa/extensions/remove-data` | **Remove extension and its data**: each clears its data, then Joomla uninstalls it | All of the above |
| `POST v1/alfa/extensions/:id/retry-load` | **Try loading again**: the next read loads its code again | Use Maintenance Tools |

The list holds every installed Alfa extension but Alfa Commerce and what it bundles, and every plugin of another group
that clears data of its own in Alfa. `meta` adds `busy` (boolean, a clear at work now), `may_clear` and `may_remove`
(booleans, what the account may do) and `phrase`, the words a clear asks to be sent, `DELETE EXTENSION DATA`.

```json
{"data": [{"type": "extensions", "id": "231", "attributes": {
  "id": 231, "key": "plg_alfa_example", "type": "plugin", "element": "example", "folder": "alfa",
  "client_id": 0, "name": "Alfa - Example", "version": "1.2.0", "enabled": true, "locked": false,
  "description": "...", "support": {"status": "supported", "message": null, "stale": false},
  "last": null, "settings": true,
  "compatibility": {"verdict": "compatible", "built_for": "3.0"},
  "language_pack": false, "children": []}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | integer | Joomla's extension id |
| `key` | string | Its key: `plg_` and its folder and element for a plugin (`plg_alfa_example`), the element otherwise |
| `type`, `element` | string | Joomla's type and element |
| `folder` | string or null | A plugin's group |
| `client_id` | integer | 0 site, 1 administrator |
| `name`, `version`, `description` | string, string or null, string or null | Its name, its version and its description, as plain text |
| `enabled`, `locked` | boolean | Whether it is enabled, and locked in Joomla |
| `support` | object | What Clear Data can do with it: `status`, `message` (string or null, why) and `stale` (boolean, true when an earlier request stopped while loading its code, which is then not loaded again until **Try loading again**). `status` is `supported`; `unsupported` (Automatic Clear Data not supported); `failed` (its code could not be loaded); `unread` (a plugin of another group whose code could not be read, so whether it clears data of its own is not known); `remove_only` (a module, or a package without plugins); or `busy` while a clear is at work. Only `supported` can be cleared. |
| `last` | object or null | Its last Clear Data: `status` (`clearing`, `cleared`, `failed`, `unsupported` or `unavailable`), `at` (UTC), `source` (the action that ran it) and `message`; null before the first |
| `settings` | boolean | Whether this account may open its settings |
| `compatibility` | object or null | Whether it is built for this version of Alfa Commerce: `verdict` (`compatible`, `needs_build` or `not_stated`) and `built_for` (the lines of Alfa Commerce it names, `3.0`, `2.2 to 3.0`, `2.2 and later`, or null); null when that could not be read |
| `language_pack` | boolean | List row only: whether it is a language pack |
| `children` | list of objects | List row only: a package's extensions, each with the fields above but these two |

**The three actions** take `{"ids": [231], "phrase": "DELETE EXTENSION DATA"}` (Remove extension only takes `ids`
only), and answer 200 with each extension's outcome, in the order sent: `id` and `key` (its key), `name`, `status`
(`cleared`, `removed`, `kept` (cleared, but Joomla did not uninstall it, or Remove extension only did not), `failed` or
`refused`) and `message`, the screen's sentence ("Alfa - Example was uninstalled; its data is kept."). An id the
screen does not list is `refused`, "Extension 12 is not an Alfa extension this screen manages. Nothing was done with
it."; a locked extension is not removed. Refused before anything is done:

| Status | Pointer | Sentence |
|---|---|---|
| 422 | `/ids` | "send the ids of the extensions, as GET v1/alfa/extensions gives them, [12]." |
| 422 | `/phrase` | "the words that confirm it were not sent. Nothing was saved. Send phrase, DELETE EXTENSION DATA, to confirm." |
| 422 | `/phrase` | "The confirmation does not match: type DELETE EXTENSION DATA exactly. Nothing was changed." |
| 403 | | The permission sentence of the action, "Clear Data takes the Tools permission and the permission to clear Alfa data. Nothing was changed." |
| 409 | | "Alfa Commerce is in maintenance: Clear everything is running, paused or did not finish. Nothing was changed." (Clear Data, and Remove with its data) |
| 409 | | "Clear everything or another Clear Data is at work now. Try again when it has finished. Nothing was changed." |
| 500 | | "Tools > Extensions stopped with an unexpected error before it finished; the details are in the maintenance log (com_alfa_maintenance.php). Each extension's last Clear Data is shown on its row: check them before you try again." |

**Try loading again.** No body. The answer is `{"id": 231, "name": "Alfa - Example"}`, with "Alfa - Example: its code
will be loaded again on this page." An extension the screen does not list answers 404, "Extension 231 is not an Alfa
extension this screen manages. Nothing was done with it."; a clear at work answers 409, as above.

## The bell's notifications

The notifications of the bell and of its history, as the bell shows them to the account that asks (see
[The bell and the Notifications list](../services/notifications.md#the-bell-and-the-notifications-list)). An account
sees and changes only the notifications meant for it (see
[Who sees a notification](../services/notifications.md#who-sees-a-notification)). The outgoing notifications are on
[Outgoing notifications](./notifications.md).

| Route | What it does | Permission |
|---|---|---|
| `GET v1/alfa/notifications` | The notifications | Notifications: View |
| `POST v1/alfa/notifications/:id/read` | **Mark read** | Notifications: View, and Notifications: Mark Read and Dismiss |
| `POST v1/alfa/notifications/:id/dismiss` | **Dismiss** | The same |

Filters: `filter[scope]`, `active` (the default, the bell: not dismissed) or `history` (every notification still
kept, the dismissed ones too); `filter[read]`, `read` or `unread`; `filter[severity]`; `filter[group]`; and
`filter[search]` (words of the title or the message). Another scope or read answers 400, "filter[scope] must be active
or history." or "filter[read] must be read or unread." The list comes worst severity first, then the newest;
`list[ordering]` (`id`, `severity`, `notify_group`, `created`, `readed`, `dismissed`) and `list[direction]` order it
instead.

```json
{"data": [{"type": "notifications", "id": "17", "attributes": {
  "id": 17, "severity": "warning", "group": "COM_ALFA_NOTIFY_GROUP_INVENTORY", "title": "...", "message": "...",
  "link": "index.php?option=com_alfa&view=inventoryaudit", "dismissible": false,
  "created": "2026-12-03 07:12:40", "read": null, "read_by": null, "dismissed": null,
  "expires": null}}]}
```

| Field | Type | What it is |
|---|---|---|
| `id` | integer | The notification's id |
| `severity` | string | `danger`, `warning`, `info` or `success` |
| `group` | string | The group it is listed under, as stored, not translated: for core's, a language key, `COM_ALFA_NOTIFY_GROUP_GENERAL`, `_ORDERS`, `_INVENTORY`, `_DOCUMENTS`, `_PAYMENTS`, `_SHIPPING`, `_SETUP` or `_SECURITY`; an extension may name a key of its own or plain text. `filter[group]` takes the same value. |
| `title`, `message` | string | Its words, in the reader's language |
| `link` | string or null | The address it opens; null when it has none or the reader may not follow it |
| `dismissible` | boolean | Whether it can be dismissed. One that cannot goes by itself once what it reports is fixed. |
| `created` | date text | When it was made, UTC |
| `read` | date text or null | When it was marked read, UTC |
| `read_by` | integer or null | The user who marked it read |
| `dismissed` | date text or null | When it was dismissed, UTC |
| `expires` | date text or null | When it goes, UTC |

**Mark read** and **Dismiss** take no body and answer 200 with the notification. Both change the notification for
every administrator. A dismissed notification goes to the history, kept for the history's days; one already dismissed
is answered as it is. A notification that cannot be dismissed answers 409, "This notification cannot be dismissed: it
goes by itself once what it reports is fixed. Mark it read instead." A notification the account is not shown answers
403, and one that does not exist 404, "Record does not exist."

## The carts' Purge

The carts list's **Purge expired carts**: the carts nobody has touched for longer than their retention, 7 days for an
empty cart and 90 days for a cart with items, deleted by the background job `cart.retention` (see
[When it is used](../architecture/background-work.md#when-it-is-used)).

| Route | What it does | Permission |
|---|---|---|
| `POST v1/alfa/carts/purge` | Asks the job now | Carts: Delete |

No body. The answer is 202 with the task (the fields of [Tasks](./documents-and-tasks.md#tasks), `last_error` only for
an account with Use Maintenance Tools) and `joined`, a boolean, true when the job was already waiting or running.
`Location` names the task. `meta.message` is "Queued: Delete the carts past their retention. The task named in
Location shows where it stands." or "Already waiting or running: Delete the carts past their retention. This ask
joined it; the task named in Location shows where it stands." A job that could not be queued answers 500, "Not
queued: Delete the carts past their retention. The server's log says why."
