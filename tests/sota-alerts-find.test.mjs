// "find and pin" of the SOTA Alerts Map (tools/sota-alerts/js/find.js):
// summits by name or reference, the order, "find in view", alerts by
// callsign.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldText, foldName } from '../tools/shared/js/location/normalize.js';
import { summitIndex, findSummits, summitsInView, findAlerts, FIND_SUMMITS_MAX } from '../tools/sota-alerts/js/find.js';
import { lookupFromRows } from '../tools/sota-alerts/js/summits.js';

const lookup = lookupFromRows([
  ['OE/NO-001', 47.7672, 15.8064, 'Schneeberg - Klosterwappen', 2076, 10, null],
  ['OE/NO-002', 47.8297, 15.2131, 'Ötscher', 1893, 10, null],
  ['OE/NO-010', 47.9, 15.5, 'Großer Priel', 2515, 10, null],
  ['OE/WI-001', 48.2697, 16.2939, 'Hermannskogel', 542, 1, null],
  ['OE/ST-100', 47.5, 15.9, 'Stuhleck', 1782, 8, null],
  ['DM/NO-001', 52.0, 9.0, 'Nordberg', 400, 1, null],
  ['HB/GR-100', 46.38, 9.91, 'Piz Bernina-Süd', 4049, 10, null],
  ['OE/OO-050', 47.6, 14.0, 'Preber', 2740, 10, null],
]);
const index = summitIndex(lookup);
const vienna = { lat: 48.2, lon: 16.37 };
const keys = r => r.rows.map(x => x.key);

test('foldText: case, ß, umlauts in both forms, other accents and signs', () => {
  assert.equal(foldText('Ötscher'), 'oetscher');
  assert.equal(foldText('Ötscher', true), 'otscher');
  assert.equal(foldText('Großer Priel'), 'grosser priel');
  assert.equal(foldText('Piz Bernina-Süd'), 'piz bernina sued');
  assert.equal(foldText('Crêt de la Neige'), 'cret de la neige');
  // no word is rewritten, unlike foldName() of the street names
  assert.equal(foldText('St Pr'), 'st pr');
  assert.equal(foldName('St Pr'), 'sankt promenade');
});

// #421: letters that NFKD does not fold, in small and capital letters
test('foldText: ø ł æ ð as o l ae d', () => {
  for (const plain of [false, true]) {
    assert.equal(foldText('Galdhøpiggen', plain), 'galdhopiggen');
    assert.equal(foldText('GALDHØPIGGEN', plain), 'galdhopiggen');
    assert.equal(foldText('Łysica', plain), 'lysica');
    assert.equal(foldText('ŁYSICA', plain), 'lysica');
    assert.equal(foldText('Æ æ', plain), 'ae ae');
    assert.equal(foldText('Ð ð', plain), 'd d');
  }
});

test('find: a name with ø or ł by its plain form', () => {
  const north = summitIndex(lookupFromRows([
    ['LA/OL-001', 61.6364, 8.3125, 'Galdhøpiggen', 2469, 10, null],
    ['SP/BZ-001', 50.8836, 20.8967, 'Łysica', 612, 4, null],
  ]));
  assert.deepEqual(keys(findSummits(north, 'galdhopiggen', vienna)), ['LA/OL-001']);
  assert.deepEqual(keys(findSummits(north, 'GALDHØPIGGEN', vienna)), ['LA/OL-001']);
  assert.deepEqual(keys(findSummits(north, 'lysica', vienna)), ['SP/BZ-001']);
});

test('find: a reference with or without the association, also incomplete', () => {
  for (const term of ['OE/NO-001', 'oe/no-001', 'no-001', 'oeno001', 'OE NO 001']) {
    assert.equal(keys(findSummits(index, term, vienna))[0], 'OE/NO-001', term);
  }
  // with the association, only that association
  assert.deepEqual(keys(findSummits(index, 'OE/NO-001', vienna)), ['OE/NO-001']);
  // without it, the same code in each association
  assert.deepEqual(keys(findSummits(index, 'no-001', vienna)), ['OE/NO-001', 'DM/NO-001']);
  for (const term of ['OE/NO-0', 'oeno0']) {
    assert.deepEqual(keys(findSummits(index, term, vienna)).sort(), ['OE/NO-001', 'OE/NO-002', 'OE/NO-010'], term);
  }
});

test('find: names without regard to accents or case', () => {
  for (const term of ['otscher', 'oetscher', 'Ötscher', 'ÖTSCHER']) assert.deepEqual(keys(findSummits(index, term, vienna)), ['OE/NO-002'], term);
  for (const term of ['grosser', 'großer', 'Großer Priel']) assert.deepEqual(keys(findSummits(index, term, vienna)), ['OE/NO-010'], term);
  assert.deepEqual(keys(findSummits(index, 'sud', vienna)), ['HB/GR-100']);
  // short prefixes are not rewritten into words ("pr" is not "promenade")
  assert.deepEqual(keys(findSummits(index, 'pr', vienna)), ['OE/OO-050', 'OE/NO-010']);
  assert.ok(keys(findSummits(index, 'st', vienna)).includes('OE/ST-100'));
  assert.deepEqual(keys(findSummits(index, 'zz', vienna)), []);
});

