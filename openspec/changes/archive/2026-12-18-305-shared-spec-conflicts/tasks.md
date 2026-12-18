## 1. Notfunk manual (conflict 10)

- [x] 1.1 `docs/notfunk-anleitung/manual/backup.de.md`, "Wiederherstellen": the warning in the words of `docs/confirm-anleitung.md`
- [x] 1.2 "Restore a split backup on another device": `tests/backup-parts.test.mjs` ("manuals: Confirm and Notfunk both warn …"), failing before the change

## 2. Confirm, Notfunk, Netlog: suggestions (conflict 21)

- [x] 2.1 `tools/shared/css/custom.css`: no `outline:none` on the focus; the ring on `:focus-visible`; a rule for forced colours
- [x] 2.2 "A suggestion with the focus": `tests/bootstrap.test.mjs` ("the focused suggestion has the focus ring …", rules and contrast in both themes), failing before the change; `tests/e2e/confirm.spec.mjs` checks the computed outline after ↓
- [x] 2.3 "A suggestion in high contrast": `tests/bootstrap.test.mjs` checks the forced-colours rule; manual check in Chromium with forced colours emulated

## 3. Slides (conflict 24, issue #161)

- [x] 3.1 `docs/static/notfunk-einfuehrung/notfunk-einfuehrung.html`: remove the Google Fonts links and the font hosts of its policy
- [x] 3.2 "The HTML slides": `tests/slides-downloads.test.mjs` ("slides: the HTML deck asks no other host"), failing before the change; manual check from `file://`
- [x] 3.3 `README.md`, `docs/notfunk-anleitung/index.de.md`, the comment in `tests/deploy-headers.test.mjs`, `openspec/specs/network-policy/design.md`

## 4. Netlog (conflict 26)

- [x] 4.1 `tools/netlog/js/lang-de.js`: "Alle Netlog-Daten endgültig löschen…"
- [x] 4.2 "Erase all Netlog data": `tests/netlog-i18n.test.mjs` ("erasing for good uses the word of the word table"), failing before the change; the scenarios of "Erasing all Netlog data" and "A deletion can be undone" keep their tests

## 5. Specs and checks

- [x] 5.1 Purpose lines of `accessible-ui`, `backup-parts` and `network-policy`: remove the open conflicts 10, 21, 24 and 26
- [x] 5.2 `just test`
- [x] 5.3 `just stage`; the browser specs of Confirm and Netlog; `just vnu`
- [x] 5.4 `just spec-validate`, then archive the change
