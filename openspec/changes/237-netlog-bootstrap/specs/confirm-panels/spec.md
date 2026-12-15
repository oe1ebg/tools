## MODIFIED Requirements

### Requirement: Cancel returns the focus

"Abbrechen (Esc)" and Esc in the new log form SHALL close it and return the focus to "+ Neues Log", also while the form still opens. (WCAG 2.4.3; issues #252 and #237.)

Tests: `tests/e2e/confirm.spec.mjs` ("+ Neues Log: …").

#### Scenario: Cancel

- **WHEN** the form is open and the operator activates "Abbrechen (Esc)" or presses Esc
- **THEN** the form closes, the focus is on "+ Neues Log", and the button has `aria-expanded="false"`

#### Scenario: Esc while the form opens

- **WHEN** the operator activates "+ Neues Log" and presses Esc before the opening animation ends
- **THEN** the form closes, the focus is on "+ Neues Log", and the button has `aria-expanded="false"`
