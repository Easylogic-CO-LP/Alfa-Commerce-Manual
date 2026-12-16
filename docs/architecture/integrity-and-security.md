---
sidebar_position: 12
title: Integrity check and Tools > Security
description: How Alfa Commerce compares its installed files with the signed list published for the release, what each outcome means, how a release's list is made and signed, the API routes page and who may call each endpoint, what the five tabs of Tools hold, the error log, and how to report a security problem.
---

# Integrity check and Tools > Security

<AlfaVersion verified="3.0.0" />

Alfa Commerce can tell whether its files on a site are the files of the official release. It compares them with a
list that is published for every release and signed by the publisher. The result is shown under **Tools > Security**
and, when something is wrong, as a notification and a banner in the administrator.

For the shop this answers one question: are the shop's files still the ones Alfa Commerce released? Green on
**Tools > Security** says they are, file for file. Red says a file was changed, removed or added, and names it. The
check runs by itself once a day, and **Recheck now** runs it at once. It reports only: it changes no file.

For an extension author this matters for one reason: **an edited core file is reported.** Customise through plugins
and template or layout overrides, never by changing a file inside Alfa's own folders.

## What it does

### What is compared

| Step | What happens |
|---|---|
| 1. Fetch | Alfa downloads the list for the installed version, `checksums-<version>.json`, from `https://cdn.alfacommerce.gr/com_alfa/integrity/`, and with it a signature file of the same name ending in `.sig`. The address is written into the code (`administrator/src/Helper/IntegrityHelper.php`) and is not a setting. |
| 2. Check the signature | The signature must match the downloaded list, checked with the public keys that ship inside Alfa. The matching private keys are never on the site. A list that fails this check is not used at all. |
| 3. Compare | For every file the list names, Alfa computes the file's **checksum** (a fingerprint of its content) and compares it with the list. Then it walks Alfa's own folders, and the folder of each library that Alfa Commerce installs, and looks for files the list does not name. |

A **checksum** changes when the content changes. For text files (`php`, `js`, `css`, `ini`, `xml`, `json`, `html`,
`htm`, `sql`, `svg`, `txt`, `md`, and files with no extension) runs of spaces, tabs and line breaks count as one
space, so a file that differs only in line endings or indentation is not reported. Every other file is compared
byte for byte.

The comparison finds three kinds of difference:

| Kind | Meaning | The words on the Security tab |
|---|---|---|
| Changed | A file the list names has different content | "Files that differ from the official release (expected if you edited them; otherwise investigate)" |
| Missing | A file the list names is not there | "Files the official release ships that are missing here (deleted or moved: investigate)" |
| Extra | A file is inside one of Alfa's own folders, or the folder of a library that Alfa Commerce installs, and the list does not name it | "Injected files inside the core (not part of the official release). ..." |

### Which folders are searched for extra files

Only the folders of the extensions the list itself names: Alfa's component folders (site, administrator and API),
its `media` folder, and the folder and the `media` folder of each module and plugin that ships with Alfa Commerce.
Hidden files such as `.htaccess` and `.user.ini` are reported. A few names that desktop systems leave behind are
ignored: `.DS_Store`, `Thumbs.db`, `desktop.ini` and files starting with `._`, unless such a name contains an
extension a web server may run.

Folders shared with other extensions, such as Joomla's `language` and `libraries` folders, are never searched for
extra files. This is how the two language rules below come about.

| Case | Result |
|---|---|
| A language pack's files, which live in Joomla's own language folders (`language/<tag>/` and `administrator/language/<tag>/`) | Not reported |
| A language file placed inside Alfa's own folders (for example `administrator/components/com_alfa/language/`) | Reported as an extra file, like any other file the release does not list |
| Your own plugin or module, in its own folder | Not looked at. The check covers only what ships with Alfa Commerce. |
| A template override in a template's `html` folder | Not looked at |
| A file changed, removed or added in the folder of a library that Alfa Commerce installs (for example `libraries/dompdf/src/`) | Reported |
| Another extension's library | Not looked at |

