---
sidebar_position: 3
title: Item and catalogue events
description: The events a feature plugin handles when an item is edited, saved or shown, when the catalogue changes, and when stored prices change.
---

# Item and catalogue events

<AlfaVersion verified="3.0.0" />

These events let a **feature plugin** (a plugin of the `alfa` group) take part in an item's edit screen, its save and
its page in the shop, and hear when the catalogue or its stored prices change.

Read [How events reach a plugin](./how-events-reach-a-plugin.md) first. The
[Glossary](../reference/glossary.md) explains **item**, **price index**, **projection** and **user group**.

No feature plugin ships with Alfa Commerce, so there is no shipped plugin to copy from. The samples on this page follow
the event classes line by line.

## What it does

| Event | In plain words | Before or after the save is final |
|---|---|---|
| `onItemPrepareForm` | "The item's edit form is being built. Add your fields." | Nothing is saved. A screen is being drawn. |
| `onItemAfterSave` | "This item was saved, all of it." | After |
| `onItemDisplay` | "The item's page is being drawn in the shop. Add your part." | Nothing is saved. |
| `onAlfaPricesChanged` | "The stored prices of these items changed." | After |
| `onAlfaRelatedResolve` | "This item's page is about to show its related products. Add, remove or reorder them." | Nothing is saved. A page is being drawn. |
| `onAlfaRelatedLinksChanged` | "The related products of these items changed." | After |
| `onAlfaRecordsChanged` | "These records were changed by a quick edit, a batch or another write that is not Joomla's own save." | After |
| `onAlfaCatalogEntityChanged`, `onCatalogVisibilityChanged`, `onCollectCatalogProjections` | For a plugin that keeps its own copy of catalogue data | See "Keeping your own copy of the catalogue" |
| `onAlfaTextCodes` | "Which codes in braces does your extension draw in the shop's texts?" | Nothing is saved. A text is being shown. |

All of them are **announced to everyone** (broadcast events): list them in `getSubscribedEvents()`. A `system` plugin
that lists them hears them too. In all of them an error in your listener is written to Joomla's log (category
`com_alfa.plugins`) with your listener's name, the next listener still runs, and the save or the page is not
affected (`dispatchIsolated()` in the code).

## When it is used

- Your plugin keeps something of its own for each item (a note, a subscription setting) and staff edit it on the
  item's own screen.
- Your plugin shows something on the item's page in the shop: a badge, a line of text.
- Your plugin keeps a copy of prices or of catalogue data somewhere else (a feed, a cache, another system) and must
  know when to refresh it.

## What you must provide

```php
namespace Acme\Plugin\Alfa\Thanks\Extension;

use Alfa\Component\Alfa\Administrator\Event\Catalog\PricesChangedEvent;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\Event\SubscriberInterface;

final class Thanks extends CMSPlugin implements SubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return [
            'onItemPrepareForm'       => 'onItemPrepareForm',
            'onItemAfterSave'         => 'onItemAfterSave',
            'onItemDisplay'           => 'onItemDisplay',
            PricesChangedEvent::NAME  => 'onAlfaPricesChanged',
        ];
    }

    // The four methods are shown one by one below.
}
```

`PricesChangedEvent::NAME` is the text `onAlfaPricesChanged`.

## Saving an item

### What happens

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Staff->>Alfa: Opens the item's edit screen
    Alfa->>P: onItemPrepareForm: add your fields
    P->>Alfa: Adds a group of fields, which becomes a tab
    Staff->>Alfa: Fills in the form and presses Save
    Alfa->>Alfa: Writes the row, names, images, prices, categories, labels, sections, fields, combinations and stock, as one save
    Note over Alfa: The save is final here
    Alfa->>P: onAlfaAdminAfterSave: the whole item is saved
    Alfa->>P: onCatalogVisibilityChanged
    Alfa->>Alfa: Works out the item's stored prices again
    Alfa->>P: onAlfaPricesChanged, only if a stored price changed
    Alfa->>P: onItemAfterSave: the item is saved, store your own values now
    Alfa->>Staff: Shows the saved item
