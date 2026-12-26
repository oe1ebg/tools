## 1. Trial (done on 2026-12-26, results in #345 and `design.md`)

- [x] 1.1 The hiking style through Leaflet in Firefox 115 and Chrome 109, and in WebKit 15.4 as far as it can without WebGL 2: it is shown, and the markers are above it (phone and Safari 15.4: 5.2)
- [x] 1.2 Behind nginx with the changed example: the five hosts are sufficient, and `img-src` does not need `blob:`

## 2. SOTA Alerts

- [x] 2.1 `tools/sota-alerts/vendor/maplibre-gl/`: MapLibre GL 5.24.2 (CSP build, worker, CSS), `@maplibre/maplibre-gl-leaflet` 0.1.4 and the logo, pinned and unmodified, with licences; checksums in the README
- [x] 2.2 `map.js`: the layer, loaded on demand; the fallback and its warning; `store.js` keeps the choice
- [x] 2.3 Logo and credits, not covered at 320 px
- [x] 2.4 Help in German and English, `tools/sota-alerts/README.md` (with the terms of the licence), `design.md` of `sota-map`

## 3. Deployment

- [x] 3.1 `deploy/nginx.conf.example`, `deploy/htaccess.example`: the hosts and `worker-src 'self'`, only for `sota-alerts/`
- [x] 3.2 A note on the new hosts for the next release notes (in the PR description: `releases/` has no place for notes before a release)

## 4. Tests

- [x] 4.1 `tests/deploy-headers.test.mjs`: the hosts of the hiking map and the worker
- [x] 4.2 `tests/e2e/sota-alerts.spec.mjs`, with a small style as a stub: select and keep the layer, credits and logo (also at 320 px), no request and no library before it is used, the fallback without WebGL 2 and with HTTP 503, the choice after a fallback
- [x] 4.3 With the example policy, the worker loads a vector tile (a check of the page alone does not find a blocked worker): in `tests/e2e/sota-alerts.spec.mjs`, because every browser test runs under the example policy (`serve.py`, nginx in CI); without `tiles.maptoolkit.org` in the policy it fails in Chromium, Firefox and WebKit

## 5. Checks

- [x] 5.1 `just test`, `just build`, `just vnu`, `just e2e sota-alerts`
- [x] 5.2 By hand: the real service, a phone (panning and zooming are usable), Safari 15.4 if there is a device, a popup above the logo, axe-core, keyboard, 200 % zoom, both themes, forced colours. In the build run (Chromium, desktop, the example policy): the real service shows paths, labels and contour lines; the logo is reachable by Tab before the credits; at half the window (as 200 %) logo and credits do not overlap; axe-core (WCAG 2.2 A/AA) on the map in both themes and forced colours: only `link-in-text-block` on the credit links (their colours are the same for every layer; with OpenTopoMap axe cannot decide, PR). Left for the owner (PR): a phone with the preview, Safari 15.4, a popup above the logo, a screen reader
- [x] 5.3 `just spec-validate`, then archive the change
