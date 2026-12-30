// SOTA Alerts Map (tools/sota-alerts/js/): the pure parts — alert
// normalisation, the date window, band/mode filters, the share link, the
// summit shapes and the static-first lookup order (AGENTS.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAlert, parseAlerts, isValidAlert, computeDataBounds, filterAlertsByRange, capDefaultToDate, groupAlertsBySummit,
  parseFrequencyFacets, alertBandsModes, matchesBandModeFilter, facetsPresent, sortByOrder, BAND_SORT_ORDER, bandsOffered, OFFERED_BANDS,
  normalizeCallsignBase, parseOwnCallsigns, isOwnAlert,
} from '../tools/sota-alerts/js/alerts.js';
import { timeDisplayPair, cardTimePair, formatAlertsBrief } from '../tools/sota-alerts/js/format.js';
import { placeCard, cardMaxSize, GAP } from '../tools/sota-alerts/js/card-place.js';
import {
  splitSummitKey, isLatLon, summitsFromRecords, summitFromApi, candidateFromSearchResult, candidateFromOsmElement, lookupFromRows,
  summitMetaLine, referenceDiff, referenceDiffText, sotlasPointsColor, dotSize, summitLinks, sotlasMapUrl,
  normalizeSummitFilter, normalizeRange, countSetFilters, newestActivation, summitFilterPredicate, utcYear, activationLine,
} from '../tools/sota-alerts/js/summits.js';
import { shareSearch, parseShareSearch, normalizeSummitRef, sharedLinkKeys, MAX_SHARED_PINS, MAX_SHARED_LIVE_LOOKUPS } from '../tools/sota-alerts/js/share.js';
import { createSummitResolver, lazy, lazyRetryOnDemand } from '../tools/sota-alerts/js/lookup.js';
import { withDeadline, readJson, createLatest, createExclusive, TimeoutError, isAbort } from '../tools/sota-alerts/js/request.js';

const alert = (date, extra = {}) => normalizeAlert({ id: 1, dateActivated: date, associationCode: 'OE', summitCode: 'WI-001', ...extra });

test('normalizeAlert: every field a string, missing ones empty', () => {
  const a = normalizeAlert({ id: 7, dateActivated: '2026-10-07T08:00:00', summitCode: 'WI-001', frequency: null });
  assert.equal(a.id, 7);
  assert.equal(a.associationCode, '');
  assert.equal(a.frequency, '');
  assert.equal(a.comments, '');
  assert.deepEqual(Object.keys(a).sort(), ['activatingCallsign', 'activatorName', 'associationCode', 'comments',
    'dateActivated', 'frequency', 'id', 'posterCallsign', 'summitCode', 'summitDetails']);
});

test('date window: bounds, inclusive filter, 14-day default capped at the data', () => {
  const alerts = [alert('2026-10-09T10:00:00'), alert('2026-10-07T23:59:00'), alert('2026-12-01T06:00:00')];
  assert.deepEqual(computeDataBounds(alerts), { min: '2026-10-07', max: '2026-12-01' });
  assert.equal(computeDataBounds([]), null);
  assert.equal(filterAlertsByRange(alerts, '2026-10-07', '2026-10-09').length, 2);
  assert.equal(filterAlertsByRange(alerts, '', '2026-10-08').length, 1);
  assert.equal(filterAlertsByRange(alerts, '', '').length, 3);
  assert.equal(capDefaultToDate('2026-10-07', '2026-12-01'), '2026-10-20');
  assert.equal(capDefaultToDate('2026-10-07', '2026-10-10'), '2026-10-10');
  // across a month end, in UTC
  assert.equal(capDefaultToDate('2026-10-25', '2027-01-01'), '2026-11-07');
});

test('groupAlertsBySummit: one group per ASSOC/CODE', () => {
  const groups = groupAlertsBySummit([alert('2026-10-07'), alert('2026-10-08'), alert('2026-10-08', { summitCode: 'NO-001' })]);
  assert.deepEqual([...groups.keys()], ['OE/WI-001', 'OE/NO-001']);
  assert.equal(groups.get('OE/WI-001').alerts.length, 2);
  assert.equal(groups.get('OE/NO-001').summitCode, 'NO-001');
});

test('band/mode facets from free-text frequencies', () => {
  const f = s => { const { bands, modes } = parseFrequencyFacets(s); return [[...bands].sort(), [...modes].sort()]; };
  assert.deepEqual(f('145-fm, 14-ssb, 7-ssb'), [['20m', '2m', '40m'], ['FM', 'SSB']]);
  assert.deepEqual(f('146.520FM'), [['2m'], ['FM']]);
  assert.deepEqual(f('146,52-FM'), [['2m'], ['FM']]);
  assert.deepEqual(f('Hf, cw, vhf'), [['HF', 'VHF'], ['CW']]);
  assert.deepEqual(f('20m ft8'), [['20m'], ['FT8']]);
  // known quirk, kept as is: the bare number in "70cm" also reads as 70 MHz (4m)
  assert.deepEqual(f('70cm fm'), [['4m', '70cm'], ['FM']]);
  // "fm" inside a word isn't a mode
  assert.deepEqual(f('confirm'), [[], []]);
  // nothing recognizable: still visible, under "other"
  const other = alertBandsModes(alert('2026-10-07', { frequency: 'tba' }));
  assert.deepEqual([...other.bands, ...other.modes], ['other', 'other']);
});

test('band/mode filter: empty sets show all, otherwise both must match', () => {
  const a = alert('2026-10-07', { frequency: '7.032-cw' });
  const none = new Set();
  assert.ok(matchesBandModeFilter(a, none, none));
  assert.ok(matchesBandModeFilter(a, new Set(['40m']), none));
  assert.ok(matchesBandModeFilter(a, new Set(['40m', '2m']), new Set(['CW'])));
  assert.ok(!matchesBandModeFilter(a, new Set(['2m']), none));
  assert.ok(!matchesBandModeFilter(a, new Set(['40m']), new Set(['SSB'])));
  const present = facetsPresent([a, alert('2026-10-07', { frequency: 'xyz' })]);
  assert.deepEqual(sortByOrder(present.bands, BAND_SORT_ORDER), ['40m', 'other']);
  assert.deepEqual(sortByOrder(['other', 'zz', 'HF', '2m', 'aa'], BAND_SORT_ORDER), ['2m', 'HF', 'other', 'aa', 'zz']);
});

