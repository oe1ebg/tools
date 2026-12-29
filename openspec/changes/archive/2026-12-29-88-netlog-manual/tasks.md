## 1. Code

- [x] 1.1 `tools/netlog/index.html`: `#help-manual` in the footer of the help dialog, after "Close"
- [x] 1.2 `tools/netlog/js/lang-de.js` and `lang-en.js`: the key `help.manual`
- [x] 1.3 `tools/netlog/js/app.js`: `#help-manual` in `fileHidden`

## 2. Manual

- [x] 2.1 `docs/netlog-anleitung.md`, German, with the topics of the issue
- [x] 2.2 `scripts/build_site.py`: "Netlog: Anleitung" in `MANUALS`
- [x] 2.3 `tests/e2e/manual.shots.mjs`: the Netlog screenshots
- [x] 2.4 `tests/manual-images.test.mjs`: accept the screenshots of every tool

## 3. Tests

- [x] 3.1 "The link to the manual", served: `tests/e2e/netlog.spec.mjs` ("keyboard: ? (help)")
- [x] 3.2 "The link to the manual", `file://`: `tests/e2e/offline.spec.mjs` ("netlog-offline.html runs from file://: …")

## 4. Checks

- [x] 4.1 `just spec-validate`, then archive the change
