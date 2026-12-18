// The slides of the Notfunk introduction are committed exports (docs/static/notfunk-einfuehrung/),
// staged to downloads/ by scripts/build_site.py and linked from the manual's
// start page. They must be real files of their format and stay linked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const bytes = name => readFileSync(new URL(`docs/static/notfunk-einfuehrung/${name}`, root));
const text = path => readFileSync(new URL(path, root), 'utf8');

const SLIDES = [
  ['notfunk-einfuehrung.pdf', b => b.subarray(0, 5).toString() === '%PDF-'],
  ['notfunk-einfuehrung.pptx', b => b.subarray(0, 2).toString() === 'PK'],
  ['notfunk-einfuehrung-basic.pptx', b => b.subarray(0, 2).toString() === 'PK'],
  ['notfunk-einfuehrung.html', b => /^\s*<!doctype html/i.test(b.toString('utf8', 0, 200))],
];

test('slides: committed exports are real files of their format', () => {
  for (const [name, isFormat] of SLIDES) {
    const b = bytes(name);
    assert.ok(b.length > 10000, `${name} is not empty`);
    assert.ok(isFormat(b), `${name} has the signature of its format`);
  }
});

// The PowerPoint files are shipped for downloading by their direct URL
// (downloads/notfunk-einfuehrung/), not linked from the start page.
test('slides: the start page links PDF and HTML, not the PowerPoint files; build stages them all', () => {
  const index = text('docs/notfunk-anleitung/index.de.md');
  for (const [name] of SLIDES) {
    const linked = index.includes(`](../downloads/notfunk-einfuehrung/${name})`);
    assert.equal(linked, !name.endsWith('.pptx'), `${name}: ${linked ? 'is linked' : 'is not linked'} from the start page`);
  }
  assert.ok(text('scripts/build_site.py').includes('shutil.copytree(slides, OUT_DIR / "downloads" / slides.name)'), 'build_site.py stages the directory');
});

// The deck loads nothing from another host, served or opened as a file
// (issue #161; network-policy). Links that a user opens (<a href>) are allowed.
test('slides: the HTML deck asks no other host (issue #161)', () => {
  const html = bytes('notfunk-einfuehrung.html').toString('utf8');
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(html), 'no Google Fonts');
  const remote = /^(https?:)?\/\//i;
  for (const m of html.matchAll(/<(link|script|img|iframe|source|video|audio|embed|object)\b[^>]*>/gi)) {
    for (const [, url] of m[0].matchAll(/\s(?:src|href|data|poster)\s*=\s*["']?([^"'\s>]+)/gi)) assert.ok(!remote.test(url), `${m[0].slice(0, 80)}`);
  }
  for (const [, url] of html.matchAll(/url\(\s*(?:&quot;|["'])?([^"')&]+)/gi)) assert.ok(!remote.test(url), `url(${url})`);
  for (const [imp] of html.matchAll(/@import[^;]*/gi)) assert.ok(!/(https?:)?\/\//i.test(imp), imp);
  const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/i.exec(html)?.[1];
  assert.ok(csp, 'the deck has its own policy');
  assert.ok(!/http|\/\//i.test(csp), `no host in the policy: ${csp}`);
});
