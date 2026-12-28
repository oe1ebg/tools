# sota-panels Specification

## Purpose

This spec describes the panels of the SOTA Alerts map that open in place. The panels are the filters on a phone, the bands and modes, and the list beside the map. A chaser or activator looks at the map and opens a panel only when necessary. So a panel does not move the focus and tells its state to assistive technology. Scope: SOTA Alerts. What the panels contain is in [sota-alerts](../sota-alerts/spec.md) (dates, bands and modes, the list) and [sota-summits](../sota-summits/spec.md) (search, pins). The map is in [sota-map](../sota-map/spec.md), and the requests are in [sota-requests](../sota-requests/spec.md).

## Requirements

### Requirement: The filters open in place on a phone

Below 768 px, "filters" / "Filter" SHALL open and close the filters and the actions of the toolbar in place, not as a dialog. The button SHALL keep the focus and SHALL state with `aria-expanded` if they are open. While they are closed, they SHALL NOT be Tab stops. From 768 px, they SHALL always be visible, without this button. (WAI-ARIA APG disclosure; WCAG 2.1.1, 2.4.3, 4.1.2; issue #239.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("panels: …").

#### Scenario: Open on a phone

- **WHEN** the window is narrower than 768 px, the filters are closed, the focus is on "filters", and the operator presses Enter
- **THEN** the filters open, the focus stays on "filters", the button has `aria-expanded="true"`, and the next Tab goes to the first date of the range

#### Scenario: Close again

- **WHEN** the filters are open, the focus is on "filters", and the operator presses Enter
- **THEN** the filters close, the focus stays on "filters", the button has `aria-expanded="false"`, and the next Tab does not go into the filters

#### Scenario: Wide window

- **WHEN** the window is 768 px wide or wider
- **THEN** the filters are visible and "filters" is not shown

### Requirement: Bands, modes and the list open in place

"bands/modes" / "Bänder/Modes" and "list" / "Liste" SHALL open and close their panels in place, not as dialogs. The button SHALL keep the focus and SHALL state with `aria-expanded` if its panel is open. The controls of a closed panel SHALL NOT be Tab stops. (WAI-ARIA APG disclosure; WCAG 2.1.1, 2.4.3, 4.1.2; issue #239.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("panels: …", "keyboard: the Tab order with every panel open").

#### Scenario: Open and close bands and modes

- **WHEN** the focus is on "bands/modes" and the operator presses Enter two times, with the panel open between them
- **THEN** the panel opens and then closes, the focus stays on "bands/modes", and `aria-expanded` is "true" and then "false"

#### Scenario: Open and close the list

- **WHEN** the focus is on "list" and the operator presses Enter two times
- **THEN** the list opens and then closes, the focus stays on "list", and `aria-expanded` is "true" and then "false"

### Requirement: The summit filter opens in place

"summit filter" / "Gipfelfilter" SHALL open and close its panel in place, not as a dialog. The button SHALL keep the focus and SHALL state with `aria-expanded` if the panel is open. The controls of the closed panel SHALL NOT be Tab stops. (WAI-ARIA APG disclosure; WCAG 2.2 SC 2.1.1, 2.4.3, 4.1.2.)

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Open and close

- **WHEN** the focus is on "summit filter" and the operator presses Enter two times
- **THEN** the panel opens and then closes, the focus stays on the button, and `aria-expanded` is "true" and then "false"

### Requirement: A panel button shows if its panel is open

The four panel buttons SHALL have the shared look of a button that opens a panel ([accessible-ui](../accessible-ui/spec.md)). The look SHALL agree with `aria-expanded` also after Esc, a change of the language and a change of a filter. The label SHALL keep its count of set filters. The accessible name SHALL be the label without a chevron. (WCAG 2.2 SC 1.4.1, 4.1.2; WAI-ARIA APG disclosure; issue #371.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("disclosure: …", "all summits: a filter switches …").

#### Scenario: Open and closed

- **WHEN** the operator opens "bands/modes" and closes it again
- **THEN** the chevron points up and the button is filled while the panel is open, and the chevron points down and the button has no fill when it is closed

#### Scenario: Language switch and filter change

- **WHEN** "bands/modes" is open, the operator selects a band and then switches the language to German
- **THEN** the button says "Bänder/Modes (1)", `aria-expanded` is "true", and the chevron points up on a fill

#### Scenario: The name

- **WHEN** a screen reader reads "bands/modes"
- **THEN** it reads "bands/modes" and no arrow or triangle

### Requirement: Esc closes a panel

Esc in an open panel SHALL close the panel and SHALL move the focus to its button. What the operator typed in the panel SHALL stay. Esc in a panel inside the phone's filters SHALL close only that panel. (WAI-ARIA APG disclosure; WCAG 2.2 SC 2.1.1, 2.4.3; issue #371.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("disclosure: … shows its state; Esc closes it, …", "disclosure: on a phone, Esc closes the inner panel first, then the filters"); `tests/panels.test.mjs`.

#### Scenario: Esc in a panel

- **WHEN** "summit filter" is open, the operator types "3" in the first field of the activations and presses Esc
- **THEN** the panel closes, the focus is on "summit filter", and the field has "3" when the panel opens again

#### Scenario: Nested panels on a phone

- **WHEN** the window is narrower than 768 px, the filters and "bands/modes" are open, the focus is in "bands/modes", and the operator presses Esc two times
- **THEN** the first Esc closes "bands/modes" and focuses its button, and the second Esc closes the filters and focuses "filters"

### Requirement: Esc while the filters of the phone are closed

Below 768 px, the button of an open panel can be hidden in the closed filters. Then Esc in this panel SHALL close it and SHALL move the focus to "filters" / "Filter". (WCAG 2.2 SC 2.4.3; issue #371.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("disclosure: on a phone with the filters closed, …"); `tests/panels.test.mjs`.

#### Scenario: The filters are closed

- **WHEN** the window is narrower than 768 px, the filters are closed, "bands/modes", "summit filter" or the list is still open, the focus is in this panel, and the operator presses Esc
- **THEN** the panel closes, its button has `aria-expanded="false"`, and the focus is on "filters"
