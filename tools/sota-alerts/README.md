# SOTA Alerts Map

A client-side planning tool for SOTA (Summits On The Air)
activations: a map of upcoming activation *alerts* (planned activations, not
historical spots), with your own callsign(s) visually highlighted, plus the
ability to pin candidate summits (searched by name/code, not just alerted
ones) and compare distance/elevation between any two summits — the main use
case being "given what's already alerted, what summit would let me make the
most contacts?". No build step, no framework.

## Why this exists / process

**Problem:** wanted to see, at a glance, which summits have an alert set for
the next few days, with a way to spot your own planned activations among
everyone else's, and a way to evaluate candidate summits (including ones
with no alert yet) against what's currently active.

## Specification

What the tool does is in the specs; the reasons are in the `design.md` beside
each one. This README has the fields of the APIs, the data files and their
build, Leaflet, the code layout and the measurements. When they disagree, the
spec is right.

| Spec | Subject |
| --- | --- |
| [`sota-requests`](../../openspec/specs/sota-requests/spec.md), [design](../../openspec/specs/sota-requests/design.md) | every network request, what starts it, its limits; where a summit position comes from |
| [`sota-alerts`](../../openspec/specs/sota-alerts/spec.md), [design](../../openspec/specs/sota-alerts/design.md) | the feed, date range, times, bands and modes, own callsigns, the list, languages, what is kept |
| [`sota-summits`](../../openspec/specs/sota-summits/spec.md), [design](../../openspec/specs/sota-summits/design.md) | search, pins, reference and distance, links, shared links |
| [`sota-map`](../../openspec/specs/sota-map/spec.md), [design](../../openspec/specs/sota-map/design.md) | layers, markers, popups, "all summits", the view, the location |
| [`sota-panels`](../../openspec/specs/sota-panels/spec.md) | the panels that open in place |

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
`tx(en, de)` from `../shared/js/i18n.js`; static HTML has `data-de*`, the help
one block per language. The saved base layer keeps its English name
(`store.js`), so a choice made before stays. In Node the language is English;
`tests/e2e/sota-i18n.spec.mjs` checks German.

## Features

What each function does is in the specs above. How some of them are made:

- **Date range:** text fields with the browser's picker from
  `../shared/js/isodate.js` ([`date-time-format`](../../openspec/specs/date-time-format/spec.md)).
- **Popups:** `map.js`. `scheduleClosePopup()` waits before it closes a popup
  that the pointer opened; `pinnedPopupKey` is the one that a click keeps open.
  The distance text is `referenceDiffText()`, the line of height, points and
  locator `summitMetaLine()` (`summits.js`).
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
  isn't in it — typically just the odd bogus/placeholder summit code an
  alert contains, not "one call per distinct summit referenced by the
  loaded alerts" as it used to be.
- Summit search (for pinning candidates):
  `https://api2.sota.org.uk/api/summits/search/{term}` — same CORS policy,
  returns full summit records (including lat/lon) directly, so pinning a
  search result needs no follow-up lookup. Note its `summitCode` field is a
  single combined `"ASSOC/CODE"` string (unlike the alerts feed, which keeps
  `associationCode`/`summitCode` separate) — `splitSummitKey()` in the
  script handles that difference.
- Deadlines, the two refresh buttons and the limits without the bundled list:
  [`sota-requests`](../../openspec/specs/sota-requests/spec.md); made in `request.js`
  (`withDeadline()`, `createExclusive()`) and `lookup.js`.
- Responses are checked before they replace anything: `parseAlerts()` in
  `alerts.js`, the summit shapes and `checkedRows()` in `summits.js`
  ([`sota-alerts`](../../openspec/specs/sota-alerts/spec.md),
  [`sota-requests`](../../openspec/specs/sota-requests/spec.md)).
- Times: one shared helper, `timeDisplayPair()` in `format.js`, builds every
  alert time from the parts of the date, not with `toLocale*String`.

## Leaflet vendoring

Leaflet **1.9.4** (`dist/leaflet.js`, `dist/leaflet.css`), downloaded from
unpkg and committed under `oe1ebg/tools/shared/vendor/leaflet/` (one copy,
shared with the confirmation log; published at `/tools/shared/`), referenced
by relative path (not a CDN) — keeping the app shell itself free of live
external dependencies, matching the ADIF editor's ethos. OSM map tiles and
the two SOTA API endpoints are still live network calls by necessity — there
is no offline/self-hosted equivalent for map tiles or live SOTA data, so
this is the one deliberate exception.

