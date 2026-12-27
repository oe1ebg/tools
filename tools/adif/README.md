# ADIF Editor

A client-side ADIF (ADI/ADX) viewer/editor. Drag-drop a log file in, edit
cells/rows/fields in a table, export a fresh `.adi` or `.adx`. No network
calls, no CDN, nothing to install. The only third-party code is Bootstrap 5.3
(MIT), vendored in this repository, for the user interface. The published page
loads plain ES modules. A generated single-file version (`adif-editor.html`)
runs without a server.

## Specification

The specs say what the editor does. The reasons are in the `design.md`
beside each spec. This README has the code layout, the formats, the
measurements and the comparison with other tools. When they disagree, the
spec is right.

| Spec | Subject |
| --- | --- |
| [`adif-import`](../../openspec/specs/adif-import/spec.md), [design](../../openspec/specs/adif-import/design.md) | loading files: formats, encodings, errors, field definitions, limits, progress, cancel |
| [`adif-validation`](../../openspec/specs/adif-validation/spec.md), [design](../../openspec/specs/adif-validation/design.md) | the check, the issue codes, the verdict, the list of issues |
| [`adif-export`](../../openspec/specs/adif-export/spec.md), [design](../../openspec/specs/adif-export/design.md) | ADI, CSV and SOTA CSV, decisions before an export |
| [`adif-adx`](../../openspec/specs/adif-adx/spec.md), [design](../../openspec/specs/adif-adx/design.md) | ADX: refused files, application-defined fields, conversion |
| [`adif-editor`](../../openspec/specs/adif-editor/spec.md), [design](../../openspec/specs/adif-editor/design.md) | the table, dates, rows and columns, filters, statistics, languages |
| [`adif-panels`](../../openspec/specs/adif-panels/spec.md) | the panel "tools" |

## Why this exists / process

Why an own editor, and not a logger, a website or a notebook: [design](../../openspec/specs/adif-editor/design.md).

**Format handling:** [`adif-import`](../../openspec/specs/adif-import/spec.md).

**Verified before handoff** (Node, outside the browser, since this is pure
string logic with no DOM dependency):
- Round-trip: parse → serialize → re-parse produces an identical record set.
- Headered and headerless input both parse correctly.
- Files with no final `<EOR>` recover the trailing record with a warning.

**Editing:** [`adif-editor`](../../openspec/specs/adif-editor/spec.md). How it is made:
- Cells are `contenteditable="plaintext-only"` where supported, so pasted
  text brings no markup.
- Which fields get a select or suggestions, and their options:
  `js/enum-options.js`. The select cells and the suggestion list:
  `js/cell-editors.js`. A select has only its current value until it is used.
  The page fills in the full list on pointer-down, hover or focus, once per select.
- Dates and times: `js/datetime.js`, with the browser's date picker from
  `../shared/js/isodate.js`.
- The parts above the table fold away with `body.compact` (`style.css`).

**Encoding:** [`adif-import`](../../openspec/specs/adif-import/spec.md) (reading), [`adif-export`](../../openspec/specs/adif-export/spec.md) (writing).

