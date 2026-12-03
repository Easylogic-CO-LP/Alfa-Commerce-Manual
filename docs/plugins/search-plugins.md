---
sidebar_position: 7
title: Search engine plugins
description: What a plugin of the alfa-search group must provide so that its own search engine answers the shop's searches, and how Alfa Commerce keeps that engine's index up to date.
---

# Search engine plugins

<AlfaVersion verified="2.3.0" />

Alfa Commerce always has a working search. It reads the shop's own search index: the words of every product, kept by
the shop in its own database, written by every save and built in the background. It needs nothing installed. Options
calls it "Database search (built into Alfa Commerce)". [The shop's own search index](#the-shops-own-search-index)
describes it.

A **search engine** is a plugin that answers the same searches from its own prepared copy of the catalogue (its
**index**), usually with an understanding of the query of its own: its own ranking, word suggestions while the shopper
types. An engine is a plugin of the group `alfa-search`.

No search engine ships with Alfa Commerce, on purpose: the core package carries the rules an engine follows (the
**contract**), and no engine. So this page prints only what the base class and the contract classes prove. The
plugin's own storage and matching code is yours and is not shown.

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first. The words used here are explained in
the [Glossary](../reference/glossary.md).

## What it does

An engine plugin gives Alfa one object, the **engine**, with two halves:

- a **reader** (the provider), which takes a search and returns the ids of the matching items, best match first;
- a **writer** (the indexer), which Alfa calls to put items into the index and take them out.

Alfa keeps everything else: who may see an item, prices, the page that shows the results, and the walk through the
whole catalogue when the index is rebuilt.

## When it is used

Staff choose the engine in Options, Search, Search engine. The list shows the built-in search and every engine an
enabled plugin registered. An engine that is not ready is listed with the words "not ready".

| The setting | Who answers a search | Who receives item changes |
|---|---|---|
| Database search (the default) | The shop's own search index | The shop's own search index |
| Your engine, and it says it is ready | Your engine's reader | Your engine's writer, and the shop's own search index |
| Your engine, and it says it is not ready | The shop's own search index | Your engine's writer, and the shop's own search index |

Installing or enabling an engine plugin never switches the shop to it. Staff choose it.

Every save writes the shop's own search index, whatever engine is chosen. So the search that answers while your engine
cannot is never a copy that stopped receiving changes.

## What you must provide

| You write | What it is |
|---|---|
| A plugin class that extends `SearchEnginePlugin` | One method, `engine()`, which returns your engine |
| A class that implements `SearchEngineInterface` | The engine: its key, its name, its reader, its writer, and whether it is ready |
| A class that implements `SearchProviderInterface` | The reader |
| A class that implements `SearchIndexerInterface` | The writer |

The three interfaces are in `administrator/src/Service/Search`. The base class is
`administrator/src/Plugin/SearchEnginePlugin.php`.

The base class does the registration for you. It listens to `onCollectSearchEngines` and hands Alfa your engine
together with your plugin's name as **group.element** (for example `alfa-search.example`) and the version from your
manifest.

### The engine (`SearchEngineInterface`)

| Method | What it must return |
|---|---|
| `key(): string` | A fixed name for the engine, with your vendor name first, for example `acme.example`. It is the value saved in Options. Two engines with the same key: the first one registered is kept, the second is ignored and logged. |
| `label(): string` | The name shown in the engine list in Options. |
| `provider(): SearchProviderInterface` | The reader. |
| `indexer(): SearchIndexerInterface` | The writer. |
| `isReady(): bool` | `true` only when the engine can answer correctly now. Answer `false` when the index is empty, was never built, or the service behind it cannot be reached. Do not throw here: answer `false`. |

`engine()` is called each time engines are collected, and that happens on storefront pages. Do not open a network
connection in your engine's constructor. Open it when it is first needed.

### The reader (`SearchProviderInterface`)

One method: `search(SearchQuery $query): SearchResult`.

What you are given, as read-only properties of `SearchQuery`:

| Property | Meaning |
|---|---|
| `keyword` | The search text, already cleaned up by Alfa. |
| `lang` | The language to search, in lower case with an underscore, for example `en_gb`. |
| `limit` | The largest number of ids to return: 1000 for a list of results (the storefront's listing, the REST API's catalogue list), 200 while the shopper types, and 1000 when the caller says nothing. |
| `userId`, `groups` | Who is asking: the user's id (0 for a guest) and the ids of the user groups they belong to. |
| `intent` | Why the search runs (`SearchIntent`): `TYPEAHEAD` while the shopper is typing, `SEARCH` for a search the shopper sent, `SYSTEM`, or `CONTINUATION`. Only `SEARCH` is meant to be counted in statistics (`recordsAnalytics()`). |
| `entity` | What is searched (`SearchEntity`): `ITEM`, `CATEGORY` or `MANUFACTURER`. |
| `context` | A `ResultSetContext` when this search fills a list the shopper will see: its `order` (`relevance`, or `sort:` followed by the key and the direction) and its `offset` (the position of the first row, minus one). `null` for any other search. On a later page of the listing, the count that checks the page's start and the page's cards are one query, with the offset asked for, so your reader is asked once for both. A start past the last page is asked a second time, for the cards, with the last page's offset. |

What you return, a `SearchResult`:

| Constructor argument | Meaning |
|---|---|
| `entity` | The same entity the query asked for. If you cannot search that entity, return an empty result that still names it. |
| `ids` | The matching ids, best match first. The order is the ranking. |
| `limitApplied` | `true` when there were more matches than `limit`. |
| `eventId` | Your own reference for this list of results (a number or a text), or `null`. See [Telling which results a shopper saw](#telling-which-results-a-shopper-saw). |
| `responseSpecific` | `true` when that reference belongs to this one visitor or response. Alfa then keeps the page out of Joomla's page cache. |
| `partial` | `true` when some products could not be searched at all. The listing, the search module and the REST API's catalogue list then say that results may be missing. The shop's own search sets it while its index is being built; an engine that always searches its whole index leaves it `false`, the default. |

When more ids match than `limit`, the listing lists the first ones it is given, best first, and says "More products
match this search than one search lists: the first 1000 are shown. Add a word to narrow it." inside the results; the
REST API's catalogue list adds a warning with the code `search_limit` to `meta.warnings`. The list a shopper sees while
typing claims no count.

Who may see an item is decided by Alfa's catalogue rules, never by the engine. Alfa filters the ids you return with
those rules. An engine may use `userId` and `groups` to apply the same rules earlier. It must not make rules of its
own.

Within one request Alfa remembers the answer to a query and does not ask the reader twice for the same one: the same
words, language, limit, visitor and groups, entity, intent and `context`.

A read of the same search without a `context`, after the listing has read it with one in the same request, is served
the listing's answer: its ids, `limitApplied` and `partial`, without its `eventId`, and your reader is not asked again.
Such reads are the filters' counts and the other re-reads of the search (a filters module's panel, a manufacturer
list); an expressed search and its continuation on a later page count as the same search here. A re-read that comes
before the listing's own read asks your reader itself, with no `context`. So a page of the results asks your reader
once while no value of a field, nor a group of its values, is chosen in the filters. With one chosen, the filters are
read first, so that a filter hidden by its field condition does not narrow the results, and your reader is asked a
second time, without a `context`.

### The writer (`SearchIndexerInterface`)

A **generation** is one complete copy of the index. A rebuild fills a new generation while the old one keeps
answering, then switches. Alfa passes generations around as `IndexGeneration` objects: a `handle` (a text only your
engine understands) and `active` (whether it is the one answering searches).

| Method | What Alfa expects |
|---|---|
| `createGeneration(): IndexGeneration` | Open a new, empty generation and return it. An engine that keeps only one copy may return the active one; a rebuild then writes in place. |
| `writeTargets(): array` | Every generation a single item change must be written to: the active one, plus any being built. An empty list means "nowhere to write" and Alfa reports that nothing was indexed. |
| `write(IndexGeneration $generation, array $documents): IndexWriteResult` | Store these `SearchDocument` objects, each replacing an earlier document with the same id. |
| `delete(IndexGeneration $generation, array $ids): IndexWriteResult` | Remove the documents with these `DocumentId` objects. |
| `activateGeneration(IndexGeneration $generation): void` | Make this generation the one that answers searches. |
| `dropGeneration(IndexGeneration $generation): void` | Delete this generation and its storage. |
| `await(IndexGeneration $generation, float $timeoutSeconds = 30.0): IndexWriteResult` | Wait at most `$timeoutSeconds` until everything written to this generation is stored and searchable, and return any documents that failed late. An engine that writes at once returns an empty result. Throw a `RuntimeException` when the wait runs out. A rebuild asks with what its step has left, never less than 0.1 seconds, and asks again in its next step (see [The whole index is rebuilt](#the-whole-index-is-rebuilt)). |
| `preferredBatchSize(): int` | How many items a rebuild hands you in one `write()` call. Each item comes in every content language, so one call holds up to that many documents times the number of languages. |

`IndexWriteResult` has two properties: `written`, the number of documents accepted, and `failures`, a list of
document key to reason for each document refused. The document key is `DocumentId::key()`.

A `SearchDocument` is one item in one language. Its properties are `id` (a `DocumentId`), `title`, `alias`, `sku`,
`gtin`, `mpn`, `manufacturers`, `categories`, `itemFields`, `combinations`, `version` and `descriptions`. Its methods
`itemId()` and `language()` read the item and the language from the id. `version` is the time the item was last
changed; an engine that can compare versions should refuse a write older than the one it holds.

### Optional abilities

Each of these is a separate interface your engine class may also implement. Alfa checks for them and uses them only
when they are there.

| Interface | What it adds |
|---|---|
| `RebuildableEngine` | A card with a rebuild button for your engine on the **Maintenance** tab of **Tools**. `rebuildLabel()` returns the language key of the card's title, which its button shows too. `isRebuildOwed()` returns `true` when the index does not match the shop's search settings; the button then turns to a warning colour and a notice is shown. It must never throw. |
| `SuggestionProviderInterface` | Word suggestions while the shopper types. `suggest(string $prefix, string $lang, int $limit = 10)` returns `SearchSuggestion` objects, best first. |
| `EntitySearchInterface` | Searching categories and manufacturers through the engine. `canSearch(SearchEntity $entity)` returns whether the active index can search that entity now. Without it, Alfa searches those itself. |

Without `RebuildableEngine` there is no rebuild button and the rebuild job refuses to run for your engine. Your
engine must then fill its index by its own means.

## What happens next

### A search

```mermaid
sequenceDiagram
    autonumber
    actor Shopper
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Shopper->>Alfa: Searches for a word
    Alfa->>P: onCollectSearchEngines
    P->>Alfa: Hands over its engine
    Alfa->>Alfa: Reads which engine Options names
    Alfa->>P: Asks the engine: isReady()?
    P->>Alfa: Yes
    Alfa->>P: Asks the reader: search(query)
    P->>Alfa: The matching ids, best first
    Alfa->>Alfa: Keeps the ids the shopper may see, loads the items
    Alfa->>Shopper: Shows the results
```

On a storefront page the engines are collected once. If the engine answers "not ready" at step 6, Alfa skips
steps 7 and 8 and answers from the shop's own search index. Alfa never falls back to a different engine.

### One item changes

When staff save, unpublish or delete an item, Alfa rebuilds what it keeps about that item. For a save it builds the
item's `SearchDocument` in every content language and calls the **configured** engine's writer, ready or not:

1. `writeTargets()`, to learn where to write.
2. `write()` on each generation returned, with the item's documents.
3. `delete()` on each generation, for a language in which the item must not be found (unpublished, or nothing to
   search).

An item unpublished, trashed, archived or deleted is only removed: `writeTargets()`, then `delete()` on each generation
for its documents in every language.

Your writer needs no event for this: Alfa calls it. The same save also writes the item's words to the shop's own
search index, and announces `onCatalogVisibilityChanged` and `onCollectCatalogProjections`, described below, for an
engine that keeps more than the item's document. A failure in one generation is recorded and does not stop the save.

### The whole index is rebuilt

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Staff->>Alfa: Presses the rebuild button of your engine's card on Tools
    Alfa->>P: Asks the writer: createGeneration()
    P->>Alfa: A new, empty generation
    Alfa->>P: write() and delete(), a batch at a time
    P->>Alfa: What was written, what failed
    Alfa->>P: write() again for items saved during the walk
    Alfa->>P: await()
    P->>Alfa: Nothing failed late
    Alfa->>P: activateGeneration()
    Alfa->>P: dropGeneration() for the one it replaced
    Alfa->>Staff: Shows the rebuild as finished
```

The walk is background work (the job `search.rebuild`, "Rebuild the search index" on the **Background** screen), done
a part at a time, so it survives a closed browser. The size of a batch is your `preferredBatchSize()`, in items.

The finish takes three steps of the job: the items saved during the walk are written again (step 6); your engine is
waited for (steps 7 and 8); the generation is activated, once (step 9). Each wait lasts at most what the job's turn
has left, never less than 0.1 seconds, within a window of 20 seconds counted from the first wait. An `await()` that
runs out, or throws a `RuntimeException`, is asked again at the job's next turn. A window that ends with your engine
not settled fails the step with "... had not applied the new search index within 20 seconds; it is waited for again on
the next try, and the index in use stays until then.", and the try that follows waits in a window of its own.

Alfa refuses to switch (step 9) when any document was refused, when the items saved during the walk could not be
written again, or when `await()` reports a late failure. The old generation then keeps answering.

## Events an engine plugin can handle

### onCollectSearchEngines

**When it fires.** Whenever Alfa needs the list of engines: for a search, for the engine list in Options, for an
item save, for the rebuild. A storefront page asks once.

**Who receives it.** Announced to everyone (broadcast), after the plugins of `alfa-search` are loaded.

**What you are given.** `CollectSearchEnginesEvent`, with `addEngine(string $contributor, SearchEngineInterface
$engine, string $version = ''): static` (the plugin first, as every contribution; it answers the event).

**What you are expected to do.** Nothing. `SearchEnginePlugin` handles it and calls `addEngine()` with your engine,
your plugin's group.element and your manifest's version.

**What happens next.** Alfa asks each engine for its key and keeps one engine per key.

**If you are missing or you fail.** Your engine is not in the list. The error is logged (category
`com_alfa.search`) and the other engines are kept. If your engine was the configured one, searches are answered from
the shop's own search index.

### onAlfaSearchInputLayout

**When it fires.** When the storefront draws the search box above a list (the items list and the manufacturers
list).

**Who receives it.** Addressed to one plugin (targeted): the plugin that registered the configured engine, and only
when that plugin is in the group `alfa-search`. You handle it by writing a public method with this name.

**What you are given.** `SearchInputLayoutEvent`.

| Getter | Meaning |
|---|---|
| `getView()` | The list view being drawn. |
| `getEngineKey()` | The engine key saved in Options; the database search is `''`. |
| `getContext()` | Which list: `com_alfa.items` or `com_alfa.manufacturers`. |

**What you are expected to do.** To draw your own search box, name a layout file of your plugin:
`setLayout()` with the file's name without `.php`, `setLayoutPluginType()` with your group, `setLayoutPluginName()`
with your element, and optionally `setLayoutData()` with an array for the layout. To keep the standard box, set
nothing.

**What happens next.** When a layout was set, Alfa renders that file from your plugin's `tmpl` folder (a template
may override it in `html/plg_alfa-search_ELEMENT/`). The layout receives your data plus `view` and `context`. A
redirect set on this event is ignored.

**If you are missing or you fail.** The standard search box is drawn. A failure is logged (category
`com_alfa.search`).

```php
use Alfa\Component\Alfa\Administrator\Event\Search\SearchInputLayoutEvent;

public function onAlfaSearchInputLayout(SearchInputLayoutEvent $event): void
{
    if ($event->getContext() !== 'com_alfa.items') {
        return;
    }

    $event->setLayout('input');
    $event->setLayoutPluginType('alfa-search');
    $event->setLayoutPluginName('example');
}
```

### onAlfaResultSetRender

**When it fires.** Each time the storefront items view draws a list of results: a full page, the part of a page
that a filter change swaps in, or one item card that is drawn again.

**Who receives it.** Announced to everyone (broadcast), after the plugins of `alfa-search` are loaded. List it in
`getSubscribedEvents()`.

**What you are given.** `ResultSetRenderEvent`.

| Getter | Meaning |
|---|---|
| `getView()` | The items view. Its document is where you add scripts and script options. |
| `getContext()` | `com_alfa.items`. |
| `getKind()` | `ResultSetRenderEvent::KIND_PAGE`, `KIND_FRAGMENT` or `KIND_CARD`. |
| `getEngineKey()` | The engine key saved in Options. Act only when it is your own. The database search is `''`. |
| `getAttribution()` | A `ResultAttribution`: `handle` (your `eventId`, or `null`), `order`, `responseSpecific`, `engine`, and `hasHandle()`. |
| `getPosition()` | For a single card only: the position that card had. Otherwise `null`. |

**What you are expected to do.** Add your own scripts if you have any. Print nothing.

**What happens next.** The list is drawn.

**If you are missing or you fail.** The list is drawn all the same. A failure is logged.

A plugin that needs this event merges it into the base class's list:

```php
public static function getSubscribedEvents(): array
{
    return array_merge(parent::getSubscribedEvents(), [
        'onAlfaResultSetRender' => 'onAlfaResultSetRender',
    ]);
}
```

### onAlfaCatalogEntityChanged

**When it fires.** After categories or manufacturers were created, renamed, changed, published, unpublished or
deleted. Items are not announced here: they reach your writer directly, as described above. For a category's save,
after the save is final and its items were rebuilt.

**Who receives it.** Announced to everyone (broadcast), after the plugins of `alfa-search` and `alfa` are loaded.

**What you are given.** `CatalogEntityChangedEvent`.

| Method | Meaning |
|---|---|
| `entity()` | `category` or `manufacturer`. |
| `ids()` | The ids of the rows that changed. |
| `removed()` | `true` only when the rows were deleted. |

**What you are expected to do.** If your index keeps a copy of categories or manufacturers, update it. Otherwise do
not listen.

**What happens next.** Nothing depends on your answer. It is a notice: it is sent once and not repeated.

**If you are missing or you fail.** The save is not affected. Your copy stays as it was until the next rebuild.

### onCatalogVisibilityChanged

**When it fires.** After anything that may change who can see an item: every save of an item or a category, whether
or not its list of allowed users and user groups changed, a batch that sets those lists or the items' categories,
categories moved under another parent, categories published or unpublished, and a save of the Options that changes
**Products of an unpublished category**, which names every category. For an item's or a category's save, after the
save is final (for a category, after its items were rebuilt).

**Who receives it.** Announced to everyone (broadcast), after the plugins of `alfa-search` and `alfa` are loaded.

**What you are given.** `VisibilityChangedEvent`.

| Method | Meaning |
|---|---|
| `changeType()` | The kind of change. Always `VisibilityChangedEvent::AUDIENCE_CHANGED`. |
| `itemIds()` | The items the change names: the item saved, or the items of the batch. |
| `categoryIds()` | The categories the change names: the category saved, or the categories moved. |
| `affectedItemIds()` | Every item whose visibility the change can touch, worked out by Alfa: the items named, the items whose default category is named and that take their users or their user groups from it, and every item filed under a category named or under a category below it, since that category decides whether it shows at all ([Products of an unpublished category](../services/listing.md#products-of-an-unpublished-category)), whatever the Options say now. |

**What you are expected to do.** Only an engine that stores who may see each item needs this: update the stored
copy for `affectedItemIds()`. An engine that returns ids and lets Alfa filter them does not listen.

**What happens next.** Nothing depends on your answer.

**If you are missing or you fail.** The save is not affected.

### onCollectCatalogProjections

**When it fires.** When Alfa prepares to rebuild what it keeps about items (a **projection** is stored data derived
from the catalogue).

**Who receives it.** Announced to everyone (broadcast), after the plugins of `alfa-search` and `alfa` are loaded.

**What you are given.** `CollectCatalogProjectionsEvent`, with `addProjection(string $contributor,
ProjectionInterface $projection, string $version = ''): static`. The contributor, first, is your plugin's
group.element; it answers the event, so further projections chain on.

**What you are expected to do.** Only if your plugin keeps item data of its own besides the search index: add an
object that implements `ProjectionInterface`: `syncItem(int $itemId)`, `syncItems(array $itemIds)`,
`syncItemsOrFail(array $itemIds)` (the catalogue rebuild's call: let a failure reach Alfa, which marks the items owed),
`deleteForItem(int $itemId)` and `deleteForItems(array $itemIds)` (a removal hands you its items in one call, up to 100
at a time). The list is written only through
`addProjection()`. Setting the projections argument (`setArgument()` or `$event['projections']`) throws a
`BadMethodCallException`, and `getArgument('projections')` reads `null`; `getProjections()` is the reader.

**What happens next.** Alfa calls your projection with the same item ids, at the same moments, as its own.

**If you are missing or you fail.** Alfa's own projections still run.

The search index itself needs no projection of yours. Alfa's own search projection already calls your writer.

### onClearData

`onClearData` is addressed to one engine plugin too. A plugin that writes a public
`onClearData(ClearDataEvent $event)` method is asked to remove the data it owns when staff clear an extension's data
or clear the whole shop. It is the same event for every plugin type. A transaction the method leaves open is rolled
back, everything it deferred until a commit inside it is discarded with it, and the clear is reported as a failure.

## Telling which results a shopper saw

An engine that keeps statistics needs to know which list of results a click came from. Alfa carries one value for
you, without reading it:

1. A query that fills a visible list carries a `ResultSetContext`. For such a query your reader may return an
   `eventId`. When a later page is asked past the last one, your reader is asked twice, and only the second answer's
   `eventId`, the one for the last page's offset, is printed. An `eventId` returned to a query without a `context` is
   never printed.
2. Alfa prints it on the list's container as `data-search-enhance-event`, with the order shown as
   `data-search-enhance-order`. Each item card gets `data-position`, its place in the whole result set counted across
   pages, starting at 1.
3. With no `eventId`, none of the three attributes is printed.
4. The list's JSON answer carries the same values: `event`, `order`, and each item's `position`. The search
   endpoint's JSON answer carries `event` and `order`; a product's position there is its place in `sections.products`,
   counted from 1.

Your scripts, loaded on `onAlfaResultSetRender`, read these attributes. When a filter change swaps the list, the
browser event `alfa:results:updated` is sent on the element `#alfa-app[data-view="items"]`.

## If no engine is installed

Nothing is missing. The setting stays on the built-in search, every search is answered from the shop's own search
index, no engine's rebuild card is shown (the index's own card is), the standard search box is drawn, and item saves
write to no engine.

## The shop's own search index

### What it does

The built-in search reads one table, `#__alfa_search_words`: one row per word of a product in each content language,
with the parts of the product the word comes from and the weight of the best of them. A search reads it by language
and by the beginning of a word, on the table's key, and never reads the product texts themselves. The storefront's
listing ([The product listing](../services/listing.md)), the list a search box shows while the shopper types, the
search modules and the REST API's catalogue list read it whenever no engine is chosen and ready; the administrator's
Items list reads it too.

A product's words are those of its search document (`SearchDocumentBuilder`, the same document an engine's writer
receives):

- its name as the storefront shows it in that language, else the default language's name;
- its own SKU, GTIN and MPN, and the names, SKUs, GTINs and MPNs of its published variants;
- the values of its fields that are set to be searched;
- as **Options**, **Search** declares: its alias and the aliases of its values, brand and categories, its brand, its
  categories, its short description, its full description, and its meta title and meta description.

Descriptions are cleaned text, at most 4000 characters a text: markup is removed, and so are the shop's variables and
the tokens of Joomla's content plugins (such as `{afield 3}` or `{loadmodule ...}`), so a search for "afield" finds no
product by them.
Every product is kept, whatever its state: the storefront reads only the published ones, and the Items list reads them
all. Publishing, unpublishing, archiving or trashing a product changes none of its words; a deleted product loses
them.

### How a search finds a product

1. **One spelling on both sides.** A typed word and a stored word are folded the same way: lower case, accents and
   other marks removed (the Greek accents and diaeresis too), the Greek final sigma written as a sigma, and ß, æ, œ and
   þ written as ss, ae, oe and th. A product named "Καφές" is stored as "καφεσ" and found by "καφες", "ΚΑΦΕΣ" or
   "καφέσ"; "Crème brûlée" by "creme brulee".
2. **Words.** A text is read in pieces between spaces. A piece gives its runs of letters and digits ("T-Shirt" gives
   "t" and "shirt"), and a piece with signs inside it is kept whole as well ("t-shirt", "ab-12/x"); signs at the ends
   of a piece are dropped. A word longer than 64 characters is kept to its first 64, typed or stored.
3. **By the beginning.** A typed word finds a stored word it begins: "red" finds "red" and "redwood", never
   "infrared". A word of one character finds only that word itself. The typed word is also tried as the content
   language transliterates it, as every search mode does. A typed word with signs inside it also finds a product that
   holds each of its parts.
4. **Every word.** A product matches when every word of the search is found somewhere on it, in any of its parts.
5. **The best first.** Each word of the search counts the weight of the best part of the product it is found in, and
   counts it twice when the product holds the word whole rather than a longer word it begins. Products are listed by
   their total, then by id.

| The part the word is found in | Weight |
|---|---|
| The product's SKU, GTIN or MPN | 10 |
| The first word of its name (what stands before the first space) | 9 |
| Its name | 8 |
| A variant's SKU, GTIN or MPN | 7 |
| Its alias | 6 |
| A variant's name, a searched field's value, its brand | 5 |
| One of its categories | 4 |
| Its short description, its meta title or meta description | 2 |
| Its full description | 1 |

A word of a search reads its rows in word order, so the whole word comes before the longer words it begins, and at
most 20,000 of them (`WordIndex::WORD_ROWS`) while no other word narrows it. The words are read the rarest first: each
is counted to at most 1,000 rows, and once one word is read in full, the others are read only for the products it
found. When no word of a search can be read in full within the bound, the search says that more products may match
than it read: the listing with its note on the first 1000, the Items list with a warning.

### While the index is not complete

Each product carries the build of the index its words were written in (`#__alfa_items.search_build`, 0 when its words
are owed). A search reads through the index only the products written in the build its language needs. The others
are read through the product tables instead (`CatalogJoinProvider::searchWithin()`), a word anywhere in their texts as
stored, and ranked by their names and codes with the same weights. These are first the products whose words the index
does not hold for that language: never written (as while a first build runs), written before the language was added,
or changed and owed their words, the oldest build first. Then come the products owed a rebuild of what Alfa keeps
about them. At most 500 products are read this way in one search (`WordIndex::LIVE_ITEMS`).

When more products wait for their words than 500, the products past that are not searched, and the answer says it
is partial (`SearchResult::$partial`):

| Where | What it says |
|---|---|
| The storefront's listing | "The shop is preparing its search: some products may be missing from these results for now.", inside the results a filter swaps, and in the name the results region is announced by. The page is kept out of Joomla's page cache. |
| The search module's results | "The shop is preparing its search: some products may not show here yet." |
| The search endpoint's JSON | `"partial": true` (`CatalogSearchResults::$partial`) |
| The REST API's catalogue list | A warning in `meta.warnings` with the code `search_partial` |

Products owed a rebuild past the bound are read through the words they have, with no note.

### What keeps it current

- **A save.** Every save, publish, delete, batch change and background rebuild that rebuilds what Alfa keeps about a
  product writes its words too, in every content language, under the product's lock.
- **A change outside the item's save.** A change of a product's texts made elsewhere (a variant, the REST API's
  product write, a change made inline in a list, a field value) marks the product's words owed with the change
  (`WordIndex::owe()`), so a search reads the product directly until its words are written. A change of a category, a
  brand or a field marks the words of the products it reaches (`WordIndex::oweWhere()`, one statement for each range
  of 1,000 product ids) only when what changed is searched: category names only while categories are searched, brands
  only while brands are, a field only when it is searched, or was before the change.
- **A change of the search settings.** A change under **Options**, **Search**, of the content languages or of the
  default language makes the next run of the index's job a new build, which writes every product's words again.
  Until it has, products are found by the words they have.
- **The job.** "Build the shop's search index" (`search.words`, on the **Background** screen) writes what the index
  owes, a step at a time, in the background. It runs by itself once an hour, after an installation or an update, after
  a change of the settings or the languages, and from Tools. It is heavy (one heavy job runs at a time, and the
  catalogue's own rebuild comes first) and keeps its own transactions: each product is written in a transaction of its
  own, under its lock. A product whose words fail is logged (category `com_alfa.search`) and stays owed; the next run
  writes it. The end of the first pass records the index as built.
- **Tools.** The card **The shop's search index**, on the **Maintenance** tab of **Tools**, says where the index stands:
  being built (how many products of how many have their words), out of date for the settings, how many changed
  products wait, or up to date since when. Its **Rebuild** button writes every product's words again in the
  background and opens the job's progress; meanwhile every product is found by the words it has. Use it after a bulk
  import, a database restore or a change made outside Alfa Commerce.
- **The setup checklist.** Its row **The shop's search index is built** (recommended) is done once the first build has
  ended and the settings have not changed since.

### An engine and the index

The index is no part of the engine contract. A ready engine that staff chose answers alone, and the index is the
search that answers otherwise. Your engine writes nothing to the index and reads nothing from it: Alfa writes it,
from the same search document your writer receives.

### In core's code

These are core's own calls, for whoever reads or changes Alfa Commerce's code. An extension does not call them: the
calls an extension may make are on [Calling core](./calling-core.md).

| Call | What it does |
|---|---|
| `WordIndex::owe(array $itemIds): void` | Marks the words of products owed: build 0, read directly until written. Called with the change, before its rows are written |
| `WordIndex::oweWhere(string $condition): void` | The same for the products an SQL condition on `#__alfa_items` names, in ranges of 1,000 ids, no id read |
| `WordIndex::requestBuild(): ?int` | Queues the index's job, or joins the one waiting or running; the job's id, or `null` when it could not be queued (logged, never thrown) |
| `WordIndex::codeWordsSql(DatabaseInterface $db, string $search): ?string` | A subquery of the products whose own SKU, GTIN or MPN begins with the typed code, read from the index in the default language, every state; `null` when the text holds no word. The Inventory Movements list's search reads it |
| `SearchDocumentBuilder::buildDocument(int $itemId, string $langTag, bool $anyState = false): ?SearchDocument` | A product's document in one language; with `$anyState`, an unpublished, archived or trashed product's too |
| `CatalogJoinProvider::searchWithin(SearchQuery $query, array $itemIds): SearchResult` | The search over the product tables, among the products given only |
| `ProjectionManager::syncWhere(string $condition, string $cause, ?int $causeId = null, bool $words = true): bool`, `reachBefore(string $condition, bool $words = true): ?array` | Rebuild, or mark owed, the products a change reaches; with `$words`, their words are owed too, for a change that reaches what they are made of |

## Searching the administrator's lists

The search boxes of the lists that grow with the shop read the database's keys, never every row:

| List | What its search box finds |
|---|---|
| **Items** | The products holding every word of the search, by its beginning, in their name, alias or codes (their own or a variant's), through the shop's search index in the list's language, whatever their state. The products the index does not hold yet, at most 500, are read by their names and codes as stored, a word anywhere. A warning above the list says when more products wait than that, or when a word began more than 20,000 indexed words; the REST API's items list says the same in `meta.warnings` (`search_partial`, `search_cut`). `id:12` finds one product. |
| **Orders** | The order number (`123` or `#123`), the beginning of the reference, of the customer's e-mail or name on the order, or of a later word of that name, and the orders of the accounts whose name, username or e-mail begins with it. `id:12` finds one order. |
| **Users** (under **Customers**) | The customers whose account's name, username or e-mail begins with it. `id:12` finds one. |
| **Sales Documents** | The number as counted (a number typed alone), and the beginning of the printed number, of the buyer's VAT number or of the buyer's name. `id:12` finds one document, `order:12` the documents of an order. |
| **Stock Movements** | The movements of the products whose SKU, GTIN or MPN begins with it (the code words of the shop's search index), of the variants whose SKU begins with it, and of a source, as the **Source** column shows it without its number, that begins with it (`order` finds the movements of the orders). `id:12` finds the movements of one product, `op:` followed by an operation's id those of one operation. Notes are not searched. |

The fields that pick accounts (a price row's **User**, the users of a scope, an order status's administrator
recipients) find accounts by the beginning of their name, username or e-mail, each on Joomla's own keys, once 2
characters are typed, 100 accounts a page.

## What can go wrong

| What you see | The cause |
|---|---|
| The engine is in the list but the shop's own search answers | `isReady()` answers `false`. Joomla's log (category `com_alfa.search`) says "not ready". |
| The engine is not in the list | The plugin is disabled, its `engine()` threw, or `key()` returned an empty text. |
| Items the shop's own search finds are missing from your engine's answers | The reader returned ids in the wrong entity, or the index was never rebuilt after the engine was chosen. |
| A rebuild ends with "Refusing to activate" | The writer reported failures in `write()` or `await()`. |
| A rebuild's step fails with "had not applied the new search index within 20 seconds" | `await()` did not settle within the window. The step is tried again with a window of its own, and the index in use keeps answering meanwhile. |
| A search says "The shop is preparing its search" | The shop's own index is being built (after an installation, an update or a change of the search settings) and more than 500 products wait for their words. It ends by itself; **Rebuild** on its Tools card works it now. |
| A search does not find a product by a word inside its name | The shop's own search finds words by their beginning: "shirt" finds "T-Shirt", "irt" finds nothing. |
| Your search box is not drawn | The plugin is not the one that registered the configured engine, or its handler threw. |
| An engine is listed in Options as not ready | Its `isReady()` answered `false`, or its `label()` or `isReady()` threw; the error is logged. |
| The rebuild job says the engine changed | The engine named when the job started is no longer the configured one, or it does not implement `RebuildableEngine`. |

## The plugin's files

Every file is printed. The plugin class and the engine class are complete. The reader and the writer are printed
as **stubs**: each method has the exact signature the contract asks for, and a body that does no real work and
says so. Your own storage and matching code goes where the comments say "Yours".

```text
plugins/alfa-search/example/
    example.xml
    services/provider.php
    src/Extension/Example.php
    src/Engine/ExampleEngine.php
    src/Engine/ExampleProvider.php      (a stub: implements SearchProviderInterface)
    src/Engine/ExampleIndexer.php       (a stub: implements SearchIndexerInterface)
    language/en-GB/plg_alfa-search_example.ini
    language/en-GB/plg_alfa-search_example.sys.ini
```

### example.xml

```xml
<?xml version="1.0" encoding="UTF-8"?>
<extension type="plugin" group="alfa-search" method="upgrade">
    <name>PLG_ALFA_SEARCH_EXAMPLE</name>
    <author>Acme</author>
    <creationDate>2026-11-12</creationDate>
    <copyright>(C) 2026 Acme</copyright>
    <license>GNU General Public License version 3 or later; see LICENSE</license>
    <version>1.0.0</version>
    <alfacore min="2.3" max="2.3"/>
    <description>PLG_ALFA_SEARCH_EXAMPLE_XML_DESCRIPTION</description>
    <namespace path="src">Acme\Plugin\AlfaSearch\Example</namespace>
    <files>
        <folder plugin="example">services</folder>
        <folder>src</folder>
    </files>
    <languages folder="language">
        <language tag="en-GB">en-GB/plg_alfa-search_example.ini</language>
        <language tag="en-GB">en-GB/plg_alfa-search_example.sys.ini</language>
    </languages>
</extension>
```

### services/provider.php

```php
<?php

\defined('_JEXEC') or die;

use Acme\Plugin\AlfaSearch\Example\Extension\Example;
use Joomla\CMS\Extension\PluginInterface;
use Joomla\CMS\Factory;
use Joomla\CMS\Plugin\PluginHelper;
use Joomla\DI\Container;
use Joomla\DI\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container)
    {
        $container->set(
            PluginInterface::class,
            function (Container $container) {
                $plugin = new Example(
                    (array) PluginHelper::getPlugin('alfa-search', 'example'),
                );
                $plugin->setApplication(Factory::getApplication());

                return $plugin;
            },
        );
    }
};
```

### src/Extension/Example.php

```php
<?php

namespace Acme\Plugin\AlfaSearch\Example\Extension;

use Acme\Plugin\AlfaSearch\Example\Engine\ExampleEngine;
use Alfa\Component\Alfa\Administrator\Plugin\SearchEnginePlugin;
use Alfa\Component\Alfa\Administrator\Service\Search\SearchEngineInterface;

\defined('_JEXEC') or die;

final class Example extends SearchEnginePlugin
{
    protected function engine(): SearchEngineInterface
    {
        return new ExampleEngine();
    }
}
```

### src/Engine/ExampleEngine.php

```php
<?php

namespace Acme\Plugin\AlfaSearch\Example\Engine;

use Alfa\Component\Alfa\Administrator\Service\Search\SearchEngineInterface;
use Alfa\Component\Alfa\Administrator\Service\Search\SearchIndexerInterface;
use Alfa\Component\Alfa\Administrator\Service\Search\SearchProviderInterface;

\defined('_JEXEC') or die;

final class ExampleEngine implements SearchEngineInterface
{
    public function key(): string
    {
        return 'acme.example';
    }

    public function label(): string
    {
        return 'Example search';
    }

    public function provider(): SearchProviderInterface
    {
        return new ExampleProvider();
    }

    public function indexer(): SearchIndexerInterface
    {
        return new ExampleIndexer();
    }

    public function isReady(): bool
    {
        // True only when your index holds the catalogue and can be reached.
        return false;
    }
}
```

As printed, `isReady()` answers `false`, so this engine can be chosen in Options and never answers a search. Change
it when your reader and writer exist.

### src/Engine/ExampleProvider.php

A stub. It finds nothing.

```php
<?php

namespace Acme\Plugin\AlfaSearch\Example\Engine;

use Alfa\Component\Alfa\Administrator\Service\Search\SearchProviderInterface;
use Alfa\Component\Alfa\Administrator\Service\Search\SearchQuery;
use Alfa\Component\Alfa\Administrator\Service\Search\SearchResult;

\defined('_JEXEC') or die;

final class ExampleProvider implements SearchProviderInterface
{
    public function search(SearchQuery $query): SearchResult
    {
        // Yours: find $query->keyword in your index, in the language $query->lang, and return
        // at most $query->limit ids, best match first.
        // As printed: an empty result that names the entity that was asked for.
        return new SearchResult(entity: $query->entity);
    }
}
```

### src/Engine/ExampleIndexer.php

A stub. It stores nothing, and it reports that honestly: it offers no generation to write to, and a document handed
to `write()` comes back as refused.

```php
<?php

namespace Acme\Plugin\AlfaSearch\Example\Engine;

use Alfa\Component\Alfa\Administrator\Service\Search\IndexGeneration;
use Alfa\Component\Alfa\Administrator\Service\Search\IndexWriteResult;
use Alfa\Component\Alfa\Administrator\Service\Search\SearchIndexerInterface;

\defined('_JEXEC') or die;

final class ExampleIndexer implements SearchIndexerInterface
{
    private const NOT_STORED = 'The example engine stores nothing yet.';

    public function createGeneration(): IndexGeneration
    {
        // Yours: open a new, empty copy of your index and return its handle.
        return new IndexGeneration(handle: 'example');
    }

    public function writeTargets(): array
    {
        // Yours: the generation that answers searches, plus any generation being built.
        // As printed: nowhere to write. Alfa records that nothing was indexed.
        return [];
    }

    public function write(IndexGeneration $generation, array $documents): IndexWriteResult
    {
        // Yours: store each SearchDocument, replacing an earlier one with the same id.
        // As printed: every document is reported as refused, under its document key.
        $failures = [];

        foreach ($documents as $document) {
            $failures[$document->id->key()] = self::NOT_STORED;
        }

        return new IndexWriteResult(written: 0, failures: $failures);
    }

    public function delete(IndexGeneration $generation, array $ids): IndexWriteResult
    {
        // Yours: remove the documents with these DocumentId objects.
        // As printed: nothing is stored, so there is nothing to remove.
        return new IndexWriteResult();
    }

    public function activateGeneration(IndexGeneration $generation): void
    {
        // Yours: make this generation the one that answers searches.
    }

    public function dropGeneration(IndexGeneration $generation): void
    {
        // Yours: delete this generation and its storage.
    }

    public function await(IndexGeneration $generation, float $timeoutSeconds = 30.0): IndexWriteResult
    {
        // Yours, if your engine stores later than it answers: wait, then return what failed late.
        // As printed: nothing was accepted, so nothing can fail late.
        return new IndexWriteResult();
    }

    public function preferredBatchSize(): int
    {
        // Yours: how many documents you want in one write() call.
        return 100;
    }
}
```

With these stubs chosen in Options, an item save still succeeds. Alfa records that nothing was indexed, and searches
are answered from the live tables.

### The language files

`language/en-GB/plg_alfa-search_example.ini` and `language/en-GB/plg_alfa-search_example.sys.ini`, both with:

```ini
PLG_ALFA_SEARCH_EXAMPLE="Alfa Search - Example"
PLG_ALFA_SEARCH_EXAMPLE_XML_DESCRIPTION="An example search engine for Alfa Commerce."
```

The base class loads the plugin's language file by itself (`$autoloadLanguage`).

## The search module's results

The search module shows each product's first picture, as the catalogue's cards do, or the shop's placeholder for a
product without one when the shop shows placeholders for products. Its results are drawn by the layout
`result.php`: copy `modules/mod_alfa_search/tmpl/result.php` to `templates/<your template>/html/mod_alfa_search/result.php`
to change them. The layout receives `products` (each with `name`, `link`, `short_desc` and `medias`, its pictures,
the first one being `medias[0]->thumbnail_url`), `categories`, `manufacturers`, `suggestions`, `partial` (`true` while
the shop's own search could not read every product, when the layout says so above the results) and the module's
`params`. The layout shows a description as plain words through the storefront's `AlfaHelper::metaDescription()`
(`Alfa\Component\Alfa\Site\Helper\AlfaHelper`), which takes out markup and the tokens of content plugins.

## Not documented yet

- A complete, working engine (reader and writer). None ships to take it from. The reader and the writer
  printed above are stubs.
- The inside of `SearchDocument`'s parts (`FacetRef`, `FieldValue`, `SearchCombination`, `SearchDescriptions`) and
  the helper classes `LanguageTag`, `SearchScope`, `QueryNormalizer`, `QueryExpander` (the transliteration of each
  content language) and `PlainText`.
- The rest of the search module (`mod_alfa_search`), and the JSON format of the search endpoint beyond its `partial`
  key.
- Running a rebuild from the command line, of an engine's index or of the shop's own. No console command for either
  ships.
- How large the shop's own search index grows on a large catalogue, and how long its first build takes there.
- The background work engine is described on its own page, [Background work](../architecture/background-work.md).
