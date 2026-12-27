## Why

Netlog has no line for the net itself, for example "Relais ausgefallen" (repeater is down) or "Netz pausiert" (net paused). The operator must write such a line as a note of a station that did not say it. Then the line counts as a note of that station, it is in the station's notes and in My Turn, and the exports put it under the wrong callsign. Issue #351.

## What Changes

- An operator comment is a record in the notes store with no station (`participantId: null`) and no speaking turn. There is no schema change and no change of the backup format; `checkBackup()` accepts these records already.
- The check-in box and the add line of Net Control get the switch "Check-in | Kommentar" ("Check-in | Comment"). "!" as the first character of the callsign also changes the form to a comment and keeps the text after it. Other typed input is never hidden: the tool refuses the change and says why. Backspace in an empty comment goes back. A comment text is a draft until it is saved. This uses the shared `tools/shared/js/commententry.js` without a change.
- In the new-note field of a station, a text that starts with "!" is saved as a comment on the net. While the "!" is there, a line under the field says so and is announced, "Als Frage speichern" ("Save as question") is disabled, and typing does not put the station on air.
- The Continuous Log and its PDF show a comment at its place in time, marked "Kommentar" ("Comment") in text, without response or task buttons. Edit, move (to another round only), delete, restore, undo, search, draft and backup work as for a note.
- A comment never counts as a station, a turn or a note: My Turn, mentions, the station's notes, the series card, the statistics and the stations CSV leave it out. The Continuous Log counts comments apart ("2 Notizen · 3 Kommentare"). The notes CSV gets a last column "Art" ("Kind"). The printed report shows the comments of a round as one group "Operator-Kommentare" ("Operator comments").
- The search gets the field "Operator-Kommentare" ("operator comments"); a result opens the comment in the Continuous Log.

Fixes #351.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-notes`: new requirements "Operator comment on the net", "A comment is never a station, a turn or a note", ""!" in the new-note field", "Saving a comment from the new-note field", "A comment in the Continuous Log", "Counts of the Continuous Log", "Moving a comment" and "Jump to a comment"; "Typing a note puts its station on air" gets the exception for "!".
- `netlog-roster`: new requirements "The comment switch of the check-in forms", "The switch never hides input", "Backspace in an empty comment", "Saving a comment from a check-in form" and "A comment draft of a check-in form".
- `netlog-my-turn`: new requirement "No operator comments in My Turn".
- `netlog-search`: new requirement "Operator comments in the search"; the choices of "Field filter" and the places of "A result opens the exact match" get the operator comment.
- `netlog-export`: new requirements "Comments in the printed report" and "Comments in the log PDF"; "Columns of the notes CSV" has 11 columns.

## Impact

- Tool: Netlog (also `netlog-offline.html`). Files: `tools/netlog/js/` (`model.js`, `ops.js`, `notes.js`, `clog.js`, `commentform.js` (new), `roster.js`, `control.js`, `search.js`, `searchui.js`, `app.js`, `export.js`, `exportui.js`, `netpdf.js`, `stats.js`, `history.js`, `drafts.js`, `backup.js` (comment only), `help.js`, `lang-de.js`, `lang-en.js`), `tools/netlog/index.html`, `tools/netlog/style.css`, `tools/netlog/README.md`.
- `tools/shared/js/commententry.js` is used, not changed: Confirm is not affected.
- Stored data: no new store, no new field, no migration. Backups of older versions import unchanged. A backup with comments imports into an older Netlog version too; that version shows a comment with the station "?".
- Notes CSV: 11 columns instead of 10 (new last column).

Out of scope: categories of comments, automatic markers (for example on a change of net control), a change of the backup format, and changing a saved note into a comment or back.
