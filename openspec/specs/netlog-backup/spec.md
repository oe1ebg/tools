# netlog-backup Specification

## Purpose

The JSON backup of Netlog and its restore. The notes of a net are only in this browser. A backup moves them to another device or into the single file, and brings them back after a loss. A restore must never overwrite a log that is stored, and must never write half a file.

Scope: Netlog. The names of the format and of the stores are in [local-storage-recovery](../local-storage-recovery/spec.md), "Names that never change". The callsign lists are in no backup, see [callsign-store](../callsign-store/spec.md). The details of the format are in `tools/netlog/README.md`, "Backup". Saving is in [netlog-saving](../netlog-saving/spec.md), the series cards in [netlog-sessions](../netlog-sessions/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Where the operator backs up and restores

"Sicherung und Daten" ("Backup and data") SHALL have "Alles sichern (JSON)" ("Back up all (JSON)") and "Wiederherstellen…" ("Restore…"). Each session row SHALL have "Sichern (JSON)" ("Back up (JSON)"). Each series card SHALL have "Sichern (JSON)" and "Wiederherstellen…". (Issues #68, #108.)

Tests: `tests/e2e/netlog.spec.mjs` ("backup: export, erase everything…", "series cards: …"). The button of a session row: no test.

#### Scenario: Back up one series

- **WHEN** the operator presses "Back up (JSON)" on the card of the series "Evening net"
- **THEN** Netlog downloads a file `<today>_Evening-net_series_backup.json` (German: `…_serie_sicherung.json`)

### Requirement: The format of a backup

A backup SHALL be one JSON file with `format` `oe1ebg-netlog-backup`, `version` 1 and the `schema` version of the database. The file SHALL also have the time of the export in UTC, the scope, and the records of each store. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("round trip: everything comes back exactly, the backup checks clean").

#### Scenario: Back up all

- **WHEN** the operator presses "Back up all (JSON)" on 2026-06-03
- **THEN** the file is `2026-06-03_netlog_backup.json` and has `"format": "oe1ebg-netlog-backup"`, `"version": 1` and `"scope": "all"`

### Requirement: What a backup holds

A backup SHALL hold all data, one series with all its sessions, or one session. A series or session backup SHALL also hold its series and the station profiles that its stations use. Deleted (soft) records SHALL be in it. The leases, the times of backup downloads and the callsign lists SHALL NOT be in it. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("one session: with its series…", "series backup: …", "response state and order, …").

#### Scenario: A deleted session in a series

- **WHEN** the operator backs up a series that has a deleted session
- **THEN** the file has the deleted session, and a restore keeps it deleted and restorable

### Requirement: A backup is the committed state

Netlog SHALL save pending input first and SHALL then read all records for a backup in one transaction. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("round trip: everything comes back exactly…"). Pending input before the backup: no test.

#### Scenario: A note is half typed

- **WHEN** the operator presses "Back up all (JSON)" while the draft of a note is not written yet
- **THEN** the draft is written first and is in the file

### Requirement: Limits of an export

Netlog SHALL refuse an export before any download when the file would be larger than 50 MB (52,428,800 bytes in UTF-8) or have more than 200,000 records. The message SHALL say to back up single sessions. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("size limits at export: below and above refuse nothing / everything; UTF-8 bytes counted"). The message: no test.

#### Scenario: Too many records

- **WHEN** "Back up all (JSON)" would give 200,001 records
- **THEN** Netlog downloads nothing and says "Nicht gesichert: die Sicherung hätte mehr als 200.000 Einträge und ließe sich nicht in einem Stück wiederherstellen. Bitte einzelne Sitzungen sichern."

### Requirement: Limits of an import

Netlog SHALL refuse a file larger than 50 MB (52,428,800 bytes) before it reads it, and a file with more than 200,000 records before it writes. Each refusal SHALL say "Nichts wurde geändert." ("Nothing was changed."). (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("rejected before any write: …"). The size of the file: no test.

#### Scenario: A file of 60 MB

- **WHEN** the operator restores a file of 60 MB
- **THEN** Netlog says "Nicht importiert: die Datei ist größer als 50 MB. Nichts wurde geändert." ("Not imported: the file is larger than 50 MB. Nothing was changed.")

### Requirement: The file is checked before any write

Before it writes, Netlog SHALL check format and version, a schema not newer than its own, known stores and ids (once in a store, plain characters). Before it writes, it SHALL check that each session record belongs to a session of the file and that each reference points into the file. If a check fails, it SHALL refuse the whole file with the reason. (Issue #68.)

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

### Requirement: Backups of other tools are refused

Netlog SHALL refuse a backup of Confirm or Notfunk as "keine Netlog-Sicherung" ("no Netlog backup") and SHALL change nothing. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("rejected before any write: …").

#### Scenario: A Confirm backup

- **WHEN** the operator restores a file with `"format": "oe1ebg-confirm-backup"`
- **THEN** Netlog says "Not imported: this is no Netlog backup. Nothing was changed."

### Requirement: A restore is one transaction

Netlog SHALL write a restore in one transaction, planned against the records stored at that time. When a write fails, nothing SHALL change, and Netlog SHALL say "Import fehlgeschlagen; nichts wurde geändert." ("Import failed; nothing was changed."). (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("an import that fails midway leaves storage unchanged").

#### Scenario: The storage is full during a restore

- **WHEN** the storage refuses a note in the middle of a restore
- **THEN** no record of the file is stored

### Requirement: A restore never overwrites

A restore SHALL NOT overwrite a stored record. A session that is not stored SHALL come in as it is. The restore SHALL skip the same session in the same state and SHALL add its records that are not stored here. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("importing the same backup again changes nothing…"); `tests/e2e/netlog.spec.mjs` ("backup: export, erase everything, import back; the same file again changes nothing…").

#### Scenario: The same file twice

- **WHEN** the operator restores the same backup a second time
- **THEN** Netlog says "… 1 already here unchanged …", and there is still one session

### Requirement: A different session comes in as a copy

When a stored session or one of its records has an id of the file and differs, the session of the file SHALL come in as a copy "<name> (Import)" ("<name> (import)"). The copy and all its records SHALL get new ids, and each reference SHALL change to them. Its undo history SHALL NOT come in. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("importing the same backup again …"); `tests/netlog-history.test.mjs` ("backup: …").

#### Scenario: The local session was changed

- **WHEN** the operator changed a note after the backup and restores the backup
- **THEN** the changed session stays, and a second session "(import)" has the old text

### Requirement: Series and profiles in a restore

A series or station profile that is not stored SHALL come in. The restore SHALL skip one that is stored with the same content. One with the same id and other content SHALL come in as a copy with a new id. The sessions of the file SHALL refer to the copy. A copied series SHALL get " (Import)" (" (import)") after its name. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("series and profiles: identical skipped, different imported as copies").

#### Scenario: The series was renamed here

- **WHEN** the series "Net" was renamed here and the operator restores an old backup of it
- **THEN** a series "Net (import)" comes in, and the session of the file is in it

### Requirement: The report of a restore

After a restore, Netlog SHALL say how many sessions came in and how many of them as copies. Netlog SHALL also say how many series and profiles came in, and how many were already here unchanged. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("backup: export, erase everything, import back…").

#### Scenario: A restore after erasure

- **WHEN** the operator erases all data and restores a backup with one session without a series
- **THEN** Netlog says "Importiert: 1 Sitzungen (0 als Kopie, weil es hier schon eine Sitzung mit derselben Kennung gibt), 0 Serien, 0 Profile; 0 unverändert schon vorhanden. Nichts Gespeichertes wurde überschrieben."

### Requirement: The restore of a series card

"Wiederherstellen…" on a series card SHALL accept only a backup of this series with the scope `series`, where each session belongs to the series. Netlog SHALL refuse any other file before any write, with the message on the card. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("series cards: collapsed with a summary, remembered; back up and restore one series").

#### Scenario: The backup of another series

- **WHEN** the operator restores the backup of "Evening net" on the card of "Workshop net"
- **THEN** the card says "Diese Datei ist keine Sicherung dieser Serie (andere Dateien über „Wiederherstellen…“ unter „Sicherung und Daten“). Nichts wurde geändert."

### Requirement: A started download is not proof

After a backup download starts, Netlog SHALL say that the browser does not tell whether the file arrived, and that the operator must check it. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("backup: export, erase everything, import back…").

#### Scenario: Back up all

- **WHEN** the download of a backup starts
- **THEN** Netlog says "Download der Sicherung (JSON) gestartet: <file>. Ob die Datei angekommen ist, meldet der Browser nicht; bitte prüfen, bevor du dich darauf verlässt."

### Requirement: The backup chip

The status panel SHALL show, for the open session, when its last backup download started and how many notes changed since. The chip SHALL never be green. A click SHALL download a backup of the session. The time of the download SHALL be a record of its own that does not change the session or its undo history. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("my own callsign: changed in Net Control, marked "me" in the lists; the backup chip").

#### Scenario: Texts

- **WHEN** the open session has notes
- **THEN** the chip shows one of:

| State | German | English |
| --- | --- | --- |
| no backup yet | Noch keine Sicherung · 1 Notiz | no backup yet · 1 note |
| nothing changed since | Sicherung gestartet 19:42 UTC · nichts ungesichert | backup started 19:42 UTC · nothing new since |
| notes changed since | Sicherung gestartet 19:42 UTC · 2 Notizen ungesichert | backup started 19:42 UTC · 2 notes not in it |

#### Scenario: Notes not in the backup

- **WHEN** a note changed after the last backup download, and nothing else in the status panel needs a look
- **THEN** the status chip says "⚠ Sicherung" ("⚠ backup")

### Requirement: The history of a series in a restore

The undo steps and earlier versions (revisions) of a series edit belong to no session. Before any write, Netlog SHALL refuse such a revision whose series is not in the file. The earlier versions SHALL come in with their series, for a copy as records of the copy. The undo steps SHALL come in only when the series is stored unchanged. (Issue #303.)

Tests: `tests/netlog-backup.test.mjs` ("series edits: a full backup restores with the series history", "rejected before any write: …").

#### Scenario: A revision of a series not in the file

- **WHEN** a revision in the file has no session and names a series that is not in the file
- **THEN** Netlog refuses the file as damaged and changes nothing

#### Scenario: The series was renamed here, with its history

- **WHEN** the series "Net" was edited, backed up with all, renamed here, and the operator restores the backup
- **THEN** "Net (import)" holds the earlier versions of the file and the local series keeps its own
