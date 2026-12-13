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

test('the theme layer takes its colours from the tools.css tokens', () => {
  const css = read(THEME).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(css), 'no literal colours');
});
