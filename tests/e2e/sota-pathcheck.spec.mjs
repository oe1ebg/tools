// SOTA Alerts Map: the path check (#408, js/pathcheck.js). Hermetic: the
// SOTA API, the map tiles and the terrain tiles of Mapterhorn are stubbed.
// The terrain tiles are PNGs built here with a Terrarium height field (the
// real ones are WebP; the page decodes any image the browser knows, so the
// stub sends image/png and every engine decodes it the same way).
import { deflateSync } from 'node:zlib';
import { test, expect } from './fixtures.mjs';
import { AXE, chromiumForcedColors, requireAxe } from './axe.mjs';

const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const TILE_HOSTS = /^https:\/\/([a-c]\.tile\.opentopomap\.org|tile\.openstreetmap\.org|mapsneu\.wien\.gv\.at)\//;
const TERRAIN_HOST = /^https:\/\/tiles\.mapterhorn\.com\//;

// Two pinned summits 32 km apart, and one more than 1000 km away.
const PINS = [
  { key: 'ZZ/TE-001', assoc: 'ZZ', code: 'TE-001', name: 'Test Peak', altM: 1000, points: 4, lat: 47.5, lon: 15.5 },
  { key: 'ZZ/TE-002', assoc: 'ZZ', code: 'TE-002', name: 'Test Two', altM: 800, points: 2, lat: 47.6, lon: 15.9 },
  { key: 'ZZ/FAR-001', assoc: 'ZZ', code: 'FAR-001', name: 'Far Peak', altM: 500, points: 1, lat: 60.2, lon: 24.9 },
];

/* ---------- Terrarium tiles as PNG ---------- */

const CRC = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = buf => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}
// A 512 x 512 RGB PNG whose rows are all `row` (512 x 3 bytes).
function png(row) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(512, 0); ihdr.writeUInt32BE(512, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bit, RGB
  const line = Buffer.concat([Buffer.from([0]), row]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(Array(512).fill(line)))), chunk('IEND', Buffer.alloc(0))]);
}
// heightAt(lon) -> m; the height depends on the longitude only, so all rows are the same.
function terrainTile(z, x, heightAt) {
  const row = Buffer.alloc(512 * 3);
  for (let px = 0; px < 512; px++) {
    const lon = ((x * 512 + px + 0.5) / (512 * 2 ** z)) * 360 - 180;
    const v = heightAt(lon) + 32768;
    row[px * 3] = Math.floor(v / 256); row[px * 3 + 1] = Math.floor(v) % 256; row[px * 3 + 2] = Math.round((v % 1) * 256) % 256;
  }
  return png(row);
}
const FLAT = () => 300;
const RIDGE = lon => (lon > 15.68 && lon < 15.72 ? 3000 : 300); // across the path TE-001 ↔ TE-002

// Stubs everything; returns the list of terrain tile requests. terrain:
// heightAt(lon); answer(route, url), when given, answers a tile request itself.
async function stub(page, { terrain = FLAT, answer = null, lang = 'en', pins = PINS } = {}) {
  await page.addInitScript(([l, p]) => {
    try {
      if (!localStorage.getItem('oe1ebg-sota-lang')) localStorage.setItem('oe1ebg-sota-lang', l);
      if (!localStorage.getItem('sota-alerts-candidates')) localStorage.setItem('sota-alerts-candidates', JSON.stringify(p));
    } catch { /* blocked */ }
  }, [lang, pins]);
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await page.route('https://api2.sota.org.uk/**', route => (new URL(route.request().url()).pathname === '/api/alerts'
    ? route.fulfill({ json: [] }) : route.fulfill({ status: 404, json: {} })));
  const requests = [];
  const cache = new Map();
  await page.route(TERRAIN_HOST, route => {
    const url = route.request().url();
    requests.push(url);
    if (answer) return answer(route, url);
    const [, z, x] = /\/(\d+)\/(\d+)\/\d+\.webp$/.exec(url).map(Number);
    if (!cache.has(url)) cache.set(url, terrainTile(z, x, terrain));
    return route.fulfill({ contentType: 'image/png', body: cache.get(url) });
  });
  return requests;
}

