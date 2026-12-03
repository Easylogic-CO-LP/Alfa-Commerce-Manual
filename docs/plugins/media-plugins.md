---
sidebar_position: 6
title: Media plugins
description: How a plugin of the alfa-media group checks, converts and resizes the images staff add to items, categories and manufacturers.
---

# Media plugins

<CreatePluginButton type="media" />

<AlfaVersion verified="2.3.0" />

A **media plugin** takes part when staff add an image to an item, a category, a manufacturer, a combination, a payment
method or a shipping method. It can refuse a file, write the image in another format or size, write the thumbnail,
and tidy up its own files.

No media plugin ships with Alfa Commerce. Everything on this page, the sample included, is taken from the event
classes and from the code that raises them.

Read [How events reach a plugin](../events/how-events-reach-a-plugin.md) first. The words used here are explained in
the [Glossary](../reference/glossary.md).

## What it does

Alfa Commerce and a media plugin share the work on an image:

| Alfa Commerce always does this | A media plugin may do this |
|---|---|
| Checks that the file really is an image of an allowed type | Refuse a file for its own reasons |
| Chooses the folder and a file name nobody else uses | Write the image itself, in another format or size |
| Stores the file as it is when no plugin wrote it | Write the thumbnail in its own format and quality |
| Works out the image's main colour and stores it | Clean up extra files it made |
| Makes a thumbnail at the size set in Options when no plugin wrote one | |
| Checks that the image fits the memory PHP has left before anything decodes it | |
| Writes a thumbnail again when a plugin made it larger than its image or the size in Options | |

So a shop without a media plugin works: images are stored unchanged and thumbnails are resized by Alfa.

The storefront shows each image's thumbnail and never the stored file: the product list's cards, the product page's
images, the catalogue module's cards and the category and manufacturer images all load the thumbnail. Only the product
page's lightbox opens the stored file, when the shopper opens it. An image with no thumbnail of its own (not made
yet, or too large for the memory, see Memory below) shows the shop's placeholder image until one is made. The
thumbnail is what shoppers see, so write it in a format and quality fit for display.

## When it is used

- When staff save a record with a **new** image that is a file: one dropped on the page, or one picked from Joomla's
  media library. An image given as a web address (`"type": "url"`) is stored as that address and no media event is
  raised for the address itself; only a thumbnail picture named on its tile goes through `onAlfaMediaThumbnail`.
- When staff drop a file on the **Image** cell of a product's variants grid, or choose one there, for a variant that
  has no image, and save the product: the product's save stores the file as the variant's image (origin
  `combination`), through the same path and the same events as a file dropped on the variant's **Images** tab. A form
  closed without saving stores nothing.
- When a REST API client gives an image by a path of the site: it is taken as a file picked from the media library,
  held to the same check (it must lie inside one of the Media folders and be an image of an allowed type).
- When a REST API client gives an image by its address for the shop to fetch (`{"type": "image", "url": "..."}`):
  once the file has arrived and its content is an image of a type the shop takes, it goes through the same events as
  a dropped file, the fetched file being the source. A request that gives one or two such images fetches them itself;
  when it gives more, all of them are fetched by the background job `media.fetch`, whose events run in that job.
- When a thumbnail is made: for a new image, when staff pick another picture as an image's thumbnail, and when the
  background work started from the **Media maintenance** screen (**Tools** > **Maintenance**, **Manage media**) makes
  thumbnails again.
- When images are deleted: rows on **Media maintenance**, an image removed in a form or through the REST API, and the
  images of a deleted record.

## Who receives the events

All five media events are **announced to everyone** (broadcast). Alfa first loads the enabled plugins of the group
`alfa-media`, then announces the event. Every loaded plugin that listed the event hears it, whatever its group.

There is no base class for this group. A media plugin extends Joomla's `CMSPlugin`, implements `SubscriberInterface`
and lists its events in `getSubscribedEvents()`.

The listeners are called one after the other with the **same event object**. What one listener sets, the next one
reads. If two media plugins are enabled, the second can see that the first already wrote the file.

A listener that throws an error does not stop the save. The error is written to Joomla's log (category
`com_alfa.plugins`) and the next listener runs. The one error thrown on is a deadlock that ended the transaction the
listener ran in.

## The order of events for a new image

