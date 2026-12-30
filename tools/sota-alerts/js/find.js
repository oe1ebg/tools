// The search of "find and pin": which summits match a text and in which
// order, which summits are in the view, and which alerts match a callsign.
// Pure: the list comes from app.js (the bundled summit list, or the answer
// of the SOTA search API when the list cannot load), the view from map.js.

import { foldText, compactKey } from '../../shared/js/location/normalize.js';
import { normalizeCallsignBase } from './alerts.js';

// At most this many rows of each kind; the total is given too.
export const FIND_SUMMITS_MAX = 12;
export const FIND_ALERTS_MAX = 8;

// A text without spaces and other signs: "OE/NO-001" -> "oeno001".
const bare = s => compactKey(foldText(s));
const formsOf = s => [...new Set([foldText(s), foldText(s, true)])].filter(Boolean);

// The best `limit` items by `cmp`, and how many there were. Keeps a short
// sorted array, so the whole list (about 180,000 summits) is not sorted.
function best(items, limit, cmp){
  const top = [];
  let total = 0;
  for (const item of items){
    total++;
    if (top.length === limit && cmp(item, top[limit - 1]) >= 0) continue;
    let i = top.length;
    while (i > 0 && cmp(item, top[i - 1]) < 0) i--;
    top.splice(i, 0, item);
    if (top.length > limit) top.pop();
  }
  return { top, total };
}

// Squared distance on a flat map around `near`: only the order counts.
const distance2 = (rec, near) => near
  ? (rec.lat - near.lat) ** 2 + ((rec.lon - near.lon) * Math.cos(near.lat * Math.PI / 180)) ** 2
  : 0;

// [key, record] entries (a Map of the bundled list, or an array) -> rows
// ready to search. A Map or array is indexed once.
const indexes = new WeakMap();
export function summitIndex(entries){
  let index = indexes.get(entries);
  if (!index){
    index = [...entries].map(([key, rec]) => ({
      key, rec,
      names: formsOf(rec.name),
      ref: bare(key),
      code: bare(key.slice(key.indexOf('/') + 1)),
    }));
    indexes.set(entries, index);
  }
  return index;
}

// The rank of a row for a query (lower is better), or null for no match.
// A query with a digit, "/" or "-" can be a reference, with or without
// the association ("OE/NO-001", "no-001", "oeno001", also incomplete).
function rankSummit(row, q){
  if (q.ref){
    if (row.ref === q.ref || row.code === q.ref) return 0;
    if (row.ref.startsWith(q.ref)) return 1;
    if (row.code.startsWith(q.ref)) return 2;
  }
  let rank = null;
  for (const name of row.names){
    for (const f of q.forms){
      const r = name === f ? 3 : name.startsWith(f) ? 4 : name.includes(` ${f}`) ? 5 : name.includes(f) ? 6 : null;
      if (r != null && (rank == null || r < rank)) rank = r;
    }
  }
  return rank;
}

// near: { lat, lon }, the centre of the map: of equal matches, the nearest
// first. -> { rows: [{ key, rec }], total }
export function findSummits(index, term, near, limit = FIND_SUMMITS_MAX){
  const q = { forms: formsOf(term), ref: /[0-9/-]/.test(term) ? bare(term) : '' };
  if (!q.forms.length) return { rows: [], total: 0 };
  function* hits(){
    for (const row of index){
      const rank = rankSummit(row, q);
      if (rank != null) yield { rank, d: distance2(row.rec, near), row };
    }
  }
  const { top, total } = best(hits(), limit, (a, b) => a.rank - b.rank || a.d - b.d);
  return { rows: top.map(h => ({ key: h.row.key, rec: h.row.rec })), total };
}

// The summits inside bounds ({ south, west, north, east }), nearest to
// `near` first. -> { rows: [{ key, rec }], total }
export function summitsInView(index, bounds, near, limit = FIND_SUMMITS_MAX){
  function* inside(){
    for (const row of index){
      const { lat, lon } = row.rec;
      if (lat >= bounds.south && lat <= bounds.north && lon >= bounds.west && lon <= bounds.east) yield { d: distance2(row.rec, near), row };
    }
  }
  const { top, total } = best(inside(), limit, (a, b) => a.d - b.d);
  return { rows: top.map(h => ({ key: h.row.key, rec: h.row.rec })), total };
}

// The alerts whose activator's callsign matches a callsign text: the base
// call (alerts.js normalizeCallsignBase(), so "OE1ABC/P" finds OE1ABC,
// OE1ABC/P and HB9/OE1ABC/P) starts with the base of the text, or the
// whole callsign starts with the text. The same base first, then by time.
// A text that is not a callsign finds nothing. -> { rows, total }
export function findAlerts(alerts, term, limit = FIND_ALERTS_MAX){
  const q = String(term ?? '').toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9/]{2,}$/.test(q)) return { rows: [], total: 0 };
  const base = normalizeCallsignBase(q);
  if (!base) return { rows: [], total: 0 };
  function* hits(){
    for (const alert of alerts){
      const call = String(alert.activatingCallsign || '').toUpperCase();
      const own = normalizeCallsignBase(call);
      if (own.startsWith(base) || call.startsWith(q)) yield { same: own === base ? 0 : 1, alert };
    }
  }
  const { top, total } = best(hits(), limit, (a, b) => a.same - b.same || a.alert.dateActivated.localeCompare(b.alert.dateActivated));
  return { rows: top.map(h => h.alert), total };
}
