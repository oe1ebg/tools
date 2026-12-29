// SOTA Alerts path check: the two WebAssembly propagation models (tools/sota-alerts/js/propagation.js)
// against the reference data of their authors. The committed .wasm files come from
// scripts/build_propagation.sh (third_party/propagation/README.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadModels } from '../tools/sota-alerts/js/propagation.js';

const VENDOR = new URL('../tools/sota-alerts/vendor/propagation/', import.meta.url);
const FIX = new URL('./fixtures/propagation/', import.meta.url);
const rd = (f) => readFileSync(new URL(f, FIX), 'utf8').split(/\r?\n/);

test('the built modules are committed', () => {
  for (const f of ['itm.js', 'itm.wasm', 'p1812.js', 'p1812.wasm', 'LICENSE-ntia-itm.txt', 'LICENSE-crc-covlib.txt']) {
    assert.ok(existsSync(new URL(f, VENDOR)), `${f} is missing: run scripts/build_propagation.sh`);
  }
});

test('the glue has no eval and no new Function (CSP without unsafe-eval)', () => {
  for (const f of ['itm.js', 'p1812.js']) {
    const src = readFileSync(new URL(f, VENDOR), 'utf8');
    assert.ok(!/\beval\(|new Function/.test(src), f);
    assert.ok(src.includes(f.replace('.js', '.wasm')), `${f} finds its .wasm by the relative name`);
  }
});

test('ITM: every row of the NTIA p2p.csv within 0.1 dB', async () => {
  const { itm } = await loadModels();
  const rows = rd('p2p.csv').filter((l) => l.trim()).slice(1), pfls = rd('pfls.csv').filter((l) => l.trim());
  assert.equal(rows.length, pfls.length);
  rows.forEach((row, i) => {
    const [hTx, hRx, epsilon, sigma, N0, fMhz, pol, climate, time, location, situation, mdvar, expected] = row.split(',').map(Number);
    const [, stepM, ...elevations] = pfls[i].split(',').filter((s) => s.trim() !== '').map(Number);
    const r = itm({ hTx, hRx, elevations, stepM, fMhz, pol, climate, N0, epsilon, sigma, mdvar, time, location, situation });
    assert.ok(r.lossDb !== null && Math.abs(r.lossDb - expected) <= 0.1, `row ${i + 1}: ${r.lossDb} vs ${expected}`);
  });
});

test('ITM: code 1 (valid with warnings) still returns a loss; an empty profile does not', async () => {
  const { itm } = await loadModels();
  // 2 m antennas on a 20 km rolling profile: ITM reports warnings (code 1) and a loss
  const hills = Array.from({ length: 200 }, (_, i) => 100 + 30 * Math.sin(i / 7));
  const warned = itm({ hTx: 2, hRx: 2, elevations: hills, stepM: 100, fMhz: 144.3, pol: 0 });
  assert.equal(warned.error, 1);
  assert.ok(warned.warnings > 0 && Number.isFinite(warned.lossDb));
  const bad = itm({ hTx: 2, hRx: 2, elevations: [], stepM: 100, fMhz: 144.3, pol: 0 });
  assert.equal(bad.lossDb, null);
});

test('P.1812: every row of the three validation profiles within 0.1 dB', async () => {
  const { p1812 } = await loadModels();
  assert.ok(p1812, 'p1812 loaded');
  const num = (L, key) => Number(L.find((l) => l.startsWith(key)).split(',')[1]);
  let rows = 0;
  for (const name of ['rburg_rural_noclutter', 'rburg_rural_noclutter_los', 'rburg_rural_noclutter_los_subpath_diffraction']) {
    const L = rd(`${name}.csv`);
    const a = { lat: num(L, 'Tx LAT'), lon: num(L, 'Tx LON') }, b = { lat: num(L, 'Rx LAT'), lon: num(L, 'Rx LON') };
    const deltaN = num(L, 'Average annual values dN'), N0 = num(L, 'Average annual sea-level surface refractivity');
    const i0 = L.findIndex((l) => l.startsWith('{Begin of Profile}')) + 2, i1 = L.findIndex((l) => l.startsWith('{End of Profile}'));
    const prof = L.slice(i0, i1).map((l) => l.split(',').map(Number));
    const stepM = (prof[1][0] - prof[0][0]) * 1000, elevations = prof.map((r) => r[1]);
    const m0 = L.findIndex((l) => l.startsWith('{Begin of Measurements}')) + 1;
    L.slice(m0, L.findIndex((l) => l.startsWith('{End of Measurements}'))).forEach((row, k) => {
      const c = row.split(',').map(Number);
      const expected = Number(rd(`${name}_result_${k + 1}.csv`).find((l) => l.startsWith('Lb (dB)')).split(',')[3]);
      const r = p1812({ hTx: c[1], hRx: c[3], elevations, stepM, fMhz: c[0], pol: c[4] === 2 ? 1 : 0, a, b, timePct: c[14], deltaN, N0 });
      assert.equal(r.error, null);
      assert.ok(Math.abs(r.lossDb - expected) <= 0.1, `${name} #${k + 1}: ${r.lossDb} vs ${expected}`);
      rows++;
    });
  }
  assert.ok(rows >= 3, 'rows were checked');
});

test('P.1812: an empty profile gives lossDb null', async () => {
  const { p1812 } = await loadModels();
  const r = p1812({ hTx: 2, hRx: 2, elevations: [], stepM: 30, fMhz: 144.3, pol: 0, a: { lat: 47, lon: 12 }, b: { lat: 47, lon: 12.1 } });
  assert.equal(r.lossDb, null);
});

test('loadModels is memoized', async () => {
  assert.equal(loadModels(), loadModels());
});
