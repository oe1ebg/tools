## MODIFIED Requirements

### Requirement: Bands and modes offered

"filters" / "Filter" SHALL offer 80m, 40m, 30m, 20m, 17m, 15m, 12m, 10m, 6m, 2m, 70cm, 23cm and each other band of the alerts in the date range, and the modes of these alerts. A selection SHALL NOT remove other choices. The bands SHALL be in the order of their frequency from 2200m to 13cm, then HF, VHF, UHF, "other" and any other band, such as 3cm.

Tests: `tests/sota-alerts.test.mjs` ("bands offered: …"); `tests/e2e/sota-alerts.spec.mjs` ("\"filters\" offers the 12 usual bands …").

#### Scenario: One band selected

- **WHEN** the alerts are on 40m and 2m and the operator selects 40m
- **THEN** 2m is still in the group

#### Scenario: Band above 13cm

- **WHEN** the alerts have `3cm ssb`, `tba`, `40m` and `145-fm`
- **THEN** the group has the 12 bands from 80m to 23cm, then "other" and 3cm, in this order

#### Scenario: No alerts

- **WHEN** the date range has no alerts
- **THEN** the group offers the 12 bands from 80m to 23cm and no mode

#### Scenario: A band outside the 12

- **WHEN** an alert in the date range has `5.355-ssb`
- **THEN** the group also offers 60m, between 80m and 40m

### Requirement: Filter stays visible and kept

The tool SHALL keep the filter for the next visit. The button "filters" / "Filter" SHALL show the number of selected bands and modes, also when the date range does not offer them. Own callsigns SHALL NOT count. (Issue #372.) "clear filter" / "Filter löschen" SHALL remove all of them.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, …", "\"filters\" offers the 12 usual bands …"). The next visit: no test.

#### Scenario: Kept band without alerts

- **WHEN** 23cm is kept from the visit before and no alert of today is on 23cm
- **THEN** no alert is shown, the button says "filters (1)" / "Filter (1)", and "clear filter" shows the alerts again

#### Scenario: Own callsigns

- **WHEN** no band or mode is selected and the operator enters `OE1ABC` as an own callsign
- **THEN** the button says "filters" / "Filter" without a number