test('bands offered: the 12 usual bands, plus each other band of the alerts, in band order', () => {
  assert.deepEqual(sortByOrder(bandsOffered([]), BAND_SORT_ORDER), OFFERED_BANDS);
  const alerts = ['3cm ssb', 'tba', '40m', '145-fm'].map(frequency => alert('2026-10-07', { frequency }));
  assert.deepEqual(sortByOrder(bandsOffered(alerts), BAND_SORT_ORDER), [...OFFERED_BANDS, 'other', '3cm']);
  assert.ok(!bandsOffered(alerts).has('60m'));
  assert.ok(bandsOffered([alert('2026-10-07', { frequency: '5.355-ssb' })]).has('60m'));
});

test('own callsigns: base call, portable prefixes and suffixes', () => {
  assert.equal(normalizeCallsignBase('oe1abc/p'), 'OE1ABC');
  assert.equal(normalizeCallsignBase('W4/OE1ABC'), 'OE1ABC');
  assert.equal(normalizeCallsignBase(''), '');
  const own = parseOwnCallsigns('OE1ABC/P, , oe3xyz');
  assert.deepEqual([...own], ['OE1ABC', 'OE3XYZ']);
  assert.ok(isOwnAlert(alert('2026-10-07', { activatingCallsign: 'HB9/OE1ABC/P' }), own));
  assert.ok(!isOwnAlert(alert('2026-10-07', { activatingCallsign: 'OE1ABD' }), own));
});

test('time display: UTC primary by default, local as the other zone', () => {
  const utc = timeDisplayPair('2026-10-07T08:05:00Z', true, 'utc');
  assert.equal(utc.primary, '2026-10-07 08:05Z');
  assert.match(utc.secondary, /^local /);
  assert.equal(timeDisplayPair('2026-10-07T08:05:00Z', false, 'utc').primary, '08:05Z');
  const local = timeDisplayPair('2026-10-07T08:05:00Z', false, 'local');
  assert.equal(local.secondary, 'UTC 08:05Z');
  // local time: ISO and 24-hour in any locale and zone, never toLocale*String
  const t = new Date('2026-10-07T21:05:00Z');
  const p2 = n => String(n).padStart(2, '0');
  assert.equal(timeDisplayPair(t.toISOString(), true, 'local').primary,
    `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`);
  assert.match(timeDisplayPair(t.toISOString(), false, 'local').primary, /^\d{2}:\d{2}$/);
  assert.match(timeDisplayPair(t.toISOString(), true, 'utc').secondary, /^local \d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.deepEqual(timeDisplayPair('soon', false, 'utc'), { primary: 'soon', secondary: '' });
  const alerts = ['A', 'B', 'C', 'D'].map(c => ({ dateActivated: '2026-10-07T08:05:00Z', activatingCallsign: c, activatorName: '' }));
  assert.equal(formatAlertsBrief(alerts.slice(0, 1), 'utc'), '2026-10-07 08:05Z · A');
  assert.match(formatAlertsBrief(alerts, 'utc'), /· C \+1 more$/);
  assert.equal(formatAlertsBrief([], 'utc'), null);
});

test('card time: the date and the time in the selected zone, the other zone below with its date only on another day', () => {
  const p2 = n => String(n).padStart(2, '0');
  const localDate = t => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
  const localTime = t => `${p2(t.getHours())}:${p2(t.getMinutes())}`;
  // a local 23:30 and a local 12:00 on 2026-12-17, in the zone of the test run
  for (const t of [new Date(2026, 11, 17, 23, 30), new Date(2026, 11, 17, 12, 0)]) {
    const utcDate = t.toISOString().slice(0, 10), utcTime = `${t.toISOString().slice(11, 16)}Z`;
    const sameDay = utcDate === localDate(t);
    assert.deepEqual(cardTimePair(t.toISOString(), 'utc'), {
      primary: `${utcDate} ${utcTime}`,
      secondary: sameDay ? `local ${localTime(t)}` : `local ${localDate(t)} ${localTime(t)}`,
    });
    assert.deepEqual(cardTimePair(t.toISOString(), 'local'), {
      primary: `${localDate(t)} ${localTime(t)}`,
      secondary: sameDay ? `UTC ${utcTime}` : `UTC ${utcDate} ${utcTime}`,
    });
  }
  assert.deepEqual(cardTimePair('soon', 'utc'), { primary: 'soon', secondary: '' });
});

// The controls of the map as Leaflet places them: the zoom buttons and
// "locate me" at the top left, the layers at the top right, the credits at
// the bottom right. `b` is the size of a button: 30 px, 44 px on touch.
function mapControls(w, h, b = 30, credits = { w: 300, h: 18 }) {
  return [
    { x: 10, y: 10, w: b + 4, h: 2 * b + 4 },
    { x: 10, y: 2 * b + 24, w: b + 4, h: b + 4 },
    { x: w - 10 - 44, y: 10, w: 44, h: 44 },
    { x: w - credits.w, y: h - credits.h, w: credits.w, h: credits.h },
  ];
}
// Leaflet's own place: centred above the pin, its tip below the card.
const naturalAt = (anchor, card) => ({ x: anchor.x - card.w / 2, y: anchor.y - 50 - card.h });
const inside = (r, map, obstacles) => r.x >= GAP && r.y >= GAP && r.x + r.w <= map.w - GAP && r.y + r.h <= map.h - GAP
  && obstacles.every(o => r.x + r.w <= o.x || o.x + o.w <= r.x || r.y + r.h <= o.y || o.y + o.h <= r.y);
const place = (map, card, anchor, obstacles) => placeCard({ map, card, natural: naturalAt(anchor, card), anchor, obstacles });

test('card place: above the pin with its tip, else slid sideways, else below; never under a control', () => {
  const map = { w: 1400, h: 600 };
  const obstacles = mapControls(map.w, map.h);
  const card = { w: 309, h: 200 };
  // the centre: Leaflet's place, with the tip
  const centre = place(map, card, { x: 700, y: 300 }, obstacles);
  assert.deepEqual(centre, { x: 546, y: 50, tip: true, tipShift: 0 });
  // the top edge: below the pin, no tip
  const top = place(map, card, { x: 700, y: 40 }, obstacles);
  assert.deepEqual([top.x, top.y, top.tip], [546, 54, false]);
  // the top left, under the zoom buttons: below, beside the buttons
  const topLeft = place(map, card, { x: 30, y: 40 }, obstacles);
  assert.deepEqual([topLeft.x, topLeft.y, topLeft.tip], [52, 54, false]);
  // the right edge: above, slid left of the layers; the tip stays on the pin
  const right = place(map, card, { x: 1390, y: 300 }, obstacles);
  assert.deepEqual([right.x, right.y, right.tip], [1029, 50, false]);
  assert.equal(right.tipShift, Math.round(naturalAt({ x: 1390 }, card).x - right.x));
  // the bottom right, above the credits
  const bottom = place(map, card, { x: 1390, y: 590 }, obstacles);
  assert.deepEqual([bottom.x, bottom.y], [1083, 340]);
  // the left edge, low: the card goes right of the pin when neither above nor below has room
  const tall = { w: 309, h: 400 };
  const side = place(map, tall, { x: 30, y: 300 }, obstacles);
  assert.deepEqual([side.x, side.y, side.tip], [54, 100, false]);
  for (const r of [centre, top, topLeft, right, bottom]) assert.ok(inside({ ...r, ...card }, map, obstacles), JSON.stringify(r));
  assert.ok(inside({ ...side, ...tall }, map, obstacles));
});

test('card place: on touch, a card below the pin passes beside the 44 px buttons and below the layers', () => {
  const map = { w: 390, h: 700 };
  const obstacles = mapControls(map.w, map.h, 44, { w: 294, h: 30 });
  const card = { w: 309, h: 200 };
  const r = place(map, card, { x: 20, y: 30 }, obstacles);
  assert.deepEqual([r.x, r.y, r.tip], [66, 62, false]);
  assert.ok(inside({ ...r, ...card }, map, obstacles));
});

test('card place: a card taller than the map gets the height of the tallest free column and fits there', () => {
  const map = { w: 320, h: 500 };
  const obstacles = mapControls(map.w, map.h, 44, { w: 224, h: 44 });
  const { maxW, maxH } = cardMaxSize({ map, cardWidth: 330, obstacles });
  assert.equal(maxW, 304);
  // the zoom column and the layers above, the credits below: no column passes them
  assert.equal(maxH, (500 - 44 - GAP) - (2 * 44 + 24 + 48 + GAP));
  const card = { w: maxW, h: maxH };
  const r = place(map, card, { x: 160, y: 250 }, obstacles);
  assert.ok(inside({ ...r, ...card }, map, obstacles), JSON.stringify(r));
  assert.equal(r.tip, false);
});

test('card place: at the corners, the edges and the centre of a map 1400, 390 and 320 px wide, the card is inside and clear', () => {
  for (const [w, b] of [[1400, 30], [390, 44], [320, 44]]) {
    const map = { w, h: 560 };
    const obstacles = mapControls(w, map.h, b, { w: Math.min(300, w - 96), h: w < 400 ? 44 : 18 });
    for (const h of [120, 260, 900]) {
      const { maxW, maxH } = cardMaxSize({ map, cardWidth: 309, obstacles });
      const card = { w: Math.min(309, maxW), h: Math.min(h, maxH) };
      for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
        const anchor = { x: 10 + fx * (w - 20), y: 10 + fy * (map.h - 20) };
        const r = place(map, card, anchor, obstacles);
        assert.ok(inside({ ...r, ...card }, map, obstacles), `${w} px, card ${card.h} px, pin ${anchor.x},${anchor.y}: ${JSON.stringify(r)}`);
      }
    }
  }
});

