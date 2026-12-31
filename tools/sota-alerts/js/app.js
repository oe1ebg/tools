// SOTA Alerts Map: state, rendering order, the toolbar and start-up.
// A live client of SOTA's public API: read AGENTS.md (API call inventory)
// before adding requests.

import { localZoneText } from '../../shared/js/time.js';
import { copyToClipboard, fill, popover, trackExpanded } from '../../shared/js/dom.js';
import { closeOnEscape, closePanel } from '../../shared/js/panels.js';
import { commitUrl, extLink, releaseText } from '../../shared/js/sources.js';
import { initHelpDialog } from '../../shared/js/helpdialog.js';
import { tx, i18nInit, i18nApply, i18nToggle } from '../../shared/js/i18n.js';
import { isoDateFromText, isoBindDateField } from '../../shared/js/isodate.js';
import { fetchAlerts, fetchSummit, searchSummits, searchText, SEARCH_MIN_CHARS, fetchJson, SUMMIT_LOOKUP_URL, ALL_SUMMITS_URL } from './api.js';
import {
  parseAlerts, computeDataBounds, filterAlertsByRange, capDefaultToDate, groupAlertsBySummit, alertSummitKey,
  matchesBandModeFilter, facetsPresent, bandsOffered, BAND_SORT_ORDER, MODE_SORT_ORDER, parseOwnCallsigns, isOwnAlert,
} from './alerts.js';
import { timeDisplayPair } from './format.js';
import {
  splitSummitKey, candidateFromSearchResult, lookupFromRows, summitsFromRecords,
  normalizeSummitFilter, normalizeRange, countSetFilters, newestActivation, summitFilterPredicate, utcYear, EMPTY_SUMMIT_FILTER,
} from './summits.js';
import { createSummitResolver, lazy, lazyRetryOnDemand, FALLBACK_LIVE_BUDGET } from './lookup.js';
import { shareSearch, parseShareSearch, sharedLinkKeys, MAX_SHARED_PINS, MAX_SHARED_LIVE_LOOKUPS } from './share.js';
import { createLatest, createExclusive, isAbort } from './request.js';
import * as store from './store.js';
import { createWarnings } from './warnings.js';
import { createMap, USER_LOCATION_ZOOM } from './map.js';
import { createPathCheck } from './pathcheck.js';
import {
  renderAlertList, renderCandidatesList, renderFindList, renderFacetGroup, renderStats, renderRefIndicator,
  renderFoldCount, renderFoldSign,
} from './view.js';
import { summitIndex, findSummits, summitsInView, findAlerts } from './find.js';

const $id = id => document.getElementById(id);

const state = {
  rawAlerts: [],
  bounds: null,
  summitMap: new Map(),
  referenceKey: null, // "ASSOC/CODE" of the summit chosen as the distance/elevation reference point, if any
  pathCheckKey: null, // the summit of the open path check: the map keeps the dashed line to the reference
  candidates: store.loadCandidates(), // pinned summits (searched by name/code), independent of whether they currently have an alert
  userLocation: null, // {lat, lon} from the browser's geolocation API, or null if unavailable/denied
  selectedBands: store.loadBands(), // empty set = no band filter (show all)
  selectedModes: store.loadModes(), // empty set = no mode filter (show all)
  summitFilter: store.loadSummitFilter(), // the filters of the "all summits" dots (summits.js)
  timeDisplay: 'utc', // 'utc' | 'local' — set for real by initTimeDisplay() during init(), before anything renders
  currentGroups: new Map(), // this render's summit key -> {alerts, ...}, used by the pinned-summits list to show "alert: ..." without a separate lookup
  chosenKey: null, // the summit chosen in the list of "find and pin", until its card closes (chooseResult())
};

const warnings = createWarnings($id('warnings'), { afterLast: $id('map') });

// Event warnings for the saves the user should hear about.
function warnUnless(ok, key, msg){
  if (ok) warnings.drop(key);
  else warnings.add(msg, key);
}
const saveCandidates = () => warnUnless(store.saveCandidates(state.candidates), 'store-pins',
  tx('could not save your pinned summits locally (storage full or blocked).', 'die Seite konnte die angehefteten Gipfel nicht lokal speichern (Speicher voll oder gesperrt).'));

/* ---------- summit lookup (lookup.js; the order is in AGENTS.md) ---------- */

// A failed load is not retried on every resolveSummits() call (it's ~10MB),
// only once more per "refresh alerts" click; meanwhile the resolver caps
// the live lookups (FALLBACK_LIVE_BUDGET) and noteLookupStatus() says so.
const loadSummitLookup = lazyRetryOnDemand(async () => lookupFromRows(await fetchJson(SUMMIT_LOOKUP_URL)));
// The "all summits" list, and once loaded what it says about activations:
// its newest date (null: a list from a build without activation data).
let allSummitsInfo = null;
const loadAllSummits = lazy(async () => {
  const data = summitsFromRecords(await fetchJson(ALL_SUMMITS_URL));
  allSummitsInfo = { newest: newestActivation(data) };
  return data;
});
const hasActivationData = () => allSummitsInfo?.newest != null;

const resolveSummits = createSummitResolver({
  loadCache: store.loadSummitCache,
  saveCache: cache => warnUnless(store.saveSummitCache(cache), 'store-cache',
    tx('could not save the summit coordinate cache locally (storage full or blocked). The page loads the coordinates again at each visit.', 'die Seite konnte den Zwischenspeicher der Gipfelkoordinaten nicht lokal speichern (Speicher voll oder gesperrt). Sie lädt die Koordinaten bei jedem Besuch neu.')),
  loadLookup: loadSummitLookup,
  fetchSummit,
});

// After a resolveSummits() call: warn while the built-in summit list is
// unavailable, drop the warning once it loaded.
function noteLookupStatus(resolved){
  if (resolved.lookupError){
    warnings.add(tx(`could not load the built-in summit list (${resolved.lookupError.message}). The page looks up summits from the SOTA API instead, at most ${FALLBACK_LIVE_BUDGET} per visit. The map cannot show the other summits. "refresh alerts" tries to load the list again.`, `die Seite konnte die eingebaute Gipfelliste nicht laden (${resolved.lookupError.message}). Sie fragt die Gipfel stattdessen bei der SOTA-API ab, höchstens ${FALLBACK_LIVE_BUDGET} pro Besuch. Die übrigen Gipfel kann die Karte nicht zeigen. „Alerts aktualisieren“ versucht die Liste erneut zu laden.`), 'summit-lookup');
  } else if (loadSummitLookup.loaded()){
    warnings.drop('summit-lookup');
  }
}

/* ---------- actions ---------- */

function setReference(key){
  state.referenceKey = key;
  renderAll();
}

// asReference: also select it as the distance/elevation reference point.
// Setting a reference implies pinning it too — the reference needs its
// own marker on the map (distance/elevation math needs its coordinates
// from state.summitMap, and visually a line to nowhere would be
// confusing), and pinning is what puts an unalerted summit on the map.
function pinCandidate(cand, { asReference = false } = {}){
  if (cand.lat == null || cand.lon == null) return;
  state.candidates.set(cand.key, cand);
  saveCandidates();
  if (asReference) state.referenceKey = cand.key;
  renderAll();
}
function unpinCandidate(key){
  state.candidates.delete(key);
  saveCandidates();
  renderAll();
}

