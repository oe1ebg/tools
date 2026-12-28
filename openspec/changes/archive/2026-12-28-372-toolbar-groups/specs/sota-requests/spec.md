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
| `GET api2.sota.org.uk/api/summits/search/{text}` | the summit search | typing, "search" / "suchen", Enter |
| `POST overpass-api.de/api/interpreter` | summits with a SOTA reference in OpenStreetMap | "find in view" / "im Ausschnitt suchen" |
| map tiles from `*.tile.opentopomap.org`, `tile.openstreetmap.org` or `mapsneu.wien.gv.at` | the background of the map | the map on the screen |
| style, tiles, fonts and symbols from `styles.maptoolkit.org`, `tiles.maptoolkit.org`, `fonts.maptoolkit.org`, `icons.maptoolkit.org` and `tiles.mapterhorn.com` | the hiking map | the map on the screen, with this layer |
| `GET data/summit-lookup.json` (bundled) | positions of summits | the first summit that is not stored |
| `GET data/summits.json` (bundled) | "all summits" / "Alle Gipfel" | the first use of this button or of a filter for it, a shared link with such a filter |

#### Scenario: Links

- **WHEN** the operator follows a link to sotadata.org.uk or sotl.as
- **THEN** the browser opens that site in a new tab, and the tool itself sends no request to it

### Requirement: One refresh at a time

The start of the page, "refresh alerts" and "reload summit data" SHALL NOT run at the same time. While one runs, both buttons SHALL be disabled. After it, also after an error, they SHALL be enabled.

Tests: `tests/sota-alerts.test.mjs` ("createExclusive: no overlapping runs, released after an error"); `tests/e2e/sota-alerts.spec.mjs` ("a hung alerts request runs into the deadline; refresh works afterwards").

#### Scenario: Buttons during the start

- **WHEN** the page still loads the alerts
- **THEN** "refresh alerts" and "reload summit data" are disabled, and they are enabled when the start ends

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
- **THEN** 20 summits are on the map, and a warning says "the built-in summit list could not be loaded … at most 20 per visit" / "die eingebaute Gipfelliste ließ sich nicht laden … höchstens 20 pro Besuch"

### Requirement: Data of all summits

The tool SHALL load the data for "all summits" / "Alle Gipfel" when it goes on for the first time, and only one time in a visit. It goes on with its button, with a change of one of its filters, or with a shared link that has such a filter. This function SHALL send no request to the SOTA API. After a failed load the next press SHALL try again.

Tests: `tests/sota-alerts.test.mjs` ("lazy: one load for concurrent callers; the fallback is kept, a plain failure retried"). The button: no test.

#### Scenario: Never used

- **WHEN** the operator does not press "all summits" and does not change its filters, and no shared link has one
- **THEN** the tool does not load `data/summits.json`

#### Scenario: On, off and on

- **WHEN** the operator switches the function on, off and on
- **THEN** the tool loads the file one time
