# sota-requests Specification

## Purpose

This spec lists every network request of SOTA Alerts, what starts it and where its limit is. Volunteers run the API of Summits On The Air (SOTA), without a promise that it is available, so the tool asks as little as possible. A request that is not in this spec needs a change of this spec first. Before that, read the decision on the terms of the SOTA API in `design.md` of this capability.

Scope: SOTA Alerts. What the tool does with the answers is in [sota-alerts](../sota-alerts/spec.md), [sota-summits](../sota-summits/spec.md) and [sota-map](../sota-map/spec.md). The fields of the answers and the bundled files are in `tools/sota-alerts/README.md`.

Open, not a rule of this spec (conflicts 4 and 39 of the change `246-baseline-sota-wavelog`):

- When Overpass starts to answer and then stops, the text names an unexpected response and not the time limit.
- For an HTTP error without its own text, such as 500, the text has only the number and no advice.

## Requirements

### Requirement: Complete list of requests

SOTA Alerts SHALL send requests to other hosts only for the purposes in the list below, and only to these hosts. A new host, purpose, trigger or a higher limit SHALL need a change of this spec.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly the hosts in its code"; the hosts of the hiking map are listed in the test, because they are in the service's style; the test reads `api.js`, with no duplicates); `tests/e2e/sota-pathcheck.spec.mjs` ("a change of band: …").

#### Scenario: All requests

- **WHEN** the operator uses each function of the tool
- **THEN** the tool sends only these requests, apart from the files of the page itself:

| Request | For | Started by |
| --- | --- | --- |
| `GET api2.sota.org.uk/api/alerts` | the alerts | opening the page, "refresh alerts" / "Alerts aktualisieren" |
| `GET api2.sota.org.uk/api/summits/{association}/{code}` | one summit that is neither stored nor in the bundled list, or any summit after "reload summit data" / "Gipfeldaten neu laden" | loaded alerts, a shared link, "reload summit data" |
| `GET api2.sota.org.uk/api/summits/search/{text}` | the summit search | typing, "search" / "suchen", Enter |
| `POST overpass-api.de/api/interpreter` | summits with a SOTA reference in OpenStreetMap | "find in view" / "im Ausschnitt suchen" |
| map tiles from `*.tile.opentopomap.org`, `tile.openstreetmap.org` or `mapsneu.wien.gv.at` | the background of the map | the map on the screen |
| style, tiles, fonts and symbols from `styles.maptoolkit.org`, `tiles.maptoolkit.org`, `fonts.maptoolkit.org`, `icons.maptoolkit.org` and `tiles.mapterhorn.com` | the hiking map | the map on the screen, with this layer |
| `GET tiles.mapterhorn.com/{z}/{x}/{y}.webp` | the terrain of a path check: limits in [sota-path-check](../sota-path-check/spec.md) | "path check" / "Funkstrecke prüfen" |
| `GET data/summit-lookup.json` (bundled) | positions of summits | the first summit that is not stored |
| `GET data/summits.json` (bundled) | "all summits" / "Alle Gipfel" | the first use of this button or of a filter for it, a shared link with such a filter |

#### Scenario: Links

- **WHEN** the operator follows a link to sotadata.org.uk or sotl.as
- **THEN** the browser opens that site in a new tab, and the tool itself sends no request to it

### Requirement: No repeated requests without the operator

The tool SHALL NOT repeat a request to the SOTA API or to Overpass on a timer. It SHALL NOT send a request again by itself after an error. New data SHALL need an action of the operator.

Tests: `tests/sota-alerts-api.test.mjs` ("Overpass handles network/CORS failures, refusals and invalid responses without retrying"). SOTA API: no test.

#### Scenario: Page stays open

- **WHEN** the page is open for an hour and the operator does nothing
- **THEN** the tool sends no request to the SOTA API or to Overpass in this hour after the start

### Requirement: When the alerts are loaded

