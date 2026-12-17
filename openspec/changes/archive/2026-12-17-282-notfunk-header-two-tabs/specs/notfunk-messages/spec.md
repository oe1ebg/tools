## MODIFIED Requirements

### Requirement: Two drafts of one operation

If another tab stored another draft for the same operation, the page SHALL overwrite nothing and SHALL say "ENTWURF NICHT GESICHERT" ("draft not saved"). It SHALL offer to keep the own input, which replaces the other draft, or to load the other draft, which replaces the own input. The same input is no other draft.

Tests: `tests/notfunk-integrity.test.mjs` ("drafts: …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: a second draft …", "two tabs: defaults …"); `offline-update.spec.mjs` ("notfunk: …").

#### Scenario: Load the other draft

- **WHEN** tab A has the draft `Tab A`, the operator types `Tab B` in tab B, and then chooses "Den anderen Entwurf laden" ("load the other draft")
- **THEN** tab B shows `Tab A`, and the stored draft is unchanged

#### Scenario: Both tabs have the same draft

- **WHEN** two tabs show the same draft, and the frequency of the operation changes, so that both store it again
- **THEN** no tab says "ENTWURF NICHT GESICHERT", and the operator can type on in one of them
