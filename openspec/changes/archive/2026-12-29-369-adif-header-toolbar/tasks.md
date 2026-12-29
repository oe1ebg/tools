## 1. Header

- [x] 1.1 `tools/adif/index.html`: the text link "source ↗" removed; the `#github-link` of SOTA Alerts directly before the help, with the editor's `href`
- [x] 1.2 `tools/adif/style.css`: `.icon-github` with the size of `.icon-calendar`

## 2. Open and closed

- [x] 2.1 "tools" and "show issues": the class `disclosure`, no "▾" in the markup
- [x] 2.2 `updateIssuesButton()` writes only the text
- [x] 2.3 `closeOnEscape()` for `#tools-panel`

## 3. Toolbar

- [x] 3.1 `#tb-log` and `#tb-export` with `role="group"` and names in both languages; "tools" last, in no group; `column-gap-3` between the groups
- [x] 3.2 Icons (`.tb-icon d-none d-md-inline`) before "add file(s)…", the four exports and "tools"; the labels in an inner `<span data-de>`
- [x] 3.3 `body.compact`: the phone rule reads `#toolbar > [role="group"]`
- [x] 3.4 The requirement of the toolbar in `adif-editor`, the accepted rows in `design.md` and in `openspec/specs/adif-editor/design.md`

## 4. Tests

- [x] 4.1 `tests/e2e/header-layout.spec.mjs`: the link directly before the help in both tools, the same markup, hidden below 768 px
- [x] 4.2 `tests/e2e/adif.spec.mjs`: Esc in the tools panel; the chevron of both buttons in both languages; the Tab order with the link
- [x] 4.3 `tests/e2e/adif.spec.mjs`: the two fold tests run at most 1024 px wide (at 1280 px the status line now has one row, so folding saves nothing there)
- [x] 4.4 `tests/e2e/adif.spec.mjs`: "toolbar: two labelled groups …" and "toolbar: no more rows than recorded, …"; the double-click remove test scrolls the table (`design.md`)

## 5. Checks

- [x] 5.1 `just test`, `just build-adif`, `just stage`
- [x] 5.2 `just vnu`; `just build` (all four single files) is in the PR's checks
- [x] 5.3 axe-core, keyboard, 320 px, both themes and forced colours; 200 % zoom and a screen reader: see the PR
- [x] 5.4 `just spec-validate`, then archive the change
