## ADDED Requirements

### Requirement: The look of a button that opens a panel

A button with the shared disclosure look SHALL show a chevron of at least 12 CSS px that follows `aria-expanded`: down when its panel is closed, up when it is open. The chevron SHALL NOT be in the accessible name. An open button SHALL also be filled and bold (SC 1.4.1, 4.1.2; APG disclosure). Other buttons SHALL NOT change. (Issue #371.)

Tests: `tests/bootstrap.test.mjs`; `tests/e2e/sota-alerts.spec.mjs` ("disclosure: …"). A screen reader: no test.

#### Scenario: Open and closed

- **WHEN** a button with the disclosure look has `aria-expanded="true"`
- **THEN** its chevron points up, is 12 by 12 CSS px, and the button is filled and bold

#### Scenario: Other tools

- **WHEN** a tool does not use the disclosure look
- **THEN** its buttons look as before

### Requirement: The chevron in every theme

The chevron SHALL have a contrast of at least 3:1 in the light and the dark theme (SC 1.4.11). In forced colours it SHALL have the colours of the system. It SHALL turn without an animation. (Issue #371.)

Tests: `tests/bootstrap.test.mjs`; `tests/e2e/sota-alerts.spec.mjs` (the turn: "disclosure: …"; the label in forced colours: axe-core). The chevron has the text colour of the label.

#### Scenario: Forced colours

- **WHEN** the system forces its own colours and the panel is open
- **THEN** the button has the selection colour of the system and the chevron the text colour of a selection

#### Scenario: No motion

- **WHEN** the panel opens or closes
- **THEN** the chevron turns at once, without an animation

### Requirement: Esc closes an open panel

Esc in an open panel with the shared Esc rule SHALL close the panel and SHALL move the focus to its button. Typed input SHALL stay. A field with its own Esc, for example a list of suggestions, SHALL handle Esc first. Used by SOTA Alerts and the forms of Netlog. (SC 2.1.1, 2.4.3; APG disclosure; issue #371.)

Tests: `tests/panels.test.mjs`; `tests/e2e/sota-alerts.spec.mjs`, `tests/e2e/netlog.spec.mjs`.

#### Scenario: Esc

- **WHEN** a panel is open, the focus is in one of its fields, and the operator presses Esc
- **THEN** the panel closes, the focus is on its button, and the field keeps its value

#### Scenario: A list of suggestions in the panel

- **WHEN** a list of suggestions is open under a field of the panel and the operator presses Esc
- **THEN** only the list closes, and the panel stays open
