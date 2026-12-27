# confirm-persistence: decisions

## Context

There is no server and no second copy. The browser can clear its storage, a tab can crash, and the browser does not tell a page if a download has finished.

## Decisions

### Three words with a fixed meaning

The tool uses "gespeichert" (saved) only after the commit. A draft is a copy that can be lost (another tab, cleared data, full storage) and the tool never calls it saved. "Sicherung" (backup) means that a download was *started*, because the browser does not report more. So no text says that a backup is kept or safe. The manual says the same. Backups are plain JSON, and the versions in them are no proof against a change of the file.

### A restore makes copies

If an id exists already, the whole log comes in as a copy with new ids. Alternatives: replace the stored log, or merge the lines. Both rejected: a replace destroys newer lines, and a merge mixes two states that nobody can separate later. The cost is a second log that the operator deletes. (The alternatives are worked out from the code. The README gives only the rule "nothing is overwritten".)

### All or nothing, and the check first

The tool checks a file completely before the first write, and writes all its logs in one transaction. Half a restore looks like a complete one. (This is worked out from the code.)

### A backup that cannot be restored is refused before the download

An export above the limits of a restore has parts. If the set is too large for a restore, the export refuses it before it downloads anything. Alternative: write what is possible. Rejected: the rule of the repository is "never omit data or produce a partial set" (root `AGENTS.md`; [backup-parts](../backup-parts/spec.md)).

### One tab writes

Two tabs with the same log would overwrite the changes of each other. The second tab is read-only and can take over, so an operator who lost the first window can go on. (This is worked out from the code.)

### Parts and "Alles sichern" are no export of the log

The reminder stops only when the log itself is in one file. The tool does not know if all parts arrived.

## Consequences

- New texts about saving need one of the three words.
- A new limit needs a way to restore data that the tool accepted before.