// A summit's card, from the keyboard (a marker can sit under a control).
async function openCard(page, key) {
  // the last one with this title: a card that closes stays in the page while it fades out
  const card = page.locator('.leaflet-popup .sota-popup').filter({ has: page.locator('.popup-title', { hasText: key }) }).last();
  // Enter on the marker of an open card would close it; again when a card that was just closing went away
  await expect(async () => {
    if (!await card.isVisible()) {
      await page.locator(`.leaflet-marker-icon[aria-label^="${key}:"]`).focus();
      await page.keyboard.press('Enter');
    }
    await expect(card).toBeVisible({ timeout: 2000 });
  }).toPass();
  return card;
}
async function setReference(page, key) {
  // not a pointer click: on a phone the card of a marker at the upper edge is above the map
  await (await openCard(page, key)).getByRole('button', { name: /^(set as reference|als Bezug setzen)$/ }).dispatchEvent('click');
  await expect(page.locator('#ref-indicator')).toContainText(key);
}
async function openPathCheck(page, key) {
  // again when the card closed under the click (a card closes by itself after the focus left it).
  // A card does not move the map: on a phone its button can be outside the low map, then without a pointer.
  await expect(async () => {
    const button = (await openCard(page, key)).locator('[data-path-check]');
    await button.click({ timeout: 3000 }).catch(async e => { if (/outside of the viewport/.test(e.message)) await button.dispatchEvent('click', undefined, { timeout: 2000 }); else throw e; }); // with a limit: the card can be gone by then
  }).toPass();
  await expect(page.locator('#path-panel')).toBeVisible();
}
const start = async page => {
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]')).toHaveCount(1);
};
const panel = page => page.locator('#path-panel');
const rows = page => page.locator('#path-result tbody tr:not(.pc-note)');

test('a reference and "path check": table, chart and facts of a free path', async ({ page }) => {
  const requests = await stub(page);
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(page.locator('#path-title')).toBeFocused();
  // the map shows both ends of the path, and no longer the third summit far away
  for (const key of ['ZZ/TE-001', 'ZZ/TE-002']) await expect(page.locator(`.leaflet-marker-icon[aria-label^="${key}:"]`)).toBeInViewport();
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/FAR-001:"]')).not.toBeInViewport();
  // the card is closed (it would cover the path), the dashed line to the reference stays
  await expect(page.locator('.leaflet-popup')).toHaveCount(0);
  await expect(page.locator('.leaflet-overlay-pane path[stroke-dasharray]')).toHaveCount(1);
  await expect(page.locator('#path-title')).toContainText('Test Peak ↔ Test Two');
  await expect(rows(page)).toHaveCount(5);
  await expect(rows(page).locator('th')).toContainText(['SSB', 'FM', 'CW', 'DV', 'FT8']);
  await expect(page.locator('#path-result caption')).toContainText('2 m');
  // P.1812 first, ITM the second opinion; the upper pin is P.1812's
  await expect(page.locator('#path-result thead th').nth(1)).toHaveText('ITU-R P.1812');
  await expect(page.locator('#path-result thead th').nth(2)).toHaveText('ITM (Longley-Rice)');
  await expect(page.locator('#path-result .pc-key span[aria-hidden="true"]')).toHaveText(['▼ P.1812', '▲ ITM']);
  await expect(page.locator('#path-result .pc-note')).toHaveCount(0); // flat terrain: the models agree
  await expect(rows(page).first().locator('.pc-num').first()).toHaveText(/^[+−]?\d+\.\d$/);
  await expect(page.locator('#path-title')).toContainText(/· 3\d\.\d km/);
  await expect(page.locator('#path-status')).toHaveText(/models|ITM/);
  await expect(page.locator('#path-chart svg[role="img"]')).toHaveAttribute('aria-label', /line of sight is free/);
  await expect(page.locator('#path-chart .pc-blocked')).toHaveCount(0);
  await page.locator('#path-facts-btn').click();
  await expect(page.locator('#path-facts-btn')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#path-facts')).toContainText('✓ free');
  await expect(page.locator('#path-facts')).toContainText('free-space loss');
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.length).toBeLessThanOrEqual(80);
});