The list also names the files of the seven libraries that Alfa Commerce
installs, at their places on the site, and each library's manifest (`administrator/manifests/libraries/`). The seven
are libphonenumber, giggsey/locale, dompdf and the four libraries dompdf needs. A changed or missing file of theirs is
reported like a file of Alfa's own, and the folder of each is searched for extra files: `libraries/libphonenumber`,
`libraries/giggsey/locale`, `libraries/dompdf`, `libraries/php-font-lib`, `libraries/php-svg-lib`,
`libraries/masterminds/html5` and `libraries/sabberworm/php-css-parser`. The `libraries` folder itself, a vendor
folder in it (such as `libraries/giggsey`) and the libraries of other extensions are still never searched.

### The outcomes

Tools > Security shows one card, "Official release verification", with one of these outcomes. The name in code
style is the value the code uses.

| Outcome | When | The words on the card | Shown as |
|---|---|---|---|
| `official` | The list was fetched and verified, and nothing differs | "Verified against the official release *version*: this install matches the Alfa Commerce distribution signed by Easylogic, file for file." | Green |
| `modified` | The list for exactly the installed version was verified, and something differs | "This install does NOT match the official release *version*. Core files should never be edited (customise via plugins and template/layout overrides); review every item below; injected files are the highest priority." | Red, with the lists of extra, changed and missing files |
| `ahead` | No list exists for the installed version, the list of the latest release was used instead, and something differs | "This install is ahead of / customised from the latest official release (*version*). The differences below are expected if you are developing or running a newer build: informational, not a tamper alarm." | Blue, with the same lists |
| `unreachable` | No list could be downloaded | "The official file list could not be downloaded (the site may be offline, or the list for this version is not published yet), so your files were not compared with it. This is not a problem with your files. Press Recheck now later." | Grey note |
| `bad_signature` | A list was downloaded and its signature did not verify, or the list could not be read | "The official checksums failed signature verification and must NOT be trusted: possibly a tampered or forged reference, or a network interception. Do not rely on this result; check your connection and the CDN." | Red |
| `bad_signature`, reason `unknown_hash` | The list is signed, but was made with a checksum method this version does not know | "The official checksums are signed, but were produced with a hash method this build does not know, so they cannot be checked against your files. Update Alfa Commerce to the version the checksums were published for. Do not rely on this result." | Red |

`unreachable` is also the outcome on a server whose PHP lacks the sodium extension, which the signature check needs.

### What "ahead of the latest release" means

Alfa first asks for the list of its own version. Only when that list does not exist does it ask for
`checksums-latest.json`, the list of the newest published release.

- If the files match that list, the outcome is `official`.
- If they differ, the outcome is `ahead`: the site runs something the publisher has no list for, typically a
  development build or a version newer than the newest published list. Differences are then expected, so this is
  shown calmly and is not an alarm.

A difference against the list of **exactly the installed version** is `modified`, which is an alarm.

### Where the result is shown

| Place | What it shows |
|---|---|
| Tools > Security | The card, the lists of extra, changed and missing files, the time of the last check and the button **Recheck now**. Each list is a block of its own in the card, folded under its count ("1 file", "16 files") framed and drawn in the colour of its weight: when the outcome is `modified`, red for the extra files and amber for the changed and missing ones; when it is `ahead`, blue for the extra files and grey for the changed and missing ones. |
| The notification bell | A notification "File integrity" for every outcome except `official`: danger for `modified` and `bad_signature`, information for `ahead` and `unreachable`. It cannot be dismissed and goes away when the files match again. Everyone sees it; only users with the Tools permission get the link to Tools. |
| Every Alfa Commerce administrator page | A red banner, while the last recorded outcome is `modified` or `bad_signature`. Its words say whether files were changed, how many extra files there are, or that the list could not be verified. |

The card is drawn from one fixed file (`administrator/src/View/Tools/_integrity.php`), not through Joomla's layout
overrides, so a template override cannot change it. Its sentences are ordinary language strings. The banner's words
are written into the code and are not language strings, so neither a template override nor a language override can
change or silence the banner.

## When it is used

- **By itself, at most once in 24 hours.** The notification bell's background refresh starts the check. The answer
  is kept for 24 hours (see [Caches and the page cache](./caches.md)).
- **When Tools is opened and no answer is kept.** The page then runs the check and keeps its answer.
- **When staff press Recheck now.** The kept answer is dropped and the check runs again.
- **After an update of Alfa Commerce.** The kept answer is dropped, because the files changed.

