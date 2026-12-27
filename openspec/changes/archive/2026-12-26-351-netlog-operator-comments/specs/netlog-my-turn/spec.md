## ADDED Requirements

### Requirement: No operator comments in My Turn

The round notes of My Turn SHALL NOT show an operator comment, and SHALL have no group without a station ("?"). (Issue #351.)

Tests: `tests/netlog-ops.test.mjs` ("My Turn and mentions: an operator comment is no station's note (no "?" group)").

#### Scenario: A comment in the round

- **WHEN** round 4 has a note of OE0QXA and the comment "Relais ausgefallen"
- **THEN** the round notes show the group OE0QXA only, and no group "?"
