## 1. Notfunk

- [x] 1.1 `form.js`: `headerDefaults()` shared by `followHeader()` and the new `restoreHeader()`
- [x] 1.2 `app.js`: the draft keeps the header; `applyDraft()` lets a new-message draft follow the header and names kept values; `adoptOp()` rewrites the draft when the header changes
- [x] 1.3 `ops.js`: `writeDraft()` identity includes the header
- [x] 1.4 Help in `index.html`; manual `operation.de.md` and `notices.de.md`

## 2. Tests

- [x] 2.1 "Restore after another tab changed the header" (without `BroadcastChannel` a reload runs the same restore): `tests/e2e/notfunk.spec.mjs` ("restored draft: defaults follow the header changed meanwhile"); fails on the code before the change
- [x] 2.2 "Typed frequency kept after a restore": `tests/e2e/notfunk.spec.mjs` ("restored draft: a typed frequency stays …"); `tests/notfunk-form.test.mjs` ("restored draft: …")
- [x] 2.3 "Older draft without a stored header": `tests/e2e/notfunk.spec.mjs` ("restored draft of an older version …"); `tests/notfunk-form.test.mjs` ("restored draft of an older version …")

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`
- [x] 3.2 Playwright notfunk and offline-update specs in all five projects
- [x] 3.3 `just spec-validate`, then archive the change
