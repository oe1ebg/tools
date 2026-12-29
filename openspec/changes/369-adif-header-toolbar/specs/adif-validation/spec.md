## MODIFIED Requirements

### Requirement: The list of issues

"show issues" / "Befunde zeigen" SHALL open a list with a group for each file and QSO with issues. "hide issues" / "Befunde ausblenden" SHALL close it. The button SHALL have `aria-expanded` and the disclosure look of `accessible-ui`. Without issues the button SHALL be hidden. Each entry SHALL show the severity, the field, the message and the code. (WCAG 1.4.1, 3.3.1, 4.1.2; #369.)

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-i18n.spec.mjs`; `tests/adif-validate.test.mjs` (line and column).

#### Scenario: Issue of a loaded file

- **WHEN** QSO 2 of a loaded file has an invalid date and the operator opens the list
- **THEN** the group of QSO 2 has its callsign and its row, and the entry has the line and the column in the file

#### Scenario: The look follows the state

- **WHEN** the operator opens and closes the list, also after a change of language
- **THEN** the chevron points up while the list is open and down while it is closed, and the name is only "show issues" / "Befunde zeigen" or "hide issues" / "Befunde ausblenden"
