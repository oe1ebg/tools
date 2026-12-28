## MODIFIED Requirements

### Requirement: State of the filters for the dots

The filters SHALL be in a panel that opens with "summit filter" / "Gipfelfilter". The button SHALL show the number of filters that are set, also with the panel closed. "clear filter" / "Filter löschen" in the panel SHALL remove all three.

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Two filters

- **WHEN** the points and "this year" are set and the panel is closed
- **THEN** the button says "summit filter (2)" / "Gipfelfilter (2)"
