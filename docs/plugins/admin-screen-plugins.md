---
sidebar_position: 6
title: Extending Admin Screens
description: How a plugin adds columns, filters, buttons, row actions, form tabs and markup to the administrator screens of Alfa Commerce, and how it can refuse a save or a delete.
---

# Extending Admin Screens

<CreatePluginButton type="adminscreen" />

<AlfaVersion verified="3.0.0" />

**The pages of this guide:**

- **Extending Admin Screens** (this page)
- [Admin screen events](./admin-screen-events.md)
- [A complete feature plugin](./admin-screen-example.md)
- [Calling your plugin from the browser](./admin-screen-ajax.md)

Every list and every edit form in the Alfa Commerce administrator can be extended by a plugin. One family of fifteen
events does it, all named `onAlfaAdmin...`. The same fifteen events serve every kind of record (orders, items,
currencies and the rest), so what you learn for one screen works on all of them.

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first. This page builds on it and does not
repeat it. Words such as "broadcast" and "targeted" are explained there and in the
[glossary](../reference/glossary.md).

## What it does

| You want to | The event | What staff see |
|---|---|---|
| Show fewer rows in a list | `onAlfaAdminListQuery` | The list, filtered |
| Add a filter field | `onAlfaAdminListFilters` | A new field under Filter Options |
| Load your values for the rows on the page | `onAlfaAdminListRowData` | Nothing by itself. Your column reads the values. |
| Add a column | `onAlfaAdminListColumns` | A new column in the list |
| Add a button on every row | `onAlfaAdminListRowActions` | A button in the Actions column, at the end of the row |
| Add a button for the checked rows | `onAlfaAdminListBulkActions` | A button in a bar above the table |
| Add a toolbar button | `onAlfaAdminToolbar` | A button in the toolbar of a list or of an edit form |
| Add fields or a tab to an edit form | `onAlfaAdminForm` | A new tab on the edit form |
| Fill your fields when the form opens | `onAlfaAdminPrepareData` | Your fields show their stored values |
| Refuse a save | `onAlfaAdminValidate` | Your message, and the form opens again with what was typed |
| Change the data just before it is written | `onAlfaAdminBeforeSave` | Nothing. The record is saved with your change. |
| React to a finished save | `onAlfaAdminAfterSave` | Nothing. You store your own rows. |
| Refuse a delete | `onAlfaAdminBeforeDelete` | Your message, and nothing is deleted |
| React to a finished delete | `onAlfaAdminAfterDelete` | Nothing. You clean up your own rows. |
| Put your own markup at a named place | `onAlfaAdminRender` | Your markup at that place (a "slot") |

## When it is used

Use these events when your feature belongs **inside a screen Alfa Commerce already has**. If your feature needs a
whole screen of its own, build a panel instead: see [Creating an Admin Panel](./admin-panels.md).

All fifteen events are announced to everyone (they are broadcast events). Put your plugin in the `alfa` group: Alfa
loads that group on every administrator screen, so your plugin is always there to hear them. A plugin of another Alfa
family (a payment or a shipping plugin, for example) is not loaded for these screens. If such a plugin also needs a
column or a tab, ship a second, small plugin in the `alfa` group next to it.

## What you must provide

### The two lists of events

Your plugin class implements Joomla's `SubscriberInterface` and lists **every event of this page** in
`getSubscribedEvents()`. A method that is not listed is never called, even when it has the event's name.

```php
public static function getSubscribedEvents(): array
{
    return [
        'onAlfaAdminListRowData'  => 'onAlfaAdminListRowData',
        'onAlfaAdminListColumns'  => 'onAlfaAdminListColumns',
        'onAlfaAdminBeforeDelete' => 'onAlfaAdminBeforeDelete',
    ];
}
```

These events go in that list:

| Listed in `getSubscribedEvents()` (announced to everyone) |
|---|
| The fifteen `onAlfaAdmin...` events of this page |
| `onAlfaBuildMenu`, `onAlfaGetAccessActions` (menu entries and permissions, below) |
| `onAlfaCollectCards`, `onAlfaCollectSetupChecks`, `onGetToolActions`, `onCollectDocumentTypeProviders` |
| Joomla's own `onAjax...` event, when you use it (see [Calling your plugin from the browser](./admin-screen-ajax.md)) |