// #all-summits-note is a live region: only write it when the text
// changes, so panning doesn't re-announce the same note on every move.
function setAllSummitsNote(text){
  const note = $id('all-summits-note');
  if (note.textContent !== text) note.textContent = text;
}

let mapView = null; // createMap(), in init()

// German or English (#108 C3): the saved choice, else the browser's
// language; set before anything builds text.
const LANG_PREF = 'oe1ebg-sota-lang';
i18nInit(LANG_PREF);
i18nApply();

// The path check (#408): the sheet beside the map. It holds the summit by
// its key: an alert, a pin or a dot of "all summits".
const pathSummit = key => state.summitMap.get(key) || loadAllSummits.loaded()?.find(s => s.key === key) || null;
const pathCheck = createPathCheck({
  panel: $id('path-panel'),
  getState: () => ({ referenceKey: state.referenceKey, summit: pathSummit }),
  // the map takes the room back
  onClose: () => {
    state.pathCheckKey = null;
    mapView?.updateDistanceLine();
    mapView?.map.invalidateSize({ animate: false });
  },
});

// The language switch: every text built here again (the map's layer names
// and credits too); the view, the filters and the pins stay. Notes already
// in the warnings box keep their language.
function relabel(){
  i18nApply();
  applyTimeDisplayButtons();
  renderSummitFilterPanel();
  mapView?.relabel();
  renderAll();
  pathCheck.relabel();
}

// The date range fields hold typed text (ISO, ../shared/js/isodate.js):
// their date as YYYY-MM-DD, or '' while it is incomplete or no date.
function rangeDate(id){ return isoDateFromText($id(id).value); }

/* ---------- shareable link ---------- */

function buildShareUrl(){
  const url = new URL(location.href);
  url.search = shareSearch({
    from: rangeDate('range-from'),
    to: rangeDate('range-to'),
    ref: state.referenceKey,
    pins: [...state.candidates.keys()],
    bands: [...state.selectedBands],
    modes: [...state.selectedModes],
    summitFilter: state.summitFilter,
  });
  url.hash = '';
  return url.toString();
}

// Applies from/ref/pins/bands/modes found in the URL's query string, if
// any, at startup. Pins are *merged* into whatever's already pinned
// locally, never replacing it — opening someone else's shared link
// shouldn't wipe out summits you'd already pinned yourself. Returns
// whether anything was actually applied, so init() knows to force-frame
// the view to it (overriding the "restore my last view" default).
async function applySharedStateFromUrl(){
  const shared = parseShareSearch(location.search);
  if (!shared) return false;

  // a date input dropped anything but a date; the text fields do the same
  if (shared.from) $id('range-from').value = isoDateFromText(shared.from);
  if (shared.to) $id('range-to').value = isoDateFromText(shared.to);
  if (shared.bands){
    state.selectedBands = new Set(shared.bands);
    store.saveBands(state.selectedBands);
  }
  if (shared.modes){
    state.selectedModes = new Set(shared.modes);
    store.saveModes(state.selectedModes);
  }
  // only the valid filters of the link, each over the kept one; they switch
  // "all summits" on, because the sender wants to show these dots
  if (Object.keys(shared.summitFilter).length) setSummitFilter({ ...state.summitFilter, ...shared.summitFilter });

  // ref and pins are validated, deduplicated and capped by parseShareSearch()
  if (shared.dropped){
    warnings.add(tx(`the page skipped ${shared.dropped} pin${shared.dropped === 1 ? '' : 's'} from the shared link (not a summit reference like OE/WI-001, repeated, or over the limit of ${MAX_SHARED_PINS} pins).`, `die Seite hat ${shared.dropped} ${shared.dropped === 1 ? 'Pin' : 'Pins'} aus dem geteilten Link übersprungen (keine Gipfelkennung wie OE/WI-001, doppelt oder über der Grenze von ${MAX_SHARED_PINS} Pins).`), 'shared-pins');
  }
  if (shared.badRef) warnings.add(tx('the reference in the shared link is not a summit reference like OE/WI-001. The page skipped it.', 'der Bezug im geteilten Link ist keine Gipfelkennung wie OE/WI-001. Die Seite hat ihn übersprungen.'), 'shared-ref');
  const refKey = shared.ref;
  // The reference always needs its own marker to mean anything (distance/
  // elevation math needs its coordinates), so it gets resolved as a pin
  // too, same as clicking "set as reference" in a card — and
  // first, so the live-lookup cap below never cuts it.
  const pinKeys = sharedLinkKeys(shared);

  // Routed through resolveSummits() (static-lookup-first, live API as
  // fallback, concurrency-capped) rather than a raw per-key fetchSummit()
  // loop — a shared link with many pins shouldn't fire an unbounded
  // Promise.all of live requests any more than loading alerts should —
  // and with its own cap on live requests (share.js), since a link is
  // input from anyone.
  const toFetch = pinKeys.filter(k => !state.candidates.has(k)).map(key => ({ key, ...splitSummitKey(key) }));
  const resolvedMap = await resolveSummits(toFetch, false, { maxLive: MAX_SHARED_LIVE_LOOKUPS });
  noteLookupStatus(resolvedMap);
  const overBudget = new Set(resolvedMap.overBudget || []);
  let anyMissing = false;
  for (const e of toFetch){
    const summit = resolvedMap.get(e.key);
    if (summit) state.candidates.set(e.key, { key: e.key, assoc: e.assoc, code: e.code, ...summit });
    else if (!overBudget.has(e.key)) anyMissing = true;
  }
  if (toFetch.length) saveCandidates();
  if (anyMissing) warnings.add(tx('the page could not find some summits from the shared link and skipped them.', 'die Seite hat einige Gipfel aus dem geteilten Link nicht gefunden und übersprungen.'), 'shared-link');
  if (overBudget.size){
    const n = tx(`the page skipped ${overBudget.size} summit${overBudget.size === 1 ? '' : 's'} from the shared link`, `die Seite hat ${overBudget.size} Gipfel aus dem geteilten Link übersprungen`);
    warnings.add(resolvedMap.lookupError
      ? tx(`${n}: the built-in summit list is not available, and live SOTA API lookups are limited meanwhile.`, `${n}: Die eingebaute Gipfelliste ist nicht verfügbar, und Abfragen bei der SOTA-API sind solange begrenzt.`)
      : tx(`${n}: not in the built-in summit list, and a shared link looks up at most ${MAX_SHARED_LIVE_LOOKUPS} summits from the SOTA API.`, `${n}: nicht in der eingebauten Gipfelliste, und ein geteilter Link fragt höchstens ${MAX_SHARED_LIVE_LOOKUPS} Gipfel bei der SOTA-API ab.`), 'shared-budget');
  }

  if (refKey && state.candidates.has(refKey)) state.referenceKey = refKey;
  else if (refKey) warnings.add(tx(`the page could not find the reference summit of the shared link (${refKey}).`, `die Seite hat den Bezugsgipfel des geteilten Links (${refKey}) nicht gefunden.`), 'shared-ref');

  // Strip the query string once applied — otherwise it'd linger and go
  // stale the moment anything changes locally; "share" always builds a
  // fresh link from current state rather than treating the URL as live.
  history.replaceState(null, '', location.pathname + location.hash);
  return true;
}

