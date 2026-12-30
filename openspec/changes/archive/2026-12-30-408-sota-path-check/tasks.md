## 1. Propagation models (SOTA Alerts)

- [x] 1.1 `third_party/propagation/`: sources of NTIA ITM and crc-covlib (P.1812) with their licences, pinned. `scripts/build_propagation.sh` builds both modules in the pinned `emscripten/emsdk` image
- [x] 1.2 `tools/sota-alerts/vendor/propagation/`: `itm.js`, `itm.wasm`, `p1812.js`, `p1812.wasm` and `LICENSE-*.txt`
- [x] 1.3 `js/propagation.js`: `loadModels()`, `itm()`, `p1812()` with the parameters of "The models"
- [x] 1.4 Test, scenario "Fixtures": `tests/sota-propagation.test.mjs` ("ITM: every row …", "P.1812: every row …")
- [x] 1.5 Decide with the owner on the validation files of `eeveetza/p1812` (keep with licence text, or other fixtures)

## 2. Terrain and estimate (SOTA Alerts)

- [x] 2.1 `js/terrain.js`, `js/pathgeom.js`, `js/linkbudget.js`, `js/store.js`, `js/api.js` (`terrainTileUrl`, `loadTerrainTiles`)
- [x] 2.2 Test, scenarios "Zoom", "Summit higher than its tile", "Step", "1001 km", "1000 km", "Too many tiles": `tests/sota-pathcheck.test.mjs` ("tile plan: …", "too-long above 300 km …", "bilinear …")
- [x] 2.3 Test, scenarios "Noise figure and SNR", "SSB on 2 m", "Lower power", "Limits", "Rows": `tests/sota-pathcheck.test.mjs` ("worked example: …", "verdict limits: …", "the lower power …", "FM and DV …")
- [x] 2.4 Test, scenarios "Free-space loss", "Blocked path" (the geometry), "Ground near the ends": `tests/sota-pathcheck.test.mjs` ("free-space loss", "earth bulge …", "first Fresnel …", "a flat 10 km …", "ground within …")
- [x] 2.5 Test, scenarios "Kept" (the store), "Damaged storage": `tests/sota-pathcheck.test.mjs` ("path station: …")
- [x] 2.6 Test, scenarios "Same tile again", "New check cancels the old one", "A tile fails" (error codes), "Timeout": `tests/sota-pathcheck.test.mjs` ("loadTerrainTiles: …")

## 3. The sheet (SOTA Alerts)

- [x] 3.1 `js/pathcheck.js`, `style.css`, `index.html` (`#path-panel`, help): sheet, band switch, table, scale, marks, chart, facts, station values, notes, and the button in both popups (`view.js`)
- [x] 3.2 Help in German and English, `tools/sota-alerts/README.md`
- [x] 3.3 E2E, scenarios "Popup of a summit", "Reference or no reference": `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "no reference: …")
- [x] 3.4 E2E, scenarios "Open", "Phone", "Esc", "Tab order", "Reference cleared": `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "phone: …", "Esc closes the sheet …")
- [x] 3.5 E2E, scenarios "Change the band", "No check, no request", "Switch", "German number": `tests/e2e/sota-pathcheck.spec.mjs` ("a change of band: …", "no reference: …", "German and English; …")
- [x] 3.6 E2E, scenarios "Header", "Both models", "Different verdicts", "Same verdict, far apart", "Summary", "Blocked": `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "a blocked path: …")
- [x] 3.7 E2E, scenarios "A tile fails", "Timeout", "1001 km", "Reset", "Kept", "Invalid value", "Copy the link": `tests/e2e/sota-pathcheck.spec.mjs` ("a failing tile: …", "a tile that …", "a path above 300 km: …", "station values stay …", "the share link has neither …")
- [x] 3.8 E2E, scenarios "Cell", "Narrow", "320 px": `tests/e2e/sota-pathcheck.spec.mjs` ("axe-core WCAG 2.2 …", "phone: …")
- [x] 3.10 Manual check of the requirement "What stays in this browser": the name `sota-alerts-path-station`, and "Path check not kept"

## 4. Deployment

- [x] 4.1 `deploy/nginx.conf.example`, `deploy/htaccess.example`: `'wasm-unsafe-eval'` for `sota-alerts/` only, and `application/wasm` for `.wasm`
- [x] 4.2 Test, scenarios "WebAssembly of the path check", "Other pages": `tests/deploy-headers.test.mjs` ("only the SOTA Alerts policy has …"), `tests/e2e/deploy.spec.mjs` ("security headers on pages, assets and errors")
- [x] 4.3 Test, scenario "All requests" of "Complete list of requests": `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly …")
- [x] 4.4 A note for the next release notes in the PR description: the policy of sites with their own policy

## 5. Documentation

- [x] 5.1 `README.md` (licences, deployment), `docs/data-sources.md` (terrain, models), `tools/sota-alerts/README.md`, `tools/sota-alerts/AGENTS.md`

## 6. Checks

- [x] 6.1 `just test`, `just build`, `just vnu`, `just e2e sota-alerts` and the new spec in the supported projects
- [x] 6.3 Rebuild and check the served variant with the example policy (`just serve`), and the size of the bundle
- [x] 6.4 `just spec-validate`, then `just spec archive 408-sota-path-check --yes`

## Not checked in this change

No test covers these scenarios and checks, and nobody did them by hand. Issue #408 lists them for the owner.

- Manual check, scenarios "Popup of a dot", "New reference", "Safari 15", "P.1812 does not load", "ITM without a result", "Canvas noise", "Storage blocked", "Far outside the scale", "Cell" contrast, "Narrow" at 1399 px, "Sources" (links), "English" and "German" (the notice), "Help"
- By hand: axe-core (WCAG 2.2 A/AA) on the sheet with realistic data, keyboard only, 320 px and 200 % zoom, both themes and forced colours, a screen reader (VoiceOver or NVDA), a real Safari 15 if there is a device
