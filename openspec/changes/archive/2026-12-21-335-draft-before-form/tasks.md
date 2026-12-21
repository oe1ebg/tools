## 1. Notfunk

- [x] 1.1 `app.js`: routes run one after the other; the form shows after the draft is read; a failed read says "Entwurf nicht gelesen!"
- [x] 1.2 `index.html` (help) and the manual page `reference/notices.de.md`: "Entwurf nicht gelesen!"
- [x] 1.3 `openspec/specs/notfunk-messages/design.md`: the decision that outlives the change

## 2. Tests

- [x] 2.1 "Typing as soon as the form shows": `tests/e2e/notfunk.spec.mjs` ("slow draft read: …": a new operation, a second address change during the read, one operation straight to another); each fails without the fix
- [x] 2.2 "Draft cannot be read": `tests/e2e/notfunk.spec.mjs` ("refused draft read: …")

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just build`; the Notfunk, offline, offline-update and cards browser specs on desktop and mobile; `just vnu`
- [x] 3.3 `just spec-validate`, then archive the change
