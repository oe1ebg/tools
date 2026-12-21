## ADDED Requirements

### Requirement: A missing default Leitstelle is filled in

If the stored operation never had a default Leitstelle and the backup has one, a restore SHALL take all its fields from the backup, and the page SHALL say "Standard-Leitstelle aus der Sicherung übernommen." ("default Leitstelle taken from the backup"). A default that was set or cleared on the device SHALL stay. (Issue #326.)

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

## MODIFIED Requirements

### Requirement: The whole file is checked first

A restore SHALL check the file before it writes. A file that is no Notfunk backup, has a newer format version or has a problem with its identity SHALL be refused as a whole, with a German text that says why, and nothing SHALL be written. (SC 3.3.1.)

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

### Requirement: The header of a stored operation stays

A restore SHALL add messages to an operation that is stored already, and SHALL keep the header, the exercise mark, the archive and the trash of the stored operation. Only an operation that is not stored SHALL take the header of the backup. The one exception is "A missing default Leitstelle is filled in".

Tests: `tests/notfunk-integrity.test.mjs` ("Übung flag: …"). Archive and trash: no test.

#### Scenario: Other name in the backup

- **WHEN** the backup has the name `Alt` and the stored operation the name `Neu`
- **THEN** the operation is still `Neu` after the restore

#### Scenario: Operation in the trash

- **WHEN** the stored operation is in the trash and the operator restores its backup
- **THEN** the messages are restored, the operation stays in the trash, and the page does not say where it is

### Requirement: Older backups can be restored

Each backup that an older version of the tool wrote SHALL be restored, also without fields that came later, for example the exercise mark and the default Leitstelle. A text SHALL NOT be refused for its length. The format version is 1. (Issues #15, #186, #326.)

Tests: `tests/notfunk-integrity.test.mjs` ("Übung flag: …", "default Leitstelle: …"); `tests/resource-limits.test.mjs` ("notfunk: too many records are refused, …"); `tests/demo-backups.test.mjs`.

#### Scenario: Backup without the exercise mark

- **WHEN** a backup from before the exercise mark is restored on a new device
- **THEN** the operation is there and is not marked as an exercise

#### Scenario: Backup without a default Leitstelle

- **WHEN** a backup from before the default Leitstelle is restored on a new device
- **THEN** the operation is there and has no default Leitstelle
