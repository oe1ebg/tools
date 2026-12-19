## 1. Notfunk

- [x] 1.1 `app.js`: `dropStaleOffer()` checks the offered Eingang (`data-id`) with `awaitsForwarding()`; `reloadMsgs()` calls it; the offer reloads from the store before it forwards
- [x] 1.2 `openspec/specs/notfunk-book/design.md`: the offer is checked again

## 2. Tests

- [x] 2.1 "Forwarded in another tab", "The other tab tells": `tests/e2e/notfunk.spec.mjs` ("two tabs: \"Jetzt weiterleiten\" after the other tab forwarded opens nothing", with and without BroadcastChannel); it fails on main
- [x] 2.2 No unit test: the rule stays `awaitsForwarding()`, covered by `tests/notfunk-model.test.mjs` ("still to be passed on: …")

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 the Notfunk browser spec in all five projects
- [x] 3.3 `just spec-validate`, then archive the change
