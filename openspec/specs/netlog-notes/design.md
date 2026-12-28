# netlog-notes: decisions

## Context

Issue #68 is the first specification of Netlog. It asks for a station-centred note editor that the operator uses while listening to a live net. The editor has one item for each observation, Enter commits, nothing jumps while the tool saves, and unfinished text survives every switch and reload. Issue #208 added `@CALLSIGN` mentions. Several rules changed after the MVP at the request of the owner. The commit messages and `tools/netlog/README.md` record them.

## Decisions

### One set of note records for every view

Live Notes, the Continuous Log, My Turn, the mention list and the search show the same note and item records. An edit in one view is an edit in all of them. Alternative: a copy for each view, or a copy in a summary. Rejected by #68: "Views must never maintain duplicate copies of an observation or prepared reply". A copy can disagree with its source, and the operator would not know which one is true.

### Enter saves and the composer stays

Enter saves the note and the field becomes empty at once, so the operator can type the next note while the first one saves. Saving moves no focus. #68 asked that Enter "creates/focuses the next adjacent item". The tool keeps one composer at the end of the current round instead, which is the next adjacent place. Editing a saved note and pressing Enter goes back to the composer, not to the next note. The README gives no reason for this. The reason worked out here is that after a correction the operator nearly always continues with a new observation.

### A note keeps its place: one sequence number

Notes and speaking turns share one sequence number for each session. The number is the tie-breaker for equal or missing times and never changes with an edit or a move (#68: "editing text must not reorder it"). A deleted record keeps its number, so a restore puts it back at its old place. Alternative: sort by time. Rejected: times can be equal, unknown or estimated, and #68 says "never invent precision".

### Each note has its id before the save

The composer gives each new note its id before the save. A save that runs again with the same id returns the stored note. So a retry after a lost answer never doubles a note. Notfunk uses the same idea for its message numbers.

### A save removes its draft in the same transaction

The transaction that stores the note or reply also deletes the draft of the editor. Otherwise a reload after the save could show the saved text again as unsaved input (comment in `tools/netlog/js/ops.js`). Drafts are not undo steps and have no revisions: a draft is not a saved record.

### An emptied note is not saved

A note that the operator empties is not saved, and its stored text comes back. Only "×" deletes. The README states the rule but gives no reason. The reason worked out here: select-all and Delete by accident must not lose an observation without a trace. Deletion has its own button and undo step.

### Opening a station keeps navigation mode

Opening a station leaves the focus on its roster row. `i` or a click enters the field, and `n` opens a station and enters it at once. This changed after the MVP (commit "navigation-mode live view"). The README gives no reason. The reason worked out here is that during a net the operator often switches stations and sets status with single keys. Single keys only work outside a text field.

### Typing a note puts its station on air

A note means that the station speaks now. So the first character typed records one speaking turn, and the operator needs no extra key. My own station, the station already on air, and stations that are paused, monitoring or checked out are not put on air. For the same reason the note field of a skipped station is disabled until it is active again (commit "navigation-mode live view").

### Mentions are looked up, never stored

The tool finds a mention by its base callsign when it shows the note. Nothing is stored for it, and the list "Mentioned in other notes" refers to the notes and copies nothing (README). So a mention links as soon as the station checks in, and a correction of a callsign needs no update of notes. The exports and the search keep the text as typed. A mention needs `@`, a letter and a digit, so `@everyone`, mail addresses and plain callsigns stay text. The pattern uses a prefix group instead of a lookbehind because Safari 15.4 has no lookbehind (comment in `tools/netlog/js/model.js`).

### One response item for each note; tasks are separate

#68 asks that reflagging or reopening never creates a duplicate reminder, and that completing a task never completes the response. So each note has at most one response item and at most one task item. Unflagging only sets the item inactive and keeps the reply, and flagging again reuses it. Responses and tasks are separate records with separate states.

### Moved notes take their items with them

Responses and tasks refer to their note only, so they follow a moved note without a change. A note keeps its speaking turn only when that turn has the new station and round. A turn of another station would be false history.

### Back keeps a stack of origins

Each jump keeps its origin (session, view, station, open rounds, scroll, focus with selection). The focus is described by ids and keys, not by DOM nodes, because the lists are built again. The stack keeps 40 origins. Back first keeps typed text. The README gives no reason for 40.

### The number of open rounds is a preference without a control

#68 asks that the number of open rounds is configurable. The tool reads `oe1ebg-netlog-expanded` (default 2) but has no control that sets it. The README gives no reason. This is an open point for the owner.

### An operator comment is a note record without a station

#351 asks for lines for the net itself, without a schema change. A comment is a record of the notes store with `participantId: null` and no contribution. One predicate, `isCommentNote()` in `tools/netlog/js/model.js`, decides it. Every reader that counts, groups or opens notes asks it. The ops keep the rule: a comment never gets a station, a response or a task, and a note never loses its station. A `kind` field as in Confirm was rejected: it could disagree with the station. Details: `openspec/changes/archive/2026-12-26-351-netlog-operator-comments/design.md`.

## Consequences

- A view that shows notes must read the shared records, and a new view must not keep its own copy.
- A change of the order of notes must keep the sequence number. A new sort key would break the place of notes after a correction.
- The tests of the Continuous Log and of My Turn also test the note records of Live Notes.
- Until a control exists, only a person who edits the browser storage can change the number of open rounds.
- A new reader of the notes store must ask `isCommentNote()`: otherwise it counts a comment as a note or shows it under a station "?".
