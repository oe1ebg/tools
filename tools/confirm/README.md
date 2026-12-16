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

## Hard requirements

1. **100% offline.** The tool is meant for disasters and large emergencies,
   so once it is loaded or installed it must keep working with no network
   for any length of time. While it runs it makes no network requests at
   all: no CDN, no web fonts, no APIs, no map tiles. All data is produced at
   build time and served from the same origin. `tests/confirm-offline.test.mjs`
   enforces this by checking that no external URL appears in the shipped
   sources.
2. **No work is ever lost.** See [Persistence](#persistence).
3. **It works like a logbook.** The log header holds the operator and the
   station they work for (e.g. operator OE1EBG for station OE1XKS),
   frequency, mode and repeater. Each line gets an automatic UTC timestamp
   and records whether it went via the repeater. A station that checks in
   again is clearly marked, and its earlier answers are shown. Export is CSV
   and ADIF.

## Time: always an ISO timestamp, displayed in UTC or local time

- **Storage.** Every line stores `ts`, an **ISO 8601 UTC timestamp**
  (`2026-10-04T19:42:07.123Z`). It is set automatically when the line is
  saved, or taken from a typed correction. The display mode never changes
  what is stored.
- **UTC / Lokal toggle** in the page header, remembered in `localStorage`;
  **Lokal** by default (what local nets go by). The local button names the
  device's zone and offset (`localZoneText()` in `../shared/js/time.js`,
  e.g. "Europe/Vienna (UTC+2)"; "Lokal (UTC+2)" without a zone name). Exports are unaffected:
  CSV `zeitstempel_utc` and ADIF stay UTC.
  - It controls the time column (UTC shown with a trailing `Z`, e.g. `19:30:00Z`), the clock, the time field's label and
    edit prefill, status messages, the repeat-check-in box, the recycle bin
    and the summary.
  - Local times are labelled with the offset that applied at that moment
    (`UTC+2` in summer, `UTC+1` in winter).
  - **A typed correction** (`HH:MM`, or `JJJJ-MM-TT HH:MM`) is read in the
    current mode. A local time that doesn't exist because of the DST switch
    is rejected. A half-typed correction is converted, not reinterpreted,
    when the mode is switched.
- **The time is always the first column:** in the log table, as the first
  field of the entry form (the cursor still starts in the callsign field),
  and in the CSV.
  - The CSV starts with a single timestamp column, `zeitstempel_utc`, in
    ISO 8601 with a space instead of "T" and no zone letter
    (`2026-10-04 19:42:07`, always UTC as the column name says). Checked
    with Microsoft Excel: this format is recognised as a date/time value,
    while `2026-10-04T19:42:07Z` stays text.
  - ADIF stays in UTC (`QSO_DATE`/`TIME_ON`), as the ADIF specification
    requires.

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

- **Storage.** Data is kept in IndexedDB (`oe1ebg-confirm`, stores
  `events`, `entries`, `revisions`, `drafts` and `snapshots`). If IndexedDB
  isn't available, localStorage is used as a fallback and a warning is
  shown.
- **Saving.** A saved line is written in one transaction with
  `durability: "strict"`, and the UI only says "gespeichert" after the
  commit has succeeded. If the write fails, a red banner appears and the
  input stays in the form.
