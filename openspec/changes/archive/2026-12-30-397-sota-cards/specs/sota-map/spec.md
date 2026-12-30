## ADDED Requirements

### Requirement: Place of a popup

The popup of a marker or of a dot SHALL be completely inside the map, and SHALL NOT be under a control of the map: the zoom buttons, "locate me", the layers, the credits or the logo. It SHALL open above its marker, else below it, else beside it. To open it SHALL NOT move the map. (SC 1.4.10, 2.4.11; #403)

Tests: `tests/sota-alerts.test.mjs` ("card place: …"); `tests/e2e/sota-alerts.spec.mjs` ("cards: …").

#### Scenario: Marker at the top edge

- **WHEN** a marker is at the top edge of the map and the operator opens its popup
- **THEN** the popup is below the marker, and the map does not move

#### Scenario: Marker in a corner of a phone

- **WHEN** the map is 320 px wide, a marker is in a corner and the operator opens its popup
- **THEN** the popup is completely visible and not under a control

#### Scenario: Pointer at the edge

- **WHEN** the pointer goes on a marker at the edge of the map
- **THEN** the popup opens completely inside the map, and the map does not move

### Requirement: Height and tip of a popup

A popup that is higher than the free space of the map SHALL scroll inside. The tip of a popup SHALL show only when the popup is above its marker. (#403)

Tests: `tests/sota-alerts.test.mjs` ("card place: …"); `tests/e2e/sota-alerts.spec.mjs` ("cards: at the corners, …").

#### Scenario: Many alerts on a phone

- **WHEN** the map is 320 px wide and a summit has eight alerts
- **THEN** its popup is inside the map, and its alerts scroll inside the popup

#### Scenario: Below its marker

- **WHEN** the popup is below its marker
- **THEN** it has no tip

### Requirement: Buttons of a popup

A button of a popup SHALL NOT break inside its text. When the buttons do not fit on one line, each button SHALL go to the next line as a whole. (#403)

Tests: `tests/e2e/sota-i18n.spec.mjs` ("the card in German: …").

#### Scenario: German buttons

- **WHEN** the language is German and the map is 1400 px wide
- **THEN** "als Bezug setzen" and "diesen Gipfel anheften" are each one line of text

### Requirement: Links in the credits

The links in the credits of the map SHALL be underlined, for each layer and in each theme. Their colour alone does not set them apart from the text around them. (WCAG 2.2 SC 1.4.1; #403)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("cards: axe-core WCAG 2.2 A/AA on the map with a card open and the credits, …").

#### Scenario: Dark theme

- **WHEN** the theme is dark and a card is open
- **THEN** each link in the credits is underlined, and axe-core finds no violation on the map with its credits

## MODIFIED Requirements

### Requirement: Content of a popup

The popup of a summit SHALL have, in this order: its name; its reference, height, points and locator as far as they are known; the two links on one line; the buttons for the reference and the pin; its alerts that pass all filters, the earliest first. Each alert SHALL have its callsign, date and time, frequency and comment. (#403)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups …", "cards in Vienna › …"); `tests/sota-alerts.test.mjs` ("meta line, …").

#### Scenario: Pinned summit without an alert

- **WHEN** a pinned summit has no alert that passes the filters
- **THEN** the popup says "no alerts in the current date range" / "keine Alerts im gewählten Zeitraum"

#### Scenario: Order

- **WHEN** the popup of ZZ/TE-001 "Test Peak" with two alerts is open
- **THEN** it has "Test Peak", then "ZZ/TE-001 · 1000m · 4 pts · JN77SM", then "sotadata ↗" and "sotl.as ↗" on one line, then the buttons, then the two alerts

### Requirement: Popup of a dot

A click on a dot SHALL open its popup. The popup SHALL have the name, reference, height, points with the bonus, and the number of activations with the date of the last one (`YYYY-MM-DD`). It SHALL also have the two links and the buttons for the pin and the reference. If the list has no data on activations, the popup SHALL NOT have the part about the activations.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: a filter switches …", "cards: the card of a dot …"). Others: no test.

#### Scenario: Compare a dot

- **WHEN** a reference is set and the popup of a dot is open
- **THEN** the popup has no distance and the map no line
- **AND** after "pin this summit" / "diesen Gipfel anheften" the marker has both

#### Scenario: Reference from a dot

- **WHEN** the operator presses "set as reference" / "als Bezug setzen" in the popup of a dot
- **THEN** the summit is the reference, is pinned and has a marker

#### Scenario: Activated summit

- **WHEN** a summit has 80 activations, the last one on 2026-08-26
- **THEN** its popup has "80 activations, last 2026-08-26" / "80 Aktivierungen, zuletzt 2026-08-26"

#### Scenario: Summit without an activation

- **WHEN** the list has data on activations, and none for this summit
- **THEN** its popup has "never activated" / "noch nie aktiviert"
