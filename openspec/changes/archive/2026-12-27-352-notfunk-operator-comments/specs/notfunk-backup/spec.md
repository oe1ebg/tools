## ADDED Requirements

### Requirement: A backup with a comment is version 2

A backup with an operator comment, also a deleted one, SHALL have the format version 2; in a backup in parts, every part SHALL have it. A backup without a comment SHALL stay version 1. Thus an older version of the tool refuses a backup with comments as a whole ("Sicherung stammt von einer neueren Version des Werkzeugs") and never reads a comment as a message. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Backup with a comment

- **WHEN** the operation has a comment and the operator activates "Sichern (JSON)"
- **THEN** the file has `"version": 2` and the comment

#### Scenario: Backup in parts with one comment

- **WHEN** a backup with one comment is written in three parts, and two parts have no comment
- **THEN** each of the three parts has `"version": 2`

### Requirement: Comments in a backup are checked

A comment in a backup with a number, of another operation, with a bad ID, or with an ID that another record of the file has SHALL make the restore refuse the whole file. A comment with a bad time, a category that is not in the list, or no text and no category SHALL be left out and named as "Kommentar" with its time and the reason; the rest SHALL be restored. (Issue #352; SC 3.3.1.)

Tests: `tests/notfunk-comments.test.mjs` ("a version 1 file with comments …").

#### Scenario: Unknown category

- **WHEN** a comment of 14:30 has the category "Kaffee"
- **THEN** the other records are restored, and the page says "Aus der Datei ausgelassen (1): Kommentar 2026-10-05 14:30 (ungültige Kategorie)." ("left out of the file", "category not valid")

### Requirement: Comments are restored by their ID

A restore SHALL add a comment that is not stored, and SHALL replace a stored comment only by a version with a later time of change. A comment whose ID belongs to another operation or to a message SHALL NOT be written and SHALL be named as "Kommentar" with its time. Comments SHALL NOT change a counter. The page SHALL give the number of new and updated comments. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs` ("merge: …"); `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Versions of a comment

- **WHEN** a backup has a comment with two Fassungen
- **THEN** after the restore the view of the comment has both Fassungen

#### Scenario: Two comments

- **WHEN** a backup with one message and two comments is restored on a new device
- **THEN** the page says "1 Meldungen neu, 0 aktualisiert · 2 Kommentare neu, 0 aktualisiert", and the next number of the form is the one after the message

### Requirement: The backup button counts comments

The button in the header SHALL also give the number of operator comments changed since the last started backup, apart from the messages. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: CSV only with the box, …").

#### Scenario: Comments in the texts of the button

- **WHEN** one message and two comments were saved after the backup of 14:40
- **THEN** the button says "Sicherung gestartet 14:40 · 1 Meldung, 2 Kommentare ungesichert"; without a backup it says "Noch keine Sicherung · 1 Meldung · 2 Kommentare", and with comments only "Noch keine Sicherung · 2 Kommentare"

## MODIFIED Requirements

### Requirement: The page does not say that a backup is safe

After a backup the page SHALL say that a download started ("Download der Sicherung (JSON) gestartet"), because the browser does not report if the file arrived. The button in the header SHALL give the time of the last started backup and the number of messages changed since then, in words and never as "ok". It SHALL start a backup. (SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit …", "Noch keine Sicherung" only). Other texts: no test.

#### Scenario: Texts of the button

- **WHEN** an operation is open
- **THEN** the button says "Noch keine Sicherung · 3 Meldungen" ("no backup yet"), "Sicherung gestartet 14:40 · 3 Meldungen ungesichert" ("backup started, 3 messages not in it") or "Sicherung gestartet 14:40 · nichts ungesichert" ("nothing missing"); without a message and a backup it is hidden

### Requirement: Older backups can be restored

Each backup that an older version of the tool wrote SHALL be restored, also without fields that came later, for example the exercise mark and the default Leitstelle. A text SHALL NOT be refused for its length. The format version is 1 for a backup without operator comments and 2 for one with them. (Issues #15, #186, #326, #352.)

Tests: `tests/notfunk-integrity.test.mjs`; `tests/notfunk-comments.test.mjs`; `tests/resource-limits.test.mjs`; `tests/demo-backups.test.mjs`.

#### Scenario: Backup without the exercise mark

- **WHEN** a backup from before the exercise mark is restored on a new device
- **THEN** the operation is there and is not marked as an exercise

#### Scenario: Backup without a default Leitstelle

- **WHEN** a backup from before the default Leitstelle is restored on a new device
- **THEN** the operation is there and has no default Leitstelle

#### Scenario: Version 1 file with comments

- **WHEN** an older version of the tool wrote a backup of an operation that had comments, and the backup is restored
- **THEN** the messages and the comments are there
