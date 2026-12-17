## MODIFIED Requirements

### Requirement: The file is checked before any write

Before it writes, Netlog SHALL check format and version, a schema not newer than its own, known stores, ids (once in a store, plain characters), that each session record belongs to a session of the file, and that each reference points into the file. If a check fails, it SHALL refuse the whole file with the reason. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("rejected before any write: …", "series edits: …"); `tests/e2e/netlog.spec.mjs` ("backup: …").

#### Scenario: Texts

- **WHEN** a check fails
- **THEN** Netlog says one of these and changes nothing:

| Reason | German | English |
| --- | --- | --- |
| no JSON | Nicht importiert: das ist keine JSON-Datei. Nichts wurde geändert. | Not imported: this is not a JSON file. Nothing was changed. |
| other format | Nicht importiert: das ist keine Netlog-Sicherung. Nichts wurde geändert. | Not imported: this is no Netlog backup. Nothing was changed. |
| other version | Nicht importiert: das Sicherungsformat 2 kennt diese Netlog-Version nicht. Nichts wurde geändert. | Not imported: backup format version 2 is not supported by this version of Netlog. Nothing was changed. |
| newer schema | Nicht importiert: die Sicherung stammt von einem neueren Netlog (Schema 2). Bitte zuerst Netlog aktualisieren. Nichts wurde geändert. | Not imported: the backup comes from a newer Netlog (schema 2). Update Netlog first. Nothing was changed. |
| damaged | Nicht importiert: die Sicherung ist beschädigt oder unvollständig (…). Nichts wurde geändert. | Not imported: the backup is damaged or incomplete (…). Nothing was changed. |

#### Scenario: A revision of a series edit

- **WHEN** the operator edited a series, backs up all and restores this file into an empty Netlog
- **THEN** the restore succeeds, and the series, its earlier versions and its undo steps are back

#### Scenario: A record of a session not in the file

- **WHEN** a note in the file names a session that is not in the file
- **THEN** Netlog refuses the file as damaged and changes nothing

## ADDED Requirements

### Requirement: The history of a series in a restore

The undo steps and earlier versions (revisions) of a series edit belong to no session. Before any write, Netlog SHALL refuse such a revision whose series is not in the file. The earlier versions SHALL come in with their series, for a copy as records of the copy. The undo steps SHALL come in only when the series is stored unchanged. (Issue #303.)

Tests: `tests/netlog-backup.test.mjs` ("series edits: a full backup restores with the series history", "rejected before any write: …").

#### Scenario: A revision of a series not in the file

- **WHEN** a revision in the file has no session and names a series that is not in the file
- **THEN** Netlog refuses the file as damaged and changes nothing

#### Scenario: The series was renamed here, with its history

- **WHEN** the series "Net" was edited, backed up with all, renamed here, and the operator restores the backup
- **THEN** "Net (import)" holds the earlier versions of the file, the local series keeps its own, and no undo step of the file comes in
