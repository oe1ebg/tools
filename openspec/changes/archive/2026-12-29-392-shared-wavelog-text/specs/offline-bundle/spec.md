## MODIFIED Requirements

### Requirement: No update or repair loses input

Before an update reloads the page, the tool SHALL store the input. If it cannot, the page SHALL NOT reload. It SHALL say why, next to "Erneut versuchen" ("Try again") and "Trotzdem aktualisieren" ("Update anyway"). "Trotzdem aktualisieren" SHALL first ask and name what is lost (WCAG 2.2 SC 3.3.4).

Tests: `tests/sw-core.test.mjs` ("save hook …"); `tests/e2e/offline-update.spec.mjs` ("a failed draft …", "an update from …", "is the explicit …", "names what is lost in …").

#### Scenario: The storage is full

- **WHEN** the operator presses "Jetzt verwenden" and the tool cannot store the draft
- **THEN** the page keeps the input and the old version, and says "Das Tool konnte die laufende Eingabe nicht sichern." ("the tool could not save the current input") with the two buttons

#### Scenario: Update from another tab

- **WHEN** another tab starts the update, and this tab has input that it cannot store
- **THEN** this tab does not reload and shows the same choice