The tool SHALL load the alerts one time when the page opens and one time for each "refresh alerts" / "Alerts aktualisieren". It SHALL NOT store the alerts for a later visit.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("renders stubbed alerts on the map", "a failed refresh keeps the last-known alerts, marked as such").

#### Scenario: Open the page again

- **WHEN** the operator opened the page before and opens it again
- **THEN** the tool requests the alerts again and shows no alert of the visit before

### Requirement: Time limit for the alerts

The tool SHALL cancel the request for the alerts 20 s after its start, also when the answer began but did not end. After that, "refresh alerts" SHALL work again.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a hung alerts request runs into the deadline; refresh works afterwards"); `tests/sota-alerts.test.mjs` ("withDeadline: result, timeout …").

#### Scenario: Server does not answer

- **WHEN** the SOTA API does not answer for 20 s at the start
- **THEN** the page says "could not load SOTA alerts (timed out after 20 s)…" / "die Seite konnte die SOTA-Alerts nicht laden (nach 20 s abgebrochen)…" and the two refresh buttons are available

### Requirement: One refresh at a time

The start of the page, "refresh alerts" and "reload summit data" SHALL NOT run at the same time. While one runs, both buttons SHALL be disabled. After it, also after an error, they SHALL be enabled.

Tests: `tests/sota-alerts.test.mjs` ("createExclusive: no overlapping runs, released after an error"); `tests/e2e/sota-alerts.spec.mjs` ("a hung alerts request runs into the deadline; refresh works afterwards").

#### Scenario: Buttons during the start

- **WHEN** the page still loads the alerts
- **THEN** "refresh alerts" and "reload summit data" are disabled, and they are enabled when the start ends

### Requirement: Where a summit position comes from

The position of a summit with an alert SHALL come from the first of these sources that has it:

1. this browser, if stored less than 30 days ago
2. the bundled list
3. the SOTA API

A new pin from a shared link SHALL get its position in the same way. For other pins see "Position of a pin".

Tests: `tests/sota-alerts.test.mjs` ("summit lookup: cache, then the static lookup, the live API only for the rest", "summit lookup: no static load and no save when the cache has everything").

#### Scenario: One summit is not in the list

- **WHEN** the alerts name OE/WI-001, which is in the bundled list, and ZZ/TE-001, which is not
- **THEN** the tool asks the SOTA API only for ZZ/TE-001

#### Scenario: Stored position is old

- **WHEN** the stored position of a summit is 31 days old and the summit is in the bundled list
- **THEN** the tool uses the list, stores the position again, and asks nothing

#### Scenario: Everything is stored

- **WHEN** all summits have a stored position that is less than 30 days old
- **THEN** the tool does not load the bundled list

### Requirement: Position of a pin

A pin SHALL keep the position of the result or marker it was made from, without a limit of age and without a request. For "find in view" this is the position in OpenStreetMap. The map SHALL use the position of a pin only if the loaded alerts give none.

Tests: no test.

#### Scenario: Pin from the area search

- **WHEN** OE/NO-001 has no alert, is at 47.767, 15.806 in the bundled list and at 47.79, 15.75 in OpenStreetMap
- **AND** the operator pins it from the results of "find in view"
- **THEN** its marker is at 47.79, 15.75, also after "refresh alerts", and the tool sends no request for this summit

#### Scenario: Alert for a pinned summit

- **WHEN** the feed has an alert for this summit at the next visit
- **THEN** its marker is at 47.767, 15.806, and the pin keeps 47.79, 15.75

### Requirement: Limits for single summits

The tool SHALL send at most 6 requests for single summits at the same time and SHALL cancel each one after 15 s. A summit that the API does not know, that has no valid position or whose request fails SHALL stay without a position. The tool SHALL NOT guess a position.

Tests: `tests/sota-alerts.test.mjs` ("summit lookup: at most FETCH_POOL_SIZE live requests at once", "summit lookup: a failing live request is left out, the others still resolve"). The 15 s: no test.

