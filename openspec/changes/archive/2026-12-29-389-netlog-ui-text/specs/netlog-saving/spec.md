## MODIFIED Requirements

### Requirement: Each write of a session checks the lease

The editing tab SHALL store its id in the lease record of the session. Each write that changes records of a session, from any view, SHALL check its lease in the same transaction. When another tab holds it, the write SHALL change nothing. For the open session, the tab SHALL become read-only and keep the input. (Issues #68, #316.)

Tests: `tests/netlog-ops.test.mjs` ("a tab without the lease…", "lease: … refused…"); `tests/e2e/netlog.spec.mjs` ("the list cannot change…"). Read-only banner: no test.

#### Scenario: A tab missed the handover

- **WHEN** a tab that lost the session saves a note
- **THEN** nothing is written, and the banner says "Nicht gespeichert: ein anderer Tab bearbeitet diese Sitzung. Dieser Tab ist jetzt nur Ansicht, und die Eingabe bleibt im Feld. Mit „Hier bearbeiten“ geht es in diesem Tab weiter."

#### Scenario: Changes from the list of sessions

- **WHEN** tab A edits a session
- **AND** the operator deletes, restores, moves into a series or erases that session from the list of sessions in tab B
- **THEN** the session does not change, and the series field of its row shows the stored series again

#### Scenario: Close a follow-up of an earlier session that another tab edits

- **WHEN** tab A edits an earlier session
- **AND** the operator works from the station history in tab B
- **AND** the operator closes or carries forward an open follow-up of that session, or links a station of it
- **THEN** no record of either session changes
