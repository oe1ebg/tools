## MODIFIED Requirements

### Requirement: When a closed warning comes back

A closed warning about positions SHALL stay closed for the same summits and SHALL come back for an added summit. A closed warning about the date range SHALL stay closed until the range changes. A closed warning about a failed load, save or location SHALL come back when it fails again. A reload SHALL show all warnings that apply. (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a closed position warning …", "closing one of two …", "a closed warning about a failed refresh …").

#### Scenario: Position warning after other actions

- **WHEN** the operator closed the warning "summit lookup failed for: W6/ND-XXX"
- **AND** the operator then changes a band filter, changes the language, or presses "refresh alerts" and the feed has the same alerts
- **THEN** the warning stays closed

#### Scenario: A summit is added

- **WHEN** the operator closed the warning for W6/ND-XXX and a refresh brings an alert for W6/ND-XXY, which also has no position
- **THEN** the warning comes back and names W6/ND-XXX and W6/ND-XXY

#### Scenario: Range warning

- **WHEN** the operator closed the warning that the feed covers only some dates, and then changes a band filter
- **THEN** the warning stays closed
- **AND** when the operator changes the date range and the new range is also outside the feed, the warning comes back

#### Scenario: Failed refresh again

- **WHEN** the operator closed the warning about a failed refresh
- **THEN** the status bar still says "(refresh failed)" / "(Aktualisieren fehlgeschlagen)"
- **AND** when the next refresh fails, the warning comes back
- **AND** when a refresh succeeds, the warning is gone

#### Scenario: Reload

- **WHEN** the operator closed a warning and loads the page again
- **THEN** all warnings that apply are shown
