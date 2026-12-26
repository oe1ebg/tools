## RENAMED Requirements

- FROM: `### Requirement: Three map layers`
- TO: `### Requirement: Four map layers`

## MODIFIED Requirements

### Requirement: Four map layers

The map SHALL offer four layers: OpenTopoMap, Maptoolkit, OpenStreetMap and basemap.at. OpenTopoMap SHALL be the default. The choice SHALL be kept for the next visit, also after a change of the language.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered"); `tests/e2e/sota-alerts.spec.mjs` ("hiking map: not loaded until chosen; …", "hiking map: chosen, drawn by the worker …").

#### Scenario: Names of the layers

- **WHEN** the operator opens the control for the layers
- **THEN** it has these names, in this order:

| English | German |
| --- | --- |
| Outdoor (OpenTopoMap) | Gelände (OpenTopoMap) |
| Hiking (Maptoolkit) | Wandern (Maptoolkit) |
| Streets (OpenStreetMap) | Straßen (OpenStreetMap) |
| Austria (basemap.at) | Österreich (basemap.at) |

#### Scenario: Choice in German, next visit in English

- **WHEN** the operator selects "Straßen (OpenStreetMap)", changes to English and loads the page again
- **THEN** "Streets (OpenStreetMap)" is selected

#### Scenario: Hiking map

- **WHEN** the operator selects "Hiking (Maptoolkit)"
- **THEN** the hiking map is the background, and the markers, dots, popups and the line to the reference are above it and work as before

### Requirement: Credits of the map

The map SHALL always show the credits of the selected layer and of SOTA. The credits of SOTA, OpenTopoMap and OpenStreetMap SHALL be in the language of the page.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered"; OpenTopoMap and OpenStreetMap). Maptoolkit: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: chosen, drawn by the worker …"). basemap.at: no test.

#### Scenario: OpenTopoMap

- **WHEN** the layer is OpenTopoMap
- **THEN** the map names OpenStreetMap, SRTM, OpenTopoMap with CC-BY-SA, and "alert & summit data via SOTA (unofficial)" / "Alert- und Gipfeldaten über SOTA (inoffiziell)"

#### Scenario: Maptoolkit

- **WHEN** the layer is the hiking map
- **THEN** the map has "© Maptoolkit" with a link to `https://www.maptoolkit.com/copyright/`, "© OpenStreetMap" with a link to `https://www.openstreetmap.org/copyright`, and the credits of SOTA

## ADDED Requirements

### Requirement: Logo of Maptoolkit

With the hiking map, the map SHALL show the logo of Maptoolkit, at least 24 px high, with a link to `https://www.maptoolkit.org/`. No control or panel of the tool SHALL cover the logo or the credits. With another layer the logo SHALL NOT be there.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: chosen, drawn by the worker …", "hiking map at 320 px …"). A popup above the logo: by hand.

#### Scenario: Phone

- **WHEN** the window is 320 px wide and the layer is the hiking map
- **THEN** the logo and the credits are completely visible, and the link has a name for a screen reader (WCAG 2.2 SC 1.4.10, 4.1.2)

### Requirement: Hiking map not available

If the hiking map is selected, and the browser has no WebGL 2 or the library or the style cannot be loaded, the tool SHALL show OpenTopoMap and SHALL warn. The kept choice SHALL stay the hiking map.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map without WebGL 2 …", "hiking map kept, the style answers 503 …").

#### Scenario: Style not available

- **WHEN** the hiking map is kept, and `styles.maptoolkit.org` answers with HTTP 503 at the start
- **THEN** the map shows OpenTopoMap with its credits, and the warning is "the hiking map is not available, so OpenTopoMap is shown." / "die Wanderkarte ist nicht verfügbar, daher wird OpenTopoMap gezeigt."

#### Scenario: Browser without WebGL 2

- **WHEN** the browser has only WebGL 1 and the operator selects the hiking map
- **THEN** the map shows OpenTopoMap with the same warning, and the browser does not load the library

#### Scenario: Next visit

- **WHEN** the operator opens the page again and the service works
- **THEN** the map shows the hiking map
