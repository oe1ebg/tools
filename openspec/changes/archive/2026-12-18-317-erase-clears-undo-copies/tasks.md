## 1. Netlog

- [x] 1.1 `clearUndoHolding` in `js/ops.js`: empty each undo history (also `''`) with a step that holds a copy; scan `before`, `after`, `redoValues`, `redoExpect`
- [x] 1.2 `recKey`: one key format for the writer, `undo()` and the erasures
- [x] 1.3 `eraseSession()`: the records it deletes; `eraseProfile()`: the profile, the unlinked stations, station images with the link
- [x] 1.4 Confirmation texts in `js/lang-de.js` and `js/lang-en.js`
- [x] 1.5 `README.md`, "Privacy and deletion"

## 2. Tests

- [x] 2.1 "A profile with an earlier name" (`tests/netlog-backup.test.mjs`, "erasure: a station profile leaves no copy in any undo history")
- [x] 2.2 "A link that a redo could restore" (`tests/netlog-backup.test.mjs`, "erasure: the profile link cannot come back by redo")
- [x] 2.3 "A follow-up was carried forward" (`tests/netlog-backup.test.mjs`, "erasure: a session leaves no copy in another session's undo history")
- [x] 2.4 "An unrelated session" (`tests/netlog-backup.test.mjs`, "erasure: undo and redo in the other sessions still work afterwards")
- [x] 2.5 "The question" scenarios: the strings in `js/lang-de.js` and `js/lang-en.js` (manual check, word for word); key parity in `tests/netlog-i18n.test.mjs`

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just spec-validate`, then archive the change
