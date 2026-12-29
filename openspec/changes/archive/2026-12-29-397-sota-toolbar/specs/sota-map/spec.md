## MODIFIED Requirements

### Requirement: All summits

"all summits" / "Alle Gipfel" SHALL show the summits of the bundled SOTA list in the visible area that pass its filters, as small dots, until the operator switches it off. It SHALL be a switch (`role="switch"`, `.form-switch`) that stays enabled while its data loads. If the data cannot be loaded, it SHALL go off with a warning. (#400)

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: …"); `tests/e2e/sota-alerts.spec.mjs` ("all summits: a switch …", "all summits: a failed load …").

#### Scenario: Move the map

- **WHEN** the function is on and the operator moves the map
- **THEN** the dots of the new area are shown

#### Scenario: Dots off with a filter

- **WHEN** a filter is set and the operator switches "all summits" off
- **THEN** there are no dots, and the filter keeps its value

#### Scenario: First load keeps the focus

- **WHEN** the focus is on "all summits", its data is not loaded yet, and the operator presses Space
- **THEN** the switch is on and enabled and keeps the focus while the data loads, and then the dots show

#### Scenario: Load fails

- **WHEN** the operator switches "all summits" on and its data cannot be loaded
- **THEN** the switch is off, a warning shows, and the focus stays on the switch
