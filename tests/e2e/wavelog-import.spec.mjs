// The Wavelog import page (tools/wavelog-import/, issue #82) against a
// stubbed instance (https://wl.example.org/api/v2/…): errors next to their
// field, the import in pages, the token cleared afterwards, the result in
// the shared callsign store and read by Netlog, erasing. Synthetic
// callsigns (OE0QX…) and fictitious names only.
import { test, expect } from './fixtures.mjs';

// the sessions screen: the back link in a session, nothing to click when it is open already
const toSessions = async page => { const b = page.locator('#btn-sessions'); if (await b.isVisible() && /\/series$/.test(await b.getAttribute('href'))) await b.click(); };

const HOST = 'https://wl.example.org';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type,accept', 'access-control-allow-methods': 'GET,OPTIONS' };

const qso = (id, call, date, extra = {}) => ({ id, station_id: 1, call, band: '20m', mode: 'SSB', submode: null, qso_date: `${date} 12:00:00`, gridsquare: '', name: '', qth: '', ...extra });
const PAGES = {
  1: [qso(12, 'OE0QXA', '2026-03-01', { name: 'Anna Beispiel', qth: 'Graz', gridsquare: 'JN77' }), qso(11, 'OE0QXB', '2026-02-01')],
  2: [qso(10, 'OE0QXA', '2026-01-01'), qso(9, 'OE0QXC', '2025-12-01', { name: 'Carl Muster' })],
};

async function stub(page, { token = 'wl2_good', seen = [] } = {}) {
  await page.route(`${HOST}/api/v2/**`, route => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const url = new URL(req.url());
    seen.push(`${url.pathname}${url.search}`);
    const json = (status, body) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (req.headers().authorization !== `Bearer ${token}`) return json(401, { error: { code: 'invalid_token', message: 'no' } });
    if (url.pathname.endsWith('/logbook')) return json(200, { data: [{ id: 3, name: 'Contest', active: true, station_ids: [1, 4] }] });
    if (url.pathname.endsWith('/token')) return json(200, { data: { scopes: ['logbook:read', 'qso:read'] } });
    if (url.pathname.endsWith('/qso')) {
      const page = Number(url.searchParams.get('page'));
      return json(200, { data: PAGES[page] || [], meta: { page, per_page: 2, count: 2, total: 4, total_pages: 2, has_more: page < 2 } });
    }
    return json(404, { error: { code: 'not_found', message: 'x' } });
  });
}

async function open(page) {
  await page.goto('tools/wavelog-import/');
  await expect.poll(() => page.evaluate(() => globalThis.WAVELOG_IMPORT_READY === true)).toBe(true);
}

