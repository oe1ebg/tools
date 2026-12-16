## 1. Confirm

- [x] 1.1 `lineFrequencies()` in `js/model.js`: no output, no frequency
- [x] 1.2 The comment in `js/linerepeater.js`

## 2. Tests

- [x] 2.1 `tests/confirm-model.test.mjs` ("line frequencies: …")
- [x] 2.2 "Repeater that the list does not have" (`tests/confirm-export.test.mjs`, "repeater without an output: …"; `tests/confirm-adif-spec.test.mjs`, "every template exports spec-conformant ADIF")
- [x] 2.3 "Warning names the line" (`tests/confirm-adif-spec.test.mjs`, "adifIssues lists …"; `tests/e2e/confirm.spec.mjs`, "ADIF export names a line …")

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just crosscheck`
- [x] 3.2 Playwright: confirm, offline
- [x] 3.3 `just spec-validate`, then archive the change
