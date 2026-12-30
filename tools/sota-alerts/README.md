# SOTA Alerts Map

A client-side planning tool for SOTA (Summits On The Air)
activations: a map of upcoming activation *alerts* (planned activations, not
historical spots), with your own callsign(s) visually highlighted, plus the
ability to pin candidate summits (searched by name/code, not just alerted
ones) and compare distance/elevation between any two summits. The main use
case is "given what's already alerted, what summit would let me make the
most contacts?". The tool has no build step and no framework.

## Why this exists / process

**Problem:** The owner wanted to see, at a glance, which summits have an alert set for
the next few days. The owner also wanted a way to spot their own planned activations among
everyone else's, and a way to evaluate candidate summits (including ones
with no alert yet) against what is currently active.

## Specification

The specs say what the tool does. The reasons are in the `design.md` beside
each spec. This README has the fields of the APIs, the data files and their
build, Leaflet, the code layout and the measurements. When they disagree, the
spec is right.

| Spec | Subject |
| --- | --- |
| [`sota-requests`](../../openspec/specs/sota-requests/spec.md), [design](../../openspec/specs/sota-requests/design.md) | every network request, what starts it, its limits, and where a summit position comes from |
| [`sota-alerts`](../../openspec/specs/sota-alerts/spec.md), [design](../../openspec/specs/sota-alerts/design.md) | the feed, date range, times, bands and modes, own callsigns, the list, languages, what is kept |
| [`sota-summits`](../../openspec/specs/sota-summits/spec.md), [design](../../openspec/specs/sota-summits/design.md) | search, pins, reference and distance, links, shared links |
| [`sota-map`](../../openspec/specs/sota-map/spec.md), [design](../../openspec/specs/sota-map/design.md) | layers, markers, popups, "all summits", the view, the location |
| [`sota-panels`](../../openspec/specs/sota-panels/spec.md), [design](../../openspec/specs/sota-panels/design.md) | the toolbar and its groups that open in place |

## SOTA API Terms of Service — read this before extending API usage further

