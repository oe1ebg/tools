## MODIFIED Requirements

### Requirement: A wrong file changes nothing

The tool SHALL refuse a file above 8 MiB, with more than 200,000 entries, or without a callsign before the tool writes anything. The message SHALL say why, and "Die Daten bleiben unverändert." ("Nothing changed.") (WCAG 2.2 SC 3.3.1).

Tests: `tests/callsign-import.test.mjs` ("limits: too large and too many rows are …"); `tests/callsign-store.test.mjs` ("a failing import writes nothing"); `tests/e2e/netlog.spec.mjs` ("callsign lists: a file without callsigns …").

#### Scenario: Wrong file

- **WHEN** the operator selects a text file without a callsign
- **THEN** the dialog names the file and the two formats, and the lists stay as they were
