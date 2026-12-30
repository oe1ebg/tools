## MODIFIED Requirements

### Requirement: Complete list of requests

SOTA Alerts SHALL send requests to other hosts only for the purposes in the list below, and only to these hosts. A new host, purpose, trigger or a higher limit SHALL need a change of this spec.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly the hosts in its code"; the hosts of the hiking map are listed in the test, because they are in the service's style).

#### Scenario: All requests

- **WHEN** the operator uses each function of the tool
- **THEN** the tool sends only these requests, apart from the files of the page itself:

| Request | For | Started by |
| --- | --- | --- |
| `GET api2.sota.org.uk/api/alerts` | the alerts | opening the page, "refresh alerts" / "Alerts aktualisieren" |
| `GET api2.sota.org.uk/api/summits/{association}/{code}` | one summit that is neither stored nor in the bundled list, or any summit after "reload summit data" / "Gipfeldaten neu laden" | loaded alerts, a shared link, "reload summit data" |
| `GET api2.sota.org.uk/api/summits/search/{text}` | the summit search, only when the bundled list cannot be loaded | typing |
| map tiles from `*.tile.opentopomap.org`, `tile.openstreetmap.org` or `mapsneu.wien.gv.at` | the background of the map | the map on the screen |
| style, tiles, fonts and symbols from `styles.maptoolkit.org`, `tiles.maptoolkit.org`, `fonts.maptoolkit.org`, `icons.maptoolkit.org` and `tiles.mapterhorn.com` | the hiking map | the map on the screen, with this layer |
| `GET data/summit-lookup.json` (bundled) | positions of summits, the summit search and "find in view" / "im Ausschnitt suchen" | the first summit that is not stored, the first search, the first "find in view" |
| `GET data/summits.json` (bundled) | "all summits" / "Alle Gipfel" | the first use of this button or of a filter for it, a shared link with such a filter |

#### Scenario: Links

- **WHEN** the operator follows a link to sotadata.org.uk or sotl.as
- **THEN** the browser opens that site in a new tab, and the tool itself sends no request to it

### Requirement: No repeated requests without the operator

The tool SHALL NOT repeat a request to the SOTA API on a timer. It SHALL NOT send a request again by itself after an error. New data SHALL need an action of the operator.

Tests: no test.

#### Scenario: Page stays open

- **WHEN** the page is open for an hour and the operator does nothing
- **THEN** the tool sends no request to the SOTA API in this hour after the start

### Requirement: Position of a pin

A pin SHALL keep the position of the result or marker it was made from, without a limit of age and without a request. For the search and "find in view" this is the position in the bundled list, or without it the position that the search API gave. The map SHALL use the position of a pin only if the loaded alerts give none.

Tests: no test.

#### Scenario: Pin from the area search

- **WHEN** OE/NO-001 has no alert, and the operator chooses it in the list of "find in view"
- **THEN** its marker is at the position of the bundled list, also after "refresh alerts", and the tool sends no request for this summit

#### Scenario: Pin from the search without the bundled list

- **WHEN** OE/NO-001 has no alert, the bundled list cannot load, and the search API gives 47.79, 15.75
- **AND** the operator chooses it in the list of the search
- **THEN** its marker is at 47.79, 15.75, also after "refresh alerts", and the tool sends no request for this summit

#### Scenario: Alert for a pinned summit

- **WHEN** the feed has an alert for this summit at the next visit, and the bundled list has 47.767, 15.806
- **THEN** its marker is at 47.767, 15.806, and the pin keeps 47.79, 15.75

### Requirement: Damaged bundled files

A bundled file that is not a list, is empty, or has less than 90 % valid entries SHALL count as not loaded. In a file with at least 90 % valid entries the tool SHALL use the valid ones.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API and search data gives null, never a throw").

#### Scenario: One entry of 20 is damaged

- **WHEN** one of 20 entries has no valid position
- **THEN** the tool uses the other 19

#### Scenario: File with another format

