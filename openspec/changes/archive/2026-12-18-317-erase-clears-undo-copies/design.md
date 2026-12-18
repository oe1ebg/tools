## Context

Netlog keeps an undo history for each session, and one with the empty key `''` for series edits. A step holds images of records: `before` and `after`, and after an undo `redoValues` and `redoExpect`. Undo always applies the latest step (redo the oldest undone one). It checks that each record still has the `updated` stamp that the step expects, else it refuses. After an undo, it moves the new stamps to the next step in the chain.

Some steps of a session hold records of another session or a profile: carrying a follow-up forward or closing it from the station history, "same station", saving a profile. The erasure of a session or a profile removed the records, but not these copies (conflicts 26 and 27 of change 244).

## Decision

An erasure of a session or of a station profile empties every undo history that has at least one step with a copy of the erased data. It does not remove single steps. Histories without such a step stay unchanged. All histories are scanned, also the `''` history of series edits. The scan is one shared rule in `ops.js`; each erasure says what its data is:

- A session: each record it owns (by store and id) and the session record.
- A profile: the profile record; each station that was linked to it (the erasure changes its stamp); each station image that carries the link (`profileId`).

The confirmations of both erasures say that such histories are cleared.

## Alternatives

- **Remove only the steps with a copy.** Rejected. A step removed from the middle leaves stale stamps in the steps before it for each record that both touched. Undo takes the latest step first, so the first refusal blocks the rest of the history: it looks usable but refuses. This is also a different rule from the erasure of a station, which empties the history.
- **For a profile, match only the profile record.** Rejected. A kept redo step of "same station" restores a link to the erased profile, and a backup with that link is refused as damaged. Steps with a station that the erasure unlinked refuse with an undo conflict anyway.

## Consequences

- After erasing a profile, the sessions where a linked station appears in a step lose their undo history. Most of those steps would refuse after the unlink anyway.
- After erasing a session, a session that carried forward or closed one of its follow-ups loses its undo history.
- A new change in such a session starts a new history. Undo and redo work as before.
