## MODIFIED Requirements

### Requirement: Credits of the map

The map SHALL always show the credits of the selected layer and of SOTA. The credits of SOTA, OpenTopoMap and OpenStreetMap SHALL be in the language of the page.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered"; OpenTopoMap and OpenStreetMap). Maptoolkit: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: chosen, drawn by the worker …"). basemap.at: no test.

#### Scenario: OpenTopoMap

- **WHEN** the layer is OpenTopoMap
- **THEN** the map names OpenStreetMap, SRTM, OpenTopoMap with CC-BY-SA, and "alert & summit data from SOTA (unofficial)" / "Alert- und Gipfeldaten von SOTA (inoffiziell)"

#### Scenario: Maptoolkit

- **WHEN** the layer is the hiking map
- **THEN** the map has "© Maptoolkit" with a link to `https://www.maptoolkit.com/copyright/`, "© OpenStreetMap" with a link to `https://www.openstreetmap.org/copyright`, and the credits of SOTA

### Requirement: Locate me

"locate me" / "eigener Standort" SHALL ask the browser for the location and SHALL centre the map on it, at zoom level 9. If there is no location after 6 s, or the operator refuses, a warning SHALL say so.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("\"locate me\" on the map: …", "after a failed start, \"locate me\" …"). The refusal: no test.

#### Scenario: Refused

- **WHEN** the operator refuses
- **THEN** the map does not move, and the warning is "could not determine your location (denied, unavailable, or timed out)." / "die Seite konnte den eigenen Standort nicht bestimmen (abgelehnt, nicht verfügbar oder zu langsam)."

### Requirement: Hiking map not available

The tool SHALL show OpenTopoMap and SHALL warn if the hiking map is selected and one of these conditions is true:

- the browser has no WebGL 2
- the library cannot be loaded
- the style cannot be loaded

The kept choice SHALL stay the hiking map.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map without WebGL 2 …", "hiking map kept, the style answers 503 …").

#### Scenario: Style not available

- **WHEN** the hiking map is kept, and `styles.maptoolkit.org` answers with HTTP 503 at the start
- **THEN** the map shows OpenTopoMap with its credits, and the warning is "the hiking map is not available, so the map shows OpenTopoMap." / "die Wanderkarte ist nicht verfügbar, daher zeigt die Karte OpenTopoMap."

#### Scenario: Browser without WebGL 2

- **WHEN** the browser has only WebGL 1 and the operator selects the hiking map
- **THEN** the map shows OpenTopoMap with the same warning, and the browser does not load the library

#### Scenario: Next visit

- **WHEN** the operator opens the page again and the service works
- **THEN** the map shows the hiking map
