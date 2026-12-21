## ADDED Requirements

### Requirement: The form shows with its draft in it

The form of an operation SHALL show only when its draft is in it; the read of the draft SHALL NOT replace text typed after that. If the draft cannot be read, the form SHALL open without it and say "Entwurf nicht gelesen!" ("draft not read"); the stored draft SHALL stay until the operator chooses. (Issue #335.)

Tests: `tests/e2e/notfunk.spec.mjs` ("slow draft read: …", "refused draft read: …").

#### Scenario: Typing as soon as the form shows

- **WHEN** the read of the draft is slow and the operator types in "Von" as soon as the form is shown
- **THEN** the text stays

#### Scenario: Draft cannot be read

- **WHEN** the storage refuses the read of the draft
- **THEN** the form opens and says "Entwurf nicht gelesen!", and the stored draft is not overwritten
