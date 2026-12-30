# sota-summits Specification

## Purpose

The purpose is to find and compare summits: "With the alerts that are there, which summit gives me the most contacts?" The operator searches a summit, pins it, sets a reference, sees distance and height difference, and can send all this as a link.

Scope: SOTA Alerts. When a search sends a request, and the limits of a shared link, are in [sota-requests](../sota-requests/spec.md). The markers and popups are in [sota-map](../sota-map/spec.md), and the list of alerts is in [sota-alerts](../sota-alerts/spec.md). The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 13 and 15 of the change `246-baseline-sota-wavelog`):

- Any query in the address, such as `?utm=1`, counts as a shared link.

## Requirements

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

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: names and references …", "find in view: …", "find and pin without the bundled list: a short part …").

#### Scenario: Matches of a search

- **WHEN** three summits and no alert match the text
- **THEN** the tool announces "0 alerts, 3 summits found" / "0 Alerts, 3 Gipfel gefunden"

#### Scenario: Matches in the view

- **WHEN** the operator presses "find in view" and the view has four summits
- **THEN** the tool announces "4 summits in view" / "4 Gipfel im Ausschnitt"

#### Scenario: Search fails

- **WHEN** the bundled list cannot load and the SOTA API answers the search with HTTP 503
- **THEN** the list says "search failed (HTTP 503)." / "Suche fehlgeschlagen (HTTP 503).", and the tool announces it

### Requirement: Damaged data of a summit

The tool SHALL leave out a summit of the SOTA API that has no reference or no valid position.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API and search data gives null, never a throw").

#### Scenario: Result without a position

- **WHEN** one of two results of the search API has no latitude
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

One summit SHALL be the reference, or none. The operator SHALL be able to set it from a popup and a row of the list. The status bar SHALL name it, with a button to clear it.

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

A summit of "all summits" or of a shared link that becomes the reference SHALL also be pinned. A summit of the search that has no marker is pinned when the operator chooses it ("Choose a result"). A summit with an alert that becomes the reference from its popup or its row SHALL NOT be pinned.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the shared link). Others: no test.

#### Scenario: Reference from the search

- **WHEN** the operator chooses a summit without a marker in the list of the search and presses "set as reference" in its popup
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

The tool SHALL show names, comments and frequencies from SOTA as text. The tool SHALL NOT read them as HTML.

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

### Requirement: A failed search keeps the alerts

When the search of the SOTA API fails, the list SHALL keep the rows of the alerts that match the text, below the note about the failure (issue #421).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin without the bundled list: a short part is not sent; a failed search keeps the alerts of a callsign").

#### Scenario: Search fails for a callsign

- **WHEN** the bundled list cannot load, the SOTA API answers the search with HTTP 503, and the operator types `OE1ABC`, the callsign of a loaded alert
- **THEN** the list shows "search failed (HTTP 503)." and the row of that alert

### Requirement: Letters without an accent mark

The search SHALL find the letters ø, ł, æ and ð by o, l, ae and d, in small and capital letters (issue #421).

Tests: `tests/sota-alerts-find.test.mjs` ("foldText: ø ł æ ð as o l ae d", "find: a name with ø or ł by its plain form").

#### Scenario: Plain form of a name

- **WHEN** the operator types `galdhopiggen` or `lysica`
- **THEN** the list has the row of "Galdhøpiggen" or "Łysica"

### Requirement: Enter acts only on the current matches

Enter in the field SHALL choose a row only when the list shows the matches of the current text. Before that, Enter in the field SHALL do nothing (issue #421).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: Enter right after typing never chooses a row of the text before").

#### Scenario: Enter right after typing

- **WHEN** the list for `schnee` is open, and the operator types `hermannskogel` and presses Enter before the new matches are shown
- **THEN** no summit is pinned and no popup opens, and Enter on the new list opens the popup of Hermannskogel

### Requirement: List closed after the popup

When the popup of the chosen summit closes and the focus goes back to the field, the list SHALL stay closed until the next input or the next focus by the operator (issue #421).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("find and pin: after ✕ and after \"set as reference\" in the card, …").

#### Scenario: Close the popup

- **WHEN** the operator closes the popup of the chosen summit with ✕
- **THEN** the focus is in the field, and the list is closed

#### Scenario: Set as reference in the popup

- **WHEN** the operator presses "set as reference" in the popup of the chosen summit
- **THEN** the summit is the reference, the focus is in the field, and the list is closed until the operator types again
