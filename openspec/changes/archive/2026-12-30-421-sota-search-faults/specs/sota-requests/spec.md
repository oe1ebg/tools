## ADDED Requirements

### Requirement: Minimum of the part that is sent

The minimum of 3 characters of the summit search SHALL apply to the part of the text that the tool sends (see "No \"/\" in the summit search"). When that part is shorter, the tool SHALL send nothing (issue #421).

Tests: `tests/sota-alerts-api.test.mjs` ("summit search: a part shorter than 3 characters is not sent"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin without the bundled list: a short part is not sent; …").

#### Scenario: Callsign with a suffix

- **WHEN** the bundled list cannot load and the operator types `OE1ABC/P`
- **THEN** the tool sends nothing, and the list shows the note about 3 characters and the alerts of OE1ABC
