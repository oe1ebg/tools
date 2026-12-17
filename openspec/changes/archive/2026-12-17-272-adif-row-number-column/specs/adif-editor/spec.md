## ADDED Requirements

### Requirement: Row number and × are shown in full

Each row SHALL show its full number and its "×", for each length of the log, with and without an issue in the row, also when the columns are wider than the window. The "×" SHALL be at least 24×24 CSS px. (WCAG 2.5.8; issue #272.)

Tests: `tests/e2e/adif.spec.mjs` ("the row number and its × are not cut …").

#### Scenario: Log wider than the window

- **WHEN** the operator opens a log of 9, 60 or 600 QSOs that is wider than the window, with an invalid date in each second QSO, and scrolls to its end
- **THEN** each row shows its full number and its "×"

#### Scenario: Added rows need one more digit

- **WHEN** the operator opens a log of 9 QSOs that is wider than the window, and adds rows with "+ row" / "+ Zeile" up to row 100
- **THEN** row 100 shows its full number and its "×"
