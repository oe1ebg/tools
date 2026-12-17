## 1. Netlog

- [x] 1.1 `isSeriesHistory` in `js/backup.js`, the one rule for records without a session
- [x] 1.2 `checkBackup()`: series revisions must name a series of the file; every other record needs a session of the file
- [x] 1.3 `planImport()`: series revisions come with their series (onto the copy for a copy); undo steps through the same predicate
- [x] 1.4 `README.md`, "Backup"

## 2. Tests

- [x] 2.1 "A revision of a series edit" and "The series was renamed here, with its history" (`tests/netlog-backup.test.mjs`, "series edits: a full backup restores with the series history")
- [x] 2.2 "A record of a session not in the file" and "A revision of a series not in the file" (`tests/netlog-backup.test.mjs`, "rejected before any write: …")

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just spec-validate`, then archive the change
