## MODIFIED Requirements

### Requirement: Complete list of requests

SOTA Alerts SHALL send requests to other hosts only for the purposes in the list below, and only to these hosts. A new host, purpose, trigger or a higher limit SHALL need a change of this spec.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly the hosts in its code").

#### Scenario: All requests

- **WHEN** the operator uses each function of the tool
- **THEN** the tool sends only these requests, apart from the files of the page itself:

| Request | For | Started by |
| --- | --- | --- |
| `GET api2.sota.org.uk/api/alerts` | the alerts | opening the page, "refresh alerts" / "Alerts aktualisieren" |
| `GET api2.sota.org.uk/api/summits/{association}/{code}` | one summit that is neither stored nor in the bundled list, or any summit after "refresh summit data" / "Gipfeldaten aktualisieren" | loaded alerts, a shared link, "refresh summit data" |
| `GET api2.sota.org.uk/api/summits/search/{text}` | the summit search | typing, "search" / "suchen", Enter |
| `POST overpass-api.de/api/interpreter` | summits with a SOTA reference in OpenStreetMap | "find in view" / "im Ausschnitt suchen" |
| map tiles from `*.tile.opentopomap.org`, `tile.openstreetmap.org` or `mapsneu.wien.gv.at` | the background of the map | the map on the screen |
| `GET data/summit-lookup.json` (bundled) | positions of summits | the first summit that is not stored |
| `GET data/summits.json` (bundled) | "all summits" / "alle Gipfel" | the first use of this button or of a filter for it, a shared link with such a filter |

#### Scenario: Links

- **WHEN** the operator follows a link to sotadata.org.uk or sotl.as
- **THEN** the browser opens that site in a new tab, and the tool itself sends no request to it

### Requirement: Data of all summits

The tool SHALL load the data for "all summits" / "alle Gipfel" when it goes on for the first time, and only one time in a visit. It goes on with its button, with a change of one of its filters, or with a shared link that has such a filter. This function SHALL send no request to the SOTA API. After a failed load the next press SHALL try again.

Tests: `tests/sota-alerts.test.mjs` ("lazy: one load for concurrent callers; the fallback is kept, a plain failure retried"). The button: no test.

#### Scenario: Never used

- **WHEN** the operator does not press "all summits" and does not change its filters, and no shared link has one
- **THEN** the tool does not load `data/summits.json`

#### Scenario: On, off and on

- **WHEN** the operator switches the function on, off and on
- **THEN** the file is loaded one time
