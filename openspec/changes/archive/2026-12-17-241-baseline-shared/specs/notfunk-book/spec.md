## MODIFIED Requirements

### Requirement: The CSV is safe in a spreadsheet

A cell that a spreadsheet would read as a formula SHALL get a leading `'`. The page SHALL say how many cells got one. The JSON backup SHALL NOT change. (Issue #12; the rule for cells: [csv-export](../csv-export/spec.md).)

Tests: `tests/csv-export.test.mjs` ("Geschäftsbuch CSV: …"). The text on the page: no test.

#### Scenario: Subject that starts with "="

- **WHEN** one message has the subject `=1+1`
- **THEN** the cell is `'=1+1`, and the status line says "1 Wert mit vorangestelltem '" ("1 value with a leading '")
