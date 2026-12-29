## ADDED Requirements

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
