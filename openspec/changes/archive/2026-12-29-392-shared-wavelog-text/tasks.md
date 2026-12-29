## 1. Shared modules (Confirm, Notfunk, Netlog, SOTA Alerts, ADIF editor)

- [x] 1.1 `storageui.js`, `storage.js`, `offline.js`: new text; `tests/storage.test.mjs`, `tests/e2e/offline-update.spec.mjs` and `tests/e2e/storage.spec.mjs` quote it
- [x] 1.2 `backup-parts.js`: new text with the same meaning and the same limits; `tests/backup-parts.test.mjs` and `tests/e2e/confirm.spec.mjs` quote it
- [x] 1.3 `callsignlists.js`, `placelists.js`, `places.js`: new text and the " · " separator; `tests/places.test.mjs` and `tests/e2e/notfunk.spec.mjs` quote it
- [x] 1.4 `locationui.js`, `location/index.js`, `callsearch.js`, `repeaterui.js`: no semicolon and no "ca."
- [x] 1.5 `adif.js`: three parser warnings and the "more warnings" note in English and German; `tests/adif-userdef.test.mjs`, `tests/adif-chunked.test.mjs` and `tests/adif.test.mjs` still match

## 2. Wavelog import page

- [x] 2.1 `index.html` (English text and `data-de`) and `js/app.js` (`tx()` pairs): new text; `tests/e2e/wavelog-import.spec.mjs` quotes it

## 3. Documents

- [x] 3.1 `tools/shared/README.md`, `tools/wavelog-import/README.md`, `docs/confirm-anleitung.md` and `docs/notfunk-anleitung/` quote the new text

## 4. Checks

- [x] 4.1 `just test`
- [x] 4.2 `just build`, then the new text is in the four single-file bundles
- [x] 4.3 Affected Playwright specs through the Playwright server, or reported as not run
- [x] 4.4 `just spec-validate`, then archive the change
