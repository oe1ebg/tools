## Context

Issue #351 asks for operator comments in Netlog: lines for the net itself, not for a station. Confirm has operator comments since issue #350, with a `kind: 'comment'` field on its entries and the shared entry controller `tools/shared/js/commententry.js`. Netlog stores notes in the `notes` store; every note has a station (`participantId`), a round and an optional speaking turn (`contributionId`). The issue sets the record shape: a note with `participantId: null` and no contribution, no schema change.

## Decisions

### One predicate decides "this note is a comment"

`isCommentNote(n)` in `tools/netlog/js/model.js` (`participantId == null`) is the only test. Every reader that counts, groups or opens notes asks it: My Turn (`roundSummary`), mentions, the Continuous Log and its counts, the deleted list, the move dialog, the log PDF, the notes CSV, the printed report, the search, the series card, the session statistics, and the ops that would give a comment a station, a response or a task.

Alternatives: a `kind: 'comment'` field as in Confirm. Rejected: the issue sets the shape, and a second field could disagree with `participantId` (a comment with a station, a note without one). The shared `isComment()` stays Confirm's; Netlog has no reader of it.

### A comment never becomes a note, and a note never becomes a comment

- The ops enforce it, not the UI: `createNote` with no station writes no contribution and ignores "flagged"; the response and task toggles write nothing for a comment; `moveNotes` keeps a comment without a station and never removes the station of a note.
- The move dialog hides "Zur Station" ("To station") when only comments are selected, and says that comments go to the round only.
- A "!" added to a saved note changes nothing (the issue). The "!" is only read when a new note is saved.

### Comments have their own search field

A comment does not match the field "Notizen" ("notes"), because a comment is never a note. The field "Operator-Kommentare" ("operator comments") finds them; "alles" ("everything") too. "Nur diese Station" ("only this station") leaves them out: a comment has no station, as a round topic has none.

### After a comment from a form, the form goes back to the check-in

The frequent task in the check-in box and in the add line is the next check-in. So a saved comment changes the form back to the check-in and puts the focus in the callsign.

### The comment forms keep a draft

The text of a comment form is a draft with the key `comment:checkin` or `comment:control` of the session, like the new-note field (`new:<station>`). When the session opens with such a draft, the form opens as a comment with its text. The draft key refers to no record; a backup import keeps it unchanged.

### What still counts comments

The backup chip ("n Notizen ungesichert" / "n notes not backed up") counts the changed records of the notes store, comments too: it counts what a backup would save, and to leave comments out would hide data at risk. The net span of the roster data (the times of all notes) includes comments; that is the time of the net.

## Consequences

- No migration and no new store. An older Netlog version that imports a backup with comments shows them with the station "?"; nothing is lost.
- The notes CSV has 11 columns. A spreadsheet that reads columns by position up to "Aufgabe nach der Runde" ("After-net task") is not affected; the new column is last.