- **Wording contract (saved / draft / backup).** "gespeichert" only after
  the commit; a draft is a best-effort copy that can be lost (another tab,
  cleared site data, quota) and is never called saved; "Sicherung" in the UI
  means a file download was *started*: the browser does not tell us whether
  it finished or where it went, so no text may say a backup is "kept" or
  "safe". Backups are plaintext JSON; the revision history is not
  tamper-evident. The manual (`docs/confirm-anleitung.md`, "Gespeichert,
  Entwurf und Sicherung") says the same.
- **Import (`importBackup`).** The file is validated first (nothing is
  written when it isn't a valid backup); all logs of a file are written in
  one transaction, all or nothing; nothing stored is overwritten (a log whose
  id exists comes in as a copy, "(Import)"); old backups import with
  warnings listed ("Hinweise zur Sicherung").
- **Fallback.** Without IndexedDB, localStorage is used. Without Web Locks
  (plain `http://` is not a secure context) two tabs are not serialised; the
  per-event single-writer lock of the app relies on the same API.
  `offerFallbackMigration()` offers to copy fallback records into IndexedDB
  ("In IndexedDB übernehmen"), never overwriting, and lists what it kept
  with the reason. Details: `../shared/README.md`, "Storage contract".
- **Origin trust.** Storage is per origin, not per directory: same-origin
  scripts can read it. See the root `README.md`, "Trust, storage and
  backups".
- **Drafts.** The half-typed line is saved as a draft (debounced 300 ms, and
  flushed on `visibilitychange`/`pagehide`), then restored after a reload or
  crash.
- **Discarding input.** "Verwerfen (Esc)" clears everything typed for the
  current line: fields, resolved location, per-line repeater, time
  correction and the stored draft. It offers **Rückgängig** (undo) to put
  all of it back, so an accidental Esc costs nothing. While editing a line
  it cancels the edit and leaves the line unchanged. Esc first closes an
  open completion dropdown.
- **Keyboard only** (one hand is on the microphone):
  - **Tab** and **Enter** move to the next field. Dropdown items and the
    small link buttons are not Tab stops.
  - **↓** opens a field's dropdown list, and **Enter** takes the highlighted
    item. In the location and repeater fields, Enter takes the first item
    even without ↓.
  - **Shift+Enter** saves the line from anywhere in the form: any field,
    a radio group or a dropdown item. Plain Enter only saves on the
    "Speichern" button, which is where Enter ends up after the last field.
  - On radio groups, the **digits 1–9** pick the n-th visible option (the
    siren grades 1–5 map directly), and **Backspace/Delete** clears the
    group.
  - **Esc** discards the line (with undo).
- **The log header works the same way** (in a log and in "+ Neues Log"):
  Enter moves on (from the last header field to the callsign), info lines
  sit under the fields (callsign list for Operator/Station, locator
  check), "Eigener QTH" uses the offline location lookup and fills an
  empty "Eigener Locator", "Relais" has the repeater dropdown, and
  "Betriebsart" is a chip group (digits pick). In "+ Neues Log",
  Shift+Enter creates the log and Esc cancels; plain Enter never submits.
- **Stable layout.** The info lines under the callsign and location fields
  (name, warnings, resolution) sit in a slot with a fixed height of two
  lines. They are truncated, with the full text in the tooltip, so no input
  moves while typing.
- **No destructive edits.** Editing a line stores the previous version in
  `revisions`. Deleting is a soft delete (the line gets a `deleted`
  timestamp) with undo and a recycle bin, for lines and for events alike.
- **Snapshots.** Every 10 lines, and when an event is left, a full JSON
  snapshot of the event is stored (the newest 5 are kept). These can be
  downloaded from the "Gelöschte Zeilen und automatische Sicherungen"
  section.
- **Persistent storage.** `navigator.storage.persist()` is requested, and
  the result is shown in the header.
- **Several tabs.** The Web Locks API allows only one writer per event, so a
  second tab gets a read-only view with a "Hier bearbeiten" (take over)
  button. A `BroadcastChannel` keeps the read-only tab's view current.
- **Header snapshot per line.** Each line stores a copy of the header fields
  (`snap`), so changing the operator or repeater mid-event never rewrites
  older lines. Such a change also writes an automatic log marker (see
  [Operator comments](#operator-comments-and-log-markers-issue-32)).
- **Edit keeps the exact time.** Editing a line prefills the time field to
  the second; if it is left unchanged, the stored timestamp (with
  milliseconds) is kept, so lines logged within the same second never swap
  places.
- **Schema versions.** The IndexedDB schema is versioned. Add a migration
  branch in `openIdb()` and never drop stores. v2 added `stations` (last
  known location per callsign). The browser tests check that a v1 database
  from PR 1 upgrades with its data intact.
- **Load failure.** If the app code fails to load on the very first visit
  (a flaky connection, before anything is cached), a banner asks the user
  to reload instead of leaving a dead page.
- **Backups.** JSON backups can be made per event or for all events, and
  imported again (`js/backup.js`, pure and node-tested). The whole file is
  validated first (format, version, shapes, ids, timestamps, a line's or
  revision's log and references, unique line numbers); a file with any
  problem imports nothing and lists the problems. Then, in ONE storage
  transaction (all logs of the file or none), a log whose id, any line id
  or any revision id already exists (in the store or earlier in the same
  file) is imported as a copy: fresh ids for log, lines and revisions with
  every reference remapped, title “… (Import)”; nothing is overwritten.
  Saving a line or comment is guarded against double submission, and the
  line number is taken from the stored log inside the write transaction.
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

An operator comment is a line in the log that is not a contact: "Wechsel
auf 145.500", "OE1XYZ übernimmt von OE1ABC", "Netz pausiert", "Relais
ausgefallen, weiter simplex". It is shown as a full-width banner between
the check-ins (blue band with a category tag; in the printed PDF a tinted row with
a dark bar and the category in capitals, so it also shows in black and white).

- **Data model.** Comments live in the existing `entries` store, so there
  was **no schema change** (still v2): `{ id, eventId, kind: 'comment', ts,
  text, category, auto, snap, created, updated, deleted }`.
  - `kind` is only set on comments. A line without `kind` is a check-in,
    so all existing data and older JSON backups load unchanged.
  - A comment has no `call`, no `seq` (it does not use up a line number)
    and no check-in number.
  - `category` is optional: `Frequenzwechsel`, `Schichtwechsel / Übergabe`,
    `Unterbrechung`, `Technik` or `Sonstiges` (`COMMENT_CATEGORIES` in
    `js/model.js`).
  - `snap` is the header at that moment, like on a check-in, so a comment
    carries the operator who wrote it. `auto` is `'operator'` or
    `'repeater'` for automatic markers, otherwise `null`.
  - `ts` works as for check-ins: automatic, or a typed correction.
  - Same data rules as check-ins: edits store a revision first, deletes are
    soft (undo, recycle bin), drafts survive a reload, and the JSON backup
    and import include comments.
- **Not counted anywhere.** `liveCheckins()` in `js/model.js` is the
  check-in list; `checkinNumbers()`, `previousCheckins()` (repeat
  check-ins), `stats()` (Stationen / Check-ins, the export counter) and
  `stationsForMap()` (map and KML) all use it.
- **Adding one by keyboard.** Type **`!`** as the first character in the
  callsign field (`!` can never be part of a callsign). The form switches
  to comment mode, and the rest of what was typed becomes the comment text,
  so `!Netz pausiert` works in one go. The comment text and a category
  chip group replace the check-in fields. Enter moves on to the category
  (digits 1–5 pick, Backspace clears it), Shift+Enter saves, and Esc
  discards with undo. Backspace in the empty text goes back to a check-in.
  The time field stays in front, as for check-ins. The placeholder in the
  callsign field and the keyboard line under the form both mention `!`.
  If the check-in fields already hold input, `!` is refused with a hint,
  so nothing typed is hidden.
- **Automatic markers (option c of the issue).** Every finished change of
  the **operator** or the **repeater** in the log header writes a marker at
  that moment:
  - operator → `Schichtwechsel / Übergabe`, "OE1XYZ übernimmt von OE1ABC";
  - repeater changed, switched on or off → `Frequenzwechsel`, "OE1XUU
    (438.950 MHz) → direkt (145.500 MHz)"; a change of the direct frequency
    while no repeater is used counts as well.
  - "Finished" means the header's `change` event: leaving the field, Enter,
    the "direkt / über Relais" choice, or picking a repeater from the list. So
    typing a callsign letter by letter writes one marker, not six. Pending
    changes are also checked before a line is saved, before an export, and
    when the log is left.
  - The decision is the pure function `headerChangeMarkers(base, next,
    hasEntries)` in `js/model.js`, which is unit-tested. Half-typed states
    are skipped (an empty operator, "über Relais" chosen with no repeater
    callsign). A log with no lines yet gets no markers, so filling in the
    header of a fresh log is not a "change". Station, locator, QTH and mode
    changes write no marker.
  - **Adding text:** if the entry form is empty while the operator is still
    in the header, the new marker is opened in the form for editing, and
    focus stays in the header. Enter from the last header field then lands
    at the end of the marker text: type, Shift+Enter, done. Esc leaves the
    marker as it is. If the operator was already in the entry form, or a
    check-in was half-typed, the form is left alone and the status line
    offers "Text ergänzen". The table's "Bearbeiten" button works for every
    comment.
  - Check-ins before and after the marker keep their own header snapshot
    (`snap`). That has not changed: CSV/ADIF read operator and repeater per
    line.
- **Exports.** Comments are not contacts, so:

  | Export | Comments |
  |---|---|
  | ADIF | never (no QSO records, nothing in the header) |
  | CSV | left out by default; with **"Operator-Kommentare einschließen"** (checkbox next to CSV, remembered) the CSV gets the columns `typ` (`checkin` / `kommentar`) and `kategorie` after `zeitstempel_utc`, one row per comment in time order. Comment rows have the text in `notiz`, plus `operator`, `station`, `my_locator` and `log`; all QSO fields stay empty. |
  | Zusammenfassung | always: a section "Operator-Kommentare" in time order (time, category, text, operator), and once the operator changed, a line "Operators: OE1ABC 18:00–19:30, OE1XYZ 19:30–19:55 UTC" (`operatorShifts()`: runs of the same `snap.operator` over all lines; a handover marker carries the new operator). The time span covers comments too. |
  | JSON backup | always, unchanged (raw `entries` store) |
  | KML, map | never |

  The default CSV stays one row per check-in, so Excel sums and filters
  keep working; the option is for a full protocol.

## Export

- **CSV.** UTF-8 with a BOM so Excel shows umlauts correctly, `;` as the
  separator (switchable to `,` next to the CSV button, for Excel with
  English regional settings). There is one row per check-in (operator
  comments only with the option, see above). It starts
  with the timestamp `zeitstempel_utc` (`2026-10-04 19:42:07`), then `checkin_nr`, the template
  fields as display text, the repeater flag and callsign, and the operator,
  station, frequency, band and mode as they were when the line was logged.
  The location columns (resolved location, locator, UTMREF) are listed
  further down, under the location lookup's "Export" and
  [UTMREF](#utmref-utm-grid-reference-issue-55).
  Spreadsheet-safe (`../shared/js/csv.js`, policy in `../shared/README.md`,
  "CSV exports"): a value starting with `=`, `+`, `-`, `@` or a control
  character (a note like `- Akku leer`) gets a leading `'`, so Excel doesn't
  run it as a formula; plain numbers like `-10` stay as they are. The
  export bar (`#export-msg`) says how many values got one. ADIF and the JSON
  backup keep the values without it.
- **ADIF 3.1.7 (`.adi`).** The output is ASCII only, with German characters
  transliterated (ä → ae, ß → ss).
  - Standard fields: `CALL`, `QSO_DATE`, `TIME_ON`, `OPERATOR`,
    `STATION_CALLSIGN`, `FREQ`/`BAND`, `MODE`/`SUBMODE` (DMR, C4FM,
    D-STAR and M17 are written as `DIGITALVOICE` + submode, TETRA as
    `DIGITALVOICE` alone: ADIF 3.1.7 has no TETRA submode; the header shows
    the mapping under the mode chips), `MY_GRIDSQUARE`,
    `MY_CITY`, and `RST_SENT`/`RST_RCVD`, `NAME`, `QTH` in the RST template.
  - **Via repeater:** `PROP_MODE=RPT`, `FREQ` = output + shift (what the
    station transmits on), `FREQ_RX` = repeater output, and
    `APP_OE1EBG_REPEATER` = repeater callsign. The same information is also
    added to `COMMENT`.
  - Template fields with no standard ADIF field (siren, AT-Alert, PLZ,
    address and so on) go into `APP_OE1EBG_<FIELD>` and, in readable form,
    into `COMMENT`. `APP_OE1EBG_CHECKIN` and `APP_OE1EBG_EVENT` are added as
    well.
  - Signalling (CTCSS, DMR colour code, …) has no ADIF field:
    `APP_OE1EBG_SIGNALLING` ("CC 1 TS 2 TG 232") and `COMMENT`.
  - ADIF has no UTM field: `APP_OE1EBG_UTM` (station) and
    `APP_OE1EBG_MY_UTM` (own position), see [UTMREF](#utmref-utm-grid-reference-issue-55).
  - **No check-ins, no file.** A log with only operator comments (or only
    deleted lines) would give a header-only file that logbook programs
    report as an error. "ADIF" shows a message instead, with a shortcut to
    the CSV export including comments.
- **KML (`.kml`, `application/vnd.google-earth.kml+xml`)** for Google
  Earth and Google My Maps (both import plain KML; a log is small, so there
  is no KMZ/zip). `toKML()` in `js/export.js` writes one placemark per
  station with a resolved location — exactly the map view's set
  (`stationsForMap()` in `js/mapdata.js`), at the station's latest located
  check-in; stations without coordinates are left out. Placemark name =
  callsign; the description (HTML in Google Earth) and `<ExtendedData>`
  (columns in My Maps) list the check-in times in UTC, repeater(s),
  location text and typed input, locator (plus covered squares for an
  area), confidence, the source (Quelle), the name
  it was found by ("Gefunden als": „Lainzer Krankenhaus“ (früherer Name)),
  its kind ("Art": Kreuzung / Bereich / außerhalb Wiens), the UTMREF and the
  coordinates. The
  `<Document>` carries the log title, date, operator, station, the own
  position as UTMREF and "N von M Stationen mit Standort". Coordinates are `lon,lat` with 5 decimals. KML
  export does not reset the "seit letztem Export" counter, since it is no
  full backup.
- **Zusammenfassung.** A plain-text report: the list of unique calls and,
  for the Probealarm, the average siren grade with its distribution per
  situation, AT-Alert received/not received, "not received" by platform
  and major version, and a line per PLZ (AT-Alert ratio and average
  grades). Only each station's latest check-in is counted. A block
  "Standorte (UTMREF)" lists the own position and every station with a
  location (latest located check-in, like the map). Operator
  comments and the "Operators:" line are described above.
- **No comments in ADIF or KML.** See the table in
  [Operator comments](#operator-comments-and-log-markers-issue-32).
- **Drucken (PDF).** The whole log as an A4 landscape PDF, not the browser's
  print view: `js/logpdf.js` (`logPdf(event, entries, { mode, now, callbook,
  utmDigits })`) writes it with the shared `../shared/js/pdf.js`, opened in a
  new tab (downloaded where blocked) as `<date>_<slug>_Log.pdf`. Every live
  line, oldest first (deleted ones left out), in the columns of the screen
  log (`logColumns()`: Nr, Zeit, Rufzeichen, the template's columns, Relais,
  Notiz). Every page repeats the header: title, all labelled fields of the
  Betrieb, range (first to last line), time zone (UTC or local, as the screen),
  template and print time; the footer has "Seite x von y". Notes are wrapped in
  full, a row that does not fit continues on the next page. Comment/marker
  lines are tinted full-width rows with a bar; a Relais differing from the
  Betrieb is framed dashed and labelled; siren grades are numbers in boxes
  (tinted, the digit carries the information). Tests:
  `tests/confirm-logpdf.test.mjs`.
- **Leerformular (PDF).** An empty sheet in a template's columns, printed
  in advance for a net without a device (or when one fails): one A4
  landscape page with 15 lines, nothing filled in. `js/paperpdf.js` lays out
  the sheet and writes the PDF itself on click with the shared writer
  `../shared/js/pdf.js` (no library: lines and text in the PDF's
  built-in Helvetica, WinAnsi text), opened in a new tab, downloaded where
  the tab is blocked. A PDF rather than the printed page, because every
  browser's print engine scales and breaks pages differently; the PDF
  prints at its own size everywhere. Each Sirene grade and AT-Alert's
  „ok“ / „fehlt“ is a cell of its own to tick, the full line between the
  groups. Tests: `tests/confirm-paperpdf.test.mjs`.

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
- **In the tool.**
  - The name and location appear directly under the callsign field.
  - **Short forms:** `1ABC` finds OE1ABC first, then OE<other digit>ABC;
    `ABC` finds OE<any digit>ABC, then calls whose suffix starts with
    ABC. The suggestions appear as a dropdown under the field (↓, then
    Enter; Esc). Enter alone does not take a suggestion here, so a correct
    call that isn't in the list is never replaced.
  - An OE call that isn't in the list gets a soft warning, "nicht in der
    Rufzeichenliste (Stand …) – Tippfehler?". Saving is never blocked.
  - The dropdown under the call field is the shared callsign search
    (`shared/js/callsearch.js` over the callsign service, as in every
    callsign field of the tools): while typing, the exact call, prefix
    matches, short forms, calls one edit away (substitution, insertion,
    deletion or swapped letters), names, places and notes, from the
    Austrian list and the user's own lists (a list other than the Austrian
    one is named); `OE1A?` / `?ABC` patterns work too. A complete call that
    a list has needs no suggestion. Enter never takes one here (it moves on;
    Shift+Enter saves as typed): ↓ first.
  - An empty Name field is auto-filled; values the operator typed are never
    overwritten. The licence location is **not** written into a QTH
    location field, because it isn't necessarily where the station is
    now. It is offered in the location field's dropdown instead ("laut
    Rufzeichenliste: 1220 Wien", ↓/Enter), next to the last known location.
  - The name and location are also shown under each call in the log.
  - Portable forms (`OE1EBG/P`, `HB9/OE1EBG`) are looked up by their base
    call.
  - **Own lists** (issue #81): the lookup is the shared callsign service
    (`tools/shared/js/callsign-service.js`, see `tools/shared/README.md`,
    "Callsign store"): the Austrian list and the user's own lists, opened
    from the footer ("Rufzeichenlisten – verwalten…", the shared dialog,
    which says the lists are shared by all tools). Name and location come
    from the first list in their order that has one; a value from a list
    other than the Austrian one is named in the info line ("(aus „X“)") and
    in the suggestions. **The typo warning stays about the Austrian list
    only**: a call that only an own list has still gets it, and it is not
    given at all while the Austrian list is switched off. The city of the
    Austrian list is offered as "laut Rufzeichenliste" (licence address), a
    city of another list as "laut Liste „X“" with the origin `list`
    (`standort_quelle` "eigene Rufzeichenliste"; older app versions show no
    label for an unknown origin). The log rows and the printed log use the
    merged name and location, so names from own lists can appear on paper.
    The lists are read again when the window is looked at again.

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
- **In the tool.** The **"Relais"** field in the log header (for new
  events and existing logs) is also the search box: typing opens a
  completion dropdown (↓/Enter, like the per-line repeater in the entry
  form), and the line under the field describes the repeater it holds.
  - **Search terms:** callsign (`OE1XUU`, `xuu`), site or town
    (`Kahlenberg`, `Krems`), frequency (output or input: `438.95`, or
    `145` for the whole MHz, GHz repeaters included), band (`2m`, `70cm`)
    and mode (`DMR`, `C4FM`, …), in any combination.
  - **Sorting:** with your own locator set, results are sorted by distance,
    and an empty search lists the nearest repeaters.
  - **Picking one** fills in the repeater callsign, output frequency, shift,
    CTCSS and (DMR) colour code. It also switches to "über Relais" and sets
    a mode the repeater supports. The direct frequency is left alone: it is
    only used for lines that come in direct.
  - **Existing lines are unaffected:** each line keeps its own copy of the
    header, so the new repeater only applies to lines logged after the
    change.
- **Per-line repeater** (exercises over a linked repeater network).
  - The header's repeater is the default for every line: the "Relais"
    field in the entry form is prefilled with it (as the field's value, not
    a placeholder), and an emptied field means the header's repeater again.
  - To log a station that came in on a different repeater, type its
    callsign (an exact match is taken immediately, e.g. `OE3XSA`), or a
    site or frequency and pick from the suggestions. An unknown callsign
    is stored as entered, and the frequencies then come from the header.
  - The line's header snapshot then holds that repeater's callsign, output
    frequency, shift, CTCSS and colour code (`REPEATER_KEYS`,
    `repeaterOverride: true`), so ADIF
    `FREQ`/`FREQ_RX` are correct per line.
  - After saving, the field goes back to the header default. The log's Relais
    column shows each line's repeater (the header's too) or "direkt"; a
    line that differs from the header (another repeater, direct instead of
    via one or the other way round) is framed dashed. When editing, the
    line's own repeater is shown; clearing the field reverts to the header
    repeater.
  - CSV column `relais_quelle` is `Vorgaben` or `Zeile`. The summary lists
    the stations per repeater ("Nach Relais: OE3XSA: 2 (…), OE1XUU: 1, direkt: 1").
- **Export.** CTCSS goes to CSV (`relais_ctcss`), all signalling to CSV
  `signalisierung` and ADIF (see above). `FREQ`/`FREQ_RX` are computed from
  output and shift.

### Verbindung and signalling (log header)

- **Betriebsart first**, with its ADIF `MODE`/`SUBMODE` under the chips
  (`adifModeText()` in `js/model.js`).
- **Verbindung** is one row: the route "direkt (Simplex)" or "über Relais"
  (`viaRepeater`, the default for new lines; each line can still switch),
  then only that route's fields: direct → Frequenz; repeater → Relais,
  Ausgabe, Shift, with the input frequency shown under Shift. The other
  route's values are kept, not cleared. A line switched to direct while
  the header is on a repeater uses the header's direct frequency (empty if
  there never was one).
- **Signalling depends on the mode, not on the route** (DMR simplex needs a
  colour code too). `SIGNALLING` in `js/model.js`: FM CTCSS (`repeaterTone`,
  the old name kept for existing data) and DCS; DMR colour code, time slot
  and talkgroup; C4FM DG-ID; D-STAR module; M17 CAN; nothing for SSB, AM,
  CW and TETRA. All of them are in every line's snapshot;
  `signallingText()` only uses the ones of the line's mode.

## Location lookup (offline): Vienna addresses, Austria-wide PLZ and Bezirke

The **📍 Standort** panel takes imperfect operator input and turns it into
an official address, PLZ, district, coordinates and a Maidenhead locator,
all offline. Inputs it handles include an exact address, a PLZ, an
abbreviated or misspelled street, a district plus a street, a landmark, a
locator, coordinates, and combinations of these such as
`Donauinsel 1220 JN88ge`. Streets, addresses and landmarks cover Vienna
only; **PLZ, Gemeinden and political Bezirke cover all of Austria** (see
[Austria-wide PLZ and Bezirke](#austria-wide-plz-and-bezirke)). The design follows the
original brief (*Offline Vienna PLZ and Maidenhead Lookup*); where this
implementation differs, the reason is given below.

Each result card has copy buttons (Adresse / Koordinaten / PLZ / Locator)
and, **only while the browser is online**, "Google Maps" and
"OpenStreetMap" links to the point (coordinates with 5 decimals; zoom by
result type: address 18, street 16, PLZ 12, Bezirk 11, locator by its
precision). They are plain `<a target="_blank" rel="noopener">` links built
by `mapLinkUrls()` in `tools/shared/js/sources.js`; nothing is fetched, and they are
hidden (CSS `html.offline .online-only`) as soon as the `offline` event
fires. The compact dropdown in the log's location field has no links.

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

Every searchable name has a type, and a result found by another name than
its own says so (`matchedName`, `nameType`, and a note):

| Type | From | Exact match | Shown as |
|---|---|---|---|
| name | official/own name (street, place, GIP `FEATURENAME`) | 95 | — |
| alias | OSM `alt_name`/`short_name`/`official_name`/`name:de`/`name:en`, GIP `ALIAS1–3`, curated aliases and abbreviations | 90 | „VIE“ |
| colloquial | OSM `loc_name`, curated `type = "colloquial"` | 90 | „Kaisermühlner Grabstein“ (umgangssprachlich) |
| historical | OSM `old_name`, curated `type = "historical"` (renamed hospitals, Südbahnhof, Hanappi-Stadion) | 88 | früher „Rudolfstiftung“ |
| generated | short forms made at build time ("U-Bahn Station X" → "X") | 85 | „X“ |

Only official names (and addresses) reach "exact"; every other type is
capped at "high". A place's alt name that is exactly a street name is
ignored (OSM sometimes has the address there, and "Mariahilfer Straße"
would find the MuseumsQuartier). Names with an ordinal ("Zentralfriedhof
2.Tor") are also found the way people say them ("Zentralfriedhof Tor 2").

Results also carry `sources` (`osm`, `gip`, `wl`, `curated`), a `role`
for what the point stands for (`stop`, `area`, `label_point` for GIP: where
the map label sits, not an entrance; `point`), and `umland: true` outside
Vienna. **Places around Vienna** rank 5 below a Vienna place with the same
text, so "Mauer" means Wien-Mauer first; a PLZ, district or locator in the
input decides. A PLZ outside Vienna ("Stift Klosterneuburg 3400") keeps
them. Their PLZ and Gemeinde (`postcode`, `city`) are an estimate without
boundaries: of the Austrian PLZ with addresses in the place's 6-character
locator, the one with the nearest centre ("Seegrotte" → 2371 Hinterbrühl,
the airport → 1300 Schwechat). The same applies to a Vienna dataset's name
just outside the city (GIP's "Flughafen Wien").

### Free text: reports from the public

In a crisis, places come in the way people say them, not as addresses. When
the text as a whole is not a known name, `locate()` also tries:

- **"Wien …" names** ("Wien Mitte", "Wien Museum Karlsplatz") keep the city
  word when the whole text is a known name; otherwise "Wien" is dropped as
  before.
- **Position words** ("beim Schottentor", "Nähe Praterstern", "vor dem
  Westbahnhof", "in der Nähe vom Donauturm", "gegenüber", "Höhe", …) are
  stripped and shown as a reason (`Lage „beim“`); the place keeps its
  confidence. "am/an/im/in/auf" are only stripped when the rest is a known
  name, so "Am Spitz" and typos like "Am Spiz" stay intact.
- **Street corners** ("Gürtel Ecke Thaliastraße", "Thaliastraße/Gürtel",
  "Ecke Thaliastraße Gürtel", "A und B", "Kreuzung A B"): both sides are
  resolved to streets (exact, abbreviated or close typos) or a named place,
  and the corner is the midpoint of their nearest points; corner houses
  carry both addresses, so that is usually 0 m. Up to 150 m apart it is a
  corner ("likely" at most), up to 500 m a vague one ("low", "Kreuzung
  ungefähr"); a bridge has one address point at most, so "Handelskai Ecke
  Reichsbrücke" ends up ~500 m off (a known miss in the gold set).
  Further apart, each side is offered on its own ("low"). Result type
  `intersection` ("Kreuzung").
- **"zwischen A und B"**: the midpoint of the two places (at most 5 km
  apart), then A and B; type `between` ("Bereich"), never auto-selected.
- **Street families** ("Gürtel", "Ring", "Kai", "Lände"; curated in
  `location-aliases.toml`): the name alone lists every member street; in a
  corner the member nearest to the other street is used.
- **Category word + name or area** (first or last word: Kirche, Spital /
  Krankenhaus / Klinik, Bahnhof / Station / Haltestelle / U1–U6, Friedhof,
  Park, Schule, Feuerwehr, Polizei, Markt, Brücke, Bad, Stift, Flughafen,
  Schloss), in this order: the official name with another category word
  ("Spital Floridsdorf" → "Klinik Floridsdorf", also when the parser took
  "Floridsdorf" as the district); the rest as a name whose category fits
  ("U6 Josefstädter Straße" → the station, not the street); places of that
  category near what the rest names ("Kirche Mauer": churches within
  1.2 km of Mauer, 2.5 km of a district or PLZ).
- **All words inside a longer name** ("Ottakringer Brauerei" → "Alte
  Technik - Ottakringer Brauerei"), fewer extra words first.

**Cost.** The index build takes about 0.25 s on an M-series Mac (it was
0.18 s before the GIP names, stops and Umland places); lookups stay under
25 ms, most under 10 ms.

**Confidence caps.** Inferred matches never claim more than they can:
corners, family members, "category near area" and all-words matches are at
most "likely" (so never auto-selected at the default threshold); a name
rebuilt with another category word at most "high". **Generic street
names** (the curated list, plus names that end three or more other Vienna
street names, like "Hauptstraße") are at most "likely" unless a PLZ,
district or locator in the input points to Vienna: a caller who says
"Bahnhofstraße" may well mean their own municipality's.

**Gold set.** `tests/location-goldset.txt` holds about 190 real-world inputs
by category (official, Grätzel, colloquial, historical, position words,
corners, object + context, typos, around Vienna, ambiguous, unknown) with
what must be found and what must never be auto-selected.
`just eval-location [-v]` prints hit rates per category;
`tests/location-goldset.test.mjs` enforces per-category minimums and a cap
on wrong auto-selections (currently 0), both ratchets. Add a case for every
miss reported from the field.

### Austria-wide PLZ and Bezirke

Typing a PLZ ("2340", "A-2340", or "23" while typing), a Gemeinde
("Perchtoldsdorf"), a political Bezirk ("Bezirk Liezen", "Graz", "Krems
(Land)") or a Statutarstadt resolves anywhere in Austria. An area has no
single locator, so the result is:

- **Centre:** the mean of the area's addresses, its 6-character locator
  (what is stored as `maidenhead` and exported to CSV/ADIF).
- **Covered squares:** the 6-character locators holding the area's
  addresses, biggest share first (`JN88db 53 % · JN88dc 47 %`), until 95 %
  of the addresses are covered (max. 12, nothing under 1 %), plus the
  total number of squares, and the 4-character squares. The dropdown shows
  "JN88db +1"; the card lists them all with a "Alle Locatoren" copy button.
  A picked area stores them on the line as `loc.areaLocators`.
- **Locator → PLZ** also works outside Vienna: "JN77rb" lists the PLZ whose
  main squares include it (8010 Graz, 8020 Graz, …).

Ranking: a Gemeinde name finds its PLZ first and the Bezirk of the same
name second (a PLZ inside its Bezirk is not "ambiguous"). A Gemeinde with
more than 3 PLZ that is also a Bezirk name ("Graz", "St. Pölten") goes to
the Bezirk. A PLZ outside Vienna plus a street ("2340 Hauptstraße") gives
the PLZ area with a note, since there are no street data outside Vienna.
Vienna PLZ and district results carry the same locator coverage.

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

- **Free text, resolved while typing.** The operator types what they hear,
  e.g. "Zehnter, Quellenstraße 10" or "Kahlenberg". The text is resolved
  while typing (debounced 200 ms), and the candidates appear in a
  **dropdown directly under the field** (↓, Enter, Esc).
- **Choosing a candidate fills in the field fully:** the official address
  (e.g. "Quellenstraße 10" or "Währinger Straße 40-42") or the landmark
  name, plus the PLZ (this overwrites the PLZ, because it was a deliberate
  choice). The originally typed text is kept in `loc.input`. An
  **automatic** match leaves the typed text as it is.
- **Source (`loc.origin`).** Where the location came from:
  `search` (typed and resolved), `callbook` (the licence-list city from
  the dropdown; resolved down to "wahrscheinlich", since Vienna PLZ are
  never "hoch"), `previous` (taken over from an earlier check-in,
  `originAt` = its time). Unresolved text counts as `text`. `loc.input`
  only holds what was typed for this line ('' for the callsign list and
  earlier check-ins). Lines from before this have no origin (shown as
  unknown). The log shows the source in its own column "Quelle" right
  before the location column, so labels never shift the text; the labels
  are in `LOC_ORIGINS` (`js/model.js`), and a source with an empty label
  leaves the cell empty. The whole `loc` object is in the JSON backup.
- **Resolution stored alongside.** The chosen result is saved on the line
  as `loc`: type, label, street, house number, PLZ, district, lat/lon,
  6-character locator, source, confidence, manual-or-auto flag, and the
  input it came from. When it was found by another name, also `matched`
  (that name) and `nameType` (alias / colloquial / historical / generated);
  outside Vienna `city` (estimated Gemeinde) and `umland: true`. Older
  lines simply lack them.
- **How the input was understood** is shown neutrally, not as a warning:
  the result card has a line "gefunden als „Rudolfstiftung“ [früherer
  Name]", "„Gürtel“ = Lerchenfelder Gürtel" or "Lage „beim“ – Punkt ist
  Schottentor, nicht der genaue Standort"; stops are labelled
  "Haltestelle", places outside Vienna "außerhalb Wiens" (their PLZ
  "geschätzt"), and the sources are listed ("OpenStreetMap + Stadt Wien
  (GIP-Namen) + Wiener Linien"). Yellow notes stay for real uncertainty
  (corner estimated or vague, house number not found). The dropdown shows
  the matched name in italics, the confirmation under the field "–
  eingegeben als „Lainzer Krankenhaus“ (früherer Name)", and the log line
  adds "· früher „…“", "· Kreuzung", "· außerhalb Wiens".
- **Auto vs. pick.** The best candidate is only taken automatically at or
  above the setting **"Im Log automatisch übernehmen ab"** in the Standort
  panel: exakt / **hoch** (default) / wahrscheinlich / nie. Otherwise the
  candidates are shown, and the operator picks one with "Übernehmen" (↓
  jumps from the field into the list).
- **Never blocking.** Lines without a resolution are saved and marked
  "nicht zugeordnet" in the log.
- **PLZ.** The PLZ field is filled from the resolution, but only while it is
  empty or still holds an earlier auto-filled value. A PLZ the operator
  typed is never overwritten.
- **Station memory** (IndexedDB store `stations`, schema v2). Every resolved
  location is remembered per callsign, across events.
  - On the next check-in, **leaving the callsign field prefills** an empty
    location field with the last location. It is marked "↺ vorgeschlagen
    (zuletzt …)", and its text is selected, so typing replaces it and Tab
    keeps it.
  - A different callsign replaces the suggestion, and an empty one removes
    it. Text the operator typed is never overwritten.
  - Nothing is prefilled while the call is being typed, on Shift+Enter
    straight from the callsign field, or while editing a line.
  - Other suggestions, such as the licence-list city, appear in the field's
    dropdown (↓, Enter).
- **Export.** The CSV gains the columns `standort_aufgeloest`, `lat`, `lon`,
  `locator`, `utm`, `utm_zone`, `utm_easting`, `utm_northing` (see
  [UTMREF](#utmref-utm-grid-reference-issue-55)), `standort_konfidenz`, `standort_quelle` (source:
  Suche / Rufzeichenliste / früheres Log / Freitext), `standort_eingabe` (typed text),
  `standort_namenstyp` (Name / anderer Name / umgangssprachlich / früherer
  Name / Kurzform / Kreuzung / Bereich; empty for coordinates, locators and
  unresolved text) and `standort_gefunden_als` (the other name it was found
  by). ADIF gets `GRIDSQUARE`, `LAT`/`LON` (`N048 12.500` format),
  `APP_OE1EBG_LOCATION`, `APP_OE1EBG_LOC_SOURCE`, `APP_OE1EBG_LOC_INPUT`,
  `APP_OE1EBG_LOC_NAMETYPE` (code: name, alias, colloquial, historical,
  generated, intersection, between), `APP_OE1EBG_LOC_MATCHED` and the
  resolution in `COMMENT`.

### UTMREF (UTM grid reference, issue #55)

Authorities and emergency services (Feuerwehr, Rettung, Bundesheer,
Zivilschutz, SKKM maps) give positions as a UTM grid reference (UTMREF /
MGRS), in Austria written with spaces: `33U XP 02013 40385` = zone and
latitude band, 100 km square, easting and northing digits. Austria lies in
zones 32 (west of 12° E) and 33, bands T and U.

- **Conversion** (`tools/shared/js/utm.js`, pure, offline): transverse
  Mercator with Krüger's series to 6th order (Karney 2011), MGRS letters
  including the Norway/Svalbard zone exceptions. `tests/utm.test.mjs`
  checks it against PROJ (`uv run --with pyproj`), to the millimetre.
  Digits are truncated, as MGRS prescribes.
- **Area.** Like a locator, a UTMREF is an area whose size depends on the
  digits: 10 = 1 m, 8 = 10 m, 6 = 100 m, 4 = 1 km. `mgrsToBounds()` has
  the shape of `maidenheadToBounds()`; the point is the square's middle.
- **Input.** The location search (and every location field) takes a
  UTMREF with or without spaces (`33UXP0201340385`, `33U XP 0201 4038`).
  Without zone (`XP 0201 4038`) it uses the zone of the open log's own
  position (resolved QTH, else the header locator), else 33U; the result
  says which ("ohne Zone eingegeben – 33U angenommen (…)"). The zone-less
  form must be the whole input and have at least 4 digits, so locators
  (`JN88`) are never read as UTMREF; with zone it may stand anywhere in the
  text (`Feuerwehrhaus 33U XP 0201 4038`). 8 or 10 digits near a Vienna
  address are "exakt", coarser ones an area ("wahrscheinlich", never
  taken automatically). Gold-set category `utm`.
- **Display.** Each search result shows its UTMREF (with a copy button) at
  the precision chosen next to the locator precision (1 / 10 / 100 m,
  `oe1ebg-confirm-utm-precision`). "UTMREF im Log zeigen"
  (`oe1ebg-confirm-show-utm`, off by default to keep the lines short) adds
  it to the info line under the location field and to the log table.
- **Storage.** Nothing new is stored for found places: the UTMREF is
  computed from the stored lat/lon. A typed UTMREF is kept as typed in
  `loc.utm` (its precision), with `type: 'utm'`.
- **Export** (always full precision, 1 m; a typed UTMREF as typed):
  - CSV: `utm` (`33U XP 02013 40385`), `utm_zone` (`33U`), `utm_easting`,
    `utm_northing` (whole metres, truncated like the digits), and the same
    for the own position as `my_utm`, `my_utm_zone`, `my_utm_easting`,
    `my_utm_northing`.
  - ADIF: `APP_OE1EBG_UTM`, `APP_OE1EBG_MY_UTM`.
  - KML: `UTMREF` per placemark, "Eigener Standort (UTMREF)" on the document.
  - Summary: "Standorte (UTMREF)" block.
  - The own position is the map's (`ownPosition()`): the header QTH if it
    resolves confidently (resolved before the export), else the centre of
    the header locator, then only as fine as the locator's square (a
    6-character locator gives `33U XP 0 4`, 10 km), so the export doesn't
    claim a precision it doesn't have.
- **Map.** Layer "UTM-Raster (1 km)" (`utmGridLines()` in `../shared/js/mapgrid.js`):
  1 km lines, the 10 km lines stronger and labelled with their square
  (`XP 0 4`); computed offline, at most 400 lines (otherwise 10 km).
- **Not included:** BMN/GK (MGI, Bundesmeldenetz) would need a datum
  transformation MGI ↔ WGS84; a separate issue if needed.

### Differences from the brief

- **Compact JSON with in-memory indexes instead of SQLite/WASM.**
  - The query types are fixed and small, and all of them are index lookups.
    SQLite's FTS5 isn't typo-tolerant either, so a separate fuzzy layer
    would be needed anyway. sql.js would also hold the whole database in
    memory.
  - Measured: parsing takes 24 ms and building the index 180 ms on an
    M-series Mac. Under 6× CPU throttling, fetching and parsing take about
    0.2 s and a search about 60 ms.
  - Switch criteria from the plan: move to sql.js if the data exceeds about
    8 MB gzipped, or if index build or lookup times become too slow on
    phones. Only the data layer would change, not the API.
- **Plain JS and Python/uv,** matching the repo, instead of TS/React/npm.
- **Text normalization exists only in JS,** applied at index build time.
  There is no duplicate Python implementation to keep in sync.
- **No map** (the brief's maps are optional). If one is added later, it
  must work offline.

## Map view ("Karte")

The "Karte" button in a log opens an offline map above the table. It is
drawn by the vendored Leaflet 1.9.4 (`tools/shared/vendor/leaflet/`, shared
with `sota-alerts`, BSD-2) on a **vector outline basemap, without
any tiles**.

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
- **Layers:** districts with their numbers, waters, roads, and a 6-character
  Maidenhead grid that can be switched on. The layer menu is always open on
  wide screens; on phones it collapses to a text "Ebenen" button instead of
  Leaflet's image icon.
- **Pins:** one per station, at its latest check-in with a resolved
  location. A low or ambiguous match is drawn as a hollow, dashed circle,
  and a number on the pin shows repeat check-ins. Stations without a
  location are listed under the map.
- **Hover** (or tap on touch screens, which opens a popup instead) shows a
  short card: callsign, number of check-ins and the name from the callsign
  list, the resolved location with PLZ and locator, and the latest three
  check-ins as one line each (number, time and the template's key values
  in short form, from `shortSummary()` and the fields' `short` labels in
  `js/templates.js`). The table has the full details. A click also
  highlights the station's rows in the table. The click popup (not the
  hover tooltip) adds Google Maps / OpenStreetMap links while online.
- **Own position:**
  - the header's "Eigener QTH" if it resolves with "high" confidence or
    better, otherwise the centre of "Eigener Locator", with the locator
    square drawn and the note "Locator-Mitte";
  - drawn as a larger, highlighted star marker;
  - the map re-fits its bounds when the own position changes.
- **Updates:** the map updates live when lines are saved, edited, deleted
  or restored. It is only redrawn when entries or the header actually
  change, not on every keystroke.
- **No requests while running:** no tile layers, no image icons (pins are
  CSS `divIcon`s), and Leaflet's layer-toggle PNG is disabled in CSS. The
  offline test enforces this, and the browser test checks that no image or
  foreign request happens. `vendor/` is precached and inlined into
  `confirm-offline.html`.
- **Stacking:** `#map` has its own stacking context (`isolation:isolate`),
  so Leaflet's internal z-indices stay below the sticky header.
- **Coverage:** only stations whose location resolved can have a pin, and
  the basemap is Vienna-only (locations elsewhere in Austria are PLZ/Bezirk
  centres outside the map).

## Code layout

- `index.html`: the markup; `style.css`: the tool's own layout, on top of
  the vendored Bootstrap 5.3.9 CSS and JS bundle
  (`tools/shared/vendor/bootstrap/`; the JS for the dropdowns
  "Exportieren" and "Leerformular" and the collapse panels "+ Neues Log"
  and "📍 Standort", #252; Confirm is the pilot, #230; Bootstrap is the UI base of all
  tools, see `tools/shared/README.md`, "Theme and CSS"), the shared
  `tools/shared/css/tokens.css` (colour tokens, one light and one dark set),
  `custom.css` (what Bootstrap lacks), the OE1EBG theme layer `bootstrap-theme.css` (Bootstrap's
  variables from the tokens, the look of `.btn`, `.btn-group`,
  `.form-control`, `.table`, `.card`, `.alert`) and `tools/shared/js/theme.js`
  (light/auto/dark, the same for all tools); the order and the rules are
  in `tools/shared/README.md` ("Theme and CSS"). The markup keeps its IDs
  and hook classes (`call-input`, `field`, `log`, …) for the JS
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
  helpers); the shared styles that Bootstrap lacks are in `tools/shared/css/custom.css`.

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
