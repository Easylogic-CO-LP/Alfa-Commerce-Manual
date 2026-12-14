---
sidebar_position: 6.2
title: The price check
description: The page that lists what the catalogue's prices say that a shop would not want them to say, the background job that computes it in bounded steps and keeps it, its sections and options, when its result is out of date, and where it is reached from.
---

# The price check

<AlfaVersion verified="3.0.0" />

The price check lists what the catalogue's prices say that a shop owner would not want them to say: products without
a price, sales above the price they replace or taking a large share of it, rules published outside their period,
products no tax reaches, and more. Each finding links to the product, the price row, the discount or the tax it is
about, where it is put right. The check itself changes nothing. How a price is worked out is on
[Pricing](./pricing.md), and the rules it judges on [Discount rules and taxes](./discounts.md).

## What it does

The page is `index.php?option=com_alfa&view=priceaudit`, titled **Price check**, for a user with the component's
**Configure ACL & Options** permission (`core.admin`), which Super Users hold and **Options** > **Permissions** can give
another group; anyone else is refused. It shows the result the check's background job last kept,
and computes nothing while it is served.

From the top:

1. Where the check stands: "Checked" and when (the date and how long ago), or "The prices have not been checked yet.",
   "The last check failed: ..." with the reason, or "Prices or rules changed ..., after the check: the result may be
   out of date."; while its job is on, "A check is running; the last complete result is shown below until it ends.",
   "A check is waiting to start; the last complete result is shown below until it ends." for a job waiting its turn,
   or "A check starts at ...; the last complete result is shown below until it ends." for one waiting for a start
   ahead, such as a run retried after a failed step. Under any state but the first, the moment the kept result was
   checked, when there is one; then "The next scheduled check: ..." or "The scheduled check is off (Background).";
   and **Check again**, or **Check now** while the check waits for a start ahead: the same action, which makes the
   waiting job due now, with no second job. The page follows a check that runs or waits its turn, and one waiting for
   a start ahead from that start, so looking at the page never starts it early.
2. What the result was read for: "Read on ... for the shop's currency and the anonymous visitor with no place, the
   shopper the catalogue listing prices for.", the price index context it read ("Price index context #3."), and "The
   pricing engine priced 40 sale rows under their own dimensions; 0 could not be priced (the log says why)."
3. One folded block for each kind of finding, every kind shown so that what was checked is on the page: its title with
   its count, its description, and its first rows. A section with more rows than a page says "Rows 1 to 20 of 64." with
   **Page through them**, which opens the section with Joomla's pager. A page holds as many rows as Joomla's list limit
   (Global Configuration, 20 unless changed). Its columns are **Product** (the product's name and SKU, and
   "combination #12" for a variant), **Price row**, **Rule** (a discount or a tax) and **Details**, the finding's own
   facts.
4. Last, the counters of the price index.

When the check found nothing and the index is complete, the page says "No finding."

## When it is used

The check runs in the background once a day, and when **Check again** or **Check now** is pressed. A check waiting
for a start ahead begins at that start without a cron job while an administrator page of a user who manages Alfa
Commerce is open: through the System - Alfa Commerce Sync plugin, the page asks the background work to run at the start
of the next job that waits for one within 1,800 seconds (`Runner::STAFF_REPEAT_CAP_SECONDS`); see
[Background work](../architecture/background-work.md). Staff reach its page from:

- **Price check** in the toolbar of **Discounts** and of **Taxes**;
- Tools > Maintenance, the card **Price check**, with its button **Open the price check** and a line on where it stands
  ("Last run ...; the next run starts at ..." while a run waits for its start);
- the Dashboard's **Worth a look**, the tile **Prices**, when there is something to act on (below);
- the bell, "The prices need a look", on the same rule.

Its own toolbar leads back to **Discounts**, **Taxes** and **Products**, and to the Options.

## The sections

