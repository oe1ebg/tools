## ADDED Requirements

### Requirement: The manuals warn about older versions

The manuals of Confirm and Notfunk SHALL say, with the same words, that only a current version of the tool can import parts, and that an older version can read one part as an incomplete backup.

Tests: `tests/backup-parts.test.mjs` ("manuals: Confirm and Notfunk both warn that an older version can read one part alone").

#### Scenario: Restore a split backup on another device

- **WHEN** an operator reads the backup page of the Notfunk manual before restoring a split backup
- **THEN** it says "nur mit einer aktuellen Version des Werkzeugs: eine ältere Version könnte einen einzelnen Teil als unvollständige Sicherung einspielen." ("only with a current version of the tool: an older version can import one part as an incomplete backup."), the same words as the Confirm manual
