## MODIFIED Requirements

### Requirement: Limits of one file

A file with more than 50 MiB SHALL be refused before it is read. A file with more than 200,000 messages and Fassungen SHALL be refused. In both cases the page SHALL say why, and nothing SHALL be written. (Issue #15.)

Tests: `tests/resource-limits.test.mjs` ("notfunk: too many records are refused, …"). The size: no test.

#### Scenario: File too large

- **WHEN** the operator selects a file of 60 MiB
- **THEN** the page says "… ist 60 MB groß. Das Meldebuch importiert höchstens 50 MB (mehr ist zu groß für diesen Browser) und hat nichts geändert." ("… is 60 MB. The Meldebuch imports a maximum of 50 MB (more is too large for this browser) and changed nothing.")

### Requirement: A restore is one step

All records of a backup SHALL be written together, with the decision made on the data that is stored at that moment. If the write fails, nothing SHALL be changed and the page SHALL say so.

Tests: `tests/notfunk-integrity.test.mjs` ("applyBackup: …", "applyBackup concurrently with a save: …"). The text: no test.

#### Scenario: Storage is full

- **WHEN** the storage refuses one record of a restore
- **THEN** the stored data is as before, and the page says "Beim Speichern ist ein Fehler aufgetreten – das Meldebuch hat nichts verändert." ("error while saving, the Meldebuch changed nothing")
