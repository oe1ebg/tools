## MODIFIED Requirements

### Requirement: Each write of a session checks the lease

The editing tab SHALL store its id in the lease record of the session. Each write that changes records of a session, from any view, SHALL check its lease in the same transaction. When another tab holds it, the write SHALL change nothing; for the open session, the tab SHALL become read-only and keep the input. (Issues #68, #316.)

Tests: `tests/netlog-ops.test.mjs` ("a tab without the lease…", "lease: … refused…"); `tests/e2e/netlog.spec.mjs` ("the list cannot delete…"). Read-only banner: no test.

#### Scenario: A tab missed the handover

- **WHEN** a tab that lost the session saves a note
- **THEN** nothing is written, and the banner says "Nicht gespeichert: ein anderer Tab bearbeitet diese Sitzung. Dieser Tab ist jetzt nur Ansicht; die Eingabe bleibt im Feld. Mit „Hier bearbeiten“ geht es in diesem Tab weiter."

#### Scenario: Changes from the list of sessions

- **WHEN** tab A edits a session and the operator deletes, restores, moves into a series or erases that session from the list of sessions in tab B
- **THEN** the session does not change

#### Scenario: Close a follow-up of an earlier session that another tab edits

- **WHEN** tab A edits an earlier session and the operator closes or carries forward an open follow-up of that session, or links a station of it, from the station history in tab B
- **THEN** no record of either session changes

## ADDED Requirements

### Requirement: A write to a session that is not open claims it first

Before a write to a session that is not open in the tab, the tab SHALL claim the lease of that session as opening it does, when no live tab edits that session. When a live tab edits it, the tab SHALL show the message below and SHALL stay writable. (Issue #316; WCAG 2.2 SC 4.1.3.)

Tests: `tests/netlog-ops.test.mjs` ("lease: … works…"); `tests/netlog-lock.test.mjs` ("borrow: …"); `tests/e2e/netlog.spec.mjs` ("the list cannot delete…", "after a reload the list deletes…").

#### Scenario: Delete from the list while another tab edits the session

- **WHEN** tab A edits a session and the operator deletes that session from the list of sessions in tab B
- **THEN** the session stays, tab B shows "Nicht gespeichert: die betroffene Sitzung wird in einem anderen Tab oder Fenster bearbeitet. Nichts wurde geändert." ("Not saved: the session that this change affects is open for editing in another tab or window. Nothing was changed."), and tab B stays writable

#### Scenario: Delete from the list when no tab edits the session

- **WHEN** the operator opened a session, reloaded the page, and deletes and restores that session from the list of sessions
- **THEN** the session is deleted and restored, without a message

### Requirement: Series edits, the import and the backup time check no lease

Series edits, the import of a backup and the time of a backup download SHALL NOT check a lease. A series edit changes no record of a session. The backup time is a record of its own; refusing it would hide a started backup. The import never overwrites a stored record. (Issue #316; owner decision 2026-12-18 for the backup time.)

Tests: `tests/netlog-ops.test.mjs` ("lease: series edits check no lease…"). Import and backup time: no test of the lease.

#### Scenario: Series edits, the import and the backup time

- **WHEN** another tab edits a session and the operator edits its series, imports a backup, or downloads a backup of the session
- **THEN** the series is saved, the backup is imported (nothing stored is overwritten), and the backup time is recorded