A few events are addressed to one plugin (they are targeted events). They never go in `getSubscribedEvents()`. A
plugin handles them with public methods of their names, which Alfa calls on the plugin it addresses; nothing lists
them:

| Handled by a public method with the event's name (addressed to one plugin) |
|---|
| The six `onAlfaPanel...` events of a panel your plugin owns ([Creating an Admin Panel](./admin-panels.md)) |
| `onExecuteToolAction` (a tool your plugin runs) and `onClearData` (clearing the data your plugin owns) |
| `onAlfaDeclareWork`, `onAlfaRunTask`, `onAlfaRunJob` and `onAlfaWorkSettled` (background work of your plugin, [Background work of a plugin](./background-work-plugins.md)) |

When Alfa addresses one of them to a plugin that also lists it in `getSubscribedEvents()`, it writes an error to
Joomla's log. The plugin on this page handles no targeted event, so it has none of these methods.

### Naming your plugin

Every time your plugin adds something, it names itself first, as **group.element**. For a plugin in
`plugins/alfa/keeplist` that is `alfa.keeplist`. It is the first argument of each of these calls:

| What you add | The call |
|---|---|
| A column | `$context->columns->column('alfa.keeplist', 'kept')` |
| A row action or a bulk action | `$context->actions->action('alfa.keeplist', 'open')` |
| Values for the rows | `$event->value('alfa.keeplist', 'kept', $valuesById)` |
| Markup in a slot | `$context->append('alfa.keeplist', $html)` |
| A menu entry, a menu heading | `$event->item('alfa.keeplist', 'keeplist')`, `$event->section('alfa.keeplist', $key, $ordering)` |
| A permission | `$event->action('alfa.keeplist', 'alfa.keeplist.manage', $titleKey)` |
| A dashboard card, a tile of the attention strip | `$event->main('alfa.keeplist', 'kept', $titleKey)`, `$event->attention('alfa.keeplist', 'kept')` |

The name is a label that tells Alfa which plugin added what. It is not a permission. A name that is not exactly two
parts joined by one dot, in lower case letters, digits, underscores or hyphens, is refused with an
`InvalidArgumentException`. On a display event that error is written to the log and your part is missing from the
screen.

### Your own language file

Alfa Commerce does not load your plugin's language file. Your plugin loads its own. The simplest way is Joomla's
switch on the plugin class:

```php
protected $autoloadLanguage = true;
```

Without it, staff see the bare keys (`PLG_ALFA_KEEPLIST_COLUMN`) where your texts should be: in column titles, on
buttons, in the menu and on the Permissions tab.

### Checking which screen you are on

Each handler is called for **every** screen of that kind. The first thing it does is check whether the screen is one
it cares about, and return if not. Every event has these checks (guards):

| Method on every event | Returns | Use |
|---|---|---|
| `targets(string $entity, string ...$more)` | `bool` | Is this screen about one of these kinds of record? Give at least one name. Several names mean "any of these". |
| `isListScreen()`, `isEditScreen()`, `isSaveScreen()`, `isDeleteScreen()` | `bool` | Which kind of screen or operation this is |
| `at(string $slot)` | `bool` | Is this the slot being filled? Only for `onAlfaAdminRender`. |
| `is(string ...$phases)` | `bool` | Is this one of these phases? For one method shared by several events. The names are the `PHASE_...` constants of `AlfaAdminContext`. |
| `getContext()` | `string` | The text `com_alfa.<entity>.<screen>`, for example `com_alfa.order.list`. Good for logs. |
| `getAdminContext()` | `AlfaAdminContext` | The object that carries everything you read and write (next section) |

```php
public function onAlfaAdminListColumns(AdminListColumnsEvent $event): void
{
    if (!$event->targets('currency', 'place')) {   // the currencies list or the places list
        return;
    }

    // Your work.
}
```

`targets()` takes the names of kinds of record (Alfa calls a kind of record an **entity**). If you pass it a screen
name by mistake (`list`, `edit`, `save` or `delete`) it throws an error that names the method to use instead.

:::warning A wrong entity name fails silently
`targets('orders')` (plural) never matches and never complains. Your handler simply does nothing. These are the 31
entity names, exactly as written:

`cart`, `cartrule`, `category`, `currency`, `delivery`, `discount`, `document`, `documenttype`, `formfield`,
`formfieldgroup`, `inventorymovement`, `item`, `itemfield`, `label`, `location`, `manufacturer`, `notification`,
`order`, `orderstatus`, `pagesection`, `payment`, `place`, `reservation`, `series`, `shipment`, `task`, `tax`, `user`,
`usergroup`, `webhook`, `webhookdelivery`

