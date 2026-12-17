---
sidebar_position: 1
title: Installation
description: What Alfa Commerce needs, how to install and update it, and what the installer does and refuses.
---

# Installation

<AlfaVersion verified="3.0.0" />

Alfa Commerce is a Joomla component. One ZIP file installs the component together with its plugins, modules and
libraries.

## Requirements

| | Needed |
|---|---|
| **Joomla** | 6.2 or a later Joomla 6 release. An older Joomla is refused; update Joomla first. Joomla 7 is not supported and is refused. |
| **PHP** | 8.3 or newer (8.4 recommended), with the extensions `bcmath`, `intl`, `mbstring`, `gd` and `openssl` |
| **Database** | MySQL 8.0.13 or newer, or MariaDB 10.6 or newer (utf8mb4) |

The installer checks Joomla, PHP and the PHP extensions itself and names what is missing. It does not check the
database version, so check that one yourself.

Printing sales documents as PDF needs the dompdf library (`lib_dompdf`). It ships with Alfa Commerce and is
installed and updated with it, together with the four libraries it needs, so PDFs work with no extra step. While one
of them is missing or disabled, a PDF is refused with a message and the notification centre says which.

Phone numbers are checked with the libphonenumber library, which ships with Alfa Commerce in the same way. While it
is missing or disabled, the phone field (the form field plugin Phone) and the telephone fields of the back office refuse a
typed number with a message that it cannot be checked, and the notification centre says so.

## Styles and scripts: three forms, served compressed

### What it does

Every stylesheet and every script that Alfa Commerce installs, for the component, its modules and its plugins, is
there in three forms:

| File | What it is | When it is sent |
|---|---|---|
| `cart.js` | The source: readable, with its comments. | When Debug System is on (System, Global Configuration, the System tab). |
| `cart.min.js` | The same code made smaller: no comments, and no spaces the browser does not need. | When Debug System is off, as on a live shop. |
| `cart.min.js.gz` | The `.min` file compressed with gzip. | In place of the `.min` file, by the web server, to a browser that accepts gzip. The server reads it from disk and compresses nothing while the page waits. |

Alfa Commerce asks Joomla for the `.min` file of each style and script. With Debug System on, Joomla finds the source
beside it and sends that instead, so the code can be read as it was written. A library that comes already minified,
with no source beside it, is sent as it is, and has its `.gz` too. A source never has a `.gz` of its own.

### What you must provide

On Apache, or on a server that reads the same `.htaccess` rules: use Joomla's own `htaccess.txt` as the site's
`.htaccess` (rename or copy it, as Joomla asks for search engine friendly URLs), and keep its section headed
`## GZIP & BROTLI` as it is. Nothing else is needed: the package brings the `.gz` files, and that section serves them.

For each request of a `.css` or a `.js` file, the section:

1. checks that the browser accepts gzip (its `Accept-Encoding` header) and that the same file with `.gz` added exists
   and is not empty;
2. when both hold, sends the `.gz` file in place of the file asked for, with the query string kept;
3. sends it with `Content-Encoding: gzip` and the type of the file asked for (`text/css` or `text/javascript`), tells
   the server's own compression to leave it as it is, and adds `Vary: Accept-Encoding`, so that a proxy keeps the
   compressed and the plain answer apart.

A browser that does not accept gzip gets the plain `.min` file. The section needs the server's `mod_rewrite` (switched
on earlier in the same file) and `mod_headers`. This is the section as Joomla 6's `htaccess.txt` carries it:

```apache
<IfModule mod_headers.c>
	# Serve gzip compressed CSS files if they exist
	# and the client accepts gzip.
	RewriteCond "%{HTTP:Accept-encoding}" "gzip"
	RewriteCond "%{REQUEST_FILENAME}\.gz" -s
	RewriteRule "^(.*)\.css" "$1\.css\.gz" [QSA]

	# Serve gzip compressed JS files if they exist
	# and the client accepts gzip.
	RewriteCond "%{HTTP:Accept-encoding}" "gzip"
	RewriteCond "%{REQUEST_FILENAME}\.gz" -s
	RewriteRule "^(.*)\.js" "$1\.js\.gz" [QSA]

	# Serve correct content types, and prevent mod_deflate double compression.
	RewriteRule "\.css\.gz$" "-" [T=text/css,E=no-gzip:1,E=no-brotli:1]
	RewriteRule "\.js\.gz$" "-" [T=text/javascript,E=no-gzip:1,E=no-brotli:1]

	<FilesMatch "(\.js\.gz|\.css\.gz)$">
		# Serve correct encoding type.
		Header set Content-Encoding gzip

		# Force proxies to cache gzipped &
		# non-gzipped css/js files separately.
		Header append Vary Accept-Encoding
	</FilesMatch>
</IfModule>
```

