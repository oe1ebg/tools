## 1. Shared and Confirm

- [x] 1.1 Move the clickable card, `.grow-text` (was `.grow`) and `.offline-icon` from Confirm's `style.css` to `bootstrap-theme.css`
- [x] 1.2 Drop `notfunk` from the `forms.css` groups it no longer uses

## 2. Notfunk

- [x] 2.1 Banners as alerts, the buttons in them through `alertButton()`, their kind through `alertState()`
- [x] 2.2 List of operations, offline card, location panel, toolbars and switches with Bootstrap
- [x] 2.3 `#new-op` and `#print-range` as collapses; one `closePanel()`
- [x] 2.4 Message form and date and time pickers with Bootstrap's controls
- [x] 2.5 Message book, trash, single message; the step dialog in the shared modal frame
- [x] 2.6 Delete the replaced CSS; each rule that stays says why
- [x] 2.7 Update `tools/notfunk/README.md` and `tools/shared/README.md`

## 3. Tests

- [x] 3.1 Each scenario of `notfunk-panels` (`tests/e2e/notfunk.spec.mjs`)
- [x] 3.2 No legacy classes in the markup (`tests/bootstrap.test.mjs`)
- [x] 3.3 Every shared file the page loads is precached, Bootstrap is inlined (`tests/notfunk-offline.test.mjs`)
- [x] 3.4 Offline reload and save on the served build (`tests/e2e/offline-update.spec.mjs`); the single file in an offline context (`tests/e2e/offline.spec.mjs`)
- [x] 3.5 The filters and the form at 320 px (`tests/e2e/notfunk.spec.mjs`)
- [x] 3.6 Three Notfunk views more in the accessibility survey (`tests/e2e/a11y.survey.mjs`)

## 4. Checks

- [x] 4.1 `just test`, `just build`, `just vnu`, header tests
- [x] 4.2 Playwright: notfunk, cards, offline, offline-update, storage, examples, header-layout, confirm
- [x] 4.3 `just a11y-survey`; keyboard walk, 320 px, 200 % zoom, both themes, forced colours
- [x] 4.4 `just spec-validate`, then archive the change