`delivery` is the list of the outgoing notifications, `task` the Background screen's, `webhookdelivery` a webhook's
deliveries, and `pagesection` the Sections list.

They are singular and lower case. Each is the value of `protected string $alfaEntity` on a model in
`administrator/src/Model/`. While developing, `$event->getContext()` shows the one you are on.
:::

### The context object

`$event->getAdminContext()` returns one object, `AlfaAdminContext`. It tells you where you are, hands you what the
event is about, and takes your answer.

**Always set, read only:**

| Property | Meaning |
|---|---|
| `entity` | The kind of record: `'currency'`, `'order'` and so on |
| `view` | The Joomla view being shown, for example `'currencies'` or `'currency'` |
| `screen` | `'list'`, `'edit'`, `'save'` or `'delete'` |
| `phase` | Which of the fifteen events this is |
| `user` | The member of staff who is acting |
| `token` | The name of the session's form token, for markup of yours that posts a form |

**Set only for some events, otherwise `null`, read only:**

| Property | Meaning |
|---|---|
| `state` | The list's state. Read a filter value as `$context->state->get('filter.<name>')`. |
| `query` | The list's database query (`onAlfaAdminListQuery`) |
| `form` | The edit form, or the filter form of a list |
| `toolbar` | Joomla's toolbar of the screen (`onAlfaAdminToolbar`) |
| `item` | The single record in play |
| `items` | The rows of the current page of a list |
| `ids` | The ids of the rows on the page, or of the records being deleted |
| `isNew` | Whether a save creates a record |
| `layout`, `slot` | The screen's layout name, and the slot being filled |
| `columns`, `actions`, `bulkActions` | The builders for columns, row actions and bulk actions (below) |

**What you may write:**

| You write | With | In which events |
|---|---|---|
| The record's data | `$context->data` (an array you may change) | `onAlfaAdminPrepareData`, `onAlfaAdminBeforeSave` |
| A refusal | `$context->addError($message)` | `onAlfaAdminValidate`, `onAlfaAdminBeforeDelete` |
| Values for the rows | `$event->value('group.element', $key, $valuesById)` | `onAlfaAdminListRowData` |
| Markup | `$context->append('group.element', $html)` | `onAlfaAdminRender` |

The row values and the markup can be written only through `value()` and `append()`. Read them back with
`$context->rowData()` (all rows, `[id => [key => value]]`), `$context->rowValues($id)` (one row, or `null`) and
`$context->html()`.

Three helpers complete the object: `isMutating()` (true in the save and delete events), `key()` (a text such as
`currency.list.listcolumns`, for logs) and `contentContext()` (`com_alfa.currency`, the same on every screen of the
entity, useful as a key for your own stored rows).

## What happens next

### On a list screen

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Staff->>Alfa: Opens a list screen
    Alfa->>P: onAlfaAdminListQuery (you may narrow the rows)
    Alfa->>Alfa: Loads the rows of the page
    Alfa->>P: onAlfaAdminListFilters (you may add filter fields)
    Alfa->>P: onAlfaAdminToolbar (you may add buttons)
    Alfa->>P: onAlfaAdminListRowData (you load your values, once)
    Alfa->>P: onAlfaAdminListColumns (you declare columns)
    Alfa->>P: onAlfaAdminListRowActions, then onAlfaAdminListBulkActions
    Alfa->>P: onAlfaAdminRender (once for each slot, while drawing)
    Alfa->>Staff: Shows the list with your parts in place
```

Two things follow from this order. The toolbar event comes **before** the row values are loaded, so a toolbar handler
cannot read them. And the row values are loaded **before** the columns are declared, so a column only looks its
value up.

### On a save

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Staff->>Alfa: Presses Save
    Alfa->>Alfa: Checks the form with its own rules
    Alfa->>P: onAlfaAdminValidate (you may refuse)
    Alfa->>P: onAlfaAdminBeforeSave (you may change the data)
    Alfa->>Alfa: Writes the record
    Note over Alfa: The save is final here
    Alfa->>P: onAlfaAdminAfterSave (you store your own rows)
    Alfa->>Staff: Shows the result
```

