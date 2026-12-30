## MODIFIED Requirements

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

## ADDED Requirements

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
