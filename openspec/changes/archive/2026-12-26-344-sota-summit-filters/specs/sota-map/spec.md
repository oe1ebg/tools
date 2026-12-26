## MODIFIED Requirements

### Requirement: All summits

"all summits" / "alle Gipfel" SHALL show the summits of the bundled SOTA list that are in the visible area and pass all filters for them, as small dots, until the operator switches it off. The button SHALL state this with `aria-pressed` (WCAG 2.2 SC 4.1.2). If the data cannot be loaded, the function SHALL go off with a warning.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API, search and OSM data gives null, never a throw"; the data). The page: no test.

#### Scenario: Move the map

- **WHEN** the function is on and the operator moves the map
- **THEN** the dots of the new area are shown

#### Scenario: Dots off with a filter

- **WHEN** a filter is set and the operator switches "all summits" off
- **THEN** there are no dots, and the filter keeps its value

### Requirement: Limits of "all summits"

The tool SHALL show the dots only from zoom level 9 and only if at most 800 summits that pass the filters are in the visible area. Otherwise it SHALL show none and a note SHALL ask the operator to zoom in.

Tests: `tests/e2e/sota-alerts.spec.mjs` (new, filter below the limit). The two notes: no test.

#### Scenario: Zoom level 8

- **WHEN** the zoom level is 8
- **THEN** the note is "zoom in further to show all summits here" / "weiter hineinzoomen, um hier alle Gipfel zu zeigen"

#### Scenario: Too many

- **WHEN** 900 summits are in the area and pass the filters
- **THEN** there are no dots, and the note is "900 summits in view — zoom in further to show them" / "900 Gipfel im Ausschnitt — weiter hineinzoomen, um sie zu zeigen"

#### Scenario: Filter below the limit

- **WHEN** 900 summits are in the area and 40 of them pass the filters
- **THEN** the 40 dots are shown, without a note

### Requirement: Popup of a dot

A click on a dot whose popup fits in the visible map SHALL open a popup with the name, reference, height, points with the bonus, the number of activations with the date of the last one (`YYYY-MM-DD`), the two links and the buttons for the pin and the reference. If the list has no data on activations, the popup SHALL NOT have this part.

Tests: `tests/e2e/sota-alerts.spec.mjs` (new, the activations). Others: no test.

#### Scenario: Compare a dot

- **WHEN** a reference is set and the popup of a dot is open
- **THEN** the popup has no distance and the map no line; after "pin this summit" / "diesen Gipfel anheften" the marker has both

#### Scenario: Reference from a dot

- **WHEN** the operator presses "set as reference" / "als Bezug setzen" in the popup of a dot
- **THEN** the summit is the reference, is pinned and has a marker

#### Scenario: Activated summit

- **WHEN** a summit has 80 activations, the last one on 2026-08-26
- **THEN** its popup has "80 activations, last 2026-08-26" / "80 Aktivierungen, zuletzt 2026-08-26"

#### Scenario: Summit without an activation

- **WHEN** the list has data on activations, and none for this summit
- **THEN** its popup has "never activated" / "noch nie aktiviert"

## ADDED Requirements

### Requirement: Filter by points

The operator SHALL be able to set a minimum and a maximum of the points for "all summits", each from 1, 2, 4, 6, 8 and 10 or without a limit. The bonus SHALL NOT count. If the minimum is above the maximum, the tool SHALL exchange them. A summit without known points SHALL NOT pass a set filter.

Tests: `tests/sota-alerts.test.mjs` (new).

#### Scenario: From 6 to 8

- **WHEN** the minimum is 6 and the maximum 8
- **THEN** summits with 6 and 8 points are shown, and summits with 4 and 10 are not

#### Scenario: Exchanged limits

- **WHEN** the operator selects the minimum 10 and the maximum 4
- **THEN** the filter is from 4 to 10, and the two fields show this

### Requirement: Filter by number of activations

The operator SHALL be able to enter a minimum and a maximum of the number of activations for "all summits", as whole numbers from 0, or leave them empty. "never" / "nie" SHALL set both to 0. If the minimum is above the maximum, the tool SHALL exchange them.

