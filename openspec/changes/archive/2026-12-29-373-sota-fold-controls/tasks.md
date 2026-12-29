## 1. SOTA Alerts

- [x] 1.1 `index.html`: `#controls-area` around the toolbar, the status line and the search results; "controls" and `#fold-summary` in the header; the help in both languages
- [x] 1.2 `js/store.js`: `sota-alerts-controls`, `loadControlsFolded()` and `saveControlsFolded()`
- [x] 1.3 `js/app.js`: `setControlsOpen()` with `invalidateSize()`, the button, `renderFilterCounts()` as the one place for the counts, the sign for old alerts in `renderAlertsAge()`
- [x] 1.4 `js/view.js`: `renderFoldCount()` and `renderFoldSign()`
- [x] 1.5 `style.css`: "controls" and the summary on the first line of the phone header
- [x] 1.6 `README.md`: the fold-in and where its facts come from

## 2. Tests

- [x] 2.1 "Fold in and out", "The map": the e2e test "controls: folds the area above the map in and out; …"
- [x] 2.2 "One line at 320 px" and 200 %: the e2e tests "controls: folded in at 320 px …" and "… at 640 px …"
- [x] 2.3 "Tab order folded in": the e2e tests "controls: folded in, Tab goes …" and "keyboard: the Tab order with every group open"
- [x] 2.4 "Input stays", "List and warnings": the e2e test "controls: the list and the warnings stay; …"
- [x] 2.5 "Signs": the e2e test "controls: folded in, a sign with text …" and the sota-i18n test "controls: …"
- [x] 2.6 "Area above the map folded in" (kept, open by default, not in a shared link) and blocked storage: the e2e tests "controls: kept for the next visit, …" and "controls: with blocked storage …"
- [x] 2.7 axe-core in light, dark and forced colours, also folded in

## 3. Checks

- [x] 3.1 `just test`, `just stage`, `just vnu`
- [x] 3.2 `sota-alerts`, `sota-i18n` and `header-layout` browser specs in all five projects
- [x] 3.3 `just spec-validate`, then archive the change
