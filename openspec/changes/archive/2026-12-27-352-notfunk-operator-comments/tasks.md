## 1. Notfunk: model and writes

- [x] 1.1 `model.js`: `splitEntries()` (the one split), `commentFields()`, `entryFields()`, `validateComment()`, `newComment()`, `editComment()`, `liveComments()`, `withComments()`, `matchesComment()`, `entryLabel()`; `isComment()` and the categories from the shared `commententry.js`
- [x] 1.2 `ops.js`: `saveNewComment()` (one transaction, idempotent by id, compare-and-set on the header); `editBaseOf()` with `entryFields()`; `patchOperation()` locks the station code on messages only
- [x] 1.3 `numbering.js`: no change (records without a prefix are not counted)

## 2. Notfunk: backup and exports

- [x] 2.1 `export.js`: `backupVersion()`, `BACKUP_VERSION` 2, one version for all parts in `toBackupTexts()`
- [x] 2.2 `checkBackup()`: comments checked apart (identity refuses the file, other problems leave the comment out); `mergeBackup()`: comments by id, messages-only counters, revisions of comments kept, `commentsAdded` / `commentsUpdated`
- [x] 2.3 `toGeschaeftsbuchCSV()`: comment rows on request, same columns
- [x] 2.4 `print.js` `bookSheet()` and `bookpdf.js`: comment rows within the range, drawn as a band

## 3. Notfunk: page

- [x] 3.1 `index.html`, `style.css`: the switch "Meldung | Kommentar", the comment text and categories, the refusal slots, `.m-only` / `.c-only`, the book band, the CSV box, the help lines
- [x] 3.2 `form.js`: `kind`, `commentText`, `category` in the form data (older drafts are messages), `formToComment()`, `commentToForm()`, `formIsBlank()`
- [x] 3.3 `app.js`: `loadOp()` with `splitEntries()`, the `commentEntry()` wiring and its refusal, save / edit of a comment, draft lookup, the book band, the comment view, the trash, the backup chip, the CSV box, the printed book, the restore result, the message count of the operation list

## 4. Notfunk: documents

- [x] 4.1 `tools/notfunk/README.md` ("Operator comments", Code, Tests), `tools/notfunk/AGENTS.md`
- [x] 4.2 Manual: `docs/notfunk-anleitung/manual/logbook.de.md` (Operator-Kommentare), `backup.de.md` (update all devices first, the result for older versions, the CSV box), `printout.de.md`, `reference/keyboard.de.md`

## 5. Tests

- [x] 5.1 messages "Operator comment", "Edit, delete and restore a comment", "A comment draft"; numbering "A comment takes no number"; form "A comment needs a text or a category": `tests/notfunk-comments.test.mjs`
- [x] 5.2 backup "A backup with a comment is version 2", "Comments in a backup are checked", "Comments are restored by their ID", "Older backups can be restored": `tests/notfunk-comments.test.mjs`; `tests/notfunk-integrity.test.mjs` (version 3 refused)
- [x] 5.3 book "Geschäftsbuch as CSV"; print "The printed book": `tests/notfunk-comments.test.mjs`
- [x] 5.4 form "The form changes to a comment", "A change of the form never hides input", "Back from an empty comment", "Category of a comment"; book "A comment in the book"; messages "View of a comment": `tests/e2e/notfunk.spec.mjs` ("comment: …")
- [x] 5.5 two tabs, CSV box, backup restored in a fresh profile, axe-core WCAG 2.2 A/AA in light, dark and forced colours: `tests/e2e/notfunk.spec.mjs`
- [x] 5.6 Manual check: the last release and the tagged version on a database with comments (`design.md`, "Older versions")
- [x] 5.7 Manual check: "The page does not say that a backup is safe", the comment counts of the button

## 6. Checks

- [x] 6.1 `just test`
- [x] 6.2 `just build`, the Notfunk browser specs, `just vnu`; `notfunk-offline.html` from `file://` with a comment
- [x] 6.3 `just spec-validate`, then archive the change
