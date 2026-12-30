// SOTA Alerts path check: the pure parts (link budget, terrain plan and
// sampling, path geometry, station values) and the tile loader of api.js
// with a fake decoder (the canvas part needs a browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimate, fsplDb, BANDS, MODES } from '../tools/sota-alerts/js/linkbudget.js';
import { planProfile, sampleProfile, decodeTerrarium } from '../tools/sota-alerts/js/terrain.js';
import { bulge, fresnelRadius, analyse } from '../tools/sota-alerts/js/pathgeom.js';

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} vs ${b}`);
const ends = (p = 5, g = 6) => [{ powerW: p, gainDbi: g }, { powerW: p, gainDbi: g }];
const mode = (r, name) => r.modes.find(m => m.mode === name);

// --- link budget

test('worked example: 2 m SSB, 5 W and 6 dBi at both ends, loss 115.6 dB', () => {
  const m = mode(estimate({ band: '2m', lossH: 115.6, lossV: 115.6, ends: ends() }), 'SSB');
  near(m.marginDb, 57.4, 0.05, 'margin');
  assert.equal(m.verdict, 'likely');
  assert.equal(m.pol, 'h');
});

test('verdict limits: 10 likely, just below marginal, -10 marginal, below unlikely', () => {
  // 2 m SSB: needed = -174 + 33.98 + 10 + 6 = -124.02 dBm; signal = 36.99 + 12 - loss
  const at = margin => {
    const loss = 36.9897 + 12 - (-124.0206 + margin);
    return mode(estimate({ band: '2m', lossH: loss, lossV: loss, ends: ends() }), 'SSB');
  };
  for (const [margin, verdict] of [[10.00001, 'likely'], [9.9, 'marginal'], [-9.99999, 'marginal'], [-10.1, 'unlikely']]) {
    const m = at(margin);
    near(m.marginDb, margin, 0.0001);
    assert.equal(m.verdict, verdict, `margin ${margin}`);
  }
});

test('the lower power sets the margin', () => {
  const a = mode(estimate({ band: '2m', lossH: 120, lossV: 120, ends: [{ powerW: 5, gainDbi: 2 }, { powerW: 50, gainDbi: 2 }] }), 'SSB');
  const b = mode(estimate({ band: '2m', lossH: 120, lossV: 120, ends: [{ powerW: 5, gainDbi: 2 }, { powerW: 5, gainDbi: 2 }] }), 'SSB');
  assert.equal(a.marginDb, b.marginDb);
});

test('FM and DV use the vertical loss, the others the horizontal one; CW is 16 dB above SSB', () => {
  const r = estimate({ band: '70cm', lossH: 100, lossV: 130, ends: ends() });
  assert.deepEqual(r.modes.map(m => m.mode), ['SSB', 'FM', 'CW', 'DV', 'FT8']);
  for (const m of r.modes) assert.equal(m.lossDb, ['FM', 'DV'].includes(m.mode) ? 130 : 100, m.mode);
  near(mode(r, 'CW').marginDb - mode(r, 'SSB').marginDb, 16, 1e-9);
  assert.equal(MODES.length, 5);
  assert.deepEqual(Object.keys(BANDS), ['2m', '70cm', '23cm']);
});

test('free-space loss', () => {
  near(fsplDb(65000, 144.3), 111.9, 0.05);
});

// --- terrain

test('Terrarium decoding', () => {
  assert.equal(decodeTerrarium(128, 0, 0), 0);
  assert.equal(decodeTerrarium(131, 232, 128), 3 * 256 + 232 + 0.5);
  assert.equal(decodeTerrarium(0, 0, 0), -32768);
});

const pt = (lat, lon, knownHeightM) => ({ lat, lon, knownHeightM });

test('tile plan: the zoom follows the step (12 to about 100 km, 10 at 300 km, 8 at 1000 km), one step for each 30 m', () => {
  const short = planProfile(pt(47, 11), pt(47, 11.1)); // ~7.6 km
  assert.equal(short.zoom, 12);
  assert.equal(short.intervals, Math.ceil(short.distanceM / 30));
  near(short.stepM, short.distanceM / short.intervals, 1e-9);
  assert.equal(short.points.length, short.intervals + 1);
  const at100 = planProfile(pt(47, 11), pt(47, 11 + 99 / 75.9)); // just under 100 km
  assert.equal(at100.zoom, 12);
  const long = planProfile(pt(47, 11), pt(47, 11 + 110 / 75.9));
  assert.equal(long.zoom, 11);
  assert.ok(long.intervals <= 2000);
  // a pixel is at most half a step, so a long path needs coarse tiles and not more of them
  for (const [km, zoom] of [[192, 11], [300, 10], [600, 9], [990, 8]]){
    const p = planProfile(pt(47, 5), pt(47, 5 + km / 75.9));
    assert.equal(p.zoom, zoom, `${km} km`);
    assert.equal(p.intervals, 2000);
    assert.ok(p.tiles.length <= 20, `${km} km: ${p.tiles.length} tiles`);
    const pixel = 40075016.686 * Math.cos(47 * Math.PI / 180) / 512 / 2 ** p.zoom;
    assert.ok(pixel <= p.stepM / 2 && pixel > p.stepM / 4, `${km} km: pixel ${pixel} m, step ${p.stepM} m`);
  }
});

test('tile plan: a path across a tile border needs both tiles', () => {
  // zoom 12: one tile is 360/4096 = 0.0879 deg wide; the border at x=2144 is lon = 2144/4096*360-180 = 8.4375
  const p = planProfile(pt(47, 8.40), pt(47, 8.47));
  const xs = new Set(p.tiles.map(t => t.x));
  assert.deepEqual([...xs].sort(), ['2143', '2144'].map(Number));
  assert.ok(p.tiles.every(t => t.z === 12));
  assert.equal(new Set(p.tiles.map(t => `${t.x}/${t.y}`)).size, p.tiles.length);
});

test('too-long above 1000 km and not at 1000 km; the tiles stay under the limit', () => {
  // a degree of latitude is 111.195 km on the sphere used
  assert.throws(() => planProfile(pt(40, 10), pt(40 + 1000.5 / 111.195, 10)), /too-long/);
  assert.doesNotThrow(() => planProfile(pt(40, 10), pt(40 + 999.9 / 111.195, 10)));
  // tiles are narrow near the pole, and the zoom follows the latitude: also there far under 80 tiles
  for (const [a, b] of [[pt(80, 0), pt(80, 15)], [pt(75, 0), pt(75, 10)], [pt(60, 5), pt(68.9, 5)], [pt(44, 6), pt(50, 15)], [pt(-1, 179), pt(1, -179)]]){
    assert.ok(planProfile(a, b).tiles.length <= 40, `${a.lat},${a.lon} to ${b.lat},${b.lon}: ${planProfile(a, b).tiles.length} tiles`);
  }
});

test('bilinear sampling with a fake pixel getter, higher known height at each end', () => {
  const plan = planProfile(pt(47, 11), pt(47, 11.05));
  // a flat world at 1000 m: R=131, G=232, B=0 -> 131*256+232-32768 = 1000
  const flat = () => Uint8ClampedArray.from({ length: 512 * 512 * 4 }, (_, i) => [131, 232, 0, 255][i % 4]);
  const tile = flat();
  const h = sampleProfile(plan, pt(47, 11, 800), pt(47, 11.05, 1500), () => tile);
  assert.equal(h.length, plan.intervals + 1);
  near(h[5], 1000, 1e-9);
  assert.equal(h[0], 1000); // tile higher than the known height
  assert.equal(h[plan.intervals], 1500); // known height higher
});

test('bilinear sampling interpolates between pixels', () => {
  // the point is at pixel x0 + fx: heights rise 10 m for each pixel to the east
  const plan = { zoom: 12, intervals: 1, points: [{ lat: 47, lon: 11.0 }, { lat: 47, lon: 11.0 }] };
  const tile = new Uint8ClampedArray(512 * 512 * 4);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 4, h = 32768 + 1000 + x * 10;
    tile[i] = h >> 8; tile[i + 1] = h & 255; tile[i + 3] = 255;
  }
  const sampled = sampleProfile(plan, {}, {}, () => tile)[0];
  // lon 11.0 at zoom 12: global pixel x = (191/360*4096 - ...) -> compute the expected value from the same formula
  const gx = (11 + 180) / 360 * 4096 * 512 - 0.5, x0 = Math.floor(gx);
  const local = x0 % 512;
  near(sampled, 1000 + (local + (gx - x0)) * 10, 1e-6);
});

// --- path geometry

test('earth bulge in the middle of a 100 km path is about 147 m', () => {
  near(bulge(50000, 50000), 147, 0.5);
  assert.equal(bulge(0, 100000), 0);
});

test('first Fresnel radius: 144.3 MHz, 50 km + 50 km', () => {
  near(fresnelRadius(144.3, 50000, 50000), Math.sqrt(2.0775 * 25000), 0.5);
  assert.equal(fresnelRadius(144.3, 0, 0), 0);
});

const flat = (n, stepM, h) => ({ elevations: new Float64Array(n).fill(h), stepM });

test('a flat 10 km path is free; a hill in the middle blocks it', () => {
  const free = analyse(flat(101, 100, 500), 2, 2, 144.3);
  assert.equal(free.losFree, true);
  assert.equal(free.samples.length, 101);
  assert.ok(free.samples.every(s => !s.blocked));
  assert.ok(free.worst.clearanceM > 0);
  const hill = flat(101, 100, 500);
  hill.elevations[50] = 700;
  const r = analyse(hill, 2, 2, 144.3);
  assert.equal(r.losFree, false);
  assert.equal(r.worst.distanceM, 5000);
  assert.equal(r.worst.heightM, 700);
  assert.equal(r.samples[50].blocked, true);
  assert.equal(r.samples[49].blocked, false);
});

test('ground within 500 m of an end is ignored', () => {
  const e = flat(101, 100, 500);
  e.elevations[2] = 900; // 200 m from the start
  e.elevations[97] = 900;
  const r = analyse(e, 2, 2, 144.3);
  assert.equal(r.losFree, true);
  assert.ok(r.samples.every(s => !s.blocked));
  e.elevations[6] = 900; // 600 m from the start
  assert.equal(analyse(e, 2, 2, 144.3).losFree, false);
});

// --- station values (store.js)

function storage() {
  const m = new Map();
  globalThis.localStorage = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  return m;
}
let n = 0;
const store = () => import(`../tools/sota-alerts/js/store.js?test=${n++}`);
const D = { powerW: 5, gainDbi: 2, heightM: 2 };

test('path station: defaults, round trip, validation, clear', async () => {
  const m = storage();
  const s = await store();
  assert.deepEqual(s.loadPathStation(), { a: D, b: D });
  assert.equal(s.savePathStation({ a: { powerW: 10, gainDbi: 6, heightM: 1.5 }, b: D }), true);
  assert.equal(m.has('sota-alerts-path-station'), true);
  assert.deepEqual(s.loadPathStation().a, { powerW: 10, gainDbi: 6, heightM: 1.5 });
  m.set('sota-alerts-path-station', JSON.stringify({
    a: { powerW: 0, gainDbi: 41, heightM: -1 },
    b: { powerW: 1500, gainDbi: -20, heightM: 100 },
  }));
  assert.deepEqual(s.loadPathStation(), { a: D, b: { powerW: 1500, gainDbi: -20, heightM: 100 } });
  m.set('sota-alerts-path-station', JSON.stringify({ a: { powerW: 1501, gainDbi: '3', heightM: null }, b: 7 }));
  assert.deepEqual(s.loadPathStation(), { a: D, b: D });
  m.set('sota-alerts-path-station', 'not json');
  assert.deepEqual(s.loadPathStation(), { a: D, b: D });
  s.savePathStation({ a: D, b: D });
  s.clearPathStation();
  assert.equal(m.has('sota-alerts-path-station'), false);
});

// --- tile loader (api.js), fake decoder

let v = 0;
const api = () => import(`../tools/sota-alerts/js/api.js?tiles=${v++}`);
const tiles = k => Array.from({ length: k }, (_, i) => ({ z: 12, x: 100 + i, y: 50 }));
const okFetch = () => async () => new Response(new Uint8Array(3));

test('terrainTileUrl', async () => {
  const { terrainTileUrl } = await api();
  assert.equal(terrainTileUrl(12, 2144, 1432), 'https://tiles.mapterhorn.com/12/2144/1432.webp');
});

test('loadTerrainTiles: pool of 6, cache for the visit', async t => {
  const { loadTerrainTiles } = await api();
  let active = 0, peak = 0;
  const f = t.mock.method(globalThis, 'fetch', async () => {
    active++; peak = Math.max(peak, active);
    await new Promise(r => setTimeout(r, 5));
    active--;
    return new Response(new Uint8Array(3));
  });
  const decode = async () => new Uint8ClampedArray(4);
  const map = await loadTerrainTiles(tiles(20), { decode });
  assert.equal(map.size, 20);
  assert.ok(map.has('12/100/50'));
  assert.equal(peak, 6);
  assert.equal(f.mock.callCount(), 20);
  await loadTerrainTiles(tiles(25), { decode });
  assert.equal(f.mock.callCount(), 25, 'the 20 known tiles are not loaded again');
});

test('loadTerrainTiles: HTTP error, decode error, network error -> tile', async t => {
  const { loadTerrainTiles } = await api();
  const decode = async () => new Uint8ClampedArray(4);
  const f = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 404 }));
  await assert.rejects(loadTerrainTiles(tiles(3), { decode }), e => e.code === 'tile' && /^12\/10\d\/50$/.test(e.tile));
  f.mock.mockImplementation(okFetch());
  await assert.rejects(loadTerrainTiles(tiles(1), { decode: async () => { throw new Error('bad webp'); } }), e => e.code === 'tile' && e.tile === '12/100/50');
  f.mock.mockImplementation(async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(loadTerrainTiles(tiles(1), { decode }), e => e.code === 'tile');
});

test('loadTerrainTiles: timeout, canvas noise, cancel', async t => {
  const { loadTerrainTiles, TerrainError } = await api();
  const decode = async () => new Uint8ClampedArray(4);
  const f = t.mock.method(globalThis, 'fetch', (url, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new DOMException('x', 'AbortError')))));
  await assert.rejects(loadTerrainTiles(tiles(2), { decode, timeoutMs: 20 }), e => e.code === 'timeout' && e.tile.startsWith('12/10'));
  f.mock.mockImplementation(okFetch());
  await assert.rejects(loadTerrainTiles(tiles(1), { decode: async () => { throw new TerrainError('canvas-noise', ''); } }), e => e.code === 'canvas-noise' && e.tile === '12/100/50');
  const ctl = new AbortController();
  f.mock.mockImplementation((url, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new DOMException('x', 'AbortError')))));
  const p = loadTerrainTiles(tiles(8), { decode, signal: ctl.signal });
  setTimeout(() => ctl.abort(), 10);
  await assert.rejects(p, e => e.name === 'AbortError');
  assert.equal(f.mock.callCount() <= 6 + 3 + 2 + 1 + 1, true);
});
