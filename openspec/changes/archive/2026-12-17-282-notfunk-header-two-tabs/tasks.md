## 1. Notfunk

- [x] 1.1 `js/ops.js`, `js/numbering.js`: compare-and-set of a new message on the operation; `patchOperation()` decides the station code
- [x] 1.2 `js/form.js`: `followHeader()`
- [x] 1.3 `js/app.js`: `adoptOp()`, the panel stores only changed fields, "Rückgängig" per field, save again after a conflict, the broadcast
- [x] 1.4 `js/app.js`: after an edit the way of the header; the draft is stored again when the form followed. `js/ops.js`: a draft with the same input is the same draft
- [x] 1.5 The button title, the README, the manual

## 2. Tests

- [x] 2.1 `tests/notfunk-integrity.test.mjs` ("patchOperation: …", "a new message is saved only with the header as stored: …"), `tests/notfunk-form.test.mjs` ("the header changed: …")
- [x] 2.2 "The panel in two tabs", "Header changed in another tab", "Another tab changes the code before the first message", "Another tab changed another field", "Another tab changed the same field later", each with and without BroadcastChannel (`tests/e2e/notfunk.spec.mjs`, "two tabs: …")
- [x] 2.3 "Another tab has saved the first message", "A field is typed while another tab changes one", "A field has the focus but nothing was typed", "Another tab changes the header while a message is typed", "Another tab changes the header during an edit" (the same file)
- [x] 2.4 "Next message after an edit", "Reload after the form followed", "Both tabs have the same draft" (the same file; `tests/notfunk-integrity.test.mjs`, "drafts: the same input …")

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`
- [x] 3.2 Playwright: notfunk, offline, offline-update, storage
- [x] 3.3 Keyboard only: the panel, a pick from a list, Esc, "Rückgängig"
- [x] 3.4 `just spec-validate`, then archive the change
