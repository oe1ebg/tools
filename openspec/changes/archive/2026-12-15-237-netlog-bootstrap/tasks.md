## 1. Shared, Confirm and Notfunk

- [x] 1.1 `tools/shared/js/panels.js`; Notfunk, Confirm and the location search use it
- [x] 1.2 Theme layer: nav pills, list groups, link buttons
- [x] 1.3 Delete the rules of `forms.css` and `tools.css` that only Netlog used

## 2. Netlog

- [x] 2.1 Row buttons and badges from one place (`js/keyed.js`); "Back" finds the button with the same action (`js/nav.js`)
- [x] 2.2 Header, banners, view tabs, offline card; the status panel as a collapse
- [x] 2.3 Participants, Live Notes, My Turn, Continuous Log, Net Control with Bootstrap
- [x] 2.4 Sessions & series: the two forms as collapses; cards and statistics
- [x] 2.5 Dialogs in the shared modal frame
- [x] 2.6 Delete the replaced CSS; each rule that stays says why
- [x] 2.7 Update `tools/netlog/README.md` and `tools/shared/README.md`

## 3. Tests

- [x] 3.1 Every shortcut and the Tab order, written and passed before the first change of the markup (`tests/e2e/netlog.spec.mjs`)
- [x] 3.2 Each scenario of `netlog-panels` (`tests/e2e/netlog.spec.mjs`)
- [x] 3.3 "Esc while the form opens" (`tests/e2e/confirm.spec.mjs`), "schließen while the panel opens" (`tests/e2e/confirm.spec.mjs`, `tests/e2e/notfunk.spec.mjs`)
- [x] 3.4 No legacy classes in the markup and the scripts (`tests/bootstrap.test.mjs`)
- [x] 3.5 Every shared file the page loads is precached, Bootstrap is inlined (`tests/netlog-offline.test.mjs`)
- [x] 3.6 Offline reload and save on the served build (`tests/e2e/netlog.spec.mjs`, "offline after the install"); the single file in an offline context (`tests/e2e/offline.spec.mjs`)
- [x] 3.7 Each view at 320 px; the note's text lies exactly over its field (`tests/e2e/netlog.spec.mjs`)
- [x] 3.8 More Netlog views in the accessibility survey (`tests/e2e/a11y.survey.mjs`)

## 4. Checks

- [x] 4.1 `just test`, `just build`, `just vnu`, header tests
- [x] 4.2 Playwright: netlog, netlog-statistics, confirm, notfunk, offline, offline-update, storage, examples, header, header-layout, deploy, pwa-identity, wavelog-import
- [x] 4.3 `just a11y-survey`; keyboard walk, 320 px, 200 % zoom, both themes, forced colours, the printed report
- [x] 4.4 `just spec-validate`, then archive the change