### On a delete

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Staff->>Alfa: Deletes the checked records
    Alfa->>Alfa: Checks that this person may delete
    Alfa->>P: onAlfaAdminBeforeDelete (you may refuse)
    Alfa->>Alfa: Deletes the records
    Note over Alfa: The delete is final here
    Alfa->>P: onAlfaAdminAfterDelete (you clean up your own rows)
    Alfa->>Staff: Shows the result
```

The popup in which Alfa asks staff before a delete comes before all of this. No plugin is asked while it is open, the
popup of the orders list included: yours is asked when its red button has been pressed.

## What can go wrong

What happens when your handler throws an error depends on the event.

| The event | If your handler throws an error |
|---|---|
| A list, toolbar, form, data or slot event, and the two "after" events | The error is written to Joomla's log (category `com_alfa.plugins`) with the event and your method. The next plugin still runs and the screen is still shown, without your part. |
| `onAlfaAdminValidate`, `onAlfaAdminBeforeSave`, `onAlfaAdminBeforeDelete` | The save or the delete is refused. Staff see the text of your error as the message, on the normal screen, not on an error page. The error is also written to the log (category `com_alfa.admin`). Plugins after yours are not asked. A save or a `DELETE` over the REST API answers 500 in plain words, without your text. |

To refuse on purpose, do not throw: call `addError()` in `onAlfaAdminValidate` or `onAlfaAdminBeforeDelete`. That
lets the other plugins have their say too. Over the REST API a save answers 400 and a `DELETE` 409, with your words.
When several plugins refuse, a save shows up to three of their messages, and a delete every reason, each once.

A listener of Joomla's own `onContentBeforeSave`, `onContentBeforeChangeState` or `onContentBeforeDelete` refuses by
answering `false`, and nothing is saved, changed or deleted. When it gives no reason, staff read "The action was not
done: a plugin refused it and gave no reason.", in the list and, for a save, on the edit screen after "Save failed with
the following error: ". Over the REST API a save answers 400 with the two together, and a delete or a change of state
409 with the first. To say why a save is refused, set the error of the record the event gives
(`$event->getItem()->setError()`) or queue a message before you answer. To say why a delete is refused, call
`addError()` in `onAlfaAdminBeforeDelete`.

:::warning Two pieces of your code run later, without this protection
The function you hand to `setData()` and the layout file you name with `setLayout()` run while the page is being
drawn, after your handler has returned. An error there is not caught and can break the page. Keep the function to a
simple lookup and keep logic out of the layout.
:::

| What you see | The usual cause |
|---|---|
| Your method is never called | The event is not listed in `getSubscribedEvents()` |
| Nothing appears and there is no error on screen | Your handler threw an error on a display event. Look in the log, category `com_alfa.plugins`. Common causes: the `group.element` argument is missing, or you wrote to `$context->rowData` or `$context->html` directly. |
| The guard never matches | A wrong entity name (see the list above) |
| Your column is missing | No `setLayout()`. A column without a layout is dropped. |
| Your column is there, but its cells are empty | The function given to `setData()` returned `null`, or the layout file was not found |
| Your row or bulk button is missing | Staff lack the permission, or the button needs `access()` (see below) |
| Staff see `PLG_...` keys in place of texts | Your plugin does not load its language file |
| Your contributed tab is missing | The screen has no place for extra tabs, or your fieldset uses a name the screen already uses (see `onAlfaAdminForm`) |
| Your plugin is ignored for a whole request | It failed while loading. Joomla's log has a warning that names it (category `com_alfa.plugins`). |

## Permissions

### What is already checked

By the time your handler runs, the person has passed two checks: Joomla's permission to enter the component
(`core.manage`) and Alfa's own permission for what they are doing: opening that screen (for example
`alfa.orders.view`), or, on a save or a delete, `alfa.orders.edit` (`alfa.orders.create` for a new record) or
`alfa.orders.delete`.

Alfa Commerce uses only two of Joomla's permissions, `core.admin` and `core.manage`. Everything else is one of
Alfa's own, named `alfa.<section>.<action>`, such as `alfa.orders.edit` or `alfa.items.delete`. Joomla's `core.edit`
and `core.delete` are never asked, so do not check them.

### A permission of your own

Your plugin can add a row to the Permissions tab (Options, on any Alfa Commerce screen):

```php
public function onAlfaGetAccessActions(GetAccessActionsEvent $event): void
{
    $event->action(
        'alfa.keeplist',                          // your plugin, group.element
        'alfa.keeplist.manage',                   // the permission's name
        'PLG_ALFA_KEEPLIST_ACCESS_MANAGE',        // its label
        'PLG_ALFA_KEEPLIST_ACCESS_MANAGE_DESC',   // its tooltip (optional)
    );
}
```

The event is announced to everyone, so list `onAlfaGetAccessActions` in `getSubscribedEvents()`. It fires when the
Options screen builds its Permissions tab. The rows are drawn in the order of the administrator menu: a row named
`alfa.keeplist.manage` sits where the menu entry that asks for an `alfa.keeplist...` permission sits. Rows that no
menu entry leads to are placed just before Tools.

:::note A new permission starts as "not allowed"
Nothing is granted when your plugin is installed. Until a Super User grants your permission to a group, only Super
Users pass it. Say so in your plugin's description. If a permission of your own is more than the feature needs, check
one of Alfa's instead, for example `alfa.orders.edit`.
:::

### Where it is checked

| What | Who checks |
|---|---|
| A row action or a bulk action | Alfa, from `access()` or from where the action goes (see [Declaring a row or bulk action](./admin-screen-events.md#declaring-a-row-or-bulk-action)) |
| A menu entry and the panel behind it | Alfa, from `access()` on the menu entry ([Creating an Admin Panel](./admin-panels.md)) |
| A column, a filter, a toolbar button, a tab, a slot | You, in your handler |

```php
if (!$event->getAdminContext()->user->authorise('alfa.keeplist.manage', 'com_alfa')) {
    return;   // for this person, the column, button or tab does not exist
}
```

## What every screen of Alfa Commerce has

Some things are the same on every administrator screen of Alfa Commerce, and a plugin's parts follow them:

| What | How it works | What your plugin does |
|---|---|---|
| The wrapper | Every screen, the edit screens and the panels included, is drawn inside `<div id="alfa-app" class="alfa-app" data-view="...">`, with the view's name in lower case (`orders`, `item`, `panel`). Alfa's administrator styles are scoped to the class (`:where(.alfa-app)`), so they never reach Joomla's own screens. Their stylesheet, the web asset `com_alfa.admin`, comes with the wrapper: no screen has to load it. | Your markup in a slot, a cell or a tab sits inside the wrapper and takes Alfa's look. Style what is yours under your own class, and keep a rule to one screen with the class and the view (`:where(.alfa-app[data-view="orders"]) .your-class`), never the id. See [The shop's looks](./overview.md#the-shops-looks-the-class-alfa-app). |
| The way back | A record opened from a page carries that page as its way back (`return`, base64 encoded), so its **Close** and **Save & Close** lead back there: to a list, to the Dashboard, to the page whose bell it was opened from. `AlfaHelper::withReturn($url)` adds the current page to a link that opens a record (`task=<view>.edit`) and leaves any other link as it is; `AlfaHelper::returnPage()` gives the current page's address as that value; `AlfaHelper::returnAddress($input)` reads the address a request names, and answers `''` for none or for an address outside the site. | Build a link of yours that opens one of Alfa's records with `withReturn()`, as Alfa's own links are built. |
| Anchors | An anchor in the address lands below the toolbar, which stays at the top of the page as it scrolls (the custom property `--alfa-anchor-offset`). | Nothing: an element of yours with an `id` inside the wrapper lands the same way. |
| The action frame | A link marked `data-action-frame-link` opens in a window over the page instead of leaving it, titled by its `data-frame-title`. `data-frame-height` sets the window's height (72 % of the screen's height unless given), and `data-frame-plain` shows the page as it is (a storefront page). A page left in the window by an earlier opening stays hidden until the new one has arrived, and closing the window empties it. When the page in it is an edit form (`layout=edit`) or the Options, and it goes elsewhere (it was saved or closed), the window closes by itself. | Mark a link of yours with the same attributes. The script is the web asset `com_alfa.actions` (`Alfa.openActionFrame(url, title, fields, opts)`): the Dashboard, the orders and items lists, and the order, item and discount edit screens load it; on another screen, load it with `useScript('com_alfa.actions')`. |
| A list's filters | Each filter's first option has an empty value and names the filter ("- Select Status -", "- Kind of work -"). | Do the same for a filter you add (see [onAlfaAdminListFilters](./admin-screen-events.md#onalfaadminlistfilters)). |
| A list's page | A new search, or a filter changed, opens the list on its first page: a search typed on page 3 shows the first page of what it finds. A change of the order or of the number of rows a page shows keeps the page, as Joomla keeps it. The lists of the admin panels and the list of **Media maintenance** do the same. | Nothing: a filter you add is one of the list's filters, and changing it opens the first page too. |
| A list's buttons | The **Actions** menu and the red Delete have the same words and icons in every list (**Move to trash**, **Unlock**, **Delete Permanently**), and every Delete of a toolbar asks in the administrator's own popup first. | Nothing on Alfa's own lists. For buttons of your own, see [The buttons of a list and the popup](#the-buttons-of-a-list-and-the-popup). |
| Tables | A table stands in a box that scrolls sideways, so no list makes the page wider than its window. | Give a table of yours the same box (see [Tables and widths](#tables-and-widths)). |

### Tables and widths

Every table of an administrator screen stands in Bootstrap's scrolling box. A list wider than the window scrolls in
that box, and the page, with its toolbar and its filters, stays as wide as the window. Write a table you draw in a
panel, a tab or a slot the same way:

```html
<div class="table-responsive">
    <table class="table table-striped">
        <thead>
            <tr><th scope="col">...</th><th scope="col">...</th></tr>
        </thead>
        <tbody>
            <tr><th scope="row" class="has-context">...</th><td>...</td></tr>
        </tbody>
    </table>
