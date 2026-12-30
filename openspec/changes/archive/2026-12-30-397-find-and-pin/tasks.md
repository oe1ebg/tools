## 1. Shared code

- [x] 1.1 `js/location/normalize.js`: `foldText()`, and `foldName()` calls it; the location tests unchanged
- [x] 1.2 `js/dom.js`: `popover()` with an optional `onToggle(visible)`; Esc in the list focuses the field first, then closes the list
- [x] 1.3 `css/popover.css` (new) with the completion-list rules of `custom.css`; Confirm, Notfunk, Netlog and SOTA Alerts load it; the CSS tests, the order test and the offline tests

## 2. SOTA Alerts

- [x] 2.1 `js/find.js`: `summitIndex()`, `findSummits()`, `summitsInView()`, `findAlerts()`, pure
- [x] 2.2 `js/api.js`: `searchSummits()` sends no "/"; the Overpass request goes
- [x] 2.3 `js/summits.js`: `candidateFromOsmElement()` goes
- [x] 2.4 `js/app.js`: `wireFind()` on the shared `popover()`, the fallback, "find in view", the places of the rows, a choice
- [x] 2.5 `js/map.js`: `inView()`, `markFound()`, `showFound()`; `js/view.js`: `renderFindList()`, the old result cards go
- [x] 2.6 `index.html` and `style.css`: the list under the field, no "search" button and no results panel, the rings, the help in English and German
- [x] 2.7 README, AGENTS.md, `docs/data-sources.md`, `tools/shared/README.md`
- [x] 2.8 Protected: `deploy/nginx.conf.example` and `deploy/htaccess.example` without `https://overpass-api.de`

## 3. Tests

- [x] 3.1 "otscher", the three reference forms, the order: `tests/sota-alerts-find.test.mjs` and "find and pin: names and references …" (e2e)
- [x] 3.2 Callsigns with prefix and suffix: `tests/sota-alerts-find.test.mjs` ("find alerts: …") and "find and pin: alerts by callsign first …" (e2e)
- [x] 3.3 The list with the keyboard and its name in both languages: "find and pin: names and references …"
- [x] 3.4 The places of a row, the rings, a choice with and without a marker: "find and pin: names and references …" and "find and pin: alerts by callsign first …"
- [x] 3.5 "find in view": `tests/sota-alerts-find.test.mjs` ("find in view: …") and "find in view: only the summits in the view …" (e2e)
- [x] 3.6 The fallback without "/" and "find in view" without the list: `tests/sota-alerts-api.test.mjs`, "find and pin without the bundled list: …" and "summit search without the built-in list: …"
- [x] 3.7 Reflow at 320 px and 200 % with the list open, in English and German; axe-core with the list open in light, dark and forced colours
- [x] 3.8 The hosts of `sota-alerts/`: `tests/deploy-headers.test.mjs`

## 4. Checks

- [x] 4.1 `just test`, `just stage`, `just vnu`
- [x] 4.2 The SOTA browser tests in all projects, and the Confirm, Notfunk and Netlog specs, also with the single files, through the Playwright server
- [x] 4.3 `just spec-validate`, then archive the change
