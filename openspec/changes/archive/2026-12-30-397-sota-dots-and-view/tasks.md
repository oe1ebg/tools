## 1. SOTA Alerts

- [x] 1.1 `dotSize()` in `js/summits.js` beside `sotlasPointsColor()`, with the Node test "dot size: by zoom level and count" (scenarios of "Size of the dots")
- [x] 1.2 `js/map.js`: no minimum zoom level, a limit of 10,000, the size from `dotSize()`, and `markerByKey` as the set of summits with a marker
- [x] 1.3 `js/app.js`: the date fields and "today" keep the view and do not cancel the framing that the start owes
- [x] 1.4 The help in English and German, the README and the design of `sota-map`

## 2. Tests

- [x] 2.1 "Zoom level 8", "Too many", "Filter below the limit" (900 of 10,001 pass): "all summits: dots at level 8, smaller; …"
- [x] 2.2 "Few at level 10", "Many at level 10": "all summits: a filter switches the dots on …". "Zoomed out": "all summits: dots at level 8, smaller; …"
- [x] 2.3 "Remove a pin", "Alert filtered out": "all summits: the dot comes back after \"remove pin\" …"
- [x] 2.4 "Pin a dot": manual check
- [x] 2.5 "Date range change": "a kept view stays at the start; a date change and \"today\" keep the view"
- [x] 2.6 "Date change after a failed start": "after a failed start, a date change keeps the framing owed …"
- [x] 2.7 "No marker to frame": manual check
- [x] 2.8 axe-core on the map with the dots on, in light, dark and forced colours

## 3. Checks

- [x] 3.1 `just test`, `just stage`, `just vnu`
- [x] 3.2 `tests/e2e/sota-alerts.spec.mjs` in the desktop and mobile projects, through the Playwright server
- [x] 3.3 The longest task while the map moves with many dots, desktop at level 7 and phone at level 6 with the CPU slowed four times
- [x] 3.4 `just spec-validate`, then archive the change
