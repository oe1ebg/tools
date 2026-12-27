# Notfunk-Meldebuch: emergency traffic log (draft)

An offline tool for ÖVSV Notfunk operators (focus: Vienna) to log emergency
radio traffic and hand the Krisenstab messages it can use without retyping.
Issue #31. The tool is served at `/tools/notfunk/`.

**Name.** "Meldebuch" uses the staff vocabulary (Meldeaufnahme,
Meldesammelstelle) and, like Geschäftsbuch and Einsatztagebuch, says it is
the running record. No Austrian source names the radio station's own log.
"Geschäftsbuch" is avoided on purpose, since the staff keeps its own one
with its own Geschäftszahl.

**Status:** a working draft. The tool is published at `/tools/notfunk/` with a banner
("Entwurf"). It is listed as a draft on the `/tools/` overview, but **not in
the site's nav** until the message
format is confirmed with the Notfunkreferat Wien and the Krisenstab side.
See [Open questions](#open-questions).

## Specification

What the tool does is in the specs. The reasons are in the `design.md`
beside each one. This README has the research, the stored formats, the code
layout and the open questions. When they disagree, the spec is right. The
requirements of #31 are in these specs too.

| Spec | Subject |
| --- | --- |
| [`notfunk-operations`](../../openspec/specs/notfunk-operations/spec.md), [design](../../openspec/specs/notfunk-operations/design.md) | operations: header, station code, archive and trash, exercise mark |
| [`notfunk-form`](../../openspec/specs/notfunk-form/spec.md), [design](../../openspec/specs/notfunk-form/design.md) | the form of a message and its times, **provisional**: fields, checks, keyboard |
| [`notfunk-messages`](../../openspec/specs/notfunk-messages/spec.md), [design](../../openspec/specs/notfunk-messages/design.md) | status, reply, forwarding, edit, delete, conflicts of two tabs, drafts |
| [`notfunk-numbering`](../../openspec/specs/notfunk-numbering/spec.md), [design](../../openspec/specs/notfunk-numbering/design.md) | the numbers of the messages |
| [`notfunk-book`](../../openspec/specs/notfunk-book/spec.md), [design](../../openspec/specs/notfunk-book/design.md) | the list, filters, summary, map, Geschäftsbuch as CSV |
| [`notfunk-print`](../../openspec/specs/notfunk-print/spec.md), [design](../../openspec/specs/notfunk-print/design.md) | the PDFs: filled form, empty form, book |
| [`notfunk-backup`](../../openspec/specs/notfunk-backup/spec.md), [design](../../openspec/specs/notfunk-backup/design.md) | backup and restore, limits, parts |
| [`notfunk-panels`](../../openspec/specs/notfunk-panels/spec.md), [`location-search-panel`](../../openspec/specs/location-search-panel/spec.md) | the panels "+ Neuer Einsatz", "Drucken / PDF…" and "📍 Standort" |

Rules that are the same for all tools: [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md), [`local-storage-recovery`](../../openspec/specs/local-storage-recovery/spec.md), [`backup-parts`](../../openspec/specs/backup-parts/spec.md), [`csv-export`](../../openspec/specs/csv-export/spec.md), [`callsign-store`](../../openspec/specs/callsign-store/spec.md), [`named-places`](../../openspec/specs/named-places/spec.md), [`accessible-ui`](../../openspec/specs/accessible-ui/spec.md), [`network-policy`](../../openspec/specs/network-policy/spec.md).

## Research: what the message format is based on

Sources were checked in October 2026. **[V]** marks things checked in the
source itself. Everything else is inference.

### SKKM: Meldeaufnahmeformular, Geschäftsbuch, Einsatztagebuch

The governing document is the BMI/SKKM *Richtlinie für das Führen im
Katastropheneinsatz* (2nd edition, June 2026,
<https://www.bmi.gv.at/204/download/files/skkm-richtlinie-fuer-das-fuehren-im-katastropheneinsatz_bf_20260820.pdf>).
**[V]**

- **S6 (Kommunikation)** runs the **Meldesammelstelle**, the staff's central
  registry. Everything addressed to the staff goes through it, and so does
  everything going out. (4.5.7, 4.9)
- Anything received orally, by phone or **by radio** must be written down
  when it is received, on an analogue or digital **Meldeaufnahmeformular**. It
  is then logged in the **Geschäftsbuch**, and the Leiter der Stabsarbeit
  marks it ("Auszeichnung": which staff function leads, contributes or only
  takes note). (4.9)
- Fields the Meldeaufnahmeformular must have (4.10.1):
  - Eingang/Ausgang
  - date and time
  - running number from the Geschäftsbuch
  - channel (oral / phone / radio / other)
  - sender or addressee
  - subject and content
  - name and signature of the person taking or forwarding it
  - further action
  - completion notes
- There is **no "4-fach-Vordruck"** (unlike Germany), and no priority
  levels or date-time group (DTG) in the guideline.

The fire services' implementation, **ÖBFV Info E-31** "Behelf für die
Stabsarbeit im Feuerwehrdienst" (2022,
<https://www.bundesfeuerwehrverband.at/wp-content/uploads/2022/12/E-31-Info_2022.pdf>),
has concrete forms. **[V]**

- **Meldeaufnahmeformular** fields:
  - An, Von
  - Datum (TT.MM.JJJJ), Uhrzeit (hh:mm)
  - Tel. / Mobil / Fax / E-Mail / Funk / Anders
  - Betreff, Inhalt
  - Name/Unterschrift, Anmerkungen
  - "Geschäftszahl, Auszeichnung"

  The same form is used for outgoing messages.
- **Geschäftsbuch** columns: GZ, Datum, Uhrzeit, Ein/Aus, eingegangen von /
  weitergeleitet an, Betreff, Anmerkungen.
- **Einsatztagebuch** (S3): its own running numbers, which are **not**
  Geschäftszahlen.
- **Lagemeldung**: includes a *Stichzeit*, the time the situation report
  refers to.
- A received alarm message is announced with **"Stab herhören!"** (4.1.5).
  This is the only priority-like mechanism found in Austrian staff
  documents.

The NÖ Landesfeuerwehrverband's forms
(<https://www.noe122.at/service/downloads-und-formulare/katastrophenhilfsdienst>)
are similar. **[V]** They add separate **Ein-Nr./Aus-Nr.**, the radio call
name, and a distribution list ("Verteiler").

### Amateur radio side

- ÖVSV **Notfunk-Konzept** Teil 1 v1.3.3 (2020) **[V]**:
  - Emergency traffic must be documented **completely and verbatim**, and
    the records kept for at least 10 years. Electronic records are allowed.
  - Records go to the authorities on request.
  - Precedence: Notverkehr (MAYDAY) / Dringlichkeit (PAN PAN) / Sicherheit
    (SECURITÉ) / Routine.
  - LV1's 2019 slides quote AFV § 78g (3) with the same verbatim-recording
    duty (not checked against the RIS text).
- **ARENA Radiogram** (Message Handling v1.0, 2014, and form v3, 2026, on
  <https://wiki.oevsv.at/wiki/Kategorie:NOTFUNK>) **[V]**:
  - IARU/ARRL-compatible header: number, precedence (Routine / Priority /
    Emergency, and v3 adds Welfare), station of origin, check, place of origin,
    filing time and date in **UTC**.
  - Operator fields: received from / sent to.
- **Vienna** **[V]**:
  - Crisis management is the *Magistratsdirektion – Krisenmanagement und
    Sicherheit*, not MA 68.
  - The Notfunknetz Wien has four levels: Einsatzleitstelle, K-Vorsorge
    sites, Lichtinseln, all stations. A Lichtinsel's counterpart on air is a
    Verbindungsstation. This is an amateur station of the Notfunkteam Wien.
    It takes messages from the local information net and passes them on to the
    K-Vorsorge site or the Einsatzleitstelle (through the Informationsnetz Wien
    if the K-Vorsorge site cannot be reached).
  - The Notfunkreferat Wien staffed twelve Lichtinseln in the 2024 blackout
    exercise.
  - **No public document says which format Vienna expects from Notfunk.**

## Design decisions (provisional until confirmed)

| Topic | Reasons |
| --- | --- |
| Record layout, time, urgency, message type | [notfunk-form](../../openspec/specs/notfunk-form/design.md) |
| Numbering, number safety | [notfunk-numbering](../../openspec/specs/notfunk-numbering/design.md) |
| Status, edits and deletes, drafts | [notfunk-messages](../../openspec/specs/notfunk-messages/design.md) |
| Geschäftsbuch CSV, book rows, map | [notfunk-book](../../openspec/specs/notfunk-book/design.md) |
| Print / PDF, empty form, paper form design | [notfunk-print](../../openspec/specs/notfunk-print/design.md) |
| JSON backup, resource limits | [notfunk-backup](../../openspec/specs/notfunk-backup/design.md) |
| Exercises (#186), own post | [notfunk-operations](../../openspec/specs/notfunk-operations/design.md) |

Planned: KMZ for messages with a location (#27).

## Stored data and how it works

What the operator sees is in the specs. This section has the stored fields
and the functions behind them.

### Operations

Rules: [`notfunk-operations`](../../openspec/specs/notfunk-operations/spec.md).

- Fields: the station code (the number prefix), `call` ("Stationsrufzeichen",
  kept with every message as `stationCall`), `station` ("Standort der
  Station", text), the operator, `home` ("Für Stelle"), frequency and relay,
  `exercise: true` for an exercise. No schema change or migration came with
  `exercise`, and the backup format stays version 1. A non-boolean value
  rejects the file like a damaged station code.
- The default Leitstelle: `fwdTo`, `fwdPeer`, `fwdFreq`, `fwdVia`
  (`FORWARD_DEFAULT_FIELDS` in `js/model.js`), all optional text. A missing
  field was never set, `''` was cleared by the operator, so `createOp()`
  leaves empty ones out. It also needs no new schema or backup version.
  `mergeBackup()` fills them into a stored operation only when it has none of
  them (all four together, with a later `updated`). This is the only change of
  a restore to a stored header.
- Esc in a field of the panel: `revertOnEscape()` in `shared/js/dom.js`.
- The header can change in another tab. `patchOperation()` in `js/ops.js`
  writes only the fields of a patch, with a new `updated`, and decides in
  the same transaction if the station code can still change.
  `saveNewMessage()` is a compare-and-set on that `updated`: with an old
  header it writes nothing, and the page takes the stored one over and saves
  again. So it also holds without `BroadcastChannel`, where the other tab
  can show an old header until then.
- `adoptOp()` in `js/app.js` is the only place that replaces the open
  operation: after a change here, on the broadcast `ops`, and in a save.
  The untouched defaults of a new message follow (`followHeader()` in
  `js/form.js`), and the draft is stored again. `writeDraft()` takes a draft
  with the same input from another tab as the same one, not as a conflict.
- A draft keeps the header its defaults came from (`header: { freq, via,
  home }`, `draftHeader()` in `js/app.js`, part of the draft's input in
  `writeDraft()`). `applyDraft()` lets a restored draft of a new message
  follow the header of now through `restoreHeader()` in `js/form.js`, which
  uses `followHeader()`. The banner names typed values that stay although the header changed
  for them. A draft without `header` (before #299)
  follows nothing and names every value that differs.
- The panel stores what differs from `state.opShown`, the text that
  `renderOpPanel()` last put in. "Rückgängig" has the value before and after
  for each field that this tab stored (`state.opUndo`). A field that has
  another value now was changed by another tab and stays.

### Times

Rules: [`notfunk-form`](../../openspec/specs/notfunk-form/spec.md).

- Every time is an absolute instant (ISO 8601 UTC in `ts`, `stichzeit`,
  `origin.filed`, status `at`/`recorded`, attempts, `created`, `updated`), so
  nothing depends on the display. `created` is the time of the save.
- `readDateTime()` in `js/form.js` reads a typed date and time and resolves
  the hour that repeats in October (**to be confirmed by the maintainer**).
  `readClock()` reads a time of day.
- `js/picker.js` has the calendar and the time grid. A field that runs with
  the clock has the class `live` (grey).
- Drafts from before #153 (a `zone` field) still restore. The tool drops the field.

### Messages

Rules: [`notfunk-form`](../../openspec/specs/notfunk-form/spec.md), [`notfunk-messages`](../../openspec/specs/notfunk-messages/spec.md), [`notfunk-numbering`](../../openspec/specs/notfunk-numbering/spec.md).

- Keys of the priority: `routine`/`priority`/`emergency`. Old records can
  have `alarm` and `alarmDone` ("Stab herhören!"). The tool keeps them but does not show them.
- Keys of the status steps: `forwarded` (übergeben / übertragen) and
  `acknowledged` (übernommen / Empfang bestätigt), the same for both
  directions, so older data can be read.
- `staffRef` is the reference of the Meldesammelstelle.
- An Ort that the lookup does not resolve is stored as text (`locationText`,
  and `''` when `location` holds the resolved snapshot, whose `input`/`label`
  keep the text). Messages saved before this kept no text for an unresolved
  Ort.
- The Bezug is a combobox (shared `popover()`) with the choices of
  `refChoices()` in `js/form.js`. Typing filters with `matchesQuery()` in
  `js/model.js`, as the book's search does. Picking sets `replyTo` as
  "Antwort erfassen" does. The tool keeps typed text as `refNumber`. A forwarding has
  `refKind: 'weiterleitung'`.
- `forwardForm()` in `js/form.js` is the only place that decides An and the
  way of a forwarding: the addressee of the Eingang (An only), then
  `lastForwarding()`, then the default Leitstelle of the operation.
- Warnings at the fields: `fieldWarnings`.
- The next number is max(counter, highest stored) + 1, taken in the storage
  transaction of the message (`shared/js/storage.js` `atomic()`). On the
  localStorage fallback, it is taken through the cross-tab write lock, which needs Web
  Locks (rules in [`local-storage-recovery`](../../openspec/specs/local-storage-recovery/spec.md)).
- The wording of saved, draft and backup follows the same contract as the
  confirmation log (`../confirm/README.md`, Persistence).

### Operator comments

Rules: [`notfunk-messages`](../../openspec/specs/notfunk-messages/spec.md), [`notfunk-form`](../../openspec/specs/notfunk-form/spec.md), [`notfunk-book`](../../openspec/specs/notfunk-book/spec.md), [`notfunk-backup`](../../openspec/specs/notfunk-backup/spec.md) (issue #352).

- A comment is a record of the `messages` store with `kind: 'comment'`
  (`COMMENT_KIND` / `isComment()` of `../shared/js/commententry.js`):
  `{ id, eventId, kind, ts, text, category, operator, created, updated,
  deleted }`, plus `editedBy` / `deletedBy`. No `prefix`, `seq`, `number`,
  `status`, `direction` or `replyTo`. It needs no schema change.
- `splitEntries()` in `js/model.js` is the one place that separates the two
  kinds. `loadOp()` fills `state.msgs` and `state.comments` from it. Numbering,
  gaps, the summary, the map, the Bezug list and forwarding read
  `state.msgs` only. **A new reader of the `messages` store must split too**
  (`renderOps()` counts messages, `patchOperation()` locks the station code
  on messages only, `checkBackup()` / `mergeBackup()` handle comments apart).
- The form: the shared `commentEntry()` (`"!"` first in Von or Funkstelle,
  the switch `#m-mode`, the categories `#m-ccat`). `isTyped()` in
  `js/form.js` tells it that the own post in Von (Ausgang) is no typed
  input. `.m-only` / `.c-only` in `style.css` hide and show the fields. The form data has `kind`,
  `commentText` and `category` (`FORM_DEFAULTS` in `js/form.js`, an older
  draft is a message). `formToComment()` reads it, and `commentToForm()` writes a
  stored comment for an edit.
- Writes: `saveNewComment()` in `js/ops.js` (one transaction, idempotent by
  id, compare-and-set on the header for the operator). Edit, delete and
  restore go through `updateMessage()` with `editComment()`, `softDelete()`,
  `restoreDeleted()`. `editBaseOf()` keeps `entryFields()` of the opened
  record, so drafts and conflicts work as for a message.
- Book: `withComments()` puts the live comments at their time (within the
  same minute in the order of entry) with the filter "alle". `commentRow()` in
  `js/app.js` builds the band. A comment opens on the route of a message
  (`renderCommentDetail()`).
- Backup: `backupVersion()` in `js/export.js` gives 2 when a comment is in
  it, and 1 if not. `toBackupTexts()` decides it once for all parts.
  `BACKUP_VERSION` (2) is the highest that this version reads. It also reads a version 1
  file with comments.
- CSV: comment rows only with `{ comments }` (the box `#csv-comments`, not
  stored). The columns stay. Print: `bookSheet()` gives comment rows
  (`comment: true`), and `js/bookpdf.js` draws them as a grey band.

### Places and callsigns

- **Named places** (issue #181): Lichtinseln, K-Vorsorgestandorte,
  Verbindungsstationen … by name and aliases. The real lists are private, so
  nothing is bundled. The user imports a CSV into the shared place store
  ([`named-places`](../../openspec/specs/named-places/spec.md), code: `tools/shared/README.md`,
  "Named places"). The user manages it in the shared dialog
  from the footer ("Ortslisten … verwalten…"). Ort, Ursprungsort and
  Standort der Station (new op form and Einsatz panel) complete them next
  to the address lookup (`createLocationField({ places })`), with the
  address in the info line. The tool takes an exact name or alias automatically
  (unless the auto-select setting is "never"). The tool stores a picked place as a
  location snapshot of `type: 'place'` (label = name, plus `address`,
  `placeType`, `list`). So the map, the message view and the printout show
  it like an address (the printout adds the address). The tool still
  stores the station as text. The map resolves it (an exact place name first).
- **Callsign lists** (issue #81). The lookup is the shared callsign service
  (`tools/shared/js/callsign-service.js`, rules in
  [`callsign-store`](../../openspec/specs/callsign-store/spec.md)): the Austrian list and the user's own lists. The user manages them in
  the shared dialog opened from the footer ("Rufzeichenlisten – verwalten…",
  which says the lists are shared by all tools). They feed the completion
  of Funkstelle/Ursprungsstation and of the operator fields and the info
  lines under them. The tool names a value from a list other than the Austrian one
  ("(aus „X“)"). The tool reads the lists again when the user looks at the
  window again.
- "📍 Standort" in the header opens the same offline location search as
  in Confirm (`initLocationPanel()`, shared `locationui.js`). The panel's
  settings are the shared location prefs, so they apply in both tools.

### Book, map and view of a message

Rules: [`notfunk-book`](../../openspec/specs/notfunk-book/spec.md), [`notfunk-messages`](../../openspec/specs/notfunk-messages/spec.md).

- The column names stay in view below the page header (`.sticky-head`,
  `trackSiteHeaderHeight()`). The wrapper clips. So from 641 to 1199 px,
  where the table (about 1060 px at its narrowest) does not fit, the wrapper scrolls
  sideways and the names scroll with it. Below 641 px the rows are cards.
- The message in the form has `row-editing`. `markEditing()` follows
  `state.editing` on the cached rows. On phones the Save row is
  `.over-suggestions`.
- The step button opens `openStepDialog()`, with the same inputs as the
  step form in the view of the message (`stepInputs()`).
- Map: the shared offline map (`../shared/js/basemap.js`) in
  `js/mapview.js`. Which messages and where: `js/mapdata.js`, node-tested.

### Printouts

Rules: [`notfunk-print`](../../openspec/specs/notfunk-print/spec.md).

- The PDFs are written with the shared `shared/js/pdf.js` (Helvetica for
  WinAnsi, an embedded Arimo subset for letters such as č, Ł, ő, `[U+XXXX]`
  for a character without a glyph): `js/paperpdf.js` for the forms,
  `js/bookpdf.js` for the book.
  The filled form and the Vordruck come from ONE drawing function fed by
  `formSheet()` / `blankFormSheet()` in `print.js`. `bookSheet()` supplies the
  rows of the book, `einsatzFields()` the fields under the head.
- About 1,500 characters of Inhalt fit the first page at 10 pt. Tick squares
  of the Vordruck are 4.4–5.6 mm.

### Help and manual

"? Hilfe", F1, or ? outside text fields opens a dialog with the keys, the
flow, who is who, places, times, confirmations, numbers and urgency. The
manual with screenshots is `docs/notfunk-anleitung/`. Its start page is
`index.de.md`, and its sub pages are in `tutorial/`, `manual/` and
`reference/`, named `name.de.md`. It is published at
`/tools/notfunk-anleitung/` and linked from the header and the help. The
screenshots come from `just screenshots`. The annotated pictures come from
`tests/e2e/annotate.mjs`. The one of the paper form comes from
`scripts/make_vordruck_annotated.mjs` and is committed in `docs/static/`.

## Resource limits (issue #15)

Rules: [`notfunk-backup`](../../openspec/specs/notfunk-backup/spec.md). The contract shared with Confirm:
[`backup-parts`](../../openspec/specs/backup-parts/spec.md). Test: `tests/backup-parts.test.mjs`.

- One file: `BACKUP_MAX_BYTES` (50 MiB, ~10x an operation of 5000 messages
  with revisions, checked from the file size before the tool reads it) and
  `BACKUP_MAX_RECORDS` (200000 messages and revisions together).
- `MESSAGE_TEXT_MAX` (50000 characters of Inhalt) applies to the text typed
  now: `validateMessage(f, { keepText })`, `formToFields(..., { keepText })`.
- Imports are atomic (`applyBackup`).

**Parts.** `toBackupTexts()`
(`tools/shared/js/backup-parts.js`) writes a backup beyond the limits of one file (for example 1100 messages of
50000 characters = 56 MB) in parts:

- Each part is below 40 MB / 80000 records, named `..._teil-N-von-M.json`,
  a valid backup file with an extra `part: { set, n, of }`, operation and
  counters in every part, messages first and then the revisions.
- The set is bounded too: 12 parts, 480 MB (MB is MiB here), 1000000 records in total. The
  per-part limits are chosen so that every split the export makes is within
  the set limits (12 x 80000 <= 1000000, 12 x 40 MB = 480 MB). An export
  beyond them is refused ("zu groß für eine einzige Sicherung") and points to
  the Geschäftsbuch CSV.
- The import (`<input multiple>`): `groupParts()` checks that the set is complete,
  `combineBackupParts()` puts it together (counters: the highest), then the
  usual `checkBackup()` and ONE atomic `applyBackup()`. Ids, revisions and
  counters stay as exported.

**Chunks.** The export cuts a string longer than 1 Mi characters (a note, comment or Inhalt,
also inside a revision) out of its record for a split export and
writes it as numbered chunks (`chunks: [{ kind, rid, path, n, of, data }]` at
the top of the parts, and `chunkRecord()` / `applyChunks()` in backup-parts.js).
`combineBackupParts()` puts them back before the normal validation and
atomic write.

- Chunks count against the 12 parts / 480 MB / 1000000 records. A part may
  hold only chunks (no records).
- A missing, doubled, inconsistent, orphaned or tampered chunk (wrong kind, a
  path with `__proto__`/`constructor`, a target that is not the empty
  placeholder) refuses the whole set.
- A record that stays beyond the per-file limit with no single string over
  1 Mi characters (for example very many large fields) cannot be split. The tool
  refuses the export before it downloads anything.
- An older app version may import a lone part as a partial backup and ignores
  `chunks` (long texts then stay empty). Parts import only into the same tool.

## App identity

The manifest has no `id` on purpose. See `../confirm/README.md`, "App identity" (#28), including the advice to back up both tools and not to delete site data when removing an old install.

## Code

- `index.html`: the markup, with the vendored Bootstrap 5.3.9 CSS and JS
  bundle (`tools/shared/vendor/bootstrap/`). The JS is for the collapse panels
  "+ Neuer Einsatz", "Drucken / PDF…" and "📍 Standort". Bootstrap is the UI
  base of all tools, see `tools/shared/README.md`, "Theme and CSS".
  `style.css`: only what Bootstrap lacks, each rule with its reason (the
  book as cards on phones, the date and time pickers, the Ablauf, field
  widths in characters, warnings at a field, forced colours).
- `sw.js` (on the shared `../shared/js/sw-core.js`),
  `manifest.webmanifest`, icons.
- `js/app.js`: the page (routing, views, form wiring, exports, printing).
  Bootstrap owns whether a panel is open and its button's `aria-expanded`.
  Every close from inside goes through `closePanel()`, which also works
  while the panel still opens. `alertState()` sets the kind of a banner, and
  `chipState()` sets that of a status label.
- `js/db.js`: the storage schema (operations, messages, revisions,
  counters, drafts, stations).
- `js/form.js`: the entry form as data <-> message fields (pure, tested).
- `js/print.js`: what the printouts show (pure, tested).
  `js/paperpdf.js` writes the filled form and the empty one (Vordruck) as
  PDFs, `js/bookpdf.js` the book (shared `pdf.js`).
- `js/numbering.js`: message numbers (format, next number, atomic save,
  restore counters, gap check).
- `js/model.js`: the message record (fields, validation, edit with revision,
  soft delete, status steps per direction, attempts, the announcement,
  filters, time and frequency formatting) and the operator comment
  (`splitEntries()`, `newComment()`, `editComment()`).
- `js/export.js`: Geschäftsbuch CSV (spreadsheet-safe cells with
  `../shared/js/csv.js`, rules in [`csv-export`](../../openspec/specs/csv-export/spec.md), and the
  book's status line says how many got a leading `'`), JSON backup (version
  1, or 2 with a comment), restore merge (by id, newer `updated` wins, number
  clashes reported, counters never lowered, comments by id only).
- From `tools/shared/` (shared with the confirmation log): `storage.js`
  (IndexedDB, `atomic()` for the numbering), `offline.js` and `sw-core.js`
  (PWA and updates), `callsearch.js`, `repeaterui.js`, `locfield.js` and
  the location lookup, `callbook.js`, `time.js`, `sources.js`, `dom.js`,
  `prefs.js`, the styles `css/tokens.css`, `css/custom.css` and
  `css/bootstrap-theme.css`.
- `scripts/build_notfunk.py` (on `scripts/offline_tool.py`): `precache.js`,
  `build-info.js` and the single-file `notfunk-offline.html` (git-ignored).

The modules follow the single-file bundler rules (`scripts/single_file.py`):
only `import { … } from './x.js'` and unique top-level names.

Tests: `tests/notfunk-model.test.mjs`, `notfunk-numbering.test.mjs`,
`notfunk-comments.test.mjs` (operator comments: numbering, backup, CSV, print),
`notfunk-form.test.mjs` (form and printouts), `notfunk-paperpdf.test.mjs` (the form, Vordruck and book PDFs), `notfunk-offline.test.mjs`
(no external URLs, bundle and precache). Browser tests in
`tests/e2e/notfunk.spec.mjs` and `offline.spec.mjs`.

## Next steps

1. Confirm the open questions below with the Notfunkreferat Wien (and
   through them MD Krisenmanagement). Adapt fields and wording.
2. Funkbuch (quick radio log) next to the message book.
3. Map view (offline basemap, messages by priority/status), KMZ export (#27).
4. Once confirmed: remove the "Entwurf" banner and the "(draft)" in the nav
   and on the tools overview.

## Open questions

To confirm with the Notfunkreferat Wien and the Krisenstab (MD-KS) side:

1. Does the MD-KS Einsatzstab or Einsatzleitstelle have its own
   Meldeaufnahmeformular or rules of procedure (layout, numbering)? Should
   Notfunk deliver on that form, or on its own?
2. Delivery: paper, PDF, CSV, or a staff software? How do messages get to
   the Meldesammelstelle (runner, printout, USB stick)?
3. Is a priority marking wanted? If so, in which wording: staff-style
   (Sofort/Blitz), ITU (MAYDAY/PAN PAN), or ARENA (E/P/R)?
4. Is a DTG used anywhere? (Documents for the staff are in local time for now, and the CSV carries an ISO 8601 timestamp with offset.)
5. Numbering: confirm a Notfunk running number per station (Verbindungsstation /
   K-Vorsorge site / Lichtinsel), next to the staff's Geschäftszahl. Which station code
   format?
6. Is the ARENA Radiogram the current Notfunk Wien standard for formal
   traffic, or only for HF/welfare traffic? Is the Notfunk-Konzept revision
   published?
7. Which identifiers should appear on messages: personal callsign, special
   callsign, location name, or SKKM station callsign?
8. Which standard templates are wanted from Lichtinseln, Verbindungsstationen and
   K-Vorsorge sites: Lagemeldung, Anforderung, Stärkemeldung, requests for help from
   the public?
9. Privacy versus retention: ÖVSV says keep records ≥ 10 years and hand them
   to the authorities. Does that fit the City's data-protection rules for
   personal data in welfare/emergency calls?
10. Is "Achtung Spruch" (verbatim plus read-back) the expected procedure on
    the Notfunknetz Wien? Should read-back be a required field?