Another web server needs its own setting to send a `.gz` file that sits beside the file asked for.

### What happens next

To check it, ask for one `.min` file the way a browser does, and save what comes back:

```bash
curl -s -D - -o list-form.bin -H 'Accept-Encoding: gzip' https://example.com/media/com_alfa/js/site/list-form.min.js
cmp list-form.bin media/com_alfa/js/site/list-form.min.js.gz
```

The answer is `200` with `Content-Encoding: gzip` and `Content-Type: text/javascript`, and `cmp`, run against the
site's own file, prints nothing: the bytes sent are the `.gz` file. The same request without the `Accept-Encoding`
header answers the plain `.min` file.

### What can go wrong

| What you see | Why | What to do |
|---|---|---|
| Pages look unstyled, and the browser's console shows `ERR_CONTENT_DECODING_FAILED` | The server compresses styles and scripts itself as well. | Comment out the GZIP section, as the note at the top of `htaccess.txt` says. |
| The answer has no `Content-Encoding: gzip` | The site's `.htaccess` is not Joomla's `htaccess.txt`, its GZIP section is commented out, or the server lacks `mod_rewrite` or `mod_headers`. | Use Joomla's file with the section on, or ask the host for the two modules. |
| A change to a style or a script does not show on a development site | Debug System is off, so Joomla sends the `.min` file, which is made from the source only when the repository's build runs. | Work with Debug System on, and build before you commit: see [Contributing](./contributing.md#you-changed-a-stylesheet-or-a-script). |

## Installing

