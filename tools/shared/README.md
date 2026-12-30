# tools/shared/

Code and vendored libraries used by more than one tool. `scripts/build_site.py`
copies this directory into the bundle like any tool directory (without this
README). The tools reference it by relative path (`../shared/…` from a
tool's `index.html`, `../../shared/…` from its `js/`), which resolves the same
way in `tools/` and on the site, so the node tests import the same files the
browser loads.

| Path | What | Used by |
| --- | --- | --- |
| `js/location/` | offline location lookup (Vienna addresses/landmarks, Austria-wide PLZ/Gemeinden/Bezirke): [`location-lookup` spec](../../openspec/specs/location-lookup/spec.md), code and data in `../confirm/README.md`, "Location lookup" | confirm, notfunk |
| `js/maidenhead.js` | Maidenhead locator ↔ WGS84, up to 20 characters | confirm, location lookup, repeater search |
| `js/utm.js` | WGS84 ↔ UTM and UTMREF/MGRS (Krüger series, zones 1-60 with the Norway/Svalbard exceptions) | confirm, location lookup |
| `js/geo.js` | haversine distance | confirm, location lookup, sota-alerts |
| `js/adif.js` | ADI parsing (with USERDEF declarations and type indicators, `defs`, and `parseADIFSteps()` as a generator with optional `limits`) and field encoding | adif, confirm |
| `js/csv.js` | spreadsheet-safe CSV cells (see *CSV exports*) | adif, confirm, notfunk, netlog, place lists |
| `js/adif-validate.js` | ADIF 3.1.8 validator, `validateAdif(source)` and its generator `validateAdifSteps()`, plus `validateAdifRecords[Steps]()` and `validateAdifHeader()` for format-aware record/header semantics. Codes in the [`adif-validation` spec](../../openspec/specs/adif-validation/spec.md), reasons in its [design](../../openspec/specs/adif-validation/design.md) | adif |
| `js/chunked.js` | runs a generator job in time slices (MessageChannel between them) with progress, cancel and "newest job wins" (`chunkedRun`, `ChunkedSlot`). Pure | adif |
| `js/adif-spec-data.js` | ADIF 3.1.8 data types, fields and enumerations. `scripts/build_adif_spec.py` generates it, and it is committed | adif |
| `js/callbook.js` | Austrian callsign list: lookup, typo suggestions | confirm, notfunk |
| `js/repeaters.js` | Austrian repeater search (callsign, site, frequency, locator, nearest) | confirm, notfunk |
| `js/data.js` | `loadDataFile(name)`: `data/` files (fetched, or inlined in single-file bundles) | confirm, notfunk |
| `js/storage.js` | IndexedDB storage with localStorage fallback. Each tool passes its schema. `atomic()` runs a read-modify-write in one transaction, with compare-and-set. Contract below | confirm, notfunk, netlog |
| `js/generations.js` | the version rule of replaceable lists: first version, next version and what a replacement erases, undo swap (pure, #301) | callsign and place lists (confirm, notfunk, netlog, wavelog-import) |
| `js/storageui.js` | the storage notices in their own box after the page banner: blocked open, connection taken over, moving fallback records into IndexedDB (UI) | confirm, notfunk, netlog |
| `js/backup-parts.js` | JSON backups in parts, rules and limits in [`backup-parts`](../../openspec/specs/backup-parts/spec.md) (`splitToFit`, `chunkRecord`/`applyChunks` for texts beyond the file limit, `groupParts`, part file names, issue #15) | confirm, notfunk |
| `js/rowcache.js` | keyed row reuse for big tables (`syncRows`): a re-render creates only rows whose signature changed (confirm log, notfunk book, issue #15) | confirm, notfunk |
| `js/dom.js` | DOM helpers (`el`, `fill`, `popover`, `revertOnEscape` (Esc puts a text field back to its value from the focus), `radioDigitKey` (digits pick the n-th chip of a radio group, Backspace/Delete clears it), …). It is the one module that touches the DOM directly, besides the UI modules below | all tools |
| `js/i18n.js` | German and English for the ADIF editor and SOTA Alerts. It has `tx(en, de)` where a text is built, `data-de*` and `data-lang-only` in the HTML, and the DE/EN switch (`#lang-toggle`). The start language comes from the saved choice or the browser. In Node, the language is English | adif (also the shared ADIF parser and validator), sota-alerts |
| `js/helpdialog.js` | the help dialog (a native `<dialog class="modal">` with Bootstrap's modal markup): `#btn-help` in the header, ? outside text fields (more keys per tool), Esc closes, focus returns | confirm, notfunk, adif, sota-alerts (netlog: own `help.js`, same button and key) |
| `js/time.js` | ids, "now", ISO UTC timestamps shown/typed in UTC or local time (the device's zone or a named zone through Intl, including the repeated or skipped hour at the DST change), `laterIso()` (a changed record's `updated`, always after the previous one: row caches compare it) | confirm, notfunk, netlog |
| `js/isodate.js` | ISO dates in text fields. `isoDateFromText()` is pure. `isoBindDateField()` (UI) binds a field and its calendar button. The button opens the browser's date picker through `showPicker()` on a hidden `<input type="date">` and takes only its value | adif, sota-alerts, netlog |
| `js/commententry.js` | operator comments in an entry form. The kind, the five categories and `isComment()` (stored values, pure). `commentStart()` ("!" at the start of a field, pure). `commentEntry()` (UI) handles the switch buttons (`aria-pressed`) and "!" in one or more start fields. It also handles the refusal while other input would be hidden, Backspace in an empty comment and the category chips. The tool passes in all texts and shows the refusals (see *Comment mode*) | confirm |
| `js/stickyhead.js` | `trackSiteHeaderHeight()`: keeps `--site-header-h` (height of `#site-header`) current so sticky table heads sit below the page header. Use with `.sticky-head` (see *Shared UI classes*) | confirm |
| `js/pdf.js` | minimal PDF writer for paper forms and printouts: `pdfCanvas(page)`, `pdfDocument(page, content, title)`, `pdfOpen(bytes, filename)`, `pdfRuns`/`pdfTextWidth`/`pdfWrap` (font and width of each character), Helvetica plus the embedded Arimo subset from `vendor/arimo/` (see *PDF writer*) | confirm, notfunk, netlog |
| `js/locmeta.js` | where a resolved location came from and how it was named (`LOC_ORIGINS`, …) | confirm, notfunk |
| `js/prefs.js` | `prefGet`/`prefSet`/`prefRemove`: per-browser settings in localStorage, errors swallowed | confirm, notfunk, netlog |
| `js/theme.js` | light/auto/dark theme (classic script, first in every page's `<head>`) | all tools |
| `js/callsearch.js` | callsign completion for an input (UI). Returns `{ hide }` | confirm, notfunk |
| `js/repeaterui.js` | repeater completion and description (UI) | confirm, notfunk |
| `js/basemap.js` | the offline base map of Vienna on Leaflet (districts, water, roads, Locator/UTM grids, layer control, `vienna-map.json`, no tiles). Each tool draws its pins on it | confirm, notfunk |
| `js/mapgrid.js` | the Maidenhead and UTM grid lines and labels for the map (pure) | confirm, notfunk |
| `js/locationui.js` | the "Standortsuche" panel (a Bootstrap collapse that `#btn-loc` toggles, and it needs the JS bundle) and the location index loader (UI). Its settings keep their `oe1ebg-confirm-*` keys | confirm, notfunk |
| `js/locfield.js` | location input field with lookup, chip and suggestions (UI) | confirm, notfunk |
| `js/panels.js` | panels that open in place (Bootstrap collapses): the focus goes to the first field, `openPanel()`/`closePanel()` also work while the panel still moves. `closeOnEscape()`: Esc in an open panel closes it and focuses its button (look: `.btn.disclosure`, see *Theme and CSS*). The page loads Bootstrap's JS bundle | confirm, notfunk, netlog, and sota-alerts (`closeOnEscape()` only) |
| `js/sources.js` | dataset/licence links, map links, version line. It is the only module with external URLs (links only, never fetched) | confirm, notfunk, netlog |
| `js/offline.js` | offline readiness of a page: registers the tool's `sw.js`, version, user-triggered updates (UI). `chipState()` is the one writer of a status chip's `ok`/`warn`/`err` class | confirm, notfunk, netlog |
| `js/sw-core.js` | service worker logic (cache-first, own caches only). A tool's `sw.js` sets `self.OE1EBG_SW` and imports it | confirm, notfunk, netlog |
| `js/sw-move.js` | move worker for installs from before `/tools/` (see below). The site build stages it as `/confirm/sw.js` and `/notfunk/sw.js` | old installs of confirm, notfunk |
| `css/tokens.css` | the colour and font tokens (light, dark), `box-sizing`, `[hidden]` | all tools, the manuals |
| `css/custom.css` | what Bootstrap lacks, for the tools with log forms and the list dialogs. It has info lines under fields, location search, offline map and pins, update bar, sticky column names, dense field labels and the 44 px touch size. Each rule carries a `needed by:` mark | confirm, notfunk, netlog, wavelog-import |
| `css/popover.css` | the look of the completion lists of `popover()` (`js/dom.js`): Bootstrap has no list under a field. Each rule carries a `needed by:` mark | confirm, notfunk, netlog, sota-alerts |
| `css/bootstrap-theme.css` | the OE1EBG theme layer for the vendored Bootstrap CSS. It sets Bootstrap's variables from the tokens (`--bs-primary` is the OE1EBG blue) and has reboot fixes. It also holds the shared look of `.btn`, `.btn-group`, the disclosure button (`.btn.disclosure`), option chips (`.btn-check`), `.badge.chip`, `.form-control`, `.table`, the `<dialog class="modal">` frame, and what the common header needs beyond Bootstrap | all tools |
| `data/` | build-time data, git-ignored (see below) | confirm, notfunk |
| `vendor/leaflet/` | Leaflet 1.9.4, unmodified (BSD-2) | confirm, sota-alerts |
| `vendor/bootstrap/` | Bootstrap 5.3.9 (MIT), pinned and unmodified except for the removed `sourceMappingURL` comment: `dist/css/bootstrap.min.css` and `dist/js/bootstrap.bundle.min.js` (with Popper). The UI base of every tool ("Theme and CSS"). A tool adds the JS bundle to its VENDOR block when it first uses a JS component (dropdown, collapse, offcanvas, toast). The precache and the single-file bundle take it from there | CSS: all tools. JS: confirm, notfunk, netlog, adif, sota-alerts |

## Data (`data/`, generated)

Built by the `oe1ebg/scripts/` data steps (`just build-confirm` runs them
all), published at `/shared/data/`:

| File | Script |
| --- | --- |
| `callsigns-oe.json` | `fetch_callsigns.py` |
| `repeaters-at.json` | `fetch_repeaters.py` |
| `vienna-locations.json` | `build_location_data.py` |
| `austria-areas.json` | `build_austria_areas.py` |
| `vienna-map.json` | `build_map_data.py` |

### Local corrections (`scripts/data/repeater-overrides.json`)

Wrong values of the ÖVSV repeater database are corrected by a committed,
reviewed override file. `fetch_repeaters.py` applies it after every build of
the list, from a fresh download or the cache (`scripts/data_overrides.py`,
generic over the record type). The output then states
`"source": "… + lokale Korrekturen"` and the number of corrected repeaters
in `"corrections"`. The Confirm and Notfunk source lists show it
("1 lokal korrigiert").

```json
{"overrides": [{
  "match": {"call": "OE1XUF", "band": "70cm"},
  "set": {"out": 438.3375, "in": 430.7375, "ctcss": 162.2, "ch": "RU667"},
  "reason": "What is wrong, who confirmed the correct value, what is assumed",
  "date": "2026-11-06"
}]}
```

To add an entry:

1. `match` must select exactly one repeater of `repeaters-at.json`: the
   callsign, plus `band` (or `out`) when the callsign has several entries.
   Strings compare case-insensitively.
2. `set` lists only the wrong fields, in the output format (MHz and Hz as units, and the
   fields `call`, `band`, `out`, `in`, `shift`, `ctcss`, `ch`, `cc`, `modes`,
   `status`, `site`, …). A corrected `in` or `out` recomputes `shift`
   unless `set` gives it.
3. `reason` says what is wrong, the source of the correct value, and what is
   assumed and still to be verified. `date` is the ISO date of the entry.
4. Run `just fetch-repeaters` and `node --test tests/repeater-overrides.test.mjs`,
   and report the error to the ÖVSV repeater database as well.

A malformed entry (unknown field, missing reason, non-ISO date) fails the
build. The build logs stale entries as `WARNING` at every build: an entry that
matches no repeater or several (not applied), and fields upstream already
has corrected (remove them, and remove the whole entry once all are). The
list may be empty. The example above was removed on 2026-11-22 after
upstream corrected OE1XUF.

Formats are documented in `../confirm/README.md`. Load them with
`loadDataFile('name.json')` and a string literal: the offline tools' build
scripts collect those literals to precache and inline exactly the files the
tool uses. Refreshed data needs a full rebuild (`just build`), because it is in
the precache hash and in the single files. `data.js` fetches
`../shared/data/<name>`, relative to the page, so it works for every tool published at `/tools/<tool>/`.

## Storage contract (`js/storage.js`)

Rules: [`local-storage-recovery`](../../openspec/specs/local-storage-recovery/spec.md), reasons in its [design](../../openspec/specs/local-storage-recovery/design.md). This
section has the API and how it keeps them.

`openToolStorage(schema, hooks)` resolves to a backend with `kind`
`'indexeddb'` or `'localstorage'`, or `null` when neither works. Both
backends have the same API: `getAll`, `getByEvent`, `get`, `tx(ops)`, `atomic(stores, fn)`.

| | IndexedDB | localStorage fallback |
| --- | --- | --- |
| `tx()` batch | one `readwrite` transaction, `durability: 'strict'`. It resolves after commit | all-or-nothing through an undo journal (below). It resolves after the last `setItem` |
| a failing write (record without its key, quota, …) | transaction aborted, **no change**, rejects with the original error (for example `DataError`, not `AbortError`) | checked before writing / old values restored, **no change**, rejects with the original error (`DataError`, `QuotaExceededError`) |
| writers in several tabs | serialised by IndexedDB | serialised by Web Locks (lock `<lsPrefix>write`, for example `oe1ebg-notfunk:v1:write`). **Without Web Locks, only within one page** (`crossTabLock: false`) |
| `atomic()` | one transaction. `fn` gets `get`, `getAll`, `getByEvent`, `getUnchanged`, `put`, `del`. Only await the reads it hands in | runs under the write lock. It buffers puts and writes them as one batch if `fn` succeeds |
| readers | isolated (snapshot per transaction) | not isolated: a reader in another tab can see a batch half-applied |
| tab dies mid-write | nothing committed | the journal is rolled back on the next open and before the next write |
| capacity | large, can be made persistent (`requestPersistence()`) | ~5 MB per origin. The journal needs room for the old values of a batch |

**What the storage can and cannot promise:** the spec
(“"Saved" means written”, “Known limit without locks”, “The storage is not
protected from others”). For users, see the root `README.md` ("Trust, storage and backups") and the
manuals. `crossTabLock` is `false` when Web Locks are missing.

**Undo journal** (fallback): a batch first stores the old value of every key
it touches in `<lsPrefix>#journal` (one `setItem`), then writes, then
removes the journal. A batch that fails is rolled back at once. A journal
left by a tab that died is rolled back (not replayed: the caller never got
"saved", and rolling back needs no extra room). With Web Locks a journal
found under the lock is always orphaned. A journal is **never
overwritten**. Without Web Locks, a journal of another tab may be live. However, a live
journal lasts milliseconds (a batch is synchronous). A journal is rolled back
first when this page wrote it (a rollback that failed), when it is older than
a minute, or when it is still unchanged after a short wait (`journalSettleMs`,
1.5 s, for example a tab that crashed and was reloaded at once). Only a journal that keeps
changing refuses the write with a `StorageBusyError` (exported, message
"Ein anderer Tab benutzt gerade den Speicher – bitte gleich noch einmal
versuchen"), and `recovery` on open is then `{ pending: true }`.
(Why the page id is not in sessionStorage: [design](../../openspec/specs/local-storage-recovery/design.md).)

**Compare-and-set:** inside `atomic()`, `getUnchanged(store, key,
expectedUpdated)` returns the stored record or throws a `ConflictError`
(exported, with `store`, `key`, `expected`, `actual`, `current`) when its
`updated` is no longer the one the caller read. `undefined` means "must
not exist yet". `null` matches a record without `updated`. The throw
aborts the whole call: nothing is written. `assertUnchanged(store, key,
record, expectedUpdated)` is the same check for a record already read.

**Opening** (`hooks`, all optional):
- `fallback: false`: never use localStorage. Without IndexedDB the result
  is `null` (Netlog, the callsign store and the place lists).
  The storage calls `onUnavailable(reason)` with the error whenever it does
  not use IndexedDB, with or without the fallback.
- `onBlocked({ oldVersion, newVersion })`: another tab still holds an
  older version open. The open **waits** (no switch to localStorage) and
  goes on by itself once that tab closes or reloads. The app tells the user.
- `onClosed({ reason })`: `'versionchange'` (a newer version in another tab
  wants to upgrade, and this connection closes so that it is not blocked) or
  `'closed'` (the browser closed it). Every later call rejects with a
  `StorageClosedError`. The page must reload.
- `openTimeout` (default 10 s, and 0 means wait forever): no answer at all from
  `indexedDB.open()` (not even "blocked") counts as unavailable and the
  fallback is used, with the reason in `fallbackReason`. A success that
  arrives later is closed at once (no leaked connection).
- A real error (IndexedDB refused, for example some `file://` setups) uses the
  fallback, with the reason in `fallbackReason`.

**Fallback records after a switch back to IndexedDB:** `fallbackData()`
reports what a session without IndexedDB left under the tool's prefix
(`{ total, pending, conflicts, unreadable, conflictsSeen, stores: { name:
count }, journal }` or `null`). `pending` is what a migration would resolve.
`conflicts` and `unreadable` (not JSON or without their key) are what it
would keep. `readFallback(store)` returns those records. `exportFallback()`
returns everything for a download (`{ stores, unreadable: [{ key, raw }] }`).
`dismissConflicts()` marks the current kept records as seen
(`conflictsSeen`, nothing is deleted).

`migrateFallback()` copies the records into IndexedDB, only on request. It
runs under the fallback's write lock and in one IndexedDB transaction. It
copies a record that IndexedDB lacks. It counts a structurally equal record
(key order does not matter) as identical. It sends a different record to the
schema's optional `merge(store, current, incoming)` (Notfunk: counters keep
the higher number). Otherwise it **keeps** the record: IndexedDB is not
overwritten and the record stays in localStorage, listed in `kept`.

Keys are not enough. The schema's optional `migration` declares `unique`
values per store and `parents`. The migration transaction checks them against
IndexedDB and the other migrated records. A record whose unique value is
taken (reason `duplicate`) or whose parent is neither in IndexedDB nor
migrated (`parent`, cascading) is kept too, never renumbered. Both checks run
to a fixpoint (a record dropped for its parent frees its number). Notfunk: a
message's (operation, prefix, seq) and (operation, number). Parents: revision
→ message, reply → message (`replyTo`), draft → edited/replied message
(`editingId`, `form.replyTo`), message/counter/station/draft → operation.
Confirm: a line's (event, seq). Parents: revision → line, draft → edited line
(`editingId`), line/snapshot/draft → event. `migration.fixup(api, migrated)`
then runs in the same transaction (in Notfunk, counters never go below a
migrated number, and in Confirm, `nextSeq` is above every migrated line).
`planFallbackMigration(schema, ls, current, all)` returns the plan without
running it. Only after the commit does the migration remove the copied,
merged and identical records from localStorage. The result is `{ copied,
merged, identical, kept: [{ store, key, reason }] }`. `storageui.js` offers
the migration in its own box after the page's banner (`.storage-note`, the
banner's own classes stay untouched), and shows kept records (conflicting or
unreadable) apart with "Als JSON sichern" and "Ausblenden". A failed
migration shows the error and offers to try again.

## Callsign store (`js/callsign-*.js`, issue #81)

Rules (lists side by side, order, merged answer, import formats and limits,
undo, delete, search, dialog, no backup): [`callsign-store`](../../openspec/specs/callsign-store/spec.md),
reasons in its [design](../../openspec/specs/callsign-store/design.md). The code:

- **Store** (`callsign-store.js`): one IndexedDB, `oe1ebg-callsigns`, shared by
  every tool on the origin, so its schema lives in this file only (bump
  `CALLSIGN_SCHEMA.version` and extend `upgrade()`, never rename). A *source*
  is one imported list. Its records keep `source`, `gen` and `base` (the
  callsign without prefix/suffix, `baseCall`). The bundled Austrian list
  (`callsigns-oe.json`) is the source `CALLSIGN_BUILTIN_ID` of kind `builtin`.
  Replace, undo and redo follow `generations.js` (`gen`, `prevGen`). The store keeps the ranks 1..n.
  `callsignSourceOrder()` breaks a tie by id.
- **Merged view** (`callsign-merge.js`, `buildCallsignDirectory()`):
  `lookup(call)`, `search(text)` and `callsigns()` are synchronous on an
  in-memory index built from the store. Rebuild it after a change.
- **Imports** (`callsign-import.js`): no format specification of PoLo exists.
  The rules follow its documentation and the published Hams-of-Note file.
  CSV: the header is optional (without it: call, name, QTH). It accepts
  `call`, `callsign` or `rufzeichen`, `name`, and `qth`, `ort`, `location`
  or `city` as column names, in any order and in upper or lower case.
  An unknown column is ignored.
- **One lookup for every tool** (`callsign-service.js`,
  `createCallsignService()`): loads the Austrian list, opens the store and
  builds the merged directory. It has no DOM code. Tools call `entry(call)` (merged,
  with the list to name when it is not the Austrian one), `search(text, n)`,
  `has`, `label` (for printouts) and `official(call)` (the Austrian list
  alone, with `enabled`). Lookups are synchronous. Before `init()`, they answer
  from what is loaded. `version()` and `onChange` tell a tool when to redraw
  rows. `watchFocus()` re-reads the lists when the window is looked at again,
  and only if they differ. Tools never import `lookupCall`, `suggestCalls` or
  `searchCallbook` themselves. `tests/callsign-lookups.test.mjs` fails when one
  does (or keeps the old `getBook` wiring). It also checks that Confirm,
  Notfunk and Netlog each have the service, the dialog and the focus refresh.
- **One dialog for every tool** (`callsignlists.js`, `createCallsignLists()`):
  a shared `<dialog>` that a tool opens from a button. It shows an aligned
  table, with one card per list on phones. Its test search is the search of the
  callsign field (`directory().search()`). It works on the tool's service. The
  tool reads the merged view through `directory()` and re-renders on
  `onChange`. Texts go through `tx()` (`i18n.js`, the tool passes `getLang`).
  Netlog opens it through `tools/netlog/js/callsignui.js` (section in "Backup
  and data"). Confirm and Notfunk open it from the foot of the page.
- No network code here. Names in these modules start with `callsign`/
  `CALLSIGN_` (single-file bundles share one scope).

## Named places (`js/places*.js`, `js/placelists.js`, issue #181)

Rules (own lists only on the device, file format, skipped lines, limits, undo,
delete, search, order in the field "Ort"): [`named-places`](../../openspec/specs/named-places/spec.md),
reasons in its [design](../../openspec/specs/named-places/design.md). **No place data is bundled or
committed**. Tests use invented places only (`tests/fixtures/places/`). The
code:

- **Store** (`places-store.js`): IndexedDB `oe1ebg-places` (v1: `lists`,
  `places` by list, `meta`), shared by every tool on the origin. It keeps one
  generation per import, the same rule as the callsign store (`generations.js`).
- **CSV** (`places.js`, `placesParseCsv()`, `placesToCsv()`): also accepts
  `name, type, address, lat/latitude, lon/lng/longitude, alias` as column
  names. Quoted cells follow RFC 4180. The limits are `PLACES_MAX_*`.
- **Lookup** (`places-service.js`, `createPlacesService()`): the current
  places of the lists that are not deleted, as an in-memory index.
  `search(text, n)` returns location results of `type: 'place'`
  (`placesResult()`). `resolve(text)` returns only an exact name or alias.
  `watchFocus()` re-reads after a change in another tab or tool.
- **Location field** (`locfield.js`): `createLocationField({ places })`
  merges the places into the dropdown (`placesMerge()`). The snapshot of a
  place keeps `address`, `placeType` and `list`. `describeLocation()` shows the
  address after the name. Without `places` nothing changes (Confirm does not
  pass it yet).
- **Dialog** (`placelists.js`, `createPlaceLists()`): the same classes and
  layout as the callsign lists' dialog, German only. Top-level names start with
  `places`/`PLACES_`/`placeLists`.

## Move to /tools/ (October 2026)

Until issue #30 (item 5) the tools were published at `/<tool>/` and this
directory at `/shared/`. nginx (`oe1ebg/nginx/default.conf`) redirects
those URLs (301) to `/tools/…`, keeping the query. That does not move an
installed PWA: browsers reject a redirected service-worker script, so an old
install would stay on its cached version without notice. Instead:

- `/confirm/sw.js` and `/notfunk/sw.js` are exempt from the redirect and
  serve `js/sw-move.js` (staged by the oe1ebg.at site's `scripts/stage_tools.py`). The old app
  finds it through its normal update check and only switches when the user
  clicks "Update". Then, online, its old address goes to the network and is
  redirected to the new app. Offline, the old app keeps working from its old
  cache, so a running net never loses its tool. IndexedDB and localStorage
  are per origin, so the data is already in the new app.
- The new apps use the cache prefixes `tools-confirm` / `tools-notfunk`, so
  they never delete the old `confirm-…` / `notfunk-…` caches.
- `js/offline.js` shows `#old-install` when this browser still has a
  registration for the old scope, and offers to remove it (unregister and
  delete the old caches).

After the transition period (about April 2027), remove `sw-move.js`, `MOVED`
in the site's `stage_tools.py`, the `location =` exemptions in its nginx config, `#old-install`
and `checkOldInstall()`. The redirects stay.

## Rules

- **Plain ES modules, no dependencies, no DOM.** This lets `oe1ebg/tests/`
  import them (`location-*.test.mjs`, `adif.test.mjs`, `adif-validate.test.mjs`, `geo.test.mjs`,
  `utm.test.mjs`, `callbook.test.mjs`, `repeaters.test.mjs`, `commententry.test.mjs`).
  The exceptions are `dom.js` and the UI modules marked above, which the node
  tests do not import. `commententry.js` is the exception to that: it touches
  the DOM only when `commentEntry()` is called, so the node tests and the
  tools' models import its pure part.
- **Bundler-compatible** (`scripts/single_file.py`): the single-file
  versions (`confirm-offline.html`, `notfunk-offline.html`, `netlog-offline.html`, `adif-editor.html`) concatenate these
  modules with the tool's own. Use only `import { … } from './x.js';` /
  `'../x.js'` (no `as`, no default exports), only `export function|const|let|class`,
  and keep top-level names unique across everything one tool loads.
- **No runtime network access** ([`network-policy`](../../openspec/specs/network-policy/spec.md),
  [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md)): `tests/confirm-offline.test.mjs`
  checks the shared modules for external URLs too.
- **Offline tools precache what they use.** `scripts/offline_tool.py` (run
  by `build_confirm.py`, `build_notfunk.py` and `build_netlog.py`) adds every shared module the tool imports, the
  files in its `<PREFIX>-VENDOR` block (styles, Bootstrap, Leaflet) and the
  `loadDataFile()` data files to `precache.js`. A shared file a tool loads
  some other way must be added there by hand. `sw-core.js` is the
  exception: it is part of the service worker, which the browser keeps
  and update-checks itself.
- **Service worker modes** (`js/sw-core.js`, what the user sees:
  [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md)). `precache.js` must be a valid
  manifest (`version` string, non-empty `files`). Anything else (404, syntax
  error, wrong shape) makes the worker's **install fail**, so a working
  installation and its cache are never replaced and a first install is
  reported as failed. Development without a build is explicit: `just
  dev-precache` writes the stub `{ dev: true }`. The worker answers the
  page's `version` message with `{ version, mode: 'production' | 'dev' |
  'broken', ready }` (`ready`: every precached file is in the cache). Chip
  (`js/offline.js`, `offlineStatus()`): `offline: lädt…`,
  `offline bereit ✓` (only with a complete cache), `offline nicht bereit`,
  `Entwicklungsmodus (nicht offline)`, `Offline-Einrichtung fehlgeschlagen`
  (`#st-offline` keeps the width of `offline bereit ✓` from the start, so the
  first visit's `offline: prüfe…` → `offline: lädt…` → `offline bereit ✓`
  never rewraps the header, so keep these texts that short).
  The spec describes the update bar, the button in the header and the texts
  for a failed update. The page offers the button only for a waiting worker
  beside an active one: on the first install WebKit may report the claiming worker as controller while it
  is still waiting.
- **Texts in another language** (`initOffline({ strings })`,
  `setOfflineText(strings)`): the chip, banner and button texts are the
  German `OFFLINE_TEXT_DE` unless a tool passes its own (any subset, and two of
  them are functions, `notDone(what)` and `anywayConfirm(discards)`).
  Netlog passes its language and switches with the page. Confirm and
  Notfunk pass nothing. Likewise `openStorageWithNotices(open, anchor,
  strings, hooks)` (`STORAGE_NOTICE_DE`). Whether the chip says "ready" is
  tracked as state, never by comparing its text.
- **Save hook** (`initOffline({ beforeReload })`, what the user sees:
  [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md), "No update or repair loses input"). Before an update or reload
  the page calls the tool's hook. The hook must resolve exactly `true` when
  nothing typed is at risk: it is safe in storage, there was nothing to save,
  or the unsaved part is already stored elsewhere and unchanged since (for
  example notfunk's held-back older draft). Anything else is failure: `false`,
  any other value (also `undefined`), a rejection, or a string, `{ message }`
  or `{ message, actions: [{ label, run }], discards }` (German, plain
  language about the actual risk). A string or an object says why and what the
  user can do. The banner shows the message, one button per action and,
  always, "Erneut versuchen" and "Trotzdem aktualisieren". `discards` is what
  that confirm dialog names as lost (default: the generic sentence). After an
  action's `run()` settles, the check runs again, and the update goes on by
  itself if the check now succeeds. An action reports failure by resolving
  `false`, a string or `{ message, text }` (the text is shown in a box to copy
  by hand), or by throwing. The banner then stays and says so. While a check or
  action runs, the buttons are `aria-disabled`. A request that arrives
  meanwhile (a controllerchange) is queued and handled right after. The banner
  is one stable element, updated in place (focus stays on the used button). The
  user never has to find a notice elsewhere on the page (it may be scrolled
  away, replaced, or never seen when another tab started the update). While the
  banner is up, the update button reads "Update wartet: Eingabe klären". The
  hook must not swallow a failure and return normally (show its own error
  too, but report it). It must wait for a write already in flight and report
  its outcome (confirm: `draftFlight`/`headerFlight`). It must still report
  unsaved input on a second call (the debounce timer is gone after the first
  failure). On failure, `offline.js` does **not** send `skipWaiting` or reload.
  This also holds for an update activated in another tab (where the banner
  adds that the page runs old code under the new worker and should be reloaded
  once the input is safe) and for a resumed page. The old worker, its cache,
  the page and the input stay. The banner `#update-problem` offers "Erneut
  versuchen" and, after a confirm dialog, "Trotzdem aktualisieren". This is
  the explicit way out, so that a permanently failing storage cannot block
  updates forever. It skips the hook for that one update only: its own
  controllerchange reloads directly, with no time window. The update button
  looks up the waiting worker when the action runs, and it just reloads if
  another tab already activated it. If no controllerchange follows
  `skipWaiting` within 5 s, the page reloads anyway (through the hook unless
  forced, reason: [design](../../openspec/specs/offline-bundle/design.md)). Leaving the page usually lets the new worker take
  over. Chromium may then drop that reload, so a controllerchange during a
  reload reloads once more. If the new worker still waits, the reloaded page
  offers the update again. Hooks are pure additions: they return their result,
  and their other save semantics are unchanged.
- **Cache repair** (`repair` message of `sw-core.js`). The rule is in
  [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md), "An incomplete copy is repaired". The
  [design](../../openspec/specs/offline-bundle/design.md) describes the residual risk. The worker fetches the server's
  `precache.js` with `cache: 'reload'`, and it must have the worker's version
  and file list. Missing files go into a staging cache first. Then the worker
  checks the manifest again and copies the files. It deletes the staging cache
  on every exit.
- **Development stub.** `just dev-precache` writes `{ dev: true }`. A dev
  worker never deletes caches. `scripts/build_site.py` (`just stage`, so
  also `just dist`) refuses to run while a `precache.js` is that stub.
- **Storage schemas belong to the tools.** `storage.js` is only the
  mechanism. A tool's database name, stores and migrations stay in the tool
  (for example `../confirm/js/db.js`). Never change one tool's schema from here.
- A change here affects every tool listed above: run `just test` and
  check each user.

## Comment mode (`js/commententry.js`, issue #350)

What Confirm does with it: spec [`confirm-comments`](../../openspec/specs/confirm-comments/spec.md).
`commentEntry(opts)` attaches its listeners when it is created and returns
`{ on(), set(on), back(), focusStart(), category(), setCategory(v) }`. The tool
keeps everything else: storage, automatic markers, rows, the draft.

- **Form.** `form` gets the class `comment-mode`. The tool's CSS hides the
  check-in fields and shows the comment fields from it. `buttons` are the
  switch buttons with `data-mode="checkin"` / `"comment"`. `set(false)`
  empties `text` and the category.
- **Texts.** `texts: { refuseComment, refuseCheckin, keepKind }`. The module
  has no user-facing text, so a tool can pass the texts of its language.
- **Refusals.** `refuse(message, input)`: `input` is the start field after a
  refused "!" (its other text stays, without the "!"), `null` after a
  refused switch button. An empty message clears a button refusal. The tool
  decides where the text is shown.
- **Callbacks.** `hasOtherInput()` (check-in input outside the start
  fields), `isEditing()` (a saved line keeps its kind), the optional
  `isTyped(input)` (a start field holds typed input, with a default of not blank.
  Notfunk passes one, because Ausgang puts the own post into Von), and the
  optional hooks `onSet(on)`, `onSwitch()` (after a switch by the user: save the
  draft) and `onCategory()`.
- **Categories** are optional (`categories: { box, name, labels }`). The
  stored values are always `COMMENT_CATEGORIES`, and `labels` only change the
  visible text.

## HTML & interop rules (all tools)

Interoperability matters most for the confirmation log (old phones and
tablets in the field, `file://` from a USB stick), but the rules hold for
every page in `tools/`. `tests/tools-html.test.mjs` checks what it can. CI
(job `validate`) also runs the Nu Html Checker on the built tool pages and
the single-file bundles and runs the browser smoke tests in `tests/e2e/`
(Chromium, Firefox, WebKit, two phones). Locally: `just vnu`, `just e2e`.

Rules for users of the tools (names, keyboard, focus, contrast, narrow
screens, touch, header, words, browsers): [`accessible-ui`](../../openspec/specs/accessible-ui/spec.md).
This section says how the markup and the CSS keep them.

**Browser floor:** Safari/iOS 15.4, Firefox 115 ESR, Chrome/Edge 109.
Anything newer needs a fallback or must degrade visibly but harmlessly.
`:has()` (Firefox 121) is allowed only as an enhancement, with an
`@supports not selector(:has(a))` fallback. `form.requestSubmit()` (Safari 16)
is allowed only through `submitForm()` from `dom.js`. Web Locks, the clipboard
API and service workers are missing on plain `http://` and `file://`.

- **Document:** `<!doctype html>`, `lang`, exactly one
  `<meta charset="utf-8">`, viewport, `<meta name="color-scheme" content="light dark">`,
  one `<h1>`, one `<main>`.
- **Theme and CSS:** `<script src="../shared/js/theme.js"></script>` first in
  `<head>`, then `../shared/vendor/bootstrap/bootstrap.min.css`,
  `../shared/css/tokens.css`, [`../shared/css/custom.css`],
  [`../shared/css/popover.css`], `../shared/css/bootstrap-theme.css`, then the tool's `style.css`
  (`tests/tools-html.test.mjs` checks the order). A tool that uses
  Bootstrap's JS components loads `../shared/vendor/bootstrap/bootstrap.bundle.min.js`
  after `bootstrap.min.css` (confirm, notfunk, netlog, adif, sota-alerts). No
  inline `<style>`, no `style=""`, no `on…=""` attributes. Colours only from
  the tokens: one light set, one `[data-theme="dark"]` override (theme.js
  always sets the attribute). The dark set, and any dark colour set of a
  tool, stands in `@media screen`: a page always prints in the light colours,
  and print styles set no token values. The single-file bundles inline these
  files through the tool's `…-VENDOR` block.
  **Bootstrap first.** Bootstrap 5.3 is the UI framework of all tools.
  Layout (grid, flex and spacing utilities), components (buttons, button
  groups, forms, tables, navs, dropdowns, modals, offcanvas, alerts,
  badges, toasts) and their look come from Bootstrap. The tools do not build their
  own versions. Custom CSS/JS is allowed only for what Bootstrap lacks
  (completion lists, Leaflet maps, ISO date/time fields, dense log tables
  where Bootstrap's spacing does not fit, forced-colours fixes) and says
  why in a comment. Our widget JS is replaced by Bootstrap's components
  where one fits. The application logic stays.
  **Offline, fully vendored:** every Bootstrap file a page uses lies in
  `vendor/bootstrap/`, pinned, unmodified (minified, no source-map
  comment) with its `LICENSE`. A relative URL in the tool's `…-VENDOR`
  block loads it, so the service worker precaches it and the
  single-file bundles inline it. No CDN, no Bootstrap Icons or web font
  from the internet. An icon set would also be vendored, with every
  `url()` inlined. `tests/bootstrap.test.mjs` checks that every `url()` in
  the vendored CSS is a `data:` URL and that no page names a remote
  Bootstrap. The served CSP allows `img-src 'self' data:` for the
  `data:` SVGs in Bootstrap's CSS (select arrow, check box, switch, close
  button), so those classes may be used.
  **No rules for bare elements:** no shared sheet styles a plain
  `<button>`, `<input>` or `<select>`. Every button has a Bootstrap class
  (`.btn` …, `.dropdown-item`, `.chip`), a text link that is a button is
  `.btn.btn-link.p-0`, and every text field or list is `.form-control` or
  `.form-select`. A control with a look of its own (a suggestion, a
  calendar day) gets its whole look from its own class. `custom.css` and
  `popover.css` hold only what Bootstrap lacks, and every rule group there is marked
  `/* needed by: tool, … */` (tool directory names) and says why.
  `tests/bootstrap.test.mjs` checks the buttons and that each named tool
  loads the file.
  **The Bootstrap base (#234):** every tool loads the vendored
  `vendor/bootstrap/bootstrap.min.css` first (after theme.js), then
  `tokens.css` and, where a tool needs them, `custom.css` and `popover.css`, then
  `css/bootstrap-theme.css`, then its `style.css`. Theme mapping and overrides go
  in the theme layer, never into the vendor directory. The layer sets
  Bootstrap's `--bs-*` variables from the tokens only. It uses no literal
  colours. theme.js sets Bootstrap's `data-bs-theme` together with
  `data-theme`, so its dark-mode component rules follow the theme. The OE1EBG
  blue is `--bs-primary` and its `-rgb`, `-text-emphasis`, `-bg-subtle` and
  `-border-subtle` variables. `--ok`, `--warn` and `--err` are the
  `-text-emphasis`, `-bg-subtle` and `-border-subtle` of success, warning and
  danger. The layer also holds the reusable look of the Bootstrap
  components the tools use (`.btn`, `.btn-primary`,
  `.btn-outline-secondary`, `.btn-sm`, `.btn-group` with `aria-pressed`
  buttons, `.badge.chip`, `.nav-link`, `.form-control`, `.form-select`,
  `.table`, `.card`, `.alert`, `.dropdown-menu` in the menus' layer 20). That
  look has one focus ring (a 2 px `--accent` outline, also in forced colours),
  control sizes and the 15 px of the fields. The touch rule (44 px targets) is
  in `custom.css`. Text on an `--accent` fill uses the token `--accent-contrast`.
  Bootstrap classes are added beside the existing hook classes and IDs,
  never instead of them. The `.bg-body*` utilities read Bootstrap's own
  rgb copies of its palette, not the tokens: use the components (a
  `.card` is raised) or a token instead.
  **Dialogs** are a native `<dialog class="modal">`, opened with
  `showModal()`, around Bootstrap's modal markup (`.modal-dialog` ›
  `.modal-content` › `.modal-header`, `.modal-body`, `.modal-footer`). The
  theme layer shows `dialog.modal[open]`. Why not Bootstrap's Modal JS:
  [design](../../openspec/specs/accessible-ui/design.md). `js/helpdialog.js` says more. The help dialog and the callsign and place list dialogs use
  this frame.
  **Option chips** (one of a few answers) are
  `<div class="radio-group" role="radiogroup">` of Bootstrap's toggle
  buttons: `<input type="radio" class="btn-check" id="…">` followed by
  `<label class="btn" for="…">`. To hide an option, hide both: the input
  alone would stay a Tab stop.
  **Status chips** are `.badge.rounded-pill.chip` (`.chip-btn` on a
  button). Their state class `ok`/`warn`/`err` is set only through
  `chipState()` / `setChip()` in `js/offline.js`, which keeps the other
  classes.
  **Banners** are Bootstrap alerts, `<div class="alert alert-…"
  role="alert|status">` (`alert` for errors, `status` for the rest). The
  kind `ok`/`warn`/`err` (`alert-success`/`-warning`/`-danger`, from the
  tokens) is set only through `alertState()` in `js/dom.js`, which keeps
  the other classes, and their buttons come from `alertButton()`. The
  shared storage notices (`js/storageui.js`) and the update-problem banner
  (`js/offline.js`) use them in every tool. Confirm's, Notfunk's
  and Netlog's own banners and the ADIF editor's messages and verdict use them too.
- **Content-Security-Policy:** [`network-policy`](../../openspec/specs/network-policy/spec.md). Editing an
  inline script (the load-failure banner of confirm, notfunk and netlog),
  adding one, or a new network host for the SOTA Alerts Map needs the policies
  changed in `deploy/nginx.conf.example` and `htaccess.example`.
  `tests/deploy-headers.test.mjs` fails and prints the hash until they are.
- **No HTML from data:** build DOM with `el()` / `fill()` (`dom.js`), never
  `innerHTML` with values from files, APIs, storage or user input. Leaflet
  `bindPopup`/`bindTooltip` get a DOM node or a function, never a string.
- **Controls:** everything clickable is a `<button type="button">` (or a
  link), with a name (`aria-label` when the text is a symbol). Toggles carry
  `aria-pressed`. Panel buttons carry `aria-expanded` + `aria-controls`
  (Bootstrap keeps them for a `data-bs-toggle="collapse"` or `"dropdown"`
  button. For a panel whose `hidden` the tool's own code sets, such as the
  ADIF editor's issue list, use `trackExpanded()`). A panel button gets the
  class `disclosure` for the shared look: a chevron from `aria-expanded` and the
  fill of a pressed switch when open, with no "▾" in its label. Its panel gets
  `closeOnEscape()` (`panels.js`). Every field has a `<label>` or `aria-label`.
  Decorative glyphs are `aria-hidden`. Status lines are `role="status"` /
  `aria-live` and only rewritten when their text changes.
- **Words for actions** (#108 C2, `AGENTS.md`, "UX and accessibility"):
  the same action has the same name in every tool, and a backup is never called
  an export. The table of the words is in [`accessible-ui`](../../openspec/specs/accessible-ui/spec.md), "The same
  words for the same actions". A symbol such as ✎ or ✕ gets the word as its
  name.
- **Common header** (#108, Bootstrap utilities, `.btn`, `.btn-group`,
  `.badge` in the markup, the rest in `css/bootstrap-theme.css`):
  `#site-header` holds, in this
  order, `#home-link` ("← Alle Tools"), the `h1.title`, links about the tool
  (`.hdr-link`: manual, single file, source), `.hdr-status` and `.hdr-controls` (clock,
  time zone, language, theme as `.toggle` groups, and `#btn-help` "? Hilfe"
  last). `.hdr-status` holds the status chips and the update button. It takes
  the room left and wraps inside itself, and a chip wraps its text rather than
  covering a neighbour. Help is always the last control, at the right of the first line.
  On a phone (below Bootstrap's md, 768 px) the first line keeps the way
  back, the manual, the clock and the help. `tests/e2e/header-layout.spec.mjs` checks the order, the place of the
  help, the ? key and that nothing overlaps.
- **Tables on phones:** a log table that would need sideways scrolling
  becomes cards below 640 px (Confirm's log, Notfunk's message book): the
  key fields and the row's buttons on the first line, the rest below, with
  the column name (`data-label`) where the value alone is unclear. Rows
  with `display` other than `table-row` lose their table semantics in
  WebKit, so such tables get explicit roles: `tableRoles()` once,
  `rowRoles()` for every row built (`dom.js`). The column heads stay in
  the accessibility tree, visually hidden.
- **Readable in a hurry, at any age** (the tools with log forms load
  `css/custom.css`): fields, buttons and option chips 15px, field labels
  12.5px, hints and info lines 13.5px, page text 15px. Nothing is smaller than 12px
  on screen. Under `@media (pointer: coarse)` every button, option chip
  and checkbox label is at least 44px high. Only inline links and the
  header's toggles and links stay compact (24 px or more). The header's
  buttons (Standort, help, update) keep 44 px. A bigger size where it
  matters is fine (confirm's callsign field, 24px).
- **Touch:** fields at 16px or more under `@media (pointer: coarse)` (iOS
  zooms into smaller ones), `enterkeyhint`, `autocorrect="off"` and
  `autocapitalize="characters"` on callsign/locator fields. An Enter that
  confirms an IME composition is not "save" (`isComposing()`).
- **Storage:** `localStorage` only through `prefs.js` (`storage.js` for
  data, `theme.js` for the theme). `localStorage` throws when storage is blocked.
- **Downloads:** send text with `;charset=utf-8` and `.adi` as
  `application/octet-stream` (Safari appends ".txt" to `text/plain`).
  Write ADI values as ASCII only (`adifAscii()`), as ADIF 3.1.8 requires. Write CSV for
  spreadsheets only through `js/csv.js` (see *CSV exports*).

## Shared UI classes and the PDF writer

Opt-in classes in `css/custom.css`. A tool adds the class,
and the rules are not repeated in its `style.css`.

- **`.table-wrap.sticky-head`**: on the wrapper around a table.
  Its `th` stay in view below the sticky page header (bold, opaque
  background, 2px rule). The wrapper clips (`overflow-x: clip`) instead of
  scrolling, because a scroll container would hold the sticky head. Therefore the
  columns must fit (browsers without `overflow: clip` keep the scrolling
  wrapper and a head that scrolls away). Call `trackSiteHeaderHeight()`
  (`js/stickyhead.js`) once at start. It sets `--site-header-h` on `:root`
  from `#site-header` and keeps it current on resize and header changes. In print
  rules set `.sticky-head th{ position:static; }`.
- **`table.row-marks` + `tr.row-editing`**: the row whose record
  is in the edit form gets a 2px warn frame, a warn-soft background, an
  inset 4px bar and a "✎ " before the first cell (alt text "wird
  bearbeitet: " for screen readers, German as all tools are). The tool
  toggles `.row-editing` on the `<tr>`. Layouts that restyle rows (Confirm's
  phone cards) override with a selector of equal or higher specificity.
- **`.call-input`**: capitals while typing, the placeholder in
  its own case. Put it on every callsign field.
- **`.over-suggestions`**: on the action row (Save, Discard …)
  under a field with an `.ac-pop` suggestion list. With a mouse the open list
  (z-index 30) lies over it, so the whole list stays readable. On touch
  screens and phones (`max-width: 640px`, `pointer: coarse`) the row is
  raised above the list (z-index 31, opaque), so a tap on Save never picks a
  suggestion that lies under it.

### PDF writer (`js/pdf.js`)

Paper forms and printouts as a PDF written without a library, in mm from
the top left of a page. A PDF prints the same everywhere. The browser's print
engine does not. Rules: "Characters on a printout" in
[`notfunk-print`](../../openspec/specs/notfunk-print/spec.md).

Text, character by character (`pdfRuns`):

- WinAnsi (Latin-1 and `€ ‚ ƒ „ … † ‡ ˆ ‰ Š ‹ Œ Ž ‘ ’ “ ” • – — ˜ ™ š › œ ž Ÿ`):
  the built-in Helvetica / Helvetica-Bold (`/F1`, `/F2`), widths from Adobe's
  AFM files. Text of only these characters gives the same operators as
  before #283, and its PDF has no font file.
- Latin Extended-A/B, Latin Extended Additional, `ə`, combining marks and
  General Punctuation (`č ć Ł ő ș ț …`): an embedded subset of Arimo
  (`/F3`, bold `/F4`), which has the widths of Helvetica. A PDF contains a
  weight only when a page uses it (Type0 / Identity-H, the TrueType file as
  ASCIIHex so the file stays ASCII, a ToUnicode map), about 125 KB each.
- Anything else (`日`, Greek, Cyrillic, emoji, control characters): its code
  in brackets, `[U+65E5]`, in Helvetica. Never a silent "?".
- The text is normalised to NFC first. The title is UTF-16.

The font is `vendor/arimo/arimo-pdf.js` (`PDF_ARIMO`: per weight the
TrueType file in base64, cmap, widths, metrics) with its licence
`vendor/arimo/LICENSE` (SIL OFL 1.1). Both are generated by
`scripts/build_pdf_font.py` (`just build-pdf-font`, needs the uv group
`pdf-font`) from a pinned upstream commit and committed. Do not edit them.
To print more scripts, add a range to `RANGES` there and regenerate. The
single-file bundles carry the licence (`vendor_licenses()` in
`scripts/single_file.py` takes the `LICENSE` beside each imported module
under a `vendor/` folder).

- `PDF_A4_LANDSCAPE` = `{ width: 297, height: 210 }`, `PDF_A4_PORTRAIT` =
  `{ width: 210, height: 297 }` (mm), `PDF_MM` (points per mm).
- `pdfCanvas(page)` → `{ ops, line(x1, y1, x2, y2, { width, gray, dash }),
  rect(x, y, w, h, { width, gray, dash }), circle(cx, cy, r, { width, gray,
  solid }), fill(x, y, w, h, gray), text(str, x, y, { size, bold, gray, align }) }`
  (`y` of text is the baseline, and `align` is left, center or right).
- `pdfDocument(page, content, title)` → `Uint8Array` of a PDF. `content` is
  `canvas.ops.join('\n')` (one page) or an array of such strings (one page
  each, and `/Pages` `/Kids` and `/Count` and the xref follow).
- `pdfWrap(text, widthMm, sizePt, bold = false)` → array of lines. It breaks
  at spaces, keeps `\n` (and `\r\n`, and an empty line stays one), breaks a
  word wider than the line hard by characters, and uses `pdfTextWidth`.
- `pdfOpen(bytes, filename)` (UI): opens the PDF in a new tab, downloads it
  where the tab is blocked.
- `pdfRuns(text, bold)` → `[{ font: 'helv' | 'arimo', hex, units }]`: how
  the text prints, as runs of one font, with their widths (1/1000 em). It is the
  one place that decides it.
- `pdfTextWidth(text, sizePt, bold)` → mm (from `pdfRuns`). `pdfNum(n)`.

Used by Confirm's Leerformular and log (`confirm/js/paperpdf.js`,
`confirm/js/logpdf.js`), Notfunk's forms (`notfunk/js/paperpdf.js`,
portrait: the empty and the filled one, several pages for a long text) and
book (`notfunk/js/bookpdf.js`, landscape, several pages), and Netlog's log,
roster and statistics PDFs (`netlog/js/netpdf.js`, `netlog/js/statspdf.js`).
Tests: `tests/pdf.test.mjs`; the tools' PDF tests read the text back with
`tests/pdf-text.mjs`. The single-file
bundler and the precache lists pick up the module through its import. Its
top-level names all start with `pdf`/`PDF_`.

## CSV exports (`js/csv.js`, issue #12)

Rules (which cells get a `'`, numbers, quoting, which files, what the tools
say): [`csv-export`](../../openspec/specs/csv-export/spec.md), reasons in its
[design](../../openspec/specs/csv-export/design.md). Every CSV for spreadsheets builds its cells with
`csvSafeCell()` / `csvSafeRows()`. There is no other CSV escaper. Each writer
keeps its separator, BOM and line ends. Writers take an optional `stats` object
(`stats.guarded`, the number of cells that got a `'`). Confirm (`#export-msg`),
Notfunk (the book's status line) and the ADIF editor (the warnings box) show it.

API: `csvIsFormula(text)` → would a spreadsheet run it.
`csvGuard(text)` → the text with `'` when needed. `csvSafeCell(value,
sep, stats)` → one guarded, quoted cell. `csvSafeRows(rows, sep, stats)`
→ rows (arrays) joined by `sep` and CR LF, without BOM or final line
break. Tests: `tests/csv-export.test.mjs`.
