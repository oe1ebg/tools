## ADDED Requirements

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
