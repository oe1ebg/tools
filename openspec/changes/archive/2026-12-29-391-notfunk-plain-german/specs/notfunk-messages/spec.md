## MODIFIED Requirements

### Requirement: An edit keeps the version before it

Each saved edit of a message SHALL keep the whole version that it replaces as a "Fassung" ("version") with time and operator. The number SHALL stay. The view of the message SHALL list the Fassungen. (Issue #31.)

Tests: `tests/notfunk-model.test.mjs` ("edit keeps the number …"); `tests/notfunk-integrity.test.mjs` ("an edit stores the record it actually replaced …"); `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, …").

#### Scenario: Corrected subject

- **WHEN** the operator changes the subject of W1-003 from `Diesel` to `Diesel 60 Liter`
- **THEN** W1-003 has the new subject, and "Fassungen" shows the old one with "geändert, vorher:" ("changed, before:")

#### Scenario: What the list shows

- **WHEN** the operator corrects "Von" or the time of a message
- **THEN** the list has a new entry with the subject, the text and the reference of the old version
- **AND** the old "Von" or time is stored, but only a backup shows it

#### Scenario: Nothing changed

- **WHEN** the operator opens an edit and saves it without a change
- **THEN** the list has a new entry too