```

The item is saved as one unit: all of it, or, if the save stops part way, none of it. Staff are then told that the
item was not saved, that nothing of it was kept, and to try again.

- Everything from step 6 on waits until the save is final and is never announced for a save that was undone.
  `onAlfaAdminAfterSave` (and Joomla's `onContentAfterSave`) see the new prices, images and categories.
- A part that reports its own refusal (combinations, stock, tracking, sale rules) is still shown to staff, and the
  save goes on, unless its failure ended the save.
- Joomla's `onContentBeforeSave`, Joomla's table events and the media events of the item's images run inside the
  save (step 5). What a listener writes to the shop's database there is undone with a save that fails, and the
  listener is not told. Work that must not be undone belongs in `onContentAfterSave`, `onAlfaAdminAfterSave` or
  `onItemAfterSave`.
- Notice the order of steps 9 and 10: when a save changes a stored price, `onAlfaPricesChanged` is heard **before**
  `onItemAfterSave`.

### onItemPrepareForm

**When it fires.** Whenever the item's edit form is built in the administrator: when the screen opens, and again
during the save, because Alfa builds the form a second time to check what was posted. Your listener can run more than
once in a request.

**Who receives it.** Announced to everyone. Alfa loads the `alfa` group first.

**What you are given.** `ItemPrepareFormEvent` (`administrator/src/Event/Items/ItemPrepareFormEvent.php`).

| Method | Meaning |
|---|---|
| `getForm()` | The form, as Joomla's `Form` object. This is the one thing you change. |
| `getData()` | The data the form is being filled with, as an array or an object. Read only. |
| `getItemId()` | The id of the item being edited, 0 for a new item. |

**What you are expected to do.** Add your fields to the form with Joomla's form methods, in a group (a `fieldset`) of
your own. Leave Alfa's own fields alone. Add the same fields every time, because the form built during the save must
have them too.

```php
use Alfa\Component\Alfa\Administrator\Event\Items\ItemPrepareFormEvent;

public function onItemPrepareForm(ItemPrepareFormEvent $event): void
{
    $event->getForm()->load(
        '<form>'
        . '<fieldset name="thanks" label="PLG_ALFA_THANKS_TAB">'
        . '<field name="thanks_note" type="text" label="PLG_ALFA_THANKS_NOTE" />'
        . '</fieldset>'
        . '</form>'
    );
}
```

**What happens next.** Every group of fields that is not one of Alfa's own is drawn as a tab of its own on the
item's edit screen, with the group's label as the tab's title. When staff save, the values of your fields are checked
with the rest of the form and handed to you in `onItemAfterSave`.

**If you are missing or you fail.** The form is shown without your tab.

### onItemAfterSave

**When it fires.** At the very end of an item's save in the administrator, after every part of the item was written
and its stored prices were worked out again. One exception: when another piece of work is working out the same
item's stored data at that moment, Alfa leaves this to its background catalogue job, and the stored prices are
worked out after `onItemAfterSave`. It is announced once the whole save is final, and never for a save that was
undone.

**Who receives it.** Announced to everyone. Alfa loads the `alfa` group first.

**What you are given.** `ItemAfterSaveEvent` (`administrator/src/Event/Items/ItemAfterSaveEvent.php`).

| Method | Meaning |
|---|---|
| `getItemId()` | The id of the saved item. |
| `getData()` | The checked form data that was saved, as an array. It includes the values of the fields your plugin added. |
| `isNew()` | `true` when this save created the item. |

The event has no setters.

**What you are expected to do.** Store the values of your own fields in your own table. Alfa does not store them
for you. You cannot change or undo the item's save.

```php
use Alfa\Component\Alfa\Administrator\Event\Items\ItemAfterSaveEvent;

