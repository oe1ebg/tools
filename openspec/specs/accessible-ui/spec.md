# accessible-ui Specification

## Purpose

Operators of all ages use the tools under pressure: with one hand, in sunlight, on a phone, with a keyboard or with a screen reader. The tools therefore have the same structure, the same words and the same keys.

Scope: all tools, if a requirement does not name some of them. This spec has only what the code or a test shows. It does not say that the tools conform to WCAG 2.2 AA. That conformance is the target in the root `AGENTS.md`, "UX and accessibility". Open checks are in the issues #124 and #271. Panels are in the `*-panels` specs, dates in [date-time-format](../date-time-format/spec.md), printing in [print-colours](../print-colours/spec.md). How the markup and the CSS do this is in `tools/shared/README.md`, "HTML & interop rules". The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 15 to 20 and 25 of the change `241-baseline-shared`):

- Confirm, Notfunk and the dialog of the place lists are only in German
- "Endgültig löschen" has two English words
- the Wavelog import has no help in its header
- the marked cells of the ADIF editor show the severity only with a colour (SC 1.4.1)
- on a touch screen, the update bar, the status chips, the map controls and the help of SOTA Alerts have buttons below 44 px

## Requirements

### Requirement: Structure of a page

Each tool page SHALL have its language, a title, one `h1` and one `main` area (WCAG 2.2 SC 1.3.1, 2.4.2, 3.1.1). It SHALL NOT limit the zoom of the browser (SC 1.4.4).

Tests: `tests/tools-html.test.mjs` ("document basics").

#### Scenario: Zoom on a phone

- **WHEN** the operator makes a tool page larger with two fingers
- **THEN** the page becomes larger

### Requirement: Names of controls

Each button, link and field SHALL have a name, also when it shows only a symbol. A placeholder SHALL NOT be the only name. The tools hide decorative symbols from a screen reader (WCAG 2.2 SC 1.1.1, 3.3.2, 4.1.2).

Tests: `tests/tools-html.test.mjs` ("buttons have a type, fields have a name, ids are unique"). Buttons that a script makes: no test for all tools.

#### Scenario: Button with "✕"

- **WHEN** a screen reader reads the button "✕" at a line of the log in Confirm
- **THEN** it reads what the button does, not only "✕"

### Requirement: States of controls

A switch SHALL tell a screen reader if it is on. A button for a panel or a menu SHALL tell a screen reader if it is open (WCAG 2.2 SC 4.1.2). The eye SHALL see the state by more than a colour, for example bold text and a fill (SC 1.4.1). The Purpose names the exceptions as open.

Tests: `tests/e2e/adif.spec.mjs` ("tools panel: opens with the keyboard, the next …"); `tests/e2e/confirm.spec.mjs` ("Exportieren menu: keyboard, Esc returns the …"). Not by colour alone: no test.

#### Scenario: The theme switch

- **WHEN** "dunkel" ("dark") is on
- **THEN** a screen reader reads it as pressed, and its text is bold on a fill

### Requirement: The focus is visible

The button, link or field with the focus SHALL have a ring of 2 px, in the light and the dark theme (WCAG 2.2 SC 2.4.7, 1.4.11). This includes the suggestion with the focus in the lists of Confirm, Notfunk and Netlog.

Tests: no test for all tools; the suggestions: `tests/bootstrap.test.mjs` ("the focused suggestion has the focus ring, also in forced colours …"), `tests/e2e/confirm.spec.mjs` ("callsign lists: the call field uses the shared search; …").

#### Scenario: Tab through a form

- **WHEN** the operator presses Tab in the form of Confirm
- **THEN** each field and button shows the ring when it has the focus

#### Scenario: A suggestion with the focus

- **WHEN** the operator types OE0QXC in the callsign field of Confirm and presses ↓
- **THEN** the first suggestion has the focus and shows a solid ring of 2 px in the accent colour
- **AND** the ring has a contrast of at least 3:1 against the tint of the suggestion in the light and the dark theme

### Requirement: Suggestions with the keyboard