test('summit shapes: API, search, OSM and the build-time lookup', () => {
  assert.deepEqual(splitSummitKey('OE/WI-001'), { assoc: 'OE', code: 'WI-001' });
  assert.deepEqual(splitSummitKey('W7A/AW-001/x'), { assoc: 'W7A', code: 'AW-001/x' });
  assert.equal(summitFromApi({ name: 'X', latitude: null, longitude: 1 }, 'OE', 'WI-001'), null);
  assert.deepEqual(summitFromApi({ altM: 542, points: 1, latitude: 48.27, longitude: 16.29 }, 'OE', 'WI-001', 5),
    { name: 'OE/WI-001', altM: 542, points: 1, lat: 48.27, lon: 16.29, locator: null, fetchedAt: 5 });
  assert.deepEqual(candidateFromSearchResult({ summitCode: 'OE/WI-001', name: 'Hermannskogel', altM: 542, points: 1, latitude: 48.27, longitude: 16.29 }),
    { key: 'OE/WI-001', assoc: 'OE', code: 'WI-001', name: 'Hermannskogel', altM: 542, points: 1, lat: 48.27, lon: 16.29, locator: null });
  assert.equal(candidateFromOsmElement({ tags: { name: 'x' } }), null);
  assert.deepEqual(candidateFromOsmElement({ lat: 1, lon: 2, tags: { 'communication:amateur_radio:sota': 'OE/NO-001', ele: '1234.6', 'communication:amateur_radio:sota:points': '8' } }),
    { key: 'OE/NO-001', assoc: 'OE', code: 'NO-001', name: 'OE/NO-001', altM: 1235, points: 8, lat: 1, lon: 2 });
  const lookup = lookupFromRows([['OE/WI-001', 48.27, 16.29, 'Hermannskogel', 542, 1, null], ['ZZ/X-1', 1, 2, 'X', null, null, 3]]);
  assert.deepEqual(lookup.get('OE/WI-001'), { name: 'Hermannskogel', lat: 48.27, lon: 16.29, locator: null, altM: 542, points: 1 });
  assert.deepEqual(lookup.get('ZZ/X-1'), { name: 'X', lat: 1, lon: 2, locator: null, bonusPoints: 3 });
});