#### Scenario: Code that does not exist

- **WHEN** an alert names ZL3/CB-XXX and the API answers with 404
- **THEN** the alert has no marker, and the warnings name the summit

### Requirement: Refresh of the summit data

"reload summit data" / "Gipfeldaten neu laden" SHALL ask the SOTA API for each summit of the loaded alerts, also outside the date range and the filters. It SHALL NOT use stored positions or the bundled list. A summit whose request fails SHALL keep its known position.

Tests: `tests/sota-alerts.test.mjs` ("summit lookup: force goes to the live API for every entry"). Alerts outside the range, and the kept position: no test.

#### Scenario: Alert outside the date range

- **WHEN** the feed has alerts for two summits, one of them after the end of the date range, and the operator presses the button
- **THEN** the tool asks the SOTA API for both summits

#### Scenario: Request fails

- **WHEN** the request for a summit that is on the map fails
- **THEN** the summit stays on the map

#### Scenario: Pin without an alert

- **WHEN** a pinned summit has no alert in the feed
- **THEN** the tool does not ask for it

### Requirement: Bundled list not available

While the bundled list cannot be loaded, the tool SHALL warn and SHALL ask the SOTA API for at most 20 summits in one visit. Alerts and a shared link SHALL use this number together. "reload summit data" is not part of it.

Tests: `tests/sota-alerts.test.mjs` ("summit lookup: without the static list, live lookups are capped for the session"); `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: live lookups capped, a warning, retried on refresh").

#### Scenario: 25 summits without the list

- **WHEN** the list cannot be loaded and the alerts name 25 summits that are not stored
- **THEN** 20 summits are on the map, and a warning says "could not load the built-in summit list … at most 20 per visit" / "die Seite konnte die eingebaute Gipfelliste nicht laden … höchstens 20 pro Besuch"

### Requirement: New attempt for the bundled list

After a failed load the tool SHALL NOT load the bundled list again until the operator presses "refresh alerts". This SHALL permit one more attempt. When the list is loaded, the warning SHALL go away.

Tests: `tests/sota-alerts.test.mjs` ("lazyRetryOnDemand: a failure is kept until retry()"); `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: live lookups capped, a warning, retried on refresh").

#### Scenario: Second attempt

- **WHEN** the first load of the list failed, and the operator presses "refresh alerts" and the alerts arrive
- **THEN** the tool loads the list again, and the summits that are in it get their position without the SOTA API

### Requirement: Damaged bundled files

A bundled file that is not a list, is empty, or has less than 90 % valid entries SHALL count as not loaded. In a file with at least 90 % valid entries the tool SHALL use the valid ones.

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: malformed API, search and OSM data gives null, never a throw").

#### Scenario: One entry of 20 is damaged

- **WHEN** one of 20 entries has no valid position
- **THEN** the tool uses the other 19

#### Scenario: File with another format

- **WHEN** the file is `{"summits": []}`
- **THEN** the tool warns and uses the limit of 20 requests, and does not ask the SOTA API for every summit

### Requirement: Limits for a shared link

From a shared link the tool SHALL take at most 50 pins. For a shared link it SHALL ask the SOTA API for at most 10 summits, the reference first. A warning SHALL say how many were skipped.

Tests: `tests/sota-alerts.test.mjs` ("share link: pins and reference validated, deduplicated and capped", "shared link: the reference is resolved first, so the live cap never cuts it"); `tests/e2e/sota-alerts.spec.mjs` ("a shared link: malformed and repeated pins skipped, live lookups capped").

#### Scenario: 12 unknown pins and a reference

- **WHEN** a link has 12 pins and a reference that are in no list
- **THEN** the tool sends 10 requests, the reference first, and a warning says that 3 summits were skipped

#### Scenario: Known pins

- **WHEN** a link has 30 pins, and all of them are stored, pinned or in the bundled list
- **THEN** the tool sends no request, and no summit is skipped

