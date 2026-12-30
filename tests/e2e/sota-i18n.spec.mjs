// The SOTA Alerts Map in German and English (#108 C3): it starts in the
// browser's language, the header switch changes the page, the map's layer
// names and the lists (and is remembered); the saved base layer keeps its
// stored (English) name. API and tiles stubbed, as in sota-alerts.spec.
import { test, expect } from './fixtures.mjs';

const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const TILE_HOSTS = /^https:\/\/([a-c]\.tile\.opentopomap\.org|tile\.openstreetmap\.org|mapsneu\.wien\.gv\.at)\//;
const at = h => new Date(Date.now() + h * 3600_000).toISOString().slice(0, 19);
const ALERTS = [{ id: 1, dateActivated: at(3), associationCode: 'OE', summitCode: 'WI-001', summitDetails: 'Hermannskogel',
  frequency: '145.500-fm', comments: 'e2e', activatingCallsign: 'OE1ABC/P', activatorName: 'Test', posterCallsign: 'OE1ABC' }];

async function stub(page) {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await page.route('https://api2.sota.org.uk/**', route => {
    const path = new URL(route.request().url()).pathname;
    return path === '/api/alerts' ? route.fulfill({ json: ALERTS }) : route.fulfill({ status: 404, json: {} });
  });
}

test('German for a German browser; the switch changes texts, layer names and lists, and is remembered', async ({ page }) => {
  await stub(page);
  await page.goto('tools/sota-alerts/'); // locale de-AT
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('#stats')).toHaveText('1 Alerts · 1 Gipfel auf der Karte · 0 eigene');
  await expect(page.locator('#btn-refresh-alerts')).toHaveText('Alerts aktualisieren');
  await expect(page.locator('#alerts-age')).toContainText('Alerts von');
  await expect(page.locator('.leaflet-control-layers-base label')).toHaveText(
    ['Gelände (OpenTopoMap)', 'Wandern (Maptoolkit)', 'Straßen (OpenStreetMap)', 'Österreich (basemap.at)']);
  await expect(page.locator('.leaflet-control-attribution')).toContainText('Kartendaten');

  // a base layer chosen in German is saved under its stored name
  await page.locator('.leaflet-control-layers').hover();
  await page.getByLabel('Straßen (OpenStreetMap)').check();
  expect(await page.evaluate(() => Object.values(localStorage).includes('Streets (OpenStreetMap)'))).toBe(true);

  await page.locator('#lang-toggle button[data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 1 summits on map · 0 yours');
  await expect(page.locator('#btn-refresh-alerts')).toHaveText('refresh alerts');
  await expect(page.locator('.leaflet-control-layers-list')).toContainText('Streets (OpenStreetMap)');
  await expect(page.locator('.leaflet-control-attribution')).not.toContainText('Kartendaten');
  // the chosen layer is still the one shown
  await expect(page.getByLabel('Streets (OpenStreetMap)')).toBeChecked();

  await page.reload();
  await expect(page.locator('#btn-refresh-alerts')).toHaveText('refresh alerts');
  await expect(page.getByLabel('Streets (OpenStreetMap)')).toBeChecked();
});

test('the popup and the help in German', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'hover popup: desktop');
  await stub(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toContainText('1 Gipfel auf der Karte');
  await page.locator('.leaflet-marker-icon').first().click();
  await expect(page.locator('.sota-popup')).toContainText('als Bezug setzen');
  await expect(page.locator('.sota-popup')).toContainText('diesen Gipfel anheften');
  await page.locator('#btn-help').click();
  await expect(page.locator('#help-dlg .help-content[lang="de"]')).toBeVisible();
  await expect(page.locator('#help-dlg .help-content[lang="en"]')).toBeHidden();
  // the build at the foot of the help (build-info.js from build_site.py)
  await expect(page.locator('#build-line')).toContainText(/commit (dev|[0-9a-f]{7})/);
});

