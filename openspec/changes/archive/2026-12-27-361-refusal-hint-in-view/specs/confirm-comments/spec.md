## ADDED Requirements

### Requirement: A refused "!" is in view

A refused "!" SHALL show a short form under the callsign field, and the tool SHALL bring it into view with the smallest scroll. The focus SHALL stay in the callsign field (WCAG 2.2 SC 3.3.1).

Tests: `tests/e2e/confirm.spec.mjs` (""!" with other input typed is refused and keeps the input").

#### Scenario: Refusal in view at the bottom edge

- **WHEN** the note has text, the callsign field is at the bottom edge of the window, and the operator types "!"
- **THEN** the callsign field keeps the focus and "Erst speichern/verwerfen" (first save or discard) is in view under it
