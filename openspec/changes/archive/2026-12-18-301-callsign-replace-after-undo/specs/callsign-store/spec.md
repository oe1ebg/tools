## MODIFIED Requirements

### Requirement: A replacement can be undone

"Ersetzen…" ("Replace…") SHALL put a new file in place of the entries of a list and keep the version before. Then only the new entries SHALL be active (#301). "Rückgängig" ("Undo") SHALL change between the two versions. Older versions are erased. The list from Wavelog has no "Ersetzen…".

Tests: `tests/callsign-store.test.mjs` ("re-import …", "a replacement after an undo …"); `tests/generations.test.mjs`; `tests/e2e/netlog.spec.mjs` ("callsign lists: shared dialog …").

#### Scenario: Wrong file as replacement

- **WHEN** the operator replaces a list with a wrong file and presses "Rückgängig"
- **THEN** the list has its entries from before

#### Scenario: A replacement after an undo

- **WHEN** the operator replaces a list, presses "Rückgängig", and replaces it again with a shorter file
- **THEN** the list has only the entries of the last file, and the dialog shows their number