Tests: `tests/sota-alerts.test.mjs` (new; the limits); `tests/e2e/sota-alerts.spec.mjs` (new; "never", a new limit past the other one).

#### Scenario: Never

- **WHEN** the operator presses "never" / "nie"
- **THEN** only summits without an activation are shown

#### Scenario: At the limits

- **WHEN** the filter is from 1 to 3
- **THEN** summits with 1 and 3 activations are shown, and summits with 0 and 4 are not

#### Scenario: A new limit past the other one

- **WHEN** "never" is set, and the operator enters 5 in "from" and goes on to "to"
- **THEN** "from" still shows 5, and the filter changes only when the focus leaves the two fields or on Enter; if the minimum is then still above the maximum, the two are exchanged

### Requirement: Wrong entry for the activations

An entry that is not a whole number from 0 SHALL NOT change the filter, and a text at the field SHALL say what is permitted (WCAG 2.2 SC 3.3.1, 3.3.3).

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Wrong entry

- **WHEN** the operator enters `-1` or `abc`
- **THEN** the dots do not change, and the text is "whole number from 0, or empty" / "ganze Zahl ab 0 oder leer"

### Requirement: Filter by activation this year

The operator SHALL be able to select "any" / "egal", "activated" / "aktiviert" or "not activated" / "nicht aktiviert" for "this year, by anyone" / "heuer, von irgendwem". The year SHALL be the current calendar year in UTC. "not activated" SHALL include summits without an activation.

Tests: `tests/sota-alerts.test.mjs` (new; the change of the year).

#### Scenario: Turn of the year

- **WHEN** it is 2027-01-01 00:00 UTC, and the last activation of a summit was on 2026-12-31
- **THEN** the summit passes "not activated" and does not pass "activated"

#### Scenario: First day of the year

- **WHEN** it is 2026-12-31 23:59 UTC, and the last activation of a summit was on 2026-01-01
- **THEN** the summit passes "activated"

### Requirement: A filter switches the dots on

When the operator sets a filter for "all summits", the tool SHALL also switch "all summits" on.

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Filter while the dots are off

- **WHEN** "all summits" is off and the operator sets the minimum of the points to 8
- **THEN** "all summits" is on, and only dots with 8 or 10 points are shown

### Requirement: The filters for the dots work together

A dot SHALL pass all filters that are set. These filters SHALL NOT change the markers and the list: summits with an alert, pinned summits and the reference SHALL stay.

Tests: `tests/sota-alerts.test.mjs` (new; together); `tests/e2e/sota-alerts.spec.mjs` (new; the markers).

#### Scenario: Many points and never activated

- **WHEN** the minimum of the points is 8 and the filter for the activations is "never"
- **THEN** a summit with 10 points and 2 activations has no dot

#### Scenario: Pin that does not pass

- **WHEN** a summit with 1 point is pinned and the minimum of the points is 8
- **THEN** its marker and its row stay

### Requirement: State of the filters for the dots

The filters SHALL be in a panel that opens with "summit filter ▾" / "Gipfelfilter ▾". The button SHALL show the number of filters that are set, also with the panel closed. "clear filter" / "Filter löschen" in the panel SHALL remove all three.

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Two filters

- **WHEN** the points and "this year" are set and the panel is closed
- **THEN** the button says "summit filter (2) ▾" / "Gipfelfilter (2) ▾"

### Requirement: Age of the data on activations

When the list is loaded, the panel SHALL show the newest date of an activation in it.

Tests: `tests/sota-alerts.test.mjs` (new).

#### Scenario: List of October

- **WHEN** the newest activation in the list is from 2026-10-28
- **THEN** the panel has "activations up to 2026-10-28" / "Aktivierungen bis 2026-10-28"

### Requirement: List without data on activations

If no summit of the loaded list has an activation, the filters for the number of activations and for this year SHALL be disabled and SHALL NOT act, and a text SHALL say why. The filter for the points SHALL still work.

Tests: `tests/sota-alerts.test.mjs` (new).

#### Scenario: Old data file

- **WHEN** the filter "never" is kept, and the list is from a build before this function
- **THEN** all dots are shown, and the text is "this summit list has no activation data." / "diese Gipfelliste hat keine Daten zu Aktivierungen."