#### Scenario: Link with 500 pins

- **WHEN** a link has 500 different pins
- **THEN** the tool takes the first 50, and a warning says that 450 were skipped

### Requirement: When the summit search sends a request

While the operator types, the search SHALL start 350 ms after the last change, with at least 3 characters. "search" / "suchen" and Enter SHALL start it immediately, with any number of characters. An empty field SHALL send nothing. A search SHALL stop after 15 s.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; typing only). The limits, the button and Enter: no test.

#### Scenario: Two characters

- **WHEN** the operator types `mo`
- **THEN** the tool sends nothing
- **AND** after Enter the tool searches for `mo`

#### Scenario: Field cut below 3 characters

- **WHEN** results are on the screen and the operator deletes characters until 2 are left
- **THEN** the results go away

### Requirement: No second request for the same text

A text whose results arrived SHALL NOT be sent again until the page is loaded again. Capital and small letters, and blanks at the ends, SHALL make no difference.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("summit search: an older search never replaces a newer result or reopens a cleared panel"; the results, not the number of requests). Capital letters: no test.

#### Scenario: Back to the text before

- **WHEN** the operator searches for `mount`, then for `mountain`, then for `MOUNT`
- **THEN** the third search shows the first results and sends nothing

### Requirement: The newest search wins

A new name search, "find in view" or a text below 3 characters SHALL cancel the name search before it. An answer that comes late SHALL NOT replace newer results and SHALL NOT open the results again.

Tests: `tests/sota-alerts.test.mjs` ("createLatest: a newer begin() or cancel() supersedes and aborts the older one"); `tests/e2e/sota-alerts.spec.mjs` ("summit search: an older search never replaces a newer result or reopens a cleared panel").

#### Scenario: Slow first answer

- **WHEN** the answer for `slow` comes after the answer for the newer search `test`
- **THEN** the page shows only the results for `test`

### Requirement: When the area search sends a request

"find in view" / "im Ausschnitt suchen" SHALL send one request to Overpass for the visible part of the map, only after a press of the button. If the visible part is more than 4° high or wide, the tool SHALL send nothing and SHALL ask the operator to zoom in.

Tests: no test.

#### Scenario: Map of Central Europe

- **WHEN** the map shows 10° from west to east and the operator presses "find in view"
- **THEN** nothing is sent, and the results say "zoom in further before searching this area…" / "vor der Suche in diesem Ausschnitt weiter hineinzoomen…"

### Requirement: One area search at a time

Only one area search SHALL run at a time. It SHALL stop after 35 s. While it runs, its button SHALL be disabled.

Tests: `tests/sota-alerts-api.test.mjs` ("Overpass rejects parallel searches and unlocks after a failure", "Overpass aborts a stalled request after 35 seconds and clears its timer"). The button: no test.

#### Scenario: Overpass does not answer

- **WHEN** Overpass does not answer for 35 s
- **THEN** the results say "Overpass timed out — try again later" / "Overpass antwortet nicht rechtzeitig — später erneut versuchen", and the button is available

### Requirement: Pause after HTTP 429

After an answer with HTTP 429 from Overpass the tool SHALL send no area search for at least 30 s. If `Retry-After` (seconds or a date) is readable and asks for more, the pause SHALL be as long as it says.

Tests: `tests/sota-alerts-api.test.mjs` ("Overpass waits at least 30 seconds after 429 and respects Retry-After").

#### Scenario: Retry-After 120

- **WHEN** Overpass answers with 429 and `Retry-After: 120`, and the operator searches again after 60 s
- **THEN** nothing is sent, and the results say "Overpass is rate-limiting requests…" / "Overpass bremst die Anfragen…"

### Requirement: What Overpass learns

The request to Overpass SHALL have the four limits of the visible area, no cookies, and as referrer only the origin of the page. It SHALL NOT have the path or the query of the page.

