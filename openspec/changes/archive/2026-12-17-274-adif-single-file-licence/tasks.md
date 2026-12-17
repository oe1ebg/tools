## 1. Build

- [x] 1.1 `scripts/single_file.py`: one step for the third-party code and its licence texts; `offline_tool.py` and `build_adif.py` use it
- [x] 1.2 Language mark on the licence texts

## 2. ADIF editor

- [x] 2.1 Place for the licence texts at the end of the help
- [x] 2.2 README, "License"; `openspec/specs/adif-editor/design.md`

## 3. Shared, Confirm, Notfunk

- [x] 3.1 The style of the licence texts in `bootstrap-theme.css` only

## 4. Tests

- [x] 4.1 "Open the licence text with the keyboard", "Language of the label" (`tests/e2e/offline.spec.mjs`, "adif-editor.html: the licence text …")
- [x] 4.2 "Page on the web server" and the full text (`tests/adif.test.mjs`)
- [x] 4.3 "Editor in a frame" (`tests/e2e/deploy.spec.mjs`, "adif-editor.html can be embedded …")
- [x] 4.4 Licence text in the single files of Confirm and Notfunk (`tests/confirm-offline.test.mjs`, `tests/notfunk-offline.test.mjs`); Netlog uses the same build step

## 5. Checks

- [x] 5.1 Comparison of the four single files with those from before the change
- [x] 5.2 `just test`, `just build`, `just vnu`
- [x] 5.3 Playwright: offline, deploy, ADIF editor, and the start of Confirm, Notfunk and Netlog
- [x] 5.4 axe-core on the open help of the single file: both themes, forced colours, 320 px and 200 % zoom
- [x] 5.5 `just spec-validate`, then archive the change