</div>
```

- **The box stands directly around the table,** and the table carries the class `table`. Alfa's rules for the cells
  go from parent to child (`.table-responsive > .table > tbody > tr`). They let a long text take more lines, break a
  word that is longer than its cell, wrap a long badge, and keep the tips of the icons inside the box. With another
  element between the box and the table the list still scrolls, but none of these rules reaches its cells, and the
  menu of Joomla's **Columns** button may be cut off.
- **The cell that names the record carries `has-context`,** the class Joomla's own lists give it. The cell keeps room
  for a few words on a line, however many columns stand beside it.
- **A heading cell stays on one line.** One that is itself the name of a record, as the stock window's locations are,
  carries `has-context text-wrap`: its words wrap, and it keeps the same room.
- **A column you add to one of Alfa's lists** needs nothing: its cells are in a table that has its box.
- **A template's override of a list** that has neither the box nor the class goes on working. It is drawn as it is
  written, so its table scrolls in a box only once you add the two to it.

### The buttons of a list and the popup

The lists of Alfa Commerce draw these buttons with a few classes of their own, under
`Alfa\Component\Alfa\Administrator`. They are core's own and carry no `@api` line. A panel needs none of them: its
toolbar, [PanelToolbar](./admin-panels.md#the-toolbar), draws the same Delete.

| Call | What it does |
|---|---|
| `Toolbar\ListActions::moveToTrash(Toolbar $menu, string $task): ToolbarButton` | **Move to trash**, in the **Actions** menu of a list |
| `Toolbar\ListActions::restoreFromTrash(Toolbar $menu, string $task): ToolbarButton` | **Restore from the trash**, for a list without Publish and Unpublish, as the orders' is |
| `Toolbar\ListActions::unlock(Toolbar $menu, string $task): ToolbarButton` | **Unlock**, Joomla's Check-in. Its task is the controller's `checkin`. |
| `Toolbar\DeleteButton::add(Toolbar $toolbar, string $task, string $asks, string $says = '', bool $ofList = true, string $text = 'JTOOLBAR_DELETE'): ToolbarButton` | A red Delete that asks first. `$asks` is the question and `$says` what goes with the records or stays, both language keys. `$ofList` says whether it deletes the ticked rows of a list: it then waits for a tick, and the popup says how many are ticked. `$text` is the word on it. |
| `Toolbar\DeleteButton::fromTrash(Toolbar $toolbar, string $task, string $asks, string $says = ''): ToolbarButton` | The same for the trash of a list, with the words **Delete Permanently** |
| `Toolbar\DeleteButton::checked(Toolbar $toolbar, string $task, string $check): ToolbarButton` | **Delete Permanently** that asks the server first. The press posts the ticked `cid` with the form token to the address `$check`, and the popup is its answer, a Joomla JSON answer whose `data` holds `deletable` (the ids that can be deleted), `title`, `confirm` and `html`. The red button sends the rows in `deletable` alone; with none there, there is no red button. When the address refuses or does not answer, nothing is deleted and the popup says so. |
| `Button\RowLock::icon(int $index, object $row, string $list, User $user): string` | The padlock of a row, with **Unlock** or **Locked** in its tip. `$row` holds `checked_out`, `checked_out_time` and `uEditor`; `$list` names the controller and the permissions (`labels`). |
| `Controller\Traits\UnlocksRows` | The task `checkin` of a list's controller, through `AlfaAdminModel::unlock()` of its record model. It says, in the words of the button, how many of the records ticked were locked and are released now, and how many another user has open ("Not unlocked: ..."). |
| `Controller\Traits\AnswersListTasks` | The tasks `publish`, `unpublish`, `archive`, `trash` and `delete` of a list's controller, whose record model is an `AlfaAdminModel`. It says how many records changed, read before and after the task, and, when the model refused, why. `statePrefix()` gives a change of state texts of its own (a stock location is enabled, not published). |

None of them asks for a permission: the list decides whether a button is shown. The Delete carries no task of its own,
its popup posts it, so with no script running it does nothing. A template's override of a list that still draws the
lock with Joomla's `jgrid.checkedout` goes on working, with Joomla's words.

**The popup.** The web asset `com_alfa.dialogs` (`useScript('com_alfa.dialogs')`) gives a script the same popup, in
place of the browser's own boxes:

| Call | Answers |
|---|---|
| `Alfa.confirm(message, options)` | A promise: `true` when the red button was pressed, else `false` |
| `Alfa.alert(message, options)` | A promise, once the popup is closed. It has one button, **Close**. |
| `Alfa.prompt(message, options)` | A promise of what was typed, or `null` when it was cancelled. With `fields`, an object with each field's value under its key. |

`message` is a text, or a list of texts, one paragraph each. The options, all of them optional:

| Option | What it is |
|---|---|
| `title` | The header: "Please confirm" unless given, "Please note" for an alert |
| `confirm`, `icon` | The red button's words, "Continue" unless given, and the class of its icon |
| `list` | Texts listed under the message |
| `html` | `true` when the message is markup. Escape what it holds. |
| `width` | The popup's width, `600px` unless given |
| `value`, `type`, `fields` | Of a prompt: the value it starts with, the type of its box, and, to ask more than one thing, a list of `{key, label}` |

## Where everything lands on the screen

```mermaid
flowchart TB
    subgraph L["A LIST SCREEN"]
        direction TB
        T1["Toolbar: Alfa's buttons, then onAlfaAdminToolbar buttons"]
        T2["Search and Filter Options, with onAlfaAdminListFilters fields"]
        T3["Slot before-grid"]
        T4["Bulk bar: onAlfaAdminListBulkActions buttons"]
        subgraph G["Table"]
            direction TB
            H["Header row: Alfa's columns, contributed columns, Actions"]
            R["Each row: Alfa's cells, contributed cells, row action buttons"]
            F["Footer: page numbers"]
        end
        T1 ==> T2 ==> T3 ==> T4 ==> G
    end
