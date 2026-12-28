// scripts/build_location_data.py: an address list that the Vienna server
// delivered only in part is refused, retried, and never replaces or becomes
// the cached copy (issue #284). No network: urlopen is a stub, so the retry,
// the check and the cache (scripts/data_cache.py) are the real ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_REQUIRED } from './real-data.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// Runs one download function of the script. Input: `call`; `cache`, the
// copies there before ({ key: { n, matched, days } }); `server`, the answers
// per key in their order, the last one repeated (default: complete). A key is
// a district ("22") or "stops". A size is relative to the minimum of the
// district: [factor, plus].
const PYTHON = `
import contextlib, io, json, os, re, sys, time, urllib.request
from pathlib import Path
sys.path.insert(0, "scripts")
import build_location_data as b

case = json.loads(sys.argv[1])
b.CACHE_DIR = Path(sys.argv[2]) / "cache"
waits, requests = [], []
MINIMUM = {**b.MIN_ADDRESSES, "stops": 1000}

def size(key, spec):
    return int(MINIMUM[key] * spec[0]) + spec[1]

def answer(key, a):
    n = size(key, a["n"])
    matched = size(key, a.get("matched", a["n"]))
    return json.dumps({"numberMatched": matched, "numberReturned": n, "features": [{}] * n})

def path(key):
    return b.CACHE_DIR / ("stops.json" if key == "stops" else f"addresses-{key}.json")

def urlopen(req, timeout=None):
    m = re.search(r"GEB_BEZIRK%3D%27(\\d\\d)%27", req.full_url)
    key = m.group(1) if m else "stops"
    queue = case.get("server", {}).get(key, [{"n": [1, 100]}])
    a = queue[min(requests.count(key), len(queue) - 1)]
    requests.append(key)
    return io.BytesIO(answer(key, a).encode())

urllib.request.urlopen = urlopen
time.sleep = waits.append
before = {}
for key, a in case.get("cache", {}).items():
    b.CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path(key).write_text(answer(key, a))
    t = time.time() - a["days"] * 86400
    os.utime(path(key), (t, t))
    before[key] = path(key).read_bytes()

out = {"error": None, "total": None}
log = io.StringIO()
with contextlib.redirect_stdout(log):
    try:
        out["total"] = len(getattr(b, case["call"])()[0])
    except Exception as e:
        out["error"] = str(e)
out |= {
    "log": log.getvalue(), "waits": len(waits), "requests": requests, "minimum": MINIMUM,
    "files": sorted(p.name for p in b.CACHE_DIR.glob("*") if p.name != "manifest.json"),
    "unchanged": {k: path(k).read_bytes() == v for k, v in before.items()},
    "cached": {k: len(json.loads(path(k).read_text())["features"]) for k in MINIMUM if path(k).exists()},
}
print(json.dumps(out))
`;

// null without a Python that can import the script (tomllib: 3.11).
function run(input) {
  const dir = mkdtempSync(join(tmpdir(), 'location-data-'));
  const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
  delete env.VIENNA_LOCATION_FORCE_REFRESH;
  delete env.DATA_FALLBACK_REPORT;
  try {
    for (const [cmd, pre] of [['uv', ['run', '--no-project', 'python']], ['python3', []]]) {
      try {
        return JSON.parse(execFileSync(cmd, [...pre, '-c', PYTHON, JSON.stringify(input), dir],
          { cwd: ROOT, env, stdio: 'pipe', encoding: 'utf8' }));
      } catch (e) {
        if (e.code !== 'ENOENT' && !/ModuleNotFoundError: No module named 'tomllib'/.test(String(e.stderr))) throw e;
      }
    }
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const noPython = run({ call: 'fetch_stops' }) === null;
const pyTest = (name, fn) => test(name, t => {
  if (noPython) {
    assert.ok(!DATA_REQUIRED, 'DATA_TESTS=require, but no Python 3.11 or newer');
    return t.skip('no Python 3.11 or newer');
  }
  return fn(t);
});

const COMPLETE = { n: [1, 100] };
const OLD_COPY = { n: [1, 50], days: 40 };
const STATES_MORE = { n: [1, 100], matched: [1, 200] }; // 100 features missing
const HALF = { n: [0.5, 0] }; // its own counts agree

// What a message must say, in any wording. "district 22", not "22": the log
// has the file name too.
const namesShort = (text, counts) => {
  assert.match(text, /district 22\b/);
  for (const n of counts) assert.ok(text.includes(String(n)), text);
};

pyTest('complete answers for all districts are accepted and cached', () => {
  const r = run({ call: 'fetch_addresses' });
  assert.equal(r.error, null);
  const districts = Object.keys(r.minimum).filter(k => k !== 'stops');
  assert.equal(districts.length, 23);
  assert.equal(r.total, districts.reduce((sum, k) => sum + r.minimum[k] + 100, 0));
  assert.deepEqual(r.files, districts.map(k => `addresses-${k}.json`).sort());
  assert.equal(r.waits, 0);
});

for (const [name, short, counts] of [
  ['fewer features than the answer states', STATES_MORE, min => [min + 100, min + 200]],
  ['too few features with agreeing counts', HALF, min => [min / 2, min]],
]) {
  pyTest(`${name}: the older complete copy is used and stays as it was`, () => {
    const r = run({ call: 'fetch_addresses', cache: { 22: OLD_COPY }, server: { 22: [short] } });
    assert.equal(r.error, null);
    assert.equal(r.unchanged[22], true);
    const others = Object.keys(r.minimum).filter(k => k !== 'stops' && k !== '22');
    assert.equal(r.total, others.reduce((sum, k) => sum + r.minimum[k] + 100, r.minimum[22] + 50));
    namesShort(r.log, counts(r.minimum[22]));
  });
}

pyTest('fewer features than the answer states: without a copy the build stops and caches nothing', () => {
  const r = run({ call: 'fetch_addresses', server: { 22: [STATES_MORE] } });
  namesShort(r.error, [r.minimum[22] + 100, r.minimum[22] + 200]);
  assert.ok(!r.files.includes('addresses-22.json'), r.files.join());
});

pyTest('a young short copy in the cache is not used', () => {
  const cache = { 22: { ...HALF, days: 1 } };
  const good = run({ call: 'fetch_addresses', cache });
  assert.equal(good.error, null);
  assert.equal(good.cached[22], good.minimum[22] + 100, 'a complete download replaces it');
  assert.match(good.log, /district 22\b/);

  const bad = run({ call: 'fetch_addresses', cache, server: { 22: [STATES_MORE] } });
  assert.match(bad.error, /district 22\b/, 'and it is no fallback');
});

pyTest('a short answer is asked for again', () => {
  const r = run({ call: 'fetch_addresses', server: { 22: [STATES_MORE, COMPLETE] } });
  assert.equal(r.error, null);
  assert.equal(r.waits, 1);
  assert.equal(r.cached[22], r.minimum[22] + 100);
});

pyTest('a short list of stops does not replace the older complete copy', () => {
  const r = run({ call: 'fetch_stops', cache: { stops: OLD_COPY }, server: { stops: [HALF] } });
  assert.equal(r.error, null);
  assert.equal(r.total, 1050);
  assert.equal(r.unchanged.stops, true);
});
