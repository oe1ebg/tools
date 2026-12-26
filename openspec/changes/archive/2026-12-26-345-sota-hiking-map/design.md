## Context

The owner decided on 2026-12-26 (#345): the hiking map of Maptoolkit is a fourth layer, and OpenTopoMap stays the default.

The decision "OpenTopoMap first, basemap.at for Austria" of `sota-map` rejected vector tiles, with MapTiler as the example: Leaflet cannot draw them, and they need a key with a quota. Maptoolkit needs no key and has no quota for a page like this one, only limits for the number of tiles in a second. So only the second library remains as a reason.

## Decisions

### Leaflet stays, MapLibre GL draws only this layer

`@maplibre/maplibre-gl-leaflet` puts a map of MapLibre into a layer of Leaflet. Markers, popups, dots and the line do not change. Alternative: MapLibre for the complete map. Rejected: all of `map.js` would be new, and without WebGL 2 there would be no map at all.

### MapLibre GL 5, the build for a strict policy

The files `maplibre-gl-csp.js` and `maplibre-gl-csp-worker.js` have a worker from the own address, so the policy needs only `worker-src 'self'`. Alternative: version 6. Rejected: it has only ES modules, and the binding expects the global `maplibregl` when it is loaded as a script. The files are pinned and unmodified, with checksums and licences, like Leaflet.

### The library is under `sota-alerts/`

A worker follows the policy of its own file, not of the page. Under `tools/shared/vendor/`, where Leaflet is, it gets the default policy with `connect-src 'self'`. In the trial this blocked all vector tiles: the terrain was there, but no paths, labels and contour lines. Under `tools/sota-alerts/vendor/maplibre-gl/` it gets the policy of this tool. Alternative: a rule for the worker's file in the two examples. Rejected: the hosts would then be permitted outside `sota-alerts/`.

### Load on demand

The library has about 1 MB, and its worker 0.5 MB. Only operators who use this layer load it.

### OpenTopoMap when it does not work

WebGL 2 can be missing, the service can be down, and it can end with 90 days notice. A map without a background is not useful, so OpenTopoMap comes in its place. The choice stays, because the cause can be gone at the next visit. Alternative: also change the choice. Rejected: one bad line would lose it.

WebGL 1 is not sufficient, although MapLibre GL 5 starts with it: a shader for the layer `water_bathymetry` of the style does not compile, and the map stays empty. So the tool checks for WebGL 2 before it loads the library.

### The terms of the free licence

The terms (https://www.maptoolkit.org/tos, read on 2026-12-26) permit projects with an OSI licence that are not a commercial service. This project has the MIT licence. They also exclude personal use by consumers, so the owner asks Maptoolkit before the release if the tool is permitted. The service comes without a promise that the service is available. It forbids to store tiles in advance and to use the map in print, in PDFs and in offline documents, so no manual has a screenshot of it. The logo (at least 24 px, with a link) and the copyright line must be visible at all times. The tool does not store tiles and does not print the map. Each site that uses the bundle must check the terms itself; the README says so.

The logo is the official file `maptoolkit-attribution.png`, unmodified and in the bundle, in a control of Leaflet at the bottom left. The credits stay at the bottom right, as the terms require. Alternative: `@maptoolkit/leaflet-logo`. Rejected: a dependency for one picture with a link.

### Hosts

The style asks `styles`, `tiles`, `icons` and `fonts` of `maptoolkit.org`, and `tiles.mapterhorn.com` for the terrain (checked on 2026-12-26, also in the trial). `img-src` does not need `blob:`. MapLibre loads all of them with `fetch`, so they are in `connect-src`. If the service adds a host, the policy stops a part of the map. `tests/deploy-headers.test.mjs` cannot see this, because the hosts are in the style of the service and not in our code.

## Risks

- The trial of 2026-12-26 (results in #345) showed the complete map in Chrome 109, Firefox 115, and current Chrome and WebKit. A phone and a real Safari 15.4 are not tested. The WebKit 15.4 of the trial had no WebGL 2; without the layer `water_bathymetry` it showed the map.
- The preview on GitHub Pages sends no policy, so it cannot show a blocked worker. Only the tests with the example policy can.

## Consequences

- `sota-map/design.md` gets the new decision in place of the rejected alternative.
- The delta of `sota-requests` has the text of #344, which landed first.
