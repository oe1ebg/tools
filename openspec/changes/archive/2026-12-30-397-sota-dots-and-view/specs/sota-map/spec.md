## ADDED Requirements

### Requirement: Size of the dots

A dot of "all summits" SHALL be smaller when the map is zoomed out or when many dots are shown, so that thousands of dots show the density of the summits. Its radius SHALL be 9 px from zoom level 9, 6 px from zoom level 9 with more than 800 dots, 4.5 px at zoom level 8 and 3 px below. (#402)

Tests: `tests/sota-alerts.test.mjs` ("dot size: by zoom level and count"); `tests/e2e/sota-alerts.spec.mjs` ("all summits: a filter switches the dots on …", "all summits: dots at level 8, smaller; …").

#### Scenario: Few at level 10

- **WHEN** the zoom level is 10 and 40 dots are shown
- **THEN** each dot has a radius of 9 px

#### Scenario: Many at level 10

- **WHEN** the zoom level is 10 and 900 dots are shown
- **THEN** each dot has a radius of 6 px

#### Scenario: Zoomed out

- **WHEN** the zoom level is 8 and 900 dots are shown
- **THEN** each dot has a radius of 4.5 px

## MODIFIED Requirements

### Requirement: Limits of "all summits"

The tool SHALL show the dots at each zoom level, if at most 10,000 summits that pass the filters are in the visible area. If more pass, it SHALL show none, and a note SHALL ask the operator to zoom in. (#402)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: dots at level 8, smaller; …").

#### Scenario: Zoom level 8

- **WHEN** the zoom level is 8 and 900 summits in the area pass the filters
- **THEN** the 900 dots are shown, without a note

#### Scenario: Too many

- **WHEN** 10,001 summits are in the area and pass the filters
- **THEN** there are no dots, and the note is "10001 summits in view — zoom in further to show them" / "10001 Gipfel im Ausschnitt — weiter hineinzoomen, um sie zu zeigen"

#### Scenario: Filter below the limit

- **WHEN** 10,001 summits are in the area and 40 of them pass the filters
- **THEN** the 40 dots are shown, without a note

### Requirement: No dot under a marker

A summit that has a marker SHALL NOT also have a dot. Each other summit that passes the filters SHALL have its dot, also a summit whose pin was removed and a summit whose alert is outside the date range or filtered out. (#402)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: the dot comes back after \"remove pin\" …"). "Pin a dot": no test.

#### Scenario: Pin a dot

- **WHEN** the operator pins a summit in the popup of its dot
- **THEN** the dot goes away, and the marker of the pin is there

#### Scenario: Remove a pin

- **WHEN** "all summits" is on and the operator presses "remove pin" / "Pin entfernen" of a pinned summit
- **THEN** its marker goes away, and its dot is there

#### Scenario: Alert filtered out

- **WHEN** "all summits" is on and the band filter hides the only alert of a summit
- **THEN** the summit has no marker, and its dot is there

### Requirement: When the map frames the summits

The tool SHALL frame all markers only at a start without a kept view or with a shared link. If that load fails, the first successful load SHALL frame them, unless the operator moved the map or pressed "locate me" before. "refresh alerts", the date fields and "today" SHALL NOT move the map otherwise. It SHALL NOT zoom in beyond level 11. (#402)

Tests: `tests/e2e/sota-alerts.spec.mjs` (seven tests from "a successful refresh keeps …"). "No marker to frame": no test.

#### Scenario: Set a reference

- **WHEN** the operator sets a reference, selects a band, pins a summit or enters a callsign
- **THEN** the map does not move

#### Scenario: No marker to frame

- **WHEN** the map frames the markers, the date range has no alert and nothing is pinned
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
- **THEN** the centre and the zoom stay the same

#### Scenario: Date change after a failed start

- **WHEN** the load of alerts at the start fails without a kept view, the operator changes a date field, and "refresh alerts" then loads alerts
- **THEN** the map frames the markers

#### Scenario: Shared link

- **WHEN** the operator opens a shared link
- **THEN** the map frames the markers, also when a kept view exists
