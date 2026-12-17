## 1. Shared

- [x] 1.1 `tools/shared/js/generations.js`: first version, next version, erase, undo swap
- [x] 1.2 `callsign-store.js`: import and undo through `generations.js`
- [x] 1.3 `places-store.js`: import and undo through `generations.js` (no change in behaviour)
- [x] 1.4 `tools/shared/README.md`: module table, "Callsign store", "Place lists"

## 2. Tests

- [x] 2.1 `tests/generations.test.mjs`
- [x] 2.2 "Wrong file as replacement" (`tests/callsign-store.test.mjs`, "re-import replaces a source, …")
- [x] 2.3 "A replacement after an undo" (`tests/callsign-store.test.mjs`, "a replacement after an undo has only …"); fails on the code before the change
- [x] 2.4 Place lists stay as they are (`tests/places.test.mjs`)

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`
- [x] 3.2 Playwright: netlog "callsign lists", notfunk "named places"
- [x] 3.3 `just spec-validate`, then archive the change
