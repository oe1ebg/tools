// What the tool keeps in localStorage (through ../shared/js/prefs.js,
// which survives blocked storage). The save functions that the user should
// hear about return false when the write didn't stick.

import { prefGet, prefSet, prefRemove } from '../../shared/js/prefs.js';
import { normalizeSummitFilter } from './summits.js';

const KEY = {
  callsigns: 'sota-alerts-callsigns',
  summitCache: 'sota-alerts-summit-cache',
  candidates: 'sota-alerts-candidates',
  bands: 'sota-alerts-band-filter',
  modes: 'sota-alerts-mode-filter',
  summitFilter: 'sota-alerts-summit-filter',
  timeDisplay: 'sota-alerts-time-display',
  baseLayer: 'sota-alerts-base-layer',
  mapView: 'sota-alerts-map-view',
  controls: 'sota-alerts-controls',
  pathStation: 'sota-alerts-path-station',
};

// prefSet() swallows a failed write (storage full or blocked); where
// the user should hear about that, read the value back to tell.
function prefSetChecked(key, value){
  prefSet(key, value);
  return prefGet(key) === value;
}

function loadJson(key, fallback){
  try { return JSON.parse(prefGet(key, JSON.stringify(fallback))); }
  catch { return fallback; }
}

function loadStringSet(key){
  try { return new Set(JSON.parse(prefGet(key, '[]'))); }
  catch { return new Set(); }
}
// non-essential preference, fine to just not persist
const saveStringSet = (key, set) => prefSet(key, JSON.stringify([...set]));

export const loadBands = () => loadStringSet(KEY.bands);
export const loadModes = () => loadStringSet(KEY.modes);
export const saveBands = set => saveStringSet(KEY.bands, set);
export const saveModes = set => saveStringSet(KEY.modes, set);

// The filters of "all summits" (summits.js); non-essential, like the bands.
export const loadSummitFilter = () => normalizeSummitFilter(loadJson(KEY.summitFilter, {}));
export const saveSummitFilter = filter => prefSet(KEY.summitFilter, JSON.stringify(normalizeSummitFilter(filter)));

export const loadOwnCallsigns = () => prefGet(KEY.callsigns, '');
export const saveOwnCallsigns = raw => prefSetChecked(KEY.callsigns, raw);

// Pinned candidate summits: Map<key, candidate>.
export function loadCandidates(){
  const raw = loadJson(KEY.candidates, []);
  try { return new Map(raw.map(c => [c.key, c])); }
  catch { return new Map(); }
}
export const saveCandidates = candidates => prefSetChecked(KEY.candidates, JSON.stringify([...candidates.values()]));

export const loadSummitCache = () => loadJson(KEY.summitCache, {});
export const saveSummitCache = cache => prefSetChecked(KEY.summitCache, JSON.stringify(cache));

export const loadTimeDisplay = () => (prefGet(KEY.timeDisplay, 'utc') === 'local' ? 'local' : 'utc');
export const saveTimeDisplay = mode => prefSet(KEY.timeDisplay, mode);

export const loadBaseLayer = () => prefGet(KEY.baseLayer);
export const saveBaseLayer = name => prefSet(KEY.baseLayer, name);

// Where you were last looking, across visits — so a returning visitor's
// manually-chosen view isn't overridden by auto-fitting to whatever alerts
// happen to exist this time (see app.js init()).
export function loadMapView(){
  const v = loadJson(KEY.mapView, null);
  if (v && typeof v.lat === 'number' && typeof v.lng === 'number' && typeof v.zoom === 'number') return v;
  return null;
}
export const saveMapView = (lat, lng, zoom) => prefSet(KEY.mapView, JSON.stringify({ lat, lng, zoom }));

// "controls" (#373): the area above the map folded in or not; open when
// nothing is kept. Non-essential, like the time display: no warning when
// the storage is blocked.
export const loadControlsFolded = () => prefGet(KEY.controls) === 'folded';
export const saveControlsFolded = folded => prefSet(KEY.controls, folded ? 'folded' : 'open');

// Station values of the path check: { a: summit, b: reference } with power in
// W, antenna gain in dBi and antenna height above ground in m. A bad field
// falls back to its default.
export const PATH_STATION_DEFAULT = Object.freeze({ powerW: 5, gainDbi: 2, heightM: 2 });
const PATH_STATION_LIMITS = { powerW: [0, 1500], gainDbi: [-20, 40], heightM: [0, 100] };

function normalizeEnd(v){
  const out = { ...PATH_STATION_DEFAULT };
  for (const [name, [min, max]] of Object.entries(PATH_STATION_LIMITS)){
    const n = v && typeof v[name] === 'number' ? v[name] : NaN;
    // power must be above 0, the others may sit on their limits
    if (Number.isFinite(n) && n <= max && (name === 'powerW' ? n > min : n >= min)) out[name] = n;
  }
  return out;
}
export const normalizePathStation = v => ({ a: normalizeEnd(v && v.a), b: normalizeEnd(v && v.b) });
export const loadPathStation = () => normalizePathStation(loadJson(KEY.pathStation, null));
export const savePathStation = v => prefSetChecked(KEY.pathStation, JSON.stringify(normalizePathStation(v)));
export const clearPathStation = () => prefRemove(KEY.pathStation);