test('meta line, distance/elevation to the reference', () => {
  assert.equal(summitMetaLine({ altM: 480, points: 8, bonusPoints: 3, locator: 'JN67dn' }), '480m · 8 pts (+3 bonus) · JN67dn');
  assert.equal(summitMetaLine({ points: 0 }), '0 pts');
  assert.equal(summitMetaLine({}), '');
  const summits = new Map([
    ['OE/WI-001', { name: 'Hermannskogel', lat: 48.2702, lon: 16.2939, altM: 542 }],
    ['OE/NO-001', { name: 'Schneeberg', lat: 47.7675, lon: 15.8072, altM: 2076 }],
  ]);
  const diff = referenceDiff(summits.get('OE/NO-001'), 'OE/WI-001', summits);
  assert.equal(diff.heightDiffM, 1534);
  assert.ok(Math.abs(diff.distKm - 66.4) < 1, String(diff.distKm));
  assert.match(referenceDiffText(diff), /^\d+\.\d km, \+1534 m from reference \(Hermannskogel\)$/);
  assert.match(referenceDiffText(referenceDiff(summits.get('OE/WI-001'), 'OE/NO-001', summits)), /, -1534 m /);
  assert.equal(referenceDiff(summits.get('OE/WI-001'), null, summits), null);
  assert.equal(referenceDiff(summits.get('OE/WI-001'), 'XX/NONE', summits), null);
  assert.equal(referenceDiffText(referenceDiff({ lat: 48.2702, lon: 16.2939 }, 'OE/WI-001', summits)), '0.0 km from reference (Hermannskogel)');
  assert.equal(referenceDiffText(null), '');
});

test('dot size: by zoom level and count', () => {
  assert.deepEqual([[10, 40], [9, 800], [9, 801], [8, 5], [7, 5], [3, 10000]].map(([z, n]) => dotSize(z, n)), [
    { radius: 9, weight: 2 }, { radius: 9, weight: 2 }, { radius: 6, weight: 1.5 },
    { radius: 4.5, weight: 1 }, { radius: 3, weight: 0.5 }, { radius: 3, weight: 0.5 },
  ]);
});

test('points colours (sotl.as) and links', () => {
  assert.deepEqual([1, 2, 4, 6, 8, 10, 3, null].map(sotlasPointsColor),
    ['#4d7a20', '#6da536', '#aea727', '#efa818', '#dc5d04', '#c8101e', '#000', '#000']);
  // each segment encoded, the separator a literal "/"
  assert.deepEqual(summitLinks('W7A', 'AW 1'), {
    sotadata: 'https://www.sotadata.org.uk/en/summit/W7A/AW%201',
    sotlas: 'https://sotl.as/summits/W7A/AW%201',
  });
  assert.equal(sotlasMapUrl(48.123456, 16.5, 9.04), 'https://sotl.as/map/coordinates/48.12346,16.50000/9');
});

test('share link: round trip, and only what is set', () => {
  const s = { from: '2026-10-07', to: '2026-10-20', ref: 'OE/WI-001', pins: ['OE/WI-001', 'OE/NO-001'], bands: ['2m', '40m'], modes: ['CW'] };
  const search = shareSearch(s);
  assert.equal(search, 'from=2026-10-07&to=2026-10-20&ref=OE%2FWI-001&pins=OE%2FWI-001%2COE%2FNO-001&bands=2m%2C40m&modes=CW');
  assert.deepEqual(parseShareSearch('?' + search), { ...s, dropped: 0, badRef: false, summitFilter: {} });
  assert.equal(shareSearch({ from: '', to: '', ref: null }), '');
  assert.equal(parseShareSearch(''), null);
  // bands/modes absent: null (keep the stored filter), not an empty filter
  assert.deepEqual(parseShareSearch('?ref=OE/WI-001'), { from: null, to: null, ref: 'OE/WI-001', pins: [], bands: null, modes: null, dropped: 0, badRef: false, summitFilter: {} });
  assert.deepEqual(parseShareSearch('?bands=&pins=,OE/WI-001,').bands, []);
  assert.deepEqual(parseShareSearch('?bands=&pins=,OE/WI-001,').pins, ['OE/WI-001']);
});

test('share link: pins and reference validated, deduplicated and capped', () => {
  assert.equal(normalizeSummitRef(' oe/wi-001 '), 'OE/WI-001');
  for (const ok of ['W7A/AW-001', '3Y/BV-001', 'G/LD-001', 'VK1/AC-001']) assert.equal(normalizeSummitRef(ok), ok);
  for (const bad of ['', 'A/B', 'OE/WI-1', 'OE/WI-001/x', 'OE/../WI-001', 'OE WI-001', 'TOOLONG/WI-001', '<b>/WI-001', null]) {
    assert.equal(normalizeSummitRef(bad), null, String(bad));
  }
  const p = parseShareSearch('?ref=../x&pins=oe/wi-001,OE/WI-001,junk,ZZ/TE-002');
  assert.deepEqual(p.pins, ['OE/WI-001', 'ZZ/TE-002']);
  assert.equal(p.dropped, 2); // the repeat and the junk
  assert.equal(p.ref, null);
  assert.equal(p.badRef, true);
  // the reference may also be among the pins ("share" writes it there)
  assert.deepEqual(parseShareSearch('?ref=OE/WI-001&pins=OE/WI-001').pins, ['OE/WI-001']);
  const many = Array.from({ length: 500 }, (_, i) => `ZZ/TE-${String(i).padStart(3, '0')}`);
  const capped = parseShareSearch('?pins=' + many.join(','));
  assert.equal(capped.pins.length, MAX_SHARED_PINS);
  assert.deepEqual(capped.pins, many.slice(0, MAX_SHARED_PINS));
  assert.equal(capped.dropped, 500 - MAX_SHARED_PINS);
});

