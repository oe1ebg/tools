## ADDED Requirements

### Requirement: Focus after a choice

Choosing an entry SHALL put the focus on the button of its menu before the action of the entry starts. When the action moves the focus (a dialog, a warning), that focus SHALL stay; when the dialog closes, the focus SHALL be on the button again. (WCAG 2.4.3; WAI-ARIA APG Dialog (Modal); issue #260.)

Tests: `tests/e2e/confirm.spec.mjs` ("Zusammenfassung: …"; "the empty form (Leerformular) …").

#### Scenario: Close the summary

- **WHEN** the operator chooses "Zusammenfassung" and closes the dialog with Esc or with "Schließen"
- **THEN** the focus is on "Exportieren"

#### Scenario: Choose an entry that opens no dialog

- **WHEN** the operator chooses "Leerformular (PDF)" in "Exportieren", or a template in "Leerformular" in the list of logs
- **THEN** the menu closes, the PDF opens and the focus is on the button of that menu