- **WHEN** the file is `{"summits": []}`
- **THEN** the tool warns and uses the limit of 20 requests, and does not ask the SOTA API for every summit

### Requirement: When the summit search sends a request

The summit search SHALL send a request only when the bundled list cannot be loaded (issue #401). Then it SHALL start 350 ms after the last change, with at least 3 characters, and SHALL stop after 15 s. The tool SHALL show only the results that match the whole text (`sota-summits`).

Tests: `tests/sota-alerts-find.test.mjs` ("find: the fallback filters …"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin without the bundled list: …"). The 15 s: no test.

#### Scenario: Bundled list loaded

- **WHEN** the bundled list is loaded and the operator types `schneeberg`
- **THEN** the tool sends no request

#### Scenario: Two characters

- **WHEN** the bundled list cannot load and the operator types `mo`
- **THEN** the tool sends nothing, and the list says "without the built-in summit list, the summit search needs 3 characters." / "ohne die eingebaute Gipfelliste braucht die Gipfelsuche 3 Zeichen."

#### Scenario: Field cut below 3 characters

- **WHEN** the bundled list cannot load, results are on the screen, and the operator deletes characters until 2 are left
- **THEN** the summit results go away, and the list says that the search needs 3 characters

### Requirement: No second request for the same text

A text whose results arrived SHALL NOT be sent again until the page is loaded again. Capital and small letters, and blanks at the ends, SHALL make no difference.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("summit search without the built-in list: an older search never replaces a newer result or reopens a cleared list"; the results, not the number of requests). Capital letters: no test.

#### Scenario: Back to the text before

- **WHEN** the bundled list cannot load, and the operator searches for `mount`, then for `mountain`, then for `MOUNT`
- **THEN** the third search shows the first results and sends nothing

### Requirement: The newest search wins

A new search, "find in view" or a text below 2 characters SHALL cancel the search before it. An answer that comes late SHALL NOT replace newer results and SHALL NOT open the list again.

Tests: `tests/sota-alerts.test.mjs` ("createLatest: a newer begin() or cancel() supersedes and aborts the older one"); `tests/e2e/sota-alerts.spec.mjs` ("summit search without the built-in list: an older search never replaces a newer result or reopens a cleared list").

#### Scenario: Slow first answer

- **WHEN** the answer for `slow` comes after the answer for the newer search `test`
- **THEN** the page shows only the results for `test`

## ADDED Requirements

### Requirement: No "/" in the summit search

The summit search SHALL NOT send "/", because the SOTA API answers HTTP 400 for it. It SHALL send the part after the last "/", and nothing when that part is empty (issue #401).

Tests: `tests/sota-alerts-api.test.mjs` ("summit search: never sends \"/\", only the part after the association"); `tests/e2e/sota-alerts.spec.mjs` ("find and pin without the bundled list: …").

#### Scenario: Reference without the bundled list

- **WHEN** the bundled list cannot load and the operator types `OE/NO-001`
- **THEN** the tool requests `/api/summits/search/NO-001`, and the list shows only OE/NO-001

#### Scenario: Only the association

- **WHEN** the bundled list cannot load and the operator types `OE/`
- **THEN** the tool sends nothing

## REMOVED Requirements

### Requirement: When the area search sends a request

**Reason**: "find in view" lists the summits of the bundled list and sends no request (issue #401).

**Migration**: "Summits in the visible area" in `sota-summits`.

### Requirement: One area search at a time

**Reason**: There is no area search request any more (issue #401).

**Migration**: "Summits in the visible area" in `sota-summits`.

### Requirement: Pause after HTTP 429

**Reason**: The tool no longer asks Overpass (issue #401).

**Migration**: None.

### Requirement: What Overpass learns

**Reason**: The tool no longer asks Overpass (issue #401).

**Migration**: None.

### Requirement: Errors of the area search

**Reason**: "find in view" sends no request, so it has no errors of a request. Without the bundled list it says so ("Summits in the visible area" in `sota-summits`).

**Migration**: "Summits in the visible area" in `sota-summits`.