function resolver({ cache = {}, lookup = new Map(), live = {} } = {}){
  const calls = { live: [], lookup: 0, saved: null };
  const resolve = createSummitResolver({
    loadCache: () => structuredClone(cache),
    saveCache: c => { calls.saved = c; },
    loadLookup: async () => { calls.lookup++; return lookup; },
    fetchSummit: async (assoc, code) => { calls.live.push(`${assoc}/${code}`); return live[`${assoc}/${code}`] ?? null; },
    now: () => 1_000_000_000_000,
  });
  return { resolve, calls };
}
const entry = key => ({ key, ...splitSummitKey(key) });

test('summit lookup: cache, then the static lookup, the live API only for the rest', async () => {
  const now = 1_000_000_000_000;
  const { resolve, calls } = resolver({
    cache: { 'A/1': { name: 'cached', lat: 1, lon: 1, fetchedAt: now - 1000 }, 'A/2': { name: 'stale', lat: 2, lon: 2, fetchedAt: now - 31 * 86400_000 } },
    lookup: new Map([['A/2', { name: 'static', lat: 2, lon: 2, locator: null }], ['A/3', { name: 'static3', lat: 3, lon: 3, locator: null }]]),
    live: { 'B/1': { name: 'live', lat: 4, lon: 4, fetchedAt: now } },
  });
  const out = await resolve(['A/1', 'A/2', 'A/3', 'B/1', 'C/9'].map(entry), false);
  assert.equal(out.get('A/1').name, 'cached');
  assert.equal(out.get('A/2').name, 'static'); // stale cache entry replaced from the lookup
  assert.equal(out.get('A/3').fetchedAt, now);
  assert.equal(out.get('B/1').name, 'live');
  assert.ok(!out.has('C/9')); // not found anywhere: absent, never guessed
  assert.deepEqual(calls.live.sort(), ['B/1', 'C/9']);
  assert.deepEqual(Object.keys(calls.saved).sort(), ['A/1', 'A/2', 'A/3', 'B/1']);
});

test('summit lookup: force goes to the live API for every entry', async () => {
  const { resolve, calls } = resolver({
    cache: { 'A/1': { name: 'cached', lat: 1, lon: 1, fetchedAt: 1_000_000_000_000 } },
    lookup: new Map([['A/2', { name: 'static', lat: 2, lon: 2 }]]),
    live: { 'A/1': { name: 'fresh', lat: 1, lon: 1 } },
  });
  const out = await resolve(['A/1', 'A/2'].map(entry), true);
  assert.equal(calls.lookup, 0);
  assert.deepEqual(calls.live.sort(), ['A/1', 'A/2']);
  assert.equal(out.get('A/1').name, 'fresh');
  assert.ok(!out.has('A/2'));
});

test('summit lookup: no static load and no save when the cache has everything', async () => {
  const { resolve, calls } = resolver({ cache: { 'A/1': { name: 'c', lat: 1, lon: 1, fetchedAt: 1_000_000_000_000 } } });
  await resolve([entry('A/1')], false);
  assert.equal(calls.lookup, 0);
  assert.equal(calls.saved, null);
});

test('summit lookup: at most FETCH_POOL_SIZE live requests at once', async () => {
  let inFlight = 0, peak = 0;
  const resolve = createSummitResolver({
    loadCache: () => ({}), saveCache: () => {}, loadLookup: async () => new Map(),
    fetchSummit: async () => { inFlight++; peak = Math.max(peak, inFlight); await new Promise(r => setTimeout(r, 2)); inFlight--; return { lat: 0, lon: 0 }; },
  });
  const out = await resolve(Array.from({ length: 20 }, (_, i) => entry(`Z/${i}`)), false);
  assert.equal(out.size, 20);
  assert.equal(peak, 6);
});

test('lazy: one load for concurrent callers; the fallback is kept, a plain failure retried', async () => {
  let n = 0;
  const get = lazy(async () => { n++; return [n]; });
  const [a, b] = await Promise.all([get(), get()]);
  assert.equal(a, b);
  assert.equal(n, 1);
  assert.deepEqual(get.loaded(), [1]);

  let tries = 0;
  const failing = lazy(async () => { tries++; throw new Error('nope'); });
  await assert.rejects(failing());
  await assert.rejects(failing());
  assert.equal(tries, 2);
  assert.equal(failing.loaded(), null);

  let tries2 = 0;
  const withFallback = lazy(async () => { tries2++; throw new Error('nope'); }, () => new Map());
  assert.equal((await withFallback()).size, 0);
  await withFallback();
  assert.equal(tries2, 1);
});

test('summit lookup: maxLive caps the live requests, the rest is listed as over budget', async () => {
  const { resolve, calls } = resolver({
    lookup: new Map([['A/1', { name: 'static', lat: 1, lon: 1 }]]),
    live: { 'B/1': { lat: 1, lon: 1 }, 'B/2': { lat: 2, lon: 2 }, 'B/3': { lat: 3, lon: 3 } },
  });
  const out = await resolve(['A/1', 'B/1', 'B/2', 'B/3'].map(entry), false, { maxLive: 2 });
  assert.equal(calls.live.length, 2);
  assert.ok(out.has('A/1')); // static entries don't count against the budget
  assert.deepEqual(out.overBudget, ['B/3']);
  assert.deepEqual((await resolve([entry('B/1')], false)).overBudget, []);
});

test('summit lookup: a failing live request is left out, the others still resolve', async () => {
  const resolve = createSummitResolver({
    loadCache: () => ({}), saveCache: () => {}, loadLookup: async () => new Map(),
    fetchSummit: async (assoc, code) => { if (code === '1') throw new TimeoutError(15000); return { lat: 0, lon: 0 }; },
  });
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await resolve([entry('A/1'), entry('A/2')], false);
    assert.deepEqual([...out.keys()], ['A/2']);
  } finally { console.warn = warn; }
});

// A fake clock for withDeadline: timers only fire on tick().
function fakeTimers(){
  let timers = [];
  return {
    setTimer: (fn, ms) => { const t = { fn, ms }; timers.push(t); return t; },
    clearTimer: t => { timers = timers.filter(x => x !== t); },
    tick(){ const due = timers; timers = []; due.forEach(t => t.fn()); },
    pending: () => timers.length,
  };
}

