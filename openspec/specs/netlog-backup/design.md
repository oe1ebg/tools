# netlog-backup: decisions

## Context

The notes of a net are only in this browser. Issue #68 makes a JSON export and restore part of the MVP. The export has the schema version, all records and their history. Netlog checks the file before any write and applies it atomically, with copies on id clashes and never a silent overwrite. The exporter never makes a backup that cannot be restored. The rules here are what the code does today (`tools/netlog/js/backup.js`, `ops.js` `importBackup()` / `readAll()`, `dataui.js`, `sessions.js`, `app.js`).

## Decisions

### One format, three scopes

A backup is everything, one series with all its sessions, or one session (`scope`). A series or session backup carries its series and the profiles that its stations use, so it restores alone. The import does not depend on the scope: an older Netlog reads a series backup like any other (comment in `backup.js`). Only the restore on a series card checks the scope, so a file cannot go into the wrong series.

### Deleted records in, leases out

Soft-deleted records are in the backup, so they stay restorable after a move. The leases and the times of backup downloads (`meta`) are not data of the net and are left out. The callsign lists are a store of all tools and are not part of any backup ([callsign-store](../callsign-store/spec.md)).

### Limits: 50 MB and 200,000 records

A larger backup "would not restore in every supported browser in one go" (comment in `backup.js`). So Netlog refuses the export before the download, with the advice to back up single sessions. The import refuses the same sizes before it reads or writes. 50 MB is 50 × 1,048,576 bytes, and the messages say MB, like [backup-parts](../backup-parts/spec.md). The README gives no reason for the exact numbers.

### Check everything first, write in one transaction

All checks run before any write, and the restore is one transaction planned against what is stored at that moment. #68: "Validate before writing and import the entire supported backup atomically … no partial changes."

### Never overwrite: skip or copy

The restore never overwrites a stored session. The restore skips the same state (it adds the records missing here). Any difference makes the file's session a copy "(import)" with new ids and every reference remapped. #68: "On ID collisions import copies with all internal references remapped; never silently overwrite local logs." Alternative: ask the operator which side wins. Rejected: no reason given. A copy keeps both sides without a decision under time pressure. The restore drops the undo history of a copy, because it describes the states of the old ids.

### Series history has no session

A series edit is not part of a session, so its undo steps and the revisions of the series carry an empty `eventId` (`ops.js` `writer().put()`, `pushUndo()`). The writer stays as it is: the stored format does not change, so files already written restore too (issue #303). The import knows the rule in one place, `isSeriesHistory()` in `backup.js`, which both the check and the import plan read. A series revision must name a series of the file. For a copied series, the import copies its revisions with new ids, like the revisions of a copied session. The import drops the undo steps of a copied series, like the undo history of a copy. Alternative: a sentinel session id or a store of its own for series history. Rejected: it changes the stored and the backup format, and the files that operators already have would still need the import fix.

### A started download is not proof

The browser does not say whether a download arrived. So the message says to check the file, and the backup chip is never green. #68: "Download initiation is not proof a backup was retained."

### The time of a backup is a record of its own

The backup chip reads a `meta` record `backup:<session id>`. So a backup never changes the session or its undo history (comment in `ops.js`).

### Confirm and Notfunk backups are refused

They are other formats, and #68 keeps them separate "unless an explicit converter is added later".

## Consequences

- A backup is plaintext. The page says so, and an erasure does not touch files exported before.
- The import of a file larger than 50 MB has no test. Only the export limit and the record limit have tests.
- The chip counts notes whose `updated` time is after the download start, also deleted ones.
