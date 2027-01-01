// The two propagation models as WebAssembly (tools/sota-alerts/vendor/propagation/, built by
// scripts/build_propagation.sh): NTIA ITM (point to point) and ITU-R P.1812. Pure: no DOM, no
// network of its own (the glue loads its .wasm by a relative URL). Works in the browser and in Node.

const IV_BYTES = 96; // ITM IntermediateValues: 11 doubles + int, padded to 8
const FSPL_AT = 9; // double index of the free-space loss in IntermediateValues

function makeItm(M) {
  // the options after pol default to the values of the tool; the NTIA test rows set them
  return function itm({ hTx, hRx, elevations, stepM, fMhz, pol, climate = 5, N0 = 301, epsilon = 15, sigma = 0.005,
    mdvar = 12, time = 50, location = 50, situation = 50 }) {
    const n = elevations.length;
    if (n < 2) return { lossDb: null, fsplDb: null, warnings: 0, error: 'profile needs at least 2 points' };
    const pfl = M._malloc((n + 2) * 8), out = M._malloc(8), warn = M._malloc(4), iv = M._malloc(IV_BYTES);
    try {
      const f = M.HEAPF64; // read after malloc: the heap may have grown
      f[pfl / 8] = n - 1;
      f[pfl / 8 + 1] = stepM;
      f.set(elevations, pfl / 8 + 2);
      M.HEAP32[warn / 4] = 0;
      const error = M._ITM_P2P_TLS_Ex(hTx, hRx, pfl, climate, N0, fMhz, pol, epsilon, sigma, mdvar, time, location, situation, out, warn, iv);
      const h = M.HEAPF64;
      const lossDb = error > 1 || !Number.isFinite(h[out / 8]) ? null : h[out / 8]; // code 1: valid with warnings
      return { lossDb, fsplDb: h[iv / 8 + FSPL_AT], warnings: M.HEAP32[warn / 4], error };
    } finally {
      M._free(pfl); M._free(out); M._free(warn); M._free(iv);
    }
  };
}

function makeP1812(M) {
  // the options after b default to the values of the tool (50 % of time and locations, dN 45,
  // N0 325, inland, no clutter); the validation test sets them
  return function p1812({ hTx, hRx, elevations, stepM, fMhz, pol, a, b, timePct = 50, locPct = 50, deltaN = 45, N0 = 325 }) {
    const n = elevations.length;
    if (n < 2) return { lossDb: null, error: 'profile needs at least 2 points' };
    let d = 0, h = 0;
    try {
      d = M._malloc(n * 8); h = M._malloc(n * 8);
      const f = M.HEAPF64;
      for (let i = 0; i < n; i++) f[d / 8 + i] = (i * stepM) / 1000;
      f.set(elevations, h / 8);
      const lossDb = M._p1812_basic_loss(fMhz / 1000, timePct, locPct, a.lat, a.lon, b.lat, b.lon,
        hTx, hRx, pol, n, d, h, 0, deltaN, N0);
      return Number.isFinite(lossDb) ? { lossDb, error: null } : { lossDb: null, error: 'non-finite result' };
    } catch (e) {
      return { lossDb: null, error: String(e?.message ?? e) };
    } finally {
      M._free(d); M._free(h);
    }
  };
}

let loading = null;

// -> { itm, p1812 }. p1812 is null when only it fails. Rejects with error.code 'wasm' when
// WebAssembly is missing or ITM does not load. The load runs once.
export function loadModels() {
  if (!loading) {
    loading = (async () => {
      let itm;
      try {
        if (typeof WebAssembly === 'undefined') throw new Error('WebAssembly is not available');
        itm = makeItm(await (await import('../vendor/propagation/itm.js')).default());
      } catch (e) {
        const err = new Error(`WebAssembly: ${e?.message ?? e}`, { cause: e });
        err.code = 'wasm';
        throw err;
      }
      let p1812 = null;
      try { p1812 = makeP1812(await (await import('../vendor/propagation/p1812.js')).default()); } catch { /* ITM stays */ }
      return { itm, p1812 };
    })();
    loading.catch(() => { loading = null; }); // a later call may try again
  }
  return loading;
}