test('a blocked path: hatched terrain, the obstacle in the facts', async ({ page }) => {
  await stub(page, { terrain: RIDGE });
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(page.locator('#path-chart svg[role="img"]')).toHaveAttribute('aria-label', /line of sight is blocked\. Highest obstacle: 3000 m/);
  await expect(page.locator('#path-chart .pc-blocked')).not.toHaveCount(0);
  await page.locator('#path-facts-btn').click();
  await expect(page.locator('#path-facts')).toContainText('✕ blocked');
  await expect(page.locator('#path-facts')).toContainText(/3000 m, \d+\.\d km from Test Peak, \d+ m above the line of sight/);
  // 70 cm over the ridge: the models differ on every mode. FM and DV have the
  // same verdict, but margins more than 10 dB apart: marked as uncertain too.
  await page.locator('label[for="path-band-70cm"]').click();
  await expect(page.locator('#path-result tr.pc-split')).toHaveCount(5);
  await expect(page.locator('#path-result tr.pc-note')).toHaveCount(5);
  await expect(page.locator('#path-status')).toHaveText('≠ The models differ on 5 of 5 modes: SSB, FM, CW, DV, FT8. Treat these as uncertain.');
  await expect(page.locator('#path-result tr.pc-note').filter({ hasText: /^≠ Uncertain: the models are \d+\.\d dB apart\. This is typical for a path with deep or several obstructions\.$/ })).toHaveCount(2);
  await expect(page.locator('#path-result tr.pc-note').filter({ hasText: /^≠ The models disagree: P\.1812 says \w+, ITM says \w+\. They are \d+\.\d dB apart\.$/ })).toHaveCount(3);
});

