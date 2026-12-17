## Why

After a change to a series, "Alles sichern (JSON)" ("Back up all (JSON)") writes a file that Netlog refuses to restore: "beschädigt oder unvollständig (revisions: … without its session)". The operator thinks there is a backup, but it cannot be used. The baseline (change 302) recorded this as the scenario "A revision of a series edit". Issue #303.

A series has no session. When the operator edits a series, Netlog keeps the earlier version as a revision and the undo step with an empty session (`eventId` `''`). The check before the restore lets only the undo steps through, not the revisions. The plan of the restore does not restore the revisions at all.

## What Changes

- **Visible change:** a full backup made after a series edit restores. The series, its earlier versions and its undo steps come back.
- The check before any write lets through the revisions of a series edit only when they name a series of the file. All other records still need a session of the file.
- The earlier versions of a series come with the series. For a copy "(import)" they belong to the copy and get new ids. The undo steps of a copied series do not come in (as before).
- The stored format and the backup format do not change, so backups that operators already have also restore.

Fixes #303.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-backup`: "The file is checked before any write" (the scenario "A revision of a series edit" becomes a successful restore; new scenario "A record of a session not in the file"); new: "The history of a series in a restore".

## Impact

- Tool: Netlog.
- Files: `tools/netlog/js/backup.js` (`isSeriesHistory`, `checkBackup()`, `planImport()`), `tools/netlog/README.md`, `tests/netlog-backup.test.mjs`.
- No change to stored formats or the backup format.

Out of scope: series history in a series or session backup (these backups do not hold it, and they restore); the writer in `ops.js`; a new "(import)" copy each time an old file is restored over a renamed series (current behaviour); the other Netlog conflicts of the review of #302 (issue #304).