In Confirm, Notfunk and Netlog, a field with suggestions SHALL be a combobox with a list for a screen reader. ↓ SHALL move the focus from the field into the list. ↓ and ↑ SHALL move the focus in the list. ↑ on the first suggestion SHALL go back to the field. Enter SHALL take the suggestion with the focus. Esc SHALL close the list (WCAG 2.2 SC 2.1.1, 4.1.2). What Enter does in the field is in the spec of the tool.

Tests: no test for all of it.

#### Scenario: Suggestions for a callsign

- **WHEN** the list is open, and the operator presses ↓ and Enter
- **THEN** the tool takes the first callsign of the list

#### Scenario: Back to the field

- **WHEN** a suggestion has the focus, and the operator presses Esc
- **THEN** the list is closed, the field has the focus, and its text is as before

### Requirement: Dialogs give the focus back

A dialog SHALL keep the focus in it while it is open. Esc SHALL close it, and the focus SHALL go back to the control that opened it (WCAG 2.2 SC 2.1.2, 2.4.3). Panels that open in the page are in the `*-panels` specs.

Tests: `tests/e2e/header-layout.spec.mjs` ("? opens the help, Esc closes it"); `tests/e2e/confirm.spec.mjs` ("Zusammenfassung: the summary dialog shows the text, copies it, closes with Esc and Schließen and returns the focus").

#### Scenario: Help during an entry

- **WHEN** the operator opens the help with the button and presses Esc
- **THEN** the dialog is closed and the button has the focus

### Requirement: Messages without a move of the focus

Results, errors and changed states SHALL be in a live region, so a screen reader reads them, and the focus SHALL stay where it is (WCAG 2.2 SC 4.1.3). Errors are alerts, other messages are polite. The same text SHALL NOT be read again only because the page was drawn again.

Tests: `tests/bootstrap.test.mjs` ("banners are .alert, no legacy view classes"); `tests/e2e/offline-update.spec.mjs` ("a repeated failure keeps focus on the used button and does not re-announce the same text").

#### Scenario: Update fails two times

- **WHEN** the update fails, and the operator presses "Erneut versuchen" ("Try again") and it fails for the same reason
- **THEN** the button keeps the focus, and the text is not read again

### Requirement: Contrast of the shared colours

In both themes, the blue of buttons and links SHALL have a contrast of at least 4.5:1 for text and 3:1 for controls. In both themes, the text of a message SHALL have a contrast of at least 4.5:1 on its ground (WCAG 2.2 SC 1.4.3, 1.4.11).

Tests: `tests/bootstrap.test.mjs` ("the primary tokens keep WCAG AA contrast in both modes (SC 1.4.3, 1.4.11)", "the alert variants map to the status tokens and keep AA contrast (SC 1.4.3)"). Other colours of the tools: no test for all tools.

#### Scenario: Warning in the dark theme

- **WHEN** the dark theme is on and a tool shows a warning
- **THEN** the text of the warning has at least 4.5:1 to its ground

### Requirement: One theme for all tools

Each tool SHALL have the switch "hell" / "auto" / "dunkel" ("light" / "auto" / "dark"). The choice SHALL apply to all tools at this address and SHALL stay after a reload. With "auto" the page follows the system. How a page prints is in [print-colours](../print-colours/spec.md).

Tests: `tests/e2e/header-layout.spec.mjs` ("prints in the light colours"). That the choice is the same in all tools: no test.

#### Scenario: Dark in one tool

- **WHEN** the operator sets "dunkel" in Netlog and then opens Confirm
- **THEN** Confirm is dark

### Requirement: Forced colours

When the system forces its own colours, the focus ring SHALL stay. The pressed switches and the selected options SHALL then have the selection colour of the system (WCAG 2.2 SC 1.4.11). In the lists of Confirm, Notfunk and Netlog, the suggestion with the focus SHALL keep a ring of 2 px in the selection colour of the system.

Tests: no test for all tools; see issue #124. The suggestions: `tests/bootstrap.test.mjs` ("the focused suggestion has the focus ring, also in forced colours …").