test('no reference: no "path check"; the reference has none in its own card', async ({ page }) => {
  const requests = await stub(page);
  await start(page);
  await expect((await openCard(page, 'ZZ/TE-001')).locator('[data-path-check]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await setReference(page, 'ZZ/TE-002');
  await expect((await openCard(page, 'ZZ/TE-002')).locator('[data-path-check]')).toHaveCount(0);
  expect(requests).toEqual([]); // tiles only after a path check opened
});

test('a change of band: new numbers, no new tile request', async ({ page }) => {
  const requests = await stub(page);
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  const first = rows(page).first().locator('.pc-num').first();
  await expect(first).toHaveText(/\d/);
  const before = await first.textContent();
  const count = requests.length;
  await page.locator('label[for="path-band-70cm"]').click();
  await expect(page.locator('#path-result caption')).toContainText('70 cm');
  await expect(first).not.toHaveText(before);
  // a station value: also no request
  await page.locator('#path-station-btn').click();
  await page.locator('#path-a-power').fill('50');
  await page.locator('#path-a-power').press('Enter');
  await expect(page.locator('#path-a-power')).not.toHaveAttribute('aria-invalid', 'true');
  expect(requests.length).toBe(count);
  // closed and opened again: the tiles of the visit, no new request
  await page.locator('#path-close').click();
  await expect(panel(page)).toBeHidden();
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(rows(page)).toHaveCount(5);
  expect(requests.length).toBe(count);
});

test('a failing tile: the error in text, no estimate; "try again" loads again', async ({ page, browserName, expectConsoleError }) => {
  // one tile fails, so that the browser's own console line comes exactly once
  let fail = true, bad = '';
  if (browserName !== 'firefox') expectConsoleError(/Failed to load resource.*503/);
  await stub(page, { answer: (route, url) => (fail && (bad ||= url) === url
    ? route.fulfill({ status: 503, body: '' })
    : route.fulfill({ contentType: 'image/png', body: terrainTile(12, Number(/\/12\/(\d+)\//.exec(url)[1]), FLAT) })) });
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(page.locator('#path-status')).toHaveText(/^The terrain tile 12\/\d+\/\d+ did not load\. Check the network connection, then select "try again"\.$/);
  await expect(page.locator('#path-result table')).toHaveCount(0);
  await expect(page.locator('#path-chart')).toBeHidden();
  fail = false;
  await page.locator('#path-retry').click();
  await expect(rows(page)).toHaveCount(5);
});

test('a tile that does not answer: the timeout in text, no estimate', async ({ page }) => {
  test.setTimeout(60_000);
  await stub(page, { answer: () => { /* never answers */ } });
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(page.locator('#path-status')).toHaveText('loading terrain…');
  await expect(page.locator('#path-status')).toContainText('did not arrive within 15 s', { timeout: 25_000 });
  await expect(page.locator('#path-result table')).toHaveCount(0);
});

test('a path above 1000 km: the text as a note, and no tile request', async ({ page }) => {
  const requests = await stub(page);
  await start(page);
  await setReference(page, 'ZZ/FAR-001');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(page.locator('#path-status')).toHaveText('The path is longer than 1000 km.');
  await expect(page.locator('#path-status')).not.toHaveClass(/text-danger/); // a limit, not an error
  await expect(page.locator('#path-retry')).toHaveCount(0);
  await expect(page.locator('#path-result table')).toHaveCount(0);
  expect(requests).toEqual([]);
});

test('station values stay after a reload; "reset" removes them', async ({ page }) => {
  await stub(page);
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(rows(page)).toHaveCount(5); // the table is there: the button under it does not move any more
  await page.locator('#path-station-btn').click();
  await expect(page.locator('#path-a-power')).toHaveValue('5');
  // not valid: marked and said under the fields, nothing kept
  await page.locator('#path-b-height').fill('x');
  await page.locator('#path-b-height').press('Enter');
  await expect(page.locator('#path-b-height')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#path-station-error')).toBeVisible();
  await page.locator('#path-b-height').fill('10');
  await page.locator('#path-a-power').fill('2.5');
  await page.locator('#path-a-power').press('Enter');
  await expect(page.locator('#path-station-error')).toBeHidden();
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('sota-alerts-path-station')))).toMatchObject({ a: { powerW: 2.5 }, b: { heightM: 10 } });
  await page.reload();
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]')).toHaveCount(1);
  await setReference(page, 'ZZ/TE-002'); // the reference is not kept
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(rows(page)).toHaveCount(5); // the table is there: the button under it does not move any more
  await page.locator('#path-station-btn').click();
  await expect(page.locator('#path-a-power')).toHaveValue('2.5');
  await expect(page.locator('#path-b-height')).toHaveValue('10');
  await page.locator('#path-station-reset').click();
  await expect(page.locator('#path-a-power')).toHaveValue('5');
  await expect(page.locator('#path-b-height')).toHaveValue('2');
  expect(await page.evaluate(() => localStorage.getItem('sota-alerts-path-station'))).toBeNull();
});

test('the share link has neither the path check nor station values', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true });
    localStorage.setItem('sota-alerts-path-station', JSON.stringify({ a: { powerW: 50, gainDbi: 7, heightM: 4 }, b: { powerW: 5, gainDbi: 2, heightM: 2 } }));
  });
  await stub(page);
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(rows(page)).toHaveCount(5);
  const share = page.locator('#btn-group-share');
  if ((await share.getAttribute('aria-expanded')) !== 'true') await share.click();
  await expect(page.locator('#share-panel')).toHaveClass(/\bshow\b/);
  await page.locator('#btn-share').click();
  const link = new URL(await page.evaluate(() => window.__copied));
  expect(link.search).toContain('ref=');
  expect(link.search).not.toMatch(/path|station|power|gain|height|band=2m/i);
});

test('Esc closes the sheet and the focus goes back to "path check"; "close" too', async ({ page }) => {
  await stub(page);
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(rows(page)).toHaveCount(5);
  // not with Tab: Safari on macOS leaves buttons out of the Tab order by default
  await page.locator('#path-close').focus();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  // the card closed when the sheet opened: to the summit's marker, or into its card when the focus opens that again
  await expect(page.locator('.leaflet-popup :focus, .leaflet-marker-icon[aria-label^="ZZ/TE-001:"]:focus')).toHaveCount(1);
  await openPathCheck(page, 'ZZ/TE-001');
  await page.locator('#path-close').click();
  await expect(panel(page)).toBeHidden();
  // a cleared reference closes the sheet
  await openPathCheck(page, 'ZZ/TE-001');
  await page.locator('#btn-clear-ref-toolbar').click();
  await expect(panel(page)).toBeHidden();
});

test('a hover on the marker of an open card keeps the keyboard focus in the card', async ({ page }) => {
  await stub(page);
  await start(page);
  const card = await openCard(page, 'ZZ/TE-001');
  await expect(card.locator(':focus')).toHaveCount(1);
  // the pointer can rest on the marker, and a layout change sends the hover again
  await page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]').dispatchEvent('mouseover');
  await expect(card.locator(':focus')).toHaveCount(1);
});

