# Bestätigungsverkehr: offline confirmation-traffic log

A browser-based logbook for nets where stations only check in: confirmation
traffic after a broadcast ("Bestätigungsverkehr nach Rundspruch"), RST
rounds, and structured surveys like the Zivilschutz-Probealarm (location
and PLZ; siren audibility as a school grade 1–5 for each of inside with
windows closed / inside with windows open / outside; AT-Alert received;
and if not, the phone platform and its major version). It is served
at `https://oe1ebg.at/tools/confirm/` (until October 2026 at `/confirm/`,
now redirected; see "Move to /tools/" in `../shared/README.md`), and the source is in `tools/confirm/`.

`scripts/build_site.py` copies `tools/confirm/` into the bundle
(`site/tools/confirm/`) at build time, leaving out the Markdown files.

## Specifications

What Confirm does is in the specs. This README has how it is made: the
data, the build, the stored formats and the code. When the two disagree,
the spec wins.

| Spec | What |
| --- | --- |
| [`confirm-logs`](../../openspec/specs/confirm-logs/spec.md) | list of logs, new logs, templates, the Betrieb with repeater search and signalling |
| [`confirm-entry`](../../openspec/specs/confirm-entry/spec.md) ([decisions](../../openspec/specs/confirm-entry/design.md)) | the check-in form, keys, times, numbers, callsign lists, repeater of a line, the log view |
| [`confirm-comments`](../../openspec/specs/confirm-comments/spec.md) ([decisions](../../openspec/specs/confirm-comments/design.md)) | comments of the operator, automatic markers |
| [`confirm-persistence`](../../openspec/specs/confirm-persistence/spec.md) ([decisions](../../openspec/specs/confirm-persistence/design.md)) | save, draft, tabs, backup and restore |
| [`confirm-export`](../../openspec/specs/confirm-export/spec.md) ([decisions](../../openspec/specs/confirm-export/design.md)) | CSV, ADIF, KML, summary |
| [`confirm-print`](../../openspec/specs/confirm-print/spec.md) ([decisions](../../openspec/specs/confirm-print/design.md)) | printed log, Leerformular |
| [`location-lookup`](../../openspec/specs/location-lookup/spec.md) ([decisions](../../openspec/specs/location-lookup/design.md)) | the offline search for places (also Notfunk) |
| [`confirm-location`](../../openspec/specs/confirm-location/spec.md) ([decisions](../../openspec/specs/confirm-location/design.md)) | the place of a check-in |
| [`confirm-map`](../../openspec/specs/confirm-map/spec.md) ([decisions](../../openspec/specs/confirm-map/design.md)) | the offline map |
| [`confirm-panels`](../../openspec/specs/confirm-panels/spec.md), [`confirm-menus`](../../openspec/specs/confirm-menus/spec.md), [`confirm-log-cards`](../../openspec/specs/confirm-log-cards/spec.md), [`location-search-panel`](../../openspec/specs/location-search-panel/spec.md), [`date-time-format`](../../openspec/specs/date-time-format/spec.md) | panels, menus, cards on a phone, dates and times |

## Hard requirements

1. **100% offline.** The tool is meant for disasters and large emergencies,
   so once it is loaded or installed it must keep working with no network
   for any length of time. While it runs it makes no network requests at
   all: no CDN, no web fonts, no APIs, no map tiles. All data is produced at
   build time and served from the same origin. `tests/confirm-offline.test.mjs`
   enforces this by checking that no external URL appears in the shipped
   sources.
