# adif-panels Specification

## Purpose

This spec covers the panels of the ADIF editor that open in place: now "Werkzeuge" / "tools", with the template for blank COMMENT fields. Operators use it on a log that they prepare for an upload. Thus it must work with the keyboard and leave the focus where it is. The list of issues is in [adif-validation](../adif-validation/spec.md), and the statistics are in [adif-editor](../adif-editor/spec.md). Scope: ADIF editor, also as the single file `adif-editor.html`.

## Requirements

### Requirement: The tools panel opens in place

"Werkzeuge" / "tools" in the toolbar SHALL open and close its panel in place, below the toolbar, not as a dialog. The button SHALL keep the focus and SHALL state with `aria-expanded` if the panel is open. While the panel is closed, its controls SHALL NOT be Tab stops. (WAI-ARIA APG disclosure; WCAG 2.1.1, 2.4.3, 4.1.2; issue #238.)

Tests: `tests/e2e/adif.spec.mjs` ("tools panel: …").

#### Scenario: Open with the keyboard

- **WHEN** the focus is on "tools", the panel is closed, and the operator presses Enter
- **THEN** the panel opens, the focus stays on "tools", the button has `aria-expanded="true"`, and the next Tab goes to the field "fill blank COMMENT:" / "leeres COMMENT füllen:"

#### Scenario: Close again

- **WHEN** the panel is open, the focus is on "tools", and the operator presses Enter
- **THEN** the panel closes, the focus stays on "tools", the button has `aria-expanded="false"`, and the next Tab does not go into the panel
