// scripts/data_cache.py: the saved downloads of the Vienna data (issue #365).
// A download that fails uses a saved copy up to 90 days old (the copy of
// 2026-10-10 until the end of 2027-02-07, issue #410), and the
// download time stays through pack, restore and repeated fallbacks. No
// network: urlopen, time.time and time.sleep are stubs, and every cache is a
// temporary directory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_REQUIRED } from './real-data.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// The helpers that each case (a Python snippet) can use. A case puts its
// results into `out`. SERVER holds the answers in their order, the last one
// repeated; an exception in it is raised by urlopen.
const PRELUDE = `
import contextlib, hashlib, io, json, os, sys, tarfile, time, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0, "scripts")
import data_cache as dc

TMP = Path(sys.argv[1])
NOW = 1_800_000_000.0
DAY = 86400
waits, requests, SERVER = [], [], []
time.time = lambda: NOW
time.sleep = waits.append
os.environ["DATA_FALLBACK_REPORT"] = str(TMP / "report.json")

def urlopen(req, timeout=None):
    a = SERVER[min(len(requests), len(SERVER) - 1)]
    requests.append(req.full_url)
    if isinstance(a, BaseException):
        raise a
    return io.BytesIO(json.dumps(a).encode())

urllib.request.urlopen = urlopen

def answer(n, matched=None):
    return {"numberMatched": n if matched is None else matched, "features": [{"i": i} for i in range(n)]}

def down():
    return urllib.error.HTTPError("https://data.wien.gv.at/", 500, "Internal Server Error", {}, None)

def seed(cache, name, ans, days, manifest=True):
    cache.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(ans).encode()
    (cache / name).write_bytes(raw)
    t = NOW - days * DAY
    if manifest:
        files = dc.read_manifest(cache)
        files[name] = {"downloaded": dc.iso(t), "sha256": hashlib.sha256(raw).hexdigest(), "url": "u", "what": "stops"}
        dc.write_manifest(cache, files)
    else:
        os.utime(cache / name, (t, t))
    return t

def fetch(cache, name="stops.json", minimum=10):
    return dc.cached_fetch(cache, name, "https://data.wien.gv.at/" + name, "stops",
                           check=lambda a: dc.require_complete(a, "stops", minimum), force_env="TEST_FORCE")

def report():
    p = TMP / "report.json"
    return json.loads(p.read_text()) if p.exists() else None

def tar_mtimes(tarball):
    with tarfile.open(tarball) as t:
        return {m.name: m.mtime for m in t}

out = {}
log = io.StringIO()
error = None
with contextlib.redirect_stdout(log):
    try:
        exec(sys.argv[2])
    except BaseException as e:
        error = f"{type(e).__name__}: {e}"
print(json.dumps({"out": out, "log": log.getvalue(), "error": error, "waits": len(waits), "requests": len(requests)}))
`;