2. **No work is ever lost.** See [Persistence](#persistence).
3. **It works like a logbook.** See the specs [`confirm-logs`](../../openspec/specs/confirm-logs/spec.md) and
   [`confirm-entry`](../../openspec/specs/confirm-entry/spec.md).

## Time

- **Storage.** Every line stores `ts`, an ISO 8601 UTC timestamp with
  milliseconds (`2026-10-04T19:42:07.123Z`). The display mode never changes
  what is stored; the mode is in `localStorage` (`oe1ebg-confirm-time-mode`).
  The helpers are in `../shared/js/time.js`.
- Display, typed times and the zone: spec [`confirm-entry`](../../openspec/specs/confirm-entry/spec.md); formats on
  the screen: [`date-time-format`](../../openspec/specs/date-time-format/spec.md); times in files: [`confirm-export`](../../openspec/specs/confirm-export/spec.md).

## How it is used offline

- **Installable app.** `sw.js` (the logic is shared:
  `tools/shared/js/sw-core.js`) caches every shipped file when it installs,
  using the list in `precache.js`, which `scripts/build_confirm.py` generates
  together with a content-hash version. After that, every request is
  answered from the cache first. A new deploy is downloaded in the
  background, but it only takes over when the user clicks
  **"Jetzt verwenden"** in the bar "Neue Version bereit" (or, after
  "Später", **"Neue Version verwenden"** in the header), so the app never
  changes in the middle of a net.
  The update path was tested: the data and the half-typed draft survive it.
  The page looks for a new version on load, when it comes back online, when
  it comes back to the foreground (an installed app resumes without a
  reload; at most once a minute) and hourly while it stays open. The
  update activates for every open tab and window of the tool at once and
  deletes the old cache, so all of them reload, not only the one where
  Update was clicked (each saves its draft and header first).
- **App identity** (#28). `manifest.webmanifest` deliberately has no `id`.
  A relative `id` is resolved against the *origin* of `start_url`, not the
  manifest's directory, so `"id": "./"` gave Confirm and Notfunk the same
  identity (`https://host/`) on one origin; Chrome/Edge treat one identity as
  one app, so only one of the two could be installed (the second install
  would open or replace the first). Without `id` the identity is the resolved
  `start_url` (`https://host/<prefix>/tools/confirm/`): distinct per tool,
  following any URL prefix, nothing hard-coded. Trade-off: MDN recommends an
  explicit `id`, but any explicit origin-relative one (`/tools/confirm/`)
  would hard-code the prefix and break the self-contained-bundle rule. So
  **`start_url` must stay `"./"`: changing it silently changes the app
  identity** (pinned in `tests/pwa-manifest.test.mjs`).
  `tests/e2e/pwa-identity.spec.mjs` checks the browser-resolved `id`,
  `start_url`, `scope` and installability errors under several prefixes
  (Chromium only; no install flow, `PWA.install` is unavailable headless).
  *Existing installs* (identity `https://host/`): manifests are precached, so
  the new one is seen only after the service worker update. An installed app
  may then keep its old stored identity (browsers do not necessarily update
  it from a changed manifest) or the browser may offer a separate install;
  this differs by browser and is **not verified**, only Chromium was checked
  and only the resolved values. The logbook does not depend on it: storage
  (IndexedDB/localStorage) is keyed by origin, not by app identity. Checked
  once in a Chromium persistent profile: data created under the old manifest
  was still there after swapping the manifest and applying the service
  worker update; that does not show that every uninstall keeps data. If a
  duplicate or stale app shows up: first export and keep JSON backups of
  **both** tools; when removing the old app, leave any "delete data / site
  data" option (Chrome: "Also delete data from Chrome") unchecked. Data
  stays only if the same browser profile and the origin's storage are kept.
- **Version in the footer.** It reads `commit abc1234 · data 1a2b3c4d5e6f`,
  in a build of a release tag `v0.7.0 · commit abc1234 · data 1a2b3c4d5e6f`.
  The release is `TOOLS_VERSION` (CI: the tag; Justfile: `git describe`)
  when that is a version tag (`release_tag()` in `scripts/offline_tool.py`),
  so previews (`main`, `pr-123`) and local builds between tags show none.
  The commit is the git short SHA the build came from, linked to the commit
  on GitHub (no link for local `dev` builds). CI passes it as the Docker
  build arg `GIT_SHA`; `just build-confirm` uses `git rev-parse --short
  HEAD`. `data` is the content hash, which is still the service worker's
  cache version, because the weekly and monthly data refreshes change the
  shipped files without a new commit. The commit is written to a separate
  generated `build-info.js` (the release too). That file is precached but not hashed and not
  in `precache.js`. Otherwise every oe1ebg commit, even one that doesn't
  touch this tool, would change `precache.js` and offer a pointless update
  that downloads ~5 MB of data again. So the footer shows the commit the
  installed version was built from. `confirm-offline.html` has the same
  information inlined.
- **Single file for a USB stick.** `confirm-offline.html` is generated by the
  same script and has all modules, all data and the licence texts of the
  inlined third-party code (the `LICENSE` files of Leaflet and Bootstrap, in the footer) inlined
  (about 7 MB; the test checks the size stated in the footer). It needs no
  connection at all; links that can't resolve from `file://` (back to the
  site, data-sources page, download link) are hidden there. It is
  not precached by the service worker, because it would only duplicate the
  data; it is a download. Copy it to a
  USB stick or laptop and open it by double-clicking it (`file://`). Service
  workers and ES module scripts don't work on `file://`, which is why this
  bundle exists. Note that data entered in the bundle lives in the storage
  of the `file://` origin, separate from the copy on oe1ebg.at. Use the JSON
  backup to move logs between the two.

## Persistence

What the operator can rely on (saved, draft, copies, tabs, backup and
restore, limits) is in the spec [`confirm-persistence`](../../openspec/specs/confirm-persistence/spec.md), the reasons in its
[decisions](../../openspec/specs/confirm-persistence/design.md); the keys and the stable
layout of the form are in [`confirm-entry`](../../openspec/specs/confirm-entry/spec.md). How it is made:

- **Storage.** IndexedDB `oe1ebg-confirm`, stores `events`, `entries`,
  `revisions`, `drafts`, `snapshots` and `stations` (last known location per
  callsign, since schema v2). Without IndexedDB, localStorage is used.
- **Saving.** A line is written in one transaction with
  `durability: "strict"`. The line number is taken from the stored log
  inside the write transaction.
- **Header snapshot per line.** Each line stores a copy of the header fields
  (`snap`), so a change of operator or repeater never rewrites older lines.
- **Edits.** The replaced version goes into `revisions`; a deletion sets
  `deleted` on the line or the log.
- **Drafts** are debounced by 300 ms and flushed on
  `visibilitychange`/`pagehide`.
- **Fallback.** Without Web Locks (plain `http://` is not a secure context)
  two tabs are not serialised; the per-event single-writer lock of the app
  relies on the same API. `offerFallbackMigration()` offers to copy fallback
  records into IndexedDB. Details: `../shared/README.md`, "Storage contract".
- **Several tabs.** The Web Locks API gives one writer per event; a
  `BroadcastChannel` keeps the read-only tab's view current.
- **Persistent storage.** `navigator.storage.persist()` is requested.
- **Origin trust.** Storage is per origin, not per directory: same-origin
  scripts can read it. See the root `README.md`, "Trust, storage and
  backups".
- **Schema versions.** The IndexedDB schema is versioned. Add a migration
  branch in `openIdb()` and never drop stores.
- **Backups** are in `js/backup.js` (pure and node-tested): `validateBackup()`
  first, then `planBackupImport()` writes in ONE storage transaction.
- **Resource limits (issue #15).** An import is refused as a whole, before
  anything is read into the page or written, with a German message: a file
  over 50 MB (`BACKUP_MAX_BYTES`, ~10x a 5000-line log with all versions),
  more than 200000 lines and versions together (`BACKUP_MAX_RECORDS`).
  Texts of a line (note, comment) have no limit of their own, so a backup
  the tool itself writes should be restorable: an export beyond these
  limits is written in **parts** (`backupTexts()`, `tools/shared/js/backup-parts.js`;
  each part below 40 MB / 80000 records, named `..._teil-N-von-M.json`, a
  valid backup file with an extra `part: { set, n, of }`; the log's own record
  is repeated in every part, lines and versions are divided in order). The
  import (`<input multiple>`) takes the parts together: `groupParts()` checks
  the set is complete (a missing, doubled or lone part writes nothing),
  `combineBackupParts()` puts the items of the same log together, and the
  result goes through the usual `validateBackup(..., { combined: true })` and
  ONE atomic `planBackupImport()` write, ids, revisions and counters as
  exported. The limits apply per file; a backup within them is one file as
  before. The import transaction stays atomic as before. Limits: the set is bounded too (12 parts, 480 MB, 1000000 records in total; the per-part limits are chosen so that every split the export makes is within the set limits: 12 x 80000 <= 1000000, 12 x 40 MB = 480 MB; the import refuses a larger set with a German message and nothing written, and the EXPORT refuses it before anything is downloaded, "zu groß für eine einzige Sicherung", pointing to the individual logs; never a partial set); a string longer than 1 Mi characters (a note, comment or Inhalt, also inside a revision) is cut out of its record for a split export and written as numbered chunks (`chunks: [{ kind, rid, path, n, of, data }]` at the top of the parts, `chunkRecord()` / `applyChunks()` in backup-parts.js) that `combineBackupParts()` puts back before the normal validation and atomic write, so a single huge text no longer has to fit one file (chunks count against the 12 parts / 480 MB / 1000000 records; a missing, doubled, inconsistent, orphaned or tampered chunk - wrong kind, a path with __proto__/constructor, a target that is not the empty placeholder - refuses the whole set with a German message "nichts importiert"); what still cannot be split - a record that stays beyond the per-file limit with no single string over 1 Mi characters (e.g. very many large fields) - is refused before anything is downloaded; an older app version may import a lone part as a partial backup and ignores `chunks` (long texts then stay empty), and a part may hold only chunks (no records); parts import only into the same tool; a blocked automatic multi-download is reported as "N files started, check that all arrived" and no export / backup time is recorded for parts. Test:
  `tests/backup-parts.test.mjs`.

## Operator comments and log markers (issue #32)

What a comment is, how it is entered, when a marker is written and which
export has comments: spec [`confirm-comments`](../../openspec/specs/confirm-comments/spec.md), reasons in its
[decisions](../../openspec/specs/confirm-comments/design.md).

- **Data model.** Comments live in the `entries` store: `{ id, eventId,
  kind: 'comment', ts, text, category, auto, snap, created, updated,
  deleted }`. `kind` is only set on comments; a comment has no `call` and no
  `seq`. `category` is one of `COMMENT_CATEGORIES` (`js/model.js`) or empty.
  `auto` is `'operator'` or `'repeater'` for automatic markers, otherwise
  `null`.
- **Counting.** `liveCheckins()` in `js/model.js` is the check-in list;
  `checkinNumbers()`, `previousCheckins()`, `stats()` and `stationsForMap()`
  all use it.
- **Markers.** The decision is the pure function `headerChangeMarkers(base,
  next, hasEntries)` in `js/model.js`; `flushMarkers()` in `js/app.js` calls
  it on the header's `change` event, before a save, before an export and when
  the log is left.
- **Operators line** of the summary: `operatorShifts()`, runs of the same
  `snap.operator` over all lines.

## Export

Formats, columns, ADIF fields and the summary: spec [`confirm-export`](../../openspec/specs/confirm-export/spec.md),
reasons in its [decisions](../../openspec/specs/confirm-export/design.md). The printed log and
the Leerformular: spec [`confirm-print`](../../openspec/specs/confirm-print/spec.md), [decisions](../../openspec/specs/confirm-print/design.md).

- `js/export.js` has `toCSV()`, `toADIF()`, `toKML()`, `toSummary()` and
  `adifIssues()`. Spreadsheet-safe cells: `../shared/js/csv.js`, policy in
  `../shared/README.md`, "CSV exports".
- KML uses the set of the map view (`stationsForMap()` in `js/mapdata.js`)
  and the media type `application/vnd.google-earth.kml+xml`.
- `js/logpdf.js` (`logPdf(event, entries, { mode, now, callbook, utmDigits })`)
  and `js/paperpdf.js` lay out the PDFs and write them with the shared writer
  `../shared/js/pdf.js` (no library: lines and text in the PDF's built-in
  Helvetica, WinAnsi text).

## Callsign list

`scripts/fetch_callsigns.py` (`just fetch-callsigns`, part of `build-confirm`)
builds `tools/shared/data/callsigns-oe.json` at build time. It is about
7,200 OE calls, 320 KiB.

- **Source.** The Fernmeldebüro's *Rufzeichenliste österreichischer
  Amateurfunkstellen* (§ 150 TKG 2021), a roughly 260-page PDF. Its link is
  taken from `https://www.fb.gv.at/Funk/amateurfunkdienst.html`, because the
  file name changes with every edition ("…_Stand_100926.pdf"). The list is
  republished roughly monthly.
- **Search for alternatives (2026-10-04).** There is no machine-readable
  version and no maintained git mirror. `apachler/aprscaching` parses the
  same PDF but keeps only the callsigns; OE3SPR's "OE Ham Calls" blog posts
  monthly diffs with no repo behind them; the rest is outdated.
- **Parsing.** `pdfplumber` table extraction takes about 15 s. The PDF and
  its parsed form are cached in `.cache/callsigns/` (7-day max age;
  `CALLSIGNS_FORCE_REFRESH=1` bypasses the cache, and a failed refresh falls
  back to the cached PDF). The build fails if fewer than 1,000 calls are
  parsed, because that means the PDF layout has changed.
- **Published data.** Callsign, name and location (Standort) only, with no
  street addresses and no licence class. Holders who opted out of
  publication (`*-*-*`) stay in the list as a callsign without details, so
  "not in the list" really means "not a licensed OE station on that date".
- **In the tool.** What the operator sees: spec [`confirm-entry`](../../openspec/specs/confirm-entry/spec.md) (name,
  warning, suggestions) and [`confirm-location`](../../openspec/specs/confirm-location/spec.md) (place of the licence).
  The lookup is the shared callsign service
  (`tools/shared/js/callsign-service.js`, see `tools/shared/README.md`,
  "Callsign store"; issue #81), the dropdown `shared/js/callsearch.js`:
  - **Short forms:** `1ABC` finds OE1ABC first, then OE<other digit>ABC;
    `ABC` finds OE<any digit>ABC, then calls whose suffix starts with ABC.
    `OE1A?` / `?ABC` patterns work too.
  - Then calls one edit away (substitution, insertion, deletion or swapped
    letters), names, places and notes, from the Austrian list and the user's
    own lists. A complete call that a list has needs no suggestion.
  - Name and location come from the first list in their order that has one.
    The log rows and the printed log use the merged name and location, so
    names from own lists can appear on paper.
  - The lists are read again when the window is looked at again. Older app
    versions show no label for the origin `list`.

## Repeater list (all of Austria)

`scripts/fetch_repeaters.py` (`just fetch-repeaters`, part of
`build-confirm`) builds `tools/shared/data/repeaters-at.json` (about 230
voice repeaters, 54 KiB) from the **ÖVSV repeater database**
(<https://repeater.oevsv.at>, code at <https://github.com/oevsv/repeater-db>).

- **API.** PostgREST, with an OpenAPI description at `/api/`.
  - `/trx` lists every transceiver: frequencies, modes, CTCSS, status,
    channel, site name.
  - `/site` lists sites with WGS84 coordinates, locator and altitude.
  - `/trx_list`, `/trx_type` and `/site_type` are joined views, but only of
    active entries.
  - We join `/trx` and `/site` ourselves and keep `type_of_station =
    repeater_voice` with status active, planned or inactive. Historic and
    obsolete entries are dropped.
- **Field meaning.** `frequency_tx` is the repeater's output (what you
  listen on), `frequency_rx` its input (what you transmit on), so
  shift = rx − tx. `ctcss_rx` is the tone the repeater needs.
- **Caching.** Cached in `.cache/repeaters/` for 7 days
  (`REPEATERS_FORCE_REFRESH=1` forces a refresh). If the API is down and
  there is no cache, the build continues **without** a repeater list: the
  header fields can still be filled in by hand, and the UI says so.
- **Local corrections.** Wrong upstream values are patched by
  `scripts/data/repeater-overrides.json`, cached or fresh (see
  `tools/shared/README.md`, “Local corrections”).
- **In the tool.** Search, take-over, the repeater of a line and the fields
  for connection and signalling: specs [`confirm-logs`](../../openspec/specs/confirm-logs/spec.md) and
  [`confirm-entry`](../../openspec/specs/confirm-entry/spec.md); the exported fields: [`confirm-export`](../../openspec/specs/confirm-export/spec.md).
  - Search terms: callsign (`OE1XUU`, `xuu`), site or town (`Kahlenberg`),
    frequency (`438.95`, or `145` for the whole MHz), band (`2m`, `70cm`) and
    mode (`DMR`), in any combination.
  - A repeater of its own is in the line's header snapshot: callsign, output
    frequency, shift, CTCSS and colour code (`REPEATER_KEYS`,
    `repeaterOverride: true`).
  - `SIGNALLING` in `js/model.js` has the fields for each mode
    (`repeaterTone` is the CTCSS tone, the old name kept for existing data).
    All of them are in every line's snapshot; `signallingText()` only uses
    the ones of the line's mode. `adifModeText()` gives the ADIF
    `MODE`/`SUBMODE` of a mode.

## Location lookup (offline): Vienna addresses, Austria-wide PLZ and Bezirke

What a query gives, the levels of confidence and their limits: spec
[`location-lookup`](../../openspec/specs/location-lookup/spec.md), reasons in its [decisions](../../openspec/specs/location-lookup/design.md). It is
shared with Notfunk. The panel **📍 Standort**: spec [`location-search-panel`](../../openspec/specs/location-search-panel/spec.md).
What Confirm does with the answer: spec [`confirm-location`](../../openspec/specs/confirm-location/spec.md).

The links to Google Maps and OpenStreetMap are built by `mapLinkUrls()` in
`tools/shared/js/sources.js`, with a zoom by result type (`mapLinkZoom()`);
they are hidden by CSS (`html.offline .online-only`) as soon as the `offline`
event fires.

### Data (build time, `scripts/build_location_data.py`, `just build-location`)

| Source | What | Licence |
|---|---|---|
| Stadt Wien WFS `ogdwien:ADRESSENOGD` ("Adressen Standorte Wien") | ~292k address points, fetched district by district directly in WGS84, deduplicated to ~181k addresses on ~7,700 streets | CC BY 4.0 |
| Stadt Wien WFS `ogdwien:GEONAMENOGD` ("GIP.at Namen (Punkt) Wien") | ~4,750 official and common names for orientation (Flurnamen, Kleingärten, Gemeindebauten, parks, U-Bahn stations, cemeteries, Katastralgemeinden, …) with `ALIAS1–3`; ~1,500 merge into an OSM place of the same name | CC BY 4.0 |
| Stadt Wien WFS `ogdwien:HALTESTELLEWLOGD` (Wiener Linien Haltestellen) | ~1,800 stops; the ~600 not named exactly like a street are kept ("Schottentor", "Zentralfriedhof 2.Tor", "Praterstern/Lassallestraße") | CC BY 4.0 |
| OpenStreetMap via Overpass | ~6,500 named landmarks inside Vienna (places, peaks, stations, hospitals, parks, malls, …) with `loc_name` (colloquial) and `old_name` (former) names; **~5,800 places around Vienna** (about 25 km beyond the boundary: towns, villages, localities, the airport, hospitals, fire stations, police, monasteries, stations, peaks, malls) | ODbL |
| `oe1ebg/location-aliases.toml` | district names, landmarks missing from OSM (VIC/UNO City), shorthand (DI, Steffl, Hbf), street families ("Gürtel", "Ring", "Kai", "Lände"), street names found in almost every Austrian municipality ("Hauptstraße", "Bahnhofstraße") | (own) |

- **Address data.** Cached in `.cache/vienna-location/` for 30 days
  (`VIENNA_LOCATION_FORCE_REFRESH=1` forces a refresh; a failed refresh
  falls back to the cache).
- **GIP names and stops** are fetched like the addresses (same server,
  same cache and refresh rules) on every build.
- **OSM landmarks are a committed snapshot** (`oe1ebg/location-pois.json`,
  one place per line; sections `places` for Vienna and `umland` for the
  surroundings, ~870 KB). Overpass is often overloaded: during development
  both mirrors returned 504s. CI builds also have no persistent cache, so
  the regular build never contacts Overpass. To update the landmarks, run
  `just refresh-pois` and commit the result.
- **Merging.** Places from GIP and the stops join an OSM place with the
  same name or alias within 400 m (names and sources merged, e.g.
  `osm+gip`); everything else is its own place. Each place keeps its
  sources and whether it is outside Vienna.
- **Output.** `tools/shared/data/vienna-locations.json` (schema 2) is
  5.4 MB raw and 1.35 MB with gzip (~16,000 places, ~29,000 search keys);
  `confirm-offline.html` is 7.0 MB (1.8 MB gzip). Still far below the
  sql.js switch criterion. nginx now gzips JSON, JS and CSS. The data is columnar:
  street table plus per-address arrays, with integer coordinates in units of
  1e-5°. The file also records source, retrieval time and attribution
  metadata.

### Runtime (`tools/shared/js/location/`, pure ES modules, unit-tested)

The lookup engine is shared with other tools (`tools/shared/`, published at
`/tools/shared/`); Maidenhead and distance live one level up.

- `../maidenhead.js`: locator ↔ WGS84 for any even length up to 20
  characters (`JN88EE05UO43UF06QD23`: digit and letter pairs alternate after
  the field); a locator is treated as an area (bounds plus centre). The ADIF
  export keeps 12 (`GRIDSQUARE` + `GRIDSQUARE_EXT`); a longer one also goes
  complete into `APP_OE1EBG_LOCATOR` / `APP_OE1EBG_MY_LOCATOR`.
- `../utm.js`: WGS84 ↔ UTM and UTMREF/MGRS, see
  [UTMREF](#utmref-utm-grid-reference-issue-55).
- `normalize.js`: search keys. Matching works across ß/ss, ä/ae/a,
  Straße/Strasse/Str./str, -gasse/g., -platz/pl., St./Sankt, hyphens and
  spaces ("Waehringerstr." ≡ "Währinger Straße", "St. Marx" ≡ "Sankt Marx").
- `query.js`: the shape of free text around a name (pure string work, see
  [Free text](#free-text-reports-from-the-public)): position words, street-corner
  separators, category words, "2. Tor" → "Tor 2".
- `parse.js`: extracts structured evidence before any searching:
  coordinates, a complete or partial locator, a PLZ (any Austrian PLZ
  known to the data, otherwise Vienna's), a "Bezirk …" / "Bez." / "BH"
  prefix, the Vienna district
  ("3. Bezirk", "Wien 22", or a district name at the start or end of the
  text), and the house number (42, 42A, 42/3, 42-44).
- `fuzzy.js`: a trigram index plus Damerau (OSA) similarity, run **only over
  the ~16.5k vocabulary keys**, never over the 181k addresses.
- `spatial.js`: a ~250 m grid index (distances from `../geo.js`), used for
  nearest addresses and locator boxes.
- `index.js`: `locate()`, `lookupCoordinates()` and `lookupMaidenhead()`.
  - **Ranking:** a text score (exact address 100 / exact name 95 / alias 90
    / prefix ≤85 / fuzzy ≤80) plus evidence: PLZ +30 (contradicting −25),
    district +20 (−15), inside the locator +30 (scaled by locator
    precision), house number exact +20 or nearby +5.
  - **Confidence:** exact / high / likely / ambiguous / low. Two strong
    candidates more than 500 m apart make the result "ambiguous". Only
    results at or above the threshold (default "high") are auto-selected;
    weak fuzzy matches never are.
  - **Coordinates → PLZ:** the PLZ mix of the nearest addresses, plus the
    distance to the nearest one. Points far from any address are reported
    as such.
  - **Locator → PLZ:** address counts per PLZ inside the box, plus the PLZ
    at the centre.

### Name types and where a name comes from

Every searchable name has a type (`matchedName`, `nameType`):

| Type | From | Exact match | Shown as |
|---|---|---|---|
| name | official/own name (street, place, GIP `FEATURENAME`) | 95 | — |
| alias | OSM `alt_name`/`short_name`/`official_name`/`name:de`/`name:en`, GIP `ALIAS1–3`, curated aliases and abbreviations | 90 | „VIE“ |
| colloquial | OSM `loc_name`, curated `type = "colloquial"` | 90 | „Kaisermühlner Grabstein“ (umgangssprachlich) |
| historical | OSM `old_name`, curated `type = "historical"` (renamed hospitals, Südbahnhof, Hanappi-Stadion) | 88 | früher „Rudolfstiftung“ |
| generated | short forms made at build time ("U-Bahn Station X" → "X") | 85 | „X“ |

A place's alt name that is exactly a street name is ignored (OSM sometimes has
the address there, and "Mariahilfer Straße" would find the MuseumsQuartier).

Results also carry `sources` (`osm`, `gip`, `wl`, `curated`), a `role` for what
the point stands for (`stop`, `area`, `label_point` for GIP: where the map label
sits, not an entrance; `point`), and `umland: true` outside Vienna. Places around
Vienna rank 5 below a Vienna place with the same text; a PLZ outside Vienna ("Stift Klosterneuburg 3400") keeps them. Their PLZ and Gemeinde
(`postcode`, `city`) are an estimate without boundaries: of the Austrian PLZ with
addresses in the place's 6-character locator, the one with the nearest centre.
The same applies to a Vienna dataset's name just outside the city (GIP's
"Flughafen Wien").

### Free text: reports from the public

The rules for position words, corners, "zwischen A und B", street families and
kinds of places are in the spec [`location-lookup`](../../openspec/specs/location-lookup/spec.md). Details of the search:

- "am/an/im/in/auf" are only stripped when the rest is a known name, so "Am
  Spitz" and typos like "Am Spiz" stay intact. "Wien Mitte" keeps the city word
  when the whole text is a known name.
- Corner houses carry both addresses, so the distance of the two streets is
  usually 0 m. A bridge has one address point at most, so "Handelskai Ecke
  Reichsbrücke" ends up ~500 m off (a known miss in the gold set).
- Street families and generic street names are curated in
  `location-aliases.toml`; generic are also names that end three or more other
  Vienna street names.
- Kinds of places are searched in this order: the official name with another
  category word; the rest as a name whose category fits; places of that category
  within 1.2 km of what the rest names (2.5 km of a district or PLZ).

**Cost.** The index build takes about 0.25 s on an M-series Mac; lookups stay
under 25 ms, most under 10 ms.

**Gold set.** `tests/location-goldset.txt` holds about 190 real-world inputs
by category (official, Grätzel, colloquial, historical, position words,
corners, object + context, typos, around Vienna, ambiguous, unknown) with
what must be found and what must never be auto-selected.
`just eval-location [-v]` prints hit rates per category;
`tests/location-goldset.test.mjs` enforces per-category minimums and a cap
on wrong auto-selections (currently 0), both ratchets. Add a case for every
miss reported from the field.

### Austria-wide PLZ and Bezirke

What a PLZ, a Gemeinde or a Bezirk gives: spec [`location-lookup`](../../openspec/specs/location-lookup/spec.md). The stored
centre is the mean of the area's addresses with its 6-character locator
(`maidenhead`); the covered squares are in `loc.areaLocators`, nothing under 1 %.
A Gemeinde with more than 3 PLZ that is also a Bezirk name ("Graz", "St. Pölten")
goes to the Bezirk.

**Data** (`scripts/build_austria_areas.py`): `tools/shared/data/austria-areas.json`,
~300 KB raw / ~90 KB gzip, 2,232 PLZ and 117 Bezirke.

| Source | What | Licence |
|---|---|---|
| BEV, Österreichisches Adressregister, "Adresse Relationale Tabellen – Stichtagsdaten" | all ~2.5M Austrian addresses with GKZ, PLZ and Gauß-Krüger coordinates (EPSG 31254–31256), aggregated per PLZ and Bezirk | CC BY 4.0, "© Österreichisches Adressregister, Stichtagsdatum …" |
| Statistik Austria, `polbezirke.csv` | Bezirk names; the code equals the first three GKZ digits | CC BY 4.0 |

- The register is a ~100 MB ZIP, republished twice a year, so the
  aggregated result is a **committed snapshot** (`oe1ebg/austria-areas.json`,
  one area per line), like `location-pois.json`. Regular builds
  (`just build-areas`, part of `build-confirm`, and the Dockerfile) only
  validate and copy it — no network. `just refresh-areas` downloads both
  sources (cached in `.cache/austria-areas/` for 30 days), reprojects with
  pyproj (only installed for that recipe) and rewrites the snapshot.
- PLZ names are the most frequent Gemeinde among the PLZ's addresses (the
  free register has no Zustellort); Gemeinden with ≥5 % of the addresses
  are listed too and searchable.
- Vienna is a single Gemeinde in the register; its 23 districts are
  derived from the PLZ (1100 → 10.), which is good enough for locator
  coverage. 1031 has no addresses in the register and falls back to the
  Vienna data.
- Bezirk aliases are generated: "Eisenstadt(Stadt)" → "Eisenstadt (Stadt)",
  "Eisenstadt", "Stadt Eisenstadt"; "Krems(Land)" → "Krems-Land"; "Sankt …"
  → "St. …".
- Without `austria-areas.json` the lookup falls back to Vienna only.

### In the log: the `location` field (all templates: QTH / Standort)

What the field does, the PLZ, the last place and the origin: spec
[`confirm-location`](../../openspec/specs/confirm-location/spec.md), reasons in its [decisions](../../openspec/specs/confirm-location/design.md).

- **Stored data.** The result is on the line as `loc`: type, label, street,
  house number, PLZ, district, lat/lon, 6-character locator, source, confidence,
  `manual` flag, and `input` (what was typed for this line; empty for the
  callsign list and earlier check-ins). Found by another name: also `matched`
  and `nameType`; outside Vienna `city` (estimated Gemeinde) and `umland: true`.
  Older lines simply lack them. The whole `loc` object is in the JSON backup.
- **`loc.origin`:** `search`, `callbook`, `list`, `previous` (`originAt` = the
  time of the earlier check-in). Unresolved text counts as `text`. Lines from
  before this have no origin. The labels are in `LOC_ORIGINS`
  (`../shared/js/locmeta.js`).
- **Station memory:** IndexedDB store `stations`, across events.
- Typing is debounced by 200 ms. The place of a callsign list is resolved down to
  "wahrscheinlich", since Vienna PLZ are never "hoch".

### UTMREF (UTM grid reference, issue #55)

Authorities and emergency services (Feuerwehr, Rettung, Bundesheer,
Zivilschutz, SKKM maps) give positions as a UTM grid reference (UTMREF /
MGRS), in Austria written with spaces: `33U XP 02013 40385` = zone and
latitude band, 100 km square, easting and northing digits. Austria lies in
zones 32 (west of 12° E) and 33, bands T and U.

- Input: spec [`location-lookup`](../../openspec/specs/location-lookup/spec.md); log and storage: [`confirm-location`](../../openspec/specs/confirm-location/spec.md);
  exports: [`confirm-export`](../../openspec/specs/confirm-export/spec.md); map grid: [`confirm-map`](../../openspec/specs/confirm-map/spec.md).
- **Conversion** (`tools/shared/js/utm.js`, pure, offline): transverse
  Mercator with Krüger's series to 6th order (Karney 2011), MGRS letters
  including the Norway/Svalbard zone exceptions. `tests/utm.test.mjs`
  checks it against PROJ (`uv run --with pyproj`), to the millimetre.
  Digits are truncated, as MGRS prescribes.
- `mgrsToBounds()` has the shape of `maidenheadToBounds()`; the point is the
  square's middle.
- Settings: `oe1ebg-confirm-utm-precision`, `oe1ebg-confirm-show-utm`.
- **Storage.** Nothing new is stored for found places: the UTMREF is
  computed from the stored lat/lon. A typed UTMREF is kept in `loc.utm`, with
  `type: 'utm'`.
- The own position is the map's (`ownPosition()`).
- Map grid: `utmGridLines()` in `../shared/js/mapgrid.js`, at most 400 lines
  (otherwise 10 km).

## Map view ("Karte")

What the map shows: spec [`confirm-map`](../../openspec/specs/confirm-map/spec.md), reasons in its
[decisions](../../openspec/specs/confirm-map/design.md). It is drawn by the vendored Leaflet 1.9.4
(`tools/shared/vendor/leaflet/`, shared with `sota-alerts`, BSD-2).

- **Basemap data.** `scripts/build_map_data.py` (`just build-map`, part of
  `build-confirm`) writes `tools/shared/data/vienna-map.json`, about
  530 KiB:
  - the 23 district boundaries from Stadt Wien (WFS
    `ogdwien:BEZIRKSGRENZEOGD`, CC BY 4.0), cached for 30 days
    (`VIENNA_MAP_FORCE_REFRESH=1` forces a refresh);
  - main roads and the larger waters (Donau, Neue Donau, Donaukanal, Alte
    Donau, …) from OpenStreetMap (ODbL), as a **committed snapshot**
    `oe1ebg/map-osm.json`, refreshed with `just refresh-map`. Overpass is
    unreliable, and CI has no cache.
  - All geometry is simplified (Ramer–Douglas–Peucker, 8–10 m) and rounded
    to 5 decimals.
- **No requests while running:** pins are CSS `divIcon`s, and Leaflet's
  layer-toggle PNG is disabled in CSS. The offline test enforces this. `vendor/`
  is precached and inlined into `confirm-offline.html`.
- **Stacking:** `#map` has its own stacking context (`isolation:isolate`),
  so Leaflet's internal z-indices stay below the sticky header.
- The lines of the card come from `shortSummary()` and the fields' `short` labels
  in `js/templates.js`.

## Code layout

- `index.html`: the markup; `style.css`: the tool's own layout, on top of
  the vendored Bootstrap 5.3.9 CSS and JS bundle
  (`tools/shared/vendor/bootstrap/`; the JS for the dropdowns
  "Exportieren" and "Leerformular" and the collapse panels "+ Neues Log"
  and "📍 Standort", #252; Confirm is the pilot, #230; Bootstrap is the UI base of all
  tools, see `tools/shared/README.md`, "Theme and CSS"), the shared
  `tools/shared/css/tools.css` (colour tokens, one light and one dark set),
  `forms.css`, the OE1EBG theme layer `bootstrap-theme.css` (Bootstrap's
  variables from the tokens, the look of `.btn`, `.btn-group`,
  `.form-control`, `.table`, `.card`, `.alert`) and `tools/shared/js/theme.js`
  (light/auto/dark, the same for all tools); the order and the rules are
  in `tools/shared/README.md` ("Theme and CSS"). The markup keeps its IDs
  and hook classes (`primary`, `call-input`, `field`, `log`, …) for the JS
  and the tests; Bootstrap's classes stand beside them. The rules for the markup are in `tools/shared/README.md` ("HTML &
  interop rules"); `tests/tools-html.test.mjs` checks them.
- Icons: `icon.svg` (favicon, manifest), `icon-maskable.svg` (full-bleed,
  mark inside the 80 % safe zone) and the PNGs rendered from them, because
  iOS and some Android launchers don't use SVG icons. After changing an SVG:
  `rsvg-convert -w 192 -h 192 icon.svg -o icon-192.png`, the same at 512,
  `rsvg-convert -w 512 -h 512 icon-maskable.svg -o icon-maskable-512.png` and
  `-w 180 -h 180 icon-maskable.svg -o apple-touch-icon.png`.
- `js/app.js`: the UI.
- `js/db.js`: the IndexedDB schema and migrations, for the shared storage
  layer `tools/shared/js/storage.js`.
- `js/model.js`: pure helpers (bands, modes, header, check-in numbering,
  operator comments and automatic header-change markers).
- `js/templates.js`: the template field definitions.
- `js/export.js`: CSV, ADIF, KML and summary output.
- `js/paperpdf.js`: the Leerformular's layout (the PDF primitives are `../shared/js/pdf.js`).
- `js/mapdata.js` / `js/mapview.js`: the map view (pure helpers / the
  station pins), on the shared base map `../shared/js/basemap.js` (with
  `mapgrid.js`, also used by Notfunk); Leaflet 1.9.4, unmodified, is in
  `tools/shared/vendor/leaflet/`.
- From `tools/shared/js/` (shared with the other tools, see
  `tools/shared/README.md`): `location/` (the lookup engine above),
  `locationui.js` (the Standort panel and the candidate list), `locfield.js`
  (the log's `location` field: resolve while typing, auto-select or pick,
  auto-fill PLZ), `locmeta.js` (location origin/naming), `callsearch.js`
  and `repeaterui.js` (the callsign and "Relais" dropdowns), `sources.js`
  (dataset/licence links and the Google Maps / OpenStreetMap link builders:
  the only module with external URLs, all plain `<a href>` targets),
  `offline.js` (service worker registration and updates), `time.js`,
  `maidenhead.js`, `utm.js`, `geo.js`, `adif.js` (ADIF field encoding),
  `callbook.js` (callsign lookup and suggestions), `repeaters.js` (repeater
  search), `data.js` (loads `tools/shared/data/*.json`, inlined as
  `globalThis.OE1EBG_DATA` in the offline bundle), `storage.js`
  (IndexedDB/localStorage), `prefs.js` and `dom.js` (DOM and clipboard
  helpers); the form styles are in `tools/shared/css/forms.css`.

The JS lives in separate files: plain ES modules with no dependencies, so
the node tests in `oe1ebg/tests/` can import them. Two rules keep the
offline bundler (`scripts/single_file.py`) simple: use only
`import { … } from './x.js';` (or `'../…'`), and keep top-level names unique
across all modules the tool loads, the shared ones included.

**Shared files and the service worker.** `precache.js` also lists the
`tools/shared/` files the tool loads (the imported modules, found by
following the imports from `js/app.js`, and the Bootstrap, theme and
Leaflet files in the `CONFIRM-VENDOR` block), as `../shared/…`. `sw.js` serves those from the
cache too: a controlled page's requests reach the worker whatever their URL,
so being outside the `/tools/confirm/` scope doesn't matter.

To add a template, add an entry to `TEMPLATES` in `js/templates.js`. Give a
field an `adif` key to map it to a standard ADIF field; otherwise it is
exported as `APP_OE1EBG_<KEY>`. Give every field an `example` value: "+ Neues
Log" shows a sample line of the chosen template (`exampleValues()`); a
test checks that all examples are there and that every field has an ADIF
target (`adifFieldTargets()`).

## Development

```sh
just test            # node --test 'tests/*.test.mjs' (model, export, offline guarantees + bundle)
just fetch-callsigns # (cached) callsign list -> tools/shared/data/callsigns-oe.json
just build-location  # (cached) Vienna addresses + POI snapshot -> tools/shared/data/vienna-locations.json
just refresh-pois    # re-query Overpass, rewrite the committed location-pois.json
just fetch-repeaters # (cached) ÖVSV repeater list -> tools/shared/data/repeaters-at.json
just build-map       # (cached) district boundaries + OSM snapshot -> tools/shared/data/vienna-map.json
just refresh-map     # re-query Overpass, rewrite the committed map-osm.json
just build-confirm   # fetch-callsigns + fetch-repeaters + build-location + build-map, then precache.js + build-info.js + confirm-offline.html
just preview         # full build, serve site/ at localhost:8000/confirm/
```

When you check changes, keep in mind that the service worker serves pages
from its cache first. In DevTools, either tick Application → Service
Workers → "Update on reload" or click the in-page "Jetzt verwenden"
button after rebuilding.
