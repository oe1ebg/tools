## 1. Notfunk

- [x] 1.1 `model.js`, `form.js`: the field names, and the default as the last start value in `forwardForm()`
- [x] 1.2 `index.html`, `app.js`: the group in the form for a new operation and in the panel, with callsign and relay completion, "Rückgängig" and the last values
- [x] 1.3 `export.js`: check and merge; `app.js`: the result text of a restore
- [x] 1.4 Help, manual (operation, logbook, backup, tutorial), `tools/notfunk/README.md`
- [x] 1.5 `design.md` of `notfunk-operations`, `notfunk-messages` and `notfunk-backup`

## 2. Tests

- [x] 2.1 Start values of a forwarding (all scenarios of `notfunk-messages`), "Für Stelle": `tests/notfunk-form.test.mjs` ("default Leitstelle: …")
- [x] 2.2 All scenarios of `notfunk-backup`: `tests/notfunk-integrity.test.mjs` ("default Leitstelle: …")
- [x] 2.3 The scenarios of `notfunk-operations`, the first forwarding, and a restore with its text: `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …"); Rückgängig and the next forwarding: the tests there from before ("Einsatz panel: …", "forward from the status line …")

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`, the Notfunk browser specs
- [x] 3.2 By hand: axe-core, keyboard, 320 px, 200 % zoom, both themes, forced colours
- [x] 3.3 `just spec-validate`, then archive the change
