# backup-parts: decisions

## Context

A restore must have a limit, because a browser reads the complete file into the memory. But a backup that the tool wrote must be restorable (#15). A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### Smaller parts than the limit of one file

One file can have 50 MiB and 200,000 records for a restore. A part has at most 40 MiB and 80,000 records. So each set that the export makes is in the limits of a set. 12 × 80,000 records are less than 1,000,000, and 12 × 40 MiB are 480 MiB.

### Refuse, never leave out

If the backup does not fit into a set, the tool refuses it before the first download. Alternative: write as much as possible. Rejected: the operator would have files that look like a backup and are none (code).

### Long texts in chunks

A text can come from an import and be larger than a file. The tool cuts the text, because a single record cannot be divided in another way. The place in its record stays empty until the restore, so a chunk can never replace another value.

### No time of a backup

The browser can block a second download, and the page does not see this. So the operator must check the files, and the tool does not count the backup as done.

## Consequences

- An older version of a tool can read one part as if it were a complete backup, and ignores the chunks. The manuals must warn about this. The manual of Notfunk does not yet warn (conflict 10 of the change `241-baseline-shared`).
- Netlog has no parts. It refuses a backup above the limits and offers a smaller scope.
