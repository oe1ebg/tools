## 1. Shared, Confirm and Notfunk

- [ ] 1.1 `tools/shared/js/panels.js`; Notfunk, Confirm and the location search use it
- [ ] 1.2 Theme layer: nav pills, list groups, link buttons
- [ ] 1.3 Delete the rules of `forms.css` and `tools.css` that only Netlog used

## 2. Netlog

- [ ] 2.1 Row buttons and badges from one place (`js/keyed.js`); "Back" finds the exact button (`js/nav.js`)
- [ ] 2.2 Header, banners, view tabs, offline card; the status panel as a collapse
- [ ] 2.3 Participants, Live Notes, My Turn, Continuous Log, Net Control with Bootstrap
- [ ] 2.4 Sessions & series: the two forms as collapses; cards and statistics
- [ ] 2.5 Dialogs in the shared modal frame
- [ ] 2.6 Delete the replaced CSS; each rule that stays says why
- [ ] 2.7 Update `tools/netlog/README.md` and `tools/shared/README.md`

## 3. Tests

- [ ] 3.1 Every shortcut and the Tab order, written and passed before the first change of the markup (`tests/e2e/netlog.spec.mjs`)
- [ ] 3.2 Each scenario of `netlog-panels` (`tests/e2e/netlog.spec.mjs`)
- [ ] 3.3 "Esc while the form opens" (`tests/e2e/confirm.spec.mjs`), "schließen while the panel opens" (`tests/e2e/confirm.spec.mjs`, `tests/e2e/notfunk.spec.mjs`)
- [ ] 3.4 No legacy classes in the markup and the scripts (`tests/bootstrap.test.mjs`)
- [ ] 3.5 Every shared file the page loads is precached, Bootstrap is inlined (`tests/netlog-offline.test.mjs`)
- [ ] 3.6 Offline reload and save on the served build (`tests/e2e/offline-update.spec.mjs`); the single file in an offline context (`tests/e2e/offline.spec.mjs`)
- [ ] 3.7 Each view at 320 px; the note's text lies exactly over its field (`tests/e2e/netlog.spec.mjs`)
- [ ] 3.8 More Netlog views in the accessibility survey (`tests/e2e/a11y.survey.mjs`)

## 4. Checks

- [ ] 4.1 `just test`, `just build`, `just vnu`, header tests
- [ ] 4.2 Playwright: netlog, netlog-statistics, confirm, notfunk, offline, offline-update, storage, examples, header, header-layout, deploy, pwa-identity, wavelog-import
- [ ] 4.3 `just a11y-survey`; keyboard walk, 320 px, 200 % zoom, both themes, forced colours, the printed report
- [ ] 4.4 `just spec-validate`, then archive the change
