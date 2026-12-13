// The vendored Bootstrap (UI base of all tools): pinned, unmodified, fully
// offline. Pages load it only from tools/shared/vendor/bootstrap/ by a
// relative URL, and the vendored CSS fetches nothing (every url() is data:).
// Rules: AGENTS.md ("Bootstrap first, fully vendored"),
// tools/shared/README.md ("Theme and CSS").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools');
const VENDOR = join(TOOLS, 'shared', 'vendor', 'bootstrap');
const BOOTSTRAP = join(VENDOR, 'bootstrap.min.css');
const BUNDLE = join(VENDOR, 'bootstrap.bundle.min.js');
const THEME = join(TOOLS, 'shared', 'css', 'bootstrap-theme.css');
const TOOLS_CSS = join(TOOLS, 'shared', 'css', 'tools.css');
const SCRIPTS = join(TOOLS, '..', 'scripts');
const SOURCES = join(TOOLS, 'shared', 'js', 'sources.js');
const read = p => readFileSync(p, 'utf8');

// the tracked sources only (generated bundles such as adif-editor.html
// carry the licence links of the files they inline)
const tracked = () => execFileSync('git', ['ls-files', '-z', '--', '.'], { cwd: TOOLS, encoding: 'utf8' })
  .split('\0').filter(Boolean).map(f => join(TOOLS, f));

test('the vendored Bootstrap is the pinned 5.3.9 build with its MIT licence, no source map', () => {
  assert.match(read(BOOTSTRAP), /^@charset "UTF-8";\/\*!\n \* Bootstrap {2}v5\.3\.9 /);
  assert.match(read(join(VENDOR, 'LICENSE')), /^The MIT License/);
  for (const f of readdirSync(VENDOR)) {
    assert.ok(['LICENSE', 'bootstrap.min.css', 'bootstrap.bundle.min.js'].includes(f), `unexpected ${f}`);
    if (f === 'LICENSE') continue;
    const src = read(join(VENDOR, f));
    assert.ok(!src.includes('sourceMappingURL'), `${f}: source map comment`);
    assert.match(src, /Bootstrap {1,2}v5\.3\.9 /, `${f}: version`);
  }
});

test('the vendored JS bundle (with Popper) is 5.3.9, its source-map comment removed', () => {
  const js = read(BUNDLE);
  assert.ok(js.startsWith('/*!\n  * Bootstrap v5.3.9 (https://getbootstrap.com/)'), 'header');
  assert.ok(js.endsWith('\n') && !js.includes('sourceMappingURL'));
});

// The single-file bundles and the service-worker precache take every file
// a tool's VENDOR block names (scripts/single_file.py, offline_tool.py):
// the JS bundle goes in as a classic script, the same way as Leaflet, once
// a tool adds it to its block.
test('a VENDOR-block ref to the JS bundle is inlined as a classic script and collected for the precache', () => {
  const py = [
    'import json, sys',
    `sys.path.insert(0, ${JSON.stringify(SCRIPTS)})`,
    'from pathlib import Path',
    'from single_file import inline_vendor, vendor_refs',
    'block = \'<script src="../shared/vendor/bootstrap/bootstrap.bundle.min.js"></script>\'',
    `base = Path(${JSON.stringify(join(TOOLS, 'confirm'))})`,
    'print(json.dumps({"html": inline_vendor(block, base), "refs": [str((base / r).resolve()) for r in vendor_refs(block)]}))',
  ].join('\n');
  const out = JSON.parse(execFileSync('python3', ['-I', '-c', py], { encoding: 'utf8', maxBuffer: 1 << 24 }));
  assert.match(out.html, /^<script>\n/);
  assert.ok(!/src=|type=/.test(out.html.slice(0, 20)));
  assert.ok(out.html.includes(read(BUNDLE).trim()), 'the file text, unchanged');
  assert.deepEqual(out.refs, [BUNDLE]);
});

