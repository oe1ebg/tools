## 1. Shared

- [x] 1.1 `tools/shared/css/bootstrap-theme.css`: `.btn.disclosure` with the chevron from `aria-expanded`, the open fill grouped with the pressed switch, forced colours, no transition
- [x] 1.2 `tools/shared/js/panels.js`: `closeOnEscape(panel, button, { close, fallback })`
- [x] 1.3 `tools/shared/README.md`: the table rows of `panels.js` and `bootstrap-theme.css`

## 2. SOTA Alerts

- [x] 2.1 `index.html`: the class `disclosure` on the four panel buttons, no "▾" in the labels and in the help; the help names Esc
- [x] 2.2 `js/app.js`: `labelFilters()` and its listeners removed, the count labels without "▾", `closeOnEscape` for the four panels

## 3. Netlog

- [x] 3.1 `js/sessions.js`: the forms use `closeOnEscape`; the `netlog-panels` tests stay as they are

## 4. Tests

- [x] 4.1 `tests/panels.test.mjs`: Esc closes and focuses; a custom close; nothing for a closed panel, a handled Esc, a composition, a hidden button, another key
- [x] 4.2 `tests/bootstrap.test.mjs`: the look is opt-in; 12 px, turned, no motion, system colours
- [x] 4.3 `tests/e2e/sota-alerts.spec.mjs` "Open and closed", "Esc in a panel", "Input stays": "disclosure: … shows its state; Esc closes it, …" for each panel
- [x] 4.4 "Nested panels on a phone": "disclosure: on a phone, Esc closes the inner panel first, then the filters"
- [x] 4.5 "Language switch and filter change": "disclosure: a language switch and a filter change …" and the summit filter test
- [x] 4.6 "Forced colours", "No motion": `tests/bootstrap.test.mjs` ("the chevron: 12 px, …"); the label in forced colours: the axe-core test (4.7)
- [x] 4.7 axe-core in light, dark and forced colours with the panels open
- [x] 4.8 The existing label checks read the labels without "▾"
- [x] 4.9 "The filters are closed": "disclosure: on a phone with the filters closed, …" for each panel, and `tests/panels.test.mjs`

## 5. Checks

- [x] 5.1 `just test`, `just build` (the four single-file bundles), `just vnu`
- [x] 5.2 `sota-alerts`, `sota-i18n` and `netlog` browser specs
- [x] 5.3 Manual: keyboard, 320 px and 200 %, both themes, forced colours; a screen-reader spot check is open (see the PR)
- [x] 5.4 `just spec-validate`, then archive the change