The check never changes, removes or disables a file. It only reports.

## What you must provide

**The permission.** Opening Tools and pressing Recheck now need the permission **Use Maintenance Tools**
(`alfa.tools`) on Alfa Commerce. A user without it does not see the Tools menu item. The Development tab, with the
package downloads, answers to the same permission, as the page and its exports do: Super Users by default, and any
other group once it is granted **Use Maintenance Tools**.

**As an extension author: nothing, as long as you stay out of Alfa's folders.**

| Do | Do not |
|---|---|
| Put your code in your own plugin, module or template | Edit a file under `components/com_alfa`, `administrator/components/com_alfa`, `api/components/com_alfa`, `media/com_alfa`, or the folder or `media` folder of a module or plugin that ships with Alfa |
| Change how something looks with a template or layout override | Add a file of your own inside those folders |
| Ship your translations as a language pack in Joomla's language folders | Put language files inside Alfa's own folders |

Do not edit or add files in the folders of the libraries that Alfa Commerce installs either (listed under "Which folders are searched for extra files"). The check reports them.

A site that needs a real change in core should send it upstream. The card "GitHub - Commit & Pull Request" on the
**Development** tab of Tools exports the files for that.

## What happens next

- With `official`, any earlier notification is removed.
- With any other outcome, the notification is written or updated, and the counts of changed, missing and extra files
  are recorded for the banner.
- While the outcome stays other than `official`, the notification is raised again at each daily check, also if it
  was read.

## How a release's list is made and signed

The publisher makes the list of each release with the script `build/integrity/sign.php` of the Alfa Commerce
repository. Its `README.md`, beside it, says the same in short.

1. The release's installable zip is built, exactly as it will be published.
2. The script is run from the repository, with the private key file kept outside it:

   ```bash
   php build/integrity/sign.php <installable zip> <version> <private key file> [<output folder>]
   ```

   | What is given | What it is |
   |---|---|
   | The installable zip | The release's package, with `alfa.xml` at its root |
   | The version | The one the package's `alfa.xml` states. Another one is refused. |
   | The private key file | The signer's ed25519 private key, as base64 (the 64-byte key or the 32-byte seed) or as those bytes. It must be one of the two whose public halves the component carries (`IntegrityHelper::trustedPublicKeys()`), and the file must lie outside the repository. Any other key is refused before anything is written, and the key is never printed. |
   | The output folder | Where the two files are written; the zip's folder when none is given |

3. The two files it writes, `checksums-<version>.json` and `checksums-<version>.json.sig`, are published at
   `https://cdn.alfacommerce.gr/com_alfa/integrity/`. For the newest release the same two files are published as
   `checksums-latest.json` and `checksums-latest.json.sig` too.

The list names every file of the package under the path it installs to, with its checksum, made as the site's check
makes it. Before it ends, the script reads back what it wrote and checks it as a site does: the signature against the
public keys the component carries, and the package laid out as it installs, which must be found `official`. When a
check fails, the two files are removed and the script ends with an error, and there is nothing to publish. It needs
PHP with `zip` and `sodium`, and no Joomla.

## What the check cannot do

The check runs on the site's own server. Somebody who fully controls the server can switch the check off or block
the download of the list. The Security tab says so itself: a clean result is strong evidence that the files were not
tampered with, not an absolute guarantee. The signed list cannot be forged on the site, because the signing key is
never there.

## The REST API's endpoints

