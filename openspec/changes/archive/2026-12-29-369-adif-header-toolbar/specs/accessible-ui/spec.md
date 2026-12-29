## MODIFIED Requirements

### Requirement: The header is the same

In Confirm, Notfunk, Netlog, the ADIF editor and SOTA Alerts, the header SHALL start with "← Alle Tools" ("← All tools") and SHALL end with the help, on the first line (WCAG 2.2 SC 3.2.3, 3.2.6). A GitHub link SHALL be an icon directly before the help (#369). Its parts SHALL NOT cover each other. A change of the offline chip SHALL NOT change its height.

Tests: `tests/e2e/header-layout.spec.mjs`, `tests/e2e/header.spec.mjs` ("the header keeps its height …").

#### Scenario: First visit

- **WHEN** the chip changes from "offline: lädt…" to "offline bereit ✓"
- **THEN** the page under the header does not move

#### Scenario: The GitHub link

- **WHEN** the ADIF editor or SOTA Alerts is open in a window of 768 px or wider
- **THEN** the GitHub link is the last control before the help, with the name "source code on GitHub (opens in a new tab)" / "Quellcode auf GitHub (öffnet in neuem Tab)", and it opens in a new tab

#### Scenario: A phone

- **WHEN** the window is narrower than 768 px
- **THEN** the GitHub link is hidden, and the help still ends the header

### Requirement: The look of a button that opens a panel

A button with the shared disclosure look SHALL show a chevron of at least 12 CSS px that follows `aria-expanded`: down when its panel is closed, up when it is open. The chevron SHALL NOT be in the accessible name. An open button SHALL also be filled and bold (SC 1.4.1, 4.1.2; APG disclosure). Other buttons SHALL NOT change. (#371, #369.)

Tests: `tests/bootstrap.test.mjs`; `tests/e2e/sota-alerts.spec.mjs`, `adif.spec.mjs`. A screen reader: no test.

#### Scenario: Open and closed

- **WHEN** a button with the disclosure look has `aria-expanded="true"`
- **THEN** its chevron points up, is 12 by 12 CSS px, and the button is filled and bold

#### Scenario: Other tools

- **WHEN** a tool does not use the disclosure look
- **THEN** its buttons look as before

### Requirement: Esc closes an open panel

Esc in an open panel with the shared Esc rule SHALL close the panel and SHALL move the focus to its button. Typed input SHALL stay. A field with its own Esc, for example a list of suggestions, SHALL handle Esc first. Used by SOTA Alerts, Netlog and the ADIF editor. (SC 2.1.1, 2.4.3; APG disclosure; #371, #369.)

Tests: `tests/panels.test.mjs`; `tests/e2e/sota-alerts.spec.mjs`, `netlog.spec.mjs`, `adif.spec.mjs`.

#### Scenario: Esc

- **WHEN** a panel is open, the focus is in one of its fields, and the operator presses Esc
- **THEN** the panel closes, the focus is on its button, and the field keeps its value

#### Scenario: A list of suggestions in the panel

- **WHEN** a list of suggestions is open under a field of the panel and the operator presses Esc
- **THEN** only the list closes, and the panel stays open
