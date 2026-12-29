## MODIFIED Requirements

### Requirement: Own places, only on this device

The operator SHALL be able to import lists of places with names, for example the Lichtinseln. The tool SHALL store the lists only in this browser. The bundle and the repository SHALL NOT have such a list, and the tool SHALL NOT send one. (Issue #181.)

Tests: `tests/places.test.mjs` ("no place data in the repository: only the invented fixture"); `tests/e2e/notfunk.spec.mjs` ("named places: import, completion with address, map, delete and restore").

#### Scenario: Text of the dialog

- **WHEN** the operator opens the dialog "Ortslisten" ("place lists") in Notfunk
- **THEN** it says "Die Orte bleiben auf diesem Gerät. Das Tool enthält sie nicht und sendet sie nirgendwohin." ("The places stay on this device. The tool does not contain them and sends them nowhere.")
- **AND** it starts with "Gemeinsam für alle Tools." ("Shared by all tools."), and in a single file with "Nur in dieser Datei." ("Only in this file.")
