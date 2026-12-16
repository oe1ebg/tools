## 1. The two pages

- [x] 1.1 The Tab order of SOTA Alerts, written and passed before the first change of the markup (`tests/e2e/sota-alerts.spec.mjs`)
- [x] 1.2 SOTA Alerts on Bootstrap (`index.html`, `style.css`, `js/app.js`, `js/view.js`, `js/warnings.js`)
- [x] 1.3 Wavelog import on Bootstrap (`index.html`, `style.css`, `js/app.js`)

## 2. The shared sheets

- [x] 2.1 `tools.css` becomes `tokens.css`; `.sr-only` becomes Bootstrap's `.visually-hidden`
- [x] 2.2 `forms.css` becomes `custom.css` without rules for plain buttons and fields; the controls of Confirm, Notfunk, Netlog and the shared dialogs get Bootstrap classes
- [x] 2.3 Option chips with `.btn-check` in Confirm and Notfunk
- [x] 2.4 READMEs: shared, confirm, notfunk, sota-alerts, wavelog-import

## 3. Tests

- [x] 3.1 Each scenario of `sota-panels` (`tests/e2e/sota-alerts.spec.mjs`, "panels: …")
- [x] 3.2 Both pages at 320 px
- [x] 3.3 No legacy sheet, each button with a Bootstrap class (`tests/bootstrap.test.mjs`)
- [x] 3.4 More views of both pages in the accessibility survey (`tests/e2e/a11y.survey.mjs`)

## 4. Checks

- [x] 4.1 `just test`, `just build`, `just vnu`, header tests, `just test-data`
- [x] 4.2 Playwright for all tools in the five browser projects
- [x] 4.3 `just a11y-survey` before and after; keyboard walk, 200 % zoom, both themes, forced colours
- [x] 4.4 `just spec-validate`, then archive the change
