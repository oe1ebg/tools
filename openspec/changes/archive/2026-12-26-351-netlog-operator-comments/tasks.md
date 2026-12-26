## 1. Netlog: model and writes

- [x] 1.1 `model.js`: `isCommentNote()`, the one test for an operator comment; `roundSummary()` (My Turn) and `mentioning()` leave comments out
- [x] 1.2 `ops.js`: `createNote()` with no station writes no contribution and no response; response and task toggles write nothing for a comment; `moveNotes()` keeps a comment without a station
- [x] 1.3 `stats.js` and `history.js` (series card): a comment is no note in any count

## 2. Netlog: entry

- [x] 2.1 `commentform.js` (new): the shared `commentEntry()` for the check-in box (`roster.js`) and the add line (`control.js`); refusal line, save, draft `comment:<form>` restored once per session (`drafts.js` `session()`)
- [x] 2.2 `index.html`, `style.css`: the switch, the comment field, the refusal line of both forms
- [x] 2.3 `notes.js`: "!" in the new-note field: the status line, "Als Frage speichern" disabled, no turn, saved as a comment without the "!", empty not saved

## 3. Netlog: Continuous Log, search, exports

- [x] 3.1 `notes.js` / `clog.js`: the comment row (mark "Kommentar", no response or task button), the count "n Notizen · m Kommentare", the deleted list, the move dialog, `openCommentInLog()`
- [x] 3.2 `search.js` / `searchui.js` / `app.js`: the field "Operator-Kommentare"; a result opens the comment in the log
- [x] 3.3 `export.js` / `exportui.js` / `netpdf.js`: the notes CSV column "Art", the report group, the PDF row

## 4. Netlog: texts and documents

- [x] 4.1 `lang-de.js`, `lang-en.js`: all new texts in both languages; help paragraph "Operator-Kommentare"
- [x] 4.2 `tools/netlog/README.md`: use, data model, the notes CSV columns

## 5. Tests

- [x] 5.1 "A comment while a station is on air", "Backup and restore": `tests/netlog-ops.test.mjs`, `tests/netlog-backup.test.mjs`, `tests/netlog-stats.test.mjs`, `tests/netlog-history.test.mjs`
- [x] 5.2 "A comment typed for OE0QXB", "The "!" removed", "Saved after a reload", "A comment does not put the station on air", "A note and a comment": `tests/e2e/netlog.spec.mjs`
- [x] 5.3 "Delete and restore a comment", "Source of a comment", "A comment in round 1", "A comment is no note": `tests/e2e/netlog.spec.mjs`, `tests/netlog-search.test.mjs`
- [x] 5.4 "One comment" (move dialog): `tests/e2e/netlog.spec.mjs`; "A comment and a note move together": `tests/netlog-ops.test.mjs`
- [x] 5.5 roster: ""!" in the check-in box", "A name is typed", "Backspace back", "Draft after a reload", "NCS ticked, then "!"": `tests/e2e/netlog.spec.mjs`
- [x] 5.6 "A comment in the round" (My Turn): `tests/netlog-ops.test.mjs`
- [x] 5.7 export: "A comment", "Report with a comment", "Two comments between notes": `tests/netlog-export.test.mjs`, `tests/netlog-netpdf.test.mjs`
- [x] 5.8 axe-core WCAG 2.2 A/AA on the forms, the composer line and the log, light, dark and forced colours: `tests/e2e/netlog.spec.mjs`

## 6. Checks

- [x] 6.1 `just test`
- [x] 6.2 `just build`, then the Netlog browser specs in the desktop and mobile projects; `just vnu`
- [x] 6.3 `just spec-validate`, then archive the change
