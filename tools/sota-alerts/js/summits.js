// Summit records: keys, the shapes the different sources deliver (SOTA's
// per-summit and search API, OSM, the build-time lookup), the meta line,
// distance/elevation to the reference summit, points colours and links.
// Pure; the fetching is in api.js, the caching in lookup.js.

import { distanceMeters } from '../../shared/js/geo.js';
import { tx } from '../../shared/js/i18n.js';
import { formatDecimal } from './format.js';

// The search endpoint returns a combined "ASSOC/CODE" summitCode (unlike
// the alerts feed, which has associationCode/summitCode as separate
// fields) — split on the first "/" to recover both.
export function splitSummitKey(key){
  const parts = (key || '').split('/');
  const assoc = parts.shift();
  return { assoc, code: parts.join('/') };
}

// The build-time data files (data/summit-lookup.json, data/summits.json):
// the input must be a non-empty array, and at least MIN_VALID_SHARE of its
// rows valid — anything else means a broken or changed file, and throws.
// The valid rows are returned, the few invalid ones skipped.
export const MIN_VALID_SHARE = 0.9;
export function checkedRows(rows, isValid, what){
  if (!Array.isArray(rows)) throw new Error(tx(`the ${what} is not in the expected format`, `${what}: nicht im erwarteten Format`));
  if (!rows.length) throw new Error(tx(`the ${what} is empty`, `${what}: leer`));
  const valid = rows.filter(isValid);
  if (valid.length < rows.length * MIN_VALID_SHARE) throw new Error(tx(`the ${what} is not in the expected format (${rows.length - valid.length} of ${rows.length} entries invalid)`, `${what}: nicht im erwarteten Format (${rows.length - valid.length} von ${rows.length} Einträgen ungültig)`));
  return valid;
}
const isLookupRow = row => Array.isArray(row) && typeof row[0] === 'string' && row[0].includes('/') && isLatLon(row[1], row[2]);
const isSummitRecord = r => isObject(r) && typeof r.key === 'string' && r.key.includes('/') && isLatLon(r.lat, r.lon);
// data/summits.json (the "all summits" overlay) -> its valid records.
export const summitsFromRecords = records => checkedRows(records, isSummitRecord, tx('all-summits data', 'Daten aller Gipfel'));

// Coordinates as numbers within range, from any of the sources.
export const isLatLon = (lat, lon) => typeof lat === 'number' && typeof lon === 'number'
  && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

// GET /api/summits/{assoc}/{code} -> summit record, or null without valid
// coordinates (or for anything that isn't a summit object).
export function summitFromApi(data, assoc, code, now = Date.now()){
  if (!isObject(data) || !isLatLon(data.latitude, data.longitude)) return null;
  return {
    name: data.name || `${assoc}/${code}`,
    altM: data.altM,
    points: data.points,
    lat: data.latitude,
    lon: data.longitude,
    locator: data.locator || null,
    fetchedAt: now,
  };
}

// GET /api/summits/search/{term} result -> pin candidate.
// null for a malformed item or one without valid coordinates.
export function candidateFromSearchResult(r){
  if (!isObject(r) || typeof r.summitCode !== 'string' || !r.summitCode.includes('/') || !isLatLon(r.latitude, r.longitude)) return null;
  return { key: r.summitCode, ...splitSummitKey(r.summitCode), name: r.name, altM: r.altM, points: r.points, lat: r.latitude, lon: r.longitude, locator: r.locator || null };
}

// An Overpass node tagged communication:amateur_radio:sota -> pin candidate.
// null for a malformed element, one without a reference or coordinates.
export function candidateFromOsmElement(el){
  if (!isObject(el) || !isObject(el.tags) || !isLatLon(el.lat, el.lon)) return null;
  const key = el.tags['communication:amateur_radio:sota'];
  if (typeof key !== 'string' || !key.includes('/')) return null;
  const pointsRaw = el.tags['communication:amateur_radio:sota:points'];
  return {
    key, ...splitSummitKey(key),
    name: el.tags.name || key,
    altM: el.tags.ele ? Math.round(parseFloat(el.tags.ele)) : null,
    points: pointsRaw ? parseInt(pointsRaw, 10) : null,
    lat: el.lat, lon: el.lon,
  };
}