**Field definitions** (issue #12): the rules are in [`adif-import`](../../openspec/specs/adif-import/spec.md) and
[`adif-export`](../../openspec/specs/adif-export/spec.md). `parseADIF(…, defs)` (`../shared/js/adif.js`) collects
the header's `USERDEFn` declarations as written and the data type of each
application-defined field. `js/export.js` merges them per loaded file
(`mergeFieldDefs`), and `serializeADIF(…, defs)` writes them back. Without
`defs` the export is the same as before.

**Known gaps** (not implemented, tell us if you want these):
- No in-browser paste-from-clipboard entry point (file/drag-drop only).
- The export does not write back type indicators of the ADIF fields
  (`<CALL:5:S>`), because the spec fixes their type.
- A USERDEF declared with an Intl type (`I`, `G`) is kept, but ADI values
  stay ASCII.
- MY_COUNTRY / MY_COUNTRY_INTL get no dropdown, because the spec data has no
  Country enumeration.
- STATE / MY_STATE: the spec data's import-only list of these values does
  not say for which DXCC entity it holds (BC and NL are valid for Canada,
  import-only for Mexico). So the scoped dropdowns mark nothing
  import-only, and the validator does not report those values either.
- iOS Safari zooms into a focused table cell (select or text). The cells
  keep the table's 14px so that every row has the same height, which the
  virtual table needs.

## Validation

The rules, the **issue codes** and what the page shows are in
[`adif-validation`](../../openspec/specs/adif-validation/spec.md). ADI source syntax uses
`../shared/js/adif-validate.js` (`validateAdif(source)`, pure, no DOM); ADX
uses native XML parsing and the same field/header/cross-field semantics.
Problem cells get `cell-error`, `cell-warning` or `cell-info`. The re-check
waits 150 ms after the last edit (`setTimeout`) and then runs in slices
(`chunkedRun()`).

**Result** of `validateAdif()`:
`{ valid, errors, warnings, infos, issues, records, header, specVersion }`;
an issue is `{ severity, code, message, recordType: 'file'|'header'|'qso',
recordIndex (0-based into records), field, value, offset, line, column }`.

**How it works.** A tolerant scanner reads tags. `parseADIF` reads them the
same way, so the editor and the validator agree on fields and QSOs
(`tests/adif-userdef.test.mjs`). `adifCountsBytes()` (`../shared/js/adif.js`,
also used by `parseADIFAuto`) decides for the whole file if its lengths count
UTF-8 bytes. If they do, the validator reads the file by bytes and reports values and
positions in characters. `../shared/js/adif-spec-data.js` drives the field and
value checks. `scripts/build_adif_spec.py` generates it from the official ADIF 3.1.8
resources archive (`https://adif.org.uk/318/resources`, `exports/csv/`:
data types, fields, enumerations). Run it with `just build-adif-spec`.
The output is committed, so rerun it only for a
new ADIF version. Only the cross-field checks and heuristics are code.
Tests assert the codes, not the wording.

## Cross-checks with other tools

`oe1ebg/tests/adif-crosscheck.test.mjs` runs two independent tools on the
same inputs and expects the same answer to "are there errors?":

- **adifmt** (ADIF Multitool, github.com/flwyd/adif-multitool): types,
  enumerations, ranges (`adifmt validate`)
- **adif-checker** (github.com/k0swe/adif-checker): ADI syntax only (tags,
  lengths, stray bytes), so we compare it with our syntax errors

Inputs: the fixtures, the official test QSOs (whole and per group), the
ADIF editor's export of them (with their USERDEF declarations and typed
`APP_` fields), the editor's export of the fixtures with typed/multiline
user-defined fields and tag-shaped text in values, the confirmation log's
exports (every template), Netlog's check-in exports (repeater, frequency
only, DMR, no radio data), and single invalid values per data type plus
valid edge cases (`NOTES` holding `<EOR>`/`<EOH>`, `COMMENT` holding
`<CALL:4>…`). Both tools read the declared length in these cases, as we do.
Both tools are pinned in `oe1ebg/tests/tools/go.mod` (Dependabot).
`just crosscheck-tools` builds them, and `just crosscheck` runs the test.
Without the tools the test skips. CI builds the tools and requires them
(`ADIF_CROSSCHECK=require`) whenever ADIF code changed (AGENTS.md, *CI
scope*), in the weekly full run, and in every release and weekly data build
(`release.yml`, `data.yml`). CI does not publish a release whose cross-checks fail.

**A disagreement is not automatically our bug.** Look the case up in the
ADIF specification first. Then fix our code, or record the tool's deviation
in the test (the `differs` of the case, with the spec section). The table
lists the deviations recorded so far:

| Input | Us | Tool | Spec |
| --- | --- | --- | --- |
| `<CALL:5>OE1ABC` | ok, `FIELD_LENGTH_MISMATCH` warning (reads `OE1AB`) | adif-checker: error (stray byte), adifmt agrees with us | IV.A.1, IV.A.6: characters outside fields are ignored |
| `<NOTES:20>literal <EOR> insideignored annotation<EOR>` | ok, `RECORD_END_IN_VALUE` warning | adif-checker: error (stray bytes), adifmt agrees with us | IV.A.1, IV.A.6 |
| `<NOTES:7><CALL:5> annotation<EOR>`, `<NOTES:4><EOR> annotation<EOR>` | ok (NOTES `<CALL:5` / `<EOR`), `FIELD_LENGTH_MISMATCH` warning | adif-checker: error (stray bytes), adifmt agrees with us | IV.A.1, IV.A.6 |
| `GRIDSQUARE=SZ88` | `INVALID_GRIDSQUARE` | adifmt: ok | III.A.1: the first pair is A–R |
| `NAME_INTL` in .adi | `INTL_FIELD_IN_ADI` | adifmt: ok | IV.A.1: no Intl types in ADI |
| `CREDIT_SUBMITTED=DXCC:CARD&FAX` | `INVALID_ENUM` | adifmt: ok | III.A CreditList: QSL_Medium values only |
| `ANT_AZ=370` | info | adifmt: error | field ANT_AZ: outside 0–360 is import-only |
| text between records (official test file) | ok | adif-checker: error | IV.A.2 lists Header, Record…, but the spec's own test file has it |
| `COMMENT=Grüße` | `INVALID_CHARACTER` | adif-checker: error too (counts bytes) | ADI is ASCII |

These checks found and fixed one case: an application-defined field without a type
indicator is MultilineString (IV.A.4), not String, so line breaks in it are
valid. Beyond errors, the validator also warns where adifmt is silent:
BAND/FREQ, locator in a city field, newer `ADIF_VER`, unknown fields,
import-only values such as `MODE=C4FM`. For malformed files, adifmt stops at
the first syntax error, and the validator reports every QSO.

## Compliance panel and build provenance

The panel "About ADIF compliance & validation" (`<details id="compliance">`,
`js/compliance.js`, built with `el()`, links from `../shared/js/sources.js`).
What it says is in [`adif-validation`](../../openspec/specs/adif-validation/spec.md). Links to test files point at the
build's commit, so they show the tests that checked this build. The
checks link is `/commit/<sha>/checks`.

