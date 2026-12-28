## ADDED Requirements

### Requirement: Place of "locate me"

"locate me" SHALL be a button on the map below the zoom buttons, with this text as its name. It SHALL follow the zoom buttons in the Tab order and SHALL work with the keyboard. Its target SHALL be at least 24 × 24 px, and 44 × 44 px on a touch screen. (WCAG 2.2 SC 2.1.1, 2.5.8, 4.1.2; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("\"locate me\" on the map: …").

#### Scenario: From the keyboard

- **WHEN** the focus is on "zoom out", the operator presses Tab and then Enter, and the browser gives the location
- **THEN** the focus was on "locate me", and the map shows the location at zoom level 9

## MODIFIED Requirements

### Requirement: Locate me

"locate me" / "eigener Standort" SHALL ask the browser for the location and SHALL centre the map on it, at zoom level 9. If there is no location after 6 s, or the operator refuses, a warning SHALL say so.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("\"locate me\" on the map: …", "after a failed start, \"locate me\" …"). The refusal: no test.

#### Scenario: Refused

- **WHEN** the operator refuses
- **THEN** the map does not move, and the warning is "could not determine your location (denied, unavailable, or timed out)." / "der eigene Standort ließ sich nicht bestimmen (abgelehnt, nicht verfügbar oder zu langsam)."


### Requirement: Use of the location

The tool SHALL use the location only for the view of the map. It SHALL NOT put it into a request to the SOTA API or into a shared link.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"; the link).

#### Scenario: Share after "locate me"

- **WHEN** the operator presses "locate me" and then "copy link to this view" / "Link zu dieser Ansicht kopieren"
- **THEN** the link has no position

### Requirement: Same area on sotl.as

"open this area on sotl.as ↗" / "diesen Ausschnitt auf sotl.as öffnen ↗" in the group "share" / "Teilen" SHALL open sotl.as in a new tab, with the centre and the zoom of this map. (Issue #372.)

Tests: `tests/sota-alerts.test.mjs` ("points colours (sotl.as) and links"; the address). The button: no test.

#### Scenario: Centre 48, 16 at zoom level 9

- **WHEN** the operator presses the button
- **THEN** the browser opens `https://sotl.as/map/coordinates/48.00000,16.00000/9`

### Requirement: State of the filters for the dots

The filters SHALL be in the group "summits" / "Gipfel", on the line of "all summits" / "Alle Gipfel". The button "summits" / "Gipfel" SHALL show the number of these filters that are set, also with the group closed. "clear filter" / "Filter löschen" on this line SHALL remove all three. (Issue #372.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: a filter switches the dots on …", "all summits: a kept filter loads nothing; …").

#### Scenario: Two filters

- **WHEN** the points and "this year" are set and the group is closed
- **THEN** the button says "summits (2)" / "Gipfel (2)"

### Requirement: All summits

"all summits" / "Alle Gipfel" SHALL show summits of the bundled SOTA list as small dots. It SHALL show the summits that are in the visible area and pass all filters for them, until the operator switches it off. The button SHALL state this with `aria-pressed` (WCAG 2.2 SC 4.1.2). If the data cannot be loaded, the function SHALL go off with a warning.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API, search and OSM data gives null, never a throw"; the data). The page: no test.

#### Scenario: Move the map

- **WHEN** the function is on and the operator moves the map
- **THEN** the dots of the new area are shown

#### Scenario: Dots off with a filter

- **WHEN** a filter is set and the operator switches "all summits" off
- **THEN** there are no dots, and the filter keeps its value