test('the vendored CSS fetches nothing: every url() is a data: URL, no @import', () => {
  for (const p of [BOOTSTRAP, THEME]) {
    const css = read(p);
    assert.ok(!/@import/.test(css), p);
    for (const [, u] of css.matchAll(/url\(\s*["']?([^"')]*)/g)) assert.match(u, /^data:/, `${p}: url(${u.slice(0, 40)})`);
  }
});

test('pages load Bootstrap only from the vendored copy, by a relative URL', () => {
  const pages = readdirSync(TOOLS).filter(d => d !== 'shared' && existsSync(join(TOOLS, d, 'index.html')));
  for (const d of pages) {
    const html = read(join(TOOLS, d, 'index.html'));
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]*bootstrap[^"]*)"/gi)) {
      assert.match(url, /^\.\.\/shared\/(vendor\/bootstrap\/bootstrap\.(min\.css|bundle\.min\.js)|css\/bootstrap-theme\.css)$/, `${d}/index.html: ${url}`);
    }
  }
});

test('no tool source names a remote Bootstrap, Bootstrap Icons, CDN or web font', () => {
  const remote = /https?:\/\/[^\s"'`)]*(bootstrap|jsdelivr|unpkg|cdnjs|fonts\.googleapis|fonts\.gstatic)[^\s"'`)]*/gi;
  for (const p of tracked()) {
    if (!['.html', '.css', '.js', '.mjs', '.webmanifest'].includes(extname(p)) || p.startsWith(VENDOR)) continue;
    for (const [url] of read(p).matchAll(remote)) {
      // a link the user opens (licence, project page) in the sources list
      const link = p === SOURCES && /^https:\/\/(github\.com\/twbs\/bootstrap\/|getbootstrap\.com\/)/.test(url);
      assert.ok(link, `${p}: ${url}`);
    }
  }
});

test('the theme layer takes its colours from the tools.css tokens', () => {
  const css = read(THEME).replace(/\/\*[\s\S]*?\*\//g, '');
  // rgba(var(--bs-…-rgb), a) composes a Bootstrap triplet, no literal
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\((?!var\()|hsla?\(/i.test(css), 'no literal colours');
});

// ---------- colour modes: the OE1EBG blue as Bootstrap's primary ----------

// The tools.css tokens of one mode (the dark block overrides the light one).
function tokens(mode) {
  const css = read(TOOLS_CSS).replace(/\/\*[\s\S]*?\*\//g, '');
  const block = sel => {
    const i = css.indexOf(`${sel}{`);
    assert.ok(i >= 0, sel);
    return Object.fromEntries([...css.slice(i, css.indexOf('}', i)).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  };
  return { ...block(':root'), ...(mode === 'dark' ? block(':root[data-theme="dark"]') : {}) };
}
// [r, g, b, a] (0-255, alpha 0-1) of #rgb(a) / #rrggbb(aa) / hsla()
function rgba(v) {
  let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
  if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).concat(m[2] ? parseInt(m[2], 16) / 255 : 1);
  m = /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*(?:,\s*([\d.]+))?\s*\)$/.exec(v);
  assert.ok(m, `colour ${v}`);
  const [h, s, l] = [+m[1], +m[2] / 100, +m[3] / 100];
  const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4), m[4] === undefined ? 1 : +m[4]];
}
// a translucent colour over an opaque one
const over = (fg, bg) => fg.slice(0, 3).map((c, i) => c * fg[3] + bg[i] * (1 - fg[3])).concat(1);
const lum = c => c.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
  .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('--bs-primary-rgb is --accent of tools.css in both modes', () => {
  const rgb = /--bs-primary-rgb:\s*([\d\s,]+);/.exec(read(THEME))[1].split(',').map(Number);
  for (const mode of ['light', 'dark']) assert.deepEqual(rgba(tokens(mode)['--accent']), [...rgb, 1], mode);
});

test('the primary tokens keep WCAG AA contrast in both modes (SC 1.4.3, 1.4.11)', () => {
  for (const mode of ['light', 'dark']) {
    const t = tokens(mode);
    const bg = rgba(t['--bg']);
    const raised = over(rgba(t['--bg-raised']), bg);
    const accent = over(rgba(t['--accent']), bg);
    const text = rgba(t['--accent-text']);
    assert.ok(ratio(over(rgba(t['--accent-contrast']), accent), accent) >= 4.5, `${mode}: text on --accent`);
    assert.ok(ratio(over(text, bg), bg) >= 4.5, `${mode}: --accent-text on --bg`);
    assert.ok(ratio(over(text, raised), raised) >= 4.5, `${mode}: --accent-text on --bg-raised`);
    assert.ok(ratio(over(text, over(rgba(t['--accent-soft']), bg)), over(rgba(t['--accent-soft']), bg)) >= 4.5, `${mode}: --accent-text on --accent-soft`);
    assert.ok(ratio(accent, bg) >= 3, `${mode}: --accent against --bg`);
  }
});

// ---------- the legacy sheets: each rule marked with the tools that need it ----------

// tools.css and forms.css keep only what tools not migrated yet need. Every
// rule sits under a /* needed by: tool, … */ mark that names tools which
// load the sheet (or "manuals" for tools.css, scripts/build_site.py), so a
// migration can drop its name and the last one can delete the files.
test('every rule left in tools.css and forms.css is marked with tools that load it', () => {
  const pages = readdirSync(TOOLS).filter(d => existsSync(join(TOOLS, d, 'index.html')));
  for (const [name, extra] of [['tools.css', ['manuals']], ['forms.css', []]]) {
    const css = read(join(TOOLS, 'shared', 'css', name));
    const loaders = pages.filter(d => read(join(TOOLS, d, 'index.html')).includes(`href="../shared/css/${name}"`));
    const parts = css.split(/\/\*\s*needed by:/);
    assert.ok(parts.length > 1, `${name}: no marks`);
    assert.ok(!/\{/.test(parts[0].replace(/\/\*[\s\S]*?\*\//g, '')), `${name}: a rule before the first mark`);
    for (const part of parts.slice(1)) {
      const names = /^([\s\w,-]*)/.exec(part)[1].split(',').map(n => n.trim()).filter(Boolean);
      assert.ok(names.length, `${name}: an empty mark`);
      for (const n of names) assert.ok(loaders.includes(n) || extra.includes(n), `${name}: "${n}" does not load it`);
    }
  }
});
