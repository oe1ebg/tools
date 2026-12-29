# sota-summits Specification

## Purpose

The purpose is to find and compare summits: "With the alerts that are there, which summit gives me the most contacts?" The operator searches a summit, pins it, sets a reference, sees distance and height difference, and can send all this as a link.

Scope: SOTA Alerts. When a search sends a request, and the limits of a shared link, are in [sota-requests](../sota-requests/spec.md). The markers and popups are in [sota-map](../sota-map/spec.md), and the list of alerts is in [sota-alerts](../sota-alerts/spec.md). The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 13 and 15 of the change `246-baseline-sota-wavelog`):

- With more than 30 results the text says "30 summits found" and does not say that there are more.
- Any query in the address, such as `?utm=1`, counts as a shared link.

## Requirements

### Requirement: Search by name or code

The operator SHALL be able to search a summit by its name or SOTA reference, also one without an alert. A result SHALL have the name and the reference and, if the source has them, the height, the points and the locator. When a search sends a request is in `sota-requests`.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"); `tests/sota-alerts.test.mjs` ("summit shapes: API, search, OSM and the build-time lookup").

#### Scenario: Summit without an alert

- **WHEN** the operator types `schneeberg`
- **THEN** the results have the line "Schneeberg OE/NO-001 · 2076m · 10 pts · JN77VS" / "… · 10 Pkt. · …" with its two buttons

#### Scenario: Nothing found

- **WHEN** no summit has the name
- **THEN** the results say "no summits found." / "keine Gipfel gefunden."

### Requirement: Number of results

The tool SHALL show at most the first 30 results of a search.

Tests: no test.

#### Scenario: 45 summits fit

- **WHEN** the SOTA API delivers 45 summits
- **THEN** 30 of them are shown

### Requirement: Alert at a result

A result whose summit has alerts in the date range SHALL show the time, callsign and name of the first 3. It SHALL also show the number of the others.

Tests: `tests/sota-alerts.test.mjs` ("time display: UTC primary by default, local as the other zone"; the text). In the results: no test.

#### Scenario: Summit with 4 alerts

- **WHEN** a summit in the results has 4 alerts in the range
- **THEN** its line "alert: …" / "Alert: …" has 3 of them and "+1 more" / "+1 weitere"

### Requirement: Buttons of a result

A result SHALL have "+ pin" / "+ anheften" and "set as reference" / "als Bezug setzen". After the action the button SHALL be disabled and SHALL say "pinned ✓" / "angeheftet ✓" or "reference ✓" / "Bezug ✓". Only one result SHALL be the reference.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the pin). The reference: no test.

#### Scenario: Second reference

- **WHEN** the operator sets the first result as reference and then the second one
- **THEN** the second one says "reference ✓", and the first one offers "set as reference" again and stays pinned

### Requirement: Summits in the visible area

"find in view" / "im Ausschnitt suchen" SHALL show the summits in the visible part of the map that have a SOTA reference in OpenStreetMap. It SHALL show them in the same place and with the same buttons as the name search. If there are none, the text SHALL say that OpenStreetMap does not have all summits.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: API, search, OSM and the build-time lookup"). The page: no test.

#### Scenario: No summit with a tag

- **WHEN** no summit in the area has the tag
- **THEN** the text is "no OSM-tagged SOTA summits found in this view (coverage is partial…" / "keine in OSM markierten SOTA-Gipfel in diesem Ausschnitt (die Abdeckung ist lückenhaft…"

### Requirement: State of a search

The tool SHALL say that a search runs, how many results it shows, or why it failed. It SHALL also announce this text without a move of the focus (WCAG 2.2 SC 4.1.3).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the number). Other states: no test.

#### Scenario: Search fails

- **WHEN** the SOTA API answers the search with HTTP 503
- **THEN** the text is "search failed (HTTP 503)." / "Suche fehlgeschlagen (HTTP 503)."

### Requirement: Damaged data of a summit

The tool SHALL leave out a summit of the SOTA API or of OpenStreetMap that has no reference or no valid position.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API, search and OSM data gives null, never a throw").

#### Scenario: Result without a position

- **WHEN** one of two results has no latitude
- **THEN** the tool shows the other one

### Requirement: Pins stay

A pinned summit SHALL be on the map and in the list "pinned summits" / "angeheftete Gipfel" until the operator removes it. It SHALL be there with or without an alert and with any filter. It SHALL also be there at the next visit.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"). The next visit: no test.

#### Scenario: Pin without an alert

