## MODIFIED Requirements

### Requirement: Exported notes are plaintext

The card SHALL say that the notes CSV has the notes and replies as plaintext, like a backup. The card SHALL also say that the report has them only when "with notes and replies" is ticked. An export of a session SHALL NOT record a backup time. (Issue #84.)

Tests: `tests/e2e/netlog.spec.mjs` ("export: stations and notes as CSV, …"). The hint text: no test.

#### Scenario: The hint on the card

- **WHEN** the operator opens Net Control
- **THEN** the card says "The notes CSV contains your notes and replies (plaintext, like a backup). The report contains them only when "with notes and replies" is ticked."