The Security tab has a second card, **REST API endpoints and who may call them**. It counts the endpoints and the
accounts that can call them ("Endpoints: 41, 6 of them added by extensions. Accounts with an enabled token: 3, 1 of
them Super Users.") and opens the **API routes** page (`view=apiroutes`) with its button **API routes**. The page
also opens from the toolbar of the Webhooks list. It needs the permission **Use Maintenance Tools** (`alfa.tools`):
without it the page answers 403 and the Webhooks list has no link to it.

The page lists every Alfa Commerce endpoint of the REST API: the ones of Alfa Commerce and the ones its enabled
extensions add. Joomla's own REST endpoints (articles, users and the others) are not in it. Its toolbar has **Back to
Tools**, which opens the Security tab, and **Webhooks**.

A line at the top counts the endpoints, how many of them extensions add, the accounts with an enabled token that hold
the permission of at least one endpoint, and how many of them are Super Users. Under it, Joomla's search tools filter
by who adds the endpoint (**- Source -**) and by permission (**- Permission -**), and search the endpoints in any case
(for example `orders` or `ext/base`). Like the filters of a Joomla list, they are remembered for you: the page opens
with your last choice until you clear it. While a filter is set, a line says how many endpoints are shown of all
("Shown: 12 of 41 endpoints.").

The rest of the page is in sections you open when you need them, folded as the lists of the integrity card are, with no
script and no animation. The two sections of endpoints carry their count in the title, "12 of 41" while a filter is
set:

| Section | What it holds |
|---|---|
| Alfa Commerce endpoints | One row for each endpoint of Alfa Commerce: its method, its full address and the permission it asks |
| Extension endpoints | One section for each extension that adds endpoints, with the same three columns; the endpoints it declares that are not added, with the rule each one breaks (a **Not added** badge with their count on its title); and, for an extension that cannot be loaded, a **Cannot answer** badge and the reason its endpoints answer 503 |
| API internals | Who may sign in with a token, who holds each permission, and the formats and body limits, as three tabs |

While a filter is set, the sections of endpoints that hold what it keeps are open; without one, they are closed.
**API internals** is closed until you open it.

| Column | What it shows |
|---|---|
| Method | GET, POST, PATCH, PUT or DELETE |
| Endpoint | The full address, for example `https://shop.example/api/index.php/v1/alfa/orders/:id/status`. A word after a colon stands for a value you put there, such as a record's id. |
| Permission | The permission the endpoint asks, with its name in Options, Permissions and its key, for example "Orders: Change State" (`alfa.orders.edit.state`). An endpoint that asks two shows both, and an account needs both. **Per record** means the endpoint decides for each record: a task is read by the account that made it, or by an account with the permission of its work. **None: any account that signs in** means the endpoint asks no permission of its own. |

The three tabs of **API internals**:

- **Signing in with a token.** The user groups whose accounts may sign in with a Joomla API token: the Allowed User
  Groups of the plugin "User - Joomla API Token", Super Users when that plugin is not enabled, every group when it
  names none. An account calls an endpoint with its token when its group has Joomla's **Web Services Login** (Global
  Configuration, Permissions) and is in the token groups, itself or through a group above it, and the account is not
  blocked, has no activation pending and no password reset required.
- **Who holds each permission.** One row for each permission the shown endpoints ask (or two asked together): how
  many endpoints ask it, the user groups granted it (a Super Users group holds every one), each marked **Web Services
  Login allowed** or **Web Services Login not allowed** and **In the token groups** or **Not in the token groups**, and
  the accounts in those groups that can sign in with an enabled token, a Super User marked. A permission no group
  holds says so: a Super User grants it in Alfa Commerce, Options, Permissions.
- **Formats and body limits.** Alfa Commerce's own endpoints answer JSON:API (`application/vnd.api+json`) and take
  the body the server allows. Each extension endpoint is listed with the one format it answers and the largest body it
  takes.

The page reads what the REST API itself reads. The endpoints of Alfa Commerce come from the route list of the plugin
"Web Services - Alfa Commerce" (`ApiRouteRegistrar::collectCore()`), each with the permission its controller declares
(`taskAccess()`), the declaration the endpoint checks before it answers; the extensions' endpoints come from the same
reading that adds their routes (`ApiRouteRegistrar::collect()`). The page and the API cannot differ. It shows the
permission an endpoint asks before it answers; the refusals a request can meet after that are on
[REST API](../api/overview.md).

