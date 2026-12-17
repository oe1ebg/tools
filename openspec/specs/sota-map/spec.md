# sota-map Specification

## Purpose

The map with the summits that have an alert and the pinned ones. The operator sees where activity is, opens the details of a summit and looks at the summits around it.

Scope: SOTA Alerts. The requests for tiles and data are in [sota-requests](../sota-requests/spec.md), the filters in [sota-alerts](../sota-alerts/spec.md), pins, reference and shared links in [sota-summits](../sota-summits/spec.md). The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 25, 26, 28 and 38 of the change `246-baseline-sota-wavelog`): "all summits" also leaves out a summit of the feed whose alert is filtered out, and a summit whose pin was removed, so they have neither a marker nor a dot; after "locate me" the kept view has the exact location as its centre; the popup of a dot closes itself when the map moves to show it whole; the credits of basemap.at start with the German word "Grundkarte:" also on the English page.

## Requirements

### Requirement: Three map layers

The map SHALL offer "Outdoor (OpenTopoMap)" / "Gelände (OpenTopoMap)", "Streets (OpenStreetMap)" / "Straßen (OpenStreetMap)" and "Austria (basemap.at)" / "Österreich (basemap.at)". The first one SHALL be the default. The choice SHALL be kept for the next visit, also after a change of the language.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered").

#### Scenario: Choice in German, next visit in English

- **WHEN** the operator selects "Straßen (OpenStreetMap)", changes to English and loads the page again
- **THEN** "Streets (OpenStreetMap)" is selected

### Requirement: Credits of the map

The map SHALL always show the credits of the selected layer and of SOTA. The credits of SOTA and of the two layers with data from OpenStreetMap SHALL be in the language of the page.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered"; OpenTopoMap and OpenStreetMap). basemap.at: no test.

#### Scenario: OpenTopoMap

- **WHEN** the layer is OpenTopoMap
- **THEN** the map names OpenStreetMap, SRTM, OpenTopoMap with CC-BY-SA, and "alert & summit data via SOTA (unofficial)" / "Alert- und Gipfeldaten über SOTA (inoffiziell)"

### Requirement: One marker for each summit

The map SHALL have one marker for each summit that has a position and an alert that passes all filters, and for each pinned summit.

Tests: `tests/sota-alerts.test.mjs` ("groupAlertsBySummit: one group per ASSOC/CODE"); `tests/e2e/sota-alerts.spec.mjs` ("renders stubbed alerts on the map").

#### Scenario: Two alerts on a summit

- **WHEN** two operators have an alert for the same summit
- **THEN** it has one marker, and its popup has both alerts

### Requirement: Kinds of markers

A marker SHALL show the kind of the summit as in the table. If more than one kind applies, the first one in the table SHALL win.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the markers, not their look). The look: no test.

#### Scenario: Colour and size

- **WHEN** a summit is of one of these kinds
- **THEN** its marker has this look:

| Kind | Colour | Size |
| --- | --- | --- |
| reference | yellow | 32 × 42 px |
| pinned | magenta | 28 × 37 px |
| alert of an own callsign | green | 26 × 34 px |
| other alert | blue | 26 × 34 px |

#### Scenario: Pinned reference with an own alert

- **WHEN** a summit is the reference, is pinned and has an own alert
- **THEN** its marker is yellow and large

### Requirement: Name of a marker

Each marker of an alert or a pin SHALL be a button that the Tab key reaches, with a name that has the reference and the number of alerts (WCAG 2.2 SC 2.1.1, 4.1.2).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the name).

#### Scenario: Screen reader on a marker

- **WHEN** the focus is on the marker of OE/WI-001 with one alert
- **THEN** its name is "OE/WI-001: 1 alert — Enter shows details" / "OE/WI-001: 1 Alert — Enter zeigt Einzelheiten"

### Requirement: Content of a popup

