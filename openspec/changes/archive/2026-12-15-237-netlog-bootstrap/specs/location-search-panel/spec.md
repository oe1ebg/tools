## MODIFIED Requirements

### Requirement: schließen returns the focus

"schließen" in the location search panel SHALL close it and return the focus to "📍 Standort", also while the panel still opens. (WCAG 2.4.3; issues #252 and #237.)

Tests: `tests/e2e/confirm.spec.mjs` ("offline location search finds a landmark"); `tests/e2e/notfunk.spec.mjs` ("offline location search: …").

#### Scenario: Close with schließen

- **WHEN** the panel is open and the operator activates "schließen"
- **THEN** the panel closes, the focus is on "📍 Standort", and the button has `aria-expanded="false"`

#### Scenario: schließen while the panel opens

- **WHEN** the operator activates "📍 Standort" and "schließen" before the opening animation ends
- **THEN** the panel closes, the focus is on "📍 Standort", and the button has `aria-expanded="false"`
