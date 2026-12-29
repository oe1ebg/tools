## 1. Specs

- [x] 1.1 `netlog-rounds`: "My state in the round" says "the scenarios"; its tests stay
- [x] 1.2 `sota-map`: rewrite the WHEN and THEN of "No marker to frame"; manual check against `tools/sota-alerts/js/map.js` (`setView` on `state.userLocation` when there are no bounds); the `Tests:` line says "no test"
- [x] 1.3 `adif-editor`: split the THEN of "Load the page again without a network"; the AND is covered by `tests/e2e/offline.spec.mjs` ("adif-editor.html runs from file://"); the missing service worker is a manual check (no registration in `tools/adif/`)
- [x] 1.4 `sota-alerts`: "status bar" in "Failed refresh again"; its test stays ("a closed warning about a failed refresh …")
- [x] 1.5 Each modified requirement stays below 500 characters, `Tests:` line included

## 2. Other documents

- [x] 2.1 `openspec/specs/backup-parts/design.md`: both manuals warn about older versions (`tests/backup-parts.test.mjs`)
- [x] 2.2 `openspec/specs/netlog-rounds/spec.md`: remove the copy "The texts" from "The speaking order follows the list" in the main spec (see proposal); "A paused station is skipped" stays
- [x] 2.3 `tools/netlog/README.md`, "My Turn": state the order of the queue once

## 3. Checks

- [x] 3.1 `just spec-validate`, then archive the change
