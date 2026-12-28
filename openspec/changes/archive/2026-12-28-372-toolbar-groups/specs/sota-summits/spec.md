## MODIFIED Requirements

### Requirement: Content of a shared link

"copy link to this view" / "Link zu dieser Ansicht kopieren" SHALL copy a link as readable text. The link SHALL have the date range, the reference, the pins, the selected bands and modes and the filters for "all summits" that are set. The link SHALL NOT have the own callsigns, the theme, the map layer, the language or the time zone.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"); `tests/e2e/sota-alerts.spec.mjs` ("all summits: a kept filter …").

#### Scenario: Link with all parts

- **WHEN** the range, a reference, two pins, two bands and a mode are set
- **THEN** the query is `?from=2026-10-07&to=2026-10-20&ref=OE%2FWI-001&pins=OE%2FWI-001%2COE%2FNO-001&bands=2m%2C40m&modes=CW`

#### Scenario: Link with filters

- **WHEN** the points are from 6 to 10, the activations have only the maximum 3, and "not activated" this year is selected
- **THEN** the query also has `pts=6-10&act=-3&year=no`
