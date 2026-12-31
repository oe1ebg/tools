## ADDED Requirements

### Requirement: Button for the path check in a popup

The popup of a summit and the popup of a dot SHALL have the button "path check" / "Funkstrecke prüfen" after the buttons for the reference and the pin, when a reference is set and this summit is not the reference. The button SHALL open the sheet of [sota-path-check](../sota-path-check/spec.md).

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "no reference: …"). The popup of a dot: no test.

#### Scenario: Popup of a summit

- **WHEN** a reference is set and the operator opens the popup of another summit
- **THEN** the popup has "path check" / "Funkstrecke prüfen" after the buttons for the reference and the pin

#### Scenario: Popup of a dot

- **WHEN** a reference is set and the operator opens the popup of a dot
- **THEN** the popup has the button "path check" / "Funkstrecke prüfen"

#### Scenario: Reference or no reference

- **WHEN** no reference is set, or the popup is the one of the reference
- **THEN** the popup has no such button
