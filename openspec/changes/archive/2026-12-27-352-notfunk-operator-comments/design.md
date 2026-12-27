## Context

The Notfunk-Meldebuch has numbered messages only. Issue #352 adds operator comments: lines about the operation itself, without a number. Confirm (#350) and Netlog (#351) have them already, with the shared `tools/shared/js/commententry.js` for the form. Notfunk keeps everything of an operation in the stores `operations`, `messages`, `revisions`, `counters`, `drafts` and `stations`, and a backup is one operation as JSON (format version 1).

## Decisions

### (a) The record

A comment is a record of the `messages` store with `kind: 'comment'` (`COMMENT_KIND` of `commententry.js`, also used by Confirm): `{ id, eventId, kind, ts, text, category, operator, created, updated, deleted }`, plus `editedBy` / `deletedBy` as for a message. It has no `prefix`, `seq`, `number`, `status`, `direction` or `replyTo`. There is no new store and no IndexedDB version.

Alternative: a store `comments` (IndexedDB version 2). Rejected: it needs a migration and a new stable name, the backup and the drafts would need a fourth record list, and an older version of the tool could not open a database of version 2 at all.

### (b) One place splits the kinds

`splitEntries()` in `tools/notfunk/js/model.js` is the only place that separates comments from messages (with `isComment()` of the shared module). `loadOp()` puts its two lists into `state.msgs` and `state.comments`; the backup check and merge, `patchOperation()` (station code lock) and the operation list's message count use it too. Everything that numbers, counts, maps, refers or forwards keeps reading `state.msgs` and has no comment branch. `numbering.js` does not change: `nextSeq()` and `counterAfterImport()` match on `prefix`, and a comment has none. Only `mergeBackup()` must be given the messages alone, because `counterAfterImport()` would otherwise make a counter for the prefix `undefined`.

### (c) Backup version 2 only with a comment

`backupVersion(messages)` gives 2 when a comment is in the backup (also a deleted one), else 1. `toBackupTexts()` decides it once for the whole backup, so every part of a set has the same version: an older version refuses every part and never imports a set in part. `BACKUP_VERSION` (the highest that this version reads) is 2. A file of version 1 with comments is read too: an older version that opened a database with comments writes such a file.

Alternative: always version 2. Rejected: a backup without comments would then be refused by older devices for no reason.

Comments are checked apart from the messages in `checkBackup()`: the number checks (`seqKey()`) would make two comments the same number. A comment with a number, of another operation, or with an ID twice refuses the file; a comment with a bad time, category or no content is left out and listed. `mergeBackup()` merges comments by ID only (no counters, no Bezug); an ID of a message or of another operation is a clash.

### (d) Comments do not lock the station code

The station code can change while the operation has no message. A comment has no number, so it does not count (`patchOperation()` and the Einsatz panel read the messages only).

### (e) The CSV keeps its columns

A comment row uses the 29 columns of the Geschäftsbuch: "Kommentar" in "Art", the category in "Betreff", the text in "Inhalt"; Notfunk-Nr. and the message cells are empty. Thus a spreadsheet template of S6 does not move. Confirm has the extra columns `typ` and `kategorie` instead; Notfunk cannot add columns in the middle, and two columns at the end would be empty for every message.

### (f) The CSV box is not remembered

"mit Operator-Kommentaren" is off each time the page loads. The issue says "off at first"; to remember it would need a new `oe1ebg-notfunk-*` storage name, a stable identifier.

### (g) A comment opens on the route of a message

A comment opens at `#/e/<op>/m/<id>`, the route of a message; `renderDetail()` shows a comment view when the ID is a comment. The view has the Fassungen, "Bearbeiten", "Löschen" and "Wiederherstellen", as a message has, and no reply, forwarding, handover or printout. Edit, delete and restore use `updateMessage()` (compare-and-set, revisions), the draft and its conflict handling use `editBaseOf()` with `entryFields()`. Nothing is copied for comments.

### (h) Refusals next to the cause

A refused "!" says why under the field where it was typed ("Von" or "Funkstelle"); a refused switch says it next to the switch. Both are status messages, brought into view with the smallest scroll; the focus stays. Confirm shows the long text in the status line above the log and a short one under the callsign; Notfunk's form is long and its status line is under it, so the text goes where the operator looks. Funkstelle has a list of stations used before, which opens below the field on focus and would cover the reason; a refusal closes it (`hide()` of the shared `attachCallSearch()`, which also cancels a suggestion still pending from the key).

### (i) A default in a start field is not input

Ausgang puts the own post ("Für Stelle") into Von, a start field of "!". The shared `commentEntry()` counted any text in a start field as input and refused the switch. It now asks the tool through an optional `isTyped(input)` (default: not blank, as before for Confirm and Netlog). Notfunk passes `isTyped()` of `js/form.js`: a field is typed when it is not the default of a fresh form of its direction. `formIsBlank()` (Esc) stays as it is: the spec says an Ausgang with only the own post still asks before it is discarded.

## Older versions

The last published release is v0.9.0; v0.10.0 is tagged. Both were tested on the same origin (the same IndexedDB) as a staged copy of this change, with an operation that holds two messages and two comments (Chromium, service workers off, the HTTP cache cleared between the versions; the v0.10.0 copy is the tagged source with the data of this build). Both versions did the same:

- The list of operations counts the comments as messages ("4 Meldungen" for two messages and two comments).
- The book of that operation stays empty: rendering it throws (`TypeError: Cannot read properties of undefined (reading 'some')`). The form works: it shows "→ A1-003", and a new message is saved as A1-003. So an older version on a device with comments cannot show that book.
- Its backup ("Sichern (JSON)") is version 1 and has the comments as they are. The new version restores this file in full: "3 Meldungen neu, 0 aktualisiert · 2 Kommentare neu, 0 aktualisiert", the book with both bands, "→ A1-004".
- It refuses a version 2 file as a whole: "Nicht importiert: „…json“: Sicherung stammt von einer neueren Version des Werkzeugs."
- Back in the new version, the database that the older version wrote in shows the whole book (three messages, two comments, no gap, "→ A1-004").

No data is lost in either direction. The risk is the empty book on a device with an older version, therefore the manual says to update all devices before an exercise.

## Consequences

- Before an exercise, all devices must have the same version: an older version refuses a backup with comments. The manual says so.
- A new reader of the `messages` store must go through `splitEntries()` (or `isComment()`), or it reads comments as messages. `tools/notfunk/README.md` says so.