1. Download the latest release ZIP from [alfacommerce.gr](https://www.alfacommerce.gr) (**Download**). The archive
   GitHub offers for a branch is the source tree, not a release.
2. In the Joomla administrator go to **System**, **Install**, **Extensions**.
3. Upload the ZIP file.

### What the installer does

It installs, in this order, the libraries, the plugins and the modules that come in the ZIP, and enables each plugin
it brought that the site did not have before as soon as that plugin is installed. On an update each plugin keeps the
state it had (see [Updating](#updating)).

| Kind | What is installed |
|---|---|
| Component | Alfa Commerce (`com_alfa`), with its 33 guided tours |
| Payment and shipping | Standard (`alfa-payments/standard`), Standard (`alfa-shipments/standard`) |
| Form fields | Text, Textarea, Phone, Choice and Country (`alfa-form-fields`: `text`, `textarea`, `tel`, `choice`, `country`) |
| Item fields | Choice (`alfa-item-fields/choice`) |
| Platform | `system/alfasync`, which also draws the shortcodes of a text (`{afield 3}` and the others, see [Shortcodes in texts](../services/shortcodes.md)); `webservices/alfa` (the REST API); `console/alfa` (the console commands) |
| Modules | `mod_alfa_cart` ([The cart module](../modules/cart.md)), `mod_alfa_search` ([The search module](../modules/search.md)), `mod_alfa_filters` ([The filters module](../modules/filters.md)), `mod_alfa_catalog` ([The catalogue module](../modules/catalog.md)), `mod_easy_articles` ([The Easy Articles module](../modules/easy-articles.md)) |
| Libraries | libphonenumber and its locale data; dompdf and the four libraries it needs (php-font-lib, php-svg-lib, masterminds/html5, sabberworm/php-css-parser) |

Alfa Commerce ships in English. Every other language is a separate language pack.

No search engine plugin is included. The catalogue search reads the shop's own search index, which the installation
begins and a background job builds: see [The shop's own search index](../plugins/search-plugins.md#the-shops-own-search-index).

### What the installer refuses

The installer checks before it changes any file or table. If it refuses, nothing was touched, and the message says
why:

1. Joomla is older than 6.2.
2. Joomla is 7.0 or newer.
3. PHP is older than 8.3.
4. A required PHP extension is missing (each one is named).
5. An Alfa Commerce older than the 2.2.x line is installed: it updates to 2.2.1 first.
6. Alfa Commerce tables of another version were left in the database and cannot be reconnected.

## After installing

Open **Components**, **Alfa Commerce**. The Dashboard shows a setup checklist that leads you through the first
steps. See [Your first shop](./store-setup.md).

An installation stores the Options of Alfa Commerce with the defaults the Options screen shows; an update adds any
default a newer release brings and keeps every setting you saved. Hide Subcategories When Filtered is Yes by default:
on a listing, once a filter other than price, sale or discount is chosen, the subcategory strip is left out, because
its links would drop the filter.

A new shop has every country of Alfa Commerce's list, one of them published and the others unpublished, and no
regions. Publish the countries you sell to, and load the regions of those whose regions you need on
**Countries/Regions** (see [Countries and regions](../services/countries-and-regions.md)). The names in the site's
content languages other than English arrive in the background.

### The download store check

Files that shoppers buy as downloads are kept in the folder `alfa-downloads` inside the site, unless **Options**,
**Downloads**, **Downloads storage path** names another folder, for example one outside the public web root. Alfa
Commerce puts deny rules for Apache and IIS in that folder. At installation, at every update and when the path
changes, it then tests the result: it places a test file in the folder and asks the site for it at its public
address.

- If the test file is refused, nothing is shown.
- If the test file is served, or the site could not request its own address, a security warning stays on Alfa
  Commerce's administrator screens until a later check passes. Press **Check again** after fixing the cause.

nginx ignores the deny rules in the folder. There, refuse the folder in the server configuration (the warning prints
the rule), or move the store outside the public web root.

- **A switch.** **Options**, **Downloads**, **Direct-download protection check** (Yes by default). With No, no
  administrator page says anything about the store's protection, and installing, updating, a path change and the
  first file test nothing. **Check again** in the Options still tests the store and records the result. Turn it off
  for a shop that sells no files, or on a server where the site cannot request its own address.
- **Nothing to protect, nothing tested.** While no item carries a file, no order hands one out and the folder holds
  no file of its own, no page warns and nothing is tested. The Options say "No files in the store yet; the protection
  is checked when the first file is added." The first file added to such a store is tested once, while the check is
  on. The upload never fails because of the test.
- **The warning.** It says in plain words what happened, whether it matters and what to do. The nginx rule is behind
  the warning's **Server rule** line. Two links open the Downloads tab of the
  Options: "Move the store outside the web root" and, while the check is on, "Turn this check off".

The shop's background work (sending e-mails, issuing documents, rebuilding the catalogue's stored data) needs no
cron job: visits to the shop, staff using the administrator and API requests keep it running. A server can also run
it from cron with the console command `alfa:tasks:run`.

## Updating

Alfa Commerce updates in place from the 2.2.x line; an older installation updates to 2.2.1 first. It updates through
Joomla's own update system (update server `https://cdn.alfacommerce.gr/com_alfa/update.xml`), or by installing the new
ZIP over the installed version. Joomla runs each release's database changes itself.

An update also removes the files the new version does not ship, cleans Joomla's page cache and Alfa Commerce's
own caches, and pauses the shop's background work while it runs (at most ten minutes).

Before updating:

- Read the release's notes in the changelog. Some updates rebuild large tables and are best done at a quiet hour.
- Update every Alfa Commerce extension you have installed to the same release together with core. After the
  update, Alfa Commerce names the installed Alfa extensions that are not known to work with it in a notification,
  which opens the **Alfa extensions** page (the **Extensions** tab of **Tools**), and in the maintenance log. See
  [The Alfa Commerce lines your extension is built for](../plugins/overview.md#the-alfa-commerce-lines-your-extension-is-built-for).

A language pack belongs to one line of Alfa Commerce. On a shop updated from 2.2.1, Joomla does not offer the pack of
3.0: after the update of core, download the pack under **Languages**, **For Alfa Commerce 3**, on
[alfacommerce.gr](https://www.alfacommerce.gr) and install it in **System**, **Install**, **Extensions**. Joomla offers
the next packs of the line as it does every other update.

The same Joomla and PHP checks run on an update as on an installation. An update also cleans the caches of the
bundled catalog and search modules (`mod_alfa_catalog`, `mod_alfa_search`), takes the cache
setting off every filters and search module saved with one (what they draw depends on the request, so Joomla never
caches them), and keeps each plugin of the package in the state staff left it. A plugin of the package that the site
did not have is installed and enabled, on an update as on an installation.

What else an update does:

- **The database.** When you install or update Alfa Commerce, the installation drops the columns no code reads,
  creates the tables of the release and adds its columns and keys wherever the site lacks them, and, when a release
  changes how prices are worked out, rebuilds the item prices once in the background (the **Background** screen). The
  columns it drops are the orders' coupon id, coupon code, invoice date and invoice number, the invoice id of order
  lines, parcels and order cart rules, the e-mail subject and body columns of each language's order status table, the
  stock movements' `transfer_id`, and the discounts' two switches of their sale tag (`tag_list_show`, `tag_item_show`),
  whose choice is carried into the tag's places first: a tag switched off on the cards or on the product page has no
  place there. It drops the sections' `type` and `field_id` (a section is a text with variables now) and the item
  fields' key, `field_name`: an item field is named by its id everywhere. Before that key goes, every visibility rule
  (ShowOn) that names a field by its key (`colour.value`) is given the field's number (`5.value`): the checkout fields'
  rules and the item fields', a product's and a variant's own rules among them. A table whose rules cannot be rewritten
  is named in a warning and in the maintenance log and keeps its rules until the next installation carries them; while
  an item field's rule still names a key, `field_name` is not dropped. A
  rule that names a field deleted since stays as it was. It fills the three exact figures of a piece
  (`exact_base_unit_tax_incl`, `exact_reference_unit_tax_incl`, `exact_final_unit_tax_incl`) of every order line that
  has whole-line money and lacks them, from its money over its quantity, rounded once at the eighth place (0.38 over 3 pieces is 0.12666667); a value a
  line holds is never changed, and a line without whole-line money is left without them. It also drops the table of stock transfers
  (`#__alfa_inventory_transfers`), which nothing writes or reads. A report or an extension of your own that reads one of them by name stops working. On MariaDB 10.6 and on
  MySQL 8.0.29 or later a dropped column changes only the table's definition; an older MySQL 8.0 rebuilds each table,
  which takes longer on a large shop, so choose a quiet hour. A table or a column the installation could not make is
  named on the installation page and in the maintenance log; install the package again. See
  [Database Schema](../architecture/database-schema.md#how-the-schema-changes-between-releases).
- **The search index.** Every installation and update begins the shop's own search index and queues its job
  ("Build the shop's search index"), which writes the words of every product the index owes, in the background. An
  update that finds products says on its page how many products it writes. Until the index is complete, a storefront
  search reads the products not indexed yet directly, up to 500 of them, and says so when more are waiting.
  The card **The shop's search index**, on the **Maintenance** tab of **Tools**, shows how far it is. See
  [The shop's own search index](../plugins/search-plugins.md#the-shops-own-search-index).
- **The prices.** When an update changes the price index's tables, it builds the index again in the background.
  Until it is complete, the product list filters and sorts by the prices the shop had until the update, while the
  product page and the cart already show the new ones; then it switches by itself. The card **Rebuild catalogue
  projections**, on the **Maintenance** tab of **Tools**, says since when and how many items are still owed a
  rebuild. The price index also records which
  discount rules gave each price: an index that has rows without that record has every item written again in the
  background, and the update page says how many; until then, a list narrowed to a discount rule shows the products
  written so far. A product whose price cannot be
  calculated does not hold the switch: it is listed with no price until it can be priced. An installation that stops
  part way resumes the build when the package is installed again. A discount or a tax scoped to a place reaches the
  places inside it. An update that brings this reach names on its page the published discounts and taxes it widens; a
  shop whose places are all countries has none.
- **The PDF libraries.** The package installs dompdf and the four libraries it needs. A `lib_dompdf` that was
  installed on its own is updated to the package's copy. PDFs then work with no extra step.
- **Item images that are not images.** The update lists the files among the item images that are not images, with
  the records that name them: one warning on the update page, and one line per file in the media log
  (`com_alfa_media.php` in Joomla's log folder). Nothing is deleted. Look at each file, delete by hand those that are
  not yours to publish, and choose a new thumbnail for the records named.
- **The thumbnail size.** Thumbnail Max. Width and Thumbnail Max. Height (**Options**, **Images**) take whole pixels
  from 100 to 5000. A thumbnail size stored below 500 pixels a side is raised to 500, and the update page says so: new
  images get thumbnails of the new size, and **Create missing thumbnails**, on the **Maintenance** tab of **Tools**,
  makes the smaller thumbnails already made again at it. Until that job runs, the thumbnails already made stay as
  they are.
- **Plugins.** Each plugin of the package that staff disabled (for example Web Services - Alfa Commerce) stays
  disabled and is named on the update page and in the maintenance log.
- **Countries and regions.** Every installation and every update apply the countries of Alfa Commerce's list: each
  place keeps its number, a name or a code the shop changed is never written over, a missing country is added
  unpublished, a place the list no longer has is marked retired, and nothing is deleted, moved, published or
  unpublished. An update adds no region. An update from the 2.2.x line moves each place's name into the places'
  language tables, one name per language, and links the shop's places to the list by their codes; the four rows an
  earlier installation kept because they are no ISO country are marked retired. The update page says what it did and
  names the places whose names the shop kept, the places marked retired and any code held by more than one place. The
  names of every content language other than English arrive as a background task, shown on the **Background** screen;
  until then that language shows the English names. An update that brings another version of the list also loads again,
  in the background, the regions of the countries whose regions the shop loaded. A country's regions are added with
  **Load regions** on **Countries/Regions**. See [Countries and regions](../services/countries-and-regions.md).
- **Place keys.** Each checkout field of the place type keeps its column in the customers' addresses with a key, which
  the installation adds where a column has none, so a delete of a place finds the addresses that use it at once. A
  column the installation could not key is named in a warning and in the maintenance log; the next installation adds
  the key.
- **Web addresses.** Each product, category and manufacturer with a name and no alias in a language, as a record
  created over the REST API with its names alone was stored before 3.0.0, is given one made from its name in that
  language, unique as a save makes it. A stored alias is never changed, and a second run finds nothing to do. The
  update page says how many it filled, for example "Alfa Commerce 3.0.0: 12 products and 3 categories had no web
  address; each now has one made from its name.", and nothing when there were none. A name with no letter or digit
  makes no alias, and such a record keeps its number in its address. A failure is a warning, never a failed update:
  saving the record with its name then gives it its address.
- **Products of an unpublished category.** The new setting **Options** > **General** > **Catalog** > **Products of
  an unpublished category** is **Hidden** for a shop updated from 2.2, as for a new one: a product whose categories
  are all unpublished, or inside an unpublished category, is hidden from visitors from now on (see
  [The product listing](../services/listing.md#products-of-an-unpublished-category)). The update writes nothing, and
  says once how many products this hides, for example "Alfa Commerce 3.0.0: 3 products are now hidden because all
  their categories are unpublished, or inside an unpublished category. To show them, Options > General > Catalog >
  Products of an unpublished category > Shown.", or "1 product is now hidden ..." for one, and nothing when there are
  none. When the count fails, a warning says so and the update goes on.
- **Notifications.** A notification that no code of Alfa Commerce raises or clears is deleted, read or not.
- **E-mail layouts.** Alfa Commerce reads e-mail layout overrides from the default administrator template only (see
  [Order e-mails](../architecture/order-emails.md#overriding-from-a-template)). The update names every layout file it
  finds under a site template's `html/layouts/com_alfa/emails` in one warning and in the maintenance log, with the
  folder to copy each one into. It moves and deletes nothing.

## Uninstalling

Uninstalling removes the component, its plugins, modules, libraries, guided tours and any Alfa Commerce language
packs. It keeps every Alfa Commerce table and its data. Installing the same version again reconnects that data.

A language pack whose package manifest is missing is not uninstalled: Joomla cannot uninstall it without the
manifest either. The uninstall page says that a language pack has no package manifest, and the maintenance log
(`com_alfa_maintenance.php` in Joomla's log folder) names each such pack and why.

Two things stay: plugins of other authors that were written for Alfa Commerce, and the storefront menu items.
Remove them yourself if you do not install again.

To remove the shop's data as well, run **Clear everything**, on the **Maintenance** tab of **Tools**, before
uninstalling. It removes Alfa Commerce's tables and the purchased files, runs the Clear Data of every installed Alfa
plugin that supports it, and installs Alfa Commerce afresh: the tables the uninstall then keeps hold no data of the
shop.

## Verifying the installed files

**Tools**, **Security** compares the installed files with the signed list of checksums published for your release
and says whether the installation is verified, modified, or ahead of the latest release, or why the comparison
could not be made. Use it to confirm that an installation is as released, or to find files that were changed.

## The installed release and the support report

The **About** tab of Alfa Commerce's **Options** says what is installed and where it runs. Its words are in the
administrator's language; names, addresses, version numbers and technical terms stay as they are.

| Section | What it shows |
|---|---|
| **Release** (open) | The installed version, the version Joomla's extension list holds when the two differ, whether a newer release is recorded (with a link to install it from Extensions: Update, or **Check for updates**), the update server, the licence and the copyright |
| **Environment** | The Joomla and PHP versions, the database, the web server, PHP's memory limit, upload limits and execution time, the timezone and the site |
| **PHP requirements** | Each PHP extension Alfa Commerce uses, what it is used for, and whether it is loaded, missing and required, or missing and optional |
| **Joomla** | Joomla's configuration as it bears on the shop: debug, error reporting, the system cache, search engine friendly URLs and URL rewriting, the site and administrator templates, the languages and whether the site is multilingual, the database prefix |
| **Installed Alfa extensions** | Each Alfa extension with its type, version and whether it is enabled, and their count |

Every section but **Release** is folded until opened. Below them are links to the product site, this Manual, the
source code and the page to report an issue, and the **Support report**: the same facts as plain text in English,
folded, to copy into a request for support.
