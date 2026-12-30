// The confirmation log must work 100% offline: no runtime reference to any
// external host, and the single-file bundle must build and parse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { sharedDataBuilt } from './real-data.mjs';
import { commitUrl, versionItems, releaseText, repoUrl, repoLink, REPO_URL } from '../tools/shared/js/sources.js';

const OE1EBG = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(OE1EBG, 'tools', 'confirm');
// tools/shared/ modules (location lookup, Maidenhead, geo), shipped with the tool.
const SHARED_JS = join(OE1EBG, 'tools', 'shared', 'js');
const GENERATED = new Set(['confirm-offline.html', 'precache.js', 'build-info.js']);
// Dataset/licence links and map links: <a href> targets only, never fetched.
const LINK_ONLY = '../shared/js/sources.js';
const XML_NAMESPACES = new Set(['http://www.w3.org/2000/svg', 'http://www.opengis.net/kml/2.2']);

// The project's Python (oe1ebg/.python-version via uv; the stdlib-only build
// scripts need a current one, a bare `python3` may be an old system Python,
// e.g. 3.9 on macOS). Falls back to `python3` only when uv isn't installed.
function runPython(script, env = {}) {
  const opts = { stdio: 'pipe', env: { ...process.env, ...env } };
  try {
    execFileSync('uv', ['run', '--no-project', 'python', script], { ...opts, cwd: OE1EBG });
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    execFileSync('python3', [script], opts);
  }
}

function walk(d) {
  return readdirSync(d).flatMap(n => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? (n === 'data' ? [] : walk(p)) : [p];
  });
}