test('withDeadline: result, timeout (also when the work ignores the signal), caller abort', async () => {
  const clock = fakeTimers();
  assert.equal(await withDeadline(1000, null, async () => 42, clock), 42);
  assert.equal(clock.pending(), 0); // timer cleared

  // a hung request: never settles on its own
  let innerSignal;
  const hung = withDeadline(20_000, null, s => { innerSignal = s; return new Promise(() => {}); }, clock);
  clock.tick();
  await assert.rejects(hung, err => err instanceof TimeoutError && err.name === 'TimeoutError' && /20 s/.test(err.message));
  assert.equal(innerSignal.aborted, true); // the fetch is cancelled too

  // the caller aborts: AbortError, the timer is cleared
  const caller = new AbortController();
  const p = withDeadline(1000, caller.signal, () => new Promise(() => {}), clock);
  caller.abort();
  await assert.rejects(p, isAbort);
  assert.equal(clock.pending(), 0);

  // already aborted: nothing runs
  let ran = false;
  await assert.rejects(withDeadline(1000, caller.signal, async () => { ran = true; }, clock), isAbort);
  assert.equal(ran, false);

  // the work's own error passes through
  await assert.rejects(withDeadline(1000, null, async () => { throw new Error('HTTP 500'); }, clock), /HTTP 500/);
  await assert.rejects(withDeadline(1000, null, () => { throw new Error('sync'); }, clock), /sync/);
});

test('withDeadline: real timers, a fetch-like call aborted at the deadline', async () => {
  const fetchLike = signal => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  });
  await assert.rejects(withDeadline(5, null, fetchLike), TimeoutError);
});

test('createLatest: a newer begin() or cancel() supersedes and aborts the older one', () => {
  const latest = createLatest();
  const a = latest.begin();
  assert.equal(a.isCurrent(), true);
  const b = latest.begin(); // e.g. a cache hit: aborts a before showing its own result
  assert.equal(a.signal.aborted, true);
  assert.equal(a.isCurrent(), false);
  assert.equal(b.isCurrent(), true);
  latest.cancel(); // the box cleared / below 3 characters
  assert.equal(b.signal.aborted, true);
  assert.equal(b.isCurrent(), false);
  latest.cancel(); // harmless without a running one
});

test('createExclusive: no overlapping runs, released after an error', async () => {
  const busy = [];
  const ex = createExclusive(b => busy.push(b));
  let release;
  const first = ex.run(() => new Promise(r => { release = r; }));
  assert.equal(ex.busy(), true);
  assert.equal(await ex.run(async () => 'second'), null); // skipped, not queued
  release('first');
  assert.equal(await first, 'first');
  await assert.rejects(ex.run(async () => { throw new Error('boom'); }), /boom/);
  assert.equal(ex.busy(), false);
  assert.equal(await ex.run(async () => 'again'), 'again');
  assert.deepEqual(busy, [true, false, true, false, true, false]);
});

test('withDeadline: touch() turns it into a stall timeout', async () => {
  const clock = fakeTimers();
  let touch, finish;
  const p = withDeadline(30_000, null, (s, t) => { touch = t; return new Promise(r => { finish = r; }); }, { ...clock, stall: true });
  // progress keeps restarting the timer: never more than one pending
  for (let i = 0; i < 5; i++) { touch(); assert.equal(clock.pending(), 1); }
  finish('done');
  assert.equal(await p, 'done');
  assert.equal(clock.pending(), 0);
  touch(); // after settling: no new timer
  assert.equal(clock.pending(), 0);

  const stalled = withDeadline(30_000, null, () => new Promise(() => {}), { ...clock, stall: true });
  clock.tick();
  await assert.rejects(stalled, err => err instanceof TimeoutError && err.message === 'no data for 30 s');
});

test('readJson: reads the body chunk by chunk, touching on each', async () => {
  const bytes = new TextEncoder().encode(JSON.stringify([['OE/WI-001', 48.27, 16.29, 'Hermannskögel']]));
  const chunks = [bytes.slice(0, 7), bytes.slice(7, 37), bytes.slice(37)]; // the "ö" spans two chunks
  const body = new ReadableStream({ start(c){ chunks.forEach(x => c.enqueue(x)); c.close(); } });
  let touched = 0;
  const data = await readJson(new Response(body), () => touched++);
  assert.deepEqual(data, [['OE/WI-001', 48.27, 16.29, 'Hermannskögel']]);
  assert.equal(touched, 3);
  await assert.rejects(readJson(new Response('<html>')), SyntaxError);
});

test('lazyRetryOnDemand: a failure is kept until retry()', async () => {
  let tries = 0, fail = true;
  const get = lazyRetryOnDemand(async () => { tries++; if (fail) throw new Error('stalled'); return new Map([['A/1', {}]]); });
  await assert.rejects(get(), /stalled/);
  await assert.rejects(get(), /stalled/);
  assert.equal(tries, 1); // not reloaded on every use
  fail = false;
  get.retry();
  assert.equal((await get()).size, 1);
  assert.equal(tries, 2);
  assert.ok(get.loaded());
});

test('summit lookup: without the static list, live lookups are capped for the session', async () => {
  const live = [];
  const resolve = createSummitResolver({
    loadCache: () => ({}), saveCache: () => {},
    loadLookup: async () => { throw new Error('no data for 30 s'); },
    fetchSummit: async (assoc, code) => { live.push(`${assoc}/${code}`); return { lat: 0, lon: 0 }; },
    fallbackBudget: 5,
  });
  const warn = console.warn;
  console.warn = () => {};
  try {
    const first = await resolve(Array.from({ length: 4 }, (_, i) => entry(`Z/${i}`)), false);
    assert.equal(first.lookupError.message, 'no data for 30 s');
    assert.equal(first.size, 4);
    const second = await resolve(Array.from({ length: 10 }, (_, i) => entry(`Y/${i}`)), false);
    assert.equal(live.length, 5); // 4 + the 1 left of the session's budget
    assert.equal(second.overBudget.length, 9);
    // force (the explicit "refresh summit data") is not affected: it never loads the list
    const forced = await resolve([entry('X/1'), entry('X/2')], true);
    assert.equal(forced.lookupError, undefined);
    assert.equal(live.length, 7);
  } finally { console.warn = warn; }
});

