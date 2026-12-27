## 1. Confirm

- [x] 1.1 `updateCallFeedback()`: after a refused "!", bring the hint slot under the callsign into view (`block: 'nearest'`); the focus stays

## 2. Tests

- [x] 2.1 "Refusal in view at the bottom edge": `tests/e2e/confirm.spec.mjs` (""!" with other input typed is refused and keeps the input") puts the callsign field flush with the bottom edge before "!", and checks the focus

## 3. Checks

- [x] 3.1 The new test step fails without the fix (chromium)
- [x] 3.2 The test 50 times in a row in WebKit in the pinned image, without retries
- [x] 3.3 `tests/e2e/confirm.spec.mjs` in all five browser projects
- [x] 3.4 `just spec-validate`, then archive the change
