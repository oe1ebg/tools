# location-search-panel Specification

## Purpose

This spec is about the offline location search panel ("📍 Standort" in the page header) of Confirm and Notfunk. The operator looks up a place while logging. So the panel opens in place, keeps the entry form as it is and gives the focus back when it closes. Scope: Confirm, Notfunk.

## Requirements

### Requirement: Location search panel opens in place

In Confirm and Notfunk, "📍 Standort" SHALL open and close the location search panel in place, not as a dialog. When it opens, the search field SHALL have the focus at once, before the opening animation ends, so no typed character is lost. The button SHALL state with `aria-expanded` if the panel is open. The panel SHALL keep the input of an entry form. (APG disclosure; WCAG 2.4.3, 4.1.2; #252.)

Tests: `tests/e2e/confirm.spec.mjs`, `tests/e2e/notfunk.spec.mjs` (offline location search).

#### Scenario: Open the panel

- **WHEN** the operator activates "📍 Standort"
- **THEN** the panel opens, the search field has the focus, and the button has `aria-expanded="true"`

#### Scenario: Type at once

- **WHEN** the operator presses Enter on "📍 Standort" and types a place at once
- **THEN** the search field holds the whole text

#### Scenario: Entry form input survives

- **WHEN** the operator has typed into a Notfunk message, opens the panel, searches and closes it with "📍 Standort"
- **THEN** the typed text is still in the message

### Requirement: schließen returns the focus

"schließen" in the location search panel SHALL close it and return the focus to "📍 Standort", also while the panel still opens. (WCAG 2.4.3; issues #252 and #237.)

Tests: `tests/e2e/confirm.spec.mjs` ("offline location search finds a landmark"); `tests/e2e/notfunk.spec.mjs` ("offline location search: …").

#### Scenario: Close with schließen

- **WHEN** the panel is open and the operator activates "schließen"
- **THEN** the panel closes, the focus is on "📍 Standort", and the button has `aria-expanded="false"`

#### Scenario: schließen while the panel opens

- **WHEN** the operator activates "📍 Standort" and "schließen" before the opening animation ends
- **THEN** the panel closes, the focus is on "📍 Standort", and the button has `aria-expanded="false"`
