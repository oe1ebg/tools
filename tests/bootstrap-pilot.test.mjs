// The vendored Bootstrap CSS (pilot, #230): loaded by Confirm only, no
// network, and no Bootstrap class that paints a data: image (the served
// CSP has img-src 'self'; deploy/nginx.conf.example, htaccess.example).
// Rules: tools/shared/README.md ("Theme and CSS").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools');
const BOOTSTRAP = join(TOOLS, 'shared', 'vendor', 'bootstrap', 'bootstrap.min.css');
const THEME = join(TOOLS, 'shared', 'css', 'bootstrap-theme.css');
const read = p => readFileSync(p, 'utf8');

test('the vendored Bootstrap is the pinned 5.3.9 CSS with its MIT licence, no source map', () => {
  const css = read(BOOTSTRAP);
  assert.match(css, /^@charset "UTF-8";\/\*!\n \* Bootstrap {2}v5\.3\.9 /);
  assert.ok(!css.includes('sourceMappingURL'));
  assert.match(read(join(dirname(BOOTSTRAP), 'LICENSE')), /^The MIT License/);
  assert.deepEqual(readdirSync(dirname(BOOTSTRAP)).sort(), ['LICENSE', 'bootstrap.min.css']);
});

test('only Confirm loads Bootstrap and its theme layer', () => {
  const pages = readdirSync(TOOLS).filter(d => d !== 'shared' && existsSync(join(TOOLS, d, 'index.html')));
  for (const d of pages) {
    const html = read(join(TOOLS, d, 'index.html'));
    const uses = /vendor\/bootstrap\/|bootstrap-theme\.css/.test(html);
    assert.equal(uses, d === 'confirm', `${d}/index.html`);
  }
});

test('Bootstrap CSS fetches nothing: every url() is a data: URL, no @import', () => {
  for (const p of [BOOTSTRAP, THEME]) {
    const css = read(p);
    assert.ok(!/@import/.test(css), p);
    for (const [, u] of css.matchAll(/url\(\s*["']?([^"')]*)/g)) assert.match(u, /^data:/, `${p}: url(${u.slice(0, 40)})`);
  }
});

// The classes whose Bootstrap rules paint a data: SVG (checked against the
// vendored file below): using one would break the served CSP.
const DATA_IMAGE_CLASSES = ['form-select', 'form-check-input', 'form-switch', 'btn-close', 'accordion-button',
  'navbar-toggler-icon', 'carousel-control-prev-icon', 'carousel-control-next-icon', 'is-valid', 'is-invalid', 'was-validated'];

test('the list of data:-image classes covers every rule in the vendored CSS that paints one', () => {
  const css = read(BOOTSTRAP);
  for (const m of css.matchAll(/url\("data:/g)) {
    const open = css.lastIndexOf('{', m.index);
    const selector = css.slice(css.lastIndexOf('}', open) + 1, open);
    // .navbar(-dark) / .accordion only define the image as a variable;
    // their toggler icon and button paint it
    const painted = selector.replace(/\.(navbar|navbar-dark|accordion)(?![\w-])/g, '');
    if (!/\.[a-z]/.test(painted)) continue;
    assert.ok(DATA_IMAGE_CLASSES.some(c => new RegExp(`\\.${c}(?![\\w-])`).test(selector)), selector);
  }
});

test('Confirm uses no Bootstrap class that paints a data: image', () => {
  const files = [join(TOOLS, 'confirm', 'index.html'), THEME, join(TOOLS, 'confirm', 'style.css'),
    ...readdirSync(join(TOOLS, 'confirm', 'js')).map(f => join(TOOLS, 'confirm', 'js', f))];
  for (const f of files) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '');
    for (const c of DATA_IMAGE_CLASSES) assert.ok(!new RegExp(`(?<![\\w-])${c}(?![\\w-])`).test(src), `${f}: ${c}`);
  }
});

test('the theme layer takes its colours from the tools.css tokens, and no [data-bs-theme]', () => {
  const css = read(THEME).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(css), 'no literal colours');
  assert.ok(!css.includes('data-bs-theme'));
});
