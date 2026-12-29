## MODIFIED Requirements

### Requirement: A restore is one transaction

Netlog SHALL write a restore in one transaction, planned against the records stored at that time. When a write fails, nothing SHALL change, and Netlog SHALL say "Import fehlgeschlagen. Nichts wurde geändert." ("Import failed. Nothing was changed."). (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("an import that fails midway leaves storage unchanged").

#### Scenario: The storage is full during a restore

- **WHEN** the storage refuses a note in the middle of a restore
- **THEN** no record of the file is stored

### Requirement: A started download is not proof

After a backup download starts, Netlog SHALL say that the browser does not tell whether the file arrived, and that the operator must check it. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("backup: export, erase everything, import back…").

#### Scenario: Back up all

- **WHEN** the download of a backup starts
- **THEN** Netlog says "Download der Sicherung (JSON) gestartet: <file>. Ob die Datei angekommen ist, meldet der Browser nicht. Bitte prüfen, bevor du dich darauf verlässt."
