## MODIFIED Requirements

### Requirement: A large backup is written in parts

A backup that one file cannot hold SHALL be written as several files, `…_teil-1-von-3.json` and so on. The page SHALL say how many downloads started and ask to check that all arrived. It SHALL record no backup time. A backup beyond the limits of a set SHALL be refused before the first download. (Issue #15; limits: [backup-parts](../backup-parts/spec.md).)

Tests: `tests/backup-parts.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit …").

#### Scenario: Backup in two parts

- **WHEN** an operation has 1,100 messages with 50,000 characters each
- **THEN** the files together have all messages, the page names the number of files, and the button in the header still counts the messages without a backup