- **WHEN** the operator pins a summit without an alert and opens the page again the next day
- **THEN** the summit is on the map and in the list

### Requirement: Add and remove a pin

"pin this summit" / "diesen Gipfel anheften" in the popup of a summit SHALL pin it. "remove pin" / "Pin entfernen" in the popup and in the list SHALL remove it. To remove a pin SHALL NOT clear the reference.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the list). The popup: no test.

#### Scenario: Remove the pin of the reference

- **WHEN** the reference has no alert and the operator removes its pin
- **THEN** its marker goes away, and the status bar still names it as the reference

### Requirement: Row of a pin

A row of the pinned summits SHALL have the name, the reference, the height, the points and the locator, as far as they are known. It SHALL also have the alerts that pass all filters, and the distance to the reference summit.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the name). Other parts: no test.

#### Scenario: Pin with an alert

- **WHEN** a pinned summit has an alert in the date range
- **THEN** its row has "alert: 2026-12-17 14:05Z · OE1ABC/P (Name)" / "Alert: …"

### Requirement: One reference summit

One summit SHALL be the reference, or none. The operator SHALL be able to set it from a popup, a row of the list and a search result. The status bar SHALL name it, with a button to clear it.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"). To clear it: no test.

#### Scenario: New reference

- **WHEN** Hermannskogel is the reference and the operator sets Schneeberg
- **THEN** the status bar says "reference: Schneeberg (OE/NO-001)" / "Bezug: Schneeberg (OE/NO-001)"

### Requirement: A row sets and clears the reference

A click, Enter or Space on a row of an alert SHALL set its summit as the reference. If its summit is the reference, they SHALL clear it. The row SHALL state this with `aria-pressed`, and after the keyboard it SHALL keep the focus. A row of a pin SHALL have the same for the mouse and a button for the keyboard (WCAG 2.2 SC 2.1.1, 4.1.2).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link", "keyboard: the Tab order with every panel open").

#### Scenario: Enter two times

- **WHEN** the focus is on a row and the operator presses Enter two times
- **THEN** the summit is the reference and then not, and the focus stays on the row

### Requirement: The reference has a marker

A search result, a summit of "all summits" or a shared link that becomes the reference SHALL also be pinned. A summit with an alert that becomes the reference from its popup or its row SHALL NOT be pinned.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the shared link). Others: no test.

#### Scenario: Reference from the search

- **WHEN** the operator presses "set as reference" at a result
- **THEN** the summit is the reference and is in the list of pinned summits

### Requirement: Distance and height difference

With a reference, the popup of each other marker and the row of each other summit SHALL show the great-circle distance. The distance SHALL be in km with one decimal. If both heights are known, the popup and the row SHALL also show the height difference in m with its sign.

Tests: `tests/sota-alerts.test.mjs` ("meta line, distance/elevation to the reference"); `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link").

#### Scenario: Higher summit

- **WHEN** Hermannskogel (542 m) is the reference and the other summit is Schneeberg (2076 m)
- **THEN** the text is "66.6 km, +1534 m from reference (Hermannskogel)" / "66,6 km, +1534 m vom Bezug (Hermannskogel)"

#### Scenario: Height not known

- **WHEN** the height of one of the two is not known
- **THEN** the text has only the distance

### Requirement: Links of a summit

The popup of a summit SHALL have the links "sotadata ↗" and "sotl.as ↗" to the page of this summit. They SHALL open in a new tab.

Tests: `tests/sota-alerts.test.mjs` ("points colours (sotl.as) and links"); `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link").

#### Scenario: Links of OE/WI-001

- **WHEN** the popup of OE/WI-001 is open
- **THEN** the links go to `https://www.sotadata.org.uk/en/summit/OE/WI-001` and `https://sotl.as/summits/OE/WI-001`

### Requirement: Data is text

The tool SHALL show names, comments and frequencies from SOTA and OpenStreetMap as text. The tool SHALL NOT read them as HTML.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link").

#### Scenario: Comment with markup

- **WHEN** the comment of an alert is `<b>not bold</b>`
- **THEN** the popup shows these characters

### Requirement: Content of a shared link

"copy link to this view" / "Link zu dieser Ansicht kopieren" SHALL copy a link as readable text. The link SHALL have the date range, the reference, the pins, the selected bands and modes and the filters for "all summits" that are set. The link SHALL NOT have the own callsigns, the theme, the map layer, the language or the time zone.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"); `tests/e2e/sota-alerts.spec.mjs` ("all summits: a kept filter …").

