# confirm-panels Specification

## Purpose

The "+ Neues Log" panel of Confirm. The operator prepares a new log while the list of logs stays visible, so the panel opens in place and gives the focus back when it closes. Scope: Confirm.

## Requirements

### Requirement: New log panel opens in place

"+ Neues Log" SHALL open the form for a new log in place, below the toolbar of the list of logs, not as a dialog. When the form is open, "Titel" SHALL have the focus. The button SHALL state with `aria-expanded` if the form is open. (WAI-ARIA APG disclosure; WCAG 2.4.3, 4.1.2; issue #252.)

Tests: `tests/e2e/confirm.spec.mjs` ("+ Neues Log: opens with the title focused, Abbrechen and Esc return the focus").

#### Scenario: Open the form

- **WHEN** the operator activates "+ Neues Log"
- **THEN** the form opens below the toolbar, "Titel" has the focus, and the button has `aria-expanded="true"`

### Requirement: Cancel returns the focus

"Abbrechen (Esc)" and Esc in the new log form SHALL close it and return the focus to "+ Neues Log". (WCAG 2.4.3; issue #252.)

Tests: `tests/e2e/confirm.spec.mjs` ("+ Neues Log: …").

#### Scenario: Cancel

- **WHEN** the form is open and the operator activates "Abbrechen (Esc)" or presses Esc
- **THEN** the form closes, the focus is on "+ Neues Log", and the button has `aria-expanded="false"`
