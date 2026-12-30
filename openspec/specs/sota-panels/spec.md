# sota-panels Specification

## Purpose

This spec describes the toolbar of the SOTA Alerts map and its groups that open in place: "filters", "summits", "list" and "share". A chaser or activator looks at the map and opens a group only when necessary. So a group does not move the focus and tells its state to assistive technology. Scope: SOTA Alerts. What the groups contain is in [sota-alerts](../sota-alerts/spec.md) (dates, bands and modes, the list) and [sota-summits](../sota-summits/spec.md) (search, pins). The map is in [sota-map](../sota-map/spec.md), and the requests are in [sota-requests](../sota-requests/spec.md).

## Requirements

### Requirement: A panel button shows if its panel is open

The four group buttons SHALL have the shared look of a button that opens a panel ([accessible-ui](../accessible-ui/spec.md)). The look SHALL agree with `aria-expanded` also after Esc, a change of the language and a change of a filter. The label SHALL keep its count of set filters. The accessible name SHALL be the label without a chevron or an icon. (WCAG 2.2 SC 1.4.1, 4.1.2; #371, #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: …", "all summits: a filter switches …").

#### Scenario: Open and closed

- **WHEN** the operator opens "filters" and closes it again
- **THEN** the chevron points up and the button is filled while the group is open, and the chevron points down and the button has no fill when it is closed

#### Scenario: Language switch and filter change

- **WHEN** "filters" is open, the operator selects a band and then switches the language to German
- **THEN** the button says "Filter (1)", `aria-expanded` is "true", the chevron points up on a fill, and the icon stays

#### Scenario: The name

- **WHEN** a screen reader reads "summits"
- **THEN** it reads "summits" and no arrow, triangle or icon

### Requirement: Esc closes a panel

Esc in an open group SHALL close the group and SHALL move the focus to its button. What the operator typed in the group SHALL stay. The date range is part of "filters": Esc in the date range SHALL close an open "filters" and SHALL move the focus to "filters". (APG disclosure; WCAG 2.2 SC 2.1.1, 2.4.3; #371, #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: …", "toolbar below 768 px: …"); `tests/panels.test.mjs`.

#### Scenario: Esc in a panel

- **WHEN** "summits" is open, the operator types "3" in the first field of the activations and presses Esc
- **THEN** the group closes, the focus is on "summits", and the field has "3" when the group opens again

#### Scenario: Nested panels on a phone

- **WHEN** the window is narrower than 768 px, "filters" is open, the focus is in the first date, and the operator presses Esc
- **THEN** "filters" and the date range close, and the focus is on "filters"

### Requirement: Groups of the toolbar

The closed toolbar SHALL hold, in this order: "filters" / "Filter", the date range with "today" / "heute", "summits" / "Gipfel", "list" / "Liste", "share" / "Teilen" and "refresh alerts" / "Alerts aktualisieren". "refresh alerts" SHALL be the one primary button. From 1024 px the closed toolbar SHALL be one row, in English and in German. (WCAG 2.2 SC 1.4.10; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("toolbar: from 1024 px …", "reflow: …").

#### Scenario: One row at 1024 px

- **WHEN** the window is 1024 px wide, the language is German, 12 bands and three filters of the dots are set, and all groups are closed
- **THEN** "Filter (12)", the date range, "Gipfel (3)", "Liste", "Teilen" and "Alerts aktualisieren" are on one row, in this order

#### Scenario: 320 px with every group open

- **WHEN** the window is 320 px wide and every group is open
- **THEN** the page does not scroll sideways

### Requirement: Toolbar on a phone

Below 768 px the date range SHALL show only while "filters" is open. "refresh alerts" SHALL show only its icon, with its text as its name. With no filter set, the closed toolbar SHALL be one row at 320 px. From 768 px each group button SHALL show an icon before its text. The icons SHALL be hidden from assistive technology. (WCAG 2.2 SC 1.1.1, 4.1.2; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("toolbar below 768 px: …", "toolbar from 768 px: …", "groups: disclosure buttons only, …").

#### Scenario: Phone

- **WHEN** the window is narrower than 768 px
- **THEN** the date range is not shown, the group buttons have no icon, and "refresh alerts" shows an icon and has the name "refresh alerts"

#### Scenario: One row at 320 px

- **WHEN** the window is 320 px wide on a touch screen, no filter is set, and all groups are closed
- **THEN** "Filter", "Gipfel", "Liste", "Teilen" and the icon of "refresh alerts" are on one row, and each is at least 44 px wide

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

### Requirement: Tab order of a group

The content of a group SHALL follow its button in the Tab order. The controls of a closed group SHALL NOT be Tab stops. (WCAG 2.2 SC 2.1.1, 2.4.3; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: …", "keyboard: the Tab order with every group open").

#### Scenario: The content follows its button

- **WHEN** "summits" is open, the focus is on it, and the operator presses Tab
- **THEN** the focus is on the search field of "find and pin"

#### Scenario: Closed

- **WHEN** "share" is closed, the focus is on it, and the operator presses Tab
- **THEN** the focus is not in the group "share"

### Requirement: Fold in the area above the map

A button "controls" / "Bedienung" before the GitHub link SHALL fold in and out the toolbar, the status line, the search results, the header's switches and the GitHub link. It SHALL have the disclosure look, `aria-expanded`, `aria-controls`, one name in both states, and SHALL keep the focus. Hidden controls SHALL NOT be Tab stops. (APG disclosure; SC 2.4.3, 4.1.2; #373)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("controls: …", "keyboard: …", "groups: axe-core …").

#### Scenario: Fold in and out

- **WHEN** the focus is on "controls" and the operator presses Enter two times
- **THEN** the area folds in and then out, the focus stays on "controls", `aria-expanded` is "false" and then "true", and the name is "controls" in both states

#### Scenario: Tab order folded in

- **WHEN** the area is folded in, the focus is on "← All tools", and the operator presses Tab three times
- **THEN** the focus goes to "controls", the help and the map, and reaches no switch, no GitHub link and no control of the toolbar

### Requirement: The folded header

Folded in, the header SHALL be one line, also at 320 px: "← All tools" first, a summary, "controls" at its place from before, and the help last. The summary SHALL show the number of alerts with its word, and a sign with text when a filter is set or a refresh failed. A screen reader SHALL read the whole statement of a sign. (SC 1.4.1, 1.4.10, 3.2.3; #373)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("controls: folded in …"); `tests/e2e/sota-i18n.spec.mjs` ("controls: …").

#### Scenario: One line at 320 px

- **WHEN** the window is 320 px wide, the language is German, a band is selected, a refresh failed, and the area is folded in
- **THEN** "← Alle Tools", the summary with "Filter" and "⚠ alt", "Bedienung" and "Hilfe" are on one line, in this order

#### Scenario: The place of the button

- **WHEN** the window is 320, 768, 800 or 1280 px wide and the operator clicks "controls" two times at the same place
- **THEN** the area folds in and out, and the button keeps its right edge and its line

#### Scenario: Signs

- **WHEN** the area is folded in, a band is selected, and a refresh failed
- **THEN** the summary shows "1 alerts", "filter" and "⚠ old", and a screen reader reads "filters are set" and the age of the alerts as the status line says it

### Requirement: Folding keeps the map and the work

When the area folds in or out, the map SHALL use the new room at once and SHALL keep its centre and zoom. The list and the warnings SHALL stay. Open groups and their input SHALL be there again after folding out. (#373)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("controls: folds the area …", "controls: the list and the warnings stay; …").

#### Scenario: The map

- **WHEN** the operator folds the area in
- **THEN** the map is higher, with the same centre and zoom

#### Scenario: Input stays

- **WHEN** "summits" is open with "3" in the first field of the activations, and the operator folds the area in and out
- **THEN** "summits" is open and the field has "3"

#### Scenario: List and warnings

- **WHEN** the list and a warning show and the operator folds the area in
- **THEN** the list and the warning still show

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

### Requirement: When "share" closes

The operator's own input on the map (the pointer, the wheel, a key) SHALL close the menu "share". A move of the map by the tool, for example the framing of the alerts after they load, SHALL NOT close it. (#403)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: \"share\" is a menu …", "groups: \"share\" stays open while …").

#### Scenario: The alerts come in

- **WHEN** the operator opens "share" before the alerts load, and the map then frames the alerts
- **THEN** the menu stays open, and "copy link to this view" works

#### Scenario: Zoom from the keyboard

- **WHEN** "share" is open, the focus is on the zoom button "+" of the map and the operator presses Enter
- **THEN** the menu closes
