## MODIFIED Requirements

### Requirement: Cells that look like a formula

A text in a cell that a spreadsheet can run as a formula SHALL get a "'" in front. Numbers SHALL stay as they are. The tool SHALL say how many cells got one. ADIF and the JSON backup SHALL NOT have this sign. The full rule is in [csv-export](../csv-export/spec.md).

Tests: `tests/csv-export.test.mjs` ("confirmation log CSV: formula cells guarded, numbers unchanged, stats").

#### Scenario: Note with "="

- **WHEN** a note is "=1+1"
- **THEN** the CSV has "'=1+1" and the message counts 1 cell
