## MODIFIED Requirements

### Requirement: Erasure ends the history

The erasure of a station SHALL remove the undo history of its session, because its steps can hold copies of the erased records. The erasure of a session or of all data SHALL remove its history. The erasure of a session or of a station profile SHALL also remove each whole undo history (also of series edits) with a step that holds a copy of the erased data, and no other. (Issues #68, #317.)

Tests: `tests/netlog-backup.test.mjs` (the "erasure: …" tests).

#### Scenario: A station is erased

- **WHEN** the operator erases OE0QXB for good
- **THEN** ↺ has nothing to undo in this session

#### Scenario: A follow-up was carried forward

- **WHEN** a task of session A was carried forward into session B, and the operator erases session A
- **THEN** ↺ has nothing to undo in session B
- **AND** no undo step holds a record of session A
- **AND** the carried task stays in session B

#### Scenario: A profile with an earlier name

- **WHEN** the profile OE0QXB was saved with the name "Jonas" and later with "Jonas Alt", and the operator erases the profile
- **THEN** no undo step holds the profile, and ↺ has nothing to undo in the session where it was saved

#### Scenario: A link that a redo could restore

- **WHEN** the operator undid "same station" for OE0QXB, and then erases the profile of OE0QXB
- **THEN** ↻ has nothing to redo in that session
- **AND** no station links to the erased profile, and a backup of all data restores

#### Scenario: An unrelated session

- **WHEN** session C holds no copy of the erased session or profile
- **THEN** ↺ in session C still undoes its last step, and ↻ redoes it