public function onItemAfterSave(ItemAfterSaveEvent $event): void
{
    $note = (string) ($event->getData()['thanks_note'] ?? '');

    // Store $note for the item $event->getItemId() in your own table.
}
```

**What happens next.** Nothing depends on your answer. Staff see the saved item.

**If you are missing or you fail.** The item is saved all the same, and your values are not stored. The event is not
repeated.

There is a second "after" event on an item's save, `onAlfaAdminAfterSave`, which every administrator screen has. For
an item it is announced right after the item itself is written, before its prices and the rest. A listener that needs
the finished item uses `onItemAfterSave`. See
[Extending Admin Screens](../plugins/admin-screen-events.md#onalfaadminaftersave).

## Showing an item

### onItemDisplay

**When it fires.** When the item's page is prepared in the shop, once, after the item's fields have added their
parts.

**Who receives it.** Announced to everyone. Alfa loads the `alfa` group first. Every listener
contributes to the same event object.

**What you are given.** `ItemDisplayEvent` (`administrator/src/Event/Items/ItemDisplayEvent.php`).

| Method | Meaning |
|---|---|
| `getItem()` | The loaded item, as an object. Its `surfaces` are read-only (a `SurfaceMap`). Add your part with `addSurface()`, never by writing the map. |
| `addSurface($contributor, ItemSurface $surface)` | Starts one part on a place of the page and returns its builder. |
| `answering()`, `harvestInto()` | For Alfa. Do not call them. |

The places are the cases of `ItemSurface`: `Title`, `Image`, `ShortDescription`, `FullDescription`, `BuyForm`,
`PaymentMethods`, `ShipmentMethods`, `NearAddToCart`, `Specifications`, `Price`, `SpecificationsSection`, `Sections`
and `Manual`. They are the same places an item field uses, see
[Item field plugins](../plugins/item-field-plugin-events.md#onitemview), and the page draws them where
[The product page](../services/product-page.md) says. Three of them ask more of your layout:

- `SpecificationsSection`: one row of the Specifications section's table; your layout draws the cells of a table row
  (a `th` with the label, a `td` with the value).
- `Sections`: a section of its own under the two columns, after the product's own sections. Your layout data carries
  the section's title under `title`, and may carry its key under `key` (its element id is then `section-<key>`); a
  section an item field's plugin adds is `section-field-<id>` whatever its data says. Your layout draws the body. A
  section without a title or a body is left out.
- `Manual`: no template draws it; an override prints it with `Surface::render()`.

In catalogue-only mode the buy form's places, `BuyForm`, `NearAddToCart` and `Manual`, keep only what informational
fields drew there: what a feature plugin added to them is dropped, after your listener ran. The values of the fields
the customer chooses are listed read only as rows of the Specifications section, after the rows already there.

The surfaces of an item page, a catalogue card and a cart line
(`$item->surfaces`, `$line->surfaces`) are a read-only `SurfaceMap`. Reading a slot with `?? []`, `isset()`,
`count()`, `foreach`, `json_encode()` and an `(array)` cast works. Setting, removing, appending to or
reordering a slot throws a `LogicException`, and appending to a slot's list has no effect. The map is an object:
`is_array()` is false, array functions on it (`array_keys()`, `array_merge()`, `array_key_exists()`,
`array_filter()`) raise a `TypeError`, an empty map is true in an `if`, and `$item->surfaces[$slot] ??= []` is
refused. A template override casts it with `(array)` or reads it by slot.

**What you are expected to do.** Name yourself, choose a place, name a layout and hand it its data. The layout is a
file of your plugin, `tmpl/<name>.php`. Never return HTML from the handler.

```php
use Alfa\Component\Alfa\Administrator\Event\ItemFields\ItemSurface;
use Alfa\Component\Alfa\Administrator\Event\Items\ItemDisplayEvent;
use Joomla\CMS\Language\Text;