Tests: `tests/sota-alerts-api.test.mjs` ("Overpass sends form data, no credentials and an origin-only Referer policy").

#### Scenario: Page opened from a shared link

- **WHEN** the operator opened `https://example.org/tools/sota-alerts/?pins=OE/WI-001` and presses "find in view"
- **THEN** the referrer is at most `https://example.org/`

### Requirement: Errors of the area search

When an area search fails for a reason in the table below, the results SHALL say why and what the operator can do (WCAG 2.2 SC 3.3.1, 3.3.3).

Tests: `tests/sota-alerts-api.test.mjs` ("Overpass handles network/CORS failures, refusals and invalid responses without retrying").

#### Scenario: Overpass refuses or fails

- **WHEN** one of these events occurs
- **THEN** the text has this advice:

| Event | Advice |
| --- | --- |
| no connection, or an answer that the browser hides | "Try summit search by name/code instead" / "Stattdessen die Gipfelsuche nach Name/Kennung verwenden" |
| HTTP 406 | "try summit search by name/code instead" / "stattdessen die Gipfelsuche nach Name/Kennung verwenden" |
| HTTP 503, 504 | "try again later" / "später erneut versuchen" |
| an answer that is not JSON | "it may be busy — try again shortly" / "womöglich ausgelastet — gleich erneut versuchen" |

### Requirement: Data of all summits

The tool SHALL load the data for "all summits" / "Alle Gipfel" when it goes on for the first time, and only one time in a visit. It goes on with its button, with a change of one of its filters, or with a shared link that has such a filter. This function SHALL send no request to the SOTA API. After a failed load the next press SHALL try again.

Tests: `tests/sota-alerts.test.mjs` ("lazy: one load for concurrent callers; the fallback is kept, a plain failure retried"). The button: no test.

#### Scenario: Never used

- **WHEN** the operator does not press "all summits" and does not change its filters, and no shared link has one
- **THEN** the tool does not load `data/summits.json`

#### Scenario: On, off and on

- **WHEN** the operator switches the function on, off and on
- **THEN** the tool loads the file one time

### Requirement: Large bundled files on a slow line

A bundled file SHALL have no limit for its total time. Its load SHALL stop when no data arrives for 30 s.

Tests: `tests/sota-alerts.test.mjs` ("withDeadline: touch() turns it into a stall timeout", "readJson: reads the body chunk by chunk, touching on each").

#### Scenario: Slow phone

- **WHEN** the file needs 4 minutes, and data arrives all the time
- **THEN** the tool loads it completely

#### Scenario: Line stops

- **WHEN** no data arrives for 30 s
- **THEN** the load ends with "no data for 30 s" / "30 s lang keine Daten"

### Requirement: Map tiles

The map SHALL load tiles only for the selected layer and for the area on and near the screen. For "Austria (basemap.at)" / "Österreich (basemap.at)" it SHALL load no tiles outside the area 46.3–49.1° N, 9.4–17.3° E.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly the hosts in its code"); `tests/e2e/sota-alerts.spec.mjs` ("hiking map: not loaded until chosen; …"); `tests/e2e/sota-pathcheck.spec.mjs` ("no reference: …"). basemap.at outside Austria: no test.

#### Scenario: basemap.at outside Austria

- **WHEN** basemap.at is selected and the map shows Japan
- **THEN** the map sends no requests for tiles

#### Scenario: Hiking map not selected

- **WHEN** another layer is selected, and the hiking map was not used in this visit and the operator opened no path check
- **THEN** the tool sends no request to Maptoolkit or Mapterhorn

### Requirement: Library of the hiking map

The tool SHALL load the library for the hiking map from its own address. It SHALL load the library only when this layer is selected or kept from the visit before.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: not loaded until chosen; …", "hiking map without WebGL 2 …").

#### Scenario: Default layer

- **WHEN** the operator opens the page with OpenTopoMap and does not change the layer
- **THEN** the browser does not load the library