test('no external URLs in shipped confirm sources', () => {
  const offenders = [];
  for (const p of [...walk(DIR), ...walk(SHARED_JS)]) {
    const name = p.startsWith(DIR) ? p.slice(DIR.length + 1) : `../shared/js/${p.slice(SHARED_JS.length + 1)}`;
    // vendor/: unmodified third-party code (Leaflet); its URLs are in
    // comments/licence text only — see the no-tiles/no-icons test below.
    if (GENERATED.has(name) || name === LINK_ONLY || name.startsWith('vendor/') || !/\.(js|html|webmanifest|svg|css)$/.test(name)) continue;
    const src = readFileSync(p, 'utf8');
    for (const m of src.matchAll(/(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>)]*/gi)) {
      // XML namespaces (SVG, the KML export) are identifiers, not requests.
      if (XML_NAMESPACES.has(m[0])) continue;
      offenders.push(`${name}: ${m[0]}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('map: no tile layers, no image icons (Leaflet would request them)', () => {
  const bad = [];
  for (const p of [...walk(join(DIR, 'js')), ...walk(SHARED_JS)]) {
    const src = readFileSync(p, 'utf8').replace(/\/\/.*$/gm, '');
    if (/tileLayer|L\.icon\(|L\.Icon\b|imageOverlay/.test(src)) bad.push(p);
    // every Leaflet marker must use a CSS divIcon
    for (const m of src.matchAll(/L\.marker\([^;]*/g)) if (!/icon/.test(m[0])) bad.push(`${p}: ${m[0].slice(0, 60)}`);
  }
  assert.deepEqual(bad, []);
  // the map styles are shared with Notfunk (../shared/css/custom.css)
  assert.match(readFileSync(join(SHARED_JS, '..', 'css', 'custom.css'), 'utf8'), /\.leaflet-control-layers-toggle\{ background-image:none/);
});

test('the link-only module really only provides links', () => {
  const src = readFileSync(join(SHARED_JS, 'sources.js'), 'utf8');
  const code = src.replace(/\/\/.*$/gm, ''); // comments may mention "fetched"
  assert.ok(!/\bfetch\s*\(|\bimport\s*\(|XMLHttpRequest|importScripts|sendBeacon|\bsrc\s*:/.test(code), 'no request APIs');
  assert.match(src, /href: url/);
});

test('offline bundle builds into one self-contained, parseable file', () => {
  runPython(join(OE1EBG, 'scripts', 'build_confirm.py'), { GIT_SHA: 'dev' });
  const html = readFileSync(join(DIR, 'confirm-offline.html'), 'utf8');
  assert.ok(!/<script[^>]+src=/.test(html), 'no external scripts');
  assert.ok(!/<link[^>]+href="(?!data:)/.test(html), 'no external links');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  // the inlined tools/shared/data/ files, when they have been built
  const hasData = sharedDataBuilt();
  // theme, Bootstrap's JS (dropdowns, collapse; #252), Leaflet, load-failure
  // fallback, (inlined data when built), app bundle
  assert.equal(scripts.length, hasData ? 6 : 5);
  assert.ok(scripts.some(s => s.includes('Bootstrap v5.3.9 (https://getbootstrap.com/)')), 'Bootstrap JS inlined');
  assert.ok(scripts.some(s => s.includes('Leaflet 1.9.4')), 'Leaflet inlined');
  assert.ok(scripts[0].includes('OE1EBG_THEME'), 'theme script inlined, first');
  assert.ok(html.includes('.leaflet-control-layers-toggle{ background-image:none'), 'tool CSS inlined');
  assert.ok(!/(vendor|shared)\//.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no reference to vendor files left');
  const app = scripts[scripts.length - 1];
  assert.ok(!/^\s*(import|export)\b/m.test(app));
  assert.match(app, /CONFIRM_STARTED = true/);
  for (const src of scripts) new vm.Script(src); // throws on syntax errors
  if (hasData) assert.ok(scripts.some(s => /^\s*globalThis\.OE1EBG_DATA = \{/.test(s)), 'data inlined');
  // the licence of the inlined third-party code travels with the file
  assert.match(html, /<details class="vendor-license"><summary>Lizenztext leaflet<\/summary><pre lang="en">BSD 2-Clause License[\s\S]*Redistribution and use/);
  // the vendored Bootstrap CSS (pilot, #230) and its theme layer, inlined with their licence
  assert.ok(html.includes('Bootstrap  v5.3.9'), 'Bootstrap CSS inlined');
  assert.ok(html.includes('The OE1EBG theme layer for the vendored Bootstrap'), 'bootstrap-theme.css inlined');
  assert.ok(html.includes('The look of the completion lists of popover()'), 'popover.css inlined');
  assert.ok(!html.includes('bootstrap.min.css.map'), 'no source map reference');
  assert.match(html, /<details class="vendor-license"><summary>Lizenztext bootstrap<\/summary><pre lang="en">The MIT License/);
  assert.ok(!html.includes('<!-- CONFIRM-LICENSES -->'));
  // the PDF writer's embedded font (letters such as č, Ł, ő) with its licence
  assert.ok(app.includes('const PDF_ARIMO = {'), 'font module bundled');
  assert.match(html, /<details class="vendor-license"><summary>Lizenztext arimo<\/summary><pre lang="en">Copyright 2026 The Arimo Project Authors[\s\S]*SIL Open Font License/);
  // the size stated next to the download link matches the real file
  if (hasData) {
    const stated = Number(/mit allen Daten, ~(\d+) MB/.exec(readFileSync(join(DIR, 'index.html'), 'utf8'))[1]);
    const actual = statSync(join(DIR, 'confirm-offline.html')).size / 1e6;
    assert.ok(Math.abs(stated - actual) < 1, `index.html says ~${stated} MB, the file has ${actual.toFixed(1)} MB`);
  }
  assert.ok(existsSync(join(DIR, 'precache.js')));
  const pre = readFileSync(join(DIR, 'precache.js'), 'utf8');
  assert.match(pre, /version: "[0-9a-f]{12}"/);
  for (const f of ['"./"', '"index.html"', '"js/app.js"', '"manifest.webmanifest"']) assert.ok(pre.includes(f), f);
  assert.ok(!pre.includes('"sw.js"'));
  // tools/shared/ files the tool loads are precached via ../shared/ URLs,
  // and every entry exists (cache.addAll() fails the install otherwise)
  if (hasData) for (const f of ['callsigns-oe', 'repeaters-at', 'vienna-locations', 'austria-areas', 'vienna-map']) assert.ok(pre.includes(`"../shared/data/${f}.json"`), f);
  for (const f of ['"../shared/js/maidenhead.js"', '"../shared/js/location/index.js"', '"../shared/vendor/leaflet/leaflet.js"',
    '"../shared/vendor/bootstrap/bootstrap.min.css"', '"../shared/vendor/bootstrap/bootstrap.bundle.min.js"',
    '"../shared/css/bootstrap-theme.css"', '"../shared/css/popover.css"']) assert.ok(pre.includes(f), f);
  const ctx = { self: {} };
  vm.runInNewContext(pre, ctx);
  for (const f of ctx.self.CONFIRM_PRECACHE.files) {
    if (f !== './' && f !== 'build-info.js') assert.ok(existsSync(join(DIR, f)), f);
    assert.ok(!f.endsWith('.md'), f);
  }
  assert.ok(!pre.includes('"confirm-offline.html"'), 'bundle is a download, not precached');
});

function buildWith(sha, release = '') {
  runPython(join(OE1EBG, 'scripts', 'build_confirm.py'), { GIT_SHA: sha, TOOLS_VERSION: release });
  return {
    pre: readFileSync(join(DIR, 'precache.js'), 'utf8'),
    info: readFileSync(join(DIR, 'build-info.js'), 'utf8'),
    html: readFileSync(join(DIR, 'confirm-offline.html'), 'utf8'),
  };
}

function buildInfo(src) {
  const ctx = { self: {} };
  vm.runInNewContext(src, ctx);
  return JSON.parse(JSON.stringify(ctx.self.CONFIRM_BUILD)); // plain object of this realm
}

test('commit: shown via build-info.js, never part of the content hash', () => {
  const full = '0123456789abcdef0123456789abcdef01234567';
  const a = buildWith(full);
  const b = buildWith('dev');
  try {
    // precache.js (byte-compared by the browser for SW updates) is identical,
    // so a new commit alone never offers an "Update".
    assert.equal(a.pre, b.pre);
    assert.ok(!a.pre.includes('0123456'), 'commit not in precache.js');
    assert.ok(a.pre.includes('"build-info.js"'), 'build-info.js is precached');
    const version = /version: "([0-9a-f]{12})"/.exec(a.pre)[1];
    assert.deepEqual(buildInfo(a.info), { commit: '0123456', version, release: null });
    assert.deepEqual(buildInfo(b.info), { commit: 'dev', version, release: null });
    // the offline file carries the same build info, inlined
    assert.ok(a.html.includes(`self.CONFIRM_BUILD = {"commit": "0123456", "version": "${version}", "release": null};`));
    assert.ok(!a.html.includes('src="build-info.js"'), 'no reference to build-info.js left in the bundle');
    assert.equal(buildInfo(buildWith('not a sha; rm -rf').info).commit, 'dev');
    assert.equal(buildInfo(buildWith('ABCDEF1').info).commit, 'abcdef1');
    // a build of a version tag names the release, in both; never in precache.js
    const r = buildWith(full, 'v0.7.0');
    assert.equal(r.pre, b.pre);
    assert.deepEqual(buildInfo(r.info), { commit: '0123456', version, release: 'v0.7.0' });
    assert.ok(r.html.includes(`"release": "v0.7.0"`));
    // anything but a version tag (git describe between tags, previews) is no release
    for (const v of ['v0.6.0-9-g0123456', 'v0.7.0-dirty', 'main', 'pr-123', 'dev']) assert.equal(buildInfo(buildWith(full, v).info).release, null, v);
    assert.equal(buildInfo(buildWith(full, 'v0.7.0-rc.1').info).release, 'v0.7.0-rc.1');
  } finally {
    buildWith('dev');
  }
});

test('commit link only for real SHAs, built in the link-only module', () => {
  assert.equal(commitUrl('abc1234'), `${REPO_URL}/commit/abc1234`);
  assert.match(REPO_URL, /^https:\/\/github\.com\/oe1ebg\/tools$/);
  for (const s of ['dev', '', null, undefined, 'abc12', 'xyz1234', 'abc1234/../x']) assert.equal(commitUrl(s), null, String(s));
  // no link (and no DOM needed) for dev builds
  assert.deepEqual(versionItems(undefined, undefined), ['commit ', 'dev', ' · data dev']);
  assert.deepEqual(versionItems({ commit: 'dev', version: '111111111111' }, '1a2b3c4d5e6f'), ['commit ', 'dev', ' · data 1a2b3c4d5e6f']);
  assert.deepEqual(versionItems({ commit: 'dev', version: '111111111111' }), ['commit ', 'dev', ' · data 111111111111']);
});

test('footer: the release first, only in a build of a version tag', () => {
  assert.deepEqual(versionItems({ commit: 'dev', version: '111111111111', release: 'v0.7.0' }), ['v0.7.0 · ', 'commit ', 'dev', ' · data 111111111111']);
  assert.deepEqual(versionItems({ commit: 'dev', version: '111111111111', release: null }), ['commit ', 'dev', ' · data 111111111111']);
  for (const v of ['v0.7.0', 'v1.12.3', 'v0.7.0-rc.1']) assert.equal(releaseText(v), `${v} · `, v);
  for (const v of [null, undefined, '', 'main', 'pr-123', 'dev', '0.7.0', 'v0.7', 'v0.7.0 <b>', 'v0.7.0-RC1']) assert.equal(releaseText(v), '', String(v));
});

test('source link: the repository or a tool folder on main, opened in a new tab', () => {
  assert.equal(repoUrl(), REPO_URL);
  assert.equal(repoUrl('tools/confirm'), `${REPO_URL}/tree/main/tools/confirm`);
  for (const p of ['../x', 'tools/../x', '/tools', 'tools/x?y', 'a b', 'https://x.y']) assert.equal(repoUrl(p), null, p);
  // minimal DOM for el(): records attributes and text
  const node = () => ({ attrs: {}, text: [], setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.text.push(...c); } });
  const { document: doc, Node: N } = globalThis;
  globalThis.document = { createElement: tag => Object.assign(node(), { tag }) };
  globalThis.Node = class {};
  try {
    const a = repoLink('Quellcode', 'tools/notfunk');
    assert.equal(a.tag, 'a');
    assert.deepEqual(a.attrs, { href: `${REPO_URL}/tree/main/tools/notfunk`, target: '_blank', rel: 'noopener' });
    assert.deepEqual(a.text, ['Quellcode']);
    assert.equal(repoLink('Quellcode', '../evil').attrs.href, REPO_URL);
  } finally {
    globalThis.document = doc;
    globalThis.Node = N;
  }
});
