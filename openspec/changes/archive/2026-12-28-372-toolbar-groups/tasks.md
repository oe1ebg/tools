## 1. SOTA Alerts

- [x] 1.1 `js/alerts.js`: `OFFERED_BANDS` and `bandsOffered()`
- [x] 1.2 `index.html`: the header's GitHub icon link before the help; the toolbar with the four groups, the date range and "refresh alerts"; the help, with the "unofficial" line at its start
- [x] 1.3 `style.css`: the date range below 768 px, "refresh alerts" as an icon, the icons, the hairlines of the groups, the locate control
- [x] 1.4 `js/map.js`: "locate me" as a Leaflet control below the zoom buttons, its name in both languages
- [x] 1.5 `js/app.js`: the group labels with their counts, `closeOnEscape` for the groups and the date range, `onLocate`
- [x] 1.6 `README.md`: the groups, the locate control, the header link, the new names

## 2. Tests

- [x] 2.1 "Bands and modes offered" (all scenarios): `tests/sota-alerts.test.mjs` ("bands offered: …") and the e2e test "\"filters\" offers the 12 usual bands …"
- [x] 2.2 "Filter stays visible and kept": the e2e tests "reference, filters, …" and "\"filters\" offers the 12 usual bands …; the count leaves out own callsigns"
- [x] 2.3 "Groups of the toolbar": the e2e tests "toolbar: from 1024 px …", "toolbar below 768 px: …", "toolbar from 768 px: …", "reflow: …" and the sota-i18n test of the groups
- [x] 2.4 "A group opens in place", "A panel button shows if its panel is open", "Esc closes a panel": the e2e tests "groups: …" for each group, "groups: disclosure buttons only, …", "groups: a language switch …", "toolbar below 768 px: …", and "keyboard: the Tab order with every group open"
- [x] 2.5 "Locate me" (from the keyboard): the e2e test "\"locate me\" on the map: …"; the refusal: no test, as before
- [x] 2.6 "State of the filters for the dots", "Content of a shared link", "All summits": the e2e tests "all summits: …"
- [x] 2.7 "Same area on sotl.as", "Use of the location" and the sota-requests renames: the names in the sota-i18n test; the behaviour does not change
- [x] 2.8 axe-core in light, dark and forced colours, with the groups closed and open

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`
- [x] 3.2 `sota-alerts`, `sota-i18n` and `header-layout` browser specs in all five projects
- [x] 3.3 Manual: keyboard, 320 px and 200 %, both themes, forced colours; the screen-reader spot check is in the PR
- [x] 3.4 `just spec-validate`, then archive the change