```

```mermaid
flowchart TB
    subgraph E["AN EDIT SCREEN"]
        direction TB
        M["Message bar: a refusal from onAlfaAdminValidate shows here"]
        TB2["Toolbar: Save and Cancel, then onAlfaAdminToolbar buttons"]
        subgraph TABS["Tabs"]
            direction TB
            CT["The screen's own tabs"]
            PT["Contributed tabs: one for each named fieldset added in onAlfaAdminForm"]
        end
        S1["Order screen only: slot order-details, right column, under Order Details"]
        S2["Order screen only: slot order-main, full width, at the end of the Order tab"]
        S3["Cart rule screen only: slot cartrule-sidebar, in the side column of its first tab"]
        M ==> TB2 ==> TABS
        TABS ==> S1 ==> S2
        TABS ==> S3
    end
```

The screen of one cart, the order builder, is one page instead of tabs:

```mermaid
flowchart TB
    subgraph C["THE SCREEN OF ONE CART"]
        direction TB
        CM["Message bar"]
        C1["Customer and addresses"]
        C2["Items: the lines, the coupon and the totals"]
        C3["Shipment and payment"]
        C4["Summary and placement"]
        CP["Contributed sections: one for each named fieldset added in onAlfaAdminForm"]
        CS["Slot cart-main"]
        CM ==> C1 ==> C2 ==> C3 ==> C4 ==> CP ==> CS
    end