The popup of a summit SHALL have its name, reference, height, points and locator as far as they are known, the two links, the buttons for the reference and the pin, and its alerts that pass all filters, the earliest first: callsign, time, frequency and comment.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"); `tests/sota-alerts.test.mjs` ("meta line, distance/elevation to the reference").

#### Scenario: Pinned summit without an alert

- **WHEN** a pinned summit has no alert that passes the filters
- **THEN** the popup says "no alerts in the current date range" / "keine Alerts im gewählten Zeitraum"

### Requirement: Popup with the mouse

The pointer on a marker SHALL open its popup. The popup SHALL stay while the pointer is on the marker or on the popup, and SHALL close 0.2 s after the pointer leaves (WCAG 2.2 SC 1.4.13, hoverable). To open it in this way SHALL NOT move the map. After a click on the marker it SHALL stay open.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("the popup and the help in German"; the click). The pointer: no test.

#### Scenario: Press a button in the popup

- **WHEN** the pointer goes from the marker into the popup
- **THEN** the popup stays open, and the operator can press its buttons

#### Scenario: Compare after a click

- **WHEN** the operator clicks a marker and moves the pointer away
- **THEN** the popup stays until the operator closes it, clicks the map, opens another popup or changes what is shown

### Requirement: Popup with the keyboard

Enter on a marker SHALL open its popup and SHALL move the focus to its first link. When the operator closes it with "✕", the focus SHALL go back to the marker (WCAG 2.2 SC 2.1.1, 2.4.3).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; to open). To close: no test.

#### Scenario: Open and close

- **WHEN** the focus is on a marker and the operator presses Enter, goes to "✕" with Tab and presses Enter
- **THEN** the popup opens with the focus inside, then closes, and the focus is on the marker

### Requirement: Line to the reference

With a reference, the map SHALL show a dashed line from the reference to the summit whose marker or row is under the pointer. Without one, the line SHALL go to the marker with the open popup.

Tests: no test.

#### Scenario: Pointer on a row

- **WHEN** a reference is set and the pointer is on the row of another summit
- **THEN** the line connects the two summits on the map, and it goes away with the pointer

### Requirement: All summits

"all summits" / "alle Gipfel" SHALL show the summits of the bundled SOTA list that are in the visible area, as small dots, until the operator switches it off. The button SHALL state this with `aria-pressed` (WCAG 2.2 SC 4.1.2). If the data cannot be loaded, the function SHALL go off with a warning.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API, search and OSM data gives null, never a throw"; the data). The page: no test.

#### Scenario: Move the map

- **WHEN** the function is on and the operator moves the map
- **THEN** the dots of the new area are shown

### Requirement: Limits of "all summits"

The tool SHALL show the dots only from zoom level 9 and only if at most 800 are in the visible area. Otherwise it SHALL show none and a note SHALL ask the operator to zoom in.

Tests: no test.

#### Scenario: Zoom level 8

- **WHEN** the zoom level is 8
- **THEN** the note is "zoom in further to show all summits here" / "weiter hineinzoomen, um hier alle Gipfel zu zeigen"

#### Scenario: Too many

- **WHEN** 900 summits are in the area
- **THEN** there are no dots, and the note is "900 summits in view — zoom in further to show them" / "900 Gipfel im Ausschnitt — weiter hineinzoomen, um sie zu zeigen"

### Requirement: No dot under a marker

A summit that has a marker SHALL NOT also have a dot.

Tests: no test.

#### Scenario: Pin a dot

- **WHEN** the operator pins a summit in the popup of its dot
- **THEN** the dot goes away, and the marker of the pin is there

### Requirement: Colours of the dots

The colour of a dot SHALL show the points of the summit, with the colours of sotl.as. The popup SHALL give the points as a number.

Tests: `tests/sota-alerts.test.mjs` ("points colours (sotl.as) and links").

#### Scenario: Points

- **WHEN** a summit has these points
- **THEN** its dot has this colour:

