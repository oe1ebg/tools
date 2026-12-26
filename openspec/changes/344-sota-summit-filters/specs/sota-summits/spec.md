## MODIFIED Requirements

### Requirement: Content of a shared link

"share" / "teilen" SHALL copy a link with the date range, the reference, the pins, the selected bands and modes and the filters for "all summits" that are set, as readable text. The link SHALL NOT have the own callsigns, the theme, the map layer, the language or the time zone.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"; the filters: new). The button: no test.

#### Scenario: Link with all parts

- **WHEN** the range, a reference, two pins, two bands and a mode are set
- **THEN** the query is `?from=2026-10-07&to=2026-10-20&ref=OE%2FWI-001&pins=OE%2FWI-001%2COE%2FNO-001&bands=2m%2C40m&modes=CW`

#### Scenario: Link with filters

- **WHEN** the points are from 6 to 10, the activations have only the maximum 3, and "not activated" this year is selected
- **THEN** the query also has `pts=6-10&act=-3&year=no`

## ADDED Requirements

### Requirement: Open a link: filter of all summits

Each filter for "all summits" of a link SHALL replace the kept one, also for the next visit, and "all summits" SHALL go on. A filter that the link does not have SHALL stay as it was. A filter that is not valid SHALL count as not there.

Tests: `tests/sota-alerts.test.mjs` (new; the text of the link); `tests/e2e/sota-alerts.spec.mjs` (new; the dots).

#### Scenario: Link with one filter

- **WHEN** "never" is kept and the operator opens a link with `pts=8-10`
- **THEN** both filters are set, and "all summits" is on

#### Scenario: Filter with an invalid value

- **WHEN** a link has `pts=3-99&act=x&year=maybe`
- **THEN** the kept filters stay, and "all summits" stays off

#### Scenario: Limits in the wrong order

- **WHEN** a link has `act=5-2`
- **THEN** the filter is from 2 to 5