/* ---------- loading ---------- */

// The two refresh buttons and start-up share one guard: a refresh never
// runs while another one does (otherwise the last one to finish would
// win, whatever was asked last), the buttons are disabled meanwhile and
// always enabled again afterwards, also after an error.
const refreshing = createExclusive(busy => {
  for (const id of ['btn-refresh-alerts', 'btn-refresh-summits']) $id(id).disabled = busy;
});

// When the alerts on screen were fetched; `stale` once a later refresh
// failed and they are the last-known ones (shown in #alerts-age).
const alertsStatus = { loadedAt: null, stale: false };
const alertsTime = () => timeDisplayPair(alertsStatus.loadedAt.toISOString(), true, state.timeDisplay).primary;

// True while the start's decision to frame the markers (no kept view, or a
// shared link) is not yet carried out by a successful load of alerts. The
// start sets it. A successful load clears it, and so does the operator who
// chooses a view (moves the map or presses "locate me"): a refresh keeps
// the view unless it is the first successful load after a failed start and
// the operator has not chosen a view meanwhile.
let framingOwed = false;
let viewWasChosen = false; // also before start-up has decided on the framing (a path check opened at once)
const viewChosen = () => { framingOwed = false; viewWasChosen = true; };

// Returns whether new alerts were loaded. A failed refresh keeps the alerts
// already shown (marked as stale) rather than emptying the map.
async function loadAlerts(){
  // Fetch, validate and derive everything first; only then replace the
  // alerts on screen: a malformed response is a failed refresh like a
  // network error and must not leave half-updated state behind.
  let parsed, bounds;
  try {
    parsed = parseAlerts(await fetchAlerts());
    bounds = computeDataBounds(parsed.alerts);
  } catch (err) {
    // a warning, not an error: the page says so in #warnings
    console.warn('could not load SOTA alerts:', err);
    if (alertsStatus.loadedAt){
      alertsStatus.stale = true;
      warnings.add(tx(`could not refresh SOTA alerts (${err.message}). The map still shows the alerts loaded at ${alertsTime()}. Try "refresh alerts" again later.`, `die Seite konnte die SOTA-Alerts nicht aktualisieren (${err.message}). Die Karte zeigt weiter die Alerts von ${alertsTime()}. „Alerts aktualisieren“ später erneut versuchen.`), 'alerts');
    } else {
      warnings.add(tx(`could not load SOTA alerts (${err.message}). If this persists it may be a CORS/network problem — check the browser console, then try "refresh alerts".`, `die Seite konnte die SOTA-Alerts nicht laden (${err.message}). Wenn das so bleibt, ist es vielleicht ein CORS- oder Netzproblem. Die Browser-Konsole prüfen, dann „Alerts aktualisieren“ versuchen.`), 'alerts');
    }
    return false;
  }
  state.rawAlerts = parsed.alerts;
  state.bounds = bounds;
  alertsStatus.loadedAt = new Date();
  alertsStatus.stale = false;
  warnings.drop('alerts');
  if (parsed.skipped){
    warnings.add(tx(`the page skipped ${parsed.skipped} malformed alert${parsed.skipped === 1 ? '' : 's'} in SOTA's feed.`, `die Seite hat ${parsed.skipped} ${parsed.skipped === 1 ? 'fehlerhaften Alert' : 'fehlerhafte Alerts'} im SOTA-Feed übersprungen.`), 'alerts-skipped');
  } else {
    warnings.drop('alerts-skipped');
  }
  if (state.bounds){
    const fromEl = $id('range-from');
    const toEl = $id('range-to');
    // SOTA's feed isn't a strict rolling window — most alerts cluster in
    // the next few days, but a handful get posted far in advance (seen
    // live: one alert dated ~2 years out among ~350 mostly-near-term
    // ones). Using the literal max as the default "to" date would make
    // the initial view absurdly wide, so default to a 14-day window from
    // the earliest available date and expose the true bounds as the
    // calendar's range so users can still reach further-out alerts.
    fromEl.dataset.min = toEl.dataset.min = state.bounds.min;
    fromEl.dataset.max = toEl.dataset.max = state.bounds.max;
    if (!fromEl.value) fromEl.value = state.bounds.min;
    if (!toEl.value) toEl.value = capDefaultToDate(state.bounds.min, state.bounds.max);
  }
  return true;
}

async function loadSummits(force){
  const groups = groupAlertsBySummit(state.rawAlerts);
  const entries = [...groups.values()].map(g => ({ key: g.key, assoc: g.associationCode, code: g.summitCode }));
  const resolved = await resolveSummits(entries, force);
  if (!force) noteLookupStatus(resolved);
  // A lookup that failed this time (timeout, API down — mostly on a forced
  // refresh) keeps the coordinates already known rather than dropping the
  // summit off the map.
  for (const e of entries){
    if (!resolved.has(e.key) && state.summitMap.has(e.key)) resolved.set(e.key, state.summitMap.get(e.key));
  }
  state.summitMap = resolved;
}

// The age of the alerts in the status line; old ones also as a sign of the
// folded-in area (#373), with the same text for a screen reader.
function renderAlertsAge(){
  const age = $id('alerts-age');
  age.classList.toggle('stale', alertsStatus.stale);
  age.textContent = !alertsStatus.loadedAt ? ''
    : alertsStatus.stale
      ? tx(`⚠ alerts as of ${alertsTime()} (refresh failed)`, `⚠ Alerts von ${alertsTime()} (Aktualisieren fehlgeschlagen)`)
      : tx(`alerts as of ${alertsTime()}`, `Alerts von ${alertsTime()}`);
  renderFoldSign($id('fold-stale'), alertsStatus.stale, tx('⚠ old', '⚠ alt'), age.textContent);
}

/* ---------- rendering ---------- */

// The identity of a range warning is the range as one item: a closed one
// comes back when the range changes.
function checkRangeWarning(from, to, bounds){
  if (!bounds) return;
  if (from < bounds.min || to > bounds.max){
    warnings.render('range', [`${from}..${to}`], tx(`SOTA's public alerts feed currently only covers ${bounds.min} – ${bounds.max}. It has no data outside this range: it is a rolling feed of the next days, not an archive.`, `Der öffentliche Alert-Feed von SOTA umfasst derzeit nur ${bounds.min} – ${bounds.max}. Außerhalb davon hat er keine Daten: Er ist ein laufender Feed der nächsten Tage, kein Archiv.`));
  }
}

function checkMissingSummits(groups, summitMap){
  const missing = [...groups.values()].filter(g => !summitMap.has(g.key));
  if (missing.length){
    warnings.render('missing', missing.map(g => g.key), tx(`could not place ${missing.length} alert${missing.length === 1 ? '' : 's'} on the map (summit lookup failed for: ${missing.map(g => g.key).join(', ')}).`, `die Seite konnte ${missing.length} ${missing.length === 1 ? 'Alert' : 'Alerts'} nicht auf die Karte setzen (Gipfel nicht gefunden: ${missing.map(g => g.key).join(', ')}).`));
  }
}

