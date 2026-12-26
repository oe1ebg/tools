## MODIFIED Requirements

### Requirement: What stays in this browser

The tool SHALL keep only the values below in this browser, and the colour theme that all tools share. The reference, the date range, the alerts and the search results SHALL NOT be kept.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; …"; language and layer); `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: …"; positions). Others: no test.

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
| language | `oe1ebg-sota-lang` |

#### Scenario: Kept filter for all summits

- **WHEN** a filter for "all summits" is kept and the operator opens the page without a shared link
- **THEN** the button shows the filter, "all summits" is off, and `data/summits.json` is not loaded