#### Scenario: Link with all parts

- **WHEN** the range, a reference, two pins, two bands and a mode are set
- **THEN** the query is `?from=2026-10-07&to=2026-10-20&ref=OE%2FWI-001&pins=OE%2FWI-001%2COE%2FNO-001&bands=2m%2C40m&modes=CW`

#### Scenario: Link with filters

- **WHEN** the points are from 6 to 10, the activations have only the maximum 3, and "not activated" this year is selected
- **THEN** the query also has `pts=6-10&act=-3&year=no`

### Requirement: Copy not possible

After the copy, the button SHALL say "link copied ✓" / "Link kopiert ✓". If the browser does not permit the copy, the tool SHALL show the link in a dialog from which the operator can copy it.

Tests: no test.

#### Scenario: Clipboard blocked

- **WHEN** the browser refuses to write to the clipboard
- **THEN** a dialog "copy this share link:" / "diesen Link kopieren:" has the link, and then the button says "link ready ✓" / "Link bereit ✓"

### Requirement: Open a link: pins are added

The tool SHALL add the pins and the reference of a shared link to the pins of the operator. Pins that were there SHALL stay.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"). Pins that were there: no test.

#### Scenario: Own pin and shared pin

- **WHEN** OE/NO-001 is pinned and the operator opens a link with the pin OE/WI-001
- **THEN** both are pinned

### Requirement: Open a link: only valid references

From a link the tool SHALL use only references with the form of a SOTA reference, such as `OE/WI-001` or `W7A/AW-001`. Small letters SHALL be valid too. The tool SHALL leave out other and repeated pins and SHALL warn with their number. It SHALL warn about a wrong reference.

Tests: `tests/sota-alerts.test.mjs` ("share link: pins and reference validated, deduplicated and capped"); `tests/e2e/sota-alerts.spec.mjs` ("a shared link: malformed and repeated pins skipped, live lookups capped").

#### Scenario: Two wrong pins and a repeated one

- **WHEN** a link has `ZZ/TE-100`, `zz/te-100`, `../../etc` and `nope`
- **THEN** one summit is pinned, and the warning starts with "the page skipped 3 pins from the shared link" / "die Seite hat 3 Pins aus dem geteilten Link übersprungen"

### Requirement: Open a link: summit not found

The tool SHALL leave out a summit of a link that has no position, with a warning. For the reference the warning SHALL name it.

Tests: no test.

#### Scenario: Reference without a position

- **WHEN** nobody knows the reference ZZ/TE-999 of a link
- **THEN** a warning is "the page could not find the reference summit of the shared link (ZZ/TE-999)." / "die Seite hat den Bezugsgipfel des geteilten Links (ZZ/TE-999) nicht gefunden."

### Requirement: Open a link: bands and modes

The bands of a link SHALL replace the kept bands of the operator, and its modes the kept modes, also for the next visit. A part that the link does not have SHALL stay as it was.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"; the text of the link); `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the bands). Kept values: no test.

#### Scenario: Link with a band, kept mode

- **WHEN** 40m and CW are kept and the operator opens a link with `bands=2m`
- **THEN** 2m and CW are selected, also at the next visit

### Requirement: Open a link: range and view

The date range of a link SHALL replace the range at the start. The map SHALL frame the content, also if a view is kept. Then the tool SHALL remove the query from the address.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the address). Range and view: no test.

#### Scenario: Return to the tool

- **WHEN** a kept view shows Norway and the operator opens a link with two summits in Austria
- **THEN** the map shows the two summits, and the address has no query

### Requirement: Open a link: filter of all summits

Each filter for "all summits" of a link SHALL replace the kept one, also for the next visit, and "all summits" SHALL go on. A filter that the link does not have SHALL stay as it was. A filter that is not valid SHALL count as not there.

Tests: `tests/sota-alerts.test.mjs` (new; the text of the link); `tests/e2e/sota-alerts.spec.mjs` (new; the dots).

#### Scenario: Link with one filter

- **WHEN** "never" is kept and the operator opens a link with `pts=8-10`
- **THEN** both filters are set, and "all summits" is on

#### Scenario: Filter with an invalid value

- **WHEN** a link has `pts=3-99&act=x&year=maybe`
- **THEN** the kept filters stay, and "all summits" stays off

#### Scenario: Limits in the wrong order

- **WHEN** a link has `act=5-2`
- **THEN** the filter is from 2 to 5
