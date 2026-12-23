---
title: Item field plugin events
description: "Every event an item field plugin receives: when it fires, what it is given and what it must do."
---

# Item field plugin events

<CreatePluginButton type="itemfield" />

<AlfaVersion verified="3.0.0" />

**The pages of this guide:**

- [Item field plugins](./item-field-plugins.md): start here
- **Item field plugin events** (this page)
- [A complete item field plugin](./item-field-plugin-example.md)

In the events of the item page, the cards, the cart and the price, "the field" is the field as staff defined it,
with these properties among others: `id`, `type`, `display_name`, `informational`, `params_decoded` and `values` (the
values of the pool, each with `id`, `display_name` and `params_decoded`). A field is named by its `id` everywhere: it
has no key of its own. `display_name` is its name in the page's language, or `#3` when it has none. The events of the
filters and of the buttons carry less, as their tables say.

## onItemView

**When it fires.** When Alfa prepares an item page, once for each field of the item. Also when staff open the
popup that configures an item for an order, or for a line of the order builder, in the administrator.

**Who receives it.** One plugin (targeted): the plugin of the field's type.

**What you are given.** An `ItemViewEvent` (`Alfa\Component\Alfa\Administrator\Event\ItemFields\ItemViewEvent`).

| Getter | What it returns |
|---|---|
| `getItem()` | The item. Among its properties: `variant` (what the shopper's picks led to, see [the complete example](./item-field-plugin-example.md)), `options` (the values the item offers as extras), `selectedOptionValueIds`, `informational`. |
| `getField(): object` | The field |
| `getConfig(): Registry` | The settings your plugin stored for this field on this item. Empty when none. |
| `getCurrentValue()` | The composition for this field: the one the page sent while the shopper builds it, or the one stored on the line when the shopper or staff edit an existing line. `null` when there is none. |
| `getSelections(): array` | What is chosen across all fields now: `['sel' => [field id => value id], 'opt' => [value ids]]` |
| `getSelectedValueIds(): int[]` | The same, as one flat list of value ids |

**What you are expected to do.** Pick the place of the page, name a layout, pass its data. The event has no layout of
its own; what you draw on the page is what you set on a place (the add to cart area has its own setters, below):

```php
$event->buyForm()
    ->setLayout('item-radio')
    ->variantSelector($fieldId)
    ->setData(['field' => $field, 'values' => $field->values]);
```

The places of the item page, each returning a builder:

| Method | Place |
|---|---|
| `buyForm()` | Inside the buy form. This is where a control the shopper answers goes. |
| `specifications()` | The read only **Specifications** list of the buy box |
| `title()`, `image()` | Under the product's name, on the images |
| `shortDescription()` | After the short description |
| `fullDescription()` | In the Description section, after the product's text |
| `price()` | After the price, before the stock line |
| `nearAddToCart()` | Next to the add to cart button |
| `specificationsSection()` | One row of the Specifications section's table, under the two columns: your layout draws the cells of a table row (a `th` with the label, a `td` with the values) |
| `sections()` | A section of its own under the two columns, after the shop's sections and the product's own, its element id `section-field-<id>` (`section-field-3` for field 3): your layout data carries the section's title under `title` (the field's name when left out), your layout draws its body |
| `manual()` | A place no template draws: a template override prints it |
| `placement()` | For an informational field, the place the shop chose for it (its **Placement on the product page**): the builder of that place. For a field the customer chooses, which has no placement, the buy form's builder, as `buyForm()` is. |

