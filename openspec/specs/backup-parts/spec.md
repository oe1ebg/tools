# backup-parts Specification

## Purpose

A backup that is too large for one file must still be complete and restorable. Confirm and Notfunk divide it into parts, and a restore accepts only the complete set. So no operator gets a part of a log without knowing it.

Scope: Confirm and Notfunk. 1 MiB is 1,048,576 bytes. The messages of the tools say MB. The limits of one file and what a restore does with the data are in [confirm-persistence](../confirm-persistence/spec.md) and [notfunk-backup](../notfunk-backup/spec.md). Netlog has no parts (`tools/netlog/README.md`). The fields of the file are in the README of each tool. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: When a backup has parts

Confirm and Notfunk SHALL write a backup as one file if it has at most 40 MiB and at most 80,000 records. Confirm and Notfunk SHALL write a larger backup as several files. Each part SHALL keep these two limits, so a restore accepts each part. A record that each part repeats, such as the header of the log, does not count. (Issue #15.)

Tests: `tests/backup-parts.test.mjs` ("notfunk: a backup of 1100 …", "notfunk: more records …", "confirm: a log beyond the …", "confirm: notes beyond …").

#### Scenario: Small and large backup

- **WHEN** the operator saves a backup of a log with 200 lines, and then one with more than 80,000 records
- **THEN** the first one is one file, and the second one has at least two parts

### Requirement: A part says what it belongs to

The name of a part SHALL end with `_teil-<N>-von-<M>.json` (part N of M). In the file, `part` SHALL have the ID of the set, the number of the part and the number of parts. Each part SHALL have the backup format of its tool. An export with one file SHALL NOT have these.

Tests: `tests/backup-parts.test.mjs` ("part files: names, grouping, missing and mixed parts").

#### Scenario: Three parts

- **WHEN** a backup has three parts
- **THEN** the names end with `_teil-1-von-3.json`, `_teil-2-von-3.json` and `_teil-3-von-3.json`, and the three files have the same ID of the set

### Requirement: Limits of a set

A set SHALL have at most 12 parts, 480 MiB and 1,000,000 records. Chunks of long texts count as records. A restore SHALL accept a set that is at a limit and SHALL refuse one above it, before it changes anything.

Tests: `tests/backup-parts.test.mjs` ("a set of parts is refused beyond the total limits (nothing combined)", "the part limits are consistent: a full set of full parts is within the set limits").

#### Scenario: Selection above the limit

- **WHEN** the operator selects parts that have more than 480 MiB together
- **THEN** nothing is restored, and the message names the limit

### Requirement: No backup that cannot be restored

Before the first download, the tool SHALL make sure that the complete set can be restored. If the set is above a limit, or if one record cannot be divided, the tool SHALL refuse the export and SHALL download nothing. It SHALL NOT leave data out and SHALL NOT write only some of the parts. The message SHALL say what the operator can do.

Tests: `tests/backup-parts.test.mjs` ("splitToFit: …", "exports at the real …", "a record that …"); `tests/e2e/confirm.spec.mjs` ("a split export beyond …").

#### Scenario: Backup above the limits

- **WHEN** a backup needs more than 12 parts
- **THEN** the tool downloads no file
- **AND** the message starts with "Zu groß für eine einzige Sicherung" ("too large for a single backup") and says "Das Tool hat nichts heruntergeladen." ("the tool downloaded nothing")
- **AND** the message names another way: single logs in Confirm, the Geschäftsbuch as CSV and a new operation in Notfunk

### Requirement: Long texts are cut and restored exactly

When a backup has parts, the tool SHALL cut a text above 1,048,576 characters into numbered chunks, which can be in different parts. A part can have only chunks. After the restore each text SHALL be the same, character by character.

Tests: `tests/backup-parts.test.mjs` ("confirm: a note, a comment and a …", "notfunk: an imported Inhalt …", "chunks: lone and split …", "chunks: a part may hold only chunks"); `tests/e2e/confirm.spec.mjs` ("a note beyond the per-file …").

#### Scenario: A note of 60 MiB

- **WHEN** an imported line has a note of 60 MiB, also in an earlier version
- **AND** the operator saves a backup and restores it in another browser
- **THEN** the note and its earlier version are the same there

### Requirement: Only a complete set is restored

All parts of a set SHALL be selected together. If a part is missing, is there two times, or names another number of parts, the tool SHALL write nothing. It SHALL then say why in German. A tool SHALL accept only the parts of the same tool.

Tests: `tests/backup-parts.test.mjs` ("part files: names, grouping, missing …"); `tests/e2e/confirm.spec.mjs` ("a split export is imported from all …"); `tests/e2e/notfunk.spec.mjs` ("a backup beyond the import limit is …"). Parts of the other tool: no test.

#### Scenario: One part is missing

- **WHEN** the operator selects the parts 1 and 3 of 3
- **THEN** nothing is stored, and the message names part 2 and says "Bitte alle 3 Teile gemeinsam auswählen. Das Tool hat nichts importiert." ("Please select all 3 parts together. The tool imported nothing.")

### Requirement: Damaged chunks refuse the set

The tool SHALL refuse the complete set with a German message and SHALL write nothing if a chunk has one of these faults:

- it is missing
- it is there two times
- it does not agree with the others
- it belongs to no record
- it was changed

A chunk SHALL fill only the empty place that its record has for it.

Tests: `tests/backup-parts.test.mjs` ("confirm: missing, duplicated, inconsistent and …", "chunks: a tampered kind, path or field is …", "chunks: a chunk may only fill the empty …").

#### Scenario: Changed chunk

- **WHEN** somebody changed a chunk so that it points to another field
- **THEN** the tool refuses the set, and the stored data stays as it was

### Requirement: A set is checked and stored as one backup

The tool SHALL put the parts and the texts together first. Then the tool SHALL check them as it checks a backup in one file. Then the tool SHALL store all in one step.

Tests: `tests/backup-parts.test.mjs` ("confirm: a log beyond the record limit is exported in parts and restored with all ids and revisions"); the storage: [local-storage-recovery](../local-storage-recovery/spec.md).

#### Scenario: A failure during the restore

- **WHEN** the storage fails while the tool stores the set
- **THEN** the tool stores nothing of the set

### Requirement: The operator checks that all files arrived

A browser can block more than one download. The page SHALL say how many downloads it started. The page SHALL ask the operator to make sure that all files arrived and to select all of them together for a restore. It SHALL NOT record the time of a backup or an export.

Tests: `tests/e2e/confirm.spec.mjs` ("a split export is imported from all its parts together, one part alone is refused").

#### Scenario: Three files

- **WHEN** the tool starts the download of 3 parts
- **THEN** the message says "Download von 3 Dateien gestartet" ("download of 3 files started") and "Prüfen Sie, dass alle 3 angekommen sind" ("make sure that all 3 arrived"), and the reminder for a backup stays

### Requirement: The manuals warn about older versions

The manuals of Confirm and Notfunk SHALL say that only a current version of the tool can import parts. The manuals SHALL also say that an older version can read one part as an incomplete backup. The two manuals SHALL use the same words for this.

Tests: `tests/backup-parts.test.mjs` ("manuals: Confirm and Notfunk both warn that an older version can read one part alone").

#### Scenario: Restore a split backup on another device

- **WHEN** an operator reads the backup page of the Notfunk manual before restoring a split backup
- **THEN** it says "nur mit einer aktuellen Version des Werkzeugs: eine ältere Version könnte einen einzelnen Teil als unvollständige Sicherung einspielen." ("only with a current version of the tool: an older version can import one part as an incomplete backup."), the same words as the Confirm manual
