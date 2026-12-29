## MODIFIED Requirements

### Requirement: No backup that cannot be restored

Before the first download, the tool SHALL make sure that the complete set can be restored. If the set is above a limit, or if one record cannot be divided, the tool SHALL refuse the export and SHALL download nothing. It SHALL NOT leave data out and SHALL NOT write only some of the parts. The message SHALL say what the operator can do.

Tests: `tests/backup-parts.test.mjs` ("splitToFit: …", "exports at the real …", "a record that …"); `tests/e2e/confirm.spec.mjs` ("a split export beyond …").

#### Scenario: Backup above the limits

- **WHEN** a backup needs more than 12 parts
- **THEN** the tool downloads no file
- **AND** the message starts with "Zu groß für eine einzige Sicherung" ("too large for a single backup") and says "Das Tool hat nichts heruntergeladen." ("the tool downloaded nothing")
- **AND** the message names another way: single logs in Confirm, the Geschäftsbuch as CSV and a new operation in Notfunk

### Requirement: Only a complete set is restored

All parts of a set SHALL be selected together. If a part is missing, is there two times, or names another number of parts, the tool SHALL write nothing. It SHALL then say why in German. A tool SHALL accept only the parts of the same tool.

Tests: `tests/backup-parts.test.mjs` ("part files: names, grouping, missing …"); `tests/e2e/confirm.spec.mjs` ("a split export is imported from all …"); `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit is …"). Parts of the other tool: no test.

#### Scenario: One part is missing

- **WHEN** the operator selects the parts 1 and 3 of 3
- **THEN** nothing is stored, and the message names part 2 and says "Bitte alle 3 Teile gemeinsam auswählen. Das Tool hat nichts importiert." ("Please select all 3 parts together. The tool imported nothing.")