test('German and English; the language switch renders the open sheet again', async ({ page }) => {
  await stub(page, { lang: 'de' });
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await expect((await openCard(page, 'ZZ/TE-001')).locator('[data-path-check]')).toHaveText('Funkstrecke prüfen');
  await page.locator('.leaflet-popup [data-path-check]').click();
  await expect(panel(page)).toHaveAccessibleName('Funkstrecke prüfen');
  await expect(page.locator('#path-result caption')).toContainText('Reserve auf 2 m');
  await expect(page.locator('#path-close')).toHaveText('schließen');
  await expect(page.locator('#path-status')).toHaveText(/Modelle|ITM/);
  await expect(rows(page).first().locator('.pc-num').first()).toHaveText(/^[+−]?\d+,\d$/);
  await expect(page.locator('#path-title')).toContainText(/· 3\d,\d km/);
  await page.locator('#lang-toggle button[data-lang="en"]').click();
  await expect(panel(page)).toHaveAccessibleName('path check');
  await expect(page.locator('#path-result caption')).toContainText('Margin on 2 m');
  await expect(page.locator('#path-close')).toHaveText('close');
  await expect(page.locator('#path-title')).toContainText(/· 3\d\.\d km/);
  await expect(rows(page).first().locator('.pc-num').first()).toHaveText(/^[+−]?\d+\.\d$/);
});

for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`axe-core WCAG 2.2 A/AA on the open sheet, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    // no transitions: axe would read a button's colours halfway through one
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced, reducedMotion: 'reduce' });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await stub(page, { terrain: RIDGE });
    await start(page);
    await setReference(page, 'ZZ/TE-002');
    await openPathCheck(page, 'ZZ/TE-001');
    await expect(rows(page)).toHaveCount(5);
    await page.locator('#path-facts-btn').click();
    await page.locator('#path-station-btn').click();
    // a hovered button would change its colours while axe reads them
    await page.mouse.move(0, 0);
    await page.locator('#path-close').focus();
    const violations = await page.evaluate(async () => {
      const r = await globalThis.axe.run({ include: [['#path-panel']] }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    expect(violations).toEqual([]);
  });
}

test('phone: the sheet is below the map, the map stays, nothing scrolls sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await stub(page, { terrain: RIDGE });
  await start(page);
  await setReference(page, 'ZZ/TE-002');
  await openPathCheck(page, 'ZZ/TE-001');
  await expect(rows(page)).toHaveCount(5);
  await page.locator('#path-facts-btn').click();
  await page.locator('#path-station-btn').click();
  const map = await page.locator('#map').boundingBox();
  const sheet = await panel(page).boundingBox();
  expect(map.height).toBeGreaterThanOrEqual(200);
  expect(sheet.y).toBeGreaterThanOrEqual(map.y + map.height - 1);
  for (const sel of ['html', '#path-panel']) {
    expect(await page.locator(sel).evaluate(e => e.scrollWidth - e.clientWidth), sel).toBeLessThanOrEqual(0);
  }
  // "close" stays at the top of the sheet while it scrolls: one tap
  await panel(page).evaluate(e => { e.scrollTop = e.scrollHeight; });
  const close = await page.locator('#path-close').boundingBox();
  const top = await panel(page).boundingBox();
  expect(close.y - top.y).toBeLessThan(24);
});
