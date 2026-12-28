## MODIFIED Requirements

### Requirement: Filter stays visible and kept

The tool SHALL keep the filter for the next visit. The button SHALL show the number of selected bands and modes, also when the date range does not offer them. "clear filter" / "Filter löschen" SHALL remove all of them.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"). The next visit: no test.

#### Scenario: Kept band without alerts

- **WHEN** 23cm is kept from the visit before and no alert of today is on 23cm
- **THEN** no alert is shown, the button says "bands/modes (1)" / "Bänder/Modes (1)", and "clear filter" shows the alerts again