A warning at the top says when the plugin "Web Services - Alfa Commerce" is disabled (then no Alfa Commerce endpoint
answers, and Alfa Commerce's own are not listed) or the plugin "API Authentication - Web Services Joomla Token" is
disabled (then no endpoint can be called with a token). Like the integrity card, the report is drawn from one fixed
file (`administrator/src/View/Apiroutes/_apiroutes.php`), not through Joomla's layout overrides, so a template override
cannot hide an endpoint or an account. When the endpoints cannot be read, the card and the page say so, and the log
`com_alfa_api.php` says why. How an integrator's account is set up is on
[Adding routes to the REST API](../plugins/api-route-plugins.md#the-integration-account).

## Webhooks: what leaves the shop

A webhook sends the shop's changes to an outside address ([Outgoing notifications](../api/notifications.md)). What
keeps it safe:

- **The address.** https only, and its host must resolve to public addresses: loopback, private, link-local (a cloud's
  metadata address), unique-local, shared and reserved addresses are refused when the webhook is saved and again
  before every request. The connection goes to the address checked, so a name that changes its answer in between
  cannot point inside the shop's network, and a redirect is not followed. A picture the shop fetches from its address
  ([Images given by their address](../api/catalogue.md#images-given-by-their-address)) and a link added with **Add
  URL** to a product's or a variant's images are asked under the same check, with two differences: http is taken too,
  and up to three redirects are followed, each checked as a new address. A link is shown from its address and never
  fetched, so the shop asks only whether it answers: it judges neither the type nor the size of what is there, and
  takes a link that redirects further than three times, since a browser follows it. **Add URL** refuses what is not a
  web address, a host that is not found or is private or reserved, an answer with an error status, and an address that
  could not be reached, with the reason.
- **The secret.** The shop makes it, shows it once after the save that made it, and never again: no screen, list,
  card, log line or API route returns it, and the admin events of a webhook's save are not handed it. It is kept
  sealed with a key drawn from the site's own secret (the secret of the Global Configuration), so a copy of the
  database alone holds no secret a receiver trusts; without PHP's sodium extension, or without a site secret, nothing
  is sent. Every request is signed with it (HMAC-SHA256 over the moment and the body), so the receiver can refuse a
  request that is not the shop's, or one replayed later. **New secret** on the webhook's form replaces it, shown once
  as well; the replaced secret keeps signing beside it for 24 hours, or stops at once, as staff choose.
- **Who may set one up.** The Webhooks permissions of Options, Permissions; no group holds them until a Super User
  grants them. The **Outgoing notifications** screen, which opens from the Background screen and from the Background
  tab of Tools, needs the permission Use Maintenance Tools.

## The other tabs of Tools

Tools (System, Tools) is one screen (`administrator/tmpl/tools/default.php`) with five tabs: **Maintenance**,
**Background**, **Security**, **Extensions** and **Development**. Every action card on them is drawn from one registry
of tool actions, so a plugin's own tool looks and behaves like core's, and the cards of a tab stand in the order of
their priority, the highest first. How a plugin adds a tool is on
[Admin screen plugins](../plugins/admin-screen-plugins.md).

| Tab | What it holds | The code behind it |
|---|---|---|
| Maintenance | The card **Media maintenance**, whose **Manage media** finds and deletes media entries whose record or file no longer exists, and uploaded files that no entry names. Then the cards, in this order: **Create missing thumbnails**, and **Recreate all thumbnails**, which asks first (a thumbnail fits the thumbnail size and is never larger than its image; a row whose image is not a file a thumbnail may be made from gets none, and the job's report names it, counts the thumbnails Alfa wrote again because a media plugin made them too large, and names the images stored smaller than the thumbnail size); **Users & groups**, which adds the accounts and user groups the shop does not have yet and removes the price display of the groups Joomla no longer has; **Language tables**; **Backfill empty translations** (products, categories, manufacturers and the other records of the forms take the first language that has a text, the default language first; a product's own sections, its variants' texts and the values of the item fields take the default language's text only; a translation that exists is never overwritten); **Rebuild catalogue projections**, which, while the price index is being built and the storefront reads the index it replaces, says how far the build is; **Check the price index**; **Price check**, for Super Users, which says in one line when the check last ran and where it stands ("Last run 9 minutes ago (30/11, 12:30); the next run starts at 30/11, 12:45." while a run waits for its start), and opens its page ([Pricing](../services/pricing.md)); **The shop's search index**, which says where the index stands, and whose **Rebuild** writes every product's search words again in the background; the rebuild of the search engine chosen in Options, when that engine can be rebuilt; **Reseed guided tours**, which asks first: "Load the guided tours again from the component's files? Every change made to an Alfa tour in Joomla and not exported is overwritten." Last, the cards **Reset to default** and **Clear everything** (below). | The view `toolsmedia`; `administrator/src/Service/Tools/CoreToolProvider.php`; `administrator/src/Service/Maintenance/ResetToDefault.php`, `administrator/src/Service/Maintenance/FactoryReset.php` |
| Background | The card **Background**: how much background work there is ("Background work: 0 running now, 2 waiting, 0 need attention, 154 finished."), the outgoing notifications waiting and given up, and the buttons **Open Background** and **Outgoing notifications**. Then the cards plugins add to this tab, then **How the background work runs**: the last turn of the engine, the cron command and the web-cron address. The tools that run background work are on the Background screen: see [Background work](./background-work.md#the-background-screen). | `administrator/tmpl/tools/default.php`, the layout `tasks.runner`; `administrator/src/Service/Task/TaskStaff.php` |
| Security | The integrity check of this page, and the card of the REST API's endpoints, with its counts and the button **API routes** | `administrator/src/Helper/IntegrityHelper.php`, `administrator/src/View/Tools/_integrity.php`; `administrator/src/Service/Api/ApiAddressListing.php`, `administrator/src/View/Apiroutes/_apiroutes.php` |
| Extensions | The card **Alfa extensions**, whose **Manage Alfa extensions** lists the separately installed Alfa extensions: **Clear Data** of an extension, remove it, or remove it with its data. A build that needs replacing says which lines of Alfa Commerce it is built for: one line, named once; a first and a last line ("to"); or a first line "and later". An Alfa plugin whose code cannot be loaded shows **Its code could not be loaded** with why ("its code could not be loaded: ... The details are in the maintenance log (com_alfa_maintenance.php)."); one whose loading stopped the request is not loaded again until **Try loading again**. Beside a plugin that has settings of its own (its manifest's `config` declares a field other than a note, a spacer or a hidden value), in a row or inside a package, **Settings** opens the plugin's screen in Joomla's plugin manager, where its settings are; closing that screen leads to Joomla's list of plugins. **Settings** shows only to a user who may access and edit plugins there (`core.manage` and `core.edit` on `com_plugins`), and the page's note then adds: "A plugin keeps its settings on its own screen in Joomla's plugin manager, not in the Options of Alfa Commerce. Settings beside a plugin opens that screen, for example to match the shop's order statuses to those of another system a plugin connects the shop to." | `administrator/src/Controller/ExtensionsController.php`, `administrator/src/Service/ClearData/ClearDataExtensions.php`, `administrator/src/Plugin/PluginSettings.php` |
| Development | Shown to whoever may open Tools. The card "GitHub - Commit & Pull Request": a guide for contributing (as **GitHub Desktop (easiest)** or **Git commands**), and two downloads, **Download package zip** and **Download changed files only** (the files the integrity check reports as changed). Neither download carries the files of the bundled libraries, so a changed library file is shown on the Security tab only. Then **Export guided tours**, which writes the tours as Joomla holds them back to the component's files. | `ToolsController::exportPackage()` in `administrator/src/Controller/ToolsController.php`, `administrator/src/Helper/PackageHelper.php`; `administrator/src/Service/Tools/CoreToolProvider.php` |
| A tab of a plugin | A plugin whose tool names a place no core tab shows gets a tab of its own, named by the tool's `surface_label`, or by its first tool's label | `ToolRegistry::extraSurfaces()` |

There is no "About" tab on Tools. **About** is a tab of Alfa's Options (`administrator/src/Field/AboutField.php`).
It shows who made Alfa Commerce, which release is installed, what it runs on and which Alfa extensions are present.

**Reset to default** gives Alfa's Options back the values an installation writes, the defaults of the Options form
(`administrator/config.xml`), rebuilds the price display of every user group from them, and keeps the shop's own
choices: the download store's place, the delivery destination's mapping, the default currency, and which menu items the
setup created. It leaves nothing to run by hand: a reset of what makes a product new is followed as an Options save is
(see [Pricing](../services/pricing.md#when-it-is-rebuilt)), and no stored price follows **Price adjustments apply to**.
**Clear everything** removes the shop's data and makes a fresh installation. Each opens its own page that lists what
would change before anything changes.

Two of these need more than the Tools permission:

| Action | Permission |
|---|---|
| Reset to default | Use Maintenance Tools (`alfa.tools`) and Joomla's permission to configure the component (`core.admin`) on Alfa Commerce |
| Clear everything | Joomla's permission to open the component in the administrator (`core.manage`) and **Clear Alfa data** (`alfa.data.clear`). No group has this permission after an installation, so only a Super User can run it until a Super User grants it. |

How an extension takes part in Clear Data is on [Admin screen plugins](../plugins/admin-screen-plugins.md).

## Maintenance during Clear everything

While Clear everything runs, and for as long as it is paused or did not finish, Alfa Commerce is **in
maintenance**. The state is one row in the table `#__alfa_maintenance`. That table is never dropped by Clear
everything and is kept by an uninstall, so a reinstall still finds an unfinished clear.

Every way into Alfa asks first whether the shop is in maintenance:

| Who asks | The answer during maintenance |
|---|---|
| The storefront | An error page with status 503: "The shop is being maintained. Please try again in a few minutes." |
| The administrator | A user who may run Clear everything is sent to the Clear everything page. Everyone else gets status 503: "Alfa Commerce is being maintained (Clear everything). Try again in a few minutes." Only the Clear everything page and its own requests are served. |
| The REST API | Status 503 with one error whose title is the same sentence as the administrator's |
| Alfa's modules | Left out of the pages |
| Alfa's Options | Cannot be saved |
| Background work | Waits. A turn of the engine does nothing, and the console command `alfa:tasks:run` ends with exit code 1. |
| Plugins of the Alfa groups | Not loaded, so their listeners are not called |

**What this means for your extension.** While the shop is in maintenance your Alfa plugin is not called, and Alfa's
tables may not exist. If your extension has an entry point of its own that Alfa does not guard (your own component,
your own cron script), check before you touch an Alfa table:

```php
use Alfa\Component\Alfa\Administrator\Service\Maintenance\MaintenanceState;

if (MaintenanceState::active()) {
    return; // The shop is being cleared. Try again later.
}
```

`MaintenanceState::active()` costs one read of one row, at most once in two seconds for each process. When the
state cannot be read it answers yes, because a half cleared shop must never be served.

## The installer gate

Every Alfa extension installed on its own passes one gate when it is installed or updated: it is refused when Alfa
Commerce is missing or older than the version the extension needs, or outside the lines of Alfa Commerce its manifest
says it is built for. The gate never refuses anything because the shop is in maintenance, and it never refuses an
uninstall. It is documented on [Plugin overview](../plugins/overview.md), under "The installer gate".

## The error log

### What it does

When a page of the shop, the administrator or the REST API fails with a server error, Alfa Commerce writes one line
about it to `administrator/logs/com_alfa_errors.php` (Joomla's log folder; the file starts with Joomla's PHP header, so
a browser cannot read it). The visitor sees only a reference:

> The page could not be shown because of an error on the server. Reference: 3f9a1c07b2d4e815

A visitor signed in as a Super User reads what failed as well, made safe by the same rule as the log line (below):

> The page could not be shown because of an error on the server. Reference: 3f9a1c07b2d4e815. What failed, shown to you as a Super User: ...

On the REST API, an error that one of Joomla's JSON:API handlers manages keeps its own sentence and status; the
reference is in the header.

The same reference is sent in the response header `X-Alfa-Error-Reference`. The status stays a server error (500, or
the error's own 5xx). A page that is not found, or that the visitor may not open (a 4xx), is Joomla's own and is not
recorded. Nothing is retried and nothing is hidden: the page still fails, and the log keeps what happened.

### What the line holds

Joomla writes the date and time, the priority, the visitor's address and the category (`com_alfa.errors`). Alfa
Commerce adds, separated by `|`:

| Part | What it is |
|---|---|
| `reference` | The 16 characters the visitor was shown. Search the file for it. |
| The client | `site`, `administrator` or `api`. |
| The method and the address | For example `GET /index.php?option=com_alfa&view=items`. A parameter that looks like a token, a key or a password is shown as `***`. |
| `referrer` | The host of the page the visitor came from, no more. |
| `agent` | The browser's user agent, at most 200 characters. |
| `session` | The first 12 characters of a SHA-256 hash of the session id. The id itself is never written. |
| `user` | The user id, 0 for a guest. |
| `error`, then `cause` | The error and up to four of its causes: the class, the code, for a database error its error number (and SQLSTATE when the database gives one), the message, and the first place in Alfa Commerce's code it passed through. The message is made safe by `ErrorText::of()`, the one rule of Alfa Commerce ([Payment plugins](../plugins/payment-plugins.md#logging)): the database's user, host, name and password, the site's secrets and folder, and any credential are taken out (`<user>`, `<host>`, `<schema>`, `<secret>`), on one line, cut at 1,000 characters. |
| `memory`, `time` | The request's peak memory and how long it ran. |

### When it is used

System - Alfa Commerce Sync records the error, so it must be enabled (it is, after installation). It records every
failure that happens once Joomla has loaded its system plugins. A failure before that, such as a database server that
refuses new connections while Joomla reads the session, happens before any plugin can listen. To have Joomla write those
too, set **System**, **Global Configuration**, **Logging**: **Log Categories** `error`, **Log Category Mode** Include,
and the priorities Critical, Emergency, Alert and Error. Joomla then writes them to `administrator/logs/custom-logging.php`.

With **Debug System** on, Joomla's error page also shows the original error under the reference, for the developer.
Keep Debug System off on a live shop.

### What happens next

The file grows by one line for each failed request. Joomla's **Rotate Logs** task (System, Scheduled Tasks) rotates it
with the site's other logs. Joomla's own error log line, when its error category is logged, carries the same reference.

## How to report a security problem

The rules are in the file `SECURITY.md` in the repository:
[SECURITY.md on GitHub](https://github.com/Easylogic-CO-LP/Alfa-Commerce/blob/main/SECURITY.md). In short:

- **Do not open a public GitHub issue** for a security problem.
- Send an e-mail to **info@easylogic.gr** with the subject `[SECURITY] Alfa Commerce Vulnerability Report`.
- Include a description, the steps to reproduce it, the possible impact, and a suggested fix if you have one.

What the file promises in return:

| Step | Time |
|---|---|
| Your report is acknowledged | Within 48 hours |
| The problem is investigated and assessed | Within 7 days |
| A fix is released | The aim is within 30 days of confirming the problem |
| Credit | Reporters are named in the release notes, unless they prefer not to be |

| In scope | Out of scope |
|---|---|
| SQL injection, cross-site scripting, cross-site request forgery, bypassing login or permissions, remote code execution, exposure of sensitive data, weaknesses in payment processing | Weaknesses in Joomla itself (report them to the Joomla Security Strike Team), denial of service attacks, social engineering, problems in third-party dependencies (report them to their maintainers) |

The same file lists rules for contributors: use Joomla's database driver with bound values and never build SQL from
user input, clean all user input with Joomla's input filter, use the form token on every form submission, never
commit secrets or credentials, and give database operations no more rights than they need.

## What can go wrong

| What you see | The usual cause |
|---|---|
| "This install does NOT match the official release" after you edited a core file | The edit. Move the change into a plugin or an override. |
| The same message and you edited nothing | Investigate. The Security tab itself says that a file added inside the core is unexpected and may be malicious, and that such files come first. |
| "ahead of / customised from the latest official release" | The site runs a build that has no published list of its own. Expected on a development site. |
| "The official file list could not be downloaded" | The server cannot reach the address, the list for this version is not published yet, or PHP has no sodium extension. Nothing is known about the files. |
| "failed signature verification" | The downloaded list is not the publisher's. Check the server's connection. Do not trust the result. |
| An extra file is reported that is yours | You put a file inside one of Alfa's folders. Move it to your own extension. |
| A language file is reported as extra | It lies inside Alfa's own folders. A language pack belongs in Joomla's language folders. |
| The red banner stays after you fixed the files | The last answer is kept for 24 hours. Press Recheck now. |
| A user cannot find Tools | The user lacks the permission Use Maintenance Tools. |
| The API routes page answers 403 | The same permission is missing. |
| A visitor reports a page with a reference | A server error. Search `administrator/logs/com_alfa_errors.php` for the reference: its line says what failed and where. |
| Your extension's request fails with status 503 | The shop is in maintenance during Clear everything |

## Not documented yet

- The format of the signed list, field by field.
- Each action of the Maintenance tab of Tools, and the media maintenance page, in detail.
- The steps of Clear everything and Reset to default, and what an extension's Clear Data must do.
- The contents of the contributing guide on the card "GitHub - Commit & Pull Request" of the Development tab.
