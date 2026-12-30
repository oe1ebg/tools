## 1. Code

- [x] 1.1 `tools/sota-alerts/js/app.js`: `findCurrent` and the `enterPicksFirst` predicate of `popover()`; Enter acts only on the matches of the current text
- [x] 1.2 `tools/sota-alerts/js/api.js`: `searchText()` and `SEARCH_MIN_CHARS`; `searchSummits()` sends nothing for a part below 3 characters; `app.js` reads both, `FALLBACK_MIN_CHARS` goes
- [x] 1.3 `tools/sota-alerts/js/app.js`: a failed search keeps the matching alerts and announces the failure
- [x] 1.4 `tools/shared/js/location/normalize.js`: `foldText()` folds ø, ł, æ, ð
- [x] 1.5 `tools/sota-alerts/js/map.js`: `showFound()` calls `returnFocus()`; `app.js` `focusFieldClosed()` focuses the field and closes the list
- [x] 1.6 `tools/sota-alerts/README.md`

## 2. Tests

- [x] 2.1 Enter right after typing: "find and pin: Enter right after typing never chooses a row of the text before" (e2e)
- [x] 2.2 Short part not sent: "summit search: a part shorter than 3 characters is not sent" (`tests/sota-alerts-api.test.mjs`) and "find and pin without the bundled list: a short part is not sent; …" (e2e)
- [x] 2.3 Failed search keeps the alerts: "find and pin without the bundled list: a short part is not sent; a failed search keeps the alerts of a callsign" (e2e)
- [x] 2.4 Folds: "foldText: ø ł æ ð as o l ae d" and "find: a name with ø or ł by its plain form" (`tests/sota-alerts-find.test.mjs`)
- [x] 2.5 List closed after the card: "find and pin: after ✕ and after \"set as reference\" in the card, …" (e2e)
