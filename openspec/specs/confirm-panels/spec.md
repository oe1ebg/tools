# confirm-panels Specification

## Purpose

This capability covers the "+ Neues Log" panel of Confirm. The operator prepares a new log while the list of logs stays visible. So the panel opens in place and gives the focus back when it closes. Scope: Confirm.

## Requirements

### Requirement: New log panel opens in place

"+ Neues Log" SHALL open the form for a new log in place, below the toolbar of the list of logs, not as a dialog. When the form opens, "Titel" SHALL have the focus at once, before the opening animation ends, so no typed character is lost. The button SHALL state with `aria-expanded` if the form is open. (WAI-ARIA APG disclosure; WCAG 2.4.3, 4.1.2; issue #252.)

Tests: `tests/e2e/confirm.spec.mjs` ("+ Neues Log: opens with the title focused, typing at once keeps every key, …").

#### Scenario: Open the form

- **WHEN** the operator activates "+ Neues Log"
- **THEN** the form opens below the toolbar, "Titel" has the focus, and the button has `aria-expanded="true"`

#### Scenario: Type at once

- **WHEN** the operator presses Enter on "+ Neues Log" and types a title at once
- **THEN** "Titel" holds the whole title

### Requirement: Cancel returns the focus

"Abbrechen (Esc)" and Esc in the new log form SHALL close it and return the focus to "+ Neues Log", also while the form still opens. (WCAG 2.4.3; issues #252 and #237.)

Tests: `tests/e2e/confirm.spec.mjs` ("+ Neues Log: …").

#### Scenario: Cancel

- **WHEN** the form is open and the operator activates "Abbrechen (Esc)" or presses Esc
- **THEN** the form closes, the focus is on "+ Neues Log", and the button has `aria-expanded="false"`

#### Scenario: Esc while the form opens

- **WHEN** the operator activates "+ Neues Log" and presses Esc before the opening animation ends
- **THEN** the form closes, the focus is on "+ Neues Log", and the button has `aria-expanded="false"`
