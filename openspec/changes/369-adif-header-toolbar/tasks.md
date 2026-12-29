## 1. Header

- [x] 1.1 `tools/adif/index.html`: the text link "source ↗" removed; the `#github-link` of SOTA Alerts directly before the help, with the editor's `href`
- [x] 1.2 `tools/adif/style.css`: `.icon-github` with the size of `.icon-calendar`

## 2. Open and closed

- [x] 2.1 "tools" and "show issues": the class `disclosure`, no "▾" in the markup
- [x] 2.2 `updateIssuesButton()` writes only the text
- [x] 2.3 `closeOnEscape()` for `#tools-panel`

## 3. Toolbar

- [ ] 3.1 Two labelled groups and icons, after the decision on the row limits (`design.md`)
- [ ] 3.2 The requirement of the toolbar in `adif-editor`, with the row test

## 4. Tests

- [x] 4.1 `tests/e2e/header-layout.spec.mjs`: the link directly before the help in both tools, the same markup, hidden below 768 px
- [x] 4.2 `tests/e2e/adif.spec.mjs`: Esc in the tools panel; the chevron of both buttons in both languages; the Tab order with the link
- [x] 4.3 `tests/e2e/adif.spec.mjs`: the two fold tests run at most 1024 px wide (at 1280 px the status line now has one row, so folding saves nothing there)

## 5. Checks

- [x] 5.1 `just test`, `just build-adif`, `just stage`
- [ ] 5.2 `just build` (all four single files) and `just vnu`
- [ ] 5.3 axe-core, keyboard, 320 px and 200 %, both themes and forced colours
- [ ] 5.4 `just spec-validate`, then archive the change
