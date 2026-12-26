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
| `GET api2.sota.org.uk/api/summits/{association}/{code}` | one summit that is neither stored nor in the bundled list, or any summit after "refresh summit data" / "Gipfeldaten aktualisieren" | loaded alerts, a shared link, "refresh summit data" |
| `GET api2.sota.org.uk/api/summits/search/{text}` | the summit search | typing, "search" / "suchen", Enter |
| `POST overpass-api.de/api/interpreter` | summits with a SOTA reference in OpenStreetMap | "find in view" / "im Ausschnitt suchen" |
| map tiles from `*.tile.opentopomap.org`, `tile.openstreetmap.org` or `mapsneu.wien.gv.at` | the background of the map | the map on the screen |
| style, tiles, fonts and symbols from `styles.maptoolkit.org`, `tiles.maptoolkit.org`, `fonts.maptoolkit.org`, `icons.maptoolkit.org` and `tiles.mapterhorn.com` | the hiking map | the map on the screen, with this layer |
| `GET data/summit-lookup.json` (bundled) | positions of summits | the first summit that is not stored |
| `GET data/summits.json` (bundled) | "all summits" / "alle Gipfel" | the first use of this button or of a filter for it, a shared link with such a filter |

#### Scenario: Links

- **WHEN** the operator follows a link to sotadata.org.uk or sotl.as
- **THEN** the browser opens that site in a new tab, and the tool itself sends no request to it

### Requirement: Map tiles

The map SHALL load tiles only for the selected layer and for the area on and near the screen. For "Austria (basemap.at)" / "Österreich (basemap.at)" it SHALL load no tiles outside the area 46.3–49.1° N, 9.4–17.3° E.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly the hosts in its code"; the hosts only); `tests/e2e/sota-alerts.spec.mjs` ("hiking map: not loaded until chosen; …"). basemap.at outside Austria: no test.

#### Scenario: basemap.at outside Austria

- **WHEN** basemap.at is selected and the map shows Japan
- **THEN** the map sends no requests for tiles

#### Scenario: Hiking map not selected

- **WHEN** another layer is selected, and the hiking map was not used in this visit
- **THEN** the tool sends no request to Maptoolkit or Mapterhorn

## ADDED Requirements

### Requirement: Library of the hiking map

The tool SHALL load the library for the hiking map from its own address, and only when this layer is selected or kept from the visit before.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: not loaded until chosen; …", "hiking map without WebGL 2 …").

#### Scenario: Default layer

- **WHEN** the operator opens the page with OpenTopoMap and does not change the layer
- **THEN** the browser does not load the library