test('shared link: the reference is resolved first, so the live cap never cuts it', async () => {
  const pins = Array.from({ length: 12 }, (_, i) => `ZZ/TE-1${String(i).padStart(2, '0')}`);
  const shared = parseShareSearch(`?pins=${pins.join(',')}&ref=ZZ/TE-200`);
  const keys = sharedLinkKeys(shared);
  assert.equal(keys[0], 'ZZ/TE-200');
  assert.equal(keys.length, 13);
  assert.deepEqual(sharedLinkKeys(parseShareSearch('?ref=ZZ/TE-100&pins=ZZ/TE-101,ZZ/TE-100')), ['ZZ/TE-100', 'ZZ/TE-101']);
  const { resolve, calls } = resolver({ live: Object.fromEntries([...pins, 'ZZ/TE-200'].map(k => [k, { lat: 1, lon: 1 }])) });
  const out = await resolve(keys.map(entry), false, { maxLive: MAX_SHARED_LIVE_LOOKUPS });
  assert.ok(out.has('ZZ/TE-200'));
  assert.equal(calls.live.length, MAX_SHARED_LIVE_LOOKUPS);
  assert.equal(out.overBudget.length, 3);
});

test('parseAlerts: the feed must be a list; malformed items skipped, all malformed = broken', () => {
  const ok = { id: 1, dateActivated: '2026-10-07T08:00:00', associationCode: 'OE', summitCode: 'WI-001', frequency: 7.032 };
  for (const bad of [null, {}, { alerts: [] }, 'x', 42, undefined]) {
    assert.throws(() => parseAlerts(bad), /not a list of alerts/, JSON.stringify(bad));
  }
  assert.throws(() => parseAlerts([null]), /no valid alerts/);
  assert.throws(() => parseAlerts([null, 1, 'x', [], {}]), /no valid alerts/);
  assert.deepEqual(parseAlerts([]), { alerts: [], skipped: 0 });
  const { alerts, skipped } = parseAlerts([ok, null, { ...ok, summitCode: '' }, { ...ok, dateActivated: 'soon' }, { ...ok, associationCode: 7 }]);
  assert.equal(skipped, 4);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].frequency, '7.032'); // every field a string
  assert.equal(isValidAlert(ok), true);
  assert.equal(isValidAlert({ ...ok, dateActivated: null }), false);
  // only YYYY-MM-DDT…, what the date window reads; not whatever Date.parse accepts
  for (const d of ['2026-10-7T08:00:00', '2026-10-07', '10/07/2026 08:00', '2026-13-45T08:00:00', 'Oct 7 2026']) {
    assert.equal(isValidAlert({ ...ok, dateActivated: d }), false, d);
  }
  assert.equal(isValidAlert({ ...ok, dateActivated: '2026-10-07T08:00:00Z' }), true);
});

test('summit shapes: malformed API, search and OSM data gives null, never a throw', () => {
  assert.equal(isLatLon(48.2, 16.3), true);
  for (const [lat, lon] of [[null, 1], ['48', 16], [NaN, 1], [91, 0], [0, 181], [undefined, undefined]]) assert.equal(isLatLon(lat, lon), false);
  for (const bad of [null, [], 'x', 1, { latitude: '48', longitude: 16 }]) assert.equal(summitFromApi(bad, 'OE', 'WI-001'), null);
  for (const bad of [null, 'x', [], { summitCode: null, latitude: 1, longitude: 1 }, { summitCode: 'OEWI', latitude: 1, longitude: 1 }, { summitCode: 'OE/WI-001' }]) {
    assert.equal(candidateFromSearchResult(bad), null, JSON.stringify(bad));
  }
  for (const bad of [null, 'x', { lat: 1, lon: 1 }, { lat: 1, lon: 1, tags: null }, { tags: { 'communication:amateur_radio:sota': 'OE/WI-001' } },
    { lat: 1, lon: 1, tags: { 'communication:amateur_radio:sota': 5 } }]) {
    assert.equal(candidateFromOsmElement(bad), null, JSON.stringify(bad));
  }
  // a broken or changed file throws (-> a failed load, capped live lookups), never an empty map
  for (const bad of [null, {}, 'x', [], [null, ['A/B-001'], ['A/B-002', 1, 2, 'ok'], 'x', [5, 1, 2]]]) {
    assert.throws(() => lookupFromRows(bad), /summit list/, JSON.stringify(bad));
  }
  // a few bad rows among many good ones are skipped
  const rows = Array.from({ length: 19 }, (_, i) => [`A/B-${100 + i}`, 1, 2, 'ok']);
  const lookup = lookupFromRows([...rows, ['A/B-999', 'x', 2, 'bad']]);
  assert.equal(lookup.size, 19);
  assert.ok(!lookup.has('A/B-999'));
  // the same for the all-summits overlay data
  const recs = Array.from({ length: 10 }, (_, i) => ({ key: `A/B-${100 + i}`, lat: 1, lon: 2, name: 'x' }));
  assert.equal(summitsFromRecords(recs).length, 10);
  for (const bad of [null, [], { key: 'A/B-001' }, [...recs.slice(0, 5), null, null, 1, {}, { key: 'A/B-001' }]]) {
    assert.throws(() => summitsFromRecords(bad), /all-summits data/, JSON.stringify(bad));
  }
});

/* ---------- the filters of "all summits" (#344) ---------- */

const dot = (points, activations, lastActivated) => ({ key: 'ZZ/TE-001', lat: 47, lon: 15, points, activations, lastActivated });
const passes = (filter, entry, opts = {}) => summitFilterPredicate(normalizeSummitFilter(filter), { year: 2026, hasActivationData: true, ...opts })(entry);

