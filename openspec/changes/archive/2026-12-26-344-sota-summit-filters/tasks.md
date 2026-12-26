## 1. Data

- [x] 1.1 `scripts/fetch_summits.py`: number of activations and date of the last one (`YYYY-MM-DD`) in `summits.json`, only for a count above 0; `summit-lookup.json` stays
- [x] 1.2 Full rebuild; compare Austria with the CSV

## 2. SOTA Alerts

- [x] 2.1 `summits.js`: one pure function for the filters, and the newest date
- [x] 2.2 `map.js`: the filter in `renderAllSummitsOverlay()`, before the limit
- [x] 2.3 `index.html`, `app.js`: the panel (a Bootstrap collapse, like "bands/modes"), its state and its texts in German and English
- [x] 2.4 `view.js`: activations in the popup of a dot
- [x] 2.5 `store.js`: `sota-alerts-summit-filter`; `share.js`: `pts`, `act`, `year`
- [x] 2.6 Help in German and English, `tools/sota-alerts/README.md`, `design.md` of `sota-map`

## 3. Tests

- [x] 3.1 `tests/sota-alerts.test.mjs`: each filter alone and together, the limits, the turn of the year, a list without data, the newest date, the link both ways and with invalid values
- [x] 3.2 `tests/e2e/sota-alerts.spec.mjs`: a filter switches the dots on, "never", a wrong entry, the limit of 800, markers that stay, the state of the button, the panel with the keyboard, the popup, a link, the kept filter

## 4. Checks

- [x] 4.1 `just test`, `just build`, `just test-data`, `just vnu`, `just e2e sota-alerts` (in the build run: the SOTA data built; `test-data` has no SOTA real-data check, Austria was compared with the CSV by hand; the PR lists what could not run)
- [x] 4.2 By hand: axe-core, keyboard, 320 px, 200 % zoom, both themes, forced colours (no screen-reader check in the build run)
- [x] 4.3 `just spec-validate`, then archive the change
