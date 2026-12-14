# confirm-menus Specification

## Purpose

The menus "Exportieren" (in a log) and "Leerformular" (in the list of logs) of Confirm. Operators use them during or after a net, often with the keyboard and one hand on the microphone, so the menus must work with the keyboard and give the focus back. Scope: Confirm.

## Requirements

### Requirement: Menu buttons with keyboard access

The menus "Exportieren" (log) and "Leerformular" (list of logs) SHALL open from their button with a click, Enter, Space or ↓, with the focus on the first entry. ↑ and ↓ SHALL move between the entries. The button SHALL state with `aria-expanded` if the menu is open. (WAI-ARIA APG menu button; WCAG 2.1.1, 4.1.2; issue #252.)

Tests: `tests/e2e/confirm.spec.mjs` ("Exportieren menu: …").

#### Scenario: Open with Enter

- **WHEN** the focus is on "Exportieren" and the operator presses Enter
- **THEN** the menu opens, the first entry ("CSV") has the focus, and the button has `aria-expanded="true"`

#### Scenario: Open with the arrow key

- **WHEN** the focus is on "Exportieren" and the operator presses ↓
- **THEN** the menu opens with the focus on its first entry

### Requirement: Esc closes a menu

Esc in an open menu SHALL close it and return the focus to its button. (WAI-ARIA APG menu button; WCAG 2.4.3; issue #252.)

Tests: `tests/e2e/confirm.spec.mjs` ("Exportieren menu: …").

#### Scenario: Close with Esc

- **WHEN** the menu is open and the operator presses Esc
- **THEN** the menu closes, the focus is on "Exportieren", and the button has `aria-expanded="false"`

### Requirement: Menus close outside and after a choice

A click outside an open menu SHALL close it. Choosing an entry SHALL close the menu and start the action of the entry. In "Exportieren", a change of the CSV options ("Trennzeichen", "mit Operator-Kommentaren") SHALL NOT close the menu, and ↑/↓ in "Trennzeichen" SHALL change the separator and SHALL NOT move the focus. (Issue #252.)

Tests: `tests/e2e/confirm.spec.mjs` ("Exportieren menu: …"; the export tests choose entries from the menu).

#### Scenario: CSV options keep the menu open

- **WHEN** the "Exportieren" menu is open and the operator ticks "mit Operator-Kommentaren"
- **THEN** the menu stays open

#### Scenario: Arrow key in the separator

- **WHEN** the focus is on "Trennzeichen" and the operator presses ↓
- **THEN** the focus stays on "Trennzeichen" and the menu stays open

#### Scenario: Click outside

- **WHEN** the menu is open and the operator clicks the title of the log
- **THEN** the menu closes and the button has `aria-expanded="false"`

#### Scenario: Choose an export

- **WHEN** the operator chooses "CSV" in the menu
- **THEN** the menu closes and the CSV file downloads