test('errors stay next to their field and nothing is imported', async ({ page, browserName, expectConsoleError }) => {
  // the browser's own line for a refused request (Firefox logs none)
  if (browserName !== 'firefox') expectConsoleError(/Failed to load resource.*401/);
  await stub(page);
  await open(page);
  await page.locator('#wl-url').fill('http://wl.example.org');
  await page.locator('#wl-token').fill('wl2_bad');
  await page.locator('#btn-logbooks').click();
  await expect(page.locator('#wl-url-err')).toContainText('keine brauchbare Adresse');
  await page.locator('#wl-url').fill(HOST);
  await page.locator('#btn-logbooks').click();
  await expect(page.locator('#wl-token-err')).toContainText('abgelehnt');
  await expect(page.locator('#wl-token')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#import-card')).toBeHidden();
  await expect(page.locator('#wl-sources')).toContainText('Noch nichts importiert');
});

test('import a logbook page by page; token not kept; Netlog reads the result; erase', async ({ page }) => {
  const seen = [];
  await stub(page, { seen });
  await open(page);
  await page.locator('#wl-url').fill(`${HOST}/`);
  await page.locator('#wl-token').fill('wl2_good');
  await page.locator('#btn-logbooks').click();
  await expect(page.locator('#import-card')).toBeVisible();
  await expect(page.locator('#wl-logbook')).toHaveText('Contest (2 Stationsstandorte)');
  await expect(page.locator('#wl-stations')).toContainText('2 Stationsstandorte');
  await page.locator('#lang-toggle button[data-lang=en]').click();
  await expect(page.locator('#wl-logbook')).toHaveText('Contest (2 station locations)');
  await page.locator('#lang-toggle button[data-lang=de]').click();
  await page.locator('#btn-import').click();
  await expect(page.locator('#wl-status')).toContainText('Fertig: 4 QSOs, 3 Rufzeichen');
  await expect(page.locator('#wl-token')).toHaveValue('');
  await expect(page.locator('#wl-sources')).toContainText('Wavelog wl.example.org – Contest');
  expect(seen.filter(u => u.includes('/qso'))).toEqual([
    '/api/v2/qso?station_id=1%2C4&page=1&per_page=1000&format=json',
    '/api/v2/qso?station_id=1%2C4&page=2&per_page=1000&format=json',
  ]);
  // the token is nowhere in the page's storage
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toContain('wl2_good');

  // Netlog (same origin, same store) reads it offline
  await page.goto('tools/netlog/');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await toSessions(page);
  await page.locator('#btn-lists-open').click();
  const rows = page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('Wavelog-Import');
  await expect(rows.first().locator('[data-act=replace]')).toHaveCount(0);   // refreshed by the import, not by a file
  await page.keyboard.press('Escape');
  await page.locator('#btn-new-session').click();
  await page.locator('#session-form.show').waitFor();
  await page.locator('#sf-own').fill('OE0QXZ');
  await page.locator('#session-form button[type=submit]').click();
  await page.locator('#checkin-call').fill('OE0QXA');
  await expect(page.locator('#checkin-info')).toContainText('Anna Beispiel');
  await expect(page.locator('#checkin-info')).toContainText('Graz');
  await expect(page.locator('#checkin-info')).toContainText('2 QSO, 2026-03-01');

  // the page opens the same shared dialog, and erasing there is the same
  await page.goto('tools/wavelog-import/');
  await expect.poll(() => page.evaluate(() => globalThis.WAVELOG_IMPORT_READY === true)).toBe(true);
  await page.locator('#btn-lists').click();
  await expect(page.locator('#callsign-lists-dlg .cl-shared')).toContainText('Gemeinsam für alle Tools');
  // this page passes no callsign list: the dialog loads the Austrian one itself
  await expect(page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr').last().locator('td.cl-num')).not.toHaveText('0');
  await expect(page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  page.on('dialog', d => d.accept());
  await page.locator('#wl-sources button[data-erase]').click();
  await expect(page.locator('#wl-sources')).toContainText('Noch nichts importiert');
  await page.locator('#btn-lists').click();
  await expect(page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr')).toHaveCount(1);
});

test('a token without the needed scope is named in the message', async ({ page, browserName, expectConsoleError }) => {
  if (browserName !== 'firefox') expectConsoleError(/Failed to load resource.*403/);
  await page.route(`${HOST}/api/v2/**`, route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    return route.fulfill({ status: 403, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ error: { code: 'insufficient_scope', message: 'x', details: { required_scope: 'logbook:read' } } }) });
  });
  await open(page);
  await page.locator('#wl-url').fill(HOST);
  await page.locator('#wl-token').fill('wl2_x');
  await page.locator('#btn-logbooks').click();
  await expect(page.locator('#wl-token-err')).toContainText('logbook:read');
});

test('the address is saved on this page and is what Netlog\'s Wavelog station link opens; Netlog has no form for it', async ({ page }) => {
  await open(page);
  await page.locator('#wl-url').fill('not an address');
  await page.locator('#wl-url').blur();
  await expect(page.locator('#wl-url-err')).toContainText('keine brauchbare Adresse');
  await page.locator('#wl-url').fill('https://wl.example.org');
  await page.locator('#wl-url').blur();
  await expect(page.locator('#wl-url')).toHaveValue('https://wl.example.org/');
  await expect(page.locator('#wl-url-err')).toHaveText('');
  expect(await page.evaluate(() => localStorage.getItem('oe1ebg-netlog-wavelog'))).toContain('https://wl.example.org/');

  await page.goto('tools/netlog/');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await toSessions(page);
  await expect(page.locator('#wavelog-url')).toHaveCount(0);
  await page.locator('#btn-new-session').click();
  await page.locator('#session-form.show').waitFor();
  await page.locator('#sf-own').fill('OE0QXZ');
  await page.locator('#session-form button[type=submit]').click();
  await page.locator('#checkin-call').fill('OE0QXA');
  await page.locator('#checkin-name').press('Enter');
  await page.locator('#roster button.person').first().click();
  await expect(page.locator('#station-links a[href="https://wl.example.org/"]')).toHaveText('Wavelog ↗');
});

test('the token must be a v2 token (wl2_…): refused before any request; extra scopes are pointed out', async ({ page }) => {
  const seen = [];
  await page.route(`${HOST}/api/v2/**`, route => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    seen.push(req.url());
    const json = body => route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (req.url().includes('/logbook')) return json({ data: [{ id: 1, name: 'Home', station_ids: [1] }] });
    return json({ data: { scopes: ['logbook:read', 'qso:read', 'qso:write', 'station:delete'] } });
  });
  await open(page);
  await expect(page.locator('#wl-token-note')).toContainText('speichert das Token nicht');
  await expect(page.locator('#wl-token-hint')).toContainText('wl2_');
  await expect(page.locator('#wl-token-hint')).toContainText('logbook:read');
  await expect(page.locator('#wl-token-hint')).toContainText('qso:read');
  await page.locator('#wl-url').fill(HOST);
  await page.locator('#wl-token').fill('0123456789abcdef');          // an old v1 key
  await page.locator('#btn-logbooks').click();
  await expect(page.locator('#wl-token-err')).toContainText('kein API-v2-Token');
  expect(seen).toEqual([]);
  await page.locator('#wl-token').fill('wl2_broad');
  await page.locator('#btn-logbooks').click();
  await expect(page.locator('#wl-status')).toContainText('qso:write, station:delete');
  await expect(page.locator('#wl-status')).toHaveClass(/ok/);
});

// No page-wide sideways scroll at 320 CSS px (WCAG 1.4.10).
test('reflow: start, an error and a finished import fit 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await stub(page);
  await open(page);
  const fits = async what => expect(await page.evaluate(() => document.documentElement.scrollWidth), what).toBeLessThanOrEqual(320);
  await fits('start');
  await page.locator('#wl-url').fill('not an address');
  await page.locator('#wl-url').blur();
  await expect(page.locator('#wl-url-err')).toContainText('keine brauchbare Adresse');
  await fits('error');
  await page.locator('#wl-url').fill(HOST);
  await page.locator('#wl-token').fill('wl2_good');
  await page.locator('#btn-logbooks').click();
  await page.locator('#btn-import').click();
  await expect(page.locator('#wl-status')).toContainText('Fertig');
  await fits('after the import');
});