test('find: better matches first, then the nearest to the centre of the map', () => {
  const rows = lookupFromRows([
    ['A/AA-001', 10, 10, 'Bergkogel', 1, 1, null],   // contains "kogel"
    ['A/AA-002', 47, 15, 'Kogel', 1, 1, null],       // equal
    ['A/AA-003', 0, 0, 'Kogelberg', 1, 1, null],     // starts with it
    ['A/AA-004', 48, 16, 'Hoher Kogel', 1, 1, null], // a word starts with it
    ['A/AA-005', 48.1, 16.3, 'Kogel', 1, 1, null],   // equal, nearer to Vienna
  ]);
  assert.deepEqual(keys(findSummits(summitIndex(rows), 'kogel', vienna)), ['A/AA-005', 'A/AA-002', 'A/AA-003', 'A/AA-004', 'A/AA-001']);
  // the same rank: the nearest first, from another centre too
  assert.deepEqual(keys(findSummits(summitIndex(rows), 'kogel', { lat: 47, lon: 15 })).slice(0, 2), ['A/AA-002', 'A/AA-005']);
});

test('find: at most 12 rows, and the total of the matches', () => {
  const many = lookupFromRows(Array.from({ length: 30 }, (_, i) => [`A/AA-${String(i).padStart(3, '0')}`, 47 + i / 100, 15, `Kogel ${i}`, 1, 1, null]));
  const found = findSummits(summitIndex(many), 'kogel', { lat: 47, lon: 15 });
  assert.equal(FIND_SUMMITS_MAX, 12);
  assert.equal(found.rows.length, 12);
  assert.equal(found.total, 30);
  assert.equal(found.rows[0].key, 'A/AA-000');
  assert.equal(found.rows[0].rec.name, 'Kogel 0');
});

test('find in view: only the summits inside, nearest first, with the total', () => {
  const austria = { south: 46.3, west: 9.4, north: 49.1, east: 17.3 };
  const found = summitsInView(index, austria, vienna);
  assert.deepEqual(keys(found), ['OE/WI-001', 'OE/NO-001', 'OE/NO-010', 'OE/ST-100', 'OE/NO-002', 'OE/OO-050', 'HB/GR-100']);
  assert.equal(found.total, 7);
  const small = summitsInView(index, { south: 47.7, west: 15.7, north: 47.8, east: 15.9 }, vienna);
  assert.deepEqual(keys(small), ['OE/NO-001']);
  // the whole world at the lowest zoom level: all, with the limit
  const world = summitsInView(index, { south: -90, west: -200, north: 90, east: 200 }, vienna, 3);
  assert.equal(world.total, 8);
  assert.deepEqual(keys(world), ['OE/WI-001', 'OE/NO-001', 'OE/NO-010']);
});

test('find in view: fast enough with about 180,000 summits', () => {
  const big = lookupFromRows(Array.from({ length: 180000 }, (_, i) => [`A/AA-${i}`, -60 + (i % 1200) / 10, -180 + Math.floor(i / 1200) * 2.4, `S ${i}`, null, null, null]));
  const idx = summitIndex(big);
  const start = performance.now();
  const world = summitsInView(idx, { south: -90, west: -200, north: 90, east: 200 }, vienna);
  const ms = performance.now() - start;
  assert.equal(world.total, 180000);
  assert.equal(world.rows.length, 12);
  assert.ok(ms < 1000, `${ms} ms`);
});

test('find alerts: the base call with prefix and suffix, the same base first', () => {
  const alerts = [
    { activatingCallsign: 'HB9/OE1ABC/P', dateActivated: '2026-12-29T08:00:00Z' },
    { activatingCallsign: 'OE1ABC/P', dateActivated: '2026-12-29T10:00:00Z' },
    { activatingCallsign: 'OE1ABD', dateActivated: '2026-12-29T07:00:00Z' },
    { activatingCallsign: 'OE1ABC', dateActivated: '2026-12-29T09:00:00Z' },
    { activatingCallsign: 'DL1XYZ', dateActivated: '2026-12-29T06:00:00Z' },
  ];
  const calls = r => r.rows.map(a => a.activatingCallsign);
  assert.deepEqual(calls(findAlerts(alerts, 'OE1ABC/P')), ['HB9/OE1ABC/P', 'OE1ABC', 'OE1ABC/P']);
  assert.deepEqual(calls(findAlerts(alerts, 'oe1abc')), ['HB9/OE1ABC/P', 'OE1ABC', 'OE1ABC/P']);
  assert.deepEqual(calls(findAlerts(alerts, 'OE1A')), ['OE1ABD', 'HB9/OE1ABC/P', 'OE1ABC', 'OE1ABC/P']);
  assert.deepEqual(calls(findAlerts(alerts, 'HB9/')), ['HB9/OE1ABC/P']);
  // texts that are not callsigns
  for (const term of ['', 'O', 'no-001', 'Ötscher', 'OE/NO-001']) assert.deepEqual(findAlerts(alerts, term), { rows: [], total: 0 }, term);
  const capped = findAlerts(alerts, 'OE1A', 2);
  assert.equal(capped.rows.length, 2);
  assert.equal(capped.total, 4);
});