// data/summit-lookup.json rows ([key, lat, lon, name, altM, points,
// bonusPoints], oe1ebg/scripts/fetch_summits.py) -> Map<key, record>.
// Throws unless the file looks like what the build writes, so a broken or
// changed file counts as a failed load (lookup.js then caps the live
// lookups and the page warns) rather than as an empty list, which would
// silently send every summit to the live API.
export function lookupFromRows(rows){
  const map = new Map();
  for (const row of checkedRows(rows, isLookupRow, tx('summit list', 'Gipfelliste'))){
    const [key, lat, lon, name, altM, points, bonusPoints] = row;
    const rec = { name, lat, lon, locator: null };
    if (altM != null) rec.altM = altM;
    if (points != null) rec.points = points;
    if (bonusPoints != null) rec.bonusPoints = bonusPoints;
    map.set(key, rec);
  }
  return map;
}

// Shared "480m · 8 pts · JN67dn" summary line, used by the marker popup,
// the pinned-summits list, and search-result cards. `locator` (Maidenhead
// grid) comes straight from the SOTA API.
export function summitMetaLine(s){
  let ptsPart = null;
  if (s.points != null){
    ptsPart = tx(`${s.points} pts`, `${s.points} Pkt.`);
    // Real per-summit data (a fixed bonus tied to certain summits, not
    // derivable from the points tier alone — checked live, it shows up
    // across every points tier, not just one), only ever present on
    // entries sourced from the build-time bulk data, since the
    // per-summit/search API endpoints used elsewhere don't expose it.
    if (s.bonusPoints) ptsPart += tx(` (+${s.bonusPoints} bonus)`, ` (+${s.bonusPoints} Bonus)`);
  }
  return [s.altM ? `${s.altM}m` : null, ptsPart, s.locator || null]
    .filter(Boolean).join(' · ');
}

// Great-circle distance in km (haversine, tools/shared/js/geo.js).
export const haversineKm = (lat1, lon1, lat2, lon2) => distanceMeters(lat1, lon1, lat2, lon2) / 1000;

// Distance + elevation delta of `summit` relative to the currently-selected
// reference summit, or null if no reference is set / it isn't resolved.
export function referenceDiff(summit, referenceKey, summitMap){
  if (!referenceKey) return null;
  const ref = summitMap.get(referenceKey);
  if (!ref) return null;
  const distKm = haversineKm(summit.lat, summit.lon, ref.lat, ref.lon);
  const heightDiffM = (summit.altM != null && ref.altM != null) ? (summit.altM - ref.altM) : null;
  return { distKm, heightDiffM, refName: ref.name };
}

// "12.3 km, +250 m from reference (Name)"
export function referenceDiffText(diff){
  if (!diff) return '';
  const height = diff.heightDiffM != null ? `, ${diff.heightDiffM > 0 ? '+' : ''}${diff.heightDiffM} m` : '';
  const km = formatDecimal(diff.distKm);
  return tx(`${km} km${height} from reference (${diff.refName})`, `${km} km${height} vom Bezug (${diff.refName})`);
}

// Matches sotl.as's own summit-dot coloring exactly (its "summits_circles_all"
// map layer, found in its style JSON — e.g. src/assets/basemapat.json in
// manuelkasper/sotlas-frontend): color by SOTA points value rather than a
// single flat color. SOTA's points tiers are always one of these six; the
// fallback only matters for odd data.
export function sotlasPointsColor(points){
  switch (points){
    case 1: return '#4d7a20';
    case 2: return '#6da536';
    case 4: return '#aea727';
    case 6: return '#efa818';
    case 8: return '#dc5d04';
    case 10: return '#c8101e';
    default: return '#000';
  }
}

// The size of an "all summits" dot (#397): smaller when zoomed out or when
// many are shown, so thousands stay readable as a density picture.
export function dotSize(zoom, count){
  if (zoom >= 9) return count > 800 ? { radius: 6, weight: 1.5 } : { radius: 9, weight: 2 };
  return zoom >= 8 ? { radius: 4.5, weight: 1 } : { radius: 3, weight: 0.5 };
}

// Path segments must be encoded individually and rejoined with a literal
// "/" — encoding the combined "ASSOC/CODE" key turns the separator into
// "%2F", which both sites' routers don't treat as a path boundary (e.g.
// sotadata.org.uk/en/summit/OE%2FTI-521 doesn't resolve).
export function summitLinks(assoc, code){
  const path = `${encodeURIComponent(assoc)}/${encodeURIComponent(code)}`;
  return {
    sotadata: `https://www.sotadata.org.uk/en/summit/${path}`,
    sotlas: `https://sotl.as/summits/${path}`,
  };
}

