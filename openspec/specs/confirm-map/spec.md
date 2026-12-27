# confirm-map Specification

## Purpose

This capability covers a map of the stations of a log, without a network. The operator sees during an exercise where reports come from and where they are missing.

Scope: Confirm. How a place is found is in [location-lookup](../location-lookup/spec.md) and [confirm-location](../confirm-location/spec.md). The map has Vienna only. Pins of other places are outside the drawn area. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Map without a network

"Karte" (map) in a log SHALL show and hide a map above the log. The tool SHALL draw the map from its own data: the districts, waters and main roads of Vienna. It SHALL NOT load tiles, pictures or other data from a server. The button SHALL have `aria-pressed` (WCAG 2.2 SC 4.1.2).

Tests: `tests/confirm-offline.test.mjs` ("map: no tile layers, no image icons …"); `tests/confirm-map.test.mjs` ("generated basemap is plausible and small"). The button: no test.

#### Scenario: No network

- **WHEN** the device has no network and the operator presses "Karte"
- **THEN** the map shows Vienna with its districts and the stations

### Requirement: One pin for each station

The map SHALL have one pin for each station with a found place, at the place of its last check-in that has one. Comments and deleted lines SHALL NOT have a pin. Under the map the tool SHALL name the stations without a place.

Tests: `tests/confirm-map.test.mjs` ("stationsForMap: one record per station at its latest located check-in"); `tests/confirm-comments.test.mjs` ("map leaves comments out").

#### Scenario: Station that moved

- **WHEN** a station checks in from a first place, then from a second place, then without a place
- **THEN** its pin is at the second place

#### Scenario: Station without a place

- **WHEN** the tool did not find the place of OE1ABE
- **THEN** the text under the map says "1 Station ohne zugeordneten Standort: OE1ABE" (1 station without an assigned place)

### Requirement: Form of a pin

An ambiguous or uncertain place SHALL have a hollow pin with a dashed line, not only another colour (WCAG 2.2 SC 1.4.1). A station with more than one check-in SHALL have the count on its pin.

Tests: no test.

#### Scenario: Uncertain place

- **WHEN** the place of a station has the level "unsicher" (uncertain)
- **THEN** its pin is hollow and dashed and its card has "(unsicher)"

### Requirement: Card of a station

A press on a pin SHALL open a card with the callsign, the name, the place, the locator and the last 3 check-ins. The press SHALL also mark the lines of the station in the log. With a mouse, the pointer on the pin SHALL be sufficient for the card. Links to maps on the internet SHALL be only on the card that a press opens, and only with a network.

Tests: no test.

#### Scenario: Station with 5 check-ins

- **WHEN** the operator presses its pin
- **THEN** the card shows the last 3 check-ins and "+ 2 frühere" (2 earlier), and its 5 lines in the log are marked

### Requirement: The own position

The map SHALL show the own position as a star. The star SHALL be at the place of "Eigener QTH" if the tool found it with "hoch" (high) or better. If not, the star SHALL be at the middle of "Eigener Locator", with the square of the locator around it and the words "Locator-Mitte" (middle of the locator).

Tests: `tests/confirm-map.test.mjs` ("ownPosition: QTH result, else locator centre with its square, else null"). The star: no test.

#### Scenario: Locator only

- **WHEN** the Betrieb has the locator JN88ef and no QTH
- **THEN** the star is in the middle of JN88ef and the square is visible

### Requirement: The map follows the log

The map SHALL change when the operator saves, edits, deletes or restores a line. It SHALL keep the section that the operator chose. It SHALL fit the section to the stations only when it opens, for another log, and when the own position moves. It SHALL close when the operator leaves the log.

Tests: no test.

#### Scenario: New check-in while the map is zoomed

- **WHEN** the operator zoomed into a district and saves a check-in with a place
- **THEN** the new pin appears and the section stays

### Requirement: Layers of the map

The operator SHALL be able to switch these layers on and off: "Bezirke" (districts), "Gewässer" (waters), "Straßen" (roads), "Maidenhead-Raster" (locator grid) and "UTM-Raster (1 km)" (UTM grid). The two grids SHALL be off at first. On a small screen the list of layers SHALL be behind the button "Ebenen" (layers).

Tests: `tests/confirm-map.test.mjs` ("maidenheadGridLines: …", "utmGridLines: …"). The list of layers: no test.

#### Scenario: Locator grid

- **WHEN** the operator switches on "Maidenhead-Raster"
- **THEN** the map shows the 6-character squares with their names