function checkPastRangeNote(from, to){
  const todayUtc = new Date().toISOString().slice(0, 10);
  if (to && to < todayUtc){
    warnings.render('past-range', [`${from}..${to}`], tx(`The date range is fully in the past. SOTA's alerts feed shows only planned activations, not confirmed ones, and this tool has no archive. For the actual activations of a summit, open its card and use the "sotadata ↗" or "sotl.as ↗" link.`, `Der Zeitraum liegt ganz in der Vergangenheit. Der Alert-Feed von SOTA zeigt nur geplante Aktivierungen, keine bestätigten, und dieses Werkzeug hat kein Archiv. Für die tatsächlichen Aktivierungen eines Gipfels seine Karte öffnen und „sotadata ↗“ oder „sotl.as ↗“ verwenden.`));
  }
}

// A group button's label, with the number of its filters that are set; the
// icon and the chevron of the button stay.
function setGroupLabel(button, en, de, n){
  button.querySelector('.group-label').textContent = n ? tx(`${en} (${n})`, `${de} (${n})`) : tx(en, de);
}

// The numbers of set filters: on the buttons of their groups, and as the
// sign of the folded-in area (#373). Own callsigns do not count: they filter
// nothing.
function renderFilterCounts(){
  const filters = state.selectedBands.size + state.selectedModes.size;
  const summits = countSetFilters(state.summitFilter);
  setGroupLabel($id('btn-group-filters'), 'filters', 'Filter', filters);
  setGroupLabel($id('btn-group-summits'), 'summits', 'Gipfel', summits);
  renderFoldSign($id('fold-filter'), filters + summits > 0, tx('filter', 'Filter'), tx('filters are set', 'Filter gesetzt'));
}

function renderBandModeFacets(alerts){
  renderFacetGroup($id('band-checks'), bandsOffered(alerts), BAND_SORT_ORDER, state.selectedBands);
  renderFacetGroup($id('mode-checks'), facetsPresent(alerts).modes, MODE_SORT_ORDER, state.selectedModes);
  renderFilterCounts();
}

function updateStats(visible, groups, ownSet){
  renderStats($id('stats'), {
    alerts: visible.length,
    onMap: [...groups.values()].filter(g => state.summitMap.has(g.key)).length,
    mine: visible.filter(a => isOwnAlert(a, ownSet)).length,
  });
  renderFoldCount($id('fold-count'), visible.length);
  renderAlertsAge();
  const ref = state.referenceKey ? state.summitMap.get(state.referenceKey) : null;
  renderRefIndicator($id('ref-indicator'),
    state.referenceKey ? { name: ref ? ref.name : state.referenceKey, key: state.referenceKey } : null,
    () => setReference(null));
}

// fitView: true only for the framing that the start owes (see framingOwed),
// paid by the first successful load of alerts — see map.js renderMarkers()
// for why this matters.
function renderAll(fitView = false){
  warnings.begin();
  try { renderAllParts(fitView); }
  finally { warnings.flush(); }
}
function renderAllParts(fitView){
  const from = rangeDate('range-from');
  const to = rangeDate('range-to');
  const ownSet = parseOwnCallsigns($id('callsigns-input').value);
  checkPastRangeNote(from, to);
  const dateFiltered = filterAlertsByRange(state.rawAlerts, from, to);
  checkRangeWarning(from, to, state.bounds);
  // Facet checkboxes are built from the date-filtered set (not yet
  // band/mode-filtered) so all currently-relevant options stay offered
  // regardless of which ones are checked right now.
  renderBandModeFacets(dateFiltered);
  const visible = dateFiltered.filter(a => matchesBandModeFilter(a, state.selectedBands, state.selectedModes));
  const groups = groupAlertsBySummit(visible);
  // Fold in pinned candidate summits that don't already have an alert in
  // this window — search results already carry lat/lon, so no separate
  // per-summit fetch is needed to place them on the map.
  for (const [key, cand] of state.candidates){
    if (!groups.has(key)) groups.set(key, { key, associationCode: cand.assoc, summitCode: cand.code, alerts: [] });
    if (!state.summitMap.has(key)) state.summitMap.set(key, cand);
  }
  checkMissingSummits(groups, state.summitMap);
  state.currentGroups = groups;
  mapView.renderMarkers(groups, { ownSet, fitView });
  const ctx = { ownSet, summitMap: state.summitMap, referenceKey: state.referenceKey, timeDisplay: state.timeDisplay, groups };
  renderAlertList($id('list-items'), visible, ctx, mapView.hover);
  renderCandidatesList($id('candidates-items'), state.candidates, ctx, { hover: mapView.hover, unpin: unpinCandidate });
  markChosenRows();
  mapView.renderAllSummitsOverlay(); // re-exclude/-include summits that just became (un)pinned or the reference
  updateStats(visible, groups, ownSet);
  pathCheck.refresh(); // a new or cleared reference, or moved summit data
}

/* ---------- "find and pin": the search and "find in view" ---------- */

