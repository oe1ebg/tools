## 1. ADIF editor

- [x] 1.1 Page frame, toolbar, tools panel (collapse), filter bar, status line, confirm dialog (`index.html`)
- [x] 1.2 Messages and verdict through `hidden` and `alertState()`, list of issues, table, "+ row" / "+ field" (`js/app.js`)
- [x] 1.3 Conditions of the filter, export dialog, statistics, "About ADIF compliance"
- [x] 1.4 Delete the replaced CSS; each rule that stays says why
- [x] 1.5 Update `tools/adif/README.md`

## 2. Shared

- [x] 2.1 Delete the `#col-order` rules of `tools.css`; update `tools/shared/README.md`

## 3. Tests

- [x] 3.1 The Tab order and the column width, written and passed before the first change of the markup (`tests/e2e/adif.spec.mjs`)
- [x] 3.2 Each scenario of `adif-panels` ("tools panel: …")
- [x] 3.3 No legacy classes in the markup and the scripts (`tests/bootstrap.test.mjs`)
- [x] 3.4 320 px: the page, its panels and dialogs; the loaded page without a network (`tests/e2e/adif.spec.mjs`)
- [x] 3.5 The single file offline and in an `<iframe>` (`tests/e2e/offline.spec.mjs`, `tests/e2e/deploy.spec.mjs`)
- [x] 3.6 More views of the editor in the accessibility survey (`tests/e2e/a11y.survey.mjs`)

## 4. Checks

- [x] 4.1 `just test`, `just build`, `just vnu`, header tests, `just test-data`, `just crosscheck`; no change of the ADIF snapshots
- [x] 4.2 Playwright: adif, adif-adx, adif-i18n, offline, deploy, header, header-layout in the five browser projects
- [x] 4.3 `just a11y-survey`; keyboard walk, 200 % zoom, both themes, forced colours; `just bench-ui --tool adif` before and after
- [x] 4.4 `just spec-validate`, then archive the change
