## ADDED Requirements

### Requirement: The summit filter opens in place

"summit filter" / "Gipfelfilter" SHALL open and close its panel in place, not as a dialog. The button SHALL keep the focus and SHALL state with `aria-expanded` if the panel is open. The controls of the closed panel SHALL NOT be Tab stops. (WAI-ARIA APG disclosure; WCAG 2.2 SC 2.1.1, 2.4.3, 4.1.2.)

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Open and close

- **WHEN** the focus is on "summit filter" and the operator presses Enter two times
- **THEN** the panel opens and then closes, the focus stays on the button, and `aria-expanded` is "true" and then "false"
