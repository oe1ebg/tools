## 1. Trial (first; stop and ask the owner if it fails)

- [ ] 1.1 The hiking style through Leaflet in Safari 15.4, Firefox 115 and Chrome 109, and on a phone: it is shown, panning and zooming are usable, the markers are above it
- [ ] 1.2 Behind nginx with the changed example: the hosts that it uses, and if `img-src` needs `blob:`

## 2. SOTA Alerts

- [ ] 2.1 `tools/shared/vendor/`: MapLibre GL 5 (CSP build, worker, CSS) and `@maplibre/maplibre-gl-leaflet`, pinned and unmodified, with licences; checksums in the README
- [ ] 2.2 `map.js`: the layer, loaded on demand; the fallback and its warning; `store.js` keeps the choice
- [ ] 2.3 Logo and credits, not covered at 320 px
- [ ] 2.4 Help in German and English, `tools/sota-alerts/README.md` (with the terms of the licence), `design.md` of `sota-map`

## 3. Deployment

- [ ] 3.1 `deploy/nginx.conf.example`, `deploy/htaccess.example`: the hosts and `worker-src 'self'`, only for `sota-alerts/`
- [ ] 3.2 A note on the new hosts for the next release notes

## 4. Tests

- [ ] 4.1 `tests/deploy-headers.test.mjs`: the hosts of the hiking map and the worker
- [ ] 4.2 `tests/e2e/sota-alerts.spec.mjs`, with a small style as a stub: select and keep the layer, credits and logo (also at 320 px), no request and no library before it is used, the fallback without WebGL and with HTTP 503, the choice after a fallback
- [ ] 4.3 `tests/e2e/deploy.spec.mjs`: the worker with the example policy

## 5. Checks

- [ ] 5.1 `just test`, `just build`, `just vnu`, `just e2e sota-alerts`
- [ ] 5.2 By hand: the real service, a popup above the logo, axe-core, keyboard, 200 % zoom, both themes, forced colours
- [ ] 5.3 `just spec-validate`, then archive the change
