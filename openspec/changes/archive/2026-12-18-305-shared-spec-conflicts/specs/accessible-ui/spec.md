## MODIFIED Requirements

### Requirement: The focus is visible

The button, link or field with the focus SHALL have a ring of 2 px, in the light and the dark theme (WCAG 2.2 SC 2.4.7, 1.4.11). This includes the suggestion with the focus in the lists of Confirm, Notfunk and Netlog.

Tests: no test for all tools; the suggestions: `tests/bootstrap.test.mjs` ("the focused suggestion has the focus ring, also in forced colours …"), `tests/e2e/confirm.spec.mjs` ("callsign lists: the call field uses the shared search; …").

#### Scenario: Tab through a form

- **WHEN** the operator presses Tab in the form of Confirm
- **THEN** each field and button shows the ring when it has the focus

#### Scenario: A suggestion with the focus

- **WHEN** the operator types OE0QXC in the callsign field of Confirm and presses ↓
- **THEN** the first suggestion has the focus and shows a solid ring of 2 px in the accent colour, with a contrast of at least 3:1 against its tint in the light and the dark theme

### Requirement: Forced colours

When the system forces its own colours, the focus ring SHALL stay, and the pressed switches and the selected options SHALL have the colour of the system for a selection (WCAG 2.2 SC 1.4.11). The suggestion with the focus in the lists of Confirm, Notfunk and Netlog SHALL keep a ring of 2 px in the colour of the system for a selection.

Tests: no test for all tools; see issue #124. The suggestions: `tests/bootstrap.test.mjs` ("the focused suggestion has the focus ring, also in forced colours …").

#### Scenario: High contrast in Windows

- **WHEN** the operator uses a theme with high contrast and "dunkel" ("dark") is on
- **THEN** this button has the selection colour of the system, and the other two do not

#### Scenario: A suggestion in high contrast

- **WHEN** the system forces its own colours and a suggestion in the list of Confirm, Notfunk or Netlog has the focus
- **THEN** the suggestion has a ring of 2 px in the selection colour of the system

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
