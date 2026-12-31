## Context

The owner decided on 2026-12-29 (#408): WebAssembly and not a JavaScript port, both models side by side, no mode selector, a result table with a lamp for each model, and links to the models and the ITU recommendations. A prototype outside the repository tested each point. The prototype results are in #408.

## Decisions

### WebAssembly of the unchanged upstream code

ITM and the P.1812 code of crc-covlib compile unchanged with emscripten. The modules have 46 kB and 45 kB. The results match the fixtures of NTIA (5 rows of `p2p.csv`) and of ITU (9 rows of 3 profiles). The test allows 0.1 dB.

Alternative: a port to JavaScript. Rejected: it would rest on 5 NTIA fixtures only, and each port error would be a wrong estimate that looks right.

Consequences:

- The policy of `sota-alerts/` needs `'wasm-unsafe-eval'`. The glue has no `eval`, and `'unsafe-eval'` stays forbidden. Only `sota-alerts/` gets it.
- Safari 15 cannot compile the modules (`'wasm-unsafe-eval'` needs Safari 16, Chrome 97 and Firefox 102). The sheet says so in text, and the rest of the tool works. The requirement "Browsers" of `accessible-ui` permits this: "If a browser or an address lacks a function, the tool SHALL use another way or SHALL say that the function is not there." No real Safari 15 was tested (open).

### P.1812 first, ITM as the second opinion

The owner decided on 2026-12-30: the table shows P.1812 first and ITM second, and the facts, the summary, the sources and the help follow this order. Reasons:

- P.1812 is steadier across the three bands.
- P.1812 includes troposcatter and ducting.
- P.1812 reacts to the ground next to the antenna. ITM does not.
- The free-path result of ITM is clipped to free space, so it cannot show the loss of flat ground next to a low antenna.

Check: ITM runs with 50 % of time, location and confidence. Mode 12 gives the same loss as mode 10 at these values. ΔN changes the loss by 2 dB at most on the test paths, and N0 does not change it.

A row is marked when the verdicts differ, or when the two margins are more than 10 dB apart. The second rule also catches rows with the same verdict, where the models still disagree on the margin.

Alternative: ITM first, as in the first version of this change. Rejected for the reasons above.

### Two models side by side

The models differ by 7 dB on free paths and by 24 dB on a deep path (2 m, 5 W, 2 dBi, antennas 2 m above ground):

| Path | Kind | ITM | P.1812 | Difference |
| --- | --- | --- | --- | --- |
| Schneeberg OE/NO-001 to Wien, 64.8 km | free | 111.8 dB | 118.8 dB | +7.0 dB |
| Windberg OE/ST-137 to Triglav S5/JA-001, 198.6 km | free | 121.3 dB | 128.7 dB | +7.4 dB |
| Windberg OE/ST-137 to Hochkönig OE/SB-007, 192.6 km | one ridge | 146.1 dB | 153.2 dB | +7.1 dB |
| Wien to Graz, 144.6 km | deep in terrain | 196.8 dB | 172.4 dB | −24.4 dB |

Alternative: one model. Rejected: on the deep path the verdicts differ, and one model alone gives false confidence. The cause of the 7 dB on free paths is not verified, so the tool does not hide it. The tool marks each row where the two words differ or the margins are more than 10 dB apart.

### Fixed ΔN 45 and N0 325

P.1812 needs the median refractivity gradient ΔN and the sea-level refractivity N0 from the digital maps of ITU. The maps are ITU copyright. No licence for redistribution exists, and ITU serves them without CORS headers. So the tool does not bundle or load them. Fixed values move the result by about 1 dB on 2 m and about 2 dB on 23 cm (one 96 km path). The model error in mountains is 10 dB and more.

Alternatives: bundle the maps (no licence), let the operator load the files (more steps for a 1 dB effect), ask ITU (open, no answer). The spec names the fixed values, so a later change is visible.

### Committed `.wasm` binaries and a test, not a build step in CI

The two modules are in the repository. `scripts/build_propagation.sh` rebuilds them in the `emscripten/emsdk` image (11 s for each). A Node test runs the modules against the fixtures of the upstream projects.

Alternative: build in CI. Rejected: the image has 806 MB, and each CI run would load it for two files that change about never. The test catches a wrong binary.

### A `hidden` region as the sheet

The sheet is a region like `#list-panel`, with `closeOnEscape()`. Alternative: Bootstrap Offcanvas. Rejected: it always sets `aria-modal`, but the operator must keep the map and the list usable beside the sheet.

### The button in the popups only

The button is in the popup of a marker and of a dot. Alternative: a button in each list row. Rejected: rows are `role="button"`, and a button inside would nest interactive elements (SC 4.1.2).

### A limit of 1000 km, and the zoom follows the step

The profile has at most 2000 samples. The zoom makes a pixel at most half a step: zoom 12 up to about 100 km, 10 at 300 km, 8 at 1000 km. A path thus needs at most about 20 tiles at each distance. Rejected: a fixed zoom 11 with a limit of 300 km (the first version), because the download then grows with the distance and the limit comes from the download and not from the models. Above 1000 km the fixed air values and the 4/3 earth say little. A path above the limit gets a note and not an error. A path above 300 km gets a sentence that the estimate describes normal conditions (owner decision, 2026-12-30).

### Requests in `api.js`

The terrain tiles load in `api.js`, like every other request. `tests/deploy-headers.test.mjs` derives the hosts from it, and a test checks that the list has no duplicates. A new host in another module would be invisible to the policy test.

### No label of the internal mode of ITM

ITM names its mode "line of sight" by the distance against the smooth-earth horizon, not by the real obstacle. A path with a ridge in the way can have this label. So the tool does not show it. The line of sight comes from the terrain profile (`pathgeom.js`).

### Validation files of P.1812

The 3 validation profiles of `eeveetza/p1812` are test fixtures. Their licence is permissive text without an SPDX name. The files probably come from ITU. The risk is low. They stay with their licence text if the owner agrees. This is an open decision of the owner, and the tests need them. If the owner says no, the P.1812 part of `tests/sota-propagation.test.mjs` needs other fixtures.

### Mapterhorn as the terrain source

Mapterhorn permits `fetch()` from any origin, and its FAQ permits use of the tile endpoint. It has no rate limit "currently", and the service runs on donated infrastructure. So the tool is polite: at most 80 tiles for a check, 6 at the same time, no repeat loads, and each tile once in a visit. The sheet credits Mapterhorn and the sources of the data (for Austria BEV and Copernicus GLO-30). Mapterhorn has no written terms for the hosted service that the prototype found.

## Follow-ups

Recorded in #408. None is in this change:

- Fine terrain tiles near the two ends (Mapterhorn has zoom 15 and 16 at some summits). P.1812 accepts uneven spacing, and ITM does not.
- The antenna position relative to the summit, with the fine tiles.
- The confidence range of ITM (10 % to 90 %) as an error bar.
- A third model for one to three clear ridges (ITU-R P.526 or Deygout).
- P.1812-8 against P.1812-7, which crc-covlib implements. The changes are not checked.

## Risks

- No test ran in a real Safari 15. The sheet says "not available" only if the browser blocks WebAssembly or lacks it.
- The models do not match logged contacts. The estimate is not a promise (open: a comparison with logs).
- Mapterhorn can add a limit. The tool shows a text for a failed tile and no estimate.

## Consequences

- `network-policy/design.md` or `sota-path-check/design.md` gets the decisions that outlive this change when the change is archived.
- The release notes name the policy change for sites with their own policy.
