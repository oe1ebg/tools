// Every network request of the tool. Read AGENTS.md (API call inventory)
// before adding one: SOTA's API is volunteer-run, be gentle on it.

import { summitFromApi } from './summits.js';
import { withDeadline, isAbort, ALERTS_TIMEOUT_MS, SUMMIT_TIMEOUT_MS, SEARCH_TIMEOUT_MS, TERRAIN_TILE_TIMEOUT_MS, DATA_STALL_MS, readJson, TimeoutError, abortError } from './request.js';
import { tx } from '../../shared/js/i18n.js';

export const ALERTS_URL = 'https://api2.sota.org.uk/api/alerts';
export const summitUrl = (assoc, code) => `https://api2.sota.org.uk/api/summits/${encodeURIComponent(assoc)}/${encodeURIComponent(code)}`;
export const summitSearchUrl = term => `https://api2.sota.org.uk/api/summits/search/${encodeURIComponent(term)}`;
// Same-origin, build-time-generated (oe1ebg/scripts/fetch_summits.py):
// the keyed lookup (~9.8MB, fetched on essentially every session, see
// lookup.js) and the full set for the "all summits" overlay (~17.7MB,
// only when that is switched on).
export const SUMMIT_LOOKUP_URL = 'data/summit-lookup.json';
export const ALL_SUMMITS_URL = 'data/summits.json';
// OSM tags some peaks with their SOTA reference (`communication:amateur_
// radio:sota=ASSOC/CODE`, documented at wiki.openstreetmap.org/wiki/Key:
// communication:amateur_radio:sota) — queryable by area via Overpass,
// which SOTA's own API can't do (no bulk/region listing endpoint).
// Coverage is crowd-sourced and sparse (~5% of Austria's summits, ~1.5%
// worldwide, checked live via taginfo/Overpass) — a useful complement to
// search-and-pin for browsing an area, not a complete listing.
export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
let overpassBusy = false;
let overpassRetryAt = 0;

// Every fetch below runs under a deadline (request.js), and the body is
// read inside it too: a request that hangs, or a body that stops arriving,
// rejects with a TimeoutError instead of stalling the page. `signal` (all
// optional) cancels it early with an AbortError.

// Deliberately live, no cache: page load and "refresh alerts" only.
export function fetchAlerts(signal){
  return withDeadline(ALERTS_TIMEOUT_MS, signal, async s => {
    const res = await fetch(ALERTS_URL, { signal: s });
    if (!res.ok) throw new Error(tx(`alerts request failed: HTTP ${res.status}`, `Abfrage der Alerts fehlgeschlagen: HTTP ${res.status}`));
    let data;
    try { data = await res.json(); }
    catch (err) { if (isAbort(err)) throw err; throw new Error(tx('alerts request failed: not a JSON response', 'Abfrage der Alerts fehlgeschlagen: keine JSON-Antwort')); }
    return data; // validated by parseAlerts() (alerts.js)
  });
}

// Only ever called through lookup.js's resolver (cache, static lookup,
// concurrency pool, request budget), never directly.
export function fetchSummit(assoc, code, signal){
  return withDeadline(SUMMIT_TIMEOUT_MS, signal, async s => {
    const res = await fetch(summitUrl(assoc, code), { signal: s });
    if (!res.ok) return null;
    return summitFromApi(await res.json(), assoc, code);
  });
}

export function searchSummits(term, signal){
  return withDeadline(SEARCH_TIMEOUT_MS, signal, async s => {
    const res = await fetch(summitSearchUrl(term), { signal: s });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('unexpected response');
    return data; // each item checked by candidateFromSearchResult()
  });
}

// A same-origin data file (data/…): no total deadline (it is large and
// may take long on a slow link), only a stall timeout.
export function fetchJson(url, signal){
  return withDeadline(DATA_STALL_MS, signal, async (s, touch) => {
    const res = await fetch(url, { signal: s });
    touch();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return readJson(res, touch);
  }, { stall: true });
}

