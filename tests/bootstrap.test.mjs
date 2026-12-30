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
const THEME = join(TOOLS, 'shared', 'css', 'bootstrap-theme.css');
const TOKENS_CSS = join(TOOLS, 'shared', 'css', 'tokens.css');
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

test('the theme layer takes its colours from the tokens.css tokens', () => {
  const css = read(THEME).replace(/\/\*[\s\S]*?\*\//g, '');
  // rgba(var(--bs-…-rgb), a) composes a Bootstrap triplet, no literal
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\((?!var\()|hsla?\(/i.test(css), 'no literal colours');
});

// ---------- colour modes: the OE1EBG blue as Bootstrap's primary ----------

// The tokens.css tokens of one mode (the dark block overrides the light one).
function tokens(mode) {
  const css = read(TOKENS_CSS).replace(/\/\*[\s\S]*?\*\//g, '');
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

test('--bs-primary-rgb is --accent of tokens.css in both modes', () => {
  assert.match(read(THEME), /--bs-primary-rgb:var\(--accent-rgb\);/);
  for (const mode of ['light', 'dark']) {
    const t = tokens(mode);
    assert.deepEqual(rgba(t['--accent']), [...t['--accent-rgb'].split(',').map(Number), 1], mode);
  }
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

// The suggestions of Confirm, Notfunk, Netlog and SOTA Alerts (popover.css, .ac-pop): the
// focused one has the theme's 2 px ring, also with forced colours, where the tint goes away.
test('the focused suggestion has the focus ring, also in forced colours (SC 2.4.7, 1.4.11)', () => {
  const css = read(join(TOOLS, 'shared', 'css', 'popover.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  for (const r of rules.filter(r => /\.ac-item:focus\b/.test(r.sel))) assert.ok(!/outline\s*:\s*none/.test(r.body), `${r.sel} hides the ring`);
  assert.ok(rules.some(r => /\.ac-item:focus-visible/.test(r.sel) && /outline\s*:\s*2px solid var\(--accent\)/.test(r.body)), 'the ring on :focus-visible');
  const forced = /@media\s*\(forced-colors:\s*active\)\s*\{([^{}]*\{[^{}]*\}\s*)*\}/g;
  assert.ok([...css.matchAll(forced)].some(m => /\.ac-item:focus-visible\s*\{[^}]*outline\s*:\s*2px solid Highlight/.test(m[0])), 'a ring in forced colours');
  for (const mode of ['light', 'dark']) {
    const t = tokens(mode);
    const bg = rgba(t['--bg']);
    const soft = over(rgba(t['--accent-soft']), bg);
    assert.ok(ratio(over(rgba(t['--accent']), soft), soft) >= 3, `${mode}: the ring against the tint`);
  }
});

// The banners' kinds (alertState() in dom.js) are the status tokens: their
// text on their soft fill, over the page (banners are not in cards).
test('the alert variants map to the status tokens and keep AA contrast (SC 1.4.3)', () => {
  const css = read(THEME);
  for (const [variant, token, text] of [['success', 'ok', 'text'], ['warning', 'warn', 'warn'], ['danger', 'err', 'err']]) {
    assert.match(css, new RegExp(`--bs-${variant}-text-emphasis:var\\(--${text}\\);`), variant);
    assert.match(css, new RegExp(`--bs-${variant}-bg-subtle:var\\(--${token}-soft\\);`), variant);
    assert.match(css, new RegExp(`--bs-${variant}-border-subtle:var\\(--${token}\\);`), variant);
    for (const mode of ['light', 'dark']) {
      const t = tokens(mode);
      const fill = over(rgba(t[`--${token}-soft`]), rgba(t['--bg']));
      assert.ok(ratio(over(rgba(t[`--${text}`]), fill), fill) >= 4.5, `${mode}: --${text} on --${token}-soft`);
    }
  }
});

// The banners of the migrated tools are Bootstrap alerts with their roles
// (null: no role, the text is there from the start); their views use
// Bootstrap's cards, button group and grid, not the old custom classes.
const MIGRATED = {
  confirm: {
    old: ['grid-form', 'tpl-preview'],
    roles: { banner: 'alert', 'old-install': 'status', 'import-msg': 'status', 'lock-banner': 'status', 'export-msg': 'status' },
  },
  notfunk: {
    old: ['toolbar', 'spacer', 'primary'],
    roles: { banner: 'alert', 'old-install': 'status', 'import-msg': 'status', 'lock-banner': 'status', 'draft-banner': null, 'warn-bar': 'alert', 'discard-bar': 'alert' },
  },
  netlog: {
    old: ['toolbar', 'spacer', 'primary', 'mini', 'icon', 'mono', 'form-grid', 'form-buttons', 'inline-field', 'err-text'],
    roles: { banner: 'alert', 'storage-banner': 'status', 'lock-banner': 'status' },
    scripts: true, // most of its markup comes from js/
  },
  adif: {
    old: ['spacer', 'sep', 'hint', 'danger', 'dlg-buttons', 'validation', 'verdict', 'statistics-table', 'export-decisions-body', 'export-decisions-actions'],
    roles: { warnings: 'status' },
    scripts: true,
  },
  'sota-alerts': {
    old: ['spacer', 'primary', 'mobile-only', 'btn-ref', 'hdr-note', 'date-range-group', 'bandmode-group', 'bandmode-checks'],
    roles: { warnings: 'status' },
    scripts: true,
  },
  'wavelog-import': {
    old: ['toolbar', 'spacer', 'primary', 'link', 'page', 'profile-list', 'field-actions', 'token-note'],
    roles: {}, // its messages stand at their field or in the status line
    scripts: true,
  },
};
for (const [tool, { old, roles, scripts = false }] of Object.entries(MIGRATED)) {
  test(`${tool}: banners are .alert, no legacy view classes`, () => {
    const html = read(join(TOOLS, tool, 'index.html'));
    const classes = [...html.matchAll(/class="([^"]*)"/g)];
    if (scripts) {
      const dir = join(TOOLS, tool, 'js');
      for (const f of readdirSync(dir)) classes.push(...read(join(dir, f)).matchAll(/class: ['`]([^'`]*)['`]/g));
    }
    for (const [, cls] of classes) {
      for (const name of ['banner', 'panel', 'tabs', 'offline-card', ...old]) {
        assert.ok(!cls.split(/\s+/).includes(name), `class "${name}" in "${cls}"`);
      }
    }
    for (const [id, role] of Object.entries(roles)) {
      const tag = new RegExp(`<div id="${id}"[^>]*>`).exec(html)?.[0];
      assert.ok(tag, id);
      assert.match(tag, /class="alert alert-(danger|warning)\b/, id);
      assert.equal(/ role="([^"]*)"/.exec(tag)?.[1] ?? null, role, id);
    }
    if (html.includes('<noscript>')) assert.match(html, /<noscript><div class="alert alert-danger">/);
  });
}

test('confirm: the export reminder is a status chip', () => {
  assert.match(read(join(TOOLS, 'confirm', 'index.html')), /id="export-nudge" class="badge rounded-pill chip warn\b/);
});

// ---------- one look: Bootstrap's classes, not rules for bare elements ----------

const PAGES = readdirSync(TOOLS).filter(d => existsSync(join(TOOLS, d, 'index.html')));

// No shared rule styles a bare <button>: one without a Bootstrap class
// would show the browser's own look.
test('every <button> of a page has a Bootstrap class', () => {
  for (const d of PAGES) {
    for (const [tag] of read(join(TOOLS, d, 'index.html')).matchAll(/<button\b[^>]*>/g)) {
      assert.match(tag, /\bclass="(?:[^"]* )?(?:btn|dropdown-item|chip|d-none)[ "]/, `${d}: ${tag}`);
    }
  }
});

// custom.css and popover.css hold only what Bootstrap lacks. Every rule sits
// under a /* needed by: tool, … */ mark that names tools which load the
// sheet, so a rule whose last user is gone can be found and deleted.
for (const sheet of ['custom.css', 'popover.css']) {
  test(`every rule of ${sheet} is marked with tools that load it`, () => {
    const css = read(join(TOOLS, 'shared', 'css', sheet));
    const loaders = PAGES.filter(d => read(join(TOOLS, d, 'index.html')).includes(`href="../shared/css/${sheet}"`));
    const parts = css.split(/\/\*\s*needed by:/);
    assert.ok(parts.length > 1, 'no marks');
    assert.ok(!/\{/.test(parts[0].replace(/\/\*[\s\S]*?\*\//g, '')), 'a rule before the first mark');
    for (const part of parts.slice(1)) {
      const names = /^([\s\w,-]*)/.exec(part)[1].split(',').map(n => n.trim()).filter(Boolean);
      assert.ok(names.length, 'an empty mark');
      for (const n of names) assert.ok(loaders.includes(n), `"${n}" does not load it`);
    }
  });
}

// ---------- the disclosure look (.btn.disclosure, #371) ----------

// The rules of a style sheet as [selectors, declarations, the condition of
// the @media around it ('' for none)]. One level of @media, as the sheets have.
function cssRules(file) {
  const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  let media = '';
  for (const m of css.matchAll(/(@media[^{]*\{)|([^{}]+)\{([^{}]*)\}|(\})/g)) {
    if (m[1]) media = m[1];
    else if (m[4]) media = '';
    else out.push({ sel: m[2].trim().split(',').map(s => s.trim()), decl: m[3], media });
  }
  return out;
}
// Rules of the theme, with `forced` for those inside @media forced-colors.
const themeRules = () => cssRules(THEME).map(r => ({ ...r, forced: /forced-colors/.test(r.media) }));

test('the disclosure look is opt-in: a rule that names .disclosure names it in every selector, except the shared open fill', () => {
  for (const r of themeRules().filter(r => r.sel.some(s => s.includes('.disclosure')))) {
    for (const s of r.sel) assert.ok(s.includes('.disclosure') || s === '.btn-group > .btn[aria-pressed="true"]', s);
  }
});

test('the chevron: 12 px, turned when open, without motion, system colours in forced colours', () => {
  const rules = themeRules();
  const one = (sel, forced = false) => rules.filter(r => r.forced === forced && r.sel.includes(sel)).map(r => r.decl).join(';');
  assert.match(one('.btn.disclosure::after'), /width:12px; height:12px/);
  assert.match(one('.btn.disclosure[aria-expanded="true"]::after'), /transform:rotate\(180deg\)/);
  assert.match(one('.btn.disclosure::after', true), /background-color:ButtonText/);
  assert.match(one('.btn.disclosure[aria-expanded="true"]::after', true), /background-color:HighlightText/);
  assert.match(one('.btn.disclosure[aria-expanded="true"]', true), /background-color:Highlight;/);
  for (const r of rules.filter(r => r.sel.some(s => s.includes('.disclosure')))) assert.ok(!/transition|animation/.test(r.decl), r.sel.join(','));
});

test('SOTA Alerts: each animation only without reduced motion (the pulse of the chosen ring)', () => {
  const moving = cssRules(join(TOOLS, 'sota-alerts', 'style.css')).filter(r => /(^|;|\s)(animation|transition)\s*:/.test(r.decl));
  assert.ok(moving.length, 'no animation found: the test reads the wrong file');
  for (const r of moving) assert.match(r.media, /prefers-reduced-motion:\s*no-preference/, r.sel.join(','));
});