`placement()` is where a field the shopper only reads (an informational field) is drawn: the plugin never reads the
stored placement itself. `FieldPlacement::of($event->getField())` (`administrator/src/Event/ItemFields/FieldPlacement.php`)
says which place it is, when the layout differs by place: the shipped `choice` draws its `spec-row` layout, the cells of
a table row, for **In the Specifications section**, and its `spec-default` layout elsewhere. For a field the customer
chooses it answers `null`, whatever the field's row stores: such a field has no placement. A control the shopper
answers goes in `buyForm()`; in catalogue-only mode Alfa lists the field's values read only as a row of the
Specifications section. The places and the placements are on
[The product page](../services/product-page.md#where-an-item-field-sits).

On a listing card the image place is drawn once by the card's images
part, over the first image or over the slider.

In catalogue-only mode the buy form's places (`buyForm()`, `nearAddToCart()` and `manual()`) keep only what
informational fields draw there: each field the customer chooses that drew there is listed read only as a row of the
Specifications section, and the add to cart slot is none. A plugin reads `$item->sellsOnline` to decide what it draws
in the display places.

The builder's methods:

| Method | Meaning |
|---|---|
| `setLayout(string $layout)` | The layout file's name, without `.php` |
| `setData(array\|object $data)` | The data the layout receives |
| `variantSelector(int $fieldId)` | "This place holds the control of a variant field." Alfa adds `inputName` (`sel[<field id>]`) and `reloadScope` (`item`) to the layout's data. A change reloads the whole item. |
| `optionSelector(int $fieldId)` | "This place holds the control of an option." Alfa adds `inputName` (`opt[<field id>]`) and `reloadScope` (`price`). A change only prices again. |
| `setPluginType()`, `setPluginName()` | Rarely needed: render another plugin's layout |

Your layout must give its input the name in `$inputName` and the attribute `data-item-reload` with
`$reloadScope`. Declare `variantSelector()` only for a field that is a dimension of the item's combinations, and
`optionSelector()` only for one that is not.

You may also replace the add to cart area of the page with `setCartLayout(string $layout)` and
`setCartLayoutData(array|object $data)`, or add a block beside it with `setCartChildLayout()` and
`setCartChildLayoutData()`. When several fields replace the area, the last one wins. These setters are the only way
to change the add to cart area from a field event: Alfa keeps the item's `cart` and `cartChildren` itself and gives
them back to the item after each field, so a change you write on the item directly is not kept.

**What happens next.** Alfa collects the places of every field in order, and the item template renders them. A
section of the shop placed at one of these places (its **Placement on the product page**, see
[The product page](../services/product-page.md#a-section-placed-elsewhere-on-the-page)) is drawn there after the
parts the fields and plugins put in it. A
[field condition](./form-field-plugins.md#field-conditions-showon) set on the item field is applied around your
layout by Alfa. Each part of a field is drawn through the layout `item.field`, where a template's override of that one
field, by its number (`html/layouts/com_alfa/item/field/3.php` for field 3), or of every field of its type
(`html/layouts/com_alfa/item/field/<type>.php`) takes over from your layout; it receives your data as `data`.

**If you are missing or you fail.**

| What is wrong | What Alfa does |
|---|---|
| The plugin is disabled, missing or cannot be loaded | The field is not drawn. The page shows without it. |
| The selector kind does not match the field's use | On a site in debug mode, an error. Otherwise a warning in Joomla's log, category `alfa-item-fields`. |
| The layout file does not exist | Your layout is not drawn. Alfa falls back to a default layout of its own or to nothing. In debug mode a warning names the missing file. |
| Your method throws an error | The field is left out and the page shows without it, on the item page and in the back office window that configures an item for an order or the order builder. What your method set before the error is dropped: its places, and the add to cart area, which Alfa puts back as it was before your field; the other fields keep theirs. Any other change your method made to the item stays. The error is logged once per plugin and event in the request (category `com_alfa.plugins`). |

## onItemListPrepare

**When it fires.** When Alfa builds a card of an item list, once for each field of the item that has "Show on
listings" on, less a field whose condition reads a field the card does not draw. A card can be built twice in one
request, so act only through the event.

**Who receives it.** One plugin (targeted): the plugin of the field's type.

**What you are given.** An `ItemListPrepareEvent`.

| Getter | What it returns |
|---|---|
| `getItem(): object` | The item of the card |
| `getField(): object` | The field |

**What you are expected to do.** The same as on the item page, with the places a card has: `buyForm()`,
`specifications()`, `title()` and `image()`. The builder and the cart area methods are the same.

**What happens next.** The card renders your layout. If a field the shopper must answer drew no control on the
card, Alfa turns the card's button into a "Choose options" link to the item page. A cart area your plugin set is
never replaced by that link.

**If you are missing or you fail.** A missing plugin draws nothing, and the same log line is written for it. An
error you throw is written to Joomla's log (category `com_alfa`) with the field's name and your plugin's name
(`alfa-item-fields.<type>`). What your method set on the card's places and its add to cart area before the error is
dropped, also when your field is the card's last; the card shows the other fields' parts and the add to cart area they
set, or the normal one. A change your method made to the item itself stays.

## onItemsListPrepare

**When it fires.** Once per item list, after every card is fully built. Also after a single card is reloaded.

**Who receives it.** Everyone (broadcast). The base class already subscribes your plugin. It arrives whether or
not the list contains a field of your type.

**What you are given.** An `ItemsListPrepareEvent` with one getter, `getItems(): array`, the items of the page.

**What you are expected to do.** Change the items directly when you need something across cards. The event has
no setters.

**What happens next.** The list is rendered with the items as you left them, except their surfaces: each card
gets back the surfaces Alfa collected, so a change to `$item->surfaces` is not kept. In catalogue-only mode Alfa then
draws each card's buy area as the mode wants it.

**If you are missing or you fail.** An error you throw is written to Joomla's log (category `com_alfa.plugins`).
The other listeners still run and the list is shown.

## onItemFieldValueFacetGroups

**When it fires.** When Alfa builds the filters of an item list, once for each field with all its values, never once
per value. It fires again for a field when Alfa filters or counts the list by the field's groups, then with every
published value of the field.

**Who receives it.** One plugin (targeted), and only when your class has this method.

**What you are given.** A `ValueFacetGroupsEvent`.

| Getter | What it returns |
|---|---|
| `getField(): object` | The field: `id`, `type`, `params` and `params_decoded`. When Alfa filters or counts by the groups, only `id`, `type` and an empty `params_decoded`. |
| `getValues(): array` | The field's values, keyed by value id. Each is an array with at least `id` and `params`, and `name` when Alfa builds the filters. |

**What you are expected to do.** Say which **groups** a value belongs to, when several values should be offered
as one filter entry. The shipped `choice` plugin groups the values by the colours staff set on them: a value
"Blue" and a value "Blue and Red" that both carry the same blue are offered under one colour, and "Blue and Red"
also under red.

| Method | Meaning |
|---|---|
| `putValueGroups(int $valueId, array $groups)` | The groups of one value. Each group is an array: `type` and `id` (yours to choose, Alfa only compares them), `label`, and optionally `layout`, `layoutData` and `ordering`. A value can be in several groups. |
| `putValueLayout(int $valueId, string $layout, array $data = [])` | How one value draws itself when it is listed alone |
| `putFieldGrouping(bool $grouping)` | Whether this field wants its values grouped |

**What happens next.** Alfa builds the filter entries, the counts and the query from your answer. You never write
SQL or HTML for a filter.

**If you are missing or you fail.** Each value is offered alone. An error you throw is written to Joomla's log
(category `com_alfa`) and has the same result.

## onValidateCartAdd

**When it fires.** When an item is added to the cart, and when staff save an order line, after Alfa's own checks:
a combination is chosen, and every required field has an answer. Once for each field of the item.

**Who receives it.** One plugin (targeted).

**What you are given.** A `ValidateCartAddEvent`.

| Getter | What it returns |
|---|---|
| `getItem(): object`, `getField(): object` | The item and the field |
| `getPayload(): string` | The composition sent for this field, as text, exactly as the browser sent it. Never trust it. Empty when none. |
| `getConfig(): Registry` | The settings of this field on this item |
| `getQuantity(): float` | The quantity asked for |
| `getSelections()`, `getSelectedValueIds()` | What is chosen across all fields |

**What you are expected to do.** If the choice is not acceptable, call `setError(string $message)` with a
translated sentence for the shopper. Otherwise do nothing.

**What happens next.** With an error, the item is not added and the shopper sees your sentence. Without one, Alfa
goes on.

**If you are missing or you fail.** A missing plugin takes no part, except for a required field: an item with a
required field whose plugin is unavailable cannot be added, and the shopper is told. An error you throw is
written to Joomla's log (category `com_alfa.cart`), the item is not added, and the shopper sees a general
"invalid selection" message.

:::note
`ValidateCartAddEvent` only accepts or refuses. Store data with `onPrepareForCart` and change the price with
`onCalculateItemPrice`.
:::

## onPrepareForCart

**When it fires.** After the checks above and before the cart line or the order line is written, for a field
that takes a composition and was sent one.

**Who receives it.** One plugin (targeted), and only when your class has this method. Having the method is also
how your plugin says that its fields take a composition at all. A composition sent for a field whose plugin has
no such method is refused before anything is stored.

**What you are given.** A `PrepareForCartEvent`.

| Getter | What it returns |
|---|---|
| `getItem(): object`, `getField(): object` | The item and the field |
| `getPayload(): string` | The full composition as the browser sent it. Never trust it. |
| `getFiles(): array` | The files uploaded for this field: slot to one file array (`name`, `type`, `tmp_name`, `error`, `size`) |
| `getConfig(): Registry` | The settings of this field on this item |
| `getSelections()`, `getSelectedValueIds()` | What is chosen across all fields |

**What you are expected to do.** Check the composition, move uploaded files to where you keep them, and call
`setStoredPayload(array|string $payload)` with what should be stored. An array is stored as JSON. Say in words what
the customer chose with `setWords()`. To refuse, call `setError(string $message)`.

```php
public function onPrepareForCart(PrepareForCartEvent $event): void
{
    $composition = json_decode($event->getPayload(), true) ?: [];
    $text = trim((string) ($composition['text'] ?? ''));

    if ($text === '') {
        $event->setError(Text::_('PLG_ALFA_ITEM_FIELDS_ENGRAVING_NO_TEXT'));

        return;
    }

    $event->setStoredPayload(['text' => $text]);
    $event->setWords($text);
}
```

**The words of the choice.** `setWords(string|array $words)` takes one text, the same in every language, or a text by
language tag, such as `['en-GB' => '3 letters', 'el-GR' => '3 γράμματα']`; a language left out reads the default
language's. The text is plain and is printed escaped, never as HTML. Calling it again replaces what was said, and
`getWords()` answers it. The words show wherever the choice does: in the cart, on the customer's order page, in the
order's e-mails, on its documents, on the order screen, in the REST API and in a privacy export. Without them the cart
shows "Custom" beside the field's name, and the order the field's name alone.

**What happens next.** Alfa stores your answer on the cart line (`#__alfa_cart_item_fields.payload`, the words in
`value_text`). It comes back to you as `getPayload()` in `onCalculateItemPrice`, as `getSnapshot()` in
`onCartItemView` and as `getCurrentValue()` in `onItemView`. If you set nothing, the composition is stored as sent.
The order freezes both when it is placed (`#__alfa_order_item_fields`), so they stay as they were.

**If you are missing or you fail.** With `setError()`, the line is not written and the shopper sees your sentence.
An error you throw is written to Joomla's log (category `com_alfa.cart`) and the shopper sees a general "invalid
selection" message.

On the storefront the browser sends a composition as `conf[<field id>]`.

## onCalculateItemPrice

**When it fires.** Each time Alfa works out the price of an item for which at least one composition exists: on
the item page while the shopper builds one, and for a cart line that carries one. It then fires once for each
field of the item, also for the fields without a composition. It does not fire when there is no composition at
all, which is the case for the cards of an item list.

**Who receives it.** One plugin (targeted).

**What you are given.** A `CalculateItemPriceEvent`.

| Getter | What it returns |
|---|---|
| `getItem(): object`, `getField(): object` | The item and the field |
| `getPayload(): mixed` | The composition for this field. `null` when this field has none. |
| `getConfig(): Registry` | The settings of this field on this item |
| `getContext(): ?object` | The pricing context (currency, place, user group, quantity), when there is one |
| `getSelections()`, `getSelectedValueIds()` | What is chosen across all fields |

**What you are expected to do.** Add price lines. A line says what to do, not what the result is:

```php
$event->contribution('engraving.text')
    ->label('Engraving')
    ->add(5.00)
    ->onGross();
```

| Method of the line | Meaning |
|---|---|
| `label(string $label)` | The text shown in the price breakdown. Required. |
| `add(float $amount)`, `subtract(float $amount)` | Add or take off an amount of money |
| `percent(float $percent)`, `subtractPercent(float $percent)` | Add or take off a percentage |
| `onNet()`, `onGross()` | Apply to the price before tax, or to the price with tax |
| `sortOrder(int $sortOrder)` | Lines with a lower number are applied first |
| `suppliesBase()` | The lines of this field are the whole price of the item, as for a product priced from what the buyer fills in |

A product with no price row is priced from a field's lines only when the field says so with `suppliesBase()` on its
line; without it, a product with no price row is not priced, whatever the lines.

The first argument of `contribution()` is a code of your own that identifies the line. Work the amount out on the
server from `getConfig()` and the composition. Never take an amount from the browser.

**What happens next.** Alfa applies the lines of all fields in order, and each appears as a step of the price
breakdown.

**If you are missing or you fail.** An error you throw is written to Joomla's log (category `com_alfa.pricing`)
and the price is worked out without your lines. On a site in debug mode the error is shown instead. When the
plugin is unavailable, see [When the plugin is unavailable](./item-field-plugins.md#when-the-plugin-is-unavailable).

:::note
`CalculateItemPriceEvent` cannot replace the final price outright. It changes the price only through the lines
above.
:::

## onCartItemView

**When it fires.** When Alfa prepares a cart line for display, once for each field choice the line carries.

**Who receives it.** One plugin (targeted).

**What you are given.** A `CartItemViewEvent`.

| Getter | What it returns |
|---|---|
| `getLine()` | The cart line |
| `getField(): object` | The field |
| `getSnapshot(): array` | The composition stored for this field on this line. Empty when none. |
| `getConfig(): Registry` | The settings of this field on this item |

**What you are expected to do.** Only if you want your own look: `$event->main()->setLayout(...)->setData(...)`.
`main()` is the one place a cart line has.

**What happens next.** If you set no layout, Alfa draws the field as "label: value" itself; for a composition the
value is the words you gave with `setWords()` in `onPrepareForCart`.

**If you are missing or you fail.** A missing plugin gets the standard "label: value". If you throw an error, the
line shows the field as the standard "label: value" and the page renders; the error is logged once per plugin
and event in the request (category `com_alfa.plugins`).

## onGetFieldActions

**When it fires.** When the administrator draws a row that your field belongs to: a combination or an option on
the item's edit screen. When the REST API is asked for the actions of a row
(`GET v1/alfa/items/:id/fields/:fieldId/actions`). Also before one of your actions runs on the action page, or is sent
without a POST, so that Alfa knows whether the row offers it and whether it changes data.

**Who receives it.** One plugin (targeted).

**What you are given.** A `GetFieldActionsEvent`.

| Getter | What it returns |
|---|---|
| `getScope(): string` | Which kind of row asks (below) |
| `getScopeId(): int` | The row's id |
| `getItemId(): int` | The item |
| `getField(): object` | The field. On a combination row, and when Alfa checks an action before it runs, it is only the field's row of `#__alfa_item_fields`: `params` as JSON text, no `display_name`, `params_decoded` or `values`. |

The scope says who draws the buttons:

| Scope | The row | Who draws the buttons |
|---|---|---|
| `combination` | A variant of the product | The item's edit screen |
| `option` | An option of the product | The item's edit screen |
| `item` | The product itself | No screen. The REST API answers them and runs them. |
| `order` | A line of an order | No screen. The REST API answers them and runs them. The settings read and saved are the product's, and running one needs the permission to edit orders too. |

**What you are expected to do.** Offer buttons:

```php
$event->add('configure', 'Configure')->icon('cog')->readOnly();
```

`add(string $id, string $label)` returns the button. Its methods include `icon()`, `css()`, `confirm()`,
`tooltip()`, `priority()`, `disabled()`, `readOnly()` and `mutating()`. A button changes data unless you mark it
`readOnly()`. Mark a button that only opens a popup `readOnly()`.

**What happens next.** Alfa draws the buttons on the row. A click runs `onExecuteFieldAction`.

**If you are missing or you fail.** No buttons, and staff see a warning on the screen. An error you throw is
shown to staff the same way.

## onExecuteFieldAction

**When it fires.** When staff click one of your buttons, or a button inside your popup.

**Who receives it.** One plugin (targeted). Staff need the permission to edit items, and for an order row the
permission to edit orders.

**What you are given.** An `ExecuteFieldActionEvent`.

| Getter | What it returns |
|---|---|
| `getAction(): string` | The id of the action |
| `getScope()`, `getScopeId()`, `getItemId()`, `getField()` | The row, as in `onGetFieldActions`. `getField()` is the field's row of `#__alfa_item_fields`. |
| `getData(): array` | What the browser sent with the click, for example the values of your popup's form |

**What you are expected to do.** Produce an outcome on the event:

| Method | Outcome |
|---|---|
| `setLayout(string $layout)`, `setLayoutData(array $data)` | Show one of your layouts in a popup, under the action's label as its title |
| `addButton(string $label, array $opts = [])` | A footer button of the popup. Without options it closes. `['reload' => true]` closes and reloads. `['action' => 'id']` runs another of your actions in the same popup. |
| `setMessage(string $message)` | Report a result |
| `setError(string $message)` | Report a failure |
| `setRefresh(bool $refresh)` | Reload the screen afterwards |
| `setRedirectUrl(string $url)` | Send staff to another page |
| `setPayload(array $payload)` | Data for your own script |

Read and write the row's settings with `$this->getConfig($event)` and `$this->saveConfig($event, $config)`.

**What happens next.** Alfa shows your outcome. An action that changes data runs only from a POST request, and on the
action page only with a one time key, so a reloaded page cannot run it twice. Such an action that answers with a file
of its own, or sends staff to another page, cannot say what it changed: when staff close its popup, the screen behind
is loaded again. An action marked `readOnly()`, opened from its button on the screen, reloads nothing.

**If you are missing or you fail.** Staff see an error saying that the plugin is not available. An error you
throw is shown to staff as the action's failure. Over the REST API, `setError()` is answered with 422 and your words,
and an error you throw with 500 in plain words, its reason in the log.

## onClearData

**When it fires.** When staff use Clear Data or "Remove extension and its data" for your plugin under **Tools** >
**Extensions**, or "Clear everything".

**Who receives it.** One plugin (targeted), and only when your class has this method. Alfa may call it while the
plugin is disabled.

**What you are given.** A `ClearDataEvent` (`Alfa\Component\Alfa\Administrator\Event\Tools\ClearDataEvent`) with
`getSource(): string`, which says which of the three actions asked.

**What you are expected to do.** Remove the data your plugin owns outside Alfa's tables, for example uploaded
files. Then call `setMessage(string $message)` with one line about what was removed. If something could not be
removed, call `setError(string $error)`.

**What happens next.** Staff see your message or your error.

**If you are missing or you fail.** Without the method, staff are told that automatic Clear Data is not supported
and nothing is touched. An error you throw is logged and reported as a failure. A transaction you leave open is rolled
back, everything you deferred until a commit inside it is discarded with it, and the clear is reported as a failure.