// The field searches the bundled summit list (find.js) and the loaded
// alerts, and sends no request. Only when the list cannot load does it ask
// the SOTA search API (the fallback), with the rules of sota-requests.
const FIND_MIN_CHARS = 2;
const FIND_DEBOUNCE_MS = 120;
const FALLBACK_DEBOUNCE_MS = 350;
// Session-only, case-insensitive memo of the fallback's answers: a text
// whose answer arrived is not sent again.
const summitSearchCache = new Map();
// "Latest wins" for the list: a text search, the fallback, "find in view"
// and a text below the minimum each supersede (and abort) the one before,
// so a late answer never replaces newer matches or opens the list again.
const summitSearch = createLatest();
let findTimer = null;
let findList = null; // popover() of #summit-search, wireFind()
// The list shows the matches of the field's text: Enter picks only then,
// never a row of an older text (an input clears it, showFind() sets it).
let findCurrent = true;
let findRings = [];  // the matches with a position, for the rings: [{ key, lat, lon }]

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const mapCentre = () => { const c = mapView.map.getCenter(); return { lat: c.lat, lon: c.lng }; };
const viewBounds = () => {
  const b = mapView.map.getBounds();
  return { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
};
const hasMarker = key => state.currentGroups.has(key) && state.summitMap.has(key);

// #search-status is a live region: only write it when the text changes.
function setSearchStatus(text){
  const status = $id('search-status');
  if (status.textContent !== text) status.textContent = text;
}

// Where a result is, as the badge of its row; '' for a summit that is not
// on the map.
function placeOf(key, rec, alert){
  if (alert && !state.currentGroups.get(key)?.alerts.includes(alert)) return tx('hidden by the filters', 'durch Filter verborgen');
  if (state.candidates.has(key)) return tx('pinned', 'angeheftet');
  if (!hasMarker(key)) return '';
  return mapView.inView(rec) ? tx('on the map', 'auf der Karte') : tx('on the map, outside the view', 'auf der Karte, außerhalb des Ausschnitts');
}

const countText = (n, total, en, de) => total > n ? tx(`${en} (${n} of ${total})`, `${de} (${n} von ${total})`) : tx(`${en} (${total})`, `${de} (${total})`);

// The rings of the matches, only while the list is open; activeKey: the
// match with the focus or the pointer.
const ringMatches = (activeKey = null) => mapView.markFound($id('summit-pop').hidden ? [] : findRings, activeKey);

// The list under the field: notes, then the sections, and the rings.
function showFind(notes, sections = []){
  const rows = sections.flatMap(s => s.rows);
  findRings = rows.filter(r => r.rec).map(r => ({ key: r.key, lat: r.rec.lat, lon: r.rec.lon }));
  const pop = $id('summit-pop');
  findCurrent = true;
  renderFindList(pop, { notes, sections, timeDisplay: state.timeDisplay }, { choose: chooseResult, focus: ringMatches, leave: () => ringMatches() });
  findList.update();
  ringMatches();
}

// The matches of a text: the alerts by callsign first, then the summits.
// summits: findSummits()'s answer, or null when it is not there.
function showMatches(alerts, summits, notes = []){
  const sections = [];
  if (alerts.total){
    sections.push({ head: countText(alerts.rows.length, alerts.total, 'Alerts', 'Alerts'), rows: alerts.rows.map(alert => {
      const key = alertSummitKey(alert);
      const rec = state.summitMap.get(key) || loadSummitLookup.loaded()?.get(key);
      return { key, rec, alert, place: rec ? placeOf(key, rec, alert) : '' };
    }) });
  }
  if (summits?.total){
    sections.push({ head: countText(summits.rows.length, summits.total, 'Summits', 'Gipfel'),
      rows: summits.rows.map(({ key, rec }) => ({ key, rec, place: placeOf(key, rec) })) });
  }
  const n = summits?.total || 0;
  if (!alerts.total && !n && !notes.length) notes = [tx('no summit and no alert found.', 'kein Gipfel und kein Alert gefunden.')];
  showFind(notes, sections);
  setSearchStatus(tx(`${alerts.total} alert${alerts.total === 1 ? '' : 's'}, ${n} summit${n === 1 ? '' : 's'} found`,
    `${alerts.total} ${alerts.total === 1 ? 'Alert' : 'Alerts'}, ${n} Gipfel gefunden`));
}

function clearFind(){
  clearTimeout(findTimer);
  summitSearch.cancel();
  showFind([]);
  setSearchStatus('');
}

async function findText(term){
  const run = summitSearch.begin();
  if (!loadSummitLookup.loaded()) showFind([tx('searching…', 'suche…')]);
  let lookup;
  try { lookup = await loadSummitLookup(); }
  catch { await findWithApi(run, term); return; }
  if (!run.isCurrent()) return;
  showMatches(findAlerts(state.rawAlerts, term), findSummits(summitIndex(lookup), term, mapCentre()));
}

// The fallback: the SOTA search API, 3 characters of the part that goes
// out (api.js) and 350 ms after the last change; its answer is filtered
// and ordered by find.js. When it fails, the matching alerts stay.
async function findWithApi(run, term){
  if (!run.isCurrent()) return;
  const alerts = findAlerts(state.rawAlerts, term);
  if (searchText(term).length < SEARCH_MIN_CHARS){
    showMatches(alerts, null, [tx('without the built-in summit list, the summit search needs 3 characters.', 'ohne die eingebaute Gipfelliste braucht die Gipfelsuche 3 Zeichen.')]);
    return;
  }
  const cacheKey = term.toLowerCase();
  let answer = summitSearchCache.get(cacheKey);
  if (!answer){
    await delay(FALLBACK_DEBOUNCE_MS - FIND_DEBOUNCE_MS);
    if (!run.isCurrent()) return;
    showFind([tx('searching…', 'suche…')]);
    try { answer = await searchSummits(term, run.signal); }
    catch (err) {
      if (isAbort(err) || !run.isCurrent()) return;
      const text = tx(`search failed (${err.message}).`, `Suche fehlgeschlagen (${err.message}).`);
      showMatches(alerts, null, [text]);
      setSearchStatus(text);
      return;
    }
    summitSearchCache.set(cacheKey, answer);
    if (!run.isCurrent()) return;
  }
  const entries = answer.map(candidateFromSearchResult).filter(Boolean).map(c => [c.key, c]);
  showMatches(alerts, findSummits(summitIndex(entries), term, mapCentre()));
}

// "find in view": the summits of the bundled list in the visible part of
// the map, nearest to the centre first. No request: without the list it
// says so.
async function findInView(){
  clearTimeout(findTimer);
  const run = summitSearch.begin();
  $id('summit-search').focus(); // the list belongs to the field
  if (!loadSummitLookup.loaded()) showFind([tx('searching…', 'suche…')]);
  let lookup;
  try { lookup = await loadSummitLookup(); }
  catch {
    if (!run.isCurrent()) return;
    const text = tx('the built-in summit list is not available, so the page cannot list the summits in view.', 'die eingebaute Gipfelliste ist nicht verfügbar, daher kann die Seite die Gipfel im Ausschnitt nicht auflisten.');
    showFind([text]);
    setSearchStatus(text);
    return;
  }
  if (!run.isCurrent()) return;
  const { rows, total } = summitsInView(summitIndex(lookup), viewBounds(), mapCentre());
  const head = total > rows.length
    ? tx(`In view: ${rows.length} of ${total} summits, nearest first`, `Im Ausschnitt: ${rows.length} von ${total} Gipfeln, nächste zuerst`)
    : tx(`In view: ${total} summit${total === 1 ? '' : 's'}, nearest first`, `Im Ausschnitt: ${total} Gipfel, nächste zuerst`);
  showFind(total ? [] : [tx('no summit in view.', 'kein Gipfel im Ausschnitt.')],
    total ? [{ head, rows: rows.map(({ key, rec }) => ({ key, rec, place: placeOf(key, rec) })) }] : []);
  setSearchStatus(tx(`${total} summit${total === 1 ? '' : 's'} in view`, `${total} Gipfel im Ausschnitt`));
}

// The one place that marks the rows of the chosen result in the list panel.
function markChosenRows(){
  for (const row of document.querySelectorAll('#list-panel .list-item')){
    const on = !!state.chosenKey && row.dataset.summitKey === state.chosenKey;
    row.classList.toggle('found', on);
    if (on) row.setAttribute('aria-current', 'true');
    else row.removeAttribute('aria-current');
  }
}
function setChosen(key){
  state.chosenKey = key;
  markChosenRows();
}

// A result is chosen: a summit that is not on the map is pinned first,
// then its card opens with the ring (map.js showFound()).
function chooseResult(key, rec){
  findList.hide();
  if (!hasMarker(key)) pinCandidate({ key, ...splitSummitKey(key), ...rec });
  setChosen(key);
  mapView.showFound(key, focusFieldClosed);
  document.querySelector('#list-panel .list-item.found')?.scrollIntoView({ block: 'nearest' });
}

// After the card of a chosen result: the focus goes back to the field,
// and the list stays closed until the next input or focus by the operator.
function focusFieldClosed(){
  $id('summit-search').focus();
  findList.hide();
}

function wireFind(){
  const input = $id('summit-search');
  findList = popover(input, $id('summit-pop'), { onToggle: () => ringMatches(), enterPicksFirst: () => findCurrent });
  input.addEventListener('input', () => {
    findCurrent = false;
    clearTimeout(findTimer);
    summitSearch.cancel();
    const term = input.value.trim();
    if (term.length < FIND_MIN_CHARS){ clearFind(); return; }
    findTimer = setTimeout(() => findText(term), FIND_DEBOUNCE_MS);
  });
  $id('btn-area-search').addEventListener('click', findInView);
}

/* ---------- geolocation ---------- */

// Resolves to {lat, lon} or null — never rejects, so callers don't need
// try/catch for the (expected, non-error) cases of no API, denial, or
// timeout. A short timeout keeps this from blocking the UI noticeably if
// the browser is slow to get a fix or the permission prompt is ignored.
function tryGeolocate(){
  return new Promise(resolve => {
    if (!('geolocation' in navigator)){ resolve(null); return; }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 6000, maximumAge: 300000 }
    );
  });
}