| Section | Badge | What it lists |
|---|---|---|
| **Published products without a price, or priced at 0** | Red | A published product no price row of which applies to the anonymous visitor now, so it is listed without a price; or a unit of it priced at 0 (0 is a valid price). Each kind by its option, below. Read from the price index. |
| **Sales above the price they replace** | Red | A custom discount higher than the price it stands in for: the price without tax, or the price with the row's own taxes when the sale pins the final price. The save refuses such a sale under **Price**, so the rows listed are sales written another way, such as an import or a direct write to the database, or sales that pin a final price above the price with tax. |
| **Sales taking more than 50% of the price** | Amber | A custom discount that takes more than the option's share of the price it replaces, on the same basis |
| **Sales giving less than the rules they replace** | Amber | "A sale replaces every discount rule its product or variant takes. These sales leave the customer paying more than those rules would have given, under the row's own dimensions." The rules are named. |
| **Sales without an end date** | Blue | Custom discounts that run until they are removed, by its option; an open end is allowed |
| **Discounts and taxes published outside their period** | Amber | Published rules whose period has ended or has not started. The engine ignores them; the lists show them as published until this check, or the **Period** column of **Discounts**, says otherwise. |
| **Published products no tax reaches** | Red | While published taxes in their period exist, the products none of them reaches for the anonymous visitor, so they are sold with no tax: a tax scoped to categories or manufacturers the product is not in, or a product with no category. With no published tax in its period: "No published tax in its period: the setup checks cover that; nothing is judged here until one exists." |
| **Products with stacked rules above 50% of the price** | Amber | Two or more discount rules reach the product together, and its price in the index is more than the option's share below its base price, while no sale of its own stands (a sale is judged with the sales) |
| **Price rows with the period on the wrong row** | Red | A row with a period and no sale beside a row of the same scope and quantity range without a period that carries the sale: the sale runs for ever and the period row wins for its dates without one. Both rows are named. |
| **The price index** | Green when complete, else amber | The counters of the price index check (below) |

The share in two titles is the option's, 50% unless changed. A section that reads the price index (the products
without a price, the stacked rules) is not available when the index holds no prepared context for the anonymous
visitor: it says "Not available: it reads the price index context of the anonymous visitor.", and the page says "The
price index holds no prepared context for that shopper yet, so the sections that read it are not available. Rebuild
catalogue projections from Tools prepares it."