public function onItemDisplay(ItemDisplayEvent $event): void
{
    $event->addSurface('alfa.thanks', ItemSurface::Title)
        ->setLayout('item_badge')
        ->setData(['text' => Text::_('PLG_ALFA_THANKS_BADGE')]);
}
```

**What happens next.** The item's template draws your layout in that place, after the parts of the item's fields. A
part without a layout is not drawn.

**If you are missing or you fail.** The page is shown without your part.

### onItemsListPrepare

The event for a whole list of items is described with the item fields, whose base class subscribes to it:
[Item field plugins](../plugins/item-field-plugin-events.md#onitemslistprepare).

## When stored prices change

Alfa works out the prices of every item in advance and stores them, so that lists and filters need not calculate
them on each page. This store is the **price index**. Alfa announces every change of it.

### onAlfaPricesChanged

**When it fires.** After a write to the price index is final (after the commit), once for the whole write, not once
for each row. A change that was undone is never announced.

It also fires when a price period stored ahead of time begins: a price, a discount or a tax whose dates were set
in advance becomes the one the shop reads. Nothing is written at that moment, so the background engine announces
it at its first turn at least a minute after the moment; on a shop with visitors or cron, within about two
minutes. The rows were already right from the moment: the event says they became the ones read. The price index
stores every period that a price, a discount or a tax defines, however far ahead, so each one is announced when it
begins.

A **write** is one piece of work that rewrote stored prices. Why it was done is the **cause**:

| `cause()` | The constant | What happened | `causeId()` |
|---|---|---|---|
| `item` | `CAUSE_ITEM` | An item was saved, published, unpublished, trashed or deleted. Also a batch change of items' categories or manufacturer, and a change of an item field that rebuilds its items. | The item when one was named, otherwise 0 |
| `discount` | `CAUSE_DISCOUNT` | A discount was saved, published, unpublished or deleted | The discount, 0 when several were deleted |
| `tax` | `CAUSE_TAX` | A tax was saved, published, unpublished or deleted | The tax, 0 when several were deleted |
| `category` | `CAUSE_CATEGORY` | A category was saved, renamed, changed state or was deleted | The category, 0 for several |
| `manufacturer` | `CAUSE_MANUFACTURER` | A manufacturer was saved, renamed, changed state or was deleted | The manufacturer, 0 for several |
| `set` | `CAUSE_SET` | Prepared prices went live (see below) | The pricing context whose last part made the switch, 0 when the background tidy made it |
| `rebuild` | `CAUSE_REBUILD` | The index was rebuilt | 0 |
| `window` | `CAUSE_WINDOW` | A stored price period began (see above) | 0 |

A **user group set** (in the code, a set of pricing groups) is one list of the user groups that prices,
discounts or taxes name and that some customers hold together (table `#__alfa_price_group_sets`). Alfa stores prices
for each **pricing context**, not for each customer: a currency, a place class and a user group set, and, for a
customer with prices of their own, that customer (table `#__alfa_price_contexts`). Every customer of the same context
reads the same rows. A context that is new to the shop, or the next generation of one that a large change reaches, is
prepared a part of the items at a time, where no shopper reads it yet, and none of those parts is announced. Its switch
is: once it has gone live (the next generations of one change go live together), one change for each row that differs
from the rows shoppers read before (each row of a context new to the shop), announced with the cause `set`, or with
the cause of the discount's or the tax's save when the save switched it in its own request. A large switch is
announced as several events, each exact. So you hear a price when shoppers can read it, not before.

**Who receives it.** Announced to everyone: every loaded plugin that lists it in `getSubscribedEvents()`, a `system`
plugin included. Alfa loads the `alfa` group first.

**What you are given.** `PricesChangedEvent` (`administrator/src/Event/Catalog/PricesChangedEvent.php`).

| Method | Meaning |
|---|---|
| `itemIds()` | The ids of the items whose stored rows changed, in ascending order. |
| `cause()` | Why, one of the `CAUSE_` constants above. |
| `causeId()` | The id of what caused it, as in the table above. |
| `groupSetIds()` | The ids of the user group sets that were written, in ascending order. |
| `changes()` | One `PriceChange` object for each row that changed. |

A row counts as changed when its final price or the end of its period differs, when it is new, or when it was
removed. Each `PriceChange` (`administrator/src/Event/Catalog/PriceChange.php`) has these public properties, which
cannot be changed:

| Property | Meaning |
|---|---|
| `itemId` | The item. |
| `combinationId` | The combination priced apart from its product; 0 for the product's own row, the price of every combination of it without a row of its own. |
| `currencyId` | The context's currency, 0 for every currency no price row names. |
| `placeId` | The place the context is priced at, 0 for none. |
| `groupSetId` | The context's user group set. |
| `validFrom` | When the row's period starts. `1000-01-01 00:00:00` marks the row with no start date (the "live" period). |
| `validUntil` | When the period ends, `null` when it has no end. For a removed row, the value it had. |
| `oldFinalPrice` | The final price before, as exact decimal text. `null` for a new row, or a row with no valid price. |
| `newFinalPrice` | The final price after, as exact decimal text. `null` for a removed row, or a row with no valid price. |
| `contextId` | The pricing context. |
| `userId` | The context's customer, 0 for the context of a user group set. |

A change names its unit by `combinationId`: 0 is the product itself, and stands for every combination of it without
a row of its own. A combination priced apart has a row, and a change, of its own: one with price rows of its own, one
whose own **Discount rules** switch is set, and one a discount rule names under **Products** or **Except: products**. A
combination that comes to be priced apart, or stops being so, shows as its row added or removed. A missing old or new
price means no row or no valid price; 0 is a price.

For the cause `window`, `oldFinalPrice` is the final price of the period that ended at that moment and
`newFinalPrice` that of the period that began; a row whose price did not move is not named. A row with no
period before it has `oldFinalPrice` `null`, as a new row has.

The event has no setters.

**What you are expected to do.** Refresh your own copy for the rows or the items named. Do it quickly, or note what
changed and do the work from your own queue. Compare prices as text or with an exact decimal library, not as
floating point numbers.

```php
use Alfa\Component\Alfa\Administrator\Event\Catalog\PricesChangedEvent;

public function onAlfaPricesChanged(PricesChangedEvent $event): void
{
    foreach ($event->changes() as $change) {
        if ($change->newFinalPrice === null) {
            // The row was removed, or has no valid price: forget your copy of it.
            continue;
        }

        // Refresh your copy of $change->itemId, $change->combinationId and $change->contextId
        // with $change->newFinalPrice. $change->oldFinalPrice is null for a new row.
    }
}
```

**What a listener may assume.**

- Every row in the event is saved for good.
- Each event is exact for the rows it carries, and no row is in two events.
- A large write is announced by several events with the same cause and cause id: a write that changes more than
  5,000 rows (`PriceIndexSyncService::ANNOUNCE_LIMIT`) and is not inside a larger save. Inside a larger save the
  rows wait for that save to become final.
- One request can raise two events. For example, a save that also archives the item: its rows change, then they are
  removed.
- Events are heard in the order their writes became final.
- If your listener writes prices itself, that write raises an event of its own, which is heard after the one you are
  handling ends. A listener that writes prices on every event it hears never stops. Preventing that is yours.

**What it does not tell you.**