```

## Other things a plugin can add

A plugin can add more than parts of a screen. Each line gives the event and the call. The first
six are announced to everyone and go in `getSubscribedEvents()`.

| What | Event | The call |
|---|---|---|
| An entry or a heading in the Alfa Commerce menu | `onAlfaBuildMenu` | `$event->item('group.element', $id)`, then `section()`, `title()`, `view()` or `panel()` or `link()`, `icon()`, `ordering()`, `access()`. `$event->section('group.element', $headingKey, $ordering)` places a heading. See [Creating an Admin Panel](./admin-panels.md). |
| A permission | `onAlfaGetAccessActions` | `$event->action('group.element', $name, $titleKey, $descriptionKey)` |
| A dashboard card, or a tile of the Dashboard's attention strip | `onAlfaCollectCards` | `$event->top()`, `metrics()`, `main()`, `side()` or `bottom()`, each `('group.element', $id, $titleKey)`. A tile: `$event->attention('group.element', $id)`, then `reads()`, `ordering()`, `when()` and `shows()`; see [A tile of your own](../events/notification-and-setup-events.md#a-tile-of-your-own). |
| A line in the setup checklist | `onAlfaCollectSetupChecks` | `$event->add('group.element', $id, $labelKey)`, then `->probe()`, `->reason()` and, for a sentence shown whatever the state, `->note(fn (): string => $key)`. A merchant can ignore a recommended or optional check of yours as they can core's; a required check cannot be ignored. Your check needs nothing for it. The evaluated row says `ignored`. |
| A tool on the Tools screen, or on the Background screen | `onGetToolActions` | `$event->add('group.element', $id, $labelKey)`, then `->meta('surface', $name)` to name where it is drawn: `maintenance`, `tasks` (the Background tab), `security`, `extensions` or `development` (shown to Super Users only) on Tools, or `background` for the list of **Run pending** on the Background screen. Any other name opens a tab of its own on Tools, titled by `->meta('surface_label', $key)`, else by the tool's label. A tool without a surface is not drawn. The tool is then run by `onExecuteToolAction`, which is addressed to your plugin alone: its public method `onExecuteToolAction(ExecuteToolActionEvent $event): void`. |
| Document types | `onCollectDocumentTypeProviders` | `$event->addProvider('group.element', $provider, $version)` |
| Clearing your plugin's data | `onClearData` | Addressed to your plugin alone: its public method `onClearData(ClearDataEvent $event): void`. |
| A whole screen | The six `onAlfaPanel...` events | See [Creating an Admin Panel](./admin-panels.md) |
| Background work, and a result kept for a tile | `onAlfaDeclareWork`, `onAlfaRunTask`, `onAlfaRunJob`, `onAlfaWorkSettled` | Addressed to your plugin alone: public methods of those names. See [Background work of a plugin](./background-work-plugins.md) and [Stored results](../architecture/stored-results.md). |

Every contribution names the plugin first, then what it contributes: the entries above and the four registries,
`addProjection()`, `addEngine()` and both `addProvider()` (document types, and stock allocation). A call that builds an
entry answers the entry, so its settings chain on it (`$event->item('group.element', $id)->title($key)->view($view)`);
a registry answers the event, so a plugin's contributions chain on it
(`$event->addProvider('alfa.mypack', $invoices, '1.0.0')->addProvider('alfa.mypack', $credits, '1.0.0')`). There is one
way to make each call; passing the object first is refused with a type error.

**A tool that did not finish.** In `onExecuteToolAction`, `setMessage()` says what the tool did and `setError()` that it
did not finish, both in words for the person who ran it: the Tools page shows them, and the REST API answers
`setError()` with 409 and your words. `setError()` is for what that person can act on; let any other error be thrown.
The Tools page then shows its text, and the REST API answers 500 in plain words with the reason in the log
(`com_alfa_tools.php`).

How stock is allocated is not one of these. It belongs to a plugin family of its own, the group `alfa-inventory` (see
[Stock events](../events/stock-events.md#oncollectstockallocationproviders)).

## Not documented yet

- How a row action or a bulk action can run code of your **own** plugin through `task()`. The task is posted to a
  controller of Alfa Commerce, and this page documents only tasks Alfa Commerce itself has.
- The details of dashboard cards, setup checks, tools, document types and clearing data. This page gives only their
  events and calls.
