## 1. Notfunk

- [x] 1.1 `model.js`: `awaitsForwarding()` (the one rule "still to pass on"), used by `markForwarded()` and the filter flag `toPass`; `lastForwarding()`
- [x] 1.2 `form.js`: `forwardForm(msg, op, prev)` fills An and the Übermittlung from the last forwarding; one mapping of the way (`wayOf()`) for edit, reply, forward and the next form after a forwarding
- [x] 1.3 `app.js`: "Weiterleiten" in the row, "Jetzt weiterleiten" in the status line, Alt+W, the filter; a forwarding never replaces input; after a forwarding the next form follows the forwarded Eingang (`resetForm(like)`); `leaveOp()` clears the status line
- [x] 1.4 `index.html`: the filter button, the help text and the key list
- [x] 1.5 `openspec/specs/notfunk-messages/design.md`, `openspec/specs/notfunk-book/design.md`: the decisions that outlive the change
- [x] 1.6 Manual: `logbook.de.md` (filters, row, Verbindungsstation), `tutorial.de.md`, `reference/keyboard.de.md`

## 2. Tests

- [x] 2.1 "Pass on after saving", "Alt+W": `tests/e2e/notfunk.spec.mjs` ("forward from the status line and the row: …")
- [x] 2.2 "Forward from the row", "Handed over", "Second forwarding is prefilled", "Typed input stays", "No offer for an Ausgang", "Another Einsatz", "Back to Eingang": the same e2e test; "Second forwarding is prefilled", "Addressee of the Eingang": `tests/notfunk-form.test.mjs` ("forward: An and the way on from the last forwarding …")
- [x] 2.3 "Filters": `tests/notfunk-model.test.mjs` ("still to be passed on: …"); the e2e test selects "noch weiterzugeben"; the 320 px test counts six filters
- [x] 2.4 "Phone card": `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: …")

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just build`; the Notfunk and cards browser specs in all five projects; `just vnu`
- [x] 3.3 `just spec-validate`, then archive the change
