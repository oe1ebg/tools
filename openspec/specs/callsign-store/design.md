# callsign-store: decisions

## Context

An operator has own lists: members of a club, stations of earlier nets, published lists (#81). The bundle has only the Austrian list. The reasons come from `tools/shared/README.md`; a reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### One store for all tools

The operator imports a list one time. Alternative: a list in each tool. Rejected: three copies would become different (code).

### The lists stay separate

Each entry keeps its list, so a list can be switched off, replaced or deleted without an effect on the others, and the tool can say where a name comes from. Alternative: one merged table. Rejected: an import could not be undone.

### One earlier version

A replacement keeps the version before for an undo. Older versions are erased, because the operator can import the file again.

A new version after an undo gets a new number, so it never mixes with the version that was undone (#301). The rule has one owner for callsign and place lists, `tools/shared/js/generations.js`.

### No backup of the lists

The backups of the tools do not have the lists, and the dialog says so. A separate backup for all tools can come later, but never a copy in the backup of each tool. QSOs from Wavelog (#82) are never in a backup.

### Only the Austrian list is official

The warning for an unknown callsign helps against typing errors. A name in an own list does not make a callsign correct.

## Consequences

- On a new device, the operator must have the original files.
- There is no specification of the format of PoLo. The rules follow its documentation and the published file of Hams of Note.