// null without a Python that can run the module.
function run(snippet) {
  const dir = mkdtempSync(join(tmpdir(), 'data-cache-'));
  const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
  for (const k of ['TEST_FORCE', 'GITHUB_ACTIONS', 'VIENNA_MAP_FORCE_REFRESH', 'VIENNA_LOCATION_FORCE_REFRESH']) delete env[k];
  try {
    for (const [cmd, pre] of [['uv', ['run', '--no-project', 'python']], ['python3', []]]) {
      try {
        return JSON.parse(execFileSync(cmd, [...pre, '-c', PRELUDE, dir, snippet],
          { cwd: ROOT, env, stdio: 'pipe', encoding: 'utf8' }));
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
      }
    }
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const noPython = run('pass') === null;
const pyTest = (name, fn) => test(name, t => {
  if (noPython) {
    assert.ok(!DATA_REQUIRED, 'DATA_TESTS=require, but no Python');
    return t.skip('no Python');
  }
  return fn(t);
});

pyTest('forced refresh with all sources good: a fresh download, no fallback', () => {
  const r = run(`
os.environ["TEST_FORCE"] = "1"
c = TMP / "c"
seed(c, "stops.json", answer(20), 5)
SERVER[:] = [answer(30)]
a, t = fetch(c)
out.update(n=len(a["features"]), fresh=t == NOW, manifest=dc.read_manifest(c)["stops.json"]["downloaded"] == dc.iso(NOW), report=report())
`);
  assert.equal(r.error, null, r.log);
  assert.deepEqual(r.out, { n: 30, fresh: true, manifest: true, report: null });
});

for (const days of [89, 90, 91]) {
  pyTest(`a failed download with a saved copy ${days} days old`, () => {
    const r = run(`
os.environ["TEST_FORCE"] = "1"
c = TMP / "c"
t0 = seed(c, "stops.json", answer(20), ${days})
SERVER[:] = [down()]
a, t = fetch(c)
out.update(t=t == t0, report=report())
`);
    assert.equal(r.waits, 3, 'the download is retried');
    if (days <= 90) {
      assert.equal(r.error, null, r.log);
      assert.equal(r.out.t, true, 'the original download time');
      assert.match(r.log, new RegExp(`stops.*HTTP Error 500.*${days} days old \\(limit 90 days\\)`));
      assert.equal(r.out.report['c/stops.json'].age_days, days);
      assert.equal(r.out.report['c/stops.json'].limit, 'limit 90 days');
    } else {
      assert.match(r.error, /^SystemExit: stops\.json \(stops\): download failed \(HTTP Error 500.*\); saved copy is 91 days old, limit 90 days$/);
    }
  });
}

// Issue #410: one dated exception for the copy of 2026-10-10. A case sets
// the clock (NOW) and seeds a copy with its download time.
const atClock = (downloaded, clock) => `
NOW = dc.unix("${clock}")
os.environ["TEST_FORCE"] = "1"
c = TMP / "c"
seed(c, "stops.json", answer(20), (NOW - dc.unix("${downloaded}")) / DAY)
SERVER[:] = [down()]
a, t = fetch(c)
out.update(report=report(), notes=dc.notes(TMP / "report.json"))
`;

pyTest('the copy of 2026-10-10 is used until the end of 2027-02-07', () => {
  const r = run(atClock('2026-10-10T15:32:00Z', '2027-02-07T23:59:59Z'));
  assert.equal(r.error, null, r.log);
  const exception = 'exception of issue #410 for the copy of 2026-10-10: usable until the end of 2027-02-07 UTC';
  assert.ok(r.log.includes(`from 2026-10-10, 120 days old (${exception})`), r.log);
  assert.deepEqual(r.out.report['c/stops.json'], {
    what: 'stops', downloaded: '2026-10-10T15:32:00Z', age_days: 120, limit: exception,
  });
  assert.ok(r.out.notes.includes(`- stops (\`c/stops.json\`): saved copy from 2026-10-10, 120 days old (${exception})`), r.out.notes);
});

pyTest('the copy of 2026-10-10 stops the build from 2027-02-08', () => {
  const r = run(atClock('2026-10-10T15:32:00Z', '2027-02-08T00:00:00Z'));
  assert.match(r.error, /^SystemExit: stops\.json \(stops\): download failed \(HTTP Error 500.*\); saved copy is 120 days old, exception of issue #410 for the copy of 2026-10-10: usable until the end of 2027-02-07 UTC$/);
});

pyTest('a copy of another day keeps the limit of 90 days, also during the exception', () => {
  const r = run(atClock('2026-10-11T00:00:00Z', '2027-01-10T00:00:00Z'));
  assert.match(r.error, /saved copy is 91 days old, limit 90 days$/);
  const ok = run(atClock('2026-10-11T00:00:00Z', '2027-01-09T23:59:59Z'));
  assert.equal(ok.error, null, ok.log);
  assert.match(ok.log, /90 days old \(limit 90 days\)/);
});

pyTest('a failed download without a saved copy stops the build as before', () => {
  const r = run(`
SERVER[:] = [down()]
fetch(TMP / "c")
`);
  assert.match(r.error, /^HTTPError: HTTP Error 500/);
});

pyTest('incomplete answers never replace a good saved copy or its download time', () => {
  const r = run(`
os.environ["TEST_FORCE"] = "1"
c = TMP / "c"
t0 = seed(c, "stops.json", answer(20), 40)
before = ((c / "stops.json").read_bytes(), dc.read_manifest(c))
SERVER[:] = [answer(5), answer(20, matched=30), answer(3)]
a, t = fetch(c)
out.update(n=len(a["features"]), t=t == t0, unchanged=((c / "stops.json").read_bytes(), dc.read_manifest(c)) == before)
`);
  assert.equal(r.error, null, r.log);
  assert.equal(r.requests, 4);
  assert.deepEqual(r.out, { n: 20, t: true, unchanged: true });
});

pyTest('a saved copy whose SHA-256 differs from its manifest is not used', () => {
  const r = run(`
c = TMP / "c"
seed(c, "stops.json", answer(20), 40)
(c / "stops.json").write_text(json.dumps(answer(21)))
SERVER[:] = [down()]
fetch(c)
`);
  assert.match(r.log, /saved copy of stops\.json not used \(SHA-256/);
  assert.match(r.error, /^HTTPError/);
});

pyTest('the download time stays through fallback, pack, restore and a second fallback', () => {
  const r = run(`
os.environ["TEST_FORCE"] = "1"
root, root2 = TMP / "a", TMP / "b"
t0 = seed(root / "vienna-location", "stops.json", answer(20), 40)
seed(root / "vienna-map", "districts.json", answer(23), 10)
SERVER[:] = [down()]
fetch(root / "vienna-location")
first = report()["vienna-location/stops.json"]["downloaded"]
tarball = dc.pack(TMP / "out", root)
n = dc.restore(tarball, root2)
(TMP / "report.json").unlink()
a, t = fetch(root2 / "vienna-location")
second = report()["vienna-location/stops.json"]["downloaded"]
again = dc.pack(TMP / "out2", root2)
out.update(n=n, first=first, second=second, t=t == t0, iso=dc.iso(t0),
           mtime=tar_mtimes(again)["vienna-location/stops.json"] == int(t0),
           manifest=dc.read_manifest(root2 / "vienna-location")["stops.json"]["downloaded"])
`);
  assert.equal(r.error, null, r.log);
  assert.equal(r.out.n, 2);
  assert.equal(r.out.first, r.out.iso);
  assert.equal(r.out.second, r.out.iso);
  assert.equal(r.out.manifest, r.out.iso);
  assert.equal(r.out.t, true);
  assert.equal(r.out.mtime, true);
});

pyTest('a missing or damaged asset is not used and never fails the build', () => {
  const r = run(`
root = TMP / "a"
seed(root / "vienna-location", "stops.json", answer(20), 40)
tarball = dc.pack(TMP / "out", root)
sums = tarball.with_name(tarball.name + ".sha256")
target = TMP / "b"
results = {"no tarball": dc.restore(TMP / "none.tar.gz", target)}
good = sums.read_text()
sums.unlink()
results["no checksum"] = dc.restore(tarball, target)
sums.write_text("0" * 64 + "  " + tarball.name + "\\n")
results["wrong checksum"] = dc.restore(tarball, target)
out.update(results=results, written=sorted(str(p.relative_to(TMP)) for p in TMP.rglob("*") if "b" == p.relative_to(TMP).parts[0]))
`);
  assert.equal(r.error, null, r.log);
  assert.deepEqual(r.out.results, { 'no tarball': 0, 'no checksum': 0, 'wrong checksum': 0 });
  assert.deepEqual(r.out.written, []);
  assert.equal(r.log.match(/WARNING: saved downloads not used/g).length, 3);
});

pyTest('restore skips a member with a wrong SHA-256, other paths and an older copy', () => {
  const r = run(`
def member(t, name, data, kind=tarfile.REGTYPE):
    info = tarfile.TarInfo(name)
    info.size, info.type = len(data), kind
    if kind == tarfile.SYMTYPE:
        info.size, info.linkname = 0, "/etc/passwd"
    t.addfile(info, io.BytesIO(data) if kind == tarfile.REGTYPE else None)

good, bad = json.dumps(answer(20)).encode(), json.dumps(answer(21)).encode()
sha = lambda b: hashlib.sha256(b).hexdigest()
manifest = {"schema": 1, "files": {
    "gip-names.json": {"downloaded": dc.iso(NOW - 5 * DAY), "sha256": sha(good)},
    "stops.json": {"downloaded": dc.iso(NOW - 5 * DAY), "sha256": sha(good)},
    "old.json": {"downloaded": dc.iso(NOW - 50 * DAY), "sha256": sha(good)},
    "link.json": {"downloaded": dc.iso(NOW - 5 * DAY), "sha256": sha(b"")}}}
tarball = TMP / "in" / dc.ASSET
tarball.parent.mkdir()
with tarfile.open(tarball, "w:gz") as t:
    member(t, "vienna-location/manifest.json", json.dumps(manifest).encode())
    member(t, "vienna-location/gip-names.json", good)
    member(t, "vienna-location/stops.json", bad)
    member(t, "vienna-location/old.json", good)
    member(t, "vienna-location/../evil.json", good)
    member(t, "../evil.json", good)
    member(t, "vienna-location/link.json", b"", tarfile.SYMTYPE)
tarball.with_name(dc.ASSET + ".sha256").write_text(sha(tarball.read_bytes()) + "  " + dc.ASSET + "\\n")
root = TMP / "r"
seed(root / "vienna-location", "old.json", answer(25), 10)
n = dc.restore(tarball, root)
loc = root / "vienna-location"
out.update(n=n, files=sorted(p.name for p in loc.iterdir()), evil=any(TMP.rglob("evil.json")),
           old=len(json.loads((loc / "old.json").read_text())["features"]),
           entries=sorted(dc.read_manifest(loc)))
`);
  assert.equal(r.error, null, r.log);
  assert.deepEqual(r.out, {
    n: 1, files: ['gip-names.json', 'manifest.json', 'old.json'], evil: false, old: 25,
    entries: ['gip-names.json', 'old.json'],
  });
  assert.match(r.log, /saved vienna-location\/stops\.json not used/);
  assert.match(r.log, /member '\.\.\/evil\.json' not used/);
  assert.match(r.log, /member 'vienna-location\/link\.json' not used/);
});

pyTest('a cached file from before the manifest counts from its modification time', () => {
  const r = run(`
os.environ["TEST_FORCE"] = "1"
root = TMP / "a"
t0 = seed(root / "vienna-location", "stops.json", answer(20), 40, manifest=False)
SERVER[:] = [down()]
a, t = fetch(root / "vienna-location")
tarball = dc.pack(TMP / "out", root)
with tarfile.open(tarball) as tf:
    m = json.load(tf.extractfile("vienna-location/manifest.json"))["files"]["stops.json"]
out.update(t=t == t0, packed=m["downloaded"] == dc.iso(t0), mtime=tar_mtimes(tarball)["vienna-location/stops.json"] == int(t0))
`);
  assert.equal(r.error, null, r.log);
  assert.deepEqual(r.out, { t: true, packed: true, mtime: true });
  assert.match(r.log, /packed vienna-location\/stops\.json: downloaded .*, 40 days old/);
});

pyTest('pack without downloads stops with a message', () => {
  const r = run('dc.pack(TMP / "out", TMP / "empty")');
  assert.match(r.error, /^SystemExit: nothing to pack/);
});

pyTest('district borders: a failed request is retried, and 22 districts are refused', () => {
  const r = run(`
import build_map_data as m
m.CACHE_DIR = TMP / "map"
SERVER[:] = [down(), answer(23)]
out["retried"] = len(m.fetch_districts()[0])
out["waits"] = len(waits)
m.CACHE_DIR = TMP / "map2"
requests.clear()
SERVER[:] = [answer(22)]
m.fetch_districts()
`);
  assert.equal(r.out.retried, 23);
  assert.equal(r.out.waits, 1);
  assert.equal(r.requests, 4, 'four attempts for the short answer');
  assert.match(r.error, /^ValueError: district borders: incomplete answer, 22 features, expected at least 23/);
});

pyTest('notes name each saved copy with its age, and the attribution', () => {
  const r = run(`
p = TMP / "fallbacks.json"
p.write_text(json.dumps({"vienna-location/addresses-22.json": {"what": "addresses, district 22", "downloaded": "2026-11-30T04:20:00Z", "age_days": 28}}))
os.environ["GITHUB_ACTIONS"] = "true"
err = io.StringIO()
with contextlib.redirect_stderr(err):
    out["notes"] = dc.notes(p, attribution=True)
out["annotations"] = err.getvalue()
out["empty"] = dc.notes(TMP / "missing.json")
out["attribution_only"] = dc.notes(None, attribution=True)
`);
  assert.equal(r.error, null, r.log);
  assert.match(r.out.notes, /### Data from saved copies/);
  assert.match(r.out.notes, /- addresses, district 22 \(`vienna-location\/addresses-22\.json`\): saved copy from 2026-11-30, 28 days old/);
  assert.match(r.out.notes, /Datenquelle: Stadt Wien – data\.wien\.gv\.at/);
  assert.match(r.out.notes, /CC BY 4\.0/);
  assert.equal(r.out.annotations, '::warning title=Saved data::addresses, district 22 (`vienna-location/addresses-22.json`): saved copy from 2026-11-30, 28 days old\n');
  assert.equal(r.out.empty, '');
  assert.doesNotMatch(r.out.attribution_only, /Data from saved copies/);
});