#### Scenario: High contrast in Windows

- **WHEN** the operator uses a theme with high contrast and "dunkel" ("dark") is on
- **THEN** this button has the selection colour of the system, and the other two do not

#### Scenario: A suggestion in high contrast

- **WHEN** the system forces its own colours and a suggestion in the list of Confirm, Notfunk or Netlog has the focus
- **THEN** the suggestion has a ring of 2 px in the selection colour of the system

### Requirement: Narrow screens

At a width of 320 CSS px, each tool SHALL show all its functions without scrolling of the page to the side. A table of data or a map can have its own scrolling (WCAG 2.2 SC 1.4.10).

Tests: in `tests/e2e/`: `netlog.spec.mjs`, `adif.spec.mjs`, `sota-alerts.spec.mjs`, `wavelog-import.spec.mjs` ("reflow: …"); `notfunk.spec.mjs` ("320 px: …"); `confirm.spec.mjs` ("the fields an AT-Alert …", one view only).

#### Scenario: Small phone

- **WHEN** the operator opens the form of Notfunk on a screen of 320 px
- **THEN** all fields and buttons are there, and the page does not scroll to the side

#### Scenario: Long tables on a phone

- **WHEN** the operator opens the log of Confirm or the book of Notfunk on a phone
- **THEN** each row is a card, see [confirm-log-cards](../confirm-log-cards/spec.md) and [notfunk-book](../notfunk-book/spec.md)

### Requirement: Size of touch targets

On a touch screen, buttons SHALL be at least 44 px high in Confirm, Notfunk, Netlog and the Wavelog import. In the ADIF editor these are "Datei(en) hinzufügen…", ".adi exportieren" and dialogs, in SOTA Alerts filters, lists and text buttons of summit cards. 24 px SHALL be enough (WCAG 2.2 SC 2.5.8) for header switches and links, link-like buttons (not under a field), status chips, @-mentions, update bar, map controls.

Tests: `tests/e2e/header-layout.spec.mjs` ("is a 44 px …"). Others: no test.

#### Scenario: Glove on a phone

- **WHEN** the operator uses Notfunk on a phone
- **THEN** "Speichern" ("save") and the buttons of each message are at least 44 px high

#### Scenario: Smaller buttons

- **WHEN** the operator uses a tool on a phone
- **THEN** these buttons are lower than 44 px:
  - "Jetzt verwenden" ("Use it now") and "Später" ("Later") in the update bar and "Schließen (Esc)" ("Close (Esc)") in the help of SOTA Alerts, about 35 px
  - in the ADIF editor "SOTA-CSV exportieren" ("export SOTA csv"), 34 px, ".adx exportieren" ("export .adx") and ".csv exportieren" ("export .csv"), 30 px
  - "+" and "−" of a map, 30 px
  - an @-mention in Netlog, about 25 px
  - the chip for the backup in Notfunk and Netlog, 24 px

### Requirement: Typing on a phone

On a touch screen the text in fields SHALL be at least 16 px. With this size, the iPhone does not change the zoom when the operator touches a field. In Confirm, Notfunk and Netlog, an Enter that ends the composition of a character SHALL NOT save an entry.

Tests: no test.

#### Scenario: Field on an iPhone

- **WHEN** the operator touches a field in Confirm on an iPhone
- **THEN** the page keeps its size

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

### Requirement: Keys for the help

In these five tools, `?` SHALL open the help, but only when the focus is not in a text field (WCAG 2.2 SC 2.1.4). In Notfunk, F1 SHALL open it from each field. The entry SHALL stay. Other keys of a tool are in its own spec and in its help.

Tests: `tests/e2e/header-layout.spec.mjs` ("? opens the help, Esc closes it"); `tests/e2e/notfunk.spec.mjs` ("help: F1 opens it, Esc closes it, the form and the focus stay").

#### Scenario: Question mark in a note

- **WHEN** the operator types `?` in a note
- **THEN** the note has the `?`, and the help stays closed

### Requirement: The same words for the same actions