// True when the visitor already allowed geolocation for this site, so
// asking for the position shows no prompt. Without the Permissions API
// (Safari < 16) false: then only the "locate me" button asks.
async function geolocationAllowed(){
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state === 'granted';
  } catch { return false; }
}

/* ---------- theme and time display ----------
   The theme toggle, the stored choice and <html data-theme> are all
   handled by the shared ../shared/js/theme.js (loaded first in <head>).
   Pins, popups and controls follow the theme through CSS variables on
   their own; only the distance line reads a colour (--route) from JS, so
   redraw it when the theme flips (also when the OS theme changes while on
   "auto"). */

function watchTheme(){
  new MutationObserver(() => { if (mapView) mapView.updateDistanceLine(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

// UTC/local time display — same .toggle look as the theme switch,
// except changing it needs a re-render (every alert time on screen goes
// through timeDisplayPair(), keyed off state.timeDisplay).
function applyTimeDisplayButtons(){
  document.querySelectorAll('#time-toggle button').forEach(b => {
    const on = b.dataset.timeChoice === state.timeDisplay;
    b.setAttribute('aria-pressed', String(on));
    // the local choice names the device's zone and its offset now
    if (b.dataset.timeChoice === 'local') b.textContent = localZoneText('local');
  });
}
function initTimeDisplay(){
  state.timeDisplay = store.loadTimeDisplay();
  applyTimeDisplayButtons();
  document.querySelectorAll('#time-toggle button').forEach(b => {
    b.addEventListener('click', () => {
      state.timeDisplay = b.dataset.timeChoice;
      store.saveTimeDisplay(state.timeDisplay);
      applyTimeDisplayButtons();
      renderAll();
    });
  });
}

/* ---------- event wiring ---------- */

// Enter/Space on a focused alert row (role=button) acts like a click.
// A click without a pointer (detail 0: keyboard, or a screen reader's
// activate) re-renders the list, so focus is put back on the same row
// (or the same row's hidden reference button) afterwards.
function onListRowKeydown(e){
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const item = e.target;
  if (!item.classList || !item.classList.contains('list-item') || item.getAttribute('role') !== 'button') return;
  e.preventDefault(); // Space would scroll the list
  item.click();
}
function refocusListRow(container, item, fromKeyboard){
  if (!fromKeyboard) return;
  const key = item.dataset.summitKey;
  const alertId = item.dataset.alertId;
  const sel = alertId != null
    ? `.list-item[data-alert-id="${CSS.escape(alertId)}"]`
    : `.list-item[data-summit-key="${CSS.escape(key)}"] [data-toggle-ref]`;
  const target = container.querySelector(sel);
  if (target) target.focus();
}

// A row click toggles that summit as the reference. Event delegation:
// the rows are rebuilt on every renderAll(). Candidates have their own
// "remove pin" button, which stops propagation (see view.js) so it doesn't
// also toggle the reference here; their hidden [data-toggle-ref] button
// (keyboard/screen readers) just lets its click bubble up to this.
function wireListToggle(container){
  container.addEventListener('click', e => {
    const item = e.target.closest('.list-item');
    if (!item) return;
    const key = item.dataset.summitKey;
    setReference(state.referenceKey === key ? null : key);
    refocusListRow(container, item, e.detail === 0);
  });
}

// Checkbox groups are rebuilt every render (facet options can change as
// the date range changes), so delegate on the stable container rather
// than binding per-checkbox.
function wireFacetGroup(containerId, selected, save){
  $id(containerId).addEventListener('change', e => {
    if (e.target.type !== 'checkbox') return;
    const set = selected();
    if (e.target.checked) set.add(e.target.value);
    else set.delete(e.target.value);
    save(set);
    renderAll();
  });
}

// The one place that switches "all summits" on or off: the switch, a change
// of its filters and a shared link all come here. The first time on loads
// the list (lazy(): a second call meanwhile waits for the same load). The
// switch stays enabled meanwhile, so it keeps the focus: switched off during
// the load, renderAllSummitsOverlay() (map.js) shows no dots.
async function setAllSummitsOn(on){
  const btn = $id('btn-toggle-all-summits');
  btn.checked = on;
  mapView.setAllSummits(on);
  if (!on){
    setAllSummitsNote('');
    return;
  }
  if (!loadAllSummits.loaded()){
    setAllSummitsNote(tx('loading…', 'lädt…'));
    try { await loadAllSummits(); warnings.drop('all-summits'); }
    catch (err) {
      btn.checked = false;
      mapView.setAllSummits(false);
      warnings.add(tx(`could not load the all-summits data (${err.message}). The build makes this file. If you run the page locally without "just fetch", the file does not exist yet.`, `die Seite konnte die Daten aller Gipfel nicht laden (${err.message}). Die Datei entsteht beim Bauen. Wenn die Seite lokal ohne „just fetch“ läuft, gibt es sie noch nicht.`), 'all-summits');
      setAllSummitsNote('');
      return;
    }
    renderSummitFilterPanel(); // the age of the data, or the controls it has no data for
  }
  mapView.renderAllSummitsOverlay();
}

/* ---------- the filters of "all summits" (summits.js) ---------- */

// The test for a dot, or null when no filter is set (map.js).
function dotFilter(){
  if (!countSetFilters(state.summitFilter)) return null;
  return summitFilterPredicate(state.summitFilter, { year: utcYear(), hasActivationData: hasActivationData() });
}

// Keep a new filter (normalised: limits exchanged, invalid parts dropped)
// and show it in the panel.
function keepSummitFilter(next){
  state.summitFilter = normalizeSummitFilter(next);
  store.saveSummitFilter(state.summitFilter);
  renderSummitFilterPanel();
}
// A filter set by the operator or a link: without dots it would do nothing.
function setSummitFilter(next){
  keepSummitFilter(next);
  setAllSummitsOn(true);
}

const ACT_FIELDS = ['sf-act-min', 'sf-act-max'];
const YEAR_RADIOS = () => document.querySelectorAll('#sf-year input[name="sf-year"]');

function markActField(input, invalid){
  input.classList.toggle('is-invalid', invalid);
  if (invalid){ input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'sf-act-error'); }
  else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
}

// The panel and its button from state.summitFilter and the loaded list.
// The fields show the kept filter again (an entry that was not valid, and
// so not applied, goes).
function renderSummitFilterPanel(){
  const f = state.summitFilter;
  $id('sf-pts-min').value = String(f.pts?.min ?? '');
  $id('sf-pts-max').value = String(f.pts?.max ?? '');
  $id('sf-act-min').value = String(f.act?.min ?? '');
  $id('sf-act-max').value = String(f.act?.max ?? '');
  for (const id of ACT_FIELDS) markActField($id(id), false);
  $id('sf-act-error').hidden = true;
  for (const r of YEAR_RADIOS()) r.checked = r.value === f.year;
  // a list without activation data: these filters can't act
  const noData = !!allSummitsInfo && !hasActivationData();
  for (const id of [...ACT_FIELDS, 'btn-sf-never']) $id(id).disabled = noData;
  for (const r of YEAR_RADIOS()) r.disabled = noData;
  $id('sf-status').textContent = noData
    ? tx('this summit list has no activation data.', 'diese Gipfelliste hat keine Daten zu Aktivierungen.')
    : allSummitsInfo?.newest ? tx(`activations up to ${allSummitsInfo.newest}`, `Aktivierungen bis ${allSummitsInfo.newest}`) : '';
  renderFilterCounts();
}

// A range is a pair of fields (min, max). The fields of the activations take
// a whole number from 0 or nothing; any other entry is marked, said next to
// the fields, and changes nothing. A change is applied at once, unless the new
// limit passes the other one: then what was entered stays in its field while
// the operator goes on in the pair, and the pair is applied when the focus
// leaves it (or on Enter), with the limits exchanged if they still cross.
function wireRange(kind, ids){
  const fields = ids.map($id);
  const commit = leaving => {
    if (kind === 'act'){
      let bad = false;
      for (const input of fields){
        const invalid = normalizeRange('act', input.value, '') === undefined;
        markActField(input, invalid);
        bad ||= invalid;
      }
      $id('sf-act-error').hidden = !bad;
      if (bad) return;
    }
    const [lo, hi] = fields.map(f => f.value.trim());
    if (!leaving && lo !== '' && hi !== '' && Number(lo) > Number(hi)) return;
    const range = normalizeRange(kind, lo, hi) ?? null;
    const kept = state.summitFilter[kind];
    if (range?.min === kept?.min && range?.max === kept?.max) return; // Enter, then change: once
    setSummitFilter({ ...state.summitFilter, [kind]: range });
  };
  for (const f of fields){
    f.addEventListener('change', () => commit(false));
    f.addEventListener('keydown', e => { if (e.key === 'Enter') commit(true); });
    f.addEventListener('focusout', e => { if (!fields.includes(e.relatedTarget)) commit(true); });
  }
}

function wireSummitFilter(){
  wireRange('pts', ['sf-pts-min', 'sf-pts-max']);
  wireRange('act', ACT_FIELDS);
  $id('btn-sf-never').addEventListener('click', () => setSummitFilter({ ...state.summitFilter, act: { min: 0, max: 0 } }));
  $id('sf-year').addEventListener('change', e => setSummitFilter({ ...state.summitFilter, year: e.target.value }));
  // clearing shows all dots again, if they are on; it switches nothing on
  $id('btn-clear-summitfilter').addEventListener('click', () => {
    keepSummitFilter(EMPTY_SUMMIT_FILTER);
    mapView.renderAllSummitsOverlay();
  });
}

/* ---------- "controls": the area above the map (#373) ---------- */

// Folds in or out what "controls" names in aria-controls (index.html), and
// shows the summary while it is folded in. What stands after the button in
// the header keeps its room (Bootstrap's .invisible: no Tab stop, not read),
// so the button keeps its place. trackExpanded() (wireEvents) sets
// aria-expanded from #controls-area. Leaflet sees only a change of the window
// by itself: invalidateSize() gives the map its new size at once and keeps
// the centre and the zoom.
function setControlsOpen(open){
  const button = $id('btn-controls');
  for (const id of button.getAttribute('aria-controls').split(' ')){
    const part = $id(id);
    const after = part.parentElement === button.parentElement && button.compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING;
    if (after) part.classList.toggle('invisible', !open);
    else part.hidden = !open;
  }
  $id('fold-summary').hidden = open;
  mapView?.map.invalidateSize({ animate: false });
}

// "share" is a menu for a moment: a choice closes it (its auto-close is
// "outside", so a click inside does not).
const closeShareMenu = () => bootstrap.Dropdown.getOrCreateInstance($id('btn-group-share')).hide();

function wireEvents(){
  // A change of the dates keeps the view, as "refresh alerts" does (#397).
  // first: a complete date is rewritten as YYYY-MM-DD before it is read
  for (const id of ['range-from', 'range-to']){
    isoBindDateField($id(id), document.querySelector(`button.date-pick[data-for="${id}"]`));
    $id(id).addEventListener('change', () => renderAll());
  }
  $id('btn-today').addEventListener('click', () => {
    const todayUtc = new Date().toISOString().slice(0, 10);
    for (const id of ['range-from', 'range-to']){
      $id(id).value = todayUtc;
      $id(id).removeAttribute('aria-invalid');
    }
    renderAll(); // keeps the view, as a change of the date fields does
  });
  $id('callsigns-input').addEventListener('change', e => {
    warnUnless(store.saveOwnCallsigns(e.target.value), 'store-callsigns',
      tx('could not save your callsign(s) locally (storage full or blocked). Enter them again at your next visit.', 'die Seite konnte die eigenen Rufzeichen nicht lokal speichern (Speicher voll oder gesperrt). Beim nächsten Besuch die Rufzeichen erneut eingeben.'));
    renderAll();
  });
  $id('btn-share').addEventListener('click', async () => {
    const btn = $id('btn-share');
    const url = buildShareUrl();
    const original = btn.textContent;
    // Clipboard API, else the shared execCommand fallback (non-secure
    // contexts); if both are blocked, a manually-copyable prompt.
    const copied = await copyToClipboard(url);
    if (!copied) window.prompt(tx('copy this share link:', 'diesen Link kopieren:'), url);
    btn.textContent = copied ? tx('link copied ✓', 'Link kopiert ✓') : tx('link ready ✓', 'Link bereit ✓');
    // the button's text change isn't announced by screen readers; this is
    const status = $id('share-status');
    status.textContent = copied ? tx('share link copied to the clipboard', 'Link in die Zwischenablage kopiert') : '';
    // the menu closes after the operator could read the text
    setTimeout(() => { btn.textContent = original; status.textContent = ''; closeShareMenu(); }, 1200);
  });
  $id('btn-open-sotlas').addEventListener('click', () => {
    window.open(mapView.sotlasUrl(), '_blank', 'noopener');
    closeShareMenu();
  });
  // Opened by a click, Enter or Space, the first entry has the focus, as
  // with ↓ (Bootstrap moves it only on ↓), as "Exportieren" in Confirm
  $id('btn-group-share').addEventListener('shown.bs.dropdown', () => $id('share-panel').querySelector('.dropdown-item').focus());
  // Closed by a choice, Esc or a click outside, the focus goes back to
  // "share" when it was in the menu or is nowhere now. It stays where the
  // operator put it meanwhile (a control that was clicked, a Tab).
  $id('btn-group-share').addEventListener('hidden.bs.dropdown', e => {
    const at = document.activeElement;
    if (at === document.body || $id('share-panel').contains(at)) e.currentTarget.focus();
  });
  $id('btn-refresh-alerts').addEventListener('click', () => refreshing.run(async () => {
    const loaded = await loadAlerts();
    loadSummitLookup.retry(); // one more attempt if the built-in summit list failed before
    if (loaded) await loadSummits(false);
    // a refresh keeps the view, except when it is the first successful
    // load and the start still owes a framing (see framingOwed)
    renderAll(loaded && framingOwed);
    if (loaded) framingOwed = false;
  }));
  $id('btn-refresh-summits').addEventListener('click', () => refreshing.run(async () => {
    await loadSummits(true);
    renderAll();
  }));
  // The groups "filters" and "summits" are Bootstrap collapses: their
  // data-bs-toggle buttons open them and Bootstrap keeps aria-expanded, which the
  // shared disclosure look (class "disclosure") shows. Esc in a group closes it
  // and focuses its button. The date range belongs to "filters" (on a phone
  // it is inside it): Esc there closes an open "filters". "share" is a
  // Bootstrap dropdown: Bootstrap closes it on Esc and a click outside.
  for (const name of ['filters', 'summits']) closeOnEscape($id(`${name}-panel`), $id(`btn-group-${name}`));
  closeOnEscape($id('range-box'), $id('btn-group-filters'), { close: () => closePanel($id('filters-panel'), $id('btn-group-filters'), false) });
  // "controls": the focus stays on the button, which keeps its place
  trackExpanded($id('btn-controls'), $id('controls-area'));
  $id('btn-controls').addEventListener('click', () => {
    const open = $id('controls-area').hidden;
    setControlsOpen(open);
    store.saveControlsFolded(!open);
  });
  // The list stands beside the map: no height to animate, so just hidden.
  trackExpanded($id('btn-toggle-list'), $id('list-panel'));
  $id('btn-toggle-list').addEventListener('click', () => { $id('list-panel').hidden = !$id('list-panel').hidden; });
  closeOnEscape($id('list-panel'), $id('btn-toggle-list'), { close: () => { $id('list-panel').hidden = true; } });
  $id('btn-toggle-all-summits').addEventListener('change', e => setAllSummitsOn(e.currentTarget.checked));
  wireSummitFilter();
  $id('btn-clear-bandmode').addEventListener('click', () => {
    state.selectedBands.clear();
    state.selectedModes.clear();
    store.saveBands(state.selectedBands);
    store.saveModes(state.selectedModes);
    renderAll();
  });
  wireFacetGroup('band-checks', () => state.selectedBands, store.saveBands);
  wireFacetGroup('mode-checks', () => state.selectedModes, store.saveModes);
  wireListToggle($id('list-items'));
  $id('list-items').addEventListener('keydown', onListRowKeydown);
  wireListToggle($id('candidates-items'));
  wireFind();
}

/* ---------- init ---------- */

// The help's foot: "v0.7.0 · commit abc1234" (the release only in a build
// of a version tag), from build-info.js (scripts/build_site.py).
function showBuild(){
  const b = globalThis.SOTA_BUILD || {};
  const commit = commitUrl(b.commit) ? b.commit : 'dev';
  fill($id('build-line'), releaseText(b.release), 'commit ', commit === 'dev' ? commit : extLink(commitUrl(commit), commit));
}

async function init(){
  watchTheme();
  initTimeDisplay();
  i18nToggle(LANG_PREF, relabel);
  initHelpDialog(); // "? Help" in the header, ? outside text fields
  showBuild();
  // before the map: it starts at its size (a shared link does not carry this)
  setControlsOpen(!store.loadControlsFolded());
  mapView = createMap($id('map'), {
    state,
    setReference,
    pin: pinCandidate,
    unpin: unpinCandidate,
    setChosen,
    setAllSummitsNote,
    setMapWarning: text => (text ? warnings.add(text, 'map') : warnings.drop('map')),
    allSummits: loadAllSummits.loaded,
    dotFilter,
    hasActivationData,
    pathCheck: (key, opener) => {
      pathCheck.open(key, opener);
      if (!pathCheck.isOpen()) return;
      // the card would cover the path, above all on a phone; the line stays without it
      state.pathCheckKey = key;
      mapView.map.closePopup();
      mapView.updateDistanceLine();
      mapView.map.invalidateSize({ animate: false }); // the sheet took room from the map
      // both ends of the path in view, with room above for the card of the upper summit
      // (less on a phone, whose map is low); the operator asked for it, so no later fit
      // moves the map again
      const ends = [key, state.referenceKey].map(pathSummit).filter(Boolean);
      if (ends.length === 2){ viewChosen(); mapView.map.fitBounds(ends.map(s => [s.lat, s.lon]), { paddingTopLeft: [40, Math.min(170, Math.round(mapView.map.getSize().y / 3))], paddingBottomRight: [40, 40], maxZoom: 12, animate: false }); }
    },
    onLocate: async btn => {
      btn.disabled = true;
      const loc = await tryGeolocate();
      btn.disabled = false;
      if (loc){ state.userLocation = loc; viewChosen(); mapView.map.setView([loc.lat, loc.lon], USER_LOCATION_ZOOM); warnings.drop('locate'); }
      else warnings.add(tx('could not determine your location (denied, unavailable, or timed out).', 'die Seite konnte den eigenen Standort nicht bestimmen (abgelehnt, nicht verfügbar oder zu langsam).'), 'locate');
    },
  });
  // the operator's own input on the map (drag, wheel, keys, zoom buttons)
  // chooses a view and closes "share"; moves by the tool (fitBounds,
  // setView) do neither. Leaflet's zoom buttons stop their clicks before
  // Bootstrap sees a click outside the menu.
  const onMapInput = () => { viewChosen(); closeShareMenu(); };
  for (const type of ['pointerdown', 'wheel', 'keydown']){
    mapView.map.getContainer().addEventListener(type, onMapInput, { passive: true });
  }
  $id('callsigns-input').value = store.loadOwnCallsigns();
  wireEvents();
  renderSummitFilterPanel(); // a kept filter: shown, but no load of the list
  // A returning visitor's restored view (see map.js / store.loadMapView())
  // takes priority over both of these — geolocation and the initial
  // fit-to-alerts are both "we have nothing better to go on" fallbacks
  // for a first-time visitor, not something that should override a view
  // the visitor already chose and left behind last time.
  const hasSavedView = !!store.loadMapView();
  // A shared link (see applySharedStateFromUrl()) explicitly asks to look
  // at something specific, which should win over "restore my last view"
  // the same way it wins over "start from nothing" — reassigned below
  // once we know; read by the geolocation callback via closure, so it's
  // declared before that's registered.
  let appliedSharedState = false;
  // No permission prompt on page load (browsers advise against it, and
  // Safari remembers a reflexive "deny"): the position is only asked for
  // via the "locate me" button, or used here when the visitor allowed it
  // before. Not awaited: a fix can take a while and shouldn't block
  // loading alerts. If it resolves before there's anything else to show,
  // use it; if after, it's a no-op (real data already framed the view —
  // see renderMarkers()).
  geolocationAllowed().then(ok => (ok ? tryGeolocate() : null)).then(loc => {
    state.userLocation = loc;
    if (loc && !hasSavedView && !appliedSharedState && !mapView.hasMarkers()){
      mapView.map.setView([loc.lat, loc.lon], USER_LOCATION_ZOOM);
    }
  });
  // under the refresh guard: the refresh buttons wait until start-up is done
  await refreshing.run(async () => {
    appliedSharedState = await applySharedStateFromUrl();
    // first-ever visit or a shared link: frame to whatever's there;
    // otherwise (returning visitor, no shared link) keep their restored view.
    // A failed load leaves the framing owed to the first successful refresh.
    framingOwed = !viewWasChosen && (appliedSharedState || !hasSavedView);
    const loaded = await loadAlerts();
    await loadSummits(false);
    renderAll(framingOwed);
    if (loaded) framingOwed = false;
  });
}

init();