test('the groups of the toolbar, their buttons and the start of the help in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await stub(page);
  await page.goto('tools/sota-alerts/');
  const texts = {
    'btn-group-filters': ['Filter', 'filters'], 'btn-group-summits': ['Gipfel', 'summits'], 'btn-toggle-list': ['Liste', 'list'],
    'btn-group-share': ['Teilen', 'share'], 'btn-refresh-summits': ['Gipfeldaten neu laden', 'reload summit data'],
    'summit-search': ['Suchen und anheften', 'find and pin'], 'btn-toggle-all-summits': ['Alle Gipfel', 'all summits'],
    'btn-share': ['Link zu dieser Ansicht kopieren', 'copy link to this view'],
    'btn-open-sotlas': ['diesen Ausschnitt auf sotl.as öffnen ↗', 'open this area on sotl.as ↗'],
    'callsigns-input': ['eigene Rufzeichen hervorheben', 'highlight my callsign(s)'],
    'github-link': ['Quellcode auf GitHub (öffnet in neuem Tab)', 'source code on GitHub (opens in a new tab)'],
    'btn-locate': ['eigener Standort', 'locate me'],
  };
  const start = ['inoffiziell · verwendet die öffentliche API von SOTA, nicht mit der SOTA Association verbunden',
    "unofficial · uses SOTA's public API, not affiliated with the SOTA Association"];
  await expect(page.locator('#stats')).toContainText('Alerts');
  // open: a closed group's controls have no name for assistive technology
  await page.locator('#btn-group-summits').click();
  await expect(page.locator('#summits-panel')).toHaveClass(/\bshow\b/);
  await page.locator('#btn-toggle-list').click();
  for (const i of [0, 1]) {
    // "share" is a menu: a click outside (the help) closes it
    await page.locator('#btn-group-share').click();
    await expect(page.locator('#share-panel')).toHaveClass(/\bshow\b/);
    for (const [id, t] of Object.entries(texts)) await expect(page.locator(`#${id}`), id).toHaveAccessibleName(t[i]);
    await page.locator('#btn-help').click();
    await expect(page.locator(`#help-dlg .help-content[lang="${['de', 'en'][i]}"] > :first-child`)).toHaveText(start[i]);
    await page.locator('#help-close').click();
    if (i === 0) await page.locator('#lang-toggle button[data-lang="en"]').click();
  }
});

test('controls: "Bedienung" folds the area above the map in, with the signs in German', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sota-alerts-band-filter', '["40m"]'));
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await page.route('https://api2.sota.org.uk/**', route => {
    if (new URL(route.request().url()).pathname !== '/api/alerts') return route.fulfill({ status: 404, json: {} });
    return ++calls === 2 ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' }) : route.fulfill({ json: ALERTS });
  });
  await page.goto('tools/sota-alerts/'); // locale de-AT
  await expect(page.locator('#alerts-age')).toContainText('Alerts von');
  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#alerts-age')).toContainText('Aktualisieren fehlgeschlagen');
  const button = page.locator('#btn-controls');
  await expect(button).toHaveAccessibleName('Bedienung');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toHaveAccessibleName('Bedienung');
  await expect(page.locator('#fold-filter [aria-hidden="true"]')).toHaveText('Filter');
  await expect(page.locator('#fold-filter .visually-hidden')).toHaveText('Filter gesetzt');
  await expect(page.locator('#fold-stale [aria-hidden="true"]')).toHaveText('⚠ alt');
  await expect(page.locator('#fold-stale .visually-hidden')).toHaveText(/^⚠ Alerts von .+ \(Aktualisieren fehlgeschlagen\)$/);
  await expect(page.locator('#fold-count')).toHaveText('0 Alerts'); // 40m: no alert
});

// The card in German (#403): the other zone with "lokal", its date only on
// another day (Vienna, UTC+1 in December); each button is one line of text.
test('the card in German: the date of each alert, "lokal" below it, and buttons without a break inside', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  const dated = ['2027-12-17T14:05:00Z', '2027-12-17T23:30:00Z'].map((d, i) => ({ ...ALERTS[0], id: i + 1, dateActivated: d }));
  await page.route('https://api2.sota.org.uk/**', route => {
    const path = new URL(route.request().url()).pathname;
    return path === '/api/alerts' ? route.fulfill({ json: dated }) : route.fulfill({ status: 404, json: {} });
  });
  await page.goto('tools/sota-alerts/'); // locale de-AT, Europe/Vienna
  await expect(page.locator('#stats')).toContainText('1 Gipfel auf der Karte');
  await page.locator('.leaflet-marker-icon').first().focus();
  await page.keyboard.press('Enter');
  const popup = page.locator('.leaflet-popup .sota-popup');
  await expect(popup.locator('.alert-time')).toHaveText(['2027-12-17 14:05Z', '2027-12-17 23:30Z']);
  await expect(popup.locator('.alert-time-other')).toHaveText(['lokal 15:05', 'lokal 2027-12-18 00:30']);
  // the lines of the text of each button
  const buttons = await popup.locator('button').evaluateAll(bs => bs.map(b => {
    const r = document.createRange();
    r.selectNodeContents(b);
    return [b.textContent, new Set([...r.getClientRects()].map(x => Math.round(x.top))).size];
  }));
  expect(buttons).toEqual([['als Bezug setzen', 1], ['diesen Gipfel anheften', 1]]);
});
