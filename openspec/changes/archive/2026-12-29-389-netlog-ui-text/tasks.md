## 1. Netlog

- [x] 1.1 `lang-en.js` and `lang-de.js`: new text for each value that breaks a rule of "Writing"; the same keys and placeholders (`tests/netlog-i18n.test.mjs`, "German and English have the same keys and placeholders")
- [x] 1.2 The words of the word table stay (`tests/netlog-i18n.test.mjs`, "erasing for good uses the word of the word table")
- [x] 1.3 `index.html`: the fallback text and attributes equal `lang-en.js` (`tests/netlog-i18n.test.mjs`, "index.html fallback text equals the English table")
- [x] 1.4 No exported value changes (`tests/netlog-export.test.mjs`, `tests/netlog-statsexport.test.mjs`, `tests/netlog-backup.test.mjs`)

## 2. Specs

- [x] 2.1 `netlog-backup`, `netlog-export`, `netlog-keyboard`, `netlog-notes`, `netlog-saving`, `netlog-stations`, `netlog-statistics`: the quoted texts are the new texts; the tests of each requirement stay
- [x] 2.2 A grep of `openspec/specs`, `tests` and `docs/netlog-anleitung.md` finds no old text

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just stage`, `just vnu`, and the Netlog browser specs, or the PR says which did not run
- [x] 3.3 `just spec-validate`, then archive the change
