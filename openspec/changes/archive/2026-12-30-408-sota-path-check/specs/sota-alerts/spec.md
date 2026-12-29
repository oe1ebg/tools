## MODIFIED Requirements

### Requirement: What stays in this browser

The tool SHALL keep only the values below in this browser, and the colour theme that all tools share. The tool SHALL NOT keep the reference, the date range, the alerts and the search results.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; …"); `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: …", "controls: kept for the next visit, …"); `tests/e2e/sota-pathcheck.spec.mjs` ("station values stay …"). Others: no test.

#### Scenario: Kept values

- **WHEN** the operator closes the page and opens it again
- **THEN** these values are there again:

| Value | Name in the storage |
| --- | --- |
| own callsigns | `sota-alerts-callsigns` |
| pinned summits | `sota-alerts-candidates` |
| positions of summits | `sota-alerts-summit-cache` |
| selected bands, modes | `sota-alerts-band-filter`, `sota-alerts-mode-filter` |
| filters for "all summits" | `sota-alerts-summit-filter` |
| UTC or local time | `sota-alerts-time-display` |
| map layer | `sota-alerts-base-layer` |
| centre and zoom of the map | `sota-alerts-map-view` |
| area above the map folded in | `sota-alerts-controls` |
| station values of the path check | `sota-alerts-path-station` |
| language | `oe1ebg-sota-lang` |

#### Scenario: Kept filter for all summits

- **WHEN** a filter for "all summits" is kept and the operator opens the page without a shared link
- **THEN** the button shows the filter, "all summits" is off, and `data/summits.json` is not loaded

#### Scenario: Area above the map folded in

- **WHEN** the operator folds in the area above the map, copies a link with "copy link to this view", and opens the page again
- **THEN** the area is folded in, the link has no part for it, and the area is open on the first visit

#### Scenario: Path check not kept

- **WHEN** the operator closes the page after a path check and opens it again
- **THEN** the page has no open sheet, band, terrain or result, and only the station values are there