// sotl.as's router (verified against its own source, manuelkasper/
// sotlas-frontend) has a dedicated route for this exact purpose:
// /map/coordinates/{lat},{lon}/{zoom} — "lat,lon" order (it reverses
// this internally for Mapbox GL's [lng,lat] convention), zoom as a plain
// number.
export function sotlasMapUrl(lat, lng, zoom){
  return `https://sotl.as/map/coordinates/${lat.toFixed(5)},${lng.toFixed(5)}/${Math.round(zoom * 10) / 10}`;
}

/* ---------- the filters of "all summits" (#344) ----------
   The one place that knows what a valid filter is and which dot passes it;
   store.js, share.js and the panel only go through normalizeSummitFilter().
   Shape: { pts: {min,max}|null, act: {min,max}|null, year: 'any'|'yes'|'no' };
   null for a range, and a null side of it, mean "no limit". */

export const POINT_TIERS = [1, 2, 4, 6, 8, 10];
export const YEAR_CHOICES = ['any', 'yes', 'no'];
export const EMPTY_SUMMIT_FILTER = Object.freeze({ pts: null, act: null, year: 'any' });

// One side of a range: a number, a string of digits or empty -> the value,
// null (no limit) or undefined (not valid).
function rangeBound(kind, v){
  if (v == null || v === '') return null;
  const s = String(v).trim();
  if (s === '') return null;
  if (!/^\d+$/.test(s)) return undefined;
  const n = Number(s);
  if (!Number.isSafeInteger(n)) return undefined;
  if (kind === 'pts' && !POINT_TIERS.includes(n)) return undefined;
  return n;
}

// kind 'pts' | 'act': -> {min, max} (exchanged when the minimum is above
// the maximum), null for no limit on either side, undefined when a side is
// not valid.
export function normalizeRange(kind, min, max){
  let lo = rangeBound(kind, min), hi = rangeBound(kind, max);
  if (lo === undefined || hi === undefined) return undefined;
  if (lo == null && hi == null) return null;
  if (lo != null && hi != null && lo > hi) [lo, hi] = [hi, lo];
  return { min: lo, max: hi };
}

// Anything (a kept value, a part of a link) -> a filter. A part that is not
// valid counts as not set.
export function normalizeSummitFilter(raw){
  const r = isObject(raw) ? raw : {};
  const range = (kind, v) => (isObject(v) ? normalizeRange(kind, v.min, v.max) ?? null : null);
  return {
    pts: range('pts', r.pts),
    act: range('act', r.act),
    year: YEAR_CHOICES.includes(r.year) ? r.year : 'any',
  };
}

export const countSetFilters = f => (f.pts ? 1 : 0) + (f.act ? 1 : 0) + (f.year !== 'any' ? 1 : 0);

// The newest date of a last activation in the list, or null when no record
// has an activation (a list from a build before #344: no data).
export function newestActivation(records){
  let newest = null, any = false;
  for (const r of records){
    if (!r.activations) continue;
    any = true;
    if (typeof r.lastActivated === 'string' && (!newest || r.lastActivated > newest)) newest = r.lastActivated;
  }
  return any ? (newest || '') : null;
}

export const utcYear = (now = Date.now()) => new Date(now).getUTCFullYear();

const inRange = (n, { min, max }) => (min == null || n >= min) && (max == null || n <= max);

// filter -> a test for a record of data/summits.json. The bonus does not
// count; a summit without known points fails a set points filter; a missing
// count is 0. Without activation data in the list, act and year do not act.
export function summitFilterPredicate(filter, { year, hasActivationData }){
  const { pts, act } = filter;
  const yearChoice = hasActivationData ? filter.year : 'any';
  const actRange = hasActivationData ? act : null;
  const prefix = `${year}-`;
  return entry => {
    if (pts && (typeof entry.points !== 'number' || !inRange(entry.points, pts))) return false;
    if (actRange && !inRange(entry.activations || 0, actRange)) return false;
    if (yearChoice !== 'any'){
      const thisYear = !!entry.activations && typeof entry.lastActivated === 'string' && entry.lastActivated.startsWith(prefix);
      if (thisYear !== (yearChoice === 'yes')) return false;
    }
    return true;
  };
}

// The line of a dot's popup: "80 activations, last 2026-08-26", "never
// activated", or '' when the list has no activation data.
export function activationLine(entry, hasActivationData){
  if (!hasActivationData) return '';
  const n = entry.activations || 0;
  if (!n) return tx('never activated', 'noch nie aktiviert');
  const count = tx(`${n} activation${n === 1 ? '' : 's'}`, `${n} Aktivierung${n === 1 ? '' : 'en'}`);
  return entry.lastActivated ? count + tx(`, last ${entry.lastActivated}`, `, zuletzt ${entry.lastActivated}`) : count;
}
