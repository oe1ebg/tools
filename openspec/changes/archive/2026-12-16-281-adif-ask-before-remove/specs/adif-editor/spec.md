## MODIFIED Requirements

### Requirement: Cells are edited in place

A cell SHALL take plain text only, and its value SHALL be stored when the focus leaves the cell. The keyboard SHALL reach and change each cell. To go through cells without a change SHALL NOT change a value. (WCAG 2.1.1, 2.1.2, 2.4.3.)

Tests: `tests/e2e/adif.spec.mjs` ("enumeration cells are selects: …", "stored values are kept …", "a large log loads fast, …", "remove a row or a column: after a no, …": Shift+Tab to "×"). Shift+Tab to the row above: no test.

#### Scenario: Keys in a cell

- **WHEN** the operator presses a key of this table in a cell
- **THEN** the key has this effect:

| Key | Effect |
| --- | --- |
| Enter | stores the value and goes one row down; in the last row it only leaves the cell |
| Esc | restores the value from before the change and leaves the cell |
| Tab | stores the value and goes to the next field; at the end of a row to the first field of the next row |
| Shift+Tab | stores the value and goes to the field before; at the first field of a row to the button "×" ("delete row N" / "Zeile N löschen") of the same row, and from there to the last field of the row above |

Enter on this button opens the question of "Rows and columns can be removed".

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

### Requirement: The questions are safe by default

In each question (new log, clear, remove a row or a column) "Cancel" / "Abbrechen" SHALL have the focus, Esc SHALL mean no, and after a no the focus SHALL go back to the button, also when the table was drawn again. The second click or tap of a double click SHALL NOT mean yes. The questions SHALL also work in a frame of another page. (WCAG 2.4.3.)

Tests: `tests/e2e/adif.spec.mjs` ("new: …", "clear: …", "remove …"), `tests/e2e/deploy.spec.mjs` ("… embedded …").

#### Scenario: Esc keeps the log

- **WHEN** the operator presses "clear…" and then Esc
- **THEN** the log is as before, and the focus is on "clear…"

#### Scenario: Double click on ×

- **WHEN** the operator double-clicks or double-taps "×" of a column, and the button "Remove" / "Entfernen" of the question opens at that place or just beside it
- **THEN** the question stays open with the focus on "Cancel" / "Abbrechen", and the column is at its place

## ADDED Requirements

### Requirement: The focus stays in the table after a removal

After a row or a column is removed, the focus SHALL be on the "×" that is now at that place, or on the last one. A status message SHALL say what was removed and SHALL NOT move the focus. (WCAG 2.4.3, 4.1.3; issue #281.)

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
