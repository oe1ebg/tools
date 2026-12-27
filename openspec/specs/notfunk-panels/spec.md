# notfunk-panels Specification

## Purpose

This capability covers the "+ Neuer Einsatz" and "Drucken / PDF…" panels of Notfunk. The operator prepares an operation or a printout while the list of operations or the message book stays visible. So each panel opens in place, takes the first typed characters at once, and gives the focus back when it closes. Scope: Notfunk.

## Requirements

### Requirement: New operation panel opens in place

"+ Neuer Einsatz" SHALL open the form for a new operation in place, below the toolbar of the list of operations, not as a dialog. When the form opens, "Einsatz / Übung" SHALL have the focus at once, before the opening animation ends, so no typed character is lost. The button SHALL state with `aria-expanded` if the form is open. (WAI-ARIA APG disclosure; WCAG 2.4.3, 4.1.2; issue #236.)

Tests: `tests/e2e/notfunk.spec.mjs` ("+ Neuer Einsatz: …").

#### Scenario: Open the form

- **WHEN** the operator activates "+ Neuer Einsatz"
- **THEN** the form opens below the toolbar, "Einsatz / Übung" has the focus, and the button has `aria-expanded="true"`

#### Scenario: Type at once

- **WHEN** the operator presses Enter on "+ Neuer Einsatz" and types a name at once
- **THEN** "Einsatz / Übung" holds the whole name

### Requirement: Cancel returns the focus

"Abbrechen (Esc)" and Esc in the form for a new operation SHALL close it and return the focus to "+ Neuer Einsatz", also while the form still opens. (WCAG 2.4.3; issue #236.)

Tests: `tests/e2e/notfunk.spec.mjs` ("+ Neuer Einsatz: …").

#### Scenario: Cancel

- **WHEN** the form is open and the operator activates "Abbrechen (Esc)" or presses Esc
- **THEN** the form closes, the focus is on "+ Neuer Einsatz", and the button has `aria-expanded="false"`

#### Scenario: Esc while the form opens

- **WHEN** the operator activates "+ Neuer Einsatz" and presses Esc before the opening animation ends
- **THEN** the form closes, the focus is on "+ Neuer Einsatz", and the button has `aria-expanded="false"`

### Requirement: The form is closed after creation

After "Einsatz anlegen" has created an operation, the form SHALL be closed when the operator comes back to the list of operations. (Issue #236.)

Tests: `tests/e2e/notfunk.spec.mjs` ("+ Neuer Einsatz: …").

#### Scenario: Back to the list

- **WHEN** the operator creates an operation and activates "← Einsätze"
- **THEN** the list shows the new operation, the form is closed, and "+ Neuer Einsatz" has `aria-expanded="false"`

### Requirement: Print range panel opens in place

"Drucken / PDF…" SHALL open the print range in place, below the toolbar of the message book, with the focus on "Von: Datum" at once. The button SHALL state with `aria-expanded` if the panel is open. "Schließen" SHALL close the panel and return the focus to "Drucken / PDF…". (WAI-ARIA APG disclosure; WCAG 2.4.3, 4.1.2; issue #236.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Drucken / PDF…: …").

#### Scenario: Open and close the print range

- **WHEN** the operator activates "Drucken / PDF…" and then "Schließen"
- **THEN** "Von: Datum" has the focus while the panel is open
- **AND** after "Schließen" the panel is closed, the focus is on "Drucken / PDF…", and the button has `aria-expanded="false"`