The tools SHALL use these words for these actions (WCAG 2.2 SC 3.2.4). A backup SHALL NOT be called an export. "…" SHALL mean that the action asks for something first.

Tests: no test for all tools; the tests of the tools use the words. Netlog: `tests/netlog-i18n.test.mjs` ("erasing for good uses the word of the word table …") reads the row "remove for good" of this table.

#### Scenario: Words

- **WHEN** a tool has one of these actions
- **THEN** it uses this word:

| Action | German | English |
| --- | --- | --- |
| save a backup (JSON) of one log, operation, session or series | Sichern (JSON) | Back up (JSON) |
| the same for everything | Alles sichern (JSON) | Back up all (JSON) |
| read a backup | Wiederherstellen… | Restore… |
| other formats | Exportieren | Export |
| change an entry | Bearbeiten | Edit |
| delete, can be undone | Löschen | Delete |
| bring back what was deleted | Wiederherstellen | Restore |
| remove for good | Endgültig löschen | Erase; the dialog of the lists and the Wavelog import: Erase permanently |

#### Scenario: Erase all Netlog data

- **WHEN** the operator opens the data of Netlog in German
- **THEN** the button that removes all Netlog data for good says "Alle Netlog-Daten endgültig löschen…" ("Erase all Netlog data…")

### Requirement: Languages

Confirm and Notfunk SHALL be in German. Netlog, the ADIF editor, SOTA Alerts and the Wavelog import SHALL be in German and English with the same content. In these four tools, the operator SHALL be able to change the language. Their first language SHALL be the one of the browser: German for German, English for all others.

Tests: `tests/sw-core.test.mjs` ("a tool in another language …"); `tests/e2e/netlog.spec.mjs` ("callsign lists: a file …"). The languages of a tool are in its own specs.

#### Scenario: Browser in French

- **WHEN** a person with a French browser opens Netlog for the first time
- **THEN** the page is in English, and the switch DE/EN is in the header

### Requirement: Browsers

The tools SHALL work from Safari 15.4, Firefox 115 ESR and Chrome 109. If a browser or an address lacks a function, the tool SHALL use another way or SHALL say that the function is not there. Without JavaScript, Confirm, Notfunk, Netlog and the ADIF editor SHALL say that they need it.

Tests: `tests/tools-html.test.mjs` ("no APIs that break the browser floor without a fallback"). The browser tests use current versions; no test runs in the oldest ones.

#### Scenario: No offline copy at a plain address

- **WHEN** Confirm runs at an address with `http://` that is not `localhost`, where the browser permits no offline copy
- **THEN** the chip says "nicht offline-fähig" ("not offline-capable"), and the log works with a connection

### Requirement: The look of a button that opens a panel

A button with the shared disclosure look SHALL show a chevron of at least 12 CSS px that follows `aria-expanded`: down when its panel is closed, up when it is open. The chevron SHALL NOT be in the accessible name. An open button SHALL also be filled and bold (SC 1.4.1, 4.1.2; APG disclosure). Other buttons SHALL NOT change. (#371, #369.)

Tests: `tests/bootstrap.test.mjs`; `tests/e2e/sota-alerts.spec.mjs`, `adif.spec.mjs`. A screen reader: no test.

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

Esc in an open panel with the shared Esc rule SHALL close the panel and SHALL move the focus to its button. Typed input SHALL stay. A field with its own Esc, for example a list of suggestions, SHALL handle Esc first. Used by SOTA Alerts, Netlog and the ADIF editor. (SC 2.1.1, 2.4.3; APG disclosure; #371, #369.)

Tests: `tests/panels.test.mjs`; `tests/e2e/sota-alerts.spec.mjs`, `netlog.spec.mjs`, `adif.spec.mjs`.

#### Scenario: Esc

- **WHEN** a panel is open, the focus is in one of its fields, and the operator presses Esc
- **THEN** the panel closes, the focus is on its button, and the field keeps its value

#### Scenario: A list of suggestions in the panel

- **WHEN** a list of suggestions is open under a field of the panel and the operator presses Esc
- **THEN** only the list closes, and the panel stays open
