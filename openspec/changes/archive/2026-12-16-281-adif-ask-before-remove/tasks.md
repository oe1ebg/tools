## 1. ADIF editor

- [x] 1.1 The question before a row or a column is removed, the focus before and after it, the status message (`js/app.js`, `index.html`)
- [x] 1.2 `askConfirm()` puts the focus back with a function, for all its questions
- [x] 1.3 A long callsign or field name wraps in the dialog
- [x] 1.4 The column with the row numbers is as wide as its measured number and the "×" (`measureFont()`, `buildColgroup()`)
- [x] 1.5 The second click or tap of a double click does not confirm a question (`askConfirm()`)

## 2. Tests

- [x] 2.1 "Remove a row", "No with the keyboard", "No for a user-defined field" (`tests/e2e/adif.spec.mjs`, "remove a row or a column: after a no, …")
- [x] 2.2 "Removal with an active filter" ("remove with an active filter: …")
- [x] 2.3 "Remove a column", "The focus stays in the table after a removal" ("remove after a yes: …", "remove the last column: …")
- [x] 2.4 The table is drawn again while the question is open ("remove: a no finds the × again …")
- [x] 2.5 The German texts (`tests/e2e/adif-i18n.spec.mjs`); a long name at 320 px ("reflow: …")
- [x] 2.6 The single file in a sandboxed `<iframe>` (`tests/e2e/deploy.spec.mjs`)
- [x] 2.7 "Double click on ×", with a mouse in a wide window and with taps on a phone, on the button and beside it ("remove: a double click …", "remove: a double tap …")

## 3. Checks

- [x] 3.1 `just test`, `just build-adif`, `just stage`, `just vnu`
- [x] 3.2 Playwright: adif, adif-adx, adif-i18n, deploy
- [x] 3.3 axe-core on the open questions, both themes, forced colours, 320 px
- [x] 3.4 `just spec-validate`, then archive the change
