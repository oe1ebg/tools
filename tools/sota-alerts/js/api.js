// Every network request of the tool. Read AGENTS.md (API call inventory)
// before adding one: SOTA's API is volunteer-run, be gentle on it.

import { summitFromApi } from './summits.js';
import { withDeadline, isAbort, ALERTS_TIMEOUT_MS, SUMMIT_TIMEOUT_MS, SEARCH_TIMEOUT_MS, DATA_STALL_MS, readJson } from './request.js';
import { tx } from '../../shared/js/i18n.js';

export const ALERTS_URL = 'https://api2.sota.org.uk/api/alerts';
export const summitUrl = (assoc, code) => `https://api2.sota.org.uk/api/summits/${encodeURIComponent(assoc)}/${encodeURIComponent(code)}`;
// The search API answers HTTP 400 for a text with "/": searchSummits()
// sends only the part after the association.
export const summitSearchUrl = term => `https://api2.sota.org.uk/api/summits/search/${encodeURIComponent(term)}`;
// Same-origin, build-time-generated (oe1ebg/scripts/fetch_summits.py):
// the keyed lookup (~9.8MB, fetched on essentially every session, see
// lookup.js) and the full set for the "all summits" overlay (~17.7MB,
// only when that is switched on).
export const SUMMIT_LOOKUP_URL = 'data/summit-lookup.json';
export const ALL_SUMMITS_URL = 'data/summits.json';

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

// The part of a search text that goes to SOTA: after the last "/", so
// "OE/NO-001" sends "NO-001" and "OE1ABC/P" sends "P". A part shorter
// than SEARCH_MIN_CHARS is not sent.
export const SEARCH_MIN_CHARS = 3;
export const searchText = term => String(term).slice(String(term).lastIndexOf('/') + 1).trim();

// Only when the bundled summit list cannot load (app.js). A text whose
// part is too short gives no matches and sends nothing: the caller
// filters the answer by the whole text (find.js).
export function searchSummits(term, signal){
  const text = searchText(term);
  if (text.length < SEARCH_MIN_CHARS) return Promise.resolve([]);
  return withDeadline(SEARCH_TIMEOUT_MS, signal, async s => {
    const res = await fetch(summitSearchUrl(text), { signal: s });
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
