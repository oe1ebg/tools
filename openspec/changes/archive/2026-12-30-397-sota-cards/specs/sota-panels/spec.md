## ADDED Requirements

### Requirement: When "share" closes

The operator's own input on the map (the pointer, the wheel, a key) SHALL close the menu "share". A move of the map by the tool, for example the framing of the alerts after they load, SHALL NOT close it. (#403)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: \"share\" is a menu …", "groups: \"share\" stays open while …").

#### Scenario: The alerts come in

- **WHEN** the operator opens "share" before the alerts load, and the map then frames the alerts
- **THEN** the menu stays open, and "copy link to this view" works

#### Scenario: Zoom from the keyboard

- **WHEN** "share" is open, the focus is on the zoom button "+" of the map and the operator presses Enter
- **THEN** the menu closes
