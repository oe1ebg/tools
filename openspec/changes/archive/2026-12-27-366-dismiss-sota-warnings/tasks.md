## 1. SOTA Alerts

- [x] 1.1 `js/warnings.js`: a ✕ on each warning; closed warnings in memory; `render(key, items, msg)` for render warnings, `add(msg, key)` only for event warnings; a close removes only its row and moves the focus
- [x] 1.2 `js/app.js`: the position, range and past-range warnings through `render()` with their items; the focus target `#map`
- [x] 1.3 `style.css`: the ✕ at least 24×24 px, 44 px with a coarse pointer
- [x] 1.4 Help (EN and DE) and `README.md`

## 2. Tests (`tests/e2e/sota-alerts.spec.mjs`)

- [x] 2.1 "Close a warning", "Position warning after a filter change, a language change and a refresh", "A summit is added", "Reload": "a closed position warning stays closed for the same summits and comes back for another one; not kept after a reload" (also the name in German and English, the target size, the map gets the space)
- [x] 2.2 "Close one of two", "Range warning": "closing one of two warnings from the keyboard: …" (the other row is the same node)
- [x] 2.3 "Failed refresh again": "a closed warning about a failed refresh comes back when the refresh fails again; the status line still says so"
- [x] 2.4 The existing checks of the warning text read the text without the ✕

## 3. Checks

- [x] 3.1 `tests/e2e/sota-alerts.spec.mjs` and `sota-i18n.spec.mjs` in chromium, webkit, mobile-chromium, mobile-webkit
- [x] 3.2 `just vnu`, axe-core on the SOTA page with a warning, keyboard, 320 px, both themes, forced colours
- [x] 3.3 `just spec-validate`, then archive the change
