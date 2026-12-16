## Why

The ADIF editor has no specification, except for its tools panel (`adif-panels`). Its rules are in a README of 1,000 lines, between benchmarks, history and code layout. A part of them is out of date, so a change of the editor has no reliable text to build on or to review against. Issue #245.

## What Changes

- Five new capabilities say what the editor does today. Each requirement was compared with the code and the tests, not only with the README. **No behaviour changes**, and no file with code or tests changes.
- `tools/adif/README.md` keeps the instructions, the code layout, the formats, the measurements and the comparison with other tools. Each rule that is now in a spec is one line with a link.
- The decisions with their reasons move from the README to a `design.md` for each capability.
- `adif-panels`: only the Purpose changes. It links the new capabilities instead of "not specified yet".

Fixes #245. Refs #240.

## Capabilities

### New Capabilities

- `adif-import`: formats, encodings, files with errors, field definitions, resource limits, progress and cancel.
- `adif-validation`: the check against ADIF 3.1.8, the issue codes, the verdict, the list of issues, the marked cells.
- `adif-export`: ADI, ADX, CSV and SOTA CSV, and the decisions before an export.
- `adif-adx`: what only ADX has: refused files, identity of application-defined fields, characters, conversion.
- `adif-editor`: the table, the dates, rows and columns, new and clear, filters, statistics, languages, offline use.

### Modified Capabilities

None.

## Impact

- Tools: ADIF editor (the page, `adif-editor.html`, also in an `<iframe>`).
- Files: `openspec/`, `tools/adif/README.md`, one cell of a table in `tools/shared/README.md`.

Out of scope: corrections of the conflicts below; the shared rules for storage, offline use and accessibility (#241); the ADIF exports of Confirm (#242) and Netlog (#244); new tests; `AGENTS.md` and `openspec/config.yaml`.

## Conflicts (not fixed here)

The specs say what the code does, except for conflicts 1 and 2, which the specs name as open. In these places a document, a rule or another part of the code says something else. Each one needs its own issue or a decision of the owner. "README passage replaced" means: this change puts a link to the spec in place of the wrong passage, so nothing is left to do in the README.

### adif-import

1. **A file that starts with a header field.** For `<PROGRAMID:3>abc<ADIF_VER:5>3.1.8<EOH><CALL:3>ABC<EOR>` the table shows PROGRAMID and ADIF_VER as fields of the first QSO. The check reads them as a header (`HEADER_STARTS_WITH_TAG`). With `<ADIF_VER:…>` as the first field both read a header. The README says that both read a file in the same way. ADIF 3.1.8 IV.A.3 says that such a file has no header.
2. **An `<EOR>` without fields.** For `<CALL:3>ABC<EOR><EOR>` the table gets an empty row. The check ignores the empty record (`EMPTY_RECORD`). The numbers of QSOs are then different, so the issues of all QSOs of the file are in the group "File", without a link and without marked cells, until the first change.
3. The README said that the messages of the limits are in English. They are in German and English. (README passage replaced.)
4. The README said "Escape cancels too". Esc does not cancel in a field outside the table or in a dialog; in a cell it does, see conflict 21. (README passage replaced.)
5. The README says 50 MB for one file in one place and 50 MiB in another. The code has 50 MiB, and the message to the operator says "50 MB".
6. The text over the table while a file is dragged ("drop .adi / .adx file(s)") is only in English. `AGENTS.md` wants both languages.

### adif-validation

7. **Version of ADIF.** The issue, `AGENTS.md`, `openspec/config.yaml` and `docs/data-sources.md` name ADIF 3.1.7. The check, the exports and the page use 3.1.8. Some comments in the code still say 3.1.7.
8. **`ADIF_VER` `3.1.10`** is reported as `INVALID_ADIF_VERSION`, because only one digit is accepted after each point. The README called the declared version "purely informational". (README passage replaced.)
9. The table of codes in the README had `APP_FIELD_TYPE_INCONSISTENT` only as a warning. In ADX it is an error. (README passage replaced.)
10. After a change, a log of ADI files is checked after the conversion to ASCII. Thus an `INVALID_CHARACTER` of the loaded file disappears after any change, but the export still asks for a decision.
11. **Marked cells show the severity only with a colour** and a tooltip. `AGENTS.md` (SC 1.4.1) wants a text, a symbol or a shape.

### adif-export

12. The README said that the `.adi` export "keeps the values exact". It converts to ASCII and removes blanks at the ends, after a decision. (README passage replaced.)
13. The README said that the editor says how many values an ADI export changed. The dialog and the message give the number of affected entries for each field. (README passage replaced.)
14. The README named "ADI or CSV" as the exports after which the page closes without a question. ADX is one too; SOTA CSV is not. (README passage replaced.)
15. The message for declarations with different types says that the export keeps or writes the first type. The export asks which one to use.

### adif-editor

16. **"×" removes a row or a column without a question and without undo.** `AGENTS.md` (SC 3.3.4) wants one of them. Shift+Tab from the first field of a row goes to the "×" of this row, so Enter there deletes the row.
17. **DXCC `001`** is accepted by the check and shown as "001 – CANADA" in the cell, but the statistics count it as "(invalid)".
18. **To sort a column of numbers with additional zeros** (`14.200`, `7.100`) compares them as text: `14.200` is before `7.100`.
19. "new" does not ask when all rows with changes were deleted before.
20. The section "Files" of the README names paths that do not exist (`oe1ebg/tests/…`, `just preview`) and does not name `adx.js`, `conversion.js`, `export-ui.js`, `columns.js`, `statistics.js` and `statistics-ui.js`. A comment in `tools/adif/js/load.js` names a test file that does not exist.

### Found in the review of the pull request

21. **Esc in a cell also cancels a load** (`adif-import`). The comment in `app.js` says that Esc then belongs to the cell. But the cell gives up the focus first, so the page sees no focused control and cancels.
22. **The number of hidden messages is wrong above 200** (`adif-import`). The editor keeps 200 messages and one line with the number of the others. This line is not among the 50 that the page shows, and the number on the page counts only the kept lines: 151 in place of 950 for 1,000 messages.
23. **A DOCTYPE before the root gets the wrong code** (`adif-adx`). The file is refused, but with `ADX_STRUCTURE` and "XML content is not an ADX document.", not with `ADX_PROHIBITED_XML`.
24. **Text directly in a `RECORD` is lost without a message** (`adif-adx`). In `ADX`, `HEADER` and `RECORDS` such text refuses the file.
25. **A deleted QSO stays in the open list of issues** with a "row N" that does nothing, until the next check ends (`adif-validation`). The text "removed from the table" appears only when the list is built in this short time.
26. The README said that the check after a change runs when the browser is idle (`requestIdleCallback`). It starts 150 ms after the last change and runs in slices. (README sentence corrected.)

### Requirements without a test

The line `Tests:` of each requirement says what has no test. The largest gaps: Windows-1252, drag and drop, the refusal of a second load, the tooltips of marked cells, the order after sorting, deletion of a row, the codes of refused ADX files, the second choices OPERATOR and NOTES in the SOTA CSV.