The facts come from `build-info.js`, generated (git-ignored) by
`scripts/build_adif.py` next to `adif-editor.html` and inlined into it:
`self.ADIF_BUILD = { commit, version, release, run, adifmt, adifChecker, commitFull }`.
`release` is the tag of a release build (`v0.7.0`, shown before the commit).
It is `null` otherwise, as for the offline tools (`tools/confirm/README.md`).
`commit` is `GIT_SHA` (Justfile, CI) shortened to 7 characters.
`commitFull` is the full SHA (`null` if `GIT_SHA` is short). GitHub resolves
`/commit/<short>` but answers `/commit/<short>/checks` with a 404. So the
checks link needs `commitFull`, and the panel leaves the link out without it.
`version` is a content hash of the
bundle. `run` is `BUILD_RUN_URL` (the Justfile builds it from GitHub
Actions' `GITHUB_SERVER_URL`/`GITHUB_REPOSITORY`/`GITHUB_RUN_ID`, and it is `null`
locally). The build reads the tool versions from `tests/tools/go.mod`. On a dev
server without `build-info.js` the panel says "development build".

The provenance chain of a release: tag → `release.yml` run (builds the
cross-check tools, `just dist`, then every test with
`ADIF_CROSSCHECK=require`) → `build-info.js` names that run and the commit → the panel
links both, plus the commit's checks (the CI runs of the PR/push).
`data.yml` rebuilds work the same way and name their own run.

## Official test QSOs

The resources archive holds test QSOs that use every field and enumeration
value of the spec (minus deleted and import-only ones), one QSO each.
`scripts/build_adif_spec.py` copies them, byte for byte, to
`oe1ebg/tests/fixtures/adif-spec/test-qsos.adi`. The file is committed, so the tests
need no network, and `.gitattributes` keeps CR LF.
`oe1ebg/tests/adif-official.test.mjs` runs on the whole file and on groups
of it (user-defined and application-defined fields, primary and secondary
subdivisions, DXCC entities, contests/credits/awards, QSL and upload
status, bands/frequencies/modes, other fields, with every QSO in exactly one
group), so a failure names the part of the spec. Each run requires:
- the validator: no issue at all
- the editor's export (`parseADIF` → `serializeADIF` with the file's field
  definitions): no issue at all, the USERDEF declarations kept, every
  value unchanged (multiline USERDEF and `APP_` values included).

## Performance

Logs of tens of thousands of QSOs stay usable:

- **Virtualized table body** (`js/table.js`): only the rows in and around
  the visible part (half a screen above and below) exist in the DOM,
  between two spacer rows. Rows have one fixed height (measured), and scrolling
  re-renders the window in a `requestAnimationFrame`. Columns get fixed
  widths from the longest value (a `<colgroup>`), and the table uses
  `table-layout: fixed` and `border-collapse: separate` (see
  *Import, re-check and limits*). So nothing jumps while scrolling, and the
  browser measures no cell contents. One `focusin`/`focusout`/`keydown`/`click` listener on the
  body handles every cell (event delegation with `data-ri`/`data-col`).
  The table commits a cell that is being edited before its row scrolls out.
  Enter and Tab scroll the next row into the window before they focus it.
- **Validation flags per rendered row**: each validation result is indexed
  once (record index → issues, `issuesByIndex` in `js/state.js`). A row
  gets its `cell-*`/`row-*` classes when the table renders it. The issue list
  stops building at 500 issues, and the page builds it only while it is open.
- **Pure hot paths**: `serializeADIF` builds an array, joins it and
  skips empty values early. `adifAscii` returns printable-ASCII values
  without the transliteration chain. The validator's cross-field checks
  look at the few enumerations that depend on another field and use a
  prebuilt band table. `tests/adif-validate-snapshot.test.mjs` proves that the
  validator and the export still give byte-identical output.
- Sorting computes the keys once (numbers, else `Intl.Collator`), sorts an
  index array and permutes the log. Loading appends and collects the
  columns once. The editor recomputes the toolbar statistics once per change
  batch.

`js/state.js` documents the **view contract** for code that changes what
the table shows (search/filter): `records` (the source of truth, and exports
always write all of it), `recordFile` (source file per record), `view`
(record indices in display order, or null) with `setView(v)`, and
`issuesByIndex`.

**Measured** (MacBook, Apple silicon). The pure parts use `node scripts/bench_adif.mjs`
(median of 3). The browser numbers use Playwright in Chromium,
1400×900, file → table + validation shown, and an edit → re-check done
including the 150 ms debounce:

| | before | after |
| --- | --- | --- |
| official test QSOs (6197 QSOs × 180 fields, 1 MB): validate | 114 ms | 33 ms |
| … serialize (ADI export) | 228 ms | 12 ms |
| … edit loop (serialize + validate) | 341 ms | 44 ms |
| … browser: load and render | 4.4 s, 1.12 M cells | 0.13 s, ~60 rows / 10.5 k cells |
| … browser: edit → re-checked | 1.7 s (UI blocked) | 0.29 s |
| synthetic 50 000 QSOs (7.3 MB): validate | 845 ms | 222 ms |
| … serialize | 1838 ms | 107 ms |
| … edit loop | 2701 ms | 329 ms |
| … browser: load and render | did not finish in 10 min | 0.34 s |
| … browser: edit → re-checked | – | 0.49 s |

