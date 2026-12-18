## Why

Erasure is the way to remove personal data (a callsign, a name, a QTH) from the device for good. The baseline of change 244 (issue #304) found two gaps, and both were reproduced:

- Conflict 26: after a station profile is erased, the undo histories of sessions still hold its data, for example an earlier name of the profile.
- Conflict 27: after a session is erased, copies of its records stay in the undo history of another session, when a follow-up of the erased session was carried forward or closed from that other session.

The data is then still stored, and an undo or a redo can bring it back. Issue #317 (a member of #304).

## What Changes

- **Visible change:** erasing a session or a station profile also empties each undo history (of another session, or of the series edits) that has a step with a copy of the erased data. ↺ and ↻ of such a session have nothing to apply afterwards. Histories without such a step stay.
- For a profile, a copy is the profile, a station that was linked to it, or a station image that carries the link. A redo must not restore a link to an erased profile: a backup with such a link is refused as damaged.
- The confirmations of both erasures say this (German and English).
- The stored format, the backup format and the stable names do not change. Each erasure stays one transaction.

Fixes #317. Refs #304.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-saving`: "Erasure ends the history" also covers the histories of other sessions.
- `netlog-stations`: "Erasing a session" and "Erasing a station profile" (the undo-history clause and the new confirmation texts).

## Impact

- Tool: Netlog.
- Files: `tools/netlog/js/ops.js` (`clearUndoHolding`, `recKey`, `eraseSession`, `eraseProfile`), `tools/netlog/js/lang-de.js`, `tools/netlog/js/lang-en.js`, `tools/netlog/README.md`, `tests/netlog-backup.test.mjs`.
- No change to stored formats or the backup format.

Out of scope: the erasure of a station (it already empties the history of its own session; a copy in another session's history, through "same station" or a follow-up, is a separate gap for a follow-up issue); the `from` copy (date, net, callsign) in a carried follow-up of another session, which is a record of that session; conflicts 28 and 29 of change 244; backups exported before the erasure.
