## Why

The Notfunk-Meldebuch has no line for the operation itself, for example "Pause", "Betrieb aufgenommen" ("operation started") or "Notstrom läuft" ("emergency power runs"). Today the operator must write such a line as a message, and then it takes a message number. Issue #352 (closes #216); it follows the shared comment entry of #350.

## What Changes

- An operator comment is a record in the `messages` store with `kind: 'comment'`: a time, a text, a category or both, and the operator. It has no station code, running number or number, no status and no Bezug. There is no schema change.
- "!" as the first character in "Von" or "Funkstelle", or the switch "Meldung | Kommentar" ("message | comment") above the form, changes the form to a comment and keeps the text after the "!". A change that would hide typed input is refused with the reason next to the field or the switch. Backspace in an empty comment and Esc go back. The categories are those of Confirm, with the digits 1 to 5. This uses the shared `tools/shared/js/commententry.js` without a change.
- A comment takes no number, leaves no gap and does not change the next number that the form shows. Numbering, gaps, the summary, the map, the Bezug list and forwarding see only messages.
- The book shows a comment as a band over the full row at its time, marked "Kommentar" ("comment") in text, with the filter "alle" only; the search finds it. Edit (with a Fassung), delete, restore, the draft and the check for a change in another tab work as for a message. A comment opens in a view of its own.
- The printed book has the comments of the chosen range as bands. The Geschäftsbuch CSV has comments only when "mit Operator-Kommentaren" ("with operator comments") is set; the box is off on each load.
- A backup with a comment is format version 2, also every part of a backup in parts: an older version of the tool refuses it ("neueren Version"). A backup without a comment stays version 1. Comments are checked and merged by their ID, apart from the messages. A version 1 file with comments is read too.

Fixes #352. Closes #216.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-messages`: new requirements "Operator comment", "Edit, delete and restore a comment", "View of a comment" and "A comment draft".
- `notfunk-form`: new requirements "The form changes to a comment", "A change of the form never hides input", "Back from an empty comment", "Category of a comment" and "A comment needs a text or a category".
- `notfunk-book`: new requirement "A comment in the book"; "Geschäftsbuch as CSV" gets the comment rows on request.
- `notfunk-print`: "The printed book" gets the comment band.
- `notfunk-backup`: new requirements "A backup with a comment is version 2", "Comments in a backup are checked" and "Comments are restored by their ID"; "Older backups can be restored" and "The page does not say that a backup is safe" are changed for comments.
- `notfunk-numbering`: new requirement "A comment takes no number".

## Impact

- Tool: Notfunk (also `notfunk-offline.html`). Files: `tools/notfunk/js/` (`model.js`, `ops.js`, `export.js`, `form.js`, `print.js`, `bookpdf.js`, `app.js`), `tools/notfunk/index.html`, `tools/notfunk/style.css`, `tools/notfunk/README.md`, `tools/notfunk/AGENTS.md`, the manual pages in `docs/notfunk-anleitung/`.
- `tools/shared/js/commententry.js` is used, not changed: Confirm and Netlog are not affected.
- Stored data: no new store, no new field of a message, no migration. Backups with comments are version 2; an older version of the tool refuses them. An older version that opens a database with comments: see `design.md`, "Older versions".

Out of scope: automatic markers (for example on a change of the operator), the message form format, #217, #218, Winlink (#179).
