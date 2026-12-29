## MODIFIED Requirements

### Requirement: When the map frames the summits

The tool SHALL frame all markers only at a start without a kept view or with a shared link, and after a change of the date range. When the load at such a start fails, the first successful load SHALL frame them, if the operator did not move the map or change the date range before. "refresh alerts" SHALL NOT move the map in other cases. It SHALL NOT zoom in beyond level 11.

Tests: `tests/e2e/sota-alerts.spec.mjs` (six tests from "a successful refresh keeps …"). "No marker to frame": no test.

#### Scenario: Set a reference

- **WHEN** the operator sets a reference, selects a band, pins a summit or enters a callsign
- **THEN** the map does not move

#### Scenario: No marker to frame

- **WHEN** the new date range has no alert and nothing is pinned
- **THEN** the map goes to the location of the operator, when it is known
- **AND** without a known location the map does not move

#### Scenario: Failed refresh

- **WHEN** "refresh alerts" fails
- **THEN** the map does not move

#### Scenario: Successful refresh keeps the view

- **WHEN** the operator pans and zooms the map, and "refresh alerts" then loads new alerts
- **THEN** the centre and the zoom stay the same

#### Scenario: First load without a kept view

- **WHEN** there is no kept view, no alerts were loaded in this visit, the operator has not moved the map, and a load of alerts succeeds (at the start, or the first refresh after a failed start)
- **THEN** the map frames the markers

#### Scenario: Moved after a failed start

- **WHEN** the load of alerts at the start fails, the operator pans or zooms the map or presses "locate me", and "refresh alerts" then loads alerts
- **THEN** the centre and the zoom stay the same

#### Scenario: Date range change

- **WHEN** the operator changes a date field or selects "today" / "heute"
- **THEN** the map frames the markers

#### Scenario: Shared link

- **WHEN** the operator opens a shared link
- **THEN** the map frames the markers, also when a kept view exists
