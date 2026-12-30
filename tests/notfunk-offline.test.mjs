// The Notfunk-Meldebuch must work 100% offline, like the confirmation log:
// no runtime reference to any external host, a service worker precache that
// lists everything it loads, and a single-file bundle that builds and parses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { sharedDataBuilt } from './real-data.mjs';

const OE1EBG = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(OE1EBG, 'tools', 'notfunk');
const GENERATED = new Set(['notfunk-offline.html', 'precache.js', 'build-info.js']);

// The project's Python via uv (see confirm-offline.test.mjs), else python3.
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
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// (The shared modules are checked by confirm-offline.test.mjs.)
test('no external URLs in shipped notfunk sources', () => {
  const offenders = [];
  for (const p of walk(DIR)) {
    const name = p.slice(DIR.length + 1);
    if (GENERATED.has(name) || !/\.(js|html|webmanifest|svg|css)$/.test(name)) continue;
    for (const m of readFileSync(p, 'utf8').matchAll(/(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>)]*/gi)) {
      if (m[0] === 'http://www.w3.org/2000/svg') continue; // XML namespace, not a request
      offenders.push(`${name}: ${m[0]}`);
    }
  }
  assert.deepEqual(offenders, []);
});

function buildWith(sha) {
  runPython(join(OE1EBG, 'scripts', 'build_notfunk.py'), { GIT_SHA: sha });
  return {
    pre: readFileSync(join(DIR, 'precache.js'), 'utf8'),
    html: readFileSync(join(DIR, 'notfunk-offline.html'), 'utf8'),
  };
}

test('offline bundle builds into one self-contained, parseable file', () => {
  const { pre, html } = buildWith('dev');
  assert.ok(!/<script[^>]+src=/.test(html), 'no external scripts');
  assert.ok(!/<link[^>]+href="(?!data:)/.test(html), 'no external links');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const hasData = sharedDataBuilt();
  // theme, Bootstrap's JS (the location search is a collapse, #252),
  // Leaflet (the map, #108), load-failure fallback, (inlined data when
  // built), app bundle
  assert.equal(scripts.length, hasData ? 6 : 5);
  assert.ok(scripts.some(s => s.includes('Bootstrap v5.3.9 (https://getbootstrap.com/)')), 'Bootstrap JS inlined');
  assert.ok(scripts.some(s => s.includes('Leaflet 1.9.4')), 'Leaflet inlined');
  assert.ok(html.includes('.leaflet-control-layers-toggle{ background-image:none'), 'shared map CSS inlined');
  assert.match(html, /<details class="vendor-license"><summary>Lizenztext leaflet<\/summary><pre lang="en">BSD 2-Clause License/);
  assert.ok(scripts[0].includes('OE1EBG_THEME'), 'theme script inlined, first');
  assert.ok(html.includes('.dt-pop{'), 'tool CSS inlined');
  assert.ok(html.includes('.ac-pop{'), 'shared form CSS inlined');
  assert.ok(!/(vendor|shared)\//.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no reference to shared files left');
  const app = scripts[scripts.length - 1];
  assert.ok(!/^\s*(import|export)\b/m.test(app));
  assert.match(app, /NOTFUNK_STARTED = true/);
  assert.match(app, /self\.NOTFUNK_BUILD = \{"commit": "dev"/);
  for (const src of scripts) new vm.Script(src); // throws on syntax errors
  assert.ok(!html.includes('<!-- NOTFUNK-LICENSES -->'));
  // the PDF writer's embedded font (letters such as č, Ł, ő) with its licence
  assert.ok(app.includes('const PDF_ARIMO = {'), 'font module bundled');
  assert.match(html, /<details class="vendor-license"><summary>Lizenztext arimo<\/summary><pre lang="en">Copyright 2026 The Arimo Project Authors[\s\S]*SIL Open Font License/);
  if (hasData) {
    const stated = Number(/mit allen Daten, ~(\d+) MB/.exec(readFileSync(join(DIR, 'index.html'), 'utf8'))[1]);
    const actual = statSync(join(DIR, 'notfunk-offline.html')).size / 1e6;
    assert.ok(Math.abs(stated - actual) < 1, `index.html says ~${stated} MB, the file has ${actual.toFixed(1)} MB`);
  }
  // precache: the tool, the shared modules and styles it loads, the data
  for (const f of ['"./"', '"index.html"', '"js/app.js"', '"js/numbering.js"', '"manifest.webmanifest"', '"../shared/css/custom.css"', '"../shared/css/popover.css"', '"../shared/js/offline.js"',
    '"../shared/vendor/bootstrap/bootstrap.bundle.min.js"']) assert.ok(pre.includes(f), f);
  if (hasData) for (const f of ['callsigns-oe', 'repeaters-at', 'vienna-locations', 'austria-areas']) assert.ok(pre.includes(`"../shared/data/${f}.json"`), f);
  assert.ok(!pre.includes('"sw.js"') && !pre.includes('"notfunk-offline.html"'));
  const ctx = { self: {} };
  vm.runInNewContext(pre, ctx);
  for (const f of ctx.self.NOTFUNK_PRECACHE.files) {
    if (f !== './' && f !== 'build-info.js') assert.ok(existsSync(join(DIR, f)), f);
    assert.ok(!f.endsWith('.md'), f);
  }
  // every style and script the page loads, so a reload without a network has
  // its look and its panels (#236)
  const loaded = [...readFileSync(join(DIR, 'index.html'), 'utf8').matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m => m[1]);
  for (const f of ['bootstrap.min.css', 'bootstrap.bundle.min.js']) assert.ok(loaded.includes(`../shared/vendor/bootstrap/${f}`), f);
  for (const f of loaded) assert.ok(ctx.self.NOTFUNK_PRECACHE.files.includes(f), `precache: ${f}`);
});

test('commit is never part of the content hash', () => {
  try {
    assert.equal(buildWith('0123456789abcdef0123456789abcdef01234567').pre, buildWith('dev').pre);
  } finally {
    buildWith('dev');
  }
});

test('the service worker uses its own cache prefix', () => {
  const sw = readFileSync(join(DIR, 'sw.js'), 'utf8');
  assert.match(sw, /prefix: 'tools-notfunk', precache: 'NOTFUNK_PRECACHE'/);
  assert.match(sw, /importScripts\('\.\.\/shared\/js\/sw-core\.js'\)/);
});

// The map ("Karte", #108) works offline: no tile layers or image icons
// anywhere in Notfunk's code (Leaflet would request them); every marker is
// a CSS divIcon. The shared base map is checked by confirm-offline.test.mjs.
test('map: no tile layers, no image icons', () => {
  const bad = [];
  for (const p of walk(join(DIR, 'js'))) {
    const src = readFileSync(p, 'utf8').replace(/\/\/.*$/gm, '');
    if (/tileLayer|L\.icon\(|L\.Icon\b|imageOverlay/.test(src)) bad.push(p);
    for (const m of src.matchAll(/L\.marker\([^;]*/g)) if (!/icon/.test(m[0])) bad.push(`${p}: ${m[0].slice(0, 60)}`);
  }
  assert.deepEqual(bad, []);
});
