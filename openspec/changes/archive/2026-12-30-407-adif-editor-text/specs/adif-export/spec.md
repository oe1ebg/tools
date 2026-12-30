## MODIFIED Requirements

### Requirement: The export dialog can be cancelled

The dialog SHALL be modal. "Cancel" / "Abbrechen" SHALL have the focus when it opens, and Esc SHALL cancel. After a cancel or an error no log file SHALL be saved, and the log and its state "not exported" SHALL be as before. The focus SHALL then be on the export button. (WCAG 2.1.2, 2.4.3.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("cancelling loss decisions …").

#### Scenario: Cancel with Esc

- **WHEN** the dialog asks for a decision and the operator presses Esc
- **THEN** the dialog closes, no file is saved, the focus is on the export button, and the browser still asks before the page closes

#### Scenario: Error during an export

- **WHEN** the export stops with an error
- **THEN** the dialog says "Export stopped: …. No log download started. The editor data is unchanged." / "Export abgebrochen: …. Kein Download des Logs gestartet. Die Daten im Editor sind unverändert."