test('summit filter: normalised — point tiers, whole numbers from 0, exchanged limits, open sides', () => {
  assert.deepEqual(normalizeSummitFilter(undefined), { pts: null, act: null, year: 'any' });
  assert.deepEqual(normalizeSummitFilter({ pts: { min: 10, max: 4 } }).pts, { min: 4, max: 10 });
  assert.deepEqual(normalizeSummitFilter({ pts: { min: 6, max: null } }).pts, { min: 6, max: null });
  assert.equal(normalizeSummitFilter({ pts: { min: 3, max: 10 } }).pts, null); // 3 is no tier
  assert.equal(normalizeSummitFilter({ pts: { min: null, max: null } }).pts, null);
  assert.deepEqual(normalizeSummitFilter({ act: { min: 5, max: 2 } }).act, { min: 2, max: 5 });
  assert.deepEqual(normalizeSummitFilter({ act: { min: 0, max: 0 } }).act, { min: 0, max: 0 });
  assert.equal(normalizeSummitFilter({ act: { min: -1, max: 3 } }).act, null);
  assert.equal(normalizeSummitFilter({ act: { min: 1.5 } }).act, null);
  assert.equal(normalizeSummitFilter({ year: 'maybe' }).year, 'any');
  assert.equal(normalizeSummitFilter({ year: 'no' }).year, 'no');
  // the fields: text
  assert.deepEqual(normalizeRange('act', ' 3 ', ''), { min: 3, max: null });
  assert.equal(normalizeRange('act', '', ''), null);
  for (const bad of ['-1', 'abc', '1e3', '2.5']) assert.equal(normalizeRange('act', bad, ''), undefined, bad);
  assert.equal(countSetFilters(normalizeSummitFilter({ pts: { min: 8 }, year: 'yes' })), 2);
  assert.equal(countSetFilters(normalizeSummitFilter({})), 0);
});

test('summit filter: points from 6 to 8, without the bonus; unknown points fail a set filter', () => {
  const f = { pts: { min: 6, max: 8 } };
  assert.equal(passes(f, dot(6)), true);
  assert.equal(passes(f, dot(8)), true);
  assert.equal(passes(f, dot(4)), false);
  assert.equal(passes(f, dot(10)), false);
  assert.equal(passes(f, { ...dot(4), bonusPoints: 3 }), false);
  assert.equal(passes(f, dot(undefined)), false);
  assert.equal(passes({}, dot(undefined)), true);
});

test('summit filter: activations at the limits; a missing count is 0; "never"', () => {
  const f = { act: { min: 1, max: 3 } };
  assert.equal(passes(f, dot(2, 1, '2020-01-01')), true);
  assert.equal(passes(f, dot(2, 3, '2020-01-01')), true);
  assert.equal(passes(f, dot(2)), false);
  assert.equal(passes(f, dot(2, 4, '2020-01-01')), false);
  const never = { act: { min: 0, max: 0 } };
  assert.equal(passes(never, dot(2)), true);
  assert.equal(passes(never, dot(2, 1, '2020-01-01')), false);
});

test('summit filter: this year by anyone, in UTC, at the turn of the year', () => {
  assert.equal(utcYear(Date.parse('2027-01-01T00:00:00Z')), 2027);
  assert.equal(utcYear(Date.parse('2026-12-31T23:59:00Z')), 2026);
  const last = dot(2, 5, '2026-12-31');
  const at2027 = { year: utcYear(Date.parse('2027-01-01T00:00:00Z')) };
  assert.equal(passes({ year: 'no' }, last, at2027), true);
  assert.equal(passes({ year: 'yes' }, last, at2027), false);
  const at2026 = { year: utcYear(Date.parse('2026-12-31T23:59:00Z')) };
  assert.equal(passes({ year: 'yes' }, dot(2, 1, '2026-01-01'), at2026), true);
  // "not activated" includes never activated
  assert.equal(passes({ year: 'no' }, dot(2), at2026), true);
});

test('summit filter: all filters together', () => {
  const f = { pts: { min: 8 }, act: { min: 0, max: 0 } };
  assert.equal(passes(f, dot(10, 2, '2026-05-01')), false);
  assert.equal(passes(f, dot(10)), true);
  assert.equal(passes(f, dot(6)), false);
  assert.equal(passes({ ...f, year: 'no' }, dot(10)), true);
});

test('summit filter: a list without activation data — act and year do not act, points do', () => {
  const opts = { hasActivationData: false };
  assert.equal(passes({ act: { min: 0, max: 0 } }, dot(2, 5, '2026-01-01'), opts), true);
  assert.equal(passes({ year: 'yes' }, dot(2), opts), true);
  assert.equal(passes({ pts: { min: 8 } }, dot(2), opts), false);
  assert.equal(newestActivation([dot(2), dot(4)]), null);
  assert.equal(activationLine(dot(2), false), '');
});

test('summit filter: the newest date of the list and the popup line', () => {
  assert.equal(newestActivation([dot(2), dot(4, 3, '2026-10-28'), dot(6, 1, '2025-01-01')]), '2026-10-28');
  assert.equal(activationLine(dot(2, 80, '2026-08-26'), true), '80 activations, last 2026-08-26');
  assert.equal(activationLine(dot(2, 1, '2026-08-26'), true), '1 activation, last 2026-08-26');
  assert.equal(activationLine(dot(2), true), 'never activated');
});

test('share link: the filters of all summits, both ways; invalid ones count as not there', () => {
  const summitFilter = { pts: { min: 6, max: 10 }, act: { min: null, max: 3 }, year: 'no' };
  const search = shareSearch({ summitFilter });
  assert.equal(search, 'pts=6-10&act=-3&year=no');
  assert.deepEqual(parseShareSearch(`?${search}`).summitFilter, summitFilter);
  assert.equal(shareSearch({ summitFilter: { pts: { min: 6, max: null } } }), 'pts=6-');
  assert.equal(shareSearch({ summitFilter: { pts: null, act: null, year: 'any' } }), '');
  assert.deepEqual(parseShareSearch('?pts=3-99&act=x&year=maybe').summitFilter, {});
  assert.deepEqual(parseShareSearch('?act=5-2').summitFilter, { act: { min: 2, max: 5 } });
  assert.deepEqual(parseShareSearch('?act=-&pts=&year=any').summitFilter, {});
  assert.deepEqual(parseShareSearch('?from=2026-10-07').summitFilter, {});
});
