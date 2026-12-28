## MODIFIED Requirements

### Requirement: When the map frames the summits

The tool SHALL move the map so that all markers are visible only at a start without a kept view or with a shared link, and after a change of the date range. After a failed load at such a start, the first successful load SHALL frame them. "refresh alerts" SHALL NOT move the map in other cases. It SHALL NOT zoom in beyond level 11.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("… keeps the centre and zoom", "… when the start failed", "… a date range change frames …", "a shared link frames …").

#### Scenario: Set a reference

- **WHEN** the operator sets a reference, selects a band, pins a summit or enters a callsign
- **THEN** the map does not move

#### Scenario: No marker to frame

- **WHEN** the new date range has no alert, nothing is pinned and the location of the operator is known
- **THEN** the map goes to this location
- **AND** without a known location the map does not move

#### Scenario: Failed refresh

- **WHEN** "refresh alerts" fails
- **THEN** the map does not move

#### Scenario: Successful refresh keeps the view

- **WHEN** the operator pans and zooms the map, and "refresh alerts" then loads new alerts
- **THEN** the centre and the zoom stay the same

#### Scenario: First load without a kept view

- **WHEN** there is no kept view, no alerts were loaded in this visit, and a load of alerts succeeds (at the start, or the first refresh after a failed start)
- **THEN** the map frames the markers

#### Scenario: Date range change

- **WHEN** the operator changes a date field or selects "today" / "heute"
- **THEN** the map frames the markers

#### Scenario: Shared link

- **WHEN** the operator opens a shared link
- **THEN** the map frames the markers, also when a kept view exists
