## 1. ADIF editor

- [x] 1.1 `addRow()` in `js/app.js` widens the column of the row numbers when the number of rows needs more digits than the column has room for

## 2. Tests

- [x] 2.1 "Log wider than the window" (`tests/e2e/adif.spec.mjs`, "the row number and its × are not cut in a wide log of … QSOs")
- [x] 2.2 "Added rows need one more digit" (`tests/e2e/adif.spec.mjs`, "the row number and its × are not cut when added rows need one more digit")

## 3. Checks

- [x] 3.1 `just test`, `just build`
- [x] 3.2 Playwright: adif; screenshots of row 100 in both themes
- [x] 3.3 `just spec-validate`, then archive the change