// bounds: Leaflet LatLngBounds (getSouth/getWest/getNorth/getEast).
export async function searchOsmSummitsInView(bounds){
  if (overpassBusy) throw new Error(tx('an OSM search is already running', 'eine OSM-Suche läuft schon'));
  if (Date.now() < overpassRetryAt) throw new Error(tx('Overpass is rate-limiting requests — wait at least 30 seconds before searching again', 'Overpass bremst die Anfragen — mindestens 30 Sekunden warten, dann erneut suchen'));
  const query = `[out:json][timeout:25];node["communication:amateur_radio:sota"](${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()});out body;`;
  overpassBusy = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35_000);
  try {
    let res;
    try {
      // Overpass requires a Referer for browser clients. Send only the
      // origin, never the page path or shared-link query parameters. The
      // browser still controls this header (privacy settings may omit it).
      res = await fetch(OVERPASS_URL, {
        method: 'POST', body: new URLSearchParams({ data: query }),
        credentials: 'omit', referrerPolicy: 'origin', signal: controller.signal,
      });
    } catch (err) {
      if (err.name === 'AbortError') throw new Error(tx('Overpass timed out — try again later', 'Overpass antwortet nicht rechtzeitig — später erneut versuchen'));
      // A rejected response without CORS headers is hidden by the browser;
      // JavaScript cannot distinguish it from other network failures.
      throw new Error(tx('the browser could not reach Overpass (network, CORS or a server refusal). Overpass needs the Referer of the browser, and privacy settings can block it. Search for summits by name or code instead', 'der Browser erreicht Overpass nicht (Netz, CORS oder vom Server abgelehnt). Overpass braucht den Referer des Browsers, und Datenschutz-Einstellungen können ihn unterdrücken. Stattdessen die Gipfelsuche nach Name oder Kennung verwenden'));
    }
    if (res.status === 429){
      const retryAfter = res.headers.get('Retry-After');
      const seconds = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : 0;
      const date = retryAfter && !/^\d+$/.test(retryAfter) ? Date.parse(retryAfter) : NaN;
      overpassRetryAt = Math.max(Date.now() + Math.max(30, seconds) * 1000, Number.isFinite(date) ? date : 0);
      throw new Error(tx('Overpass is rate-limiting requests (HTTP 429) — wait at least 30 seconds before searching again', 'Overpass bremst die Anfragen (HTTP 429) — mindestens 30 Sekunden warten, dann erneut suchen'));
    }
    if (res.status === 406) throw new Error(tx('Overpass refused the request (HTTP 406). Overpass needs the Referer of the browser and can block some programs. Search for summits by name or code instead', 'Overpass hat die Anfrage abgelehnt (HTTP 406). Overpass braucht den Referer des Browsers und sperrt manche Programme. Stattdessen die Gipfelsuche nach Name oder Kennung verwenden'));
    if (res.status === 504 || res.status === 503) throw new Error(tx(`Overpass is busy or unavailable (HTTP ${res.status}) — try again later`, `Overpass ist ausgelastet oder nicht verfügbar (HTTP ${res.status}) — später erneut versuchen`));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // The public Overpass instance occasionally answers a busy/overloaded
    // moment with an HTML error page instead of JSON, even on a 200 — seen
    // live while testing this. Give a clear message rather than an opaque
    // "Unexpected token '<'" JSON-parse crash.
    let data;
    try { data = await res.json(); }
    catch { throw new Error(tx('Overpass returned an unexpected response (it may be busy — try again shortly)', 'Overpass hat unerwartet geantwortet (womöglich ausgelastet — gleich erneut versuchen)')); }
    if (!data || !Array.isArray(data.elements)) throw new Error(tx('Overpass returned an unexpected response (it may be busy — try again shortly)', 'Overpass hat unerwartet geantwortet (womöglich ausgelastet — gleich erneut versuchen)'));
    return data.elements; // each element checked by candidateFromOsmElement()
  } finally {
    clearTimeout(timeout);
    overpassBusy = false;
  }
}