- The prices the item page and the cart calculate live from their rules.
- Whether a place may buy.
- The rows of a deleted place. Learn of the place from `onAlfaAdminAfterDelete`
  ([Extending Admin Screens](../plugins/admin-screen-events.md#onalfaadminafterdelete)).
- The rows of a pricing context the shop does not have any more, such as one of a user group set that no customer holds
  any more.

**What happens next.** Nothing depends on your answer.

**If you are missing or you fail.** The prices are stored all the same. An error you throw is written to the log
and the next listener runs. The event is a notice: it is sent once and is not repeated, and there is no record of
it on the **Background** screen (**System**, in the menu). When no plugin listens and no outgoing notification takes
price changes, Alfa does not even compare the rows, so the shop pays nothing for the event.

## Related products

An item's page shows the products staff related to it on its Related tab, in their order, each as a product, one of
its combinations, or values chosen for it (a link, `RelatedLink`). Two events let a plugin take part.

```php
use Alfa\Component\Alfa\Administrator\Event\Catalog\RelatedLinksChangedEvent;
use Alfa\Component\Alfa\Administrator\Event\Catalog\RelatedResolveEvent;
use Alfa\Component\Alfa\Administrator\Service\Catalog\RelatedLink;

public static function getSubscribedEvents(): array
{
    return [
        'onAlfaRelatedResolve' => 'onAlfaRelatedResolve',
        'onAlfaRelatedLinksChanged' => 'onAlfaRelatedLinksChanged',
    ];
}

public function onAlfaRelatedResolve(RelatedResolveEvent $event): void
{
    // Product 42 never shows on item 120's page; White / 256 GB of product 57 shows first.
    if ($event->itemId() === 120) {
        $event->remove(42)->add(RelatedLink::to(57)->onCombination(305), 0);
    }
}

public function onAlfaRelatedLinksChanged(RelatedLinksChangedEvent $event): void
{
    foreach ($event->itemIds() as $itemId) {
        // Read the item's links again: RelatedItems::links($db, $itemId).
    }
}
```

A link is built as a sentence and every call gives a new link:

| Call | The card opens on |
|---|---|
| `RelatedLink::to(42)` | The product's default, as a listing card |
| `RelatedLink::to(42)->onCombination(304)` | Combination 304 of the product |
| `RelatedLink::to(42)->withValue(5, 12)` | Value 12 of field 5 (a dimension: White, any storage) |
| `RelatedLink::to(42)->onCombination(304)->withValue(7, 71)` | Combination 304 with option value 71 chosen |

`RelatedItems::links($db, $itemId)` reads an item's links in their order; to save them, set `related` on the item's
save ([Saving a product](../services/products.md)), as a list of links or of `{item_id, combination_id, values}`.

### onAlfaRelatedResolve

**When it fires.** When an item's page is drawn in the shop and shows related products, before any link is judged,
with the item's stored links in staff order: every one when the page shows **All** of them, else the first 48
(`RelatedProducts::READ_MAX`), and of what the listeners leave, the first 48 are judged. It fires for an item with no
stored links too, so a plugin may propose some. It does not fire when the page shows **None**, nor for the buy form's
reload of the page.

**Who receives it.** Every loaded plugin that lists it in `getSubscribedEvents()`; Alfa loads the `alfa` group first.
Delivered isolated: a listener that throws is logged (category `com_alfa.plugins`), the next one still runs, and the
page shows the links as the failing listener left them.

**What you are given.** `RelatedResolveEvent` (`administrator/src/Event/Catalog/RelatedResolveEvent.php`).

| Method | Meaning |
|---|---|
| `itemId()` | The item whose page shows the links. |
| `limit()` | How many related products the page shows at most: the number chosen (12 at most), or `PHP_INT_MAX` when it shows every one that stands. |
| `links()` | The links, in the order they will be judged. |
| `add(RelatedLink $link, ?int $at = null)` | Add a link, at the end or at a place (0 for the first). Returns the event, so calls chain. |
| `remove(int $itemId)` | Remove the links to a product. Returns the event. |
| `replaceWith(array $links)` | Put these links in place of the others, in this order. Returns the event. |

Nothing a listener adds is trusted. Every link is judged as a stored one is: the product must be one the visitor may
see in the lists, its combination a published one of the product, its values ones the product offers; a unit out of
stock is skipped while the shop hides out-of-stock products; a product is shown once, the first link to it kept.

### onAlfaRelatedLinksChanged

**When it fires.** After the change of items' related links is final (after the commit); a change that was undone is
never announced. Once for each change:

| `cause()` | The constant | What happened | `itemIds()` |
|---|---|---|---|
| `save` | `CAUSE_SAVE` | The item's save changed its links (the Related tab, the REST API, a save from code). A save that leaves them as they were sends nothing. | The item |
| `combination` | `CAUSE_COMBINATION` | A combination that links named was removed, deleted or archived (the variants grid, the REST API, `CombinationService::remove()`); `onAlfaCombinationsChanged` names the combination | The items whose links were removed |
| `value` | `CAUSE_VALUE` | An option was removed from a product (`ItemOptionService`), or a value deleted from its field (`ItemFieldValueService`), that links named | The items whose links were removed |
| `delete` | `CAUSE_DELETE` | Products that links named were deleted | The items that kept links to them |

**Who receives it.** Every loaded plugin that lists it; Alfa loads the `alfa-search` and `alfa` groups first.
Delivered isolated, as above. A notice: sent once, not repeated. The item save's own events carry `related` in the
item's data besides.

## Keeping your own copy of the catalogue

Three more events exist for a plugin that stores data derived from the catalogue. They are described card by card on
the search page, because a search engine is their first user, but any plugin may listen. Alfa loads the
`alfa-search` and `alfa` groups before each of them.

| Event | Listen when | The card |
|---|---|---|
| `onAlfaCatalogEntityChanged` | You keep a copy of categories or manufacturers. It tells you which rows changed or were deleted. | [Search engine plugins](../plugins/search-plugins.md#onalfacatalogentitychanged) |
| `onCatalogVisibilityChanged` | You keep a copy of who may see an item. It names the items whose visibility may have changed: on every save of an item or a category, on a batch that sets users, groups or categories, and when categories are moved. | [Search engine plugins](../plugins/search-plugins.md#oncatalogvisibilitychanged) |
| `onCollectCatalogProjections` | You keep data for each item and want Alfa to tell you to rebuild it at the same moments, and with the same item ids, as its own stored data. You hand Alfa an object that implements `ProjectionInterface`. | [Search engine plugins](../plugins/search-plugins.md#oncollectcatalogprojections) |

Which one to choose:

- For **prices**, listen to `onAlfaPricesChanged`.
- For **everything else about an item**, register a projection with `onCollectCatalogProjections`. Items are not
  announced by `onAlfaCatalogEntityChanged`.
- For **categories and manufacturers**, listen to `onAlfaCatalogEntityChanged`.

The first two are notices: sent once, not repeated.

A product's variants written through `CombinationService` (the variant window and the REST API) raise
`onAlfaCombinationsChanged` once a write, after it is final, with `itemId()`, `created()`, `changed()`, `archived()`,
`removed()`, `origin()` (`admin`, `api` or `sync`) and `pricesChanged()`, whether the write changed the price rows of
the combination it saved. The variants grid of an item's save and the
**Generate combinations** window write variants on their own paths and raise none. See
[Saving a variant](../services/products.md#saving-a-variant).

The events about an item's stock have a page of their own: [Stock events](./stock-events.md).

## Every change of a record

Joomla announces the save, the delete and the change of state of each record of the shop by its own events,
`onContentAfterSave`, `onContentAfterDelete` and `onContentChangeState`, with the context `com_alfa.<entity>`
(`com_alfa.item`, `com_alfa.category`, `com_alfa.discount` and so on). A few doors save records without Joomla's own
save; they raise `onAlfaRecordsChanged`. With `onAlfaCombinationsChanged` for a product's variants, these are every
change of a record of the catalogue and its settings.

### onAlfaRecordsChanged

**When it fires.** Once a write, after its save is final, for records changed by a list's quick edit, a **Batch**, the
**Featured** star, a product's options and specifications, a field's values, or the prices of the REST API's units
batch. The save of a whole record runs some of these too, so a listener of both this and `onContentAfterSave` hears
such a save twice.

**Who receives it.** Announced to everyone: every loaded plugin that lists it in `getSubscribedEvents()`. Alfa loads
the `alfa` group first.

**What you are given.** `RecordsChangedEvent` (`administrator/src/Event/General/RecordsChangedEvent.php`).

| Method | Meaning |
|---|---|
| `entity(): string` | The kind of record, as the contexts of Joomla's events name it, such as `item`, `category`, `manufacturer` or `itemfield` |
| `ids(): array` | The records' ids |
| `pricesChanged(): bool` | Whether the write changed the records' price rows |

The event has no setters. It names the records, not what is different about them.

**If you are missing or you fail.** An error you throw is written to the log, the next listener runs and the write
stands. The event is sent once and not repeated.

## Your own codes in the shop's texts

### onAlfaTextCodes

**What it does.** A product's, a category's or a manufacturer's text runs Joomla's content plugins only on its own
page. Everywhere else it is shown (the lists, the catalogue module, the search results, the search index, a page's
meta description) the shop takes out the codes someone reads instead of showing them as typed: its own shortcodes,
Joomla's own tags and the codes extensions declare on this event. Any other word in braces stays as typed. A plugin
that draws codes of its own in these texts declares their names here, so they are taken out too (see
[Where a text is shown without them](../services/shortcodes.md#where-a-text-is-shown-without-them)).

**When it fires.** Once a request, the first time a shop text that holds a brace is shown without the content plugins.
The answer is kept for the rest of the request.

**Who receives it.** The plugins already loaded in the request: no plugin group is loaded for it. A `system` plugin,
which Joomla loads on every request, is always heard; a plugin of another group only when its group was loaded before.
Delivered isolated: a listener that throws is logged (category `com_alfa.plugins`), the next one still runs, and the
names it did not declare stay as typed.

**What you are given.** `TextCodesEvent` (`administrator/src/Event/Catalog/TextCodesEvent.php`).

| Method | Meaning |
|---|---|
| `codes(string $contributor, array $names)` | Declare the names of your codes. `$contributor` is your plugin as `group.element`; a string of another form throws `InvalidArgumentException`. A name is lower case letters, digits or underscores, starting with a letter, two characters at least; any other is ignored. Returns the event, so calls chain. |
| `names()` | Every name declared so far, each once, in the order first declared |

```php
namespace Acme\Plugin\System\Shopcodes\Extension;

use Alfa\Component\Alfa\Administrator\Event\Catalog\TextCodesEvent;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\Event\SubscriberInterface;

final class Shopcodes extends CMSPlugin implements SubscriberInterface
{
    public static function getSubscribedEvents(): array
    {
        return ['onAlfaTextCodes' => 'onAlfaTextCodes'];
    }

    public function onAlfaTextCodes(TextCodesEvent $event): void
    {
        $event->codes('system.shopcodes', ['acoupon', 'abanner']);
    }
}
```

**What happens next.** With that declaration a category's description `Winter {acoupon 12} sale`, shown in a list,
reads `Winter  sale`; `{abanner}`, `{abanner top}`, `{abanner=wide}` and the closing `{/abanner}` are taken out too, in
any case. Without it they stay as typed, as every word in braces nobody declared does.

## Labels, sections and featured records

The labels and the shop's sections raise no event of their own. Their screens, **Labels** and **Sections**, are admin
screens like the others: a plugin takes part in them through the
[admin screen events](../plugins/admin-screen-events.md), with the entities `label` and `pagesection`. A product's
labels, its New label choice and its own sections are saved with the product, inside its save, and come in the data of
`onItemAfterSave`. The **Products** list's **Batch** raises `onAlfaRecordsChanged`.

**Feature** and **Unfeature** on the **Products**, **Categories** and **Manufacturers** lists raise
`onAlfaRecordsChanged` too: they write the flag alone, and mark a product changed for the REST API's
`filter[changed_since]`. A **Featured** switch saved in a record's form travels with that form's save and its events.

## What can go wrong

| What you see | The usual cause |
|---|---|
| Your tab is on the edit screen and your value is empty in `onItemAfterSave` | Your listener added the fields only some of the time. The form is built again during the save and must have them. |
| Your value is not shown again when the item is reopened | Alfa does not store or load the values of your fields. See "Not documented yet". |
| `onItemAfterSave` did not run and staff saw no error | Your listener threw an error. Look in the log, category `com_alfa.plugins`. |
| `onAlfaPricesChanged` did not run after a save | No stored price changed, or the save was undone, or the stored prices were left to the background catalogue job and are announced when it runs. |
| `onAlfaPricesChanged` runs without end | Your listener writes prices on every event. |
| Your code still shows as typed in a list or a search result | Your plugin did not declare its name on `onAlfaTextCodes`, it is not a `system` plugin and its group was not loaded yet, or the name is not lower case letters, digits or underscores starting with a letter |
| A link your `onAlfaRelatedResolve` added does not show | The visitor may not see that product, its combination is not published, a value is not offered, the unit is out of stock while the shop hides such products, or the product is already linked. |

## Not documented yet

- How a plugin puts its own stored value back into the item's form when the item is opened again.
- The data your layout receives for `onItemDisplay`, and every property of the item object.
- Whether `onAlfaCatalogEntityChanged` is announced before or after a manufacturer's save is final. For an item's
  save and a category's save, both catalogue events come after it.
- Deleting an item: which event a feature plugin uses to remove its own rows for the item.