The sales judged are the published price rows with a custom discount, of published products, whose period has not
ended. A sale is compared with the rules that its own unit takes: a product's sale, and a sale of a variant that
follows its product, with the rules the product takes; a variant's sale with the rules the variant's own **Discount
rules** switch gives it, so a variant set to **Excluded from all rules** is never listed as below the rules, and a
variant set to **Apply** under an excluded product is compared with them. The engine prices a sale under its row's own
dimensions (the editor's own preview, one run for each sale row) only for a sale that pins the final price, whose
taxes it needs, and for a unit some rule reaches; a sale on the price without tax of a unit no rule reaches is judged on
the row alone.

### The price index counters

The last block shows the counters of Tools > Maintenance, **Check the price index**: whether the index is complete,
for how many pricing contexts and how many published products and combinations priced apart, then **Rows missing for
now**, **Rows of products or combinations no longer sold**, **Gaps in the periods**, **Products whose stored opening or
price combination differs from the one its card shows**, and **Products left out with no price**. The products left out
are named by id, the first 20 of them, and the rest counted after them (" and 12 more"). While the index is built after
an update, the block says so and counts what is built so far. When something is off: "Rebuild catalogue projections
from Tools writes again what is missing." How the index is kept is on
[The stored price index](./pricing.md#the-stored-price-index).

## The options

Options > Price Display Settings, **Price check**, says what the check reports besides the defects:

| Option | Default | What it does |
|---|---|---|
| **Report published products without a price** | Yes | No: the products for which no price row applies to the anonymous visitor are not reported, for a shop whose products without a price are meant, for example products shown for an enquiry only |
| **Report published products priced at 0** | Yes | No: the products priced at 0 are not reported, for a shop whose price of 0 is meant, for example samples or gifts |
| **Report sales without an end date** | Yes | No: an open end is taken as meant |
| **Report sales and stacked discounts above this share of the price** | 50 | In percent, 1 to 99: the share above which a sale or the stacked rules of a product are reported |

With both of the first two set to No, the section of products without a price reports nothing and is not read at all.
A check judges by the options as they were when its run began.

## How it is computed

One background job, `price.audit`, computes the whole check and keeps it (`PriceAuditJob`). It is light, it reads and
prices and writes only its result, and there is one check at a time: a second ask joins the one waiting, and one made
once a check has started has it check once more from the start when it ends. The runner owes it once a day (every
1,440 minutes); **Check again** on the page queues it due now and comes back to the page, which follows it ("The price
check is queued; this page follows it.", or "A price check is already waiting or running; a run already under way
checks once more from the start when it ends, so it covers what changed meanwhile. This page follows it."). It also
runs from the Background screen. Its steps, from a checkpoint:

1. each section read as a set: its count in one statement, then its rows a page at a time in a fixed order, each page
   after the last row of the page before, so no page reads the rows before it;
2. the sale rows, counted once when the run begins, then read by id after a cursor and judged a batch at a time, 50
   in the first batch and then as many as the time the last batch took allows, the engine pricing each where it must;
3. the price index counters, after which the result is kept whole and the bell is brought in line.

Each step's findings are gathered beside the kept result, never in the checkpoint, so the previous complete result
stays readable while a run is on, and a run that stops goes on from its checkpoint. The result is kept in
`#__alfa_meta` under `price_audit.`: a summary, and each section's findings in pieces of at most 500 rows
(`StoredResult::PIECE_ROWS`), so a page of them reads one or two pieces. The findings keep ids; the page names the
products and rules in its reader's language when it shows them. The page, the Dashboard tile and the bell read that
kept result and nothing else. Stored results in general, and the Background screen, are on
[Background work](../architecture/background-work.md).

### When the result is out of date

Every step of a run judges the data as it was when the run began. A save of a product's own price rows, and a save, a
publish, an unpublish or a delete of a discount or a tax, mark the result out of date with one write of the moment.
The result is out of date while that moment is at or after the moment its run began, so a change made during a run
leaves the result it keeps out of date too. The page then says "Prices or rules changed ..., after the check: the result
may be out of date." until the next run, scheduled or asked for with **Check again**.

## The Dashboard tile and the bell

The tile **Prices** on the Dashboard's **Worth a look** and the bell's notice follow one rule: they show only when the
kept result has findings, or when the last run failed. A check never run, a run with no earlier result, and a result
with nothing found show neither. Both are for whoever holds **Configure ACL & Options** (`core.admin`) on Alfa Commerce.

- The tile is red when the last run failed, else amber. Its figure is the number of findings; its lines are the kinds of
  finding, the largest first, each a link to its section of the page ("3 sales above the price", "the price index is not
  complete"); the strip shows three lines and how many more. It says when its data was taken or, while its check's job
  is on, "Waiting; starts at ..." for a start ahead, "Waiting; starts shortly" for a job waiting its turn, or "A check
  is running, 40% done.". Its action is **Check again**, **Check now** while the check waits for a start ahead, and
  none while the check runs or is due. It leads to the page with **Open the price check**.
- The notice, "The prices need a look", says "The price check found:", the kinds of finding with their counts, then
  "Open the price check to see each finding with the product or rule it is about."; for a failed run it says "The
  last price check failed; open the price check to run it again." and the reason. The check's job raises, updates or
  withdraws it from the result it has just kept, never a
  page. Its facts are the kinds of finding and the failure, not their counts: a count that moves within the same kinds
  does not ring again, and a new kind or a failure does, even after the last notice was dismissed.

## What can go wrong

| What you see | The usual cause |
|---|---|
| The page says the prices have not been checked yet | No run has kept a result: press **Check again** |
| The page says a check starts at a later moment | Its run waits for that start, for example a run retried after a failed step: **Check now** makes it due at once |
| The result says it may be out of date | A price row, a discount or a tax changed at or after the moment the run began: press **Check again** |
| Two sections show "Not available" | The price index holds no prepared context for the anonymous visitor: run **Rebuild catalogue projections** from Tools |
| A product meant to have no price, or a price of 0, is reported | Set the matching option to No |
| A sale typed under **Final price** above the price with tax was saved | The save compares only a sale under **Price** with its price; the check lists it |
| "The pricing engine priced ... sale rows ...; N could not be priced" | The engine could not price those rows under their own dimensions; the log says why |
| **Price check** is missing from a toolbar, or the page is refused | The user lacks the component's `core.admin` permission |

## Not documented yet

- The statements each section reads, beyond their descriptions.
- The order in which a section's rows are kept and shown.
