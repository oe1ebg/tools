## 1. Confirm

- [x] 1.1 The repeater field starts with the route of the edited line (`js/linerepeater.js`, `js/app.js`)
- [x] 1.2 `lineSnapshot()` in `js/model.js`: no choice keeps the repeater of the line
- [x] 1.3 The help and the manual

## 2. Tests

- [x] 2.1 `tests/confirm-model.test.mjs` ("lineSnapshot: …", "sameRepeater: …"), `tests/confirm-export.test.mjs` ("per-line repeater override: …")
- [x] 2.2 "Old line after the Betrieb changed to direct", "Reload or undo during the edit", "Old line changed to the repeater of now", "Same callsign on another band", "The Betrieb changes during an edit", "Repeater without a callsign" (`tests/e2e/confirm.spec.mjs`, "repeater of an edited line: …")
- [x] 2.3 "Esc in the repeater field during an edit" ("Esc in the repeater field puts back what it started with")

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`
- [x] 3.2 Playwright: confirm, cards, offline
- [x] 3.3 axe-core on the form during an edit, both themes, forced colours, 320 px, keyboard only
- [x] 3.4 `just spec-validate`, then archive the change