```mermaid
sequenceDiagram
    autonumber
    actor Staff
    participant Alfa as Alfa Commerce
    participant P as Your plugin
    Staff->>Alfa: Saves a record with a new image file
    Alfa->>Alfa: Checks the file is an image of an allowed type
    Alfa->>P: onAlfaMediaValidate
    P->>Alfa: Says nothing, or refuses the file
    Alfa->>P: onAlfaMediaBeforeProcess
    P->>Alfa: Wrote the file, or did nothing
    Alfa->>Alfa: Stores the original if nobody wrote it, then reads the main colour
    Alfa->>P: onAlfaMediaThumbnail, for the image's thumbnail
    P->>Alfa: Wrote the thumbnail, or did nothing
    Alfa->>P: onAlfaMediaAfterProcess
    Alfa->>Alfa: Saves the image's row
    Alfa->>Staff: Shows the saved record
```

Two things differ from what many expect:

- Alfa's own check comes **before** `onAlfaMediaValidate`. A file that is not an image of an allowed type reaches no
  media event: not `onAlfaMediaValidate`, `onAlfaMediaBeforeProcess`, `onAlfaMediaThumbnail` or
  `onAlfaMediaAfterProcess`.
- The thumbnail is made **after** the main image is stored and its colour read, and before `onAlfaMediaAfterProcess`.
  This is the order in the diagram. For a dropped file, and for any new image that arrives without a thumbnail picture,
  it is made from the file as staff gave it (the dropped file, or the picked library file), not from the stored image,
  so its detail never depends on what a plugin did to the stored image. When the image arrives with a thumbnail picture
  named (a file picked from the media library names itself, or staff chose another picture on the image's tile), it is
  made from that picture, at the same point. An image that Alfa's check or `onAlfaMediaValidate` refused, or that was
  not stored, fires no `onAlfaMediaThumbnail`.

Alfa checks a named thumbnail picture, and the stored image the thumbnail jobs read, before it hands it to
`onAlfaMediaThumbnail`, resizes it or copies it. The source must lie inside one of the Media folders (Joomla's
Media file and image paths, and Alfa's own save folder, `images/commerce` unless Options say otherwise), carry one of
Media's image extensions, and be an image of that type. A source that fails never reaches the event. This rule is
not the main image's check, which uses the types allowed in Alfa's Options; the file as staff gave it, used when no
thumbnail picture is named, is held to the main image's check instead. A save of an item, category, manufacturer,
variant, payment method or shipping method that names such a thumbnail is refused before anything is written, and the
REST API answers 400 with the reason.

The events run while the record is being saved. A media event does not tell you whether the record's own save is
final.

An item's save is one transaction, and the media events of its images
(`onAlfaMediaValidate`, `onAlfaMediaBeforeProcess`, `onAlfaMediaAfterProcess`, and `onAlfaMediaThumbnail` for a
thumbnail made in that save) run inside it. What your listener writes to the shop's database there is undone with a
save that fails, and your listener is not told. A file you write, or a call to another service, stays. Work that
must not be undone belongs in an event heard after the save is final: `onContentAfterSave`, `onAlfaAdminAfterSave`
or `onItemAfterSave`. The images dropped in the variants grid's **Image** cells are stored in the same save, inside its
transaction, with their media events.

## What all media events carry

Four of the five events share these getters (`MediaEvent`). `onAlfaMediaBeforeDelete` has none of them.

| Getter | Meaning |
|---|---|
| `getSource()` | The full path of the file to read. For a dropped file it is PHP's temporary upload file. |
| `getDest()` | The full path Alfa proposes for the stored file. Read it, never change it. Empty on `onAlfaMediaValidate`. |
| `getOrigin()` | What the image belongs to: `item`, `category`, `manufacturer`, `combination`, `payment` (a payment method) or `shipment` (a shipping method). On the thumbnail event it is `thumbnail`. |
| `getField()` | `image` for the main image, `thumbnail` for the thumbnail event. |

## onAlfaMediaValidate

**When it fires.** For each new image file, after Alfa's own check passed and before anything is stored.

**Who receives it.** Announced to everyone.

**What you are given.** Event class `ValidateEvent`.

| Getter | Meaning |
|---|---|
| `getSource()`, `getOrigin()`, `getField()` | As in the table above. `getField()` is `image`. |
| `getAllowedMimes()` | The image types the shop allows (Options, Allowed Image Types). When the option is empty these are JPEG, GIF, PNG, BMP, WebP and AVIF. |
| `isValid()` | Whether the file is still accepted. `true` unless a listener refused it. |
| `getError()` | The message a listener set, or an empty text. |

**What you are expected to do.** Nothing, when the file is fine. To refuse it, call `setValid(false)` and
`setError()` with a message already in the reader's language.

**What happens next.** If the file was refused, Alfa skips it, shows your message to staff as an error, and goes on
with the other images of the record. Nothing is stored for the refused file. If the message is empty, the file is
skipped without a message.

**If you are missing or you fail.** The file is accepted.

## onAlfaMediaBeforeProcess

**When it fires.** For each new image file that passed validation, before it is stored.

**Who receives it.** Announced to everyone.

**What you are given.** Event class `BeforeProcessEvent`.

| Getter | Meaning |
|---|---|
| `getSource()`, `getDest()`, `getOrigin()`, `getField()` | As in the table above. `getField()` is `image`. |
| `getAllowedMimes()` | The image types the shop allows. |
| `isProcessed()` | `true` when a listener before you already wrote the file. |
| `getFinalPath()` | The path a listener set, otherwise the same as `getDest()`. |
| `getFormat()`, `getQuality()`, `getMaxWidth()`, `getMaxHeight()` | Not filled for the main image. They return an empty text, 80, 0 and 0. Do not size or convert by them. |

Alfa Commerce passes no format, quality or size for the main image. Your plugin decides those from its own settings.

**What you are expected to do.** Either leave the event alone, or write the image yourself:

1. Read `getSource()`.
2. Write your file into the folder of `getDest()`. You may change the extension, for example to `.webp`. Keep the
   rest of the file name: Alfa chose a name that no other file and no other image uses, in any extension, and one
   that fits with any image extension (below).
3. Call `setFinalPath()` with the full path of the file you wrote.
4. Call `setProcessed(true)`.

Call `setProcessed(true)` only after your file exists.

**How the file name is chosen.** The name is made from the name sent, in Latin letters fit for an address
(`MediaHelper`). A name another file or image holds with any extension gets a counter before the extension, the first
that is free, after the whole name, so a number the name ends in is its own: a second `photo-2026.jpg` is
`photo-2026-2.jpg`, never `photo-2027.jpg` (`FreeName::after()`, the rule of aliases and keys). The name is cut, on
whole letters and never ending in a hyphen, so that it stays within the 255 bytes a file system allows with the longest
image extension a plugin may write, and so that the folder, a slash and the file name stay within the 2048 characters
the shop keeps for an image's path and its thumbnail's, the practical limit of a web address
(`MediaHelper::PATH_LENGTH`). A long name therefore never fails a product's save. An images folder in the
Options so long that no name fits is refused before anything is saved: "No image was saved: the images folder in
Options, Images (/images/...) is too long. The shop keeps an image's folder and file name in at most 2048 characters,
so no file name fits. Choose a shorter folder."

**What happens next.** When a listener set `processed`, Alfa does not copy the original. It stores the path from
`getFinalPath()` on the image's row and reads the main colour from that file. When no listener did, Alfa copies the
original unchanged to `getFinalPath()`, which is `getDest()` unless a listener set another path.

**If you are missing or you fail.** The original is stored unchanged. A
main image that a listener marked processed while no file exists at its final path is refused with a message
("... was not saved: the media plugin that processed it wrote no file."), and no row is written for it.

## onAlfaMediaThumbnail

**When it fires.** Whenever Alfa makes a thumbnail: for a new image, when staff chose another picture as the
thumbnail, and for each image the thumbnail jobs of **Media maintenance** handle. The jobs run as background work, so
this event can fire with no member of staff on the page.

**Who receives it.** Announced to everyone.

**What you are given.** Event class `ThumbnailEvent`. It extends `BeforeProcessEvent`, so it has the same getters
and setters, with these differences:

| Getter | Meaning |
|---|---|
| `getSource()` | The image the thumbnail is made from. For a dropped file it is the upload's temporary file, which has no extension. |
| `getDest()` | The proposed thumbnail file: the image's name with `-thumb` added. |
| `getOrigin()`, `getField()` | Both `thumbnail`. |
| `getMaxWidth()`, `getMaxHeight()` | The thumbnail size from Options, from 100 to 5000 pixels a side. A new installation uses 500 by 500. The thumbnail must fit inside this box and must not be larger than its image. |
| `getFormat()`, `getQuality()` | Not filled. The format and the quality are yours to choose. |

**What you are expected to do.** Alfa owns the size, you own the format and the quality. Either leave the event
alone, or write a thumbnail that fits the box, then call `setFinalPath()` and `setProcessed(true)`, as for the main
image.

**What happens next.** When a listener set `processed`, Alfa uses the file at `getFinalPath()` if that file exists.
If it does not exist, the image gets no thumbnail. A file wider or taller than the box, or than its image, is written
again by Alfa from the image, in your format at your path (in the image's own format at `getDest()` when the server
cannot write yours, your file then removed). When no listener did, Alfa resizes the image itself, in the source's own
format, and falls back to a plain copy only when the server cannot resize it. The plain copy is made only of a source
that passed one of the checks above.

**If you are missing or you fail.** Alfa's own resize makes the thumbnail.

**Memory.** Before the event, Alfa reads the image's width, height and type from the file's header, without decoding
it, and works out what decoding it and drawing its thumbnail take: about 4.7 bytes a pixel of the image for a JPEG or
a WebP, 8.7 for a PNG and 1.1 for a GIF, the thumbnail's own pixels at 4 bytes, and 4 MB more, with a quarter added
as a margin. When that is more than PHP's `memory_limit` less what the request already uses, the event does not fire
and Alfa does not resize the image: it keeps no thumbnail, staff are told which image, its size and the memory it
needs, and the media log has the line. In the thumbnail jobs such an image is not opened either: its row keeps the
thumbnail it has, and the job's report counts it as failed for memory. A 1600 by 1200 JPEG needs about 17 MB with the
thumbnail size of 500 by 500, and about 25 MB with 2000 by 2000; a 5000 by 5000 JPEG about 146 MB at 500 by 500 and
about 264 MB at 5000 by 5000.
Your listener is only given images that fit, so it can decode them as Alfa does.
Each thumbnail Alfa writes, or fails to, is one line of the media log (`com_alfa_media.php`, written at debug
priority): the source and its size, the box, the result and its size, and how it was written.

## onAlfaMediaAfterProcess

**When it fires.** After a new image file was stored and its main colour was read, just before its row is saved.

**Who receives it.** Announced to everyone.

**What you are given.** Event class `AfterProcessEvent`.

| Getter | Meaning |
|---|---|
| `getSource()`, `getOrigin()`, `getField()` | As in the shared table. `getField()` is `image`. |
| `getDest()` | The full path of the file that was stored (the plugin's file when one wrote it). |
| `getColor()` | The image's main colour as Alfa read it, for example `rgb(120,80,40)`. Empty when it could not be read. |
| `isProcessed()` | Whether a plugin wrote the file. |

**What you are expected to do.** Your own follow-up work, if any. The event has no setters.

**What happens next.** Alfa saves the image's row. Nothing you do here changes it.

**If you are missing or you fail.** Nothing changes.

## onAlfaMediaBeforeDelete

**When it fires.** On every delete path, just before the files are removed: when staff delete image rows on
**Media maintenance** (up to 500 rows are announced at a time, before the rows go), when staff remove an image in an
item, category, manufacturer, variant, payment method or shipping method form, when the REST API removes one, and when a
record is deleted with its gallery. Inside a save it fires once the save is final: the rows are already gone, the files
not yet. A save that is undone fires nothing and keeps the files.

**Who receives it.** Announced to everyone.

**What you are given.** Event class `BeforeDeleteEvent`. It carries no source, destination, origin or field.

| Getter | Meaning |
|---|---|
| `getRows()` | The rows about to be deleted. Each is an object with `id`, `path` and `thumbnail`. |
| `getPaths()` | The same paths and thumbnails as one flat list of texts, without a leading slash. A row that holds a web address appears as that address. |

**What you are expected to do.** Remove the extra files your plugin made for these images. Leave the image file and
its thumbnail alone: Alfa deletes them itself, and only when no other image uses the same file.

**What happens next.** Alfa deletes the files, and on **Media maintenance** the rows. In a form, through the REST API
and with a deleted record, the files go only while Complete Media Deletion (Options, Images) is on, as it is by default.

**If you are missing or you fail.** The rows and files are deleted all the same.

## What can go wrong

| What you see | The cause |
|---|---|
| The save of an image is refused with a message, and no row is written | The plugin called `setProcessed(true)` on `onAlfaMediaBeforeProcess` without writing the file. |
| An image with no thumbnail | The plugin called `setProcessed(true)` on `onAlfaMediaThumbnail` and the file at `getFinalPath()` does not exist. |
| A thumbnail smaller than the plugin wrote it | The plugin enlarged the image or ignored the box; Alfa wrote it again within the rule. The media log names it. |
| Images of 0 by 0 pixels, or an error while resizing | The plugin sized the main image by `getMaxWidth()` and `getMaxHeight()`, which are 0 there. |
| An image is refused as if the plugin wrote no file, though it wrote one | `setFinalPath()` was given a path that is not a full path inside the site. Alfa looks for the file under the site's root. |
| The plugin seems to do nothing, without any message | Its listener threw an error. Look in Joomla's log, category `com_alfa.plugins`. |

## A complete media plugin

This plugin refuses very large pictures, stores every image as WebP and writes WebP thumbnails. It uses PHP's GD
functions for the image work. Every Alfa Commerce class and method in it is one of those described above.

The files:

```text
plugins/alfa-media/webp/
    webp.xml
    services/provider.php
    src/Extension/Webp.php
    language/en-GB/plg_alfa-media_webp.ini
    language/en-GB/plg_alfa-media_webp.sys.ini
```

### webp.xml

```xml
<?xml version="1.0" encoding="UTF-8"?>
<extension type="plugin" group="alfa-media" method="upgrade">
    <name>PLG_ALFA_MEDIA_WEBP</name>
    <author>Acme</author>
    <creationDate>2026-11-12</creationDate>
    <copyright>(C) 2026 Acme</copyright>
    <license>GNU General Public License version 3 or later; see LICENSE</license>
    <version>1.0.0</version>
    <alfacore min="2.3" max="2.3"/>
    <description>PLG_ALFA_MEDIA_WEBP_XML_DESCRIPTION</description>
    <namespace path="src">Acme\Plugin\AlfaMedia\Webp</namespace>
    <files>
        <folder plugin="webp">services</folder>
        <folder>src</folder>
    </files>
    <languages folder="language">
        <language tag="en-GB">en-GB/plg_alfa-media_webp.ini</language>
        <language tag="en-GB">en-GB/plg_alfa-media_webp.sys.ini</language>
    </languages>
    <config>
        <fields name="params">
            <fieldset name="basic">
                <field name="quality" type="number" default="82" min="1" max="100"
                       label="PLG_ALFA_MEDIA_WEBP_QUALITY_LABEL" />
                <field name="max_side" type="number" default="6000" min="1"
                       label="PLG_ALFA_MEDIA_WEBP_MAX_SIDE_LABEL" />
            </fieldset>
        </fields>
    </config>
</extension>
```

### services/provider.php

```php
<?php

\defined('_JEXEC') or die;

use Acme\Plugin\AlfaMedia\Webp\Extension\Webp;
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
                $plugin = new Webp(
                    (array) PluginHelper::getPlugin('alfa-media', 'webp'),
                );
                $plugin->setApplication(Factory::getApplication());

                return $plugin;
            },
        );
    }
};
```

### src/Extension/Webp.php

```php
<?php

namespace Acme\Plugin\AlfaMedia\Webp\Extension;

use Alfa\Component\Alfa\Administrator\Event\Media\BeforeProcessEvent;
use Alfa\Component\Alfa\Administrator\Event\Media\ThumbnailEvent;
use Alfa\Component\Alfa\Administrator\Event\Media\ValidateEvent;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\Event\SubscriberInterface;

\defined('_JEXEC') or die;

final class Webp extends CMSPlugin implements SubscriberInterface
{
    protected $autoloadLanguage = true;

    public static function getSubscribedEvents(): array
    {
        return [
            'onAlfaMediaValidate' => 'onAlfaMediaValidate',
            'onAlfaMediaBeforeProcess' => 'onAlfaMediaBeforeProcess',
            'onAlfaMediaThumbnail' => 'onAlfaMediaThumbnail',
        ];
    }

    public function onAlfaMediaValidate(ValidateEvent $event): void
    {
        $size = @getimagesize($event->getSource());
        $limit = (int) $this->params->get('max_side', 6000);

        if ($size !== false && max($size[0], $size[1]) > $limit) {
            $event->setValid(false);
            $event->setError(Text::sprintf('PLG_ALFA_MEDIA_WEBP_TOO_LARGE', $limit));
        }
    }

    public function onAlfaMediaBeforeProcess(BeforeProcessEvent $event): void
    {
        // Another media plugin already wrote the file.
        if ($event->isProcessed()) {
            return;
        }

        // The main image: no size comes with the event, so the picture keeps its own.
        $written = $this->write($event->getSource(), $event->getDest(), 0, 0);

        if ($written !== '') {
            $event->setFinalPath($written);
            $event->setProcessed(true);
        }
    }

    public function onAlfaMediaThumbnail(ThumbnailEvent $event): void
    {
        if ($event->isProcessed()) {
            return;
        }

        // The thumbnail: Alfa Commerce gives the box it must fit in.
        $written = $this->write($event->getSource(), $event->getDest(), $event->getMaxWidth(), $event->getMaxHeight());

        if ($written !== '') {
            $event->setFinalPath($written);
            $event->setProcessed(true);
        }
    }

    /**
     * Write $source as WebP beside $dest and return the path written, or '' when nothing was written.
     */
    private function write(string $source, string $dest, int $maxWidth, int $maxHeight): string
    {
        if (!\function_exists('imagewebp') || !is_file($source)) {
            return '';
        }

        $image = @imagecreatefromstring((string) file_get_contents($source));

        if ($image === false) {
            return '';
        }

        imagepalettetotruecolor($image);

        if ($maxWidth > 0 && $maxHeight > 0) {
            $ratio = min($maxWidth / imagesx($image), $maxHeight / imagesy($image), 1);

            if ($ratio < 1) {
                $scaled = imagescale(
                    $image,
                    max(1, (int) round(imagesx($image) * $ratio)),
                    max(1, (int) round(imagesy($image) * $ratio)),
                );

                if ($scaled !== false) {
                    $image = $scaled;
                }
            }
        }

        imagealphablending($image, false);
        imagesavealpha($image, true);

        // The name Alfa Commerce proposed, with the extension changed.
        $target = \dirname($dest) . '/' . pathinfo($dest, PATHINFO_FILENAME) . '.webp';
        $quality = (int) $this->params->get('quality', 82);

        return imagewebp($image, $target, $quality) && is_file($target) ? $target : '';
    }
}
```

When the server cannot write WebP, `write()` returns an empty text, the event is left alone, and Alfa stores the
original and makes its own thumbnail.

This plugin makes no extra files: the WebP file is the image itself, and Alfa deletes it with the image. So it does
not listen to `onAlfaMediaBeforeDelete`.

### language/en-GB/plg_alfa-media_webp.ini

```ini
PLG_ALFA_MEDIA_WEBP="Alfa Media - WebP"
PLG_ALFA_MEDIA_WEBP_XML_DESCRIPTION="Stores gallery images and their thumbnails as WebP."
PLG_ALFA_MEDIA_WEBP_QUALITY_LABEL="WebP quality (1 to 100)"
PLG_ALFA_MEDIA_WEBP_MAX_SIDE_LABEL="Largest side accepted, in pixels"
PLG_ALFA_MEDIA_WEBP_TOO_LARGE="The image is larger than %d pixels on one side and was not added."
```

### language/en-GB/plg_alfa-media_webp.sys.ini

```ini
PLG_ALFA_MEDIA_WEBP="Alfa Media - WebP"
PLG_ALFA_MEDIA_WEBP_XML_DESCRIPTION="Stores gallery images and their thumbnails as WebP."
```

Install the plugin through Joomla's Extensions: Install and enable it under Extensions: Plugins. The conventions of
the manifest are explained in the [Plugin overview](./overview.md#the-manifest).

## Not documented yet

- Settings that differ by what the image belongs to (a different size for items than for categories, for example).
  The event gives `getOrigin()`, but no shipped plugin shows a settings layout for it.
- A sample taken from a shipped media plugin. None ships.
