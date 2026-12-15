// Shared test fixture for the tool smoke tests: every test fails on
//   - an uncaught exception in the page (`pageerror`),
//   - a console error (allowlist below, empty unless a message is
//     unavoidable and harmless; give every entry a reason), including a
//     Content-Security-Policy violation,
//   - a same-origin response >= 400 (broken asset paths, missing files),
//   - a request to another host that the test didn't stub. The tools must
//     work offline (confirm, adif); sota-alerts stubs its live APIs with
//     page.route(), which takes precedence over the catch-all here.
import { readFile } from 'node:fs/promises';
import { test as base, expect } from '@playwright/test';

const CONSOLE_ERROR_ALLOWLIST = [];

export const test = base.extend({
  // Explicit, counted browser-native diagnostics for deliberately malformed
  // input. Every other console error still fails; unmet expectations fail too.
  expectedConsoleErrors: async ({}, use) => { await use([]); },
  expectConsoleError: async ({ expectedConsoleErrors }, use) => {
    await use(pattern => expectedConsoleErrors.push({ pattern, remaining: 1 }));
  },
  // Further origins that belong to the bundle under test (the prefix proxy
  // of pwa-identity.spec.mjs); checked like the base URL's origin.
  extraOrigins: [[], { option: true }],
  problems: [async ({ page, baseURL, extraOrigins, expectedConsoleErrors }, use) => {
    const origin = new URL(baseURL).origin;
    const ours = new Set([origin, ...extraOrigins]);
    const problems = [];
    // Content-Security-Policy violations (deploy/nginx.conf.example) as
    // console errors in every engine, whatever the browser logs itself.
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', e => {
        console.error(`CSP violation: ${e.violatedDirective} blocked ${e.blockedURI || 'inline'} at ${e.sourceFile || e.documentURI}:${e.lineNumber}`);
      });
    });
    page.on('pageerror', err => problems.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', msg => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (CONSOLE_ERROR_ALLOWLIST.some(re => re.test(text))) return;
      const expected = expectedConsoleErrors.find(e => e.remaining && e.pattern.test(text));
      if (expected) { expected.remaining--; return; }
      const loc = msg.location();
      problems.push(`console.error: ${text}${loc && loc.url ? ` (${loc.url}:${loc.lineNumber})` : ''}`);
    });
    page.on('response', res => {
      if (res.status() >= 400 && ours.has(new URL(res.url()).origin)) {
        problems.push(`HTTP ${res.status()} ${res.url()}`);
      }
    });
    await page.route('**/*', route => {
      const url = route.request().url();
      // file://: the saved single-file bundles (offline.spec.mjs checks
      // their requests itself)
      if (ours.has(new URL(url).origin) || url.startsWith('file:')) return route.continue();
      problems.push(`unexpected request to another host: ${url}`);
      return route.abort('blockedbyclient');
    });
    await use(problems);
    expect(expectedConsoleErrors.filter(e => e.remaining).map(e => String(e.pattern)), 'declared native diagnostics were observed exactly').toEqual([]);
    expect(problems, 'page errors, console errors, failed or external requests').toEqual([]);
  }, { auto: true }],
});

export { expect };

// The offline chip has left "offline: prüfe…" / "offline: lädt…" (Netlog in
// English: "offline: checking…" / "offline: loading…"; whatever
// the result, also "nicht offline-fähig", "Offline-Datei"): the first visit's
// setup can no longer move the page under a click (#36; the chip keeps its
// width anyway, header.spec.mjs). Not the storage chip: headless Firefox
// leaves storage.persist() unanswered, so it may stay at "Speicher: prüfe…".
export const offlineSettled = page =>
  expect(page.locator('#st-offline')).not.toHaveText(/^offline: (prüfe|lädt|checking|loading|…)…?$/, { timeout: 30_000 });

// A Bootstrap collapse takes 0.35 s to open and ignores hide() meanwhile:
// click its button and close it in the same go, by Escape on the focused
// element or by a click on `close`. -> the panel was still opening then
// (reduced motion: it opens at once, and there is nothing to prove).
export const closeWhileOpening = (page, button, panel, close = 'Escape') =>
  page.evaluate(async ([button, panel, close]) => {
    document.querySelector(button).click();
    await Promise.resolve(); // (the focus moves in a microtask)
    const opening = document.querySelector(panel).classList.contains('collapsing');
    if (close === 'Escape') document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    else document.querySelector(close).click();
    return opening;
  }, [button, panel, close]);

// Bootstrap is in the page: `button` (a .btn-primary) has the theme's accent.
export const bootstrapApplied = async button => expect(await button.evaluate(b => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = 'var(--accent)';
  const accent = getComputedStyle(probe).color;
  probe.remove();
  const cs = getComputedStyle(b);
  // (the breakpoints are only in Bootstrap's own sheet)
  return [cs.getPropertyValue('--bs-breakpoint-md').trim(), cs.backgroundColor === accent];
})).toEqual(['768px', true]);

// Text content of a download (UTF-8).
export async function downloadText(download) {
  return readFile(await download.path(), 'utf8');
}
