## MODIFIED Requirements

### Requirement: Calculated when opened, on this device

Netlog SHALL calculate the statistics from the records on this device when the operator opens them, never at startup. Netlog SHALL calculate them again when the data changes while they are open. Nothing SHALL be sent. The status line SHALL say "Statistik wird berechnet …" ("Calculating statistics …"), then "Statistik berechnet." ("Statistics calculated."). (Issue #83.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: leaderboard order, …"). A change while open: no test.

#### Scenario: Not read before it is opened

- **WHEN** Netlog starts with a series of four sessions
- **THEN** the statistics are hidden and nothing is calculated
- **AND** opening them shows "Statistics calculated."

#### Scenario: A read fails

- **WHEN** the records cannot be read
- **THEN** the status says "Die Statistik konnte nicht gelesen werden. Gespeicherte Daten sind unverändert. Bitte erneut öffnen." ("The statistics could not be read. Stored data is unchanged. Please open it again.")
