## 1. Notfunk

- [x] 1.1 `tools/notfunk/index.html`: change each help text, hint, `title` and placeholder that breaks a German rule of "Writing"; leave form-format labels and the inline loader script
- [x] 1.2 `tools/notfunk/js/app.js`: change notices, dialogs and status lines that break a rule; keep the fixed keywords
- [x] 1.3 `tools/notfunk/js/form.js`, `model.js`, `export.js`: change messages that break a rule; leave value labels, CSV headers and file names
- [x] 1.4 `notfunk-backup`, "File too large": manual check of the text in `app.js` (`importBackupFiles`, size check); the spec says the size has no test
- [x] 1.5 `notfunk-backup`, "Storage is full": manual check of the text in `app.js`; the spec says the text has no test
- [x] 1.6 `notfunk-operations`, "Code without a letter or digit": manual check of the text in `app.js` (two places); the spec says the messages have no test
- [x] 1.7 `notfunk-operations`, "Typed frequency kept after a restore": `tests/e2e/notfunk.spec.mjs` ("restored draft: a typed …") checks the keyword; manual check of the full text in `app.js`
- [x] 1.8 `notfunk-form`, "Date without zeros": `tests/notfunk-form.test.mjs` ("dates and times are typed in one fixed format: …") has the new text
- [x] 1.9 `notfunk-messages`, "Corrected subject": `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, …") has the new text
- [x] 1.10 Update the other tests that quote a changed string: `tests/notfunk-model.test.mjs`, `tests/resource-limits.test.mjs`, `tests/backup-parts.test.mjs`, `tests/e2e/offline-update.spec.mjs`

## 2. Checks

- [x] 2.1 `just test`
- [x] 2.2 `just build`, `just vnu`
- [x] 2.3 Notfunk browser specs and the UI checks of AGENTS.md through the Playwright server, or reported as not run
- [x] 2.4 `just spec-validate`, then archive the change
