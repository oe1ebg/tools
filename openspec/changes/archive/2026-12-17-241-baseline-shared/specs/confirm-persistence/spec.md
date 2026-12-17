## MODIFIED Requirements

### Requirement: A large backup has parts

A backup above the limits of one file SHALL be written as several files with "teil-N-von-M" (part N of M) in the name. A restore SHALL need all parts together, and SHALL write nothing if a part is missing, is there two times, or belongs to another backup. A backup above the limits of a set SHALL be refused before any download. Limits: [backup-parts](../backup-parts/spec.md).

Tests: `tests/backup-parts.test.mjs`; `tests/e2e/confirm.spec.mjs` ("a split export is …", "a split export beyond …").

#### Scenario: One part only

- **WHEN** the operator chooses 1 of 3 parts
- **THEN** nothing is restored and the message says that parts are missing

#### Scenario: Parts are downloaded

- **WHEN** the tool starts the download of 3 parts
- **THEN** it says how many downloads it started and asks the operator to check that all files arrived
