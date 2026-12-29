## MODIFIED Requirements

### Requirement: Content of the groups

"filters" SHALL hold the bands, the modes and "clear filter" / "Filter löschen". "summits" SHALL hold "find and pin" / "Suchen und anheften" with its buttons, and on a second line "all summits" / "Alle Gipfel" with its filters. "list" SHALL open the list beside the map, with "highlight my callsign(s)" / "eigene Rufzeichen hervorheben" above the rows. (#372, #400)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("keyboard: the Tab order …", "list: …"); `tests/e2e/sota-i18n.spec.mjs` ("the groups …").

#### Scenario: Every control

- **WHEN** every group is open and the operator presses Tab from "filters" to "refresh alerts"
- **THEN** the focus reaches each control of the toolbar of before #372, except "locate me", which is on the map, the entries of "share", which are in a menu, and the callsign field, which is in the list

#### Scenario: The callsign field in the list

- **WHEN** the operator opens "list"
- **THEN** "highlight my callsign(s)" is the first control in it, above the rows

### Requirement: The group "share"

"share" SHALL hold "copy link to this view" / "Link zu dieser Ansicht kopieren" and "open this area on sotl.as ↗" / "diesen Ausschnitt auf sotl.as öffnen ↗". After a copy, the entry SHALL show "link copied ✓" / "Link kopiert ✓" before the menu closes, and a live region SHALL announce "share link copied to the clipboard". (SC 4.1.3; #372, #400)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: \"share\" is a menu …"); `tests/e2e/sota-i18n.spec.mjs` ("the groups …").

#### Scenario: Names in German

- **WHEN** the language is German and "Teilen" is open
- **THEN** the menu has "Link zu dieser Ansicht kopieren" and "diesen Ausschnitt auf sotl.as öffnen ↗"

#### Scenario: Copy

- **WHEN** "share" is open and the operator chooses "copy link to this view"
- **THEN** the entry shows "link copied ✓" while the menu is open, and a screen reader reads "share link copied to the clipboard"

### Requirement: A group opens in place

Each group button SHALL be a `button` with `aria-expanded` and `aria-controls`. "filters" and "summits" SHALL open in place below the row and SHALL keep the focus on their button. "share" SHALL open a Bootstrap dropdown over the map that does not change the height of the toolbar. The toolbar SHALL NOT use the roles `menu`, `menubar` or `toolbar`. An open group SHALL NOT cover the focused control. (SC 2.4.11, 4.1.2; #372, #400)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: …").

#### Scenario: Open and close

- **WHEN** the focus is on "summits" and the operator presses Enter two times
- **THEN** the group opens and then closes, the focus stays on "summits", and `aria-expanded` is "true" and then "false"

#### Scenario: The menu over the map

- **WHEN** the operator opens "share"
- **THEN** the toolbar keeps its height, and `aria-expanded` of "share" is "true"

## ADDED Requirements

### Requirement: The menu "share" closes after a choice

When "share" opens, its first entry SHALL have the focus. A choice, Esc and a click outside SHALL close the menu. Then the focus SHALL go to "share", unless the operator moved it to another control. (APG menu button without the menu roles; SC 2.1.1, 2.4.3; #400)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: \"share\" is a menu …").

#### Scenario: A choice

- **WHEN** the focus is on "share" and the operator presses Enter two times
- **THEN** the menu opens with the focus on "copy link to this view", the link is copied, and then the menu closes with the focus on "share"

#### Scenario: Esc

- **WHEN** "share" is open and the operator presses Esc
- **THEN** the menu closes and the focus is on "share"

#### Scenario: Click outside

- **WHEN** "share" is open and the operator clicks the status line
- **THEN** the menu closes and the focus is on "share"

### Requirement: Rows of the toolbar and its groups

In "filters" and "summits", the label of each field or group SHALL be above its control. The controls of a row SHALL have one height and one centre line. The buttons of the toolbar row, "today" / "heute" included, SHALL be as high as the date fields. The 44 px targets on a touch screen stay. (Nielsen heuristic 8; WCAG 2.2 SC 2.5.8; #400)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("toolbar: the buttons are as high as the date fields; …").

#### Scenario: "today"

- **WHEN** the window is 1100 px wide
- **THEN** "today" and the first date field have the same height and the same centre line

#### Scenario: The line of "all summits"

- **WHEN** "summits" is open in a window of 1100 px
- **THEN** the switch "all summits", the lists of the points, the fields of the activations, "never", the buttons of "this year, by anyone" and "clear filter" have one centre line
