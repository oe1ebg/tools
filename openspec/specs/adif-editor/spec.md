# adif-editor Specification

## Purpose

This spec covers the table and the tools around it in the ADIF editor. It says how operators change a log cell by cell, find and filter QSOs, read the statistics, and start or clear a log. Operators use it to correct a log before an upload, often with the keyboard only and with logs of tens of thousands of QSOs.

Scope: ADIF editor, also as the single file `adif-editor.html`. How the editor loads, checks and saves files is in [adif-import](../adif-import/spec.md), [adif-validation](../adif-validation/spec.md) and [adif-export](../adif-export/spec.md). The panel "Werkzeuge" / "tools" as a control is in [adif-panels](../adif-panels/spec.md), and the format of dates and times is in [date-time-format](../date-time-format/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Cells are edited in place

A cell SHALL take plain text only, and the editor SHALL store its value when the focus leaves the cell. The keyboard SHALL reach and change each cell. To go through cells without a change SHALL NOT change a value. (WCAG 2.1.1, 2.1.2, 2.4.3.)

Tests: `tests/e2e/adif.spec.mjs` ("enumeration cells are selects: …", "stored values are kept …", "a large log loads fast, …", "remove a row or a column: after a no, …": Shift+Tab to "×"). Shift+Tab to the row above: no test.

#### Scenario: Keys in a cell

- **WHEN** the operator presses a key of this table in a cell
- **THEN** the key has this effect:

| Key | Effect |
| --- | --- |
| Enter | stores the value and goes one row down. In the last row it only leaves the cell |
| Esc | restores the value from before the change and leaves the cell |
| Tab | stores the value and goes to the next field, or at the end of a row to the first field of the next row |
| Shift+Tab | stores the value and goes to the field before. At the first field of a row it goes to the button "×" ("delete row N" / "Zeile N löschen") of the same row. From there it goes to the last field of the row above |

Enter on this button opens the question of "Rows and columns can be removed".

### Requirement: A row has one line

A value that is too long for its cell SHALL end with "…", and a line break SHALL show as "¶". The cell SHALL show the full value while it has the focus. Line breaks of a loaded value SHALL stay.

Tests: `tests/e2e/adif.spec.mjs` ("a value of 30 characters is not cut by its column"). "¶" and the full value: no test.

#### Scenario: Address with three lines

- **WHEN** ADDRESS has three lines
- **THEN** the cell shows them in one line with "¶" between them, and the export still has three lines

### Requirement: Selection lists for enumerated fields

A field that accepts only the values of an ADIF enumeration (such as BAND, MODE, DXCC and the QSL fields) SHALL be a selection list. A user-defined field of type E with values SHALL also be a selection list. The first option SHALL be empty and SHALL remove the field from the QSO. The list SHALL NOT offer import-only values. (ADIF 3.1.8 II.B, III.B.)

Tests: `tests/adif-enum-options.test.mjs`; `tests/e2e/adif.spec.mjs` ("enumeration cells are selects: …").

#### Scenario: List of entities

- **WHEN** the operator opens the list in a DXCC cell
- **THEN** it has "291 – UNITED STATES OF AMERICA", and a deleted entity has "(deleted)" / "(gelöscht)"

### Requirement: A selection list is a cell like the others

A list SHALL store its value when the focus leaves, with Enter or with Tab, and not at each step with the arrow keys. Esc SHALL restore the value. Each list SHALL have a name with the field and the row, such as "BAND, row 1" / "BAND, Zeile 1". (WCAG 4.1.2.)

Tests: `tests/e2e/adif.spec.mjs` ("enumeration cells are selects: …", "a select changed and exported …").

#### Scenario: Choose a band

- **WHEN** the operator chooses `40m` in a BAND cell and presses Enter
- **THEN** BAND is `40m`, and the focus is in the BAND cell one row below

### Requirement: Showing a value never changes it

A list SHALL show a stored value that is not one of its options, with its own spelling and a reason. A value that differs only in upper and lower case, or a DXCC code with leading zeros, SHALL keep its spelling without a reason. (Issue #12.)

Tests: `tests/adif-enum-options.test.mjs` ("invariant: …", "stored values that are not offered …"); `tests/e2e/adif.spec.mjs` ("stored values are kept as they are: …").

#### Scenario: Old mode

- **WHEN** a log has MODE `PSK31` and the operator goes through the cell with Tab
- **THEN** the cell shows "PSK31 (import-only)" / "PSK31 (nur Import)", and the export has MODE `PSK31`

#### Scenario: Other reasons

- **WHEN** a stored value is not in the enumeration, not in the USERDEF declaration, or not in the list of the DXCC entity
- **THEN** the reason is "(not in ADIF 3.1.8)" / "(nicht in ADIF 3.1.8)", "(not declared in USERDEF)" / "(nicht in USERDEF deklariert)" or, for example, "(not listed for DXCC=291)" / "(nicht aufgeführt für DXCC=291)"

### Requirement: STATE and CNTY follow the DXCC entity

STATE and CNTY SHALL be selection lists in a row whose DXCC has a list in the ADIF data, and text cells in other rows. MY_STATE and MY_CNTY SHALL follow MY_DXCC in the same way. After a change of DXCC the cells of that row SHALL change at once, and the stored values SHALL stay. (ADIF 3.1.8 III.B.12, III.B.22.)

Tests: `tests/adif-enum-options.test.mjs` ("scoped lists: …"); `tests/e2e/adif.spec.mjs` ("STATE is a select only where the DXCC has a list; …").

#### Scenario: DXCC is changed

- **WHEN** a row has DXCC `291` and STATE `CA`, and the operator changes DXCC to an entity without a list
- **THEN** STATE is a text cell with `CA`

### Requirement: Suggestions for CONTEST_ID and SUBMODE

CONTEST_ID and SUBMODE SHALL be text cells with a list of suggestions, because ADIF also accepts other values there. SUBMODE SHALL offer only submodes of the MODE of the row, and none for a mode without submodes. It SHALL offer all submodes when the row has no MODE or an unknown one. (ADIF 3.1.8 III.B.5, III.B.25.)

Tests: `tests/adif-enum-options.test.mjs` ("suggestions: …"); `tests/e2e/adif.spec.mjs` ("CONTEST_ID and SUBMODE: …").

#### Scenario: Submode of SSB

- **WHEN** MODE is `SSB` and the operator opens the list in SUBMODE
- **THEN** the list has `LSB` and `USB`

#### Scenario: Own contest name

- **WHEN** the operator types `MY-CLUB-TEST` in CONTEST_ID and presses Enter
- **THEN** CONTEST_ID is `MY-CLUB-TEST`, and the check reports only the warning `NONSTANDARD_ENUM_VALUE`

### Requirement: Use of the suggestions

The list SHALL show values that have the typed text, without regard to case, those that start with it first. It SHALL show at most 30 and then how many more there are. The focus SHALL stay in the cell, and a click SHALL take a value. (WAI-ARIA APG combobox; WCAG 4.1.2.)

Tests: `tests/adif-enum-options.test.mjs` ("suggestions: …"); `tests/e2e/adif.spec.mjs` ("CONTEST_ID and SUBMODE: …").

#### Scenario: Keys for the suggestions

- **WHEN** the operator presses a key of this table in the cell
- **THEN** the key has this effect:

| Key | Effect |
| --- | --- |
| ↓ | opens the list. ↑ and ↓ move in it, and the value is announced with its position ("ARRL-10, 1 of 3" / "ARRL-10, 1 von 3") |
| Enter | takes the marked value, or the typed text when nothing is marked, and goes down |
| Esc | closes the list. A second Esc restores the value |
| Tab | closes the list and goes on |

#### Scenario: Many contests

- **WHEN** the typed text is in more than 30 contests
- **THEN** the list ends with "… n more" / "… n weitere"

### Requirement: Dates and times in the table

The date fields of ADIF, TIME_ON and TIME_OFF SHALL show ISO 8601 and SHALL store the ADIF form. User-defined and application-defined fields of type D or T SHALL do the same. The editor SHALL store other text as typed, and the check reports it. (ADIF 3.1.8 III.A; [date-time-format](../date-time-format/spec.md).)

Tests: `tests/adif-datetime.test.mjs`; `tests/e2e/adif.spec.mjs` ("date and time cells show and take ISO, …").

#### Scenario: Accepted forms

- **WHEN** the operator types a form of this table
- **THEN** the cell stores and shows:

| Typed | Stored | Shown |
| --- | --- | --- |
| `2026-09-01`, `2026-9-1`, `2026.9.1`, `2026/9/1`, `20260901` | `20260901` | `2026-09-01` |
| `12:00`, `1200` | `1200` | `12:00` |
| `9:05` | `0905` | `09:05` |
| `12:00:30`, `120030` | `120030` | `12:00:30` |

#### Scenario: Text that is not a date

- **WHEN** the operator types `yesterday` in QSO_DATE
- **THEN** the cell keeps `yesterday`, and the check reports `INVALID_DATE`

#### Scenario: Stored value that is not the ADIF form

- **WHEN** a file has QSO_DATE `2026-09-02` and the operator goes through the cell without a change
- **THEN** the value stays `2026-09-02`

### Requirement: Calendar in a date cell

A date cell with the focus SHALL have a calendar button, which is not a Tab stop. Alt+↓ SHALL do the same. The editor SHALL store at once a date that the operator picks. Browsers without a calendar are in [date-time-format](../date-time-format/spec.md).

Tests: `tests/e2e/adif.spec.mjs` ("a date cell has a calendar button; …").

#### Scenario: Pick a date

- **WHEN** the operator picks 1 September 2026
- **THEN** the cell shows `2026-09-01` and stores `20260901`

### Requirement: Rows and columns can be added

"+ row" / "+ Zeile" SHALL add an empty row at the end, with the focus in it, also when a filter is active. "+ field" / "+ Feld" SHALL add a column with the typed name in upper case. A name must start with a letter and have only letters, digits and `_`. (WCAG 3.3.1.)

Tests: `tests/e2e/adif.spec.mjs` ("CONTEST_ID and SUBMODE: …", "new: …": a new column). A new row, a wrong name: no test.

#### Scenario: Wrong name of a field

- **WHEN** the operator types `MY-FIELD` and presses "+ field" / "+ Feld"
- **THEN** the editor adds no column, and a message says ""MY-FIELD" is no valid ADIF field name (letters, digits and _ only)." / "„MY-FIELD“ ist kein gültiger ADIF-Feldname (nur Buchstaben, Ziffern und _)."

### Requirement: Rows and columns can be removed

"×" SHALL remove a row, or a column with its declaration and its values in all QSOs, also those that a filter hides. It SHALL always ask first, by mouse and by keyboard, and say that the removal cannot be undone. After a no the log, its declarations and its state "not exported" SHALL be as before. Each "×" SHALL have a name with the row or the field. (WCAG 3.3.4; issue #281.)

Tests: `tests/e2e/adif.spec.mjs` ("remove …"); `tests/adif-userdef.test.mjs` (declaration).

#### Scenario: Remove a row

- **WHEN** the operator presses "×" of row 2, which has the callsign OE3XYZ
- **THEN** the editor asks "Delete row 2?" / "Zeile 2 löschen?" with "This removes the QSO with OE3XYZ from the log. This cannot be undone." / "Das entfernt das QSO mit OE3XYZ aus dem Log. Das kann nicht rückgängig gemacht werden." and the buttons "Cancel" / "Abbrechen" and "Delete" / "Löschen"

#### Scenario: Remove a column

- **WHEN** the operator presses "×" in the header of the user-defined field MYCLASS and then "Remove" / "Entfernen" in "Remove column MYCLASS?" / "Spalte MYCLASS entfernen?"
- **THEN** the column is gone, and the next export has neither its values nor its declaration

#### Scenario: No with the keyboard

- **WHEN** the operator goes with Shift+Tab from the first cell of row 2 to "×", and presses Enter and then Esc
- **THEN** the next export is the same as without these keys, and the focus is on "×" of row 2

#### Scenario: No for a user-defined field

- **WHEN** the operator presses "×" in the header of a field with a USERDEF declaration and then "Cancel" / "Abbrechen"
- **THEN** the column is at its place, and the next export has the same values and the same declaration as before

#### Scenario: Removal with an active filter

- **WHEN** a filter hides row 2, and the operator presses "×" of row 3 and then "Delete" / "Löschen"
- **THEN** only the QSO of row 3 is gone, the filter is still active, and the export has the QSO of row 2

#### Scenario: Question for a column with an active filter

- **WHEN** a filter is active, 4 QSOs have a value in MYCLASS, and the operator presses "×" in the header of MYCLASS
- **THEN** the question says "This removes the field and its values from the whole log (4 QSOs have a value), also from QSOs that the filter hides. This cannot be undone." / "Das entfernt das Feld und seine Werte aus dem ganzen Log (4 QSOs haben einen Wert), auch aus QSOs, die der Filter ausblendet. Das kann nicht rückgängig gemacht werden."

#### Scenario: Names for screen readers

- **WHEN** a screen reader reads the buttons "×" of row 2 and of the column NOTES
- **THEN** their names are "delete row 2" / "Zeile 2 löschen" and "remove column NOTES" / "Spalte NOTES entfernen"

### Requirement: The table can be sorted

A click on the name of a column SHALL sort the log by this field, and a second click SHALL reverse the order. The editor SHALL sort numbers in their short form as numbers, and other values as text. The header SHALL have the direction in `aria-sort`. To sort SHALL NOT count as a change of the log. (WCAG 1.3.1, 4.1.2.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("colliding APP identities …"). Order, numbers, `aria-sort`: no test.

#### Scenario: Sort by frequency

- **WHEN** FREQ has `144.3`, `14.2` and `7.1` and the operator clicks FREQ
- **THEN** the rows are in the order `7.1`, `14.2`, `144.3`

#### Scenario: Numbers with additional zeros

- **WHEN** FREQ has `7.100` and `14.200` and the operator clicks FREQ
- **THEN** the rows are in the order `14.200`, `7.100`, because the editor compares these values as text (see the proposal of change 245, conflict 18)

### Requirement: Core fields first

The table SHALL show the core fields first and then the other fields in the order of the file. "core fields first" / "Kernfelder zuerst" and "file order" / "wie in der Datei" SHALL switch the order. The choice SHALL stay on this device and SHALL NOT change an export. (Issue #108, B4.)

Tests: `tests/adif-columns.test.mjs`; `tests/e2e/adif.spec.mjs` ("core fields first in the table, …").

#### Scenario: Order of the core fields

- **WHEN** a log has all core fields
- **THEN** the table starts with CALL, QSO_DATE, TIME_ON, TIME_OFF, BAND, FREQ, MODE, SUBMODE, RST_SENT, RST_RCVD, NAME, QTH, GRIDSQUARE

#### Scenario: Log that starts with other fields

- **WHEN** a file has the fields in the order COMMENT, CALL, QSO_DATE
- **THEN** the table shows CALL, QSO_DATE, COMMENT, and the export has COMMENT, CALL, QSO_DATE

### Requirement: A new log

"new" / "neu" SHALL start a log with the columns CALL, QSO_DATE, TIME_ON, BAND, FREQ, MODE, RST_SENT and RST_RCVD. The new log SHALL have one empty row, the focus on CALL and the file name `new.adi`. When the log has QSOs and changes that are not exported, the editor SHALL ask first. (WCAG 3.3.4.)

Tests: `tests/e2e/adif.spec.mjs` ("new: an empty log at once, …").

#### Scenario: Log with changes

- **WHEN** the log has a change that is not exported, and the operator presses "new"
- **THEN** the editor asks "Start a new log?" / "Neues Log beginnen?" with "Discard and start new" / "Verwerfen und neu beginnen"

### Requirement: Clear the editor

"clear…" / "leeren…" SHALL always ask first. The question SHALL give the number of QSOs and SHALL say when changes are not exported. After a yes the log, its files, definitions, filters, messages and the sort order SHALL be gone. The file name SHALL then be `export.adi`, and the focus SHALL be on "add file(s)…". In an empty editor the button SHALL be disabled. (WCAG 3.3.4.)

Tests: `tests/e2e/adif.spec.mjs` ("clear: asks every time; …").

#### Scenario: Clear and confirm

- **WHEN** the operator presses "clear…" and then "Clear" / "Leeren" in "Clear the editor?" / "Editor leeren?"
- **THEN** the editor is empty, and the files on the disk are not changed

### Requirement: The questions are safe by default

In each question (new log, clear, remove a row or a column) "Cancel" / "Abbrechen" SHALL have the focus, and Esc SHALL mean no. After a no the focus SHALL go back to the button, also when the table was drawn again. The second click or tap of a double click SHALL NOT mean yes. The questions SHALL also work in a frame of another page. (WCAG 2.4.3.)

Tests: `tests/e2e/adif.spec.mjs` ("new: …", "clear: …", "remove …"), `tests/e2e/deploy.spec.mjs` ("… embedded …").

#### Scenario: Esc keeps the log

- **WHEN** the operator presses "clear…" and then Esc
- **THEN** the log is as before, and the focus is on "clear…"

#### Scenario: Double click on ×

- **WHEN** the operator double-clicks or double-taps "×" of a column
- **AND** the button "Remove" / "Entfernen" of the question opens at that place or just beside it
- **THEN** the question stays open with the focus on "Cancel" / "Abbrechen", and the column is at its place

### Requirement: Changes that are not exported

When the log has changes that are not exported, the browser SHALL ask before the page closes or loads again. What counts as exported is in [adif-export](../adif-export/spec.md). The editor SHALL NOT store the log on the device.

Tests: `tests/e2e/adif-adx.spec.mjs` ("cancelling loss decisions preserves data, dirty state …").

#### Scenario: Close after a change

- **WHEN** the operator changes a cell and closes the tab
- **THEN** the browser asks if the page can be closed

### Requirement: Template for blank comments

The panel "Werkzeuge" / "tools" SHALL fill COMMENT in each QSO where it is blank with the text of the field "fill blank COMMENT:" / "leeres COMMENT füllen:". A placeholder such as `{RST_SENT}` SHALL become the value of that field in the same QSO, or nothing when the field is empty. A COMMENT with text SHALL NOT change.

Tests: `tests/e2e/adif.spec.mjs` ("tools panel: the template fills the blank COMMENTs").

#### Scenario: Reports in the comment

- **WHEN** one QSO has RST_SENT `59`, RST_RCVD `57` and no COMMENT, another one has the COMMENT `QRP`, and the operator applies `{RST_SENT} {RST_RCVD} thx`
- **THEN** the first COMMENT is `59 57 thx`, and the second one is still `QRP`

### Requirement: Search and filters change only the view

The filters SHALL change only which QSOs the table shows, not the log. A QSO SHALL show only when it agrees with all active filters. The filters SHALL compare text with the stored value, without regard to upper and lower case. Thus a date is found as `20260901`. "clear filters" / "Filter löschen" SHALL remove all filters.

Tests: `tests/adif-filter.test.mjs`; `tests/e2e/adif.spec.mjs` ("search finds a callsign, …", "status and file filters; …", "filters the large official log; …").

#### Scenario: The filters

- **WHEN** a log is loaded
- **THEN** the operator can filter by:
  - a text in all fields or in one field
  - the status of the check: "with errors" / "mit Fehlern", "with warnings" / "mit Warnungen", "with info" / "mit Hinweisen", "issue-free" / "ohne Befund"
  - conditions for a field: "equals" / "ist gleich", "starts with" / "beginnt mit", "contains" / "enthält", "is empty" / "ist leer", "is not empty" / "ist nicht leer"
  - the source file, when there is more than one
  - a range of QSO_DATE, with one or two ends

#### Scenario: Search a callsign

- **WHEN** the operator types `oe3` in the search field
- **THEN** the table shows the QSOs that have `oe3` or `OE3` in a field

### Requirement: An active filter is visible

While a filter is active, the page SHALL say how many QSOs it shows, as a status message, and that exports have all QSOs. (WCAG 4.1.3.)

Tests: `tests/e2e/adif.spec.mjs` ("search finds a callsign, …", "field condition: …").

#### Scenario: Filter with three hits

- **WHEN** a filter shows 3 of 50 QSOs
- **THEN** the page says "3 of 50 QSOs shown" / "3 von 50 QSOs angezeigt" and "exports include all QSOs" / "Exporte enthalten alle QSOs"

### Requirement: A changed QSO stays in the view

A QSO that the operator changes SHALL stay in the view until the filter changes, also when it no longer agrees with the filter.

Tests: `tests/e2e/adif.spec.mjs` ("an edited QSO stays shown …"); `tests/adif-filter.test.mjs` ("display order and kept rows").

#### Scenario: Correct a filtered QSO

- **WHEN** the filter is "with errors" and the operator corrects the error of a QSO
- **THEN** the QSO stays in the table until the operator changes the filter

### Requirement: Dates of the filter

The range of QSO_DATE SHALL take the same typed forms as a date cell, and SHALL show a complete date as `YYYY-MM-DD`. A date that is not complete or not valid SHALL be marked with `aria-invalid` and SHALL filter nothing. A QSO without a valid QSO_DATE SHALL be outside each range.

Tests: `tests/adif-datetime.test.mjs` ("filter dates are …"); `tests/adif-filter.test.mjs` ("source file and QSO_DATE range"); `tests/e2e/adif.spec.mjs` ("the QSO_DATE range is typed as ISO dates").

#### Scenario: Date not complete

- **WHEN** the operator types `2026-09` as the start of the range
- **THEN** the field is marked, and the table shows the same QSOs as before

### Requirement: Summary of the log

With a log, the page SHALL show a summary of the whole log, also when a filter is active. The summary SHALL have:

- the number of QSOs and loaded files
- the first and the last valid QSO_DATE
- the number of different callsigns, bands and modes

Tests: `tests/adif-statistics.test.mjs`; `tests/e2e/adif.spec.mjs` ("statistics update …", "official overview …").

#### Scenario: Portable station

- **WHEN** a log has QSOs with `OE1ABC`, `oe1abc` and `OE1ABC/P`
- **THEN** the summary has 2 callsigns, because it ignores the case but not the suffix

### Requirement: Statistics of the log

"Log statistics" / "Log-Statistik" SHALL show the number and the percentage of QSOs for each band, mode, submode with its MODE, and DXCC entity. It SHALL show them for "Whole log" / "Ganzes Log" or "Shown QSOs" / "Angezeigte QSOs". Percentages SHALL be of all QSOs in this scope, with one decimal. The statistics SHALL follow each change.

Tests: `tests/adif-statistics.test.mjs`; `tests/e2e/adif.spec.mjs` ("statistics update …", "official overview …").

#### Scenario: Statistics of a filter

- **WHEN** a filter shows 3 of 50 QSOs and the scope is "Shown QSOs" / "Angezeigte QSOs"
- **THEN** the details count 3 QSOs, and the summary still counts 50

### Requirement: Statistics count what is reported

The statistics SHALL NOT derive BAND from FREQ, MODE from SUBMODE, or the entity from the callsign. Missing, invalid and unknown values SHALL have their own rows. DXCC `0` SHALL NOT count as an entity. The statistics SHALL NOT change a stored value or add an issue to the check.

Tests: `tests/adif-statistics.test.mjs`; `tests/e2e/adif-adx.spec.mjs` ("… equivalent records have equal statistics").

#### Scenario: QSO without a band

- **WHEN** one of four QSOs has FREQ `7.1` and no BAND
- **THEN** the bands have the row "(missing)" / "(fehlt)" with 1 QSO and "25.0%" / "25,0 %"

#### Scenario: Wrong values

- **WHEN** a log has the BAND `11m` and an unknown SUBMODE
- **THEN** the statistics count the band as "(invalid)" / "(ungültig)", and the submode as "(unrecognized)" / "(unbekannt)"

#### Scenario: Completeness

- **WHEN** the operator opens the statistics
- **THEN** a table gives the missing and the invalid values of CALL, QSO_DATE, TIME_ON, MODE and BAND/FREQ

### Requirement: Room for the table

When the operator scrolls the table down, the summary, the line of files and the closed lines for statistics and compliance SHALL fold away. The verdict, the toolbar and the filters SHALL stay. At the top everything SHALL come back. A part that is open or has the focus SHALL stay. A table that would no longer scroll SHALL NOT fold the parts. (WCAG 2.4.11.)

Tests: `tests/e2e/adif.spec.mjs` ("the parts above the table fold away …", "a table that would stop scrolling …").

#### Scenario: Scroll down and back

- **WHEN** the operator scrolls a long log down and then to the top
- **THEN** the summary goes away and comes back, and the verdict is visible all the time

#### Scenario: Phone

- **WHEN** the screen is 600 px wide or less and the operator scrolls down
- **THEN** the page header folds away too, and the toolbar and the filters are each one row that scrolls sideways

### Requirement: Large logs stay usable

The editor SHALL open, change, filter, check and export logs up to the limits in [adif-import](../adif-import/spec.md). The page SHALL accept input while it loads, checks or exports a log. Tab and Enter SHALL reach each row, also one that was not visible. (Issue #15.)

Tests: `tests/e2e/adif.spec.mjs` ("a large log loads fast, …"); `tests/adif-chunked.test.mjs` ("chunkedRun hands the thread back …").

#### Scenario: Official test QSOs

- **WHEN** the operator loads the official test QSOs (6,202 QSOs, 180 fields), changes a cell near the end and exports
- **THEN** the file has all QSOs and the change

#### Scenario: Scroll during a change

- **WHEN** the operator types in a cell and then scrolls its row out of the view
- **THEN** the editor stores the value

#### Scenario: Large ADX file

- **WHEN** the browser parses the XML of a large ADX file
- **THEN** the page can stop for this one step, but it accepts input before and after it

### Requirement: German and English

All texts and messages of the editor SHALL be in German and in English, with "DE" and "EN" in the header. The editor SHALL start with the saved choice, else in German for a browser with German as its first language, else in English. A change of the language SHALL keep the log, the filters and the view. (Issue #108, C3.)

Tests: `tests/e2e/adif-i18n.spec.mjs`, `tests/i18n.test.mjs`.

#### Scenario: Change the language with a log

- **WHEN** the operator presses "DE" with a loaded log
- **THEN** the buttons, the verdict and the statistics are in German, and the log is as before

### Requirement: What does not follow the language

The descriptions of the fields and the names of the DXCC entities SHALL stay in English, because they come from ADIF. An export SHALL NOT depend on the language. The messages of a finished check SHALL keep their language until the next check.

Tests: no test.

#### Scenario: Export in German

- **WHEN** the operator exports the same log in German and in English
- **THEN** the files are the same, except for the time in the header

### Requirement: Help

"Help" / "Hilfe" in the header and the key "?" SHALL open the help in the language of the page. "?" SHALL work only outside cells and fields. Esc SHALL close the help. (WCAG 2.1.4, 3.2.6.)

Tests: `tests/e2e/adif-i18n.spec.mjs` ("the help is German, …"). "?" in a cell: no test.

#### Scenario: Question mark in a comment

- **WHEN** the operator types `?` in a COMMENT cell
- **THEN** the cell has the `?`, and the help stays closed

### Requirement: The editor works without a network

After the page is loaded, all functions SHALL work without a network. The single file `adif-editor.html` SHALL have all functions when it is opened from a disk (`file://`) and when another page shows it in a frame.

Tests: `tests/e2e/adif.spec.mjs` ("the loaded page …"); `tests/e2e/offline.spec.mjs` ("adif-editor.html runs …", "saved ADIF editor …"); `tests/e2e/deploy.spec.mjs` ("adif-editor.html can be embedded …").

#### Scenario: Single file on a computer without internet

- **WHEN** the operator opens the saved `adif-editor.html` from a disk and adds a log
- **THEN** the log loads, is checked, can be changed and is saved as ADI and ADX

#### Scenario: Load the page again without a network

- **WHEN** the operator loads the page on the web server again without a network
- **THEN** the page does not open, because the editor has no service worker
- **AND** the saved `adif-editor.html` still opens from a disk

### Requirement: Narrow screens

At a width of 320 CSS px the page, its panels and its dialogs SHALL fit without sideways scrolling. Only the table, and on phones the folded toolbar and filter rows, can scroll sideways in their own box. (WCAG 1.4.10.)

Tests: `tests/e2e/adif.spec.mjs` ("reflow: the page, its panels and dialogs fit 320 px").

#### Scenario: Phone

- **WHEN** the operator opens a log at a width of 320 px
- **THEN** all buttons are in the width of the screen, and only the table scrolls sideways

### Requirement: The focus stays in the table after a removal

After the operator removes a row or a column, the focus SHALL be on the "×" now at that place, or on the last one. A status message SHALL say what was removed and SHALL NOT move the focus. (WCAG 2.4.3, 4.1.3; issue #281.)

Tests: `tests/e2e/adif.spec.mjs` ("remove with an active filter: …", "remove after a yes: …", "remove the last column: …"); `tests/e2e/adif-i18n.spec.mjs` ("the questions before a row or a column is removed, …").

#### Scenario: Focus and message

- **WHEN** the operator deletes row 2 of a log with four QSOs
- **THEN** the focus is on "×" of the new row 2, and the status message is "Row 2 deleted, 3 QSOs in the log." / "Zeile 2 gelöscht, 3 QSOs im Log."

#### Scenario: Message for a column

- **WHEN** the operator removes the column BAND
- **THEN** the status message is "Column BAND removed." / "Spalte BAND entfernt."

#### Scenario: No row or column is left

- **WHEN** the operator removes the last one that the table shows
- **THEN** the focus is on:
  - "clear filters" / "Filter löschen", when a filter hides the other QSOs
  - "add file(s)…" / "Datei(en) hinzufügen…", when the log is empty
  - the field for a new field name, when there is no column

### Requirement: Licence texts in the single file

`adif-editor.html` SHALL contain the full licence text of the third-party code in it, at the end of the help. The text SHALL open with the keyboard. The page on the web server SHALL NOT show it. (WCAG 2.1.1; issue #274.)

Tests: `tests/adif.test.mjs` ("editor single-file bundle …"); `tests/e2e/offline.spec.mjs` ("… the licence text opens …"); `tests/e2e/deploy.spec.mjs` ("adif-editor.html can be embedded …").

#### Scenario: Open the licence text with the keyboard

- **WHEN** the operator opens the saved `adif-editor.html` from a disk without a network and opens the help with "?"
- **AND** the operator goes to the licence text with Tab and presses Enter
- **THEN** the full licence text of Bootstrap is visible

#### Scenario: Editor in a frame

- **WHEN** another page shows `adif-editor.html` in a frame, and the operator opens the licence text in the help
- **THEN** the text is visible in the frame, and the editor works as before after the help closes

#### Scenario: Page on the web server

- **WHEN** the operator opens the help of the page on the web server
- **THEN** the help has no licence text

### Requirement: Language of the licence texts

The label of a licence text SHALL be "Lizenztext bootstrap" / "Licence text bootstrap". The text itself SHALL stay in English and SHALL be marked as English. (WCAG 3.1.2; issue #274.)

Tests: `tests/adif.test.mjs` ("editor single-file bundle …"); `tests/e2e/offline.spec.mjs` ("… the licence text opens …").

#### Scenario: Language of the label

- **WHEN** the operator opens the help in German or in English
- **THEN** the label is "Lizenztext bootstrap" in German and "Licence text bootstrap" in English, and the licence text is the same English text

### Requirement: Row number and × are shown in full

Each row SHALL show its full number and its "×", for each length of the log, with and without an issue in the row. Each row SHALL also show them when the columns are wider than the window. The "×" SHALL be at least 24×24 CSS px. (WCAG 2.5.8; issue #272.)

Tests: `tests/e2e/adif.spec.mjs` ("the row number and its × are not cut …").

#### Scenario: Log wider than the window

- **WHEN** the operator opens a log of 9, 60 or 600 QSOs that is wider than the window, and scrolls to its end
- **AND** the log has an invalid date in each second QSO
- **THEN** each row shows its full number and its "×"

#### Scenario: Added rows need one more digit

- **WHEN** the operator opens a log of 9 QSOs that is wider than the window
- **AND** the operator adds rows with "+ row" / "+ Zeile" up to row 100
- **THEN** row 100 shows its full number and its "×"

### Requirement: The toolbar in two groups

The toolbar SHALL have two named groups (`role="group"`): the log and the export. "tools" SHALL be in no group, after the export group. The groups SHALL have more room between them than inside. Every control SHALL stay visible. From 768 px an icon SHALL stand before the text of "add file(s)", the exports and "tools". The toolbar SHALL NOT need more rows than `design.md` records. (WCAG 1.3.1, 2.4.3; #369.)

Tests: `tests/e2e/adif.spec.mjs` ("toolbar: …").

#### Scenario: Two named groups

- **WHEN** the editor is open in English or in German
- **THEN** a screen reader finds the groups "log" / "Log" (add files, new, clear, column order, summary) and "export" / "Export" (file name and the four exports), and every control of the toolbar is visible

#### Scenario: Rows of the toolbar

- **WHEN** the window is 1728, 1440, 1024, 768, 390 or 320 px wide, with or without a log, in either language
- **THEN** the toolbar has no more rows than the table of accepted rows in `design.md`
