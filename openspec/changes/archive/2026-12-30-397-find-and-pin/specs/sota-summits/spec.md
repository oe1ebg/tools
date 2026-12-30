## MODIFIED Requirements

### Requirement: Search by name or code

The operator SHALL be able to search a summit by its name or SOTA reference in "find and pin" / "Suchen und anheften", also without an alert. It SHALL search the bundled summit list from 2 characters, with no request (issue #401). A row SHALL have the reference, the name and, if the source has them, the height, the points and the locator. For the fallback, see `sota-requests`.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …", "reference, filters, search, pins, …").

#### Scenario: Summit without an alert

- **WHEN** the operator types `schneealpe`, the name of a summit without an alert
- **THEN** the list has its row with the reference, the name, the height and the points, such as "OE/NO-003 · Schneealpe Nord · 1500m · 6 pts" / "… · 6 Pkt."

#### Scenario: Nothing found

- **WHEN** no summit and no alert matches the text
- **THEN** the list says "no summit and no alert found." / "kein Gipfel und kein Alert gefunden."

### Requirement: Number of results

The list SHALL show at most 12 summits and 8 alerts. The head of each part of the list SHALL give the number that it shows and the number of all matches.

Tests: `tests/sota-alerts-find.test.mjs` ("find: at most 12 rows, and the total of the matches"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references from the bundled list, …").

#### Scenario: 45 summits fit

- **WHEN** 45 summits match the text
- **THEN** the list has 12 summit rows, and the head says "Summits (12 of 45)" / "Gipfel (12 von 45)"

#### Scenario: 3 summits match

- **WHEN** 3 summits match the text
- **THEN** the head says "Summits (3)" / "Gipfel (3)"

### Requirement: State of a search

The tool SHALL announce the numbers of the matches without a move of the focus (WCAG 2.2 SC 4.1.3). The list SHALL say that a search runs while the tool loads the bundled list or asks the SOTA API, and why a search failed.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …", "find in view: …"). The failed search: no test.

#### Scenario: Matches of a search

- **WHEN** three summits and no alert match the text
- **THEN** the tool announces "0 alerts, 3 summits found" / "0 Alerts, 3 Gipfel gefunden"

#### Scenario: Matches in the view

- **WHEN** the operator presses "find in view" and the view has four summits
- **THEN** the tool announces "4 summits in view" / "4 Gipfel im Ausschnitt"

#### Scenario: Search fails

- **WHEN** the bundled list cannot load and the SOTA API answers the search with HTTP 503
- **THEN** the list says "search failed (HTTP 503)." / "Suche fehlgeschlagen (HTTP 503)."

### Requirement: Damaged data of a summit

The tool SHALL leave out a summit of the SOTA API that has no reference or no valid position.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API and search data gives null, never a throw"); `tests/sota-alerts-find.test.mjs` ("find: the fallback filters and orders an answer of the SOTA search API by the same rules").

#### Scenario: Result without a position

- **WHEN** one of two results of the search API has no latitude
- **THEN** the tool shows the other one

### Requirement: One reference summit

One summit SHALL be the reference, or none. The operator SHALL be able to set it from a popup and a row of the list. The status bar SHALL name it, with a button to clear it.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"). To clear it: no test.

#### Scenario: New reference

- **WHEN** Hermannskogel is the reference and the operator sets Schneeberg
- **THEN** the status bar says "reference: Schneeberg (OE/NO-001)" / "Bezug: Schneeberg (OE/NO-001)"

### Requirement: The reference has a marker

A summit of "all summits" or of a shared link that becomes the reference SHALL also be pinned. A summit of the search that has no marker is pinned when the operator chooses it ("Choose a result"). A summit with an alert that becomes the reference from its popup or its row SHALL NOT be pinned.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the shared link). Others: no test.

#### Scenario: Reference from the search

- **WHEN** the operator chooses a summit without a marker in the list of the search and presses "set as reference" in its popup
- **THEN** the summit is the reference and is in the list of pinned summits

### Requirement: Data is text

The tool SHALL show names, comments and frequencies from SOTA as text. The tool SHALL NOT read them as HTML.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link").

#### Scenario: Comment with markup

- **WHEN** the comment of an alert is `<b>not bold</b>`
- **THEN** the popup shows these characters

## ADDED Requirements

### Requirement: Forms of a name and a reference

The search SHALL NOT depend on accents and capital letters. A reference SHALL match with or without its association, with or without signs, and also when it is incomplete (issue #401).

Tests: `tests/sota-alerts-find.test.mjs` ("find: a reference with or without the association, also incomplete", "find: names without regard to accents or case"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …").

#### Scenario: Name without the umlaut

- **WHEN** the operator types `otscher`
- **THEN** the list has the row of OE/NO-002 "Ötscher", and the tool sends no request

#### Scenario: Three forms of a reference

- **WHEN** the operator types `OE/NO-001`, `no-001` or `oeno001`
- **THEN** OE/NO-001 is the first row

#### Scenario: Incomplete reference

- **WHEN** the operator types `OE/NO-0`
- **THEN** the list has only summits whose reference starts with OE/NO-0

### Requirement: Order of the summits

Better matches SHALL come first: the reference, then the start of the reference, then the name, the start of the name, the start of a word in the name, and a part of the name. Of equal matches, the nearest to the centre of the map SHALL come first (issue #401).

Tests: `tests/sota-alerts-find.test.mjs` ("find: better matches first, then the nearest to the centre of the map"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …").

#### Scenario: Equal matches

- **WHEN** three summits start with `schnee`, and the map shows Lower Austria
- **THEN** the summit nearest to the centre of the map is the first row

### Requirement: Find alerts by callsign

The field SHALL also find the loaded alerts by the callsign of the activator, in all alerts of the feed, also outside the date range and the filters (issue #401). The alerts SHALL come before the summits. A text with other signs than letters, digits and "/" SHALL find no alert.

Tests: `tests/sota-alerts-find.test.mjs` ("find alerts: the base call with prefix and suffix, the same base first"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin: alerts by callsign first, …").

#### Scenario: Start of a callsign

- **WHEN** the operator types `OE1A`
- **THEN** the list has the alerts of each callsign whose longest part starts with OE1A, before the summits

### Requirement: Callsign with a prefix or a suffix

A text with a prefix or a suffix SHALL find each alert whose callsign has the same longest part (the rule of the own callsigns), and each alert whose callsign starts with the text. Alerts with the same longest part SHALL come first, then by time.

Tests: `tests/sota-alerts-find.test.mjs` ("find alerts: the base call with prefix and suffix, the same base first"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin: alerts by callsign first, …").

#### Scenario: Callsign with a suffix

- **WHEN** the feed has alerts of `OE1ABC`, `OE1ABC/P` and `HB9/OE1ABC/P`, and the operator types `OE1ABC/P`
- **THEN** the list has the three alerts, before the summits

### Requirement: Result list

The matches SHALL be a list directly under the field, with the keyboard of the shared completion lists (WAI-ARIA APG combobox, WCAG 2.2 SC 2.1.1, 4.1.2). The rows SHALL NOT be Tab stops. The list SHALL have the name "matches" / "Treffer". There SHALL be no "search" / "suchen" button.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …", "groups: axe-core WCAG 2.2 A/AA on the toolbar, …").

#### Scenario: The keyboard

- **WHEN** the list is open and the operator presses ↓, ↓, ↑, ↑ and Esc
- **THEN** the focus goes to the first row, the second row, the first row and the field, and then the list closes and the field keeps the focus

#### Scenario: German

- **WHEN** the language is German and the list is open
- **THEN** its name is "Treffer"

### Requirement: Place of a result

Each row SHALL say where the result is: "pinned" / "angeheftet", "on the map" / "auf der Karte", "on the map, outside the view" / "auf der Karte, außerhalb des Ausschnitts", or for an alert that the filters hide "hidden by the filters" / "durch Filter verborgen".

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …", "find and pin: alerts by callsign first, …").

#### Scenario: Alert behind a filter

- **WHEN** only the band 2m is selected and the operator types the callsign of an alert on 40m
- **THEN** its row says "hidden by the filters" / "durch Filter verborgen"

### Requirement: Result list in a narrow window

The open list SHALL stay inside the window at 320 px width and at 200 % zoom, in both languages. The page SHALL NOT scroll sideways (WCAG 2.2 SC 1.4.10).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reflow: …").

#### Scenario: Narrow window

- **WHEN** the window is 320 px wide, or 640 px (200 % zoom), and the list is open, in English or German
- **THEN** the list is inside the window, and the page has no sideways scroll

### Requirement: Summits in the view from the bundled list

"find in view" / "im Ausschnitt suchen" SHALL list the summits of the bundled list in the visible part of the map, the nearest to the centre first (issue #401). It SHALL use the list under the field, with the same limit and rings. The head SHALL give the number of all summits in the view. It SHALL work at each zoom level, without the filters of "all summits" and without a request.

Tests: `tests/sota-alerts-find.test.mjs` and `tests/e2e/sota-alerts.spec.mjs` ("find in view: …").

#### Scenario: Four summits in the view

- **WHEN** the view has four summits of the list and the operator presses "find in view"
- **THEN** the list has these four, the nearest to the centre first, with the head "In view: 4 summits, nearest first" / "Im Ausschnitt: 4 Gipfel, nächste zuerst", and the tool sends no request

#### Scenario: Map of the whole world

- **WHEN** the map shows the whole world and the operator presses "find in view"
- **THEN** the list has the 12 summits nearest to the centre, and the head says "In view: 12 of … summits, nearest first" / "Im Ausschnitt: 12 von … Gipfeln, nächste zuerst"

### Requirement: Find in view without the bundled list

When the bundled list is not available, "find in view" SHALL say so in the list and SHALL send no request.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin without the bundled list: …").

#### Scenario: Without the bundled list

- **WHEN** the bundled list cannot load and the operator presses "find in view"
- **THEN** the list says "the built-in summit list is not available, so the page cannot list the summits in view." / "die eingebaute Gipfelliste ist nicht verfügbar, daher kann die Seite die Gipfel im Ausschnitt nicht auflisten.", and the tool sends nothing

### Requirement: Rings on the map

While the list is open, each match in the view SHALL have a ring on the map, and the row with the focus or the pointer a stronger ring. The rings SHALL be visible on each map layer, in both themes and in forced colours (WCAG 2.2 SC 1.4.11). They SHALL NOT move with `prefers-reduced-motion: reduce`. They SHALL go when the list closes.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: alerts by callsign first, …", "find in view: …"). The look: manual check.

#### Scenario: Two matches in the view

- **WHEN** three summits match and two of them are in the view
- **THEN** the map has two rings, and the ring of the row with the focus is stronger

#### Scenario: List closes

- **WHEN** the operator presses Esc in the list
- **THEN** the rings go

### Requirement: Choose a result

To choose a row (a click, or Enter on a row or in the field) SHALL close the list and open the popup of its summit, with the focus in the popup. A summit that has no marker SHALL be pinned first. The map SHALL move only when the summit is outside the view.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …", "find and pin: alerts by callsign first, …").

#### Scenario: Summit with a marker in the view

- **WHEN** the operator chooses the alert of a summit that is on the map and in the view
- **THEN** its popup opens and the view stays

#### Scenario: Summit without a marker

- **WHEN** the operator chooses a summit that has no marker
- **THEN** the summit is pinned and its popup opens

### Requirement: Mark of the chosen summit

The chosen summit SHALL keep a ring until its popup closes, and its rows in the list beside the map SHALL be marked (`aria-current`) until then. When the popup closes with the focus in it, the focus SHALL go back to the field (WCAG 2.2 SC 2.4.3).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: alerts by callsign first, …").

#### Scenario: Chosen summit

- **WHEN** the operator chooses the alert of a summit on the map
- **THEN** the summit has a ring, and its row in the list beside the map is marked

#### Scenario: Popup closes

- **WHEN** the operator closes the popup of the chosen summit
- **THEN** the ring and the mark of the row go, and the focus is in the field

## REMOVED Requirements

### Requirement: Summits in the visible area

**Reason**: "find in view" lists the summits of the bundled list now, not the summits with a SOTA tag in OpenStreetMap (issue #401).

**Migration**: "Summits in the view from the bundled list".

### Requirement: Alert at a result

**Reason**: An alert has its own row in the list of the search now, and the popup of a chosen summit shows its alerts (issue #401).

**Migration**: "Find alerts by callsign" and "Choose a result".

### Requirement: Buttons of a result

**Reason**: A row has one action, to choose it. The popup that opens has "pin this summit" and "set as reference" (issue #401).

**Migration**: "Choose a result", and "Add and remove a pin".
