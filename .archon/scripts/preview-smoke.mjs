// Smoke test of a pull request's Pages preview (the tools-handoff workflow):
// opens the preview's index and each affected tool in Chromium, records page
// errors, console errors and failed same-origin requests, and saves a
// screenshot of each page. Prints one JSON object on stdout.
//
//   node .archon/scripts/preview-smoke.mjs <preview-url> <out-dir> [tool ...]
//
// Needs Playwright from `just e2e-setup` (tests/e2e/node_modules).

import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [base, outDir, ...tools] = process.argv.slice(2);
if (!/^https:\/\/[^\s]+\/pr\/\d+\/$/.test(base || '') || !outDir) {
  console.error('usage: preview-smoke.mjs <https://…/pr/N/> <out-dir> [tool ...]');
  process.exit(2);
}
for (const t of tools) if (!/^[a-z-]+$/.test(t)) { console.error(`bad tool: ${t}`); process.exit(2); }

const require = createRequire(join(process.cwd(), 'tests/e2e/package.json'));
const { chromium } = require('@playwright/test');
mkdirSync(outDir, { recursive: true });

const origin = new URL(base).origin;
const browser = await chromium.launch();
const pages = [];
try {
  for (const name of ['index', ...tools]) {
    const url = name === 'index' ? base : `${base}${name}/`;
    // (service workers stay on: the tools register theirs at start)
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', e => problems.push(`page error: ${e.message}`));
    page.on('console', m => {
      if (m.type() !== 'error') return;
      // a failed request is judged by the response handler: only same-origin
      // ones count (SOTA Alerts and the Wavelog import talk to other hosts)
      if (m.text().startsWith('Failed to load resource')) return;
      problems.push(`console: ${m.text()}`);
    });
    page.on('response', r => {
      if (r.status() >= 400 && r.url().startsWith(origin)) problems.push(`HTTP ${r.status()}: ${r.url()}`);
    });
    let status = 0;
    try {
      const res = await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
      status = res ? res.status() : 0;
      await page.waitForTimeout(1000);
      await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: false });
    } catch (e) {
      problems.push(`load: ${e.message.split('\n')[0]}`);
    }
    pages.push({ name, url, status, ok: status === 200 && problems.length === 0, problems: problems.slice(0, 20) });
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ ok: pages.every(p => p.ok), pages }));
