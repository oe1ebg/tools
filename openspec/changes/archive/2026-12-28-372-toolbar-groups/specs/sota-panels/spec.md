## ADDED Requirements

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

"filters" SHALL hold the bands, the modes, the own callsigns and "clear filter" / "Filter löschen". "summits" SHALL hold "find and pin" / "Suchen und anheften" with the search, "find in view" and "reload summit data" / "Gipfeldaten neu laden", and on a second line "all summits" / "Alle Gipfel" with its filters. "list" SHALL open the list beside the map. (#372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("keyboard: the Tab order …"); `tests/e2e/sota-i18n.spec.mjs` ("the groups …").

#### Scenario: Every control

- **WHEN** every group is open and the operator presses Tab from "filters" to "refresh alerts"
- **THEN** the focus reaches each control of the toolbar of before #372, except "locate me", which is on the map

### Requirement: The group "share"

"share" SHALL hold "copy link to this view" / "Link zu dieser Ansicht kopieren" and "open this area on sotl.as ↗" / "diesen Ausschnitt auf sotl.as öffnen ↗". (#372)

Tests: `tests/e2e/sota-i18n.spec.mjs` ("the groups …").

#### Scenario: Names in German

- **WHEN** the language is German and "Teilen" is open
- **THEN** the group has "Link zu dieser Ansicht kopieren" and "diesen Ausschnitt auf sotl.as öffnen ↗"

### Requirement: A group opens in place

Each group button SHALL be a `button` with `aria-expanded` and `aria-controls` that opens its group in place, not as a dialog or a menu. The toolbar SHALL NOT use the roles `menu`, `menubar` or `toolbar`. The button SHALL keep the focus. An open group SHALL show below the row and SHALL NOT cover the focused control. (WAI-ARIA APG disclosure; WCAG 2.2 SC 2.4.11, 4.1.2; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: …").

#### Scenario: Open and close

- **WHEN** the focus is on "summits" and the operator presses Enter two times
- **THEN** the group opens and then closes, the focus stays on "summits", and `aria-expanded` is "true" and then "false"

### Requirement: Tab order of a group

The content of a group SHALL follow its button in the Tab order. The controls of a closed group SHALL NOT be Tab stops. (WCAG 2.2 SC 2.1.1, 2.4.3; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("groups: …", "keyboard: the Tab order with every group open").

#### Scenario: The content follows its button

- **WHEN** "summits" is open, the focus is on it, and the operator presses Tab
- **THEN** the focus is on the search field of "find and pin"

#### Scenario: Closed

- **WHEN** "share" is closed, the focus is on it, and the operator presses Tab
- **THEN** the focus is not in the group "share"

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: The filters open in place on a phone

**Reason**: The phone-only "filters" button that opened the whole toolbar is replaced by the groups of the toolbar at every width (issue #372).

**Migration**: "Groups of the toolbar", "Toolbar on a phone" and "A group opens in place".

### Requirement: Bands, modes and the list open in place

**Reason**: "bands/modes" is now part of the group "filters", and the list is one of the groups (issue #372).

**Migration**: "A group opens in place".

### Requirement: The summit filter opens in place

**Reason**: The summit filter is now part of the group "summits" (issue #372).

**Migration**: "A group opens in place".

### Requirement: Esc while the filters of the phone are closed

**Reason**: No group button is in another group any more, so the button of an open group is always shown (issue #372).

**Migration**: "Esc closes a panel".
