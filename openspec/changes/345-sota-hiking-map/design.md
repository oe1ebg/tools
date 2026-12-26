## Context

The owner decided on 2026-12-26 (#345): the hiking map of Maptoolkit is a fourth layer, and OpenTopoMap stays the default.

The decision "OpenTopoMap first, basemap.at for Austria" of `sota-map` rejected vector tiles, with MapTiler as the example: Leaflet cannot draw them, and they need a key with a quota. Maptoolkit needs no key and has no quota for a page like this one, only limits for the number of tiles in a second. So only the second library remains as a reason.

## Decisions

### Leaflet stays, MapLibre GL draws only this layer

`@maplibre/maplibre-gl-leaflet` puts a map of MapLibre into a layer of Leaflet. Markers, popups, dots and the line do not change. Alternative: MapLibre for the complete map. Rejected: all of `map.js` would be new, and without WebGL there would be no map at all.

### MapLibre GL 5, the build for a strict policy

The files `maplibre-gl-csp.js` and `maplibre-gl-csp-worker.js` have a worker from the own address, so the policy needs only `worker-src 'self'`. Alternative: version 6. Rejected: it has only ES modules, and the binding expects the global `maplibregl` when it is loaded as a script. The files are pinned and unmodified, with checksums and licences, like Leaflet.

### Load on demand

The library has about 1 MB, and its worker 0.5 MB. Only operators who use this layer load it.

### OpenTopoMap when it does not work

WebGL can be off, the service can be down, and it can end with 90 days notice. A map without a background is not useful, so OpenTopoMap comes in its place. The choice stays, because the cause can be gone at the next visit. Alternative: also change the choice. Rejected: one bad line would lose it.

### The terms of the free licence

It is for non-commercial use, without a promise that the service is available. It forbids to store tiles in advance and to use the map in print. The logo (at least 24 px, with a link) and the copyright line must be visible at all times. The tool does not store tiles and does not print the map. A site with commercial use must check the terms itself; the README says so.

### Hosts

The style asks `styles`, `tiles`, `icons` and `fonts` of `maptoolkit.org`, and `tiles.mapterhorn.com` for the terrain (checked on 2026-12-26). MapLibre loads all of them with `fetch`, so they are in `connect-src`. If the service adds a host, the policy stops a part of the map. `tests/deploy-headers.test.mjs` cannot see this, because the hosts are in the style of the service and not in our code.

## Risks

- MapLibre GL in Leaflet in the oldest supported browsers (Safari 15.4, Firefox 115, Chrome 109) and on slow phones is not proven. So a trial is the first task. If it fails, stop and ask the owner.
- `img-src` may need `blob:`. The trial shows it. If so, it is permitted only for `sota-alerts/`, and the delta of `network-policy` gets it.

## Consequences

- `sota-map/design.md` gets the new decision in place of the rejected alternative.
- #344 also changes "Complete list of requests" of `sota-requests`. The change that lands second must take the text of the first into its delta before it is archived.
