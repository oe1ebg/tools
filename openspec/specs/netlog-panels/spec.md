# netlog-panels Specification

## Purpose

The panels of Netlog that open in place: the forms for a new session and a new series, and the status panel of the header. The operator works with the keyboard during a live net, so a panel takes the focus at once and gives it back when it closes. Scope: Netlog.

## Requirements

### Requirement: New session and new series open in place

"+ Neue Sitzung" / "+ New session" and "+ Neue Serie" / "+ New series" SHALL open their form in place, below the toolbar of "Sitzungen & Serien" / "Sessions & series", not as a dialog. When a form opens, its first field SHALL have the focus at once, before the opening animation ends, so no typed character is lost. The button SHALL state with `aria-expanded` if its form is open. (WAI-ARIA APG disclosure; WCAG 2.4.3, 4.1.2; issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("panels: …").

#### Scenario: Open the session form

- **WHEN** the operator activates "+ New session"
- **THEN** the form opens, "Series" has the focus, and the button has `aria-expanded="true"`

#### Scenario: Type at once

- **WHEN** the operator presses Enter on "+ New series" and types a name at once
- **THEN** "Name" holds the whole name

### Requirement: Cancel returns the focus

"Abbrechen" / "Cancel" and Esc in one of the two forms SHALL close it and return the focus to the button of that form. They SHALL also do this while the form still opens. (WCAG 2.4.3; issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("panels: …").

#### Scenario: Cancel

- **WHEN** a form is open and the operator activates "Cancel" or presses Esc
- **THEN** the form closes, the focus is on its button, and the button has `aria-expanded="false"`

#### Scenario: Esc while the form opens

- **WHEN** the operator activates "+ New session" and presses Esc before the opening animation ends
- **THEN** the form closes, the focus is on "+ New session", and the button has `aria-expanded="false"`

### Requirement: The button closes its form and opens it again

A click on "+ New session" or "+ New series" while its form is open SHALL close the form. A click on "+ New session" or "+ New series" while its form still closes SHALL open the form again. (Issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("panels: …").

#### Scenario: Close with the button

- **WHEN** the form is open and the operator activates "+ New session"
- **THEN** the form closes and stays closed, and the button has `aria-expanded="false"`

#### Scenario: Cancel and open at once

- **WHEN** the operator activates "Cancel" and then "+ New session" before the closing animation ends
- **THEN** the form is open, and "Series" has the focus

### Requirement: Only one form is open

When one of the two forms opens, the other one SHALL close. (Issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("panels: …").

#### Scenario: Open the other form

- **WHEN** the form for a new session is open and the operator activates "+ New series"
- **THEN** the form for a series is open with the focus on "Name", and the form for a session is closed

#### Scenario: Open the other form at once

- **WHEN** the operator activates "+ New session" and "+ New series" before the first animation ends
- **THEN** only the form for a series is open

### Requirement: A series card opens the form with its own values

"+ Sitzung" / "+ Session" on a series card SHALL open the form for a session with that series selected. "Bearbeiten" / "Edit" on a series card SHALL open the form for a series with the values of that series. Both SHALL also do this when the form is open already. (Issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("panels: …").

#### Scenario: Session form for a series

- **WHEN** the operator activates "+ Session" on a series card
- **THEN** the form for a session is open, "Series" holds that series and has the focus

#### Scenario: The form is open already

- **WHEN** the form for a new series is open and the operator activates "Edit" on a series card
- **THEN** the same form holds the values of that series and "Name" has the focus

### Requirement: The form is closed after it is saved

After "Sitzung beginnen" / "Start session" and after "Speichern" / "Save" the form SHALL be closed when the operator comes back to "Sitzungen & Serien" / "Sessions & series". (Issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("panels: …").

#### Scenario: Back to the sessions

- **WHEN** the operator starts a session and activates "← Sessions"
- **THEN** the list shows the session, the form is closed, and "+ New session" has `aria-expanded="false"`

### Requirement: Status panel opens from its chip

The status chip in the header ("✓ OK", "⚠ …") SHALL open and close the panel "Offline, Speicher und Sicherung" / "Offline, storage and backup". The chip SHALL keep the focus and state with `aria-expanded` if the panel is open. The keys ↑ and ↓ on the chip SHALL move in the list of participants and SHALL NOT open the panel. (WAI-ARIA APG disclosure; WCAG 2.1.1, 4.1.2; issues #68 and #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("status panel: …").

#### Scenario: Open the panel

- **WHEN** the operator activates the chip
- **THEN** the panel opens, the focus stays on the chip, and the chip has `aria-expanded="true"`

#### Scenario: Arrow keys on the chip

- **WHEN** the focus is on the chip and the operator presses ↓
- **THEN** a participant has the focus and the panel stays closed

### Requirement: Esc and a click outside close the status panel

Esc from anywhere SHALL close the status panel and return the focus to the chip, also while the panel still opens. A click outside the panel SHALL close it. (WCAG 2.4.3; issue #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("status panel: …").

#### Scenario: Esc from another control

- **WHEN** the panel is open, the focus is on another control, and the operator presses Esc
- **THEN** the panel closes, the focus is on the chip, and the chip has `aria-expanded="false"`

#### Scenario: Esc while the panel opens

- **WHEN** the operator activates the chip and presses Esc before the opening animation ends
- **THEN** the panel closes and the focus is on the chip

#### Scenario: Click outside

- **WHEN** the panel is open and the operator clicks outside it
- **THEN** the panel closes