// Terrain tiles of the path check (terrain.js plans which ones). Mapterhorn
// serves 512 px Terrarium tiles as WebP; only tiles of a check that the
// operator opened are requested, at most 80 for each check.
export const terrainTileUrl = (z, x, y) => `https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`;
const TERRAIN_POOL = 6;
const TILE_PX = 512;
const terrainCache = new Map(); // 'z/x/y' -> pixels, for the whole visit
let canvasChecked = false;

// Error codes: 'tile' (HTTP error, network or decode), 'timeout', 'canvas-noise'
// (the browser alters pixels, for example a privacy setting: heights would be wrong).
export class TerrainError extends Error {
  constructor(code, tile){
    super(code === 'timeout' ? tx(`tile ${tile} timed out`, `Kachel ${tile} antwortet nicht rechtzeitig`)
      : code === 'canvas-noise' ? tx('the browser changes canvas pixels', 'der Browser verändert Canvas-Pixel')
      : tx(`tile ${tile} did not load`, `Kachel ${tile} nicht geladen`));
    this.name = 'TerrainError';
    this.code = code;
    this.tile = tile;
  }
}

// A canvas that a privacy setting or an extension randomises (fingerprint
// protection) would give wrong heights: write known values, read them back.
function checkCanvas(){
  if (canvasChecked) return;
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const img = ctx.createImageData(4, 4);
  for (let i = 0; i < img.data.length; i++) img.data[i] = i % 4 === 3 ? 255 : (i * 37 + 11) & 255;
  ctx.putImageData(img, 0, 0);
  const back = ctx.getImageData(0, 0, 4, 4).data;
  for (let i = 0; i < back.length; i++) if (back[i] !== img.data[i]) throw new TerrainError('canvas-noise', '');
  canvasChecked = true;
}

// blob -> Uint8ClampedArray (512 x 512 RGBA), colours and alpha untouched.
async function decodeTile(blob){
  checkCanvas();
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const ctx = Object.assign(document.createElement('canvas'), { width: TILE_PX, height: TILE_PX }).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  return ctx.getImageData(0, 0, TILE_PX, TILE_PX).data;
}

// tiles: [{ z, x, y }] -> Map 'z/x/y' -> pixels. Pool of 6, a deadline for each
// tile, no retry; the first failure stops the rest. `decode` and `timeoutMs`
// are for tests.
export async function loadTerrainTiles(tiles, { signal, decode = decodeTile, timeoutMs = TERRAIN_TILE_TIMEOUT_MS } = {}){
  const result = new Map();
  const todo = [];
  for (const t of tiles){
    const name = `${t.z}/${t.x}/${t.y}`;
    if (terrainCache.has(name)) result.set(name, terrainCache.get(name)); else todo.push([name, t]);
  }
  const stop = new AbortController();
  const onAbort = () => stop.abort();
  if (signal) signal.aborted ? stop.abort() : signal.addEventListener('abort', onAbort);
  let next = 0;
  const worker = async () => {
    while (next < todo.length && !stop.signal.aborted){
      const [name, t] = todo[next++];
      try {
        const pixels = await withDeadline(timeoutMs, stop.signal, async s => {
          const res = await fetch(terrainTileUrl(t.z, t.x, t.y), { signal: s });
          if (!res.ok) throw new TerrainError('tile', name);
          return decode(await res.blob());
        });
        terrainCache.set(name, pixels);
        result.set(name, pixels);
      } catch (err){
        stop.abort();
        if (isAbort(err)) throw err;
        if (err instanceof TerrainError) throw err.tile ? err : new TerrainError(err.code, name);
        throw new TerrainError(err instanceof TimeoutError ? 'timeout' : 'tile', name);
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(TERRAIN_POOL, todo.length) }, worker));
  } finally {
    if (signal) signal.removeEventListener('abort', onAbort);
  }
  if (signal && signal.aborted) throw abortError();
  return result;
}
