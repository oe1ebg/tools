## 1. Banner and Notfunk message

- [x] 1.1 New banner text in the boot scripts of `tools/confirm/index.html`, `tools/notfunk/index.html` and `tools/netlog/index.html`
- [x] 1.2 New script hashes in `deploy/nginx.conf.example` and `deploy/htaccess.example`; `tests/deploy-headers.test.mjs` passes
- [x] 1.3 `tools/notfunk/js/export.js`: no final full stop in the record-limit error; `tests/resource-limits.test.mjs` checks one full stop

## 2. ADIF editor and validator

- [x] 2.1 `tools/adif/index.html` (English text and `data-de`) and the help: new text
- [x] 2.2 `tools/adif/js/*.js` (`tx()` pairs): new text; `tests/e2e/adif*.spec.mjs`, `tests/adif-userdef.test.mjs` and `tests/i18n.test.mjs` quote it
- [x] 2.3 `tools/shared/js/adif-validate.js`: new message text, the same codes, severities and positions; the snapshot changes in the issue hashes only

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just build`, then `just vnu`
- [x] 3.3 Affected Playwright specs through the Playwright server, or reported as not run
- [x] 3.4 `just spec-validate`, then archive the change