| Points | Colour |
| --- | --- |
| 1 | `#4d7a20` |
| 2 | `#6da536` |
| 4 | `#aea727` |
| 6 | `#efa818` |
| 8 | `#dc5d04` |
| 10 | `#c8101e` |
| other | `#000` |

### Requirement: Popup of a dot

A click on a dot whose popup fits in the visible map SHALL open a popup with the name, reference, height, points with the bonus, the two links and the buttons for the pin and the reference.

Tests: no test.

#### Scenario: Compare a dot

- **WHEN** a reference is set and the popup of a dot is open
- **THEN** the popup has no distance and the map no line; after "pin this summit" / "diesen Gipfel anheften" the marker has both

#### Scenario: Reference from a dot

- **WHEN** the operator presses "set as reference" / "als Bezug setzen" in the popup of a dot
- **THEN** the summit is the reference, is pinned and has a marker

### Requirement: The view is kept

The tool SHALL keep the centre and the zoom of the map after each move and SHALL start with them at the next visit. Alerts and the own location SHALL NOT change this view at the start; a shared link SHALL.

Tests: no test.

#### Scenario: Next visit

- **WHEN** the operator looked at Tyrol and opens the page again
- **THEN** the map shows Tyrol, also if there are no alerts

### Requirement: When the map frames the summits

The tool SHALL move the map so that all markers are visible only in these cases: a start without a kept view, a start with a shared link, after "refresh alerts" / "Alerts aktualisieren" loaded new alerts, and after a change of the date range. It SHALL NOT zoom in beyond level 11.

Tests: no test.

#### Scenario: Set a reference

- **WHEN** the operator sets a reference, selects a band, pins a summit or enters a callsign
- **THEN** the map does not move

#### Scenario: No marker to frame

- **WHEN** the new date range has no alert, nothing is pinned and the location of the operator is known
- **THEN** the map goes to this location; without a known location it does not move

#### Scenario: Failed refresh

- **WHEN** "refresh alerts" fails
- **THEN** the map does not move

### Requirement: No question about the location at the start

The tool SHALL NOT make the browser ask for the location when the page opens. If the operator allowed it before, the tool SHALL use the location at the start only when there is no kept view, no shared link and no marker.

Tests: no test.

#### Scenario: First visit

- **WHEN** the operator opens the page for the first time
- **THEN** the browser does not ask for the location

#### Scenario: Allowed before, no alerts

- **WHEN** the location is allowed, no view is kept and the feed is empty
- **THEN** the map shows the area of the operator, at zoom level 9

### Requirement: Locate me

"locate me" / "eigener Standort" SHALL ask the browser for the location and SHALL centre the map on it, at zoom level 9. If there is no location after 6 s, or the operator refuses, a warning SHALL say so.

Tests: no test.

#### Scenario: Refused

- **WHEN** the operator refuses
- **THEN** the map does not move, and the warning is "could not determine your location (denied, unavailable, or timed out)." / "der eigene Standort ließ sich nicht bestimmen (abgelehnt, nicht verfügbar oder zu langsam)."

### Requirement: Use of the location

The tool SHALL use the location only for the view of the map. It SHALL NOT put it into a request to the SOTA API or into a shared link.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"; the link).

#### Scenario: Share after "locate me"

- **WHEN** the operator presses "locate me" and then "share" / "teilen"
- **THEN** the link has no position

### Requirement: Same area on sotl.as

"view on sotl.as ↗" / "auf sotl.as ansehen ↗" SHALL open sotl.as in a new tab, with the centre and the zoom of this map.

Tests: `tests/sota-alerts.test.mjs` ("points colours (sotl.as) and links"; the address). The button: no test.

#### Scenario: Centre 48, 16 at zoom level 9

- **WHEN** the operator presses the button
- **THEN** the browser opens `https://sotl.as/map/coordinates/48.00000,16.00000/9`
