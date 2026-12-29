# adif-panels Specification

## Purpose

This spec covers the panels of the ADIF editor that open in place: now "Werkzeuge" / "tools", with the template for blank COMMENT fields. Operators use it on a log that they prepare for an upload. Thus it must work with the keyboard and leave the focus where it is. The list of issues is in [adif-validation](../adif-validation/spec.md), and the statistics are in [adif-editor](../adif-editor/spec.md). Scope: ADIF editor, also as the single file `adif-editor.html`.

## Requirements

### Requirement: The tools panel opens in place

"Werkzeuge" / "tools" in the toolbar SHALL open and close its panel in place, below the toolbar, not as a dialog. The button SHALL keep the focus and SHALL state with `aria-expanded` if the panel is open. It SHALL have the shared disclosure look ([accessible-ui](../accessible-ui/spec.md)). While the panel is closed, its controls SHALL NOT be Tab stops. (APG disclosure; WCAG 1.4.1, 2.1.1, 2.4.3, 4.1.2; issues #238, #369.)

Tests: `tests/e2e/adif.spec.mjs` ("tools panel …").

#### Scenario: Open with the keyboard

- **WHEN** the focus is on "tools", the panel is closed, and the operator presses Enter
- **THEN** the panel opens, the focus stays on "tools", the button has `aria-expanded="true"`, and the next Tab goes to the field "fill blank COMMENT:" / "leeres COMMENT füllen:"

#### Scenario: Close again

- **WHEN** the panel is open, the focus is on "tools", and the operator presses Enter
- **THEN** the panel closes, the focus stays on "tools", the button has `aria-expanded="false"`, and the next Tab does not go into the panel

#### Scenario: The look follows the state

- **WHEN** the panel opens or closes, also after a change of language
- **THEN** the chevron of "tools" points up while the panel is open and down while it is closed, and the name of the button is "tools" / "Werkzeuge" only

### Requirement: Esc closes the tools panel

Esc in the open tools panel SHALL close it, move the focus to "tools" and keep the template, with the shared Esc rule ([accessible-ui](../accessible-ui/spec.md)). Esc outside the panel SHALL work as before. (WCAG 2.1.1, 2.4.3; issue #369.)

Tests: `tests/e2e/adif.spec.mjs` ("tools panel: Esc in the template field …"; the cell and dialog Esc tests).

#### Scenario: Esc in the template field

- **WHEN** the tools panel is open, the operator typed a template, and presses Esc in the field
- **THEN** the panel closes, the focus is on "tools", and the field keeps the template when the panel opens again

#### Scenario: Esc outside the panel

- **WHEN** the tools panel is open and the operator presses Esc in a table cell or in a dialog
- **THEN** the cell or the dialog handles Esc as before, and the panel stays open
