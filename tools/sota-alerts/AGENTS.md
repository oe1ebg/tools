# AGENTS.md — SOTA Alerts Map

Apply the root `AGENTS.md`. What the tool does is in the specs
[`sota-requests`](../../openspec/specs/sota-requests/spec.md),
[`sota-alerts`](../../openspec/specs/sota-alerts/spec.md),
[`sota-summits`](../../openspec/specs/sota-summits/spec.md),
[`sota-map`](../../openspec/specs/sota-map/spec.md) and
[`sota-panels`](../../openspec/specs/sota-panels/spec.md) and
[`sota-path-check`](../../openspec/specs/sota-path-check/spec.md). Before extending API usage, read the
[decision on SOTA's API terms](../../openspec/specs/sota-requests/design.md#continue-to-use-the-sota-api-with-its-terms-known).
APIs, data files, Leaflet and the code layout are in
`tools/sota-alerts/README.md`. Paths below are relative to the repository
root. This is the online-only tool for live SOTA data.

## API call inventory

Every request, its trigger and its limits:
[`sota-requests`](../../openspec/specs/sota-requests/spec.md). **A new or changed request,
trigger or limit needs a change of that spec**, in the same PR. SOTA's
volunteer-run API has no SLA: evaluate a change by its live request cost and
prefer static, build-time or stored sources.

In the code:

- Requests only in `tools/sota-alerts/js/api.js`; Leaflet makes the tile
  requests from `map.js`, and MapLibre GL's worker those of the hiking map
  (the hosts named in Maptoolkit's style). A new host needs both deployment
  examples. Keep MapLibre and its worker under `tools/sota-alerts/vendor/`:
  a worker follows the policy of its own address.
- The path check (#408) has its terrain request in `api.js` too. Its models
  are the unchanged upstream sources of crc-covlib (P.1812, first) and ITM as WebAssembly in
  `tools/sota-alerts/vendor/propagation/`. Rebuild the `.wasm` files only with
  `scripts/build_propagation.sh`. `tests/sota-propagation.test.mjs` checks
  them against the upstream fixtures. The policy of `sota-alerts/` needs
  `'wasm-unsafe-eval'` for them, and no page may get `'unsafe-eval'`. The
  specification is [`sota-path-check`](../../openspec/specs/sota-path-check/spec.md).
- SOTA calls and bundled JSON use the shared helpers in `request.js`. Keep body reading
  inside the deadlines. Do not replace the manual signal composition with
  APIs outside the root browser floor.

## Static-first summit coordinate resolution

The order of the sources, the forced refresh, the limits without the bundled
list and for shared links: [`sota-requests`](../../openspec/specs/sota-requests/spec.md).

In the code: `createSummitResolver()` in `tools/sota-alerts/js/lookup.js`
finds the positions for alerts and shared links. A pin from a search, a popup
or "find in view" keeps the position it came with (the bundled list, or the
search API without it) and does not go through it: do not add a lookup for
pins. Never call `fetchSummit()` directly, also not for shared links
(`maxLive`). `lazyRetryOnDemand()` remembers a failed load of the list; the
search and "find in view" read the same load (`loadSummitLookup` in
`app.js`). `find.js` alone decides matches and their order. `createLatest()`
guards the list of the search: every function that fills it must supersede
the work before. `searchSummits()` in `api.js` never sends "/".

## Data and rendering

- `just fetch-summits` runs `scripts/fetch_summits.py`, producing both
  `tools/sota-alerts/data/summits.json` (full records for the lazy overlay)
  and `summit-lookup.json` (compact tuples for resolution) from one CSV.
  Keep tuple parsing in sync with `lookupFromRows()` and rebuild the bundle
  after a refresh. Data shapes and rationale are in the tool README.
- Build popups/lists with shared `el()` and text nodes; API and URL input
  must not become HTML. Follow shared HTML/accessibility rules and root
  relative-asset/CSP requirements. Host changes require both deployment
  examples to be updated and verified.

## Verification

- `tests/sota-alerts.test.mjs` covers pure modules, cache/static/live order,
  force bypass, concurrency/budgets, deadlines, stale results, and share
  limits. `tests/sota-alerts-find.test.mjs` covers the search (`find.js`),
  `tests/sota-alerts-api.test.mjs` the search request.
  Run the affected Node tests (or `just test`).
- After building, run `just e2e sota-alerts` for
  `tests/e2e/sota-alerts.spec.mjs` in the supported projects. Its stubs
  assert request counts/absence as well as rendered state: static hits
  must not fetch live; hung requests, failed refresh, out-of-order search,
  and oversized shared links must retain their safeguards.
- Use `just build` and `just serve` for manual checks. Inspect the Network
  panel when changing request flows; a correct-looking map does not prove
  request budgets or lookup order. Use stubs for automated checks, and
  preserve the root browser fixture's foreign-request/error checks.
