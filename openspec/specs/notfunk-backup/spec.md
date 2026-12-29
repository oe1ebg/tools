# notfunk-backup Specification

## Purpose

This capability covers the backup and restore of an operation of the Notfunk-Meldebuch as JSON files. The data is only in this browser. So a backup is the way to keep the data, to move it to another device, and to bring the logs of several stations together. A restore must never take away something that is stored.

Scope: Notfunk, also as the single file `notfunk-offline.html`. The rules for backups in parts are the same in Confirm and Notfunk: [backup-parts](../backup-parts/spec.md). The format of the file is in `tools/notfunk/README.md`. Numbers after a restore are in [notfunk-numbering](../notfunk-numbering/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: A backup has the whole operation

"Sichern (JSON)" ("save a backup") SHALL download the open operation with its header, all messages, also deleted ones, all Fassungen and the counters, as they are in the storage. Drafts are not in it.

Tests: `tests/notfunk-model.test.mjs` ("backup round trip and merge: …"); `tests/e2e/notfunk.spec.mjs` ("save: a failing station write …"); `tests/e2e/examples.spec.mjs`.

#### Scenario: Backup after a delete

- **WHEN** W1-002 is deleted and the operator downloads a backup
- **THEN** the file has W1-002 with its mark as deleted

### Requirement: Backup without a readable storage

If the storage cannot be read, the backup SHALL have the state of the open tab, and the page SHALL say so.

Tests: no test.

#### Scenario: Storage fails during an exercise

- **WHEN** the browser refuses to read the storage and the operator activates "Sichern (JSON)"
- **THEN** a file with the messages of the tab downloads, and the page says "der Speicher war nicht lesbar, sie enthält den Stand dieses Tabs" ("the storage was not readable, it has the state of this tab")

### Requirement: The page does not say that a backup is safe

After a backup the page SHALL say that a download started ("Download der Sicherung (JSON) gestartet"), because the browser does not report if the file arrived. The button in the header SHALL give the time of the last started backup and the number of messages changed since then. The button SHALL give them in words and never as "ok". It SHALL start a backup. (SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit …", "Noch keine Sicherung" only). Other texts: no test.

#### Scenario: Texts of the button

- **WHEN** an operation is open
- **THEN** the button says "Noch keine Sicherung · 3 Meldungen" ("no backup yet"), "Sicherung gestartet 14:40 · 3 Meldungen ungesichert" ("backup started, 3 messages not in it") or "Sicherung gestartet 14:40 · nichts ungesichert" ("nothing missing")
- **AND** without a message and a backup the button is hidden

### Requirement: The whole file is checked first

A restore SHALL check the file before it writes. A file that is no Notfunk backup, has a newer format version or has a problem with its identity SHALL be refused as a whole. The refusal SHALL have a German text that says why, and nothing SHALL be written. (SC 3.3.1.)

Tests: `tests/notfunk-integrity.test.mjs` ("parseBackup refuses a file …", "Übung flag: …", "default Leitstelle: …").

#### Scenario: Reasons to refuse a file

- **WHEN** the file has one of these problems
- **THEN** the page says "Nicht importiert:" ("not imported") with the name of the file and the reason:

| Part | Problem |
| --- | --- |
| file | no JSON, other format, no version or a newer one, a list is missing |
| operation | bad ID, no name, bad station code, exercise mark that is not true or false, default Leitstelle that is not text |
| message | bad ID, other operation, bad station code, running number not 1 to 999999, number not equal to code and running number, ID or number twice |
| Fassung | other operation |

### Requirement: A damaged record is left out

A message, Fassung or counter with another problem SHALL be left out, and the rest SHALL be restored. The page SHALL list each record that was left out, with the reason. A Fassung of a message that is left out is left out too.

Tests: `tests/notfunk-integrity.test.mjs` ("parseBackup leaves out records …").

#### Scenario: Message without its text

- **WHEN** a backup has three messages, and W1-002 has no text field
- **THEN** W1-001 and W1-003 are restored, and the page says "Aus der Datei ausgelassen (1): Meldung W1-002 (Inhalt fehlt)." ("left out of the file", "text is missing")

### Requirement: A restore is one step

All records of a backup SHALL be written together, with the decision made on the data that is stored at that moment. If the write fails, nothing SHALL be changed and the page SHALL say so.

Tests: `tests/notfunk-integrity.test.mjs` ("applyBackup: …", "applyBackup concurrently with a save: …"). The text: no test.

#### Scenario: Storage is full

- **WHEN** the storage refuses one record of a restore
- **THEN** the stored data is as before, and the page says "Beim Speichern ist ein Fehler aufgetreten – das Meldebuch hat nichts verändert." ("error while saving, the Meldebuch changed nothing")

### Requirement: The newer version of a message wins

A message that is stored already SHALL be replaced only by a version with a later time of change. An older or equal version SHALL be left as it is, without a text. The replaced version SHALL NOT become a Fassung, unless the backup has it as one. Thus an old backup never takes back an edit or a delete.

Tests: `tests/notfunk-model.test.mjs` ("backup round trip and merge: …").

#### Scenario: Old backup

- **WHEN** W1-001 was edited after the backup, and the operator restores the backup
- **THEN** W1-001 keeps the edit, and the page says "0 Meldungen neu, 0 aktualisiert" ("0 messages new, 0 updated")

### Requirement: Clashes are reported and not written

A message whose number is taken by another message, or whose ID belongs to another operation, SHALL NOT be written. Such a message SHALL be named in the result. A reply whose message is not there after the restore SHALL NOT be written either, and SHALL be named. No message SHALL get a new number.

Tests: `tests/notfunk-integrity.test.mjs` ("mergeBackup: …", "applyBackup: …").

#### Scenario: Two devices with the same code

- **WHEN** two devices used the code `W1` in the same operation, and the backup of one is restored on the other one
- **THEN** W1-001 of the backup is not written, and the page says "Nicht übernommen (Nummer oder ID schon mit anderer Meldung belegt): W1-001." ("not taken, number or ID belongs to another message")

### Requirement: The header of a stored operation stays

A restore SHALL add messages to an operation that is stored already. The restore SHALL keep the header, the exercise mark, the archive and the trash of the stored operation. Only an operation that is not stored SHALL take the header of the backup. The one exception is "A missing default Leitstelle is filled in".

Tests: `tests/notfunk-integrity.test.mjs` ("Übung flag: …"). Archive and trash: no test.

#### Scenario: Other name in the backup

- **WHEN** the backup has the name `Alt` and the stored operation the name `Neu`
- **THEN** the operation is still `Neu` after the restore

#### Scenario: Operation in the trash

- **WHEN** the stored operation is in the trash and the operator restores its backup
- **THEN** the messages are restored, the operation stays in the trash, and the page does not say where it is

### Requirement: Older backups can be restored

Each backup that an older version of the tool wrote SHALL be restored, also without fields that came later. Examples of such fields are the exercise mark and the default Leitstelle. A text SHALL NOT be refused for its length. The format version is 1 for a backup without operator comments and 2 for one with them. (Issues #15, #186, #326, #352.)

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

### Requirement: Limits of one file

A file with more than 50 MiB SHALL be refused before it is read. A file with more than 200,000 messages and Fassungen SHALL be refused. In both cases the page SHALL say why, and nothing SHALL be written. (Issue #15.)

Tests: `tests/resource-limits.test.mjs` ("notfunk: too many records are refused, …"). The size: no test.

#### Scenario: File too large

- **WHEN** the operator selects a file of 60 MiB
- **THEN** the page says "… ist 60 MB groß. Das Meldebuch importiert höchstens 50 MB (mehr ist zu groß für diesen Browser) und hat nichts geändert." ("… is 60 MB. The Meldebuch imports a maximum of 50 MB (more is too large for this browser) and changed nothing.")

### Requirement: A large backup is written in parts

A backup that one file cannot hold SHALL be written as several files, `…_teil-1-von-3.json` and so on. The page SHALL say how many downloads started and ask to check that all arrived. It SHALL record no backup time. A backup beyond the limits of a set SHALL be refused before the first download. (Issue #15; limits: [backup-parts](../backup-parts/spec.md).)

Tests: `tests/backup-parts.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit …").

#### Scenario: Backup in two parts

- **WHEN** an operation has 1,100 messages with 50,000 characters each
- **THEN** the files together have all messages
- **AND** the page names the number of files
- **AND** the button in the header still counts the messages without a backup

### Requirement: Parts are restored only together

The operator SHALL select all parts of a backup at once. A set with a missing, doubled or damaged part, or with parts of other operations, SHALL be refused as a whole. In that case nothing SHALL be written. A complete set SHALL restore the same data as one file, in one step. (Issue #15.)

Tests: `tests/backup-parts.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit …").

#### Scenario: One part is missing

- **WHEN** the operator selects only part 1 of 2
- **THEN** the page names the missing part and says "nichts importiert" ("nothing imported")

### Requirement: Several files in one selection

The operator MAY select several backups at once. Each backup, and each set of parts, SHALL be checked and restored on its own, and the page SHALL give a result for each. A refused file SHALL NOT stop the others. Files with more than 480 MiB together SHALL be refused as a whole.

Tests: `tests/backup-parts.test.mjs` ("part files: …", "a set of parts is refused beyond the total limits …"). Good and bad files together: no test.

#### Scenario: One good and one bad file

- **WHEN** the operator selects the backup of one operation and a file that is no JSON
- **THEN** the operation is restored, and the page says for the other file "Keine gültige JSON-Datei." ("no valid JSON file")

### Requirement: A missing default Leitstelle is filled in

If the stored operation never had a default Leitstelle and the backup has one, a restore SHALL take all its fields from the backup. The page SHALL then say "Standard-Leitstelle aus der Sicherung übernommen." ("default Leitstelle taken from the backup"). A default that was set or cleared on the device SHALL stay. (Issue #326.)

Tests: `tests/notfunk-integrity.test.mjs` ("default Leitstelle: …"); `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …").

#### Scenario: Default Leitstelle never set on the device

- **WHEN** the stored operation never had a default Leitstelle, and the backup has `Leitstelle` on `438,950`
- **THEN** the operation has `Leitstelle` and `438,950`, its other header fields stay, and the page says that the default was taken

#### Scenario: Default Leitstelle set on the device

- **WHEN** the stored operation has only the default Leitstelle `Leitstelle 2`, and the backup has `Leitstelle` on `438,950`
- **THEN** the operation still has `Leitstelle 2` and no frequency for it

#### Scenario: Default Leitstelle cleared on the device

- **WHEN** the operator emptied the default Leitstelle, and restores a backup that has one
- **THEN** the default Leitstelle stays empty

### Requirement: A backup with a comment is version 2

A backup with an operator comment, also a deleted one, SHALL have the format version 2. In a backup in parts, every part SHALL have the format version 2. A backup without a comment SHALL stay version 1. Thus an older version of the tool refuses a backup with comments as a whole ("Sicherung stammt von einer neueren Version des Werkzeugs") and never reads a comment as a message. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Backup with a comment

- **WHEN** the operation has a comment and the operator activates "Sichern (JSON)"
- **THEN** the file has `"version": 2` and the comment

#### Scenario: Backup in parts with one comment

- **WHEN** a backup with one comment is written in three parts, and two parts have no comment
- **THEN** each of the three parts has `"version": 2`

### Requirement: Comments in a backup are checked

A restore SHALL refuse the whole file for a comment with a number, of another operation, with a bad ID, or with an ID that another record of the file has. A comment with a bad time, a category that is not in the list, or no text and no category SHALL be left out. Each SHALL be named as "Kommentar" with its time and the reason. The rest SHALL be restored. (Issue #352; SC 3.3.1.)

Tests: `tests/notfunk-comments.test.mjs` ("a version 1 file with comments …").

#### Scenario: Unknown category

- **WHEN** a comment of 14:30 has the category "Kaffee"
- **THEN** the other records are restored, and the page says "Aus der Datei ausgelassen (1): Kommentar 2026-10-05 14:30 (ungültige Kategorie)." ("left out of the file", "category not valid")

### Requirement: Comments are restored by their ID

A restore SHALL add a comment that is not stored. A restore SHALL replace a stored comment only by a version with a later time of change. A comment whose ID belongs to another operation or to a message SHALL NOT be written and SHALL be named as "Kommentar" with its time. Comments SHALL NOT change a counter. The page SHALL give the number of new and updated comments. (Issue #352.)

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
- **THEN** the button says "Sicherung gestartet 14:40 · 1 Meldung, 2 Kommentare ungesichert"
- **AND** without a backup it says "Noch keine Sicherung · 1 Meldung · 2 Kommentare", and with comments only "Noch keine Sicherung · 2 Kommentare"
