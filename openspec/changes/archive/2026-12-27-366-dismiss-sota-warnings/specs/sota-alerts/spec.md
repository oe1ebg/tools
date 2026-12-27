## MODIFIED Requirements

### Requirement: Alerts without a position

Alerts whose summit has no position SHALL be in the list, and a warning SHALL name their summits.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: live lookups capped, a warning, retried on refresh"; the count on the map; "a closed position warning stays closed for the same summits and comes back for another one; not kept after a reload": the warning and the alert in the list).

#### Scenario: Unknown summit

- **WHEN** an alert is for ZL3/CB-XXX, which nobody knows
- **THEN** the warning has "summit lookup failed for: ZL3/CB-XXX" / "Gipfel nicht gefunden: ZL3/CB-XXX"

### Requirement: Warnings

Warnings SHALL be text in one place above the map and SHALL be announced without a move of the focus (WCAG 2.2 SC 4.1.3). Warnings about the range and about positions SHALL follow what is shown. A warning about a failed load or save SHALL stay until the same action succeeds or the operator closes it (issue #366).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a failed refresh keeps the last-known alerts, marked as such"; alerts only). The announcement: no test.

#### Scenario: Other actions

- **WHEN** a refresh failed and the operator selects a band
- **THEN** the warning about the refresh stays

#### Scenario: Warning about a shared link

- **WHEN** a warning says that pins of a shared link were skipped
- **THEN** it stays until the page is loaded again or the operator closes it

## ADDED Requirements

### Requirement: Close a warning

Each warning above the map SHALL have its own close button "dismiss warning" / "Hinweis schließen" that works with the mouse, touch and the keyboard, at least 24×24 CSS px, about 44 px on touch (WCAG 2.2 SC 2.1.1, 2.5.8). A closed warning SHALL go away; the other warnings SHALL stay and SHALL NOT be announced again (SC 4.1.3). (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("closing one of two warnings …": the other row stays the same node). A screen reader: no test.

#### Scenario: Close a warning

- **WHEN** one warning is shown and the operator presses its "dismiss warning" / "Hinweis schließen"
- **THEN** the box above the map is hidden, the map gets its space, and the alert stays in the list

#### Scenario: Close one of two

- **WHEN** two warnings are shown and the operator presses Enter on the close button of the first
- **THEN** the second warning stays and is not announced again

### Requirement: The focus after a close

After a warning is closed, the focus SHALL go to the close button of the next warning, and to the map when no warning is left (WCAG 2.2 SC 2.4.3). (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a closed position warning …", "closing one of two warnings …", "a closed warning about a failed refresh …").

#### Scenario: The last warning

- **WHEN** the operator closes the only warning
- **THEN** the map has the focus

#### Scenario: One of two

- **WHEN** the operator closes the first of two warnings
- **THEN** the close button of the second warning has the focus

### Requirement: When a closed warning comes back

A closed warning about positions SHALL stay closed for the same summits and SHALL come back for an added summit. A closed warning about the date range SHALL stay closed until the range changes. A closed warning about a failed load, save or location SHALL come back when it fails again. A reload SHALL show all warnings that apply. (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a closed position warning …", "closing one of two …", "a closed warning about a failed refresh …").

#### Scenario: Position warning after other actions

- **WHEN** the operator closed the warning "summit lookup failed for: W6/ND-XXX" and then changes a band filter, changes the language, or presses "refresh alerts" and the feed has the same alerts
- **THEN** the warning stays closed

#### Scenario: A summit is added

- **WHEN** the operator closed the warning for W6/ND-XXX and a refresh brings an alert for W6/ND-XXY, which also has no position
- **THEN** the warning comes back and names W6/ND-XXX and W6/ND-XXY

#### Scenario: Range warning

- **WHEN** the operator closed the warning that the feed covers only some dates, and then changes a band filter
- **THEN** the warning stays closed; when the operator changes the date range and the new range is also outside the feed, it comes back

#### Scenario: Failed refresh again

- **WHEN** the operator closed the warning about a failed refresh
- **THEN** the status line still says "(refresh failed)" / "(Aktualisieren fehlgeschlagen)"; when the next refresh fails, the warning comes back; when a refresh succeeds, it is gone

#### Scenario: Reload

- **WHEN** the operator closed a warning and loads the page again
- **THEN** all warnings that apply are shown