Validation stays well under 150 ms for 6k QSOs. At 50 000 QSOs one re-check
takes about a third of a second. Since issue #15 it runs in slices on the main
thread (see *Import, re-check and limits*, which also says why there is no
Web Worker).

### Responsiveness baselines (issue #15)

`just bench-ui` (`scripts/bench_ui.mjs`, not part of `just e2e`/CI, needs
`just build`) seeds data into the built tools and measures them in Chromium
(CDP CPU throttling 1x/4x/6x) and WebKit (unthrottled), desktop (1400x900)
and phone viewports (Pixel 7 / iPhone 13), 3 runs, median / p95 over the
samples. The options `--quick`, `--tool`, `--size`, `--adif-size`, `--engine`,
`--throttle`, `--viewport` and `--out` narrow the run. If an operation's result does not
show (saved row, edited cell, finished re-check), the run fails: it drops the samples,
the tables show ERROR and the exit code is 1. The same happens for any uncaught page
error or console error other than two exactly matched known artifacts
(blocked service worker, WebKit's aborted location-data fetch on reload).
`--selftest` proves both with disabled saves and an injected error. Raw numbers go to
`bench-ui.json` (ignored by version control). WebKit has no long-task
observer and Playwright has no heap readout there, so those cells are empty.
`node --expose-gc scripts/bench_adif.mjs 5` adds heap figures to the node
benchmark (sizes 1k/10k/50k/100k as 2nd argument). Its timings are noisy when
the machine is busy, so repeat the run on an idle one.

Measured 2026-10-10 on a MacBook (Apple silicon) in Chromium, with the ADIF editor and a synthetic
log from the official test QSOs (180 fields):

| | 10k QSOs | 50k QSOs |
| --- | ---: | ---: |
| file chosen -> rows + validation shown, 1x | 224 / 227 ms | 606 / 616 ms |
| ... 4x / 6x CPU | 839 / 1297 ms | 2350 / 3557 ms |
| ... WebKit (desktop / iPhone 13) | 597 / 426 ms | 1008 / 834 ms |
| longest task while loading (UI blocked), 1x / 4x / 6x | 168 / 633 / 976 ms | 549 / 2132 / 3207 ms |
| edit commit (Enter) -> next frame, 1x / 4x / 6x | 11 / 37 / 57 ms | 13 / 39 / 60 ms |
| edit -> re-checked (incl. 150 ms debounce), 1x / 4x / 6x | 275 / 617 / 865 ms | 679 / 2261 / 3374 ms |
| JS heap loaded / after edits | 10 / 16 MB | 39 / 71 MB |
| node: heap kept by parsed records + one validation result | 3 + 9 MB | 16 + 45 MB (100k: 33 + 89 MB, RSS up to ~1 GB) |

Findings: parsing and validation run in one task (about as long as the whole
load). At 4x CPU a 50k log blocks the page for 2 s on load and for about 1.5 s
(`serializeADIF` + `validateAdif` in one idle task) after each edit batch.
The edit commit itself stays below 60 ms. Scrolling the virtualized table is
smooth unthrottled (0 frames > 50 ms), but at 4x/6x CPU almost every frame
takes 50-150 ms, independent of log size. The cost is per-row rendering
(180 columns), not the size of the log.

**Enumeration selects** (measured 2026-10-14 on the same machine with `just bench-ui
--tool adif --engine chromium --throttle 1,4 --viewport desktop`, main
before the change / with it, median):

| | 10k QSOs | 50k QSOs |
| --- | ---: | ---: |
| file chosen -> rows + validation shown, 1x / 4x | 135 → 169 / 539 → 661 ms | 377 → 419 / 1551 → 1602 ms |
| longest task while loading, 4x | 112 → 198 ms | 149 → 222 ms |
| rendered DOM nodes | 10 329 → 24 142 | 10 329 → 24 142 |
| scroll frame, 4x (median / p95) | 16.7 / 16.8 → 33.3 / 33.4 ms | 16.7 / 33.3 → 16.7 / 33.4 ms |
| edit commit -> next frame, 4x | 28 → 33 ms | 36 → 40 ms |
| edit -> re-checked, 4x | 454 → 456 ms | 1571 → 1514 ms |

Each enumeration cell of the rendered window is a `<select>` with one
option until it is used. This more than doubles the rendered nodes. The
first render of a log is up to about a quarter slower. Scrolling at 4x CPU
still has no frame over 50 ms, and editing and re-checking are unchanged. If
this grows, the fallback is a text cell that becomes a select on
hover/focus.

### Import, re-check and limits (issue #15)

**Chunked, cancellable import** (`js/load.js`, `../shared/js/chunked.js`).
`parseADIF()`, `validateAdif()` and `serializeADIF()` are thin drivers over
generator versions (`parseADIFSteps()`, `validateAdifSteps()`,
`serializeADIFSteps()`). They are the same code, and they yield a progress value every
few thousand tags/QSOs. So the results are exactly those of the synchronous
functions whatever the pauses (`tests/adif-chunked.test.mjs` compares them
with a pause at every step, and the validator snapshot and the official-QSO and
cross-check tests are unchanged). `chunkedRun()` runs a generator in slices
of about 10 ms and hands the thread back between them with a
`MessageChannel`. It does not use `requestIdleCallback`, which Safari 15.4 lacks and
which only schedules and cannot interrupt. `loadLogFiles()` reads, decodes, parses
and checks the files one after the other and only **returns** what it got.
The editor applies the result (columns, records, validation view, table) in one step
after the last file. So a cancel, or an unexpected error, leaves the loaded
log, its filters and its warnings as they were. What the page shows while it
loads and when it refuses files: [`adif-import`](../../openspec/specs/adif-import/spec.md).

**Chunked re-check after an edit.** The debounced re-check (serialize +
validate) runs in the same slices. A newer edit cancels a running check and
schedules a new one. The editor applies a result only if no edit came after the check
started (a sequence number). So the finished check is always that of the
current log, and it equals what a full `validateAdif()` of the export gives. The check
reads a copy of the list of records with values, so sorting while it runs
cannot change what it sees. "checking… n %" shows the progress. Nobody tried a truly
incremental check (re-validating only the edited QSOs). Issues carry line/column offsets into the exported text, and some findings
are per file (`UNKNOWN_FIELD` counts, the first occurrence of an `APP_` field
decides its type), so an edit can change results anywhere. Chunking keeps the
guarantee "equals a full validation".

**Memory.** The editor asks the validator for a `lean` result: the QSO records
keep only `index`, `offset` and `line` (the editor never reads their fields),
and the validator releases the fields of a QSO as soon as it checks the QSO. A 100 000 QSO
result drops from 89 MB to 6 MB, and the editor's heap after loading 50 000 QSOs
drops from 39 to 16 MB. `maxIssues` keeps at most 100 000 issues per file. The
counts stay exact, and a warning says how many issues the validator did not keep.

**Table scrolling under CPU throttling.** A trace of a scroll at 4x CPU
showed the time in paint (36 ms per frame), pre-paint (20 ms) and layout
(19 ms) of ~8 000 cells, not in JavaScript. `border-collapse: collapse` was
the expensive part (collapsed borders are resolved and painted per table, not
per cell). With `border-collapse: separate; border-spacing: 0` (the same
look: one 1 px border at the right and bottom of each cell),
`table-layout: fixed` (widths from the `<colgroup>`, and `setTableWidth()` sets the table's width
from their sum) and half a screen of overscan instead of
a whole one (about 25 % fewer cells), the median frame at 4x CPU went from
83-100 ms to 33 ms. Horizontal virtualization of the ~180 columns (about ten
times fewer cells) would cut more. It would also change the table's structure for
keyboard navigation, screen readers and tests, and nobody needs it any more.

**Resource limits** (`ADIF_LIMITS` in `js/load.js`): the values and the rules
are in [`adif-import`](../../openspec/specs/adif-import/spec.md). Structure issues may use half of the budget of kept
issues, and per-field issues may use the rest.

They follow from what a load takes (node, one parse + check in a fresh
process): about 20 MB of peak memory per MB of file, 244 MB for 50 000 QSOs
(7 MB), 600 MB for 200 000, and 1.4 GB for 500 000 (73 MB, 4.4 M fields). This is about
the most a desktop tab survives. Phones have less room, so for them the
limits are a ceiling, not a promise. Real logs are far below (a 10 000 QSO
log has about 90 000 fields). Derived calculations (sorting, column widths,
statistics, the comment template, exports) are linear in the log, and the
limits bound the log. The table only ever builds its window.

Details of how the limits count:

- The check of how a non-ASCII file's lengths count reads the file both ways
  without building records or values (it needs only the limits and the count
  of unclean ends). The real parse enforces the value limit.
- The validator's scanner yields by scanned work, so a long malformed stretch
  neither piles up memory nor blocks the page. The validator only counts findings beyond the issue
  budget, and a second and later `<EOH>`.
- Not bounded by the limits: the line index (`avLineIndex`) and the byte to
  character map of a byte-counted file (`avByteToChar`) grow with the size of
  the file (at most 50 MB), not with the number of QSOs or issues.
- `maxWarnings` (like the other limits) applies only where the caller
  passes `limits` to `parseADIFSteps()`. The plain `parseADIF()` without them keeps
  every warning.

**No Web Worker:** the reasons are in the [design](../../openspec/specs/adif-import/design.md) of `adif-import`.

**Measured** 2026-10-11 on the same machine and with the same configurations
as the baselines above (`just bench-ui --tool adif`, 3 runs, median, where before =
`origin/main` at f06ff35). Chromium ran with CDP CPU throttling and WebKit
unthrottled. The tables show "before -> after":

| 50 000 QSOs | chromium 1x | 4x | 6x | webkit desktop | webkit iPhone 13 |
| --- | ---: | ---: | ---: | ---: | ---: |
| file chosen -> rows + validation shown (ms) | 606 -> 594 | 2627 -> 2512 | 3549 -> 3793 | 1038 -> 722 | 829 -> 683 |
| load: longest task (ms) | 549 -> 62 | 2393 -> 254 | 3224 -> 377 | n/a | n/a |
| scroll: median frame (ms) | 17 -> 17 | 100 -> 33 | 133 -> 50 | 67 -> 17 | 28 -> 17 |
| scroll: frames over 50 ms (of 89) | 0 -> 0 | 84 -> 0 | 88 -> 11 | 89 -> 0 | 0 -> 0 |
| edit commit -> next frame (ms) | 16 -> 11 | 42 -> 29 | 56 -> 38 | 62 -> 9 | 21 -> 9 |
| edit -> re-checked, incl. 150 ms debounce (ms) | 693 -> 694 | 2361 -> 2410 | 3295 -> 3576 | 577 -> 666 | 603 -> 692 |
| edit -> re-checked: longest task (ms) \* | 546 -> 0 | 2046 -> 134 | 3138 -> 198 | n/a | n/a |
| JS heap loaded / after edits (MB) | 39 / 71 -> 16 / 24 | same | same | n/a | n/a |

| 10 000 QSOs | chromium 1x | 4x | 6x | webkit desktop | webkit iPhone 13 |
| --- | ---: | ---: | ---: | ---: | ---: |
| file chosen -> rows + validation shown (ms) | 227 -> 205 | 976 -> 878 | 1360 -> 1300 | 623 -> 276 | 437 -> 236 |
| load: longest task (ms) | 172 -> 0 | 715 -> 186 | 1016 -> 268 | n/a | n/a |
| scroll: median frame (ms) | 17 -> 17 | 83 -> 33 | 133 -> 50 | 67 -> 17 | 28 -> 17 |
| scroll: frames over 50 ms (of 89) | 0 -> 0 | 86 -> 0 | 89 -> 12 | 88 -> 0 | 0 -> 0 |
| edit commit -> next frame (ms) | 13 -> 8 | 46 -> 24 | 73 -> 35 | 60 -> 9 | 21 -> 7 |
| edit -> re-checked, incl. 150 ms debounce (ms) | 275 -> 263 | 639 -> 638 | 904 -> 901 | 275 -> 269 | 257 -> 261 |
| edit -> re-checked: longest task (ms) \* | 125 -> 0 | 437 -> 0 | 665 -> 0 | n/a | n/a |
| JS heap loaded / after edits (MB) | 10 / 16 -> 5.5 / 7.4 | same | same | n/a | n/a |

\* `bench-ui` gained this line with the change. We took the "before" values
with the same page-side long-task probe on an unchanged build of `origin/main`
(a profiling script, one run). The Chromium phone-viewport rows follow the
desktop ones (50 000 QSOs at 4x: scroll median 50 -> 17 ms, load longest task
2181 -> 259 ms). The full tables are in the pull request.

Trade-offs: the time until the table shows is about the same. It is up to 7 % longer
at 6x CPU for 50 000 QSOs (the slices and their hand-backs cost a little).
What changed is that the page answers while it loads (longest task 549 -> 62
ms at 1x, 3224 -> 377 ms at 6x), shows progress and can be cancelled. The
re-check as a whole is not faster, but it no longer blocks (frames during a
50 000 QSO re-check at 4x stay below 30 ms at the 95th percentile). Two parts
remain in one task: the end of a load (columns, widths, the first window,
~60 ms at 1x) and the end of a check (indexing the result, up to ~200 ms at
6x). The synchronous functions are not slower (`node scripts/bench_adif.mjs`,
50 000 QSOs: validate 420 -> 397 ms, parse 73 -> 67 ms, serialize 180 -> 172
ms, within noise). Memory after a load is lower (lean results). The peak while
reading is unchanged (the validator materializes the tokens before it checks
them), and this is what the limits are for.

## ADIF version compliance

The tool targets and declares **ADIF 3.1.8** (https://www.adif.org/318/ADIF_318.htm)
— keep this in sync if the project adopts a newer ADIF version (rules for
the declared version: [`adif-import`](../../openspec/specs/adif-import/spec.md), [`adif-export`](../../openspec/specs/adif-export/spec.md)):
- The field picker and column-header inline help are backed by ADIF 3.1.8's
  own machine-readable field export (`adif.org.uk/318/resources` →
  `exports/csv/fields.csv`), transformed offline into an embedded JS data
  table (name/type/description for all ~181 QSO-record fields) — not
  hand-typed from memory, so it stays accurate to the spec. Re-run that
  transform against the new export if/when the target version changes.

## Languages

[`adif-editor`](../../openspec/specs/adif-editor/spec.md), "German and English". Both texts sit where the code builds a text:
`tx('ADIF valid', 'ADIF gültig')` from `../shared/js/i18n.js`. Static HTML
has `data-de`, `data-de-title`, `data-de-aria-label`, `data-de-placeholder`,
and the help has one block per language (`data-lang-only`). That covers the
whole interface and every message: the validator's
(`../shared/js/adif-validate.js`), the parser's (`../shared/js/adif.js`),
loading, ADX, export decisions and statistics. Issue **codes** stay the
same in both languages. Numbers use the language's separators (6,202 /
6.202). In Node the language is English, so the tests and snapshots read
the English texts. `tests/i18n.test.mjs` and `tests/e2e/adif-i18n.spec.mjs`
check German.

## Column order

[`adif-editor`](../../openspec/specs/adif-editor/spec.md), "Core fields first". The order is in `js/columns.js`.

## Exports

[`adif-export`](../../openspec/specs/adif-export/spec.md). The guard against spreadsheet formulas is
`../shared/js/csv.js`. Its rules are in [`csv-export`](../../openspec/specs/csv-export/spec.md).

The SOTA V2 CSV is the format SOTA's own database importer expects
(`V2,<call>,<summit>,<date>,<time>,<band>,<mode>,<call>,<summit>,<comment>`),
verified against sotadata.org.uk's own docs. SOTA's database also accepts
standard ADIF directly through `MY_SOTA_REF`/`SOTA_REF`/`COMMENT`. The CSV export
exists as an alternative for people who prefer it, not because ADIF import
does not work.

The comment template of the "tools" panel is in [`adif-editor`](../../openspec/specs/adif-editor/spec.md).

## Search & filter

[`adif-editor`](../../openspec/specs/adif-editor/spec.md), "Search and filters change only the view" and the next
requirements.

`js/filter.js` is pure (`computeView(records, state, ctx)` returns the
record indices to show, or `null` for all) and tested in
`oe1ebg/tests/adif-filter.test.mjs`. `js/filter-ui.js` is the bar. The
filter sets the view (`js/state.js`, `setView`) when the filter, the
validation result, the loaded files or the columns change. After adding,
deleting or sorting rows, the editor remaps the view and does not filter again. The
record holding the focus always stays in the view.

## Files

- `index.html` — markup, with Bootstrap's classes. `style.css` — only what
  Bootstrap and the shared theme layer lack (the virtual table, the cell
  editors, the fold-away layout). The table's font size is set on `#drop`,
  where `measureFont()` (`js/app.js`) measures it for the column widths.
  Served at the pretty URL `/tools/adif/` on oe1ebg.at. Loads `js/app.js`
  as an ES module, so a web server must serve it over http (`just preview`, or
  any static server on `oe1ebg/tools/`).
- `js/compliance.js` — the compliance panel (see *Compliance panel and
  build provenance*). `oe1ebg/tests/adif-compliance.test.mjs` tests its pure parts.
- `build-info.js` — generated by `scripts/build_adif.py`, git-ignored.
- `js/load.js` (loading files in slices: progress, cancel, the resource
  limits, pure, tested in `oe1ebg/tests/adif-chunked.test.mjs`),
  `../shared/js/chunked.js` (the slice runner),
  `js/app.js` (table rendering, editing, validation display, applying a
  loaded file, toolbar), `js/state.js` (the log, the view and the issue index:
  the view contract), `js/table.js` (the virtualized table body),
  `js/export.js` (ADI,
  CSV and SOTA CSV export, pure, unit-tested in `oe1ebg/tests/adif.test.mjs`),
  `js/fields.js` (ADIF 3.1.8 field reference data), `js/filter.js` +
  `js/filter-ui.js` (search & filter, see above), `js/enum-options.js`
  (which cells get a dropdown or suggestions and their options, pure,
  tested in `oe1ebg/tests/adif-enum-options.test.mjs`), `js/cell-editors.js`
  (the select cells and the suggestion list), `js/datetime.js` (ISO
  display and input of date and time fields, pure apart from the picker,
  tested in `oe1ebg/tests/adif-datetime.test.mjs`).
- `../shared/js/adif.js` — ADI parsing and field encoding, shared with the
  confirmation log's ADIF export.
- `../shared/js/adif-validate.js` + `../shared/js/adif-spec-data.js` — the
  validator and its generated spec data (see *Validation*), tested in
  `oe1ebg/tests/adif-validate.test.mjs` with the fixtures in
  `oe1ebg/tests/fixtures/adif/`, their output pinned by
  `oe1ebg/tests/adif-validate-snapshot.test.mjs`.
- `oe1ebg/scripts/bench_adif.mjs` — timing of parse, validate and
  serialize (see *Performance*).
- `adif-editor.html` — generated by `scripts/build_adif.py`
  (`just build-adif`, part of `build`), git-ignored: the whole editor
  in one HTML file, modules inlined (`scripts/single_file.py`). This is the
  "open directly in any browser, no server required" version, linked as
  "single file ↓" in the page header.

The source lives in `tools/adif/` and is copied into the bundle
(`site/tools/adif/`) at build time by `scripts/build_site.py`, without this
README.

## Zensical integration

Zensical (and MkDocs, which it stays compatible with) copies any non-Markdown
file under your `docs_dir` straight through to the built site. Two ways to
use the single-file `adif-editor.html` on another site:

**1. Standalone page.** Drop it in, for example:
```
docs/tools/adif-editor.html
```
Builds to `yoursite.org/tools/adif-editor.html`, no Material theme chrome.

**2. Embedded in a themed page**, keeping the tool in its own document so its
CSS can never collide with Material's site-wide styles in either direction:
```html
<iframe src="/tools/adif-editor.html"
        style="width:100%;height:85vh;border:1px solid var(--md-default-fg-color--lightest);"
        loading="lazy"></iframe>
```
Drag-and-drop works normally through the iframe — the browser delivers the
drop event to whatever document is under the cursor, so no `postMessage`
bridging is needed.

## License

The editor's own code: do whatever you want with it. The only external code
is Bootstrap (MIT), vendored in `../shared/vendor/bootstrap/` with its
licence and inlined into `adif-editor.html`. The licence text is in that file
too, at the end of the help (`<!-- ADIF-LICENSES -->` in `index.html`).

## Log statistics

[`adif-editor`](../../openspec/specs/adif-editor/spec.md), "Summary of the log" and the next requirements.
Calculations run in slices, coalesced after committed changes. The page
calculates the details only while they are open.

The official 3.1.8 fixture has 6,202 QSOs, 6,008 distinct reported calls,
33 bands, 49 modes, 180 populated fields, 340 DXCC entities and a QSO_DATE range
of 1970-01-01–2026-09-05. The retained 3.1.7 fixture's separate expectations
remain covered by `tests/adif-statistics.test.mjs`.

Local calculation benchmark (Node 26.11.1, Apple silicon, five warm samples):
old band/mode summary / new overview / full details medians were 0.41 /
2.67 / 10.06 ms on 6,202 official records, and 1.33 / 13.55 / 57.48 ms on
50,000 synthetic records (CALL, BAND, MODE, QSO_DATE, TIME_ON, FREQ, DXCC).
These measure pure calculation, not DOM rendering. The UI runs the calculation in 10 ms
slices and omits details while collapsed.

## ADX import, validation and conversion (#24)

[`adif-adx`](../../openspec/specs/adif-adx/spec.md). The decisions before an export are in [`adif-export`](../../openspec/specs/adif-export/spec.md).

Firefox's native DOMParser emits an unavoidable console diagnostic for
malformed XML. The corresponding browser test registers that specific
diagnostic with an exact expected count. Other console/page errors, CSP
violations and unstubbed requests still fail tests.

Custom Number ranges accept the full ADIF decimal spelling (including `.5`
and `2.`), with bounds checked before and after conversion. Go cross-checks
cover these boundaries. Characters outside the BMP become `??` in an ASCII
conversion.

Native XML parsing is one synchronous browser operation, bracketed by progress
and cancellation checks. Traversal, record validation, preflight and writing run
in cancellable slices. Cancellation cannot interrupt the native parse itself.
The 50 MiB file ceiling remains unchanged. XML temporarily holds a native DOM as well as decoded records, so the ADI memory estimates do not establish an ADX peak-memory guarantee. The build bundles no runtime XSD engine, and
no imported document can trigger a schema/DTD/network fetch.

### Independent XML checks and upstream deviations

Official fixture/schema sources: [3.1.8 resources](https://adif.org.uk/318/ADIF_318_Resources.htm),
[generic import schema](https://adif.org.uk/318/adx318generic.xsd),
[export schema](https://adif.org.uk/318/adx318.xsd). The repository holds all of them unchanged.
`build-adif-spec` now refreshes ADI/ADX fixtures and both schemas. `--zip` and
`--schemas-dir` support fully local regeneration. `just xmlcheck` installs locked
test-only lxml and checks schemas offline. `ADIF_XMLCHECK=require` prevents skips.

Both official schemas (3.1.8.0, 2026-09-26) contain `(?=[a-zA-Z])` lookahead in
`Secondary_Administrative_Subdivision_Enumeration_Alt`. That is outside XML
Schema 1.0 regular-expression syntax, so libxml2 refuses to compile them.
`scripts/check_adx_schema.py` keeps the originals unchanged, removes only those
two lookaheads in memory for XSD compilation, and additionally checks the
**original** expression on CNTY_ALT/MY_CNTY_ALT in Python. Unexpected non-XSD
patterns fail. Regression cases require rejection of repeated/trailing
spaces/dashes, retaining the original constraint alongside the XSD checks.
This follows the intent of the spec's subdivision type and its documented
schema version. It is an upstream schema-compatibility deviation, not a relaxed
application validator. [Specification](https://adif.org.uk/318/ADIF_318.htm#ADX_Schemas)

The schemas intentionally omit advisory CONTEST_ID/SUBMODE enumeration checks.
They also omit STATE/MY_STATE, several USERDEF name/reference/type/restriction
checks, APP contents against TYPE, and duplicate fields. The browser's shared
semantic checks remain necessary. ADI→ADX→XSD adds an independent structural and
value check of the recovered/exported representation, but cannot prove original
ADI tag lengths, boundaries, encoding or recoverability. Original ADI source
checks, snapshots and Go cross-checks remain separate required gates.
