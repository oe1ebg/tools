## MODIFIED Requirements

### Requirement: Rows and columns can be removed

"×" SHALL remove a row, or a column with its declaration and its values in all QSOs, also those that a filter hides. It SHALL always ask first, by mouse and by keyboard, and say that the removal cannot be undone. After a no the log, its declarations and its state "not exported" SHALL be as before. Each "×" SHALL have a name with the row or the field. (WCAG 3.3.4; issue #281.)

Tests: `tests/e2e/adif.spec.mjs` ("remove …"); `tests/adif-userdef.test.mjs` (declaration).

#### Scenario: Remove a row

- **WHEN** the operator presses "×" of row 2, which has the callsign OE3XYZ
- **THEN** the editor asks "Delete row 2?" / "Zeile 2 löschen?" with "This removes the QSO with OE3XYZ from the log. This cannot be undone." / "Das entfernt das QSO mit OE3XYZ aus dem Log. Das lässt sich nicht rückgängig machen." and the buttons "Cancel" / "Abbrechen" and "Delete" / "Löschen"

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
- **THEN** the question says "This removes the field and its values from the whole log (4 QSOs have a value), also from QSOs that the filter hides. This cannot be undone." / "Das entfernt das Feld und seine Werte aus dem ganzen Log (4 QSOs haben einen Wert), auch aus QSOs, die der Filter ausblendet. Das lässt sich nicht rückgängig machen."

#### Scenario: Names for screen readers

- **WHEN** a screen reader reads the buttons "×" of row 2 and of the column NOTES
- **THEN** their names are "delete row 2" / "Zeile 2 löschen" and "remove column NOTES" / "Spalte NOTES entfernen"