Checksums (`shasum -a 256`), recorded for auditability:
```
db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a  leaflet.js
a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6  leaflet.css
```

Leaflet's default PNG marker images are **not** vendored — every marker uses
an inline-SVG `L.divIcon` with a fill colour from a CSS variable for each
state ([`sota-map`](../../openspec/specs/sota-map/spec.md)), so those image assets are never
referenced.
`leaflet.css` still has stray `url(images/...)` rules for the (unused)
layers control and default marker icon — harmless, since those CSS classes
are never applied to anything on this page.

The layers: [`sota-map`](../../openspec/specs/sota-map/spec.md); why these three and not
MapTiler: [design](../../openspec/specs/sota-map/design.md#opentopomap-first-basemapat-for-austria).
The tile path of basemap.at is `z/y/x`, not the usual `z/x/y`; a `bounds` on
the layer stops Leaflet from requests outside Austria.

**Bug found and fixed:** the initial version used a `{s}`-subdomain scheme
(`maps`/`maps1`–`maps4`.wien.gv.at`) copied from an older third-party
example. Live testing (users reported "a lot of 404s") found that
`maps1`–`maps4` don't even resolve anymore (DNS `NXDOMAIN`, verified) —
only bare `maps.wien.gv.at` was ever alive, so roughly 4 out of every 5 tile
requests were failing outright. Fixed by switching to the host and URL
template declared in the service's own live WMTS `GetCapabilities` document
(`mapsneu.wien.gv.at/basemapneu/1.0.0/WMTSCapabilities.xml`), which has no
subdomain scheme at all: `https://mapsneu.wien.gv.at/basemap/geolandbasemap/normal/google3857/{z}/{y}/{x}.png`.

OpenStreetMap's tile usage policy requires visible attribution (handled by
Leaflet's attribution control, which also carries a note that alert/summit
data comes from SOTA) and asks that automated/bulk use be avoided — this
page loads a modest number of tiles per session, no pre-fetching or caching
of tiles beyond the browser's own HTTP cache.

## Geolocation

The rules: [`sota-map`](../../openspec/specs/sota-map/spec.md), reasons in its
[design](../../openspec/specs/sota-map/design.md#the-location-only-after-a-click).
`tryGeolocate()` and `geolocationAllowed()` in `app.js`; without
`navigator.permissions` (Safari before 16) only the button asks.

## Remembering your last view

The rules: [`sota-map`](../../openspec/specs/sota-map/spec.md). `loadMapView()` and
`saveMapView()` in `store.js`; the parameter `fitView` of `renderAll()` says
if a change may move the map.

## "View on sotl.as"

[`sota-map`](../../openspec/specs/sota-map/spec.md). `sotlasMapUrl()` in `summits.js`: the
address has `lat,lon` in this order (sotl.as turns it round for Mapbox GL).
Checked in the router of `manuelkasper/sotlas-frontend` and with the live site.

## Static-first summit lookup — near-zero live per-summit API traffic

`oe1ebg/scripts/fetch_summits.py` (the same build-time script behind the "all
summits" overlay, below) also writes `oe1ebg/tools/sota-alerts/data/summit-
lookup.json`: a small, keyed sibling of `summits.json` — `[key, lat, lon,
name, altM, points, bonusPoints]` tuples rather than one object per summit,
~9.8MB vs ~17.7MB for the same fields, purely from not repeating key names
per entry. The order of the sources, the limits, "refresh summit data" and
shared links: [`sota-requests`](../../openspec/specs/sota-requests/spec.md), reasons in its
[design](../../openspec/specs/sota-requests/design.md#stored-and-bundled-positions-first-the-sota-api-last).
All of them go through `resolveSummits()` (`js/lookup.js`).

Verified live (via a headless-Chromium session against a full alert load,
~470 distinct summits across the whole rolling-window feed once you include
alerts outside the default date filter): **1 live per-summit call fired**,
for exactly the one bogus code above; everything else resolved from the
static file. Before this, a cold cache meant a live call *per distinct
summit* — this was the single largest source of live SOTA API traffic this
tool generated, per an API-load audit (see git history for
`oe1ebg/tools/sota-alerts/AGENTS.md`).

## "All summits" overlay — every SOTA summit, zero live SOTA API traffic

What the overlay shows and its limits: [`sota-map`](../../openspec/specs/sota-map/spec.md),
[design](../../openspec/specs/sota-map/design.md#all-summits-from-the-bundled-list-with-limits).
Why the list is made at build time:
[`sota-requests`, design](../../openspec/specs/sota-requests/design.md#the-list-of-summits-is-made-when-the-site-is-built).

`oe1ebg/scripts/fetch_summits.py` downloads the CSV server-side (no CORS
issue there — it's not a browser request), trims each row to just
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
summits, not tied to any one tier. They're shown in `summitMetaLine()`
alongside the base points (`"10 pts (+3 bonus)"`) wherever that helper is
used — but in practice this only ever appears on "all summits" overlay
entries, since the per-summit and search API endpoints used for alerts/
pinned-candidate summits elsewhere in the app don't expose bonus points at
all (checked live — absent from both response shapes).

**Caching across builds**: re-downloading 24MB on every routine rebuild
during development would be its own kind of "too much traffic," so the
script caches the raw CSV (keyed by mtime, 7-day max age matching SOTA's
own weekly refresh cadence — set `SOTA_SUMMITS_FORCE_REFRESH=1` to bypass)
in `oe1ebg/.cache/sota-summits/`, mounted as a BuildKit cache volume in the
`oe1ebg/Dockerfile` (`RUN --mount=type=cache,target=/srv/oe1ebg/.cache/sota-summits`,
the same pattern already used there for `uv`'s cache, Zensical's own build
cache, and JupyterLite's cache) so it survives across image rebuilds
without being baked into the image itself. `just fetch-summits` (and
anything that depends on it — `just serve`, `just build`, `just preview`)
regenerates it locally the same way, using a plain gitignored directory
instead of a BuildKit mount. Fetching is split into `fetch-notebooks` +
`fetch-summits` specifically so `just serve` (the fast, Markdown-only dev
server) can depend on just the cheap/cached `fetch-summits` step — this
tool needs that data to work at all, but pulling in the much heavier
notebook-fetch pipeline just for that would defeat the point of `serve`
being the fast path. `just build`/`just preview`/`docker build` all still
run both.

**Filters** (#344): the "summit filter" panel narrows the dots by points
(min/max of the tiers 1–10, without the bonus), number of activations
(min/max, "never") and activation this year by anyone (UTC). What a valid
filter is and which dot passes it is in `summits.js`
(`normalizeSummitFilter()`, `summitFilterPredicate()`); `store.js` keeps it
as `sota-alerts-summit-filter`, `share.js` writes it as `pts`, `act` and
`year`. `map.js` applies it in `renderAllSummitsOverlay()` before the limit
of 800. A list in which no summit has `activations` is from an older build:
then the activation filters do not act and the panel says so. The counts
and dates are as old as the build of the list; the panel shows the newest
date. `summit-lookup.json` has no activations.

**Rendering**: filtering the full dataset by the current viewport bounds is a
plain array `.filter()` — measured at ~3ms for a regional view over the full
172k-summit set, no spatial index needed. Markers are `L.circleMarker`s
routed through one shared `L.canvas()` renderer rather than Leaflet's
default per-marker SVG, which visibly lags once you're placing hundreds of
them.

**Dot colours**: `sotlasPointsColor()` has the values of sotl.as's own map
style JSON (`src/assets/basemapat.json` in `manuelkasper/sotlas-frontend`,
the layer `summits_circles_all`). Checked against the live dataset: every
summit's `points` is one of the six values that layer defines.

## Shareable link

What a link has and what happens when it is opened:
[`sota-summits`](../../openspec/specs/sota-summits/spec.md),
[design](../../openspec/specs/sota-summits/design.md#a-link-is-readable-text); its limits:
[`sota-requests`](../../openspec/specs/sota-requests/spec.md). `share.js` writes and reads the
query (`?from=…&to=…&ref=…&pins=…&bands=…&modes=…&pts=…&act=…&year=…`;
the summit filter's ranges as `min-max`, an open side empty: `act=-3`);
`URLSearchParams`
encodes the `/` of the references. `applySharedStateFromUrl()` in `app.js`
applies it.

## Files

- `index.html` — the page; it loads `js/app.js` as an ES module, so serve
  it over http (`just serve` / `just preview` from the repo
  root); the `data/` lookups never worked from `file://` anyway. There is
  no single-file version: the tool needs the network (SOTA API, tiles).
- `js/` — plain ES modules, like the ADIF editor's:
  - `app.js` — state, rendering order, toolbar, start-up
  - `api.js` — every network request (the list is in
    [`sota-requests`](../../openspec/specs/sota-requests/spec.md))
  - `request.js` — request deadlines, "latest wins" for the search panel,
    one-at-a-time refreshes (pure)
  - `lookup.js` — the static-first summit resolver and the lazy loads
  - `alerts.js` — normalising the feed, date window, grouping, band/mode
    facets, own callsigns (pure)
  - `format.js` — UTC/local times, the one-line alert summaries (pure)
  - `summits.js` — summit shapes, meta line, distance/elevation to the
    reference, points colours, links, the filters of "all summits" (pure)
  - `share.js` — the share link's query string, both ways, with the pin
    validation and limits (pure)
  - `store.js` — what's kept in `localStorage` (via `../shared/js/prefs.js`)
  - `warnings.js` — the `#warnings` box
  - `view.js` — popups, lists, search results, facets, status bar, built
    with `el()` (no HTML strings)
  - `map.js` — Leaflet: base layers, markers, distance line, "all
    summits" overlay
- Tests: `tests/sota-alerts.test.mjs` (node, the pure modules, the
  resolver's order/`force`/pool/budget rules, deadlines, stale-result
  guards, the summit filters), `tests/sota-summits-build.test.mjs` (the
activation fields of `fetch_summits.py`), `tests/e2e/sota-alerts.spec.mjs` (Playwright, SOTA API and
  tiles stubbed: also a hung request, a failed refresh, stale searches and
  a shared link over the limits).
- Look: Bootstrap 5.3 (`../shared/vendor/bootstrap/`, CSS and JS bundle)
  with the shared theme (`../shared/README.md`, "Theme and CSS"). The
  filters (below 768 px) and "bands/modes" are Bootstrap collapses; the
  list is shown and hidden with `hidden`, because it stands beside the map.
  `style.css` — only what Bootstrap lacks: the window-high layout, the map,
  the pins, the popups and the list's rows.
- `../shared/vendor/leaflet/` — vendored Leaflet 1.9.4 (`leaflet.js`,
  `leaflet.css`, `LICENSE`), shared with the confirmation log.

`scripts/build_site.py` copies this directory into the bundle
(`site/tools/sota-alerts/`) at build time without its Markdown files, and
writes `build-info.js` there: `self.SOTA_BUILD = { commit, release }`, shown
at the foot of the help ("v0.7.0 · commit abc1234"; the release only in a
build of a version tag). On a dev server without a build it is missing and
the help says "commit dev".

## Known gaps (not implemented — flag if you want these)

- No historical or spot data, only alerts (planned activations):
  [`sota-alerts`, design](../../openspec/specs/sota-alerts/design.md#no-archive).
- The comparison of callsigns is a heuristic
  ([`sota-alerts`, design](../../openspec/specs/sota-alerts/design.md#longest-part-of-a-callsign)).
- No marker clustering — fine at current SOTA alert volumes (tens to low
  hundreds of summits in a rolling window), would need revisiting if that
  changes substantially.
- No true "browse all summits" from SOTA's own API — search-and-pin plus
  the OSM/Overpass "find in view" feature (see Features above) cover this
  partially; a real bulk/region listing endpoint doesn't appear to exist on
  `api2.sota.org.uk` itself.
- **Overpass availability and client identification:** the rules are in
  [`sota-requests`](../../openspec/specs/sota-requests/spec.md), the reasons in its
  [design](../../openspec/specs/sota-requests/design.md#overpass-gets-the-origin-as-referrer).
  A stock `curl`/Node request can get HTTP 406 without CORS headers; that
  does not establish that a normal browser request fails. Checked again
  on 2026-10-10: an identifying script User-Agent passed the rejection but
  received HTTP 504 with CORS headers because the server was busy.
  A subsequent live Chromium test of the updated client request from
  `localhost` sent an origin-only Referer and received HTTP 200, JSON and
  `Access-Control-Allow-Origin: *` for a tiny bounding box.
  Stubbed tests verify request handling; they do not guarantee the live
  service is available.
- No S2S (summit-to-summit) QSO-level data or chaser locator information —
  investigated, and this doesn't appear to be available via any public,
  unauthenticated SOTA endpoint (the "spots" endpoint itself is
  mid-deprecation and returning placeholder data on both the old and new
  API hosts as of this writing). If you want your own QSOs-with-locators
  data, that's more likely to already be in your own ADIF log — a better fit
  for the ADIF editor than for this tool to fetch from SOTA.

## License

Leaflet is BSD-2-Clause (see `../shared/vendor/leaflet/LICENSE`). The rest of this
page: no external code beyond Leaflet, do whatever you want with it.