The terms, the decision to continue and the condition to revisit it:
[`sota-requests`, design](../../openspec/specs/sota-requests/design.md#continue-to-use-the-sota-api-with-its-terms-known).
Why there is no archive:
[`sota-alerts`, design](../../openspec/specs/sota-alerts/design.md#no-archive).

## CORS findings

What the browser may read directly, and why there is no proxy:
[`sota-requests`, design](../../openspec/specs/sota-requests/design.md#direct-requests-from-the-browser-no-proxy).

## Languages

The rules: [`sota-alerts`](../../openspec/specs/sota-alerts/spec.md). Texts are built with
`tx(en, de)` from `../shared/js/i18n.js`. Static HTML has `data-de*`, and the help has
one block per language. The saved base layer keeps its English name
(`store.js`), so a choice made before stays. In Node the language is English.
`tests/e2e/sota-i18n.spec.mjs` checks German.

## Features

What each function does is in the specs above. How some of them are made:

- **Date range:** text fields with the browser's picker from
  `../shared/js/isodate.js` ([`date-time-format`](../../openspec/specs/date-time-format/spec.md)).
- **Popups:** `map.js`. `scheduleClosePopup()` waits before it closes a popup
  that the pointer opened. `pinnedPopupKey` is the one that a click keeps open.
  The distance text is `referenceDiffText()`, the line of height, points and
  locator `summitMetaLine()` (`summits.js`). Every card has the options
  `CARD` (no pan). `positionCard()` in `map.js` runs at the level of the map
  for every card. It measures the map, the card and the visible
  `.leaflet-control` elements, and `placeCard()` and `cardMaxSize()` in
  `card-place.js` give the place and the maximum size. The CSS `translate`
  moves the card from the place that Leaflet gave it.
- **Pin colours:** CSS variables in `style.css`. The checked palette and why
  it was chosen: [`sota-map`, design](../../openspec/specs/sota-map/design.md#four-solid-colours-for-the-markers).
  The check was made with the dataviz skill's `scripts/validate_palette.js`,
  in `--pairs all` mode. The pinned and the reference row of the list have a
  left border in the same colours.
- **Search:** `doSummitSearch()` in `app.js`, with `createLatest()` from
  `request.js` so that an old answer never replaces a newer one.
- **Area search:** the tag of OpenStreetMap is documented at
  `wiki.openstreetmap.org/wiki/Key:communication:amateur_radio:sota`.
- **Bands and modes:** `parseFrequencyFacets()` in `alerts.js`.

## Data source / API notes

- Alerts: `https://api2.sota.org.uk/api/alerts` — a rolling near-term
  window, no query parameters. Fields used: `dateActivated` (UTC),
  `associationCode`, `summitCode`, `activatingCallsign`, `frequency`,
  `comments`.
- Summit coordinates: static-first from the build-time
  `data/summit-lookup.json` (see below), falling back to
  `https://api2.sota.org.uk/api/summits/{assoc}/{code}` live for whatever
  is not in it. This is typically just the odd bogus/placeholder summit code an
  alert contains. It is no longer "one call per distinct summit referenced by the
  loaded alerts".
- Summit search (for pinning candidates):
  `https://api2.sota.org.uk/api/summits/search/{term}` — same CORS policy.
  It returns full summit records (including lat/lon) directly, so pinning a
  search result needs no follow-up lookup. Note that its `summitCode` field is a
  single combined `"ASSOC/CODE"` string (unlike the alerts feed, which keeps
  `associationCode`/`summitCode` separate). `splitSummitKey()` in the
  script handles that difference.
- Deadlines, the two refresh buttons and the limits without the bundled list:
  [`sota-requests`](../../openspec/specs/sota-requests/spec.md). `request.js`
  (`withDeadline()`, `createExclusive()`) and `lookup.js` implement them.
- The tool checks responses before they replace anything: `parseAlerts()` in
  `alerts.js`, the summit shapes and `checkedRows()` in `summits.js`
  ([`sota-alerts`](../../openspec/specs/sota-alerts/spec.md),
  [`sota-requests`](../../openspec/specs/sota-requests/spec.md)).
- Times: the helpers in `format.js` build every alert time from the parts
  of the date, not with `toLocale*String`. `timeDisplayPair()` is for the
  lists, `cardTimePair()` for the cards. They share the zone labels.

## Leaflet vendoring

Leaflet **1.9.4** (`dist/leaflet.js`, `dist/leaflet.css`), downloaded from
unpkg and committed under `oe1ebg/tools/shared/vendor/leaflet/` (one copy,
shared with the confirmation log and published at `/tools/shared/`). The page references it
by relative path (not a CDN). This keeps the app shell itself free of live
external dependencies, as in the ADIF editor. OSM map tiles and
the two SOTA API endpoints are still live network calls by necessity. There
is no offline/self-hosted equivalent for map tiles or live SOTA data, so
this is the one deliberate exception.

Checksums (`shasum -a 256`), recorded for auditability:
```
db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a  leaflet.js
a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6  leaflet.css
```

Leaflet's default PNG marker images are **not** vendored. Every marker uses
an inline-SVG `L.divIcon` with a fill colour from a CSS variable for each
state ([`sota-map`](../../openspec/specs/sota-map/spec.md)), so those image assets are never
referenced.
`leaflet.css` still has stray `url(images/...)` rules for the (unused)
layers control and default marker icon. They are harmless, because the page
never applies those CSS classes to anything.

The layers: [`sota-map`](../../openspec/specs/sota-map/spec.md). Why these and not
MapTiler: [design](../../openspec/specs/sota-map/design.md#opentopomap-first-basemapat-for-austria).
The hiking map: below.
The tile path of basemap.at is `z/y/x`, not the usual `z/x/y`. A `bounds` on
the layer stops Leaflet from requests outside Austria.

**Bug found and fixed:** the initial version used a `{s}`-subdomain scheme
(`maps`/`maps1`–`maps4`.wien.gv.at`) copied from an older third-party
example. Live testing (users reported "a lot of 404s") found that
`maps1`–`maps4` do not even resolve any more (DNS `NXDOMAIN`, verified).
Only bare `maps.wien.gv.at` was ever alive, so roughly 4 out of every 5 tile
requests were failing outright. We fixed it by switching to the host and URL
template declared in the service's own live WMTS `GetCapabilities` document
(`mapsneu.wien.gv.at/basemapneu/1.0.0/WMTSCapabilities.xml`), which has no
subdomain scheme at all: `https://mapsneu.wien.gv.at/basemap/geolandbasemap/normal/google3857/{z}/{y}/{x}.png`.

OpenStreetMap's tile usage policy requires visible attribution (handled by
Leaflet's attribution control, which also carries a note that alert/summit
data comes from SOTA) and asks that automated/bulk use be avoided. This
page loads a modest number of tiles per session. It does no pre-fetching and no caching
of tiles beyond the browser's own HTTP cache.

## The hiking map (Maptoolkit) and MapLibre GL

The layer "Hiking (Maptoolkit)" / "Wandern (Maptoolkit)" (#345) shows the
style `https://styles.maptoolkit.org/hiking.json`. It has vector tiles only,
so MapLibre GL draws it inside a Leaflet layer
(`@maplibre/maplibre-gl-leaflet`). The rules:
[`sota-map`](../../openspec/specs/sota-map/spec.md) and
[`sota-requests`](../../openspec/specs/sota-requests/spec.md). The reasons:
[design](../../openspec/specs/sota-map/design.md#the-hiking-map-of-maptoolkit-as-a-fourth-layer).

In the code (`map.js`): the layer `hiking` in `LAYERS` loads the library with
`loadMaplibre()` when it is added: first a check for WebGL 2 (without it,
nothing is requested), then `maplibre-gl.css`, `maplibre-gl-csp.js`, the
binding and `maplibregl.setWorkerUrl()` for `maplibre-gl-csp-worker.js`. It
then holds the GL layer and the logo control (`maptoolkitLogo()`) while the layer is
on the map. If WebGL 2 is missing, or the library or the style does not load,
OpenTopoMap takes its place with a warning (`setMapWarning`, app.js). The
saved choice stays (Leaflet's control fires `baselayerchange` for this too,
so `fallingBack` keeps it from being saved). After the style has loaded, a
missing tile is no reason to change the map.

The library is in `vendor/maplibre-gl/` of this tool, not in
`../shared/vendor/`. A worker follows the Content Security Policy of its own
address, and only `sota-alerts/` may reach the hosts of the map
(`deploy/nginx.conf.example`). Under `shared/` the worker gets
`connect-src 'self'`, and the map shows the terrain without paths, labels and
contour lines. MapLibre's worker fetches the style's hosts:
`styles`, `tiles`, `fonts` and `icons.maptoolkit.org` and
`tiles.mapterhorn.com` (checked on 2026-12-26). They are in the service's
style, not in our code. If the service adds a host, the policy blocks a part of
the map. The Pages preview sends no policy and cannot show this.
`tests/e2e/sota-alerts.spec.mjs` checks that the worker loads a tile under
the example policy. The tests that draw the map need WebGL 2. Firefox in the
pinned Linux image (CI) has no GL driver, so these tests skip there, and Chromium and
WebKit run them.

**Vendored files** (pinned, unmodified except for the removed trailing
`sourceMappingURL` comment of the two `.js` files of MapLibre, as with
Bootstrap):

| File | From | Licence |
| --- | --- | --- |
| `maplibre-gl-csp.js`, `maplibre-gl-csp-worker.js`, `maplibre-gl.css` | npm `maplibre-gl` 5.24.2, `dist/` | BSD-3-Clause, `LICENSE-maplibre-gl.txt` |
| `leaflet-maplibre-gl.js` | npm `@maplibre/maplibre-gl-leaflet` 0.1.4 | ISC, `LICENSE-maplibre-gl-leaflet` |
| `maptoolkit-attribution.png` (227 × 72 px) | `https://www.maptoolkit.org/assets/maptoolkit-attribution.png` | Maptoolkit's logo, shown as its terms require |

npm integrity of the packages:
```
maplibre-gl@5.24.2                    sha512-DDk/s+91kHQ7FTz967meLpVdb1+H0g8Sn6izPaT7Mlm2LUcOk+VqcMjiTxoMuWsnvTnrkcIEgDSx7hIVAcqWWQ==
@maplibre/maplibre-gl-leaflet@0.1.4   sha512-k57wcndZIvq3m08g2je4pjUPGr43ffNW3j+gXbymt8Vi2l1lUERUi1UmdTZcTPN8LuDDYOMWRNBaSLwpAu02ew==
```
Checksums of the files (`shasum -a 256`):
```
df5c3fcb9ac8521947ab05dcdca47b9569e555ac1e71106d70fabb530dd57978  maplibre-gl-csp.js
34bd1258118bbe97b1676ff591eaab913703f7f32e1d8f4dea3082e6ddf50bf9  maplibre-gl-csp-worker.js
ab1e70d59ec40465bae7e7030da2f3ccf28133fd502e62bd598eefbadfd7a732  maplibre-gl.css
1e6cf8cb3eb5fd909879aa1bf36a383fb506c9a5b2dbbfababce65a294dd1fcb  leaflet-maplibre-gl.js
30905130ac5d754bcfd937c5693e2dbd7dd5cf97dc36e86a229c576bb828162e  maptoolkit-attribution.png
ee5fc05a0677eaf69601d2c7db0d9ecd6cc27c3abc1d0733bc9ed34707cf8ef2  LICENSE-maplibre-gl.txt
eaa721ba158cbeff47ad53b1035dfc26ff744df66662c93ff715c9885197ebf3  LICENSE-maplibre-gl-leaflet
```
Version 6 of MapLibre has ES modules only. The binding expects the global
`maplibregl`, so the tool stays at version 5.

**Terms of the free licence** (https://www.maptoolkit.org/tos, read on
2026-12-26). Each site that uses this bundle must check these terms itself.

- Section 4: the licence is free for projects under an OSI licence that are not a
  commercial service (this project: MIT). It is not for personal use by consumers.
- No SLA. The free licence can end with 90 days notice. Then the tool shows
  OpenTopoMap.
- The logo (at least 24 px high, with a link to `https://www.maptoolkit.org/`)
  and the copyright line must always be visible: the logo at the bottom left,
  the credits at the bottom right.
- No tiles stored in advance. The tool keeps none.
- Section 7: the map must not be used in print, PDFs or offline documents.
  So no manual and no README has a screenshot of it.

## Path check (#408)

The button "path check" / "Funkstrecke prüfen" in the popup of a summit opens a
sheet for the path between this summit and the reference. It shows the terrain
profile and an estimate for SSB, FM, CW, DV and FT8 on 2 m, 70 cm and 23 cm,
from two models side by side: ITU-R P.1812 first, and ITM (Longley-Rice) as the second opinion. The rules:
[`sota-path-check`](../../openspec/specs/sota-path-check/spec.md). The reasons:
`design.md` of the change `408-sota-path-check` (after the archive:
`openspec/specs/sota-path-check/design.md`).

**Modules** (`js/`, flat):

- `pathcheck.js` — the sheet: controller and view, built with `el()`. It holds
  the summit by key, because `renderAll()` rebuilds lists and markers.
- `propagation.js` — loads the two WebAssembly modules and calls them
  (`loadModels()`, `p1812()`, `itm()`).
- `terrain.js` — the profile from the tiles: plan, zoom, sampling (pure).
- `pathgeom.js` — earth bulge, Fresnel zone, line of sight, highest obstacle (pure).
- `linkbudget.js` — bands, modes, needed signal, margin, verdict (pure).
- `store.js` — the station values under `sota-alerts-path-station`.
- `api.js` — the terrain tile requests (`terrainTileUrl()`, `loadTerrainTiles()`).

**Request** (all in `api.js`, the list is in
[`sota-requests`](../../openspec/specs/sota-requests/spec.md)):
`GET https://tiles.mapterhorn.com/{z}/{x}/{y}.webp`, started by "path check"
only. Limits: at most 80 tiles for a check, 6 at the same time, 15 s for each
tile, one load for each tile in a visit, no request above 1000 km, and a new
check cancels the one before. A change of the band or of a station value
sends no request. The zoom follows the spacing of the samples (12 up to about
100 km, 10 at 300 km, 8 at 1000 km), so a path needs at most about 20 tiles
of about 2 to 3 MB in total.
The host is in `connect-src` already (hiking map).

**Models** (`vendor/propagation/`): `p1812.js` and `p1812.wasm` (ITU-R P.1812
from crc-covlib, MIT) and `itm.js` and `itm.wasm` (NTIA ITM, public domain in
the USA), with `LICENSE-*.txt`. Both are about 106 kB with their glue, and about
60 kB with gzip. The browser loads them when the first path check opens. The
glue is named `.js`, not `.mjs`, because servers can lack a MIME type for
`.mjs`. The server must send `application/wasm` for `.wasm`, and the policy of
`sota-alerts/` needs `'wasm-unsafe-eval'` (Chrome 97, Firefox 102, Safari 16).
Safari 15 cannot run the models. The sheet says so, and the rest of the tool
works. The focus goes to the heading of the sheet when it opens. When it
closes, the focus goes to "path check" in the popup, to the marker of the
summit, or to the map.

**Rebuild:** `scripts/build_propagation.sh` compiles both modules from the
unchanged sources under `third_party/` in the pinned `emscripten/emsdk` image
(about 11 s for each). Change the `.wasm` files only through this script.
`tests/sota-propagation.test.mjs` runs them against the fixtures of ITU and
NTIA (within 0.1 dB) and fails for a wrong binary.

**Parameters.** P.1812: 50 % time, 50 % locations, ΔN 45, N0 325, inland, no
clutter. ITM: climate 5, N_0 301, ε 15, σ 0.005, time, location and
confidence 50 %, mdvar 12 (mode 12 gives the same loss as mode 10 at these
values). The tool does not bundle the digital maps of ITU
(ITU copyright, no licence for redistribution found, no CORS headers), so ΔN
and N0 are fixed. The effect is about 1 dB on 2 m and about 2 dB on 23 cm.

**Why P.1812 is first.** It is steadier across the three bands, includes
troposcatter and ducting, and reacts to the ground next to the antenna. The
free-path result of ITM is clipped to free space. ITM is the second opinion.

**Limits of the estimate.** The models differ: about 7 dB on free paths (P.1812
counts flat ground next to a low antenna as an obstacle, and the terrain grid
makes nearly every summit flat for one step), and more than 20 dB on a path
deep in terrain. The sheet shows both. It marks a row (left border and a "≠"
note) when the verdicts differ or the margins are more than 10 dB apart. The estimate has no clutter, no antenna
pattern, no heading, and no HF, 6 m or 4 m. The error of a model on an
obstructed path is 10 dB or more. It is an estimate and no promise. The sheet does
not show the internal mode of ITM, because it names "line of sight" by the
horizon of the smooth earth and not by the real obstacle.

**Credits.** Terrain: [Mapterhorn](https://mapterhorn.com/attribution) with
its sources (for Austria BEV, CC BY 4.0, and Copernicus GLO-30). NTIA made ITM.
The Communications Research Centre Canada made crc-covlib. The sources of the
data: `docs/data-sources.md`.

**Follow-ups** (#408): fine terrain tiles near the ends, the antenna position
relative to the summit, the confidence range of ITM, a third model for single
ridges, and P.1812-8 against the P.1812-7 that crc-covlib implements.

## Geolocation

The rules: [`sota-map`](../../openspec/specs/sota-map/spec.md), reasons in its
[design](../../openspec/specs/sota-map/design.md#the-location-only-after-a-click).
`tryGeolocate()` and `geolocationAllowed()` in `app.js`. Without
`navigator.permissions` (Safari before 16) only the button asks.

## Remembering your last view

The rules: [`sota-map`](../../openspec/specs/sota-map/spec.md). `loadMapView()` and
`saveMapView()` in `store.js`. The parameter `fitView` of `renderAll()` says
if a change may move the map.

## "View on sotl.as"

[`sota-map`](../../openspec/specs/sota-map/spec.md). `sotlasMapUrl()` in `summits.js`. The
address has `lat,lon` in this order (sotl.as turns it round for Mapbox GL).
We checked this in the router of `manuelkasper/sotlas-frontend` and with the live site.

## Static-first summit lookup — near-zero live per-summit API traffic

`oe1ebg/scripts/fetch_summits.py` (the same build-time script behind the "all
summits" overlay, below) also writes `oe1ebg/tools/sota-alerts/data/summit-
lookup.json`: a small, keyed sibling of `summits.json` — `[key, lat, lon,
name, altM, points, bonusPoints]` tuples rather than one object per summit.
It is ~9.8MB, compared with ~17.7MB for the same fields, purely because it does not repeat key names
per entry. The order of the sources, the limits, "reload summit data" and
shared links: [`sota-requests`](../../openspec/specs/sota-requests/spec.md), reasons in its
[design](../../openspec/specs/sota-requests/design.md#stored-and-bundled-positions-first-the-sota-api-last).
All of them go through `resolveSummits()` (`js/lookup.js`).

Verified live (in a headless-Chromium session against a full alert load,
~470 distinct summits across the whole rolling-window feed, including
alerts outside the default date filter): **1 live per-summit call fired**,
for exactly the one bogus code above. Everything else resolved from the
static file. Before this, a cold cache meant a live call *per distinct
summit*. An API-load audit showed that this was the single largest source of live SOTA API traffic this
tool generated (see git history for
`oe1ebg/tools/sota-alerts/AGENTS.md`).

## "All summits" overlay — every SOTA summit, zero live SOTA API traffic

What the overlay shows and its limits: [`sota-map`](../../openspec/specs/sota-map/spec.md),
[design](../../openspec/specs/sota-map/design.md#all-summits-from-the-bundled-list-with-limits).
Why the list is made at build time:
[`sota-requests`, design](../../openspec/specs/sota-requests/design.md#the-list-of-summits-is-made-when-the-site-is-built).

`oe1ebg/scripts/fetch_summits.py` downloads the CSV server-side (no CORS
issue there, because it is not a browser request), trims each row to just
`{key, name, lat, lon, altM, points, bonusPoints, activations,
lastActivated}` (`bonusPoints` omitted when zero; `activations` from
`ActivationCount` and `lastActivated` from `ActivationDate` as `YYYY-MM-DD`,
both only for a summit with at least one activation, so a missing count
means never activated), drops summits outside their `ValidFrom`/`ValidTo` window, and
writes the result to `oe1ebg/tools/sota-alerts/data/summits.json` — a
same-origin static asset shipped with the site. Live-tested: ~182,000 CSV
rows → 172,121 currently-valid summits → 16.2MB JSON (3.2MB gzipped).

Bonus points are real per-summit data, not derivable from the points tier
alone — checked live against the raw CSV: a fixed +3 bonus shows up across
*every* points tier (1/2/4/6/8/10), affecting 96,282 of the 172,121 valid
summits, not tied to any one tier. `summitMetaLine()` shows them
alongside the base points (`"10 pts (+3 bonus)"`) wherever the tool uses that helper.
In practice this only ever appears on "all summits" overlay
entries, because the per-summit and search API endpoints used for alerts/
pinned-candidate summits elsewhere in the app do not expose bonus points at
all (checked live: absent from both response shapes).

**Caching across builds**: re-downloading 24MB on every routine rebuild
during development would be its own kind of "too much traffic". So the
script caches the raw CSV (keyed by mtime, 7-day max age matching SOTA's
own weekly refresh cadence. Set `SOTA_SUMMITS_FORCE_REFRESH=1` to bypass it)
in `oe1ebg/.cache/sota-summits/`. The `oe1ebg/Dockerfile` mounts it as a BuildKit cache volume
(`RUN --mount=type=cache,target=/srv/oe1ebg/.cache/sota-summits`,
the same pattern that the Dockerfile already uses for `uv`'s cache, Zensical's own build
cache, and JupyterLite's cache), so it survives across image rebuilds
without being baked into the image itself. `just fetch-summits` (and
anything that depends on it: `just serve`, `just build`, `just preview`)
regenerates it locally the same way, using a plain gitignored directory
instead of a BuildKit mount. The build splits fetching into `fetch-notebooks` +
`fetch-summits` specifically so `just serve` (the fast, Markdown-only dev
server) can depend on just the cheap/cached `fetch-summits` step. This
tool needs that data to work at all, but pulling in the much heavier
notebook-fetch pipeline just for that would defeat the point of `serve`
being the fast path. `just build`/`just preview`/`docker build` all still
run both.

**Filters** (#344): the line of "all summits" in the group "summits" narrows the dots by points
(min/max of the tiers 1–10, without the bonus), number of activations
(min/max, "never") and activation this year by anyone (UTC). What a valid
filter is and which dot passes it is in `summits.js`
(`normalizeSummitFilter()`, `summitFilterPredicate()`). `store.js` keeps it
as `sota-alerts-summit-filter`, and `share.js` writes it as `pts`, `act` and
`year`. `map.js` applies it in `renderAllSummitsOverlay()` before the limit
of 10,000. `dotSize()` in `summits.js` sets the size of a dot. `markerByKey`
in `map.js` holds the summits that have a marker, and these get no dot. A
list in which no summit has `activations` is from an older build.
Then the activation filters do not act, and the group says so. The counts
and dates are as old as the build of the list. The group shows the newest
date. `summit-lookup.json` has no activations.

**Rendering**: filtering the full dataset by the current viewport bounds is a
plain array `.filter()`. It takes ~3ms for a regional view over the full
172k-summit set, so the tool needs no spatial index. Markers are `L.circleMarker`s
routed through one shared `L.canvas()` renderer rather than Leaflet's
default per-marker SVG, which visibly lags when the map holds hundreds of
them.

**Dot colours**: `sotlasPointsColor()` has the values of sotl.as's own map
style JSON (`src/assets/basemapat.json` in `manuelkasper/sotlas-frontend`,
the layer `summits_circles_all`). Checked against the live dataset: every
summit's `points` is one of the six values that layer defines.

## Shareable link

What a link has and what happens when it is opened:
[`sota-summits`](../../openspec/specs/sota-summits/spec.md),
[design](../../openspec/specs/sota-summits/design.md#a-link-is-readable-text). Its limits:
[`sota-requests`](../../openspec/specs/sota-requests/spec.md). `share.js` writes and reads the
query (`?from=…&to=…&ref=…&pins=…&bands=…&modes=…&pts=…&act=…&year=…`,
with the summit filter's ranges as `min-max` and an open side empty: `act=-3`).
`URLSearchParams`
encodes the `/` of the references. `applySharedStateFromUrl()` in `app.js`
applies it.

## Files

- `index.html` — the page. It loads `js/app.js` as an ES module, so serve
  it over http (`just serve` / `just preview` from the repo
  root). The `data/` lookups never worked from `file://` anyway. There is
  no single-file version, because the tool needs the network (SOTA API, tiles).
- `js/` — plain ES modules, like the ADIF editor's:
  - `app.js` — state, rendering order, toolbar, start-up
  - `api.js` — every network request (the list is in
    [`sota-requests`](../../openspec/specs/sota-requests/spec.md))
  - `request.js` — request deadlines, "latest wins" for the search panel,
    one-at-a-time refreshes (pure)
  - `lookup.js` — the static-first summit resolver and the lazy loads
  - `alerts.js` — normalising the feed, date window, grouping, band/mode
    facets and the bands that "filters" always offers (`OFFERED_BANDS`),
    own callsigns (pure)
  - `format.js` — UTC/local times, the one-line alert summaries (pure)
  - `summits.js` — summit shapes, meta line, distance/elevation to the
    reference, points colours, links, the filters of "all summits" (pure)
  - `share.js` — the share link's query string, both ways, with the pin
    validation and limits (pure)
  - `store.js` — what the tool keeps in `localStorage` (via `../shared/js/prefs.js`)
  - `warnings.js` — the `#warnings` box: what it shows, and which warnings
    the operator closed (in memory only)
  - `view.js` — popups, lists, search results, facets, status bar, built
    with `el()` (no HTML strings)
  - `card-place.js` — the place of a card in the map, clear of the
    controls (pure)
  - `map.js` — Leaflet: base layers (with the hiking map), markers,
    distance line, "all summits" overlay, the "locate me" control below the
    zoom buttons (its action is `onLocate` from `app.js`)
- Tests: `tests/sota-alerts.test.mjs` (node, the pure modules, the
  resolver's order/`force`/pool/budget rules, deadlines, stale-result
  guards, the summit filters), `tests/sota-summits-build.test.mjs` (the
activation fields of `fetch_summits.py`), `tests/e2e/sota-alerts.spec.mjs` (Playwright, SOTA API and
  tiles stubbed: also a hung request, a failed refresh, stale searches and
  a shared link over the limits).
- Look: Bootstrap 5.3 (`../shared/vendor/bootstrap/`, CSS and JS bundle)
  with the shared theme (`../shared/README.md`, "Theme and CSS"). The
  toolbar has four groups (#372) with the shared disclosure look:
  "filters" and "summits" are Bootstrap collapses, each directly
  after its button in the DOM and shown below the row (`.order-last`).
  "share" is a Bootstrap dropdown over the map (#400). Its auto-close is
  "outside", and `closeShareMenu()` in `app.js` closes it after a choice.
  The page shows and hides the list with `hidden`, because it stands beside
  the map. The callsign field is at the top of the list.
  `style.css` gives the buttons of the toolbar and the control rows of the
  groups (`.panel-row`) the height of a small field.
  The date range is between "filters" and its collapse: below 768 px
  `style.css` shows it only while "filters" is open, and Esc there closes
  "filters". `setGroupLabel()` in `app.js` writes the label with its count
  and keeps the icon. The header has the GitHub link as an icon inside
  `.hdr-controls`, directly before the help (only in this tool), and the
  "unofficial" line is at the start of the help.
  "controls" (#373) is before the GitHub link. Its `aria-controls` names
  everything that folds in: `#controls-area` (the toolbar, the status line
  and the search results), the three switches and the GitHub link.
  `setControlsOpen()` in `app.js` sets `hidden` on each of them and on
  `#fold-summary`, and calls Leaflet's `invalidateSize()`. The GitHub link
  stands after the button, so it gets Bootstrap's `.invisible` and keeps
  its room: the button keeps its place. The title shows from 992 px, so
  the open header is one line from 768 px. Leaflet itself
  sees only a change of the window. `trackExpanded()` sets `aria-expanded`
  from `#controls-area`. The renderers that own the facts also fill the
  summary: `updateStats()` the number of alerts, `renderAlertsAge()` the
  sign for old alerts, and `renderFilterCounts()` the counts of the group
  buttons and the filter sign. Below 768 px `style.css` keeps "controls" on
  the first line of the shared phone header.
  `style.css` — only what Bootstrap lacks: the window-high layout, the map,
  the pins, the popups and the list's rows.
- `../shared/vendor/leaflet/` — vendored Leaflet 1.9.4 (`leaflet.js`,
  `leaflet.css`, `LICENSE`), shared with the confirmation log.
- `vendor/maplibre-gl/` — MapLibre GL, its binding for Leaflet and the logo
  of Maptoolkit, for the hiking map only (above).
- `vendor/propagation/` — the two WebAssembly models of the path check
  (above).

`scripts/build_site.py` copies this directory into the bundle
(`site/tools/sota-alerts/`) at build time without its Markdown files, and
writes `build-info.js` there: `self.SOTA_BUILD = { commit, release }`, shown
at the foot of the help ("v0.7.0 · commit abc1234", with the release only in a
build of a version tag). On a dev server without a build, the file is missing and
the help says "commit dev".

## Known gaps (not implemented — flag if you want these)

- No historical or spot data, only alerts (planned activations):
  [`sota-alerts`, design](../../openspec/specs/sota-alerts/design.md#no-archive).
- The comparison of callsigns is a heuristic
  ([`sota-alerts`, design](../../openspec/specs/sota-alerts/design.md#longest-part-of-a-callsign)).
- No marker clustering. This is fine at current SOTA alert volumes (tens to low
  hundreds of summits in a rolling window). Revisit it if that
  changes substantially.
- No true "browse all summits" from SOTA's own API. Search-and-pin plus
  the OSM/Overpass "find in view" feature (see Features above) cover this
  partially. A real bulk/region listing endpoint does not appear to exist on
  `api2.sota.org.uk` itself.
- **Overpass availability and client identification:** the rules are in
  [`sota-requests`](../../openspec/specs/sota-requests/spec.md), the reasons in its
  [design](../../openspec/specs/sota-requests/design.md#overpass-gets-the-origin-as-referrer).
  A stock `curl`/Node request can get HTTP 406 without CORS headers. That
  does not establish that a normal browser request fails. Checked again
  on 2026-10-10: an identifying script User-Agent passed the rejection but
  received HTTP 504 with CORS headers because the server was busy.
  A subsequent live Chromium test of the updated client request from
  `localhost` sent an origin-only Referer and received HTTP 200, JSON and
  `Access-Control-Allow-Origin: *` for a tiny bounding box.
  Stubbed tests verify request handling. They do not guarantee the live
  service is available.
- No S2S (summit-to-summit) QSO-level data or chaser locator information.
  We investigated this, and it does not appear to be available through any public,
  unauthenticated SOTA endpoint (the "spots" endpoint itself is
  mid-deprecation and returns placeholder data on both the old and new
  API hosts as of this writing). Your own ADIF log more likely holds your own QSOs-with-locators
  data, and the ADIF editor is a better fit for that data than this tool fetching it from SOTA.

## License

Leaflet is BSD-2-Clause (see `../shared/vendor/leaflet/LICENSE`). MapLibre GL
is BSD-3-Clause and its binding ISC (`vendor/maplibre-gl/`). The logo is
Maptoolkit's. ITM (NTIA, public domain in the USA, acknowledgement kept) and
crc-covlib (MIT, Communications Research Centre Canada) are in
`vendor/propagation/` with their licence files. The rest of this page is under
the MIT licence of the repository.
