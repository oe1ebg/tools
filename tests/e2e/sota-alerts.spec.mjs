// SOTA Alerts Map (/tools/sota-alerts/), hermetic: the live SOTA API and the map
// tile servers are stubbed with page.route() (registered after the
// fixture's catch-all, so they take precedence), so the test never depends
// on api2.sota.org.uk or a tile server being up.
import { test, expect } from './fixtures.mjs';
import { AXE, chromiumForcedColors, requireAxe } from './axe.mjs';

// The map follows the browser's language (de-AT here: German); these tests
// read the English texts (sota-i18n.spec.mjs covers German).
test.beforeEach(({ page }) => page.addInitScript(() => { try { localStorage.setItem('oe1ebg-sota-lang', 'en'); } catch { /* blocked */ } }));

// 1x1 transparent PNG for every map tile.
const TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const TILE_HOSTS = /^https:\/\/([a-c]\.tile\.opentopomap\.org|tile\.openstreetmap\.org|mapsneu\.wien\.gv\.at)\//;

function alertsIn(hours) {
  const at = h => new Date(Date.now() + h * 3600_000).toISOString().slice(0, 19);
  return [
    // in the build-time summit lookup (data/summit-lookup.json)
    { id: 1, dateActivated: at(hours), associationCode: 'OE', summitCode: 'WI-001', summitDetails: 'Hermannskogel',
      frequency: '145.500-fm', comments: 'e2e', activatingCallsign: 'OE1ABC/P', activatorName: 'Test', posterCallsign: 'OE1ABC' },
    // not in the lookup: resolved through the (stubbed) per-summit API
    { id: 2, dateActivated: at(hours + 2), associationCode: 'ZZ', summitCode: 'TE-001', summitDetails: 'Test Peak',
      frequency: '7.032-cw', comments: '', activatingCallsign: 'OE3XYZ', activatorName: '', posterCallsign: 'OE3XYZ' },
  ];
}

// A small bundled summit list (data/summit-lookup.json), in place of the
// built one: OE/WI-001 of alertsIn(), a summit for the search ("test"), a
// name with an umlaut, and summits near and far from each other.
const LOOKUP = [
  ['OE/WI-001', 48.2697, 16.2939, 'Hermannskogel', 542, 1, null],
  ['ZZ/TE-002', 47.6, 15.6, 'Test Two', 800, 2, null],
  ['OE/NO-001', 47.7672, 15.8064, 'Schneeberg - Klosterwappen', 2076, 10, null],
  ['OE/NO-002', 47.8297, 15.2131, 'Ötscher', 1893, 10, null],
  ['OE/NO-003', 47.72, 15.74, 'Schneealpe Nord', 1500, 6, null],
  ['OE/ST-003', 47.0, 14.0, 'Schneekogel', 1700, 6, null],
];
const stubLookup = page => page.route('**/data/summit-lookup.json', route => route.fulfill({ json: LOOKUP }));

test('renders stubbed alerts on the map', async ({ page }) => {
  const api = [];
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await page.route('https://api2.sota.org.uk/**', route => {
    const url = new URL(route.request().url());
    api.push(url.pathname);
    if (url.pathname === '/api/alerts') return route.fulfill({ json: alertsIn(3) });
    if (url.pathname === '/api/summits/ZZ/TE-001') {
      return route.fulfill({ json: { name: 'Test Peak', altM: 1000, points: 4, latitude: 47.5, longitude: 15.5, locator: 'JN77SM' } });
    }
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto('tools/sota-alerts/');
  await expect(page).toHaveTitle(/SOTA/);
  await expect(page.locator('#map.leaflet-container')).toBeVisible();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(page.locator('#warnings')).toBeEmpty();
  // OE/WI-001 comes from the build-time lookup, only ZZ/TE-001 from the API
  expect(api.sort()).toEqual(['/api/alerts', '/api/summits/ZZ/TE-001']);
});

test('reference, filters, search, pins, popups and a shared link', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'desktop layout: list and filters visible without the phone toggle');
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await stubLookup(page);
  await page.route('https://api2.sota.org.uk/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/alerts') {
      const alerts = alertsIn(3);
      alerts[1].comments = '<b>not bold</b>'; // data, shown as text
      return route.fulfill({ json: alerts });
    }
    if (path === '/api/summits/ZZ/TE-001') {
      return route.fulfill({ json: { name: 'Test Peak', altM: 1000, points: 4, latitude: 47.5, longitude: 15.5, locator: 'JN77SM' } });
    }
    if (path === '/api/summits/ZZ/TE-002') {
      return route.fulfill({ json: { name: 'Test Two', altM: 800, points: 2, latitude: 47.6, longitude: 15.6, locator: null } });
    }
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto('tools/sota-alerts/');
  const stats = page.locator('#stats');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');

  // the list: a row click sets the reference, the other row shows its distance
  await page.locator('#btn-toggle-list').click();
  const rows = page.locator('#list-items .list-item');
  await expect(rows).toHaveCount(2);
  await rows.filter({ hasText: 'OE/WI-001' }).click();
  await expect(page.locator('#ref-indicator')).toContainText('(OE/WI-001)');
  await expect(page.locator('#list-items .list-section-title')).toContainText('sorted by distance to');
  await expect(rows.filter({ hasText: 'ZZ/TE-001' }).locator('.ref-diff')).toHaveText(/^\d+\.\d km, \+?-?\d+ m from reference \(.+\)$/);
  await expect(rows.filter({ hasText: 'OE/WI-001' })).toHaveAttribute('aria-pressed', 'true');

  // band filter
  await openGroups(page, ['btn-group-filters']); // fully open: the driver also clicks a label still clipped
  await page.locator('#band-checks label', { hasText: /^40m$/ }).click();
  await expect(stats).toHaveText('1 alerts · 1 summits on map · 0 yours');
  await expect(page.locator('#btn-group-filters')).toHaveText('filters (1)');
  await page.locator('#btn-clear-bandmode').click();
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');

  // own callsign
  await page.locator('#callsigns-input').fill('oe3xyz/p');
  await page.locator('#callsigns-input').press('Tab');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 1 yours');

  // search and pin: choosing a summit without a marker pins it
  await openGroups(page, ['btn-group-summits']);
  await page.locator('#summit-search').fill('test');
  const result = page.locator('#summit-pop .ac-item', { hasText: 'ZZ/TE-002' });
  await expect(result).toContainText('Test Two');
  await expect(page.locator('#search-status')).toHaveText('0 alerts, 1 summit found');
  await result.click();
  await expect(page.locator('#summit-pop')).toBeHidden();
  await expect(page.locator('#candidates-items')).toContainText('pinned summits');
  await expect(page.locator('#candidates-items .list-item')).toContainText('Test Two');
  await expect(stats).toHaveText('2 alerts · 3 summits on map · 1 yours');
  // the groups closed again: the map gets its room back for the popup
  for (const id of ['btn-group-filters', 'btn-group-summits']) await page.locator(`#${id}`).click();
  await expect(page.locator('#filters-panel')).toBeHidden();
  await expect(page.locator('#summits-panel')).toBeHidden();

  // a marker's popup: text from the API stays text; its buttons work
  // (from the keyboard: the marker can sit under the attribution control)
  await page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]').focus();
  await page.keyboard.press('Enter');
  // (the card of the chosen search result fades out meanwhile)
  const popup = page.locator('.leaflet-popup .sota-popup', { hasText: 'ZZ/TE-001' });
  await expect(page.locator('.leaflet-popup :focus')).toHaveCount(1); // focus moved into the popup
  await expect(popup.locator('.popup-title')).toHaveText('Test Peak');
  await expect(popup).toContainText('ZZ/TE-001');
  await expect(popup.locator('.comment')).toHaveText('<b>not bold</b>');
  await expect(popup.getByRole('link', { name: 'sotl.as ↗' })).toHaveAttribute('href', 'https://sotl.as/summits/ZZ/TE-001');
  await expect(popup.locator('.ref-diff')).toContainText('from reference');
  await popup.getByRole('button', { name: 'set as reference' }).click();
  await expect(page.locator('#ref-indicator')).toContainText('reference: Test Peak (ZZ/TE-001)');

  // the pinned summit's "remove pin"
  await page.locator('#candidates-items').getByRole('button', { name: 'remove pin' }).click();
  await expect(page.locator('#candidates-items')).toBeEmpty();
  await expect(page.locator('#warnings')).toBeEmpty();

  // a shared link: reference (pinned too), pin and band filter applied,
  // query stripped; ZZ/TE-002 is in no cache, so it comes from the API
  await page.goto('tools/sota-alerts/?ref=ZZ/TE-001&pins=ZZ/TE-002&bands=40m');
  await expect(page.locator('#ref-indicator')).toContainText('reference: Test Peak (ZZ/TE-001)');
  await expect(stats).toHaveText('1 alerts · 2 summits on map · 1 yours');
  await expect(page.locator('#candidates-items .list-item')).toHaveCount(2);
  await expect(page).toHaveURL(/\/tools\/sota-alerts\/$/);
  await expect(page.locator('#warnings')).toBeEmpty();
});

// Request deadlines, stale searches, failed refreshes and shared-link
// limits (#13). `held` requests stay open until the test releases them,
// like a slow or hung server.
function stubSota(page, handlers) {
  return page.route('https://api2.sota.org.uk/**', route => {
    const handler = handlers[new URL(route.request().url()).pathname];
    if (handler) return handler(route);
    return route.fulfill({ status: 404, json: {} });
  });
}
const summitJson = { name: 'Test Peak', altM: 1000, points: 4, latitude: 47.5, longitude: 15.5, locator: 'JN77SM' };
const searchHit = (code, name) => [{ summitCode: code, name, altM: 800, points: 2, latitude: 47.6, longitude: 15.6, locator: null }];
// Answering a request the page has aborted meanwhile throws; that's expected.
const release = (route, json) => route.fulfill({ json }).catch(() => {});
const AGE = /^alerts as of \d{4}-\d\d-\d\d \d\d:\d\dZ$/;
// Below 768 px the date range is part of "filters" (#372).
async function showRange(page) {
  if (await page.locator('#range-from').isVisible()) return;
  await page.locator('#btn-group-filters').click();
  await expect(page.locator('#filters-panel')).toHaveClass(/\bshow\b/); // fully open: nothing moves any more
}

test('a hung alerts request runs into the deadline; refresh works afterwards', async ({ page }) => {
  await page.clock.install();
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => { if (++calls > 1) return route.fulfill({ json: alertsIn(3) }); }, // the first one never answers
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect.poll(() => calls).toBe(1);
  const refresh = page.locator('#btn-refresh-alerts');
  await expect(refresh).toBeDisabled(); // start-up is still loading
  await page.clock.fastForward('00:25');
  await expect(page.locator('#warnings')).toContainText('could not load SOTA alerts (timed out after 20 s)');
  await expect(page.locator('#stats')).toHaveText('0 alerts · 0 summits on map · 0 yours');
  await expect(refresh).toBeEnabled();
  await refresh.click();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(page.locator('#warnings')).toBeEmpty();
  await expect(page.locator('#alerts-age')).toHaveText(AGE);
});

test('a failed refresh keeps the last-known alerts, marked as such', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    // the second answer is broken (an HTML error page, as a busy server sends)
    '/api/alerts': route => (++calls === 2
      ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
      : route.fulfill({ json: alertsIn(3) })),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  const stats = page.locator('#stats');
  const age = page.locator('#alerts-age');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(age).toHaveText(AGE);
  await expect(age).not.toHaveClass(/stale/);

  const refresh = page.locator('#btn-refresh-alerts');
  await refresh.click();
  await expect(page.locator('#warnings')).toContainText('could not refresh SOTA alerts (alerts request failed: not a JSON response). The map still shows the alerts loaded at');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(age).toHaveClass(/stale/);
  await expect(age).toHaveText(/^⚠ alerts as of .+ \(refresh failed\)$/);
  await expect(refresh).toBeEnabled();

  // the next refresh succeeds: fresh again, the warning gone
  await refresh.click();
  await expect(age).not.toHaveClass(/stale/);
  await expect(age).toHaveText(AGE);
  await expect(page.locator('#warnings')).toBeEmpty();
  expect(calls).toBe(3);
});

// The view of the map (#370), as Leaflet keeps it on each move (also a
// programmatic one): an unchanged stored view means the map did not move.
const storedView = page => page.evaluate(() => JSON.parse(localStorage.getItem('sota-alerts-map-view')));
// Waits until the view stops moving (fitBounds can animate) and returns it.
async function settledView(page) {
  let view;
  await expect(async () => {
    view = await storedView(page);
    await page.waitForTimeout(300);
    expect(view).not.toBeNull();
    expect(await storedView(page)).toEqual(view);
  }).toPass();
  return view;
}
// The stub alerts are on OE/WI-001 (48.27, 16.29) and ZZ/TE-001 (47.5, 15.5).
const framesMarkers = v => v.lat > 47.5 && v.lat < 48.3 && v.lng > 15.5 && v.lng < 16.3 && v.zoom <= 11;
const FAR_VIEW = { lat: 40, lng: -3, zoom: 6 };
const keepView = (page, view) => page.addInitScript(v => localStorage.setItem('sota-alerts-map-view', JSON.stringify(v)), view);

test('a successful refresh keeps the centre and zoom', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => { calls++; return route.fulfill({ json: alertsIn(3) }); },
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const framed = await settledView(page);
  expect(framesMarkers(framed)).toBe(true); // a first visit frames the markers

  // the operator zooms out and pans with the keyboard (Leaflet's map keys)
  await page.locator('#map').focus();
  await page.keyboard.press('-');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => storedView(page)).not.toEqual(framed);
  const own = await settledView(page);

  await page.locator('#btn-refresh-alerts').click();
  await expect.poll(() => calls).toBe(2);
  await expect(page.locator('#btn-refresh-alerts')).toBeEnabled();
  await expect(page.locator('#alerts-age')).toHaveText(AGE);
  await page.waitForTimeout(1000); // room for a late fitBounds animation
  expect(await storedView(page)).toEqual(own);
});

test('the first successful load frames the markers when the start failed', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => (++calls === 1
      ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
      : route.fulfill({ json: alertsIn(3) })),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#warnings')).toContainText('could not load SOTA alerts');
  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect.poll(async () => framesMarkers((await storedView(page)) || {})).toBe(true);
});

test('after a failed start, a view the operator chose stays after the first successful refresh', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => (++calls === 1
      ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
      : route.fulfill({ json: alertsIn(3) })),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#warnings')).toContainText('could not load SOTA alerts');
  await page.locator('#map').focus();
  await page.keyboard.press('+');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => storedView(page)).not.toBeNull();
  const own = await settledView(page);

  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(page.locator('#btn-refresh-alerts')).toBeEnabled();
  await page.waitForTimeout(1000); // room for a late fitBounds animation
  expect(await storedView(page)).toEqual(own);
});

test('after a failed start, "locate me" chooses a view that stays after the first successful refresh', async ({ page, context }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => (++calls === 1
      ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
      : route.fulfill({ json: alertsIn(3) })),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#warnings')).toContainText('could not load SOTA alerts');
  // granted only now: with it at the start, the start would locate by itself
  await context.setGeolocation({ latitude: 40, longitude: -3.7 });
  await context.grantPermissions(['geolocation']);
  await page.locator('#btn-locate').click();
  await expect.poll(() => storedView(page)).toEqual({ lat: 40, lng: -3.7, zoom: 9 });

  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(page.locator('#btn-refresh-alerts')).toBeEnabled();
  await page.waitForTimeout(1000); // room for a late fitBounds animation
  expect(await storedView(page)).toEqual({ lat: 40, lng: -3.7, zoom: 9 });
});

test('a kept view stays at the start; a date change and "today" keep the view', async ({ page }) => {
  // the page at 10:00 UTC and the alerts at 12:00 and 14:00 of the same day,
  // so "today" keeps both markers at any real time of day
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
  await page.clock.setFixedTime(new Date(`${today}T10:00:00Z`));
  const alerts = alertsIn(0).map((a, i) => ({ ...a, dateActivated: `${today}T${12 + 2 * i}:00:00` }));
  await keepView(page, FAR_VIEW);
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: alerts }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  expect(await settledView(page)).toEqual(FAR_VIEW);

  await showRange(page);
  const from = page.locator('#range-from');
  await from.fill(yesterday);
  await from.press('Tab');
  await expect(from).toHaveValue(yesterday);
  await page.waitForTimeout(1000); // room for a late fitBounds animation
  expect(await storedView(page)).toEqual(FAR_VIEW);

  await page.locator('#btn-today').click();
  await expect(from).toHaveValue(today);
  // the markers are still there, so a framing would move the map
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await page.waitForTimeout(1000);
  expect(await storedView(page)).toEqual(FAR_VIEW);
});

test('after a failed start, a date change keeps the framing owed to the first successful refresh', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => (++calls === 1
      ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
      : route.fulfill({ json: alertsIn(3) })),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#warnings')).toContainText('could not load SOTA alerts');
  await showRange(page);
  const from = page.locator('#range-from');
  await from.fill(new Date(Date.now() - 86400_000).toISOString().slice(0, 10));
  await from.press('Tab');
  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect.poll(async () => framesMarkers((await storedView(page)) || {})).toBe(true);
});

test('a shared link frames the markers, also with a kept view', async ({ page }) => {
  await keepView(page, FAR_VIEW);
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: alertsIn(3) }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/?ref=OE/WI-001');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect.poll(async () => framesMarkers(await storedView(page))).toBe(true);
});

test('summit search without the built-in list: an older search never replaces a newer result or reopens a cleared list', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await page.route('**/data/summit-lookup.json', route => route.fulfill({ json: { summits: [] } }));
  const held = {};
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: [] }),
    '/api/summits/search/test': route => route.fulfill({ json: searchHit('ZZ/TE-002', 'Test Two') }),
    '/api/summits/search/slow': route => { held.slow = route; },
    '/api/summits/search/slower': route => { held.slower = route; },
    '/api/summits/search/slowest': route => { held.slowest = route; },
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('0 alerts · 0 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  const input = page.locator('#summit-search');
  const panel = page.locator('#summit-pop');
  const fresh = panel.locator('.ac-item', { hasText: 'ZZ/TE-002' });
  const stale = panel.locator('.ac-item', { hasText: 'ZZ/TE-009' });

  // the newer search is answered first, the older one afterwards
  await input.fill('slow');
  await expect.poll(() => !!held.slow).toBe(true);
  await input.fill('test');
  await expect(fresh).toBeVisible();
  await release(held.slow, searchHit('ZZ/TE-009', 'Stale'));

  // an older search still running when a cached term is shown again
  await input.fill('slower');
  await expect.poll(() => !!held.slower).toBe(true);
  await input.fill('test'); // from the session cache, no request
  await expect(fresh).toBeVisible();
  await release(held.slower, searchHit('ZZ/TE-009', 'Stale'));

  // the field cut below 2 characters while a search runs
  await input.fill('slowest');
  await expect.poll(() => !!held.slowest).toBe(true);
  await input.fill('s');
  await expect(panel).toBeHidden();
  await release(held.slowest, searchHit('ZZ/TE-009', 'Stale'));

  await page.waitForTimeout(500); // time for a late response to (wrongly) show up
  await expect(panel).toBeHidden();
  await input.fill('test');
  await expect(fresh).toBeVisible();
  await expect(stale).toHaveCount(0);
});

/* ---------- "find and pin": the list under the field (#401) ---------- */

// The view of these tests (1100 × 800, zoom 9): the stub alert on ZZ/TE-001
// (47.5, 15.5) and LOOKUP's summits in Lower Austria are inside, OE/WI-001
// (48.27, 16.29) and OE/ST-003 (47.0, 14.0) outside.
const FIND_VIEW = { lat: 47.6, lng: 15.6, zoom: 9 };
async function openFind(page, { lookup = true } = {}) {
  await page.setViewportSize({ width: 1100, height: 800 });
  await keepView(page, FIND_VIEW);
  const searches = [];
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  if (lookup) await stubLookup(page);
  else await page.route('**/data/summit-lookup.json', route => route.fulfill({ json: { summits: [] } }));
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: alertsIn(3) }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
    '/api/summits/OE/WI-001': route => route.fulfill({ json: { ...summitJson, name: 'Hermannskogel', latitude: 48.2697, longitude: 16.2939 } }),
  });
  await page.route('https://api2.sota.org.uk/api/summits/search/**', route => {
    searches.push(new URL(route.request().url()).pathname);
    return route.fulfill({ json: [
      { summitCode: 'OE/TE-002', name: 'Teststein', altM: 900, points: 2, latitude: 47.65, longitude: 15.65 },
      { summitCode: 'DM/TE-002', name: 'Testberg', altM: 300, points: 1, latitude: 52, longitude: 9 },
    ] });
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  return searches;
}
const findRows = page => page.locator('#summit-pop .ac-item');
const findKeys = page => findRows(page).evaluateAll(rows => rows.map(r => r.dataset.findKey));
const focusedKey = page => page.evaluate(() => document.activeElement.dataset.findKey || document.activeElement.id);
const mapCentre = page => page.evaluate(() => {
  const v = JSON.parse(localStorage.getItem('sota-alerts-map-view'));
  return [v.lat.toFixed(4), v.lng.toFixed(4), v.zoom];
});

test('find and pin: names and references from the bundled list, the keyboard of the list, its name in both languages', async ({ page }) => {
  const searches = await openFind(page);
  const input = page.locator('#summit-search');
  const pop = page.locator('#summit-pop');
  await expect(page.locator('#btn-summit-search')).toHaveCount(0);
  // accents and case do not matter; a reference in each form
  for (const [term, keys] of [['otscher', ['OE/NO-002']], ['OE/NO-001', ['OE/NO-001']], ['no-001', ['OE/NO-001']], ['oeno001', ['OE/NO-001']]]) {
    await input.fill(term);
    await expect.poll(() => findKeys(page), term).toEqual(keys);
  }
  // equal matches: the nearest to the centre of the map first; the count
  await input.fill('schnee');
  await expect.poll(() => findKeys(page)).toEqual(['OE/NO-003', 'OE/NO-001', 'OE/ST-003']);
  await expect(pop.locator('.ac-head')).toHaveText('Summits (3)');
  await expect(page.locator('#search-status')).toHaveText('0 alerts, 3 summits found');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(pop).toHaveAccessibleName('matches');
  // ↓ into the list and on, ↑ back to the field, Esc closes it
  await input.press('ArrowDown');
  expect(await focusedKey(page)).toBe('OE/NO-003');
  await page.keyboard.press('ArrowDown');
  expect(await focusedKey(page)).toBe('OE/NO-001');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect(await focusedKey(page)).toBe('summit-search');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#summits-panel')).toBeVisible(); // Esc in the open list closes only the list
  // Enter chooses the first: not on the map, so it is pinned, and its card opens
  await input.fill('schneealpe');
  await expect.poll(() => findKeys(page)).toEqual(['OE/NO-003']);
  await input.press('Enter');
  await expect(page.locator('.leaflet-popup .popup-title')).toHaveText('Schneealpe Nord');
  await expect(page.locator('.leaflet-popup :focus')).toHaveCount(1);
  await expect(page.locator('#stats')).toHaveText('2 alerts · 3 summits on map · 0 yours');
  // the list says that it is pinned now
  await input.fill('schneealpe');
  await expect(findRows(page).locator('.badge')).toHaveText('pinned');
  // German: the name of the list and the texts
  await page.locator('[data-lang="de"]').click();
  await input.fill('schnee');
  await expect(pop.locator('.ac-head')).toHaveText('Gipfel (3)');
  await expect(pop).toHaveAccessibleName('Treffer');
  await expect(page.locator('#search-status')).toHaveText('0 Alerts, 3 Gipfel gefunden');
  expect(searches).toEqual([]); // the bundled list: no request
});

test('find and pin: alerts by callsign first, with their place; choosing a summit with a marker keeps the view and marks its row; the rings', async ({ page }) => {
  await openFind(page);
  await page.locator('#btn-toggle-list').click();
  const input = page.locator('#summit-search');
  const pop = page.locator('#summit-pop');
  const rings = page.locator('.found-ring');
  // a callsign with a suffix finds the alert of its base call
  await input.fill('OE3XYZ/P');
  await expect(pop.locator('.ac-head')).toHaveText(['Alerts (1)']);
  await expect(findRows(page)).toHaveCount(1);
  await expect(findRows(page).locator('b')).toHaveText('OE3XYZ');
  await expect(findRows(page).locator('.badge')).toHaveText('on the map');
  await input.fill('OE1ABC');
  await expect(findRows(page).locator('.badge')).toHaveText('on the map, outside the view');
  // a ring for each match in the view; the focused or pointed one stronger
  await input.fill('schnee');
  await expect.poll(() => findKeys(page)).toEqual(['OE/NO-003', 'OE/NO-001', 'OE/ST-003']);
  await expect(rings).toHaveCount(2); // OE/ST-003 is outside the view
  const active = page.locator('.found-ring.active');
  await expect(active).toHaveCount(0);
  // the pointer: a stronger ring while it is on a row, none after it leaves
  await findRows(page).nth(1).hover();
  await expect(active).toHaveCount(1);
  await page.mouse.move(1, 1);
  await expect(active).toHaveCount(0);
  // the focus: a stronger ring for the focused row
  await input.press('ArrowDown');
  await expect(active).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(rings).toHaveCount(0);
  // choose the alert on ZZ/TE-001: the card opens, the view stays, its row is marked
  const before = await mapCentre(page);
  await input.fill('OE3XYZ');
  await findRows(page).first().click();
  await expect(page.locator('.leaflet-popup .popup-title')).toHaveText('Test Peak');
  await expect(page.locator('.found-ring.chosen')).toHaveCount(1);
  const row = page.locator('#list-items .list-item', { hasText: 'ZZ/TE-001' });
  await expect(row).toHaveAttribute('aria-current', 'true');
  expect(await mapCentre(page)).toEqual(before);
  // the card closes: the ring and the mark go, the focus is in the field again
  await page.locator('.leaflet-popup-close-button').click();
  await expect(rings).toHaveCount(0);
  await expect(row).not.toHaveAttribute('aria-current', 'true');
  await expect(input).toBeFocused();
  // an alert that the filters hide says so
  await openGroups(page, ['btn-group-filters']);
  await page.locator('#band-checks label', { hasText: /^2m$/ }).click();
  await input.fill('OE3XYZ');
  await expect(findRows(page).locator('.badge')).toHaveText('hidden by the filters');
});

test('find in view: only the summits in the view of the bundled list, nearest first, no request', async ({ page }) => {
  const searches = await openFind(page);
  await page.locator('#btn-area-search').click();
  await expect(page.locator('#summit-pop')).toBeVisible();
  await expect(page.locator('#summit-pop .ac-head')).toHaveText('In view: 4 summits, nearest first');
  await expect.poll(() => findKeys(page)).toEqual(['ZZ/TE-002', 'OE/NO-003', 'OE/NO-001', 'OE/NO-002']);
  await expect(page.locator('.found-ring')).toHaveCount(4);
  await expect(page.locator('#search-status')).toHaveText('4 summits in view');
  // the focus is in the field: ↓ goes into the list
  await page.keyboard.press('ArrowDown');
  expect(await focusedKey(page)).toBe('ZZ/TE-002');
  expect(searches).toEqual([]);
});

test('find and pin without the bundled list: the SOTA API gets no "/", and "find in view" says why it cannot list', async ({ page }) => {
  const searches = await openFind(page, { lookup: false });
  const input = page.locator('#summit-search');
  await input.fill('te');
  await expect(page.locator('#summit-pop .ac-head')).toHaveText(['without the built-in summit list, the summit search needs 3 characters.']);
  await input.fill('OE/TE-002');
  await expect.poll(() => findKeys(page)).toEqual(['OE/TE-002']); // the answer filtered by the whole text
  expect(searches).toEqual(['/api/summits/search/TE-002']);
  await page.locator('#btn-area-search').click();
  await expect(page.locator('#summit-pop .ac-head')).toHaveText('the built-in summit list is not available, so the page cannot list the summits in view.');
  expect(searches).toHaveLength(1);
});

// #421: the rows of the last text stay until the new search has run; Enter
// in that time must not choose one of them.
test('find and pin: Enter right after typing never chooses a row of the text before', async ({ page }) => {
  await openFind(page);
  const input = page.locator('#summit-search');
  const card = page.locator('.leaflet-popup');
  const stats = page.locator('#stats');
  for (const [before, beforeKeys, term, key, title] of [
    ['schnee', ['OE/NO-003', 'OE/NO-001', 'OE/ST-003'], 'hermannskogel', 'OE/WI-001', 'Hermannskogel'],
    ['OE/NO-00', ['OE/NO-001', 'OE/NO-002', 'OE/NO-003'], 'OE/NO-002', 'OE/NO-002', 'Ötscher'],
  ]) {
    await input.fill(before);
    await expect.poll(async () => (await findKeys(page)).sort(), before).toEqual(beforeKeys.sort());
    // the new text and Enter in one task, so the search (120 ms later) has
    // not run yet in any browser: the rows of `before` are still there
    await input.evaluate((field, text) => {
      field.value = text;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    }, term);
    await expect(card).toHaveCount(0);
    await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
    await expect.poll(() => findKeys(page), term).toEqual([key]);
    await input.press('Enter');
    await expect(card.locator('.popup-title')).toHaveText(title);
    await page.locator('.leaflet-popup-close-button').click();
    await expect(card).toHaveCount(0);
  }
});

// #421: the focus goes back from the card to the field, and the list does
// not open again over the map.
test('find and pin: after ✕ and after "set as reference" in the card, the field has the focus and the list stays closed', async ({ page }) => {
  await openFind(page);
  const input = page.locator('#summit-search');
  const pop = page.locator('#summit-pop');
  const card = page.locator('.leaflet-popup');
  const closed = async () => {
    await expect(card).toHaveCount(0);
    await expect(input).toBeFocused();
    await expect(pop).toBeHidden();
    await expect(input).toHaveAttribute('aria-expanded', 'false');
  };
  await input.fill('schneealpe');
  await expect.poll(() => findKeys(page)).toEqual(['OE/NO-003']);
  await input.press('Enter');
  await expect(card.locator('.popup-title')).toHaveText('Schneealpe Nord');
  await page.locator('.leaflet-popup-close-button').click();
  await closed();
  await input.fill('hermannskogel');
  await expect.poll(() => findKeys(page)).toEqual(['OE/WI-001']);
  await input.press('Enter');
  await expect(card.locator('.popup-title')).toHaveText('Hermannskogel');
  await card.getByRole('button', { name: 'set as reference' }).click();
  await closed();
  await expect(page.locator('.sota-pin.reference')).toHaveCount(1);
  // the next input opens the list again
  await input.press('Backspace');
  await expect(pop).toBeVisible();
  await expect.poll(() => findKeys(page)).toEqual(['OE/WI-001']);
});

// #421: without the bundled list, a callsign with a suffix sends nothing
// (the part after "/" is too short), and a failed search keeps the alerts.
test('find and pin without the bundled list: a short part is not sent; a failed search keeps the alerts of a callsign', async ({ page, browserName, expectConsoleError }) => {
  if (browserName !== 'firefox') expectConsoleError(/Failed to load resource.*503/);
  const searches = await openFind(page, { lookup: false });
  await page.route('https://api2.sota.org.uk/api/summits/search/**', route => {
    searches.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 503, json: {} });
  });
  const input = page.locator('#summit-search');
  const pop = page.locator('#summit-pop');
  await input.fill('OE1ABC/P');
  await expect(pop.locator('.ac-head')).toHaveText(['without the built-in summit list, the summit search needs 3 characters.', 'Alerts (1)']);
  await expect.poll(() => findKeys(page)).toEqual(['OE/WI-001']);
  await input.fill('OE1ABC');
  await expect(pop.locator('.ac-head')).toHaveText(['search failed (HTTP 503).', 'Alerts (1)']);
  await expect.poll(() => findKeys(page)).toEqual(['OE/WI-001']);
  await expect(page.locator('#search-status')).toHaveText('search failed (HTTP 503).');
  expect(searches).toEqual(['/api/summits/search/OE1ABC']);
});

test('a shared link: malformed and repeated pins skipped, live lookups capped', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  const live = [];
  await page.route('https://api2.sota.org.uk/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/alerts') return route.fulfill({ json: [] });
    const m = path.match(/^\/api\/summits\/ZZ\/(TE-\d{3})$/);
    if (m) {
      live.push(m[1]);
      return route.fulfill({ json: { ...summitJson, name: `Peak ${m[1]}` } });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  // 12 summits in no lookup, a repeat (other case) and two malformed ones
  const pins = Array.from({ length: 12 }, (_, i) => `ZZ/TE-1${String(i).padStart(2, '0')}`);
  await page.goto(`tools/sota-alerts/?pins=${[...pins, 'zz/te-100', '../../etc', 'nope'].join(',')}`);
  const warnings = page.locator('#warnings');
  await expect(warnings).toContainText('the page skipped 3 pins from the shared link');
  await expect(warnings).toContainText('the page skipped 2 summits from the shared link: not in the built-in summit list, and a shared link looks up at most 10 summits');
  await expect(page.locator('#candidates-items .list-item')).toHaveCount(10);
  expect(live).toHaveLength(10);
});

test('a shared link: the reference comes first, the live-lookup cap never cuts it', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  const live = [];
  await page.route('https://api2.sota.org.uk/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/alerts') return route.fulfill({ json: [] });
    const m = path.match(/^\/api\/summits\/ZZ\/(TE-\d{3})$/);
    if (m) {
      live.push(m[1]);
      return route.fulfill({ json: { ...summitJson, name: `Peak ${m[1]}` } });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  // 12 summits in no lookup, the reference written last
  const pins = Array.from({ length: 12 }, (_, i) => `ZZ/TE-1${String(i).padStart(2, '0')}`);
  await page.goto(`tools/sota-alerts/?pins=${pins.join(',')}&ref=ZZ/TE-200`);
  await expect(page.locator('#ref-indicator')).toContainText('reference: Peak TE-200 (ZZ/TE-200)');
  await expect(page.locator('#warnings')).toContainText('the page skipped 3 summits from the shared link');
  expect(live).toHaveLength(10);
  expect(live[0]).toBe('TE-200');
});

test('the built-in summit list fails: live lookups capped, a warning, retried on refresh', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let lookupLoads = 0;
  await page.route('**/data/summit-lookup.json', route => (++lookupLoads === 1
    // the first time valid JSON in the wrong format (a changed file): a
    // failed load, not an empty list that sends every summit to the API
    ? route.fulfill({ json: { summits: [] } })
    : route.continue()));
  const at = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 19);
  // 25 alerted summits that are in no lookup
  const alerts = Array.from({ length: 25 }, (_, i) => ({
    id: i, dateActivated: at, associationCode: 'ZZ', summitCode: `TE-3${String(i).padStart(2, '0')}`, summitDetails: 'x',
    frequency: '7.032-cw', comments: '', activatingCallsign: 'OE3XYZ', activatorName: '', posterCallsign: 'OE3XYZ',
  }));
  const live = [];
  await stubSota(page, { '/api/alerts': route => route.fulfill({ json: alerts }) });
  await page.route(/^https:\/\/api2\.sota\.org\.uk\/api\/summits\/ZZ\/TE-3\d\d$/, route => {
    live.push(new URL(route.request().url()).pathname);
    return route.fulfill({ json: summitJson });
  });
  await page.goto('tools/sota-alerts/');
  const warnings = page.locator('#warnings');
  await expect(warnings).toContainText('could not load the built-in summit list');
  await expect(warnings).toContainText('at most 20 per visit');
  await expect(page.locator('#stats')).toHaveText('25 alerts · 20 summits on map · 0 yours');
  expect(live).toHaveLength(20);

  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#stats')).toHaveText('25 alerts · 25 summits on map · 0 yours');
  await expect(warnings).not.toContainText('built-in summit list');
  expect(lookupLoads).toBe(2);
  expect(live).toHaveLength(25); // the first 20 come from the local cache now
});

test('malformed alert responses are failed refreshes; the next valid one recovers', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  const answers = [
    route => route.fulfill({ json: alertsIn(3) }),
    route => route.fulfill({ json: [null] }),
    route => route.fulfill({ json: {} }),
    route => route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' }),
    route => route.fulfill({ json: [...alertsIn(3), null, { id: 9 }] }), // two malformed items among valid ones
  ];
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => answers[calls++](route),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  const stats = page.locator('#stats');
  const age = page.locator('#alerts-age');
  const warnings = page.locator('#warnings');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const refresh = page.locator('#btn-refresh-alerts');

  for (const reason of ['unexpected response (no valid alerts)', 'unexpected response (not a list of alerts)', 'alerts request failed: not a JSON response']) {
    const before = calls;
    await refresh.click();
    await expect.poll(() => calls).toBe(before + 1);
    await expect(warnings).toContainText(`could not refresh SOTA alerts (${reason}). The map still shows the alerts loaded at`);
    await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
    await expect(age).toHaveClass(/stale/);
    await expect(refresh).toBeEnabled();
  }

  await refresh.click();
  await expect(age).not.toHaveClass(/stale/);
  await expect(age).toHaveText(AGE);
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(warnings.locator('span')).toHaveText("⚠ the page skipped 2 malformed alerts in SOTA's feed.");
});

/* ---------- closing a warning (#366) ---------- */

// An alert for a summit that is not decided yet (W6/ND-XXX): its lookup
// fails, so it can't be placed on the map.
function placeholderAlert(id, code) {
  const at = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 19);
  return { id, dateActivated: at, associationCode: 'W6', summitCode: code, summitDetails: 'tbd',
    frequency: '145.500-fm', comments: '', activatingCallsign: 'W6ABC', activatorName: '', posterCallsign: 'W6ABC' };
}
// the API knows no such summit (an answer without a position, so the
// console has no HTTP error)
const noSummit = Object.fromEntries(['ND-XXX', 'ND-XXY'].map(c => [`/api/summits/W6/${c}`, route => route.fulfill({ json: {} })]));
const closeButtons = page => page.locator('#warnings .warning-close');
const focusOnMap = page => page.evaluate(() => document.activeElement === document.getElementById('map'));
async function switchLanguage(page, code) {
  await page.locator(`#lang-toggle button[data-lang="${code}"]`).click();
  await expect(page.locator('html')).toHaveAttribute('lang', code);
}

test('a closed position warning stays closed for the same summits and comes back for another one; not kept after a reload', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let feed = [...alertsIn(3), placeholderAlert(3, 'ND-XXX')];
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: feed }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
    ...noSummit,
  });
  await page.goto('tools/sota-alerts/');
  const box = page.locator('#warnings');
  await expect(box).toHaveText(/could not place 1 alert on the map \(summit lookup failed for: W6\/ND-XXX\)/);
  const close = page.getByRole('button', { name: 'dismiss warning' });
  await expect(close).toHaveCount(1);

  // the target: 24 px, about 44 px on touch (SC 2.5.8)
  const size = await close.boundingBox();
  const min = await page.evaluate(() => (matchMedia('(pointer: coarse)').matches ? 44 : 24));
  expect(size.width).toBeGreaterThanOrEqual(min);
  expect(size.height).toBeGreaterThanOrEqual(min);

  // the name in German, and back in English
  await switchLanguage(page, 'de');
  await expect(page.getByRole('button', { name: 'Hinweis schließen' })).toHaveCount(1);
  await switchLanguage(page, 'en');
  await expect(close).toHaveCount(1);

  const mapBefore = (await page.locator('#map').boundingBox()).height;
  await close.click();
  await expect(box).toBeHidden();
  expect(await focusOnMap(page)).toBe(true);
  expect((await page.locator('#map').boundingBox()).height).toBeGreaterThan(mapBefore); // the map gets the space
  await expect(page.locator('#list-items')).toContainText('W6/ND-XXX'); // the alert stays in the list

  // a filter that hides the alert and shows it again, a language change and
  // a refresh with the same feed: still closed
  await openGroups(page, ['btn-group-filters']);
  await page.locator('label[for="band-checks-40m"]').click();
  await expect(page.locator('#stats')).toHaveText(/^1 alerts? /);
  await page.locator('label[for="band-checks-40m"]').click();
  await expect(page.locator('#stats')).toHaveText(/^3 alerts /);
  await switchLanguage(page, 'de');
  await switchLanguage(page, 'en');
  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#alerts-age')).toHaveText(AGE);
  await expect(page.locator('#stats')).toHaveText(/^3 alerts /);
  await expect(box).toBeHidden();

  // one more summit that can't be placed: the warning comes back
  feed = [...feed, placeholderAlert(4, 'ND-XXY')];
  await page.locator('#btn-refresh-alerts').click();
  await expect(box).toHaveText(/summit lookup failed for: W6\/ND-XXX, W6\/ND-XXY/);

  // closed again, then a reload: shown again
  await close.click();
  await expect(box).toBeHidden();
  await page.reload();
  await expect(box).toHaveText(/summit lookup failed for: W6\/ND-XXX, W6\/ND-XXY/);
});

test('closing one of two warnings from the keyboard: the other stays, the focus goes to its ✕; a range warning comes back when the range changes', async ({ page, browserName }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: [...alertsIn(3), placeholderAlert(3, 'ND-XXX')] }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
    ...noSummit,
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText(/^3 alerts /);
  await showRange(page);
  const from = page.locator('#range-from');
  const earlier = new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 10);
  await from.fill(earlier);
  await from.press('Tab');
  const rows = page.locator('#warnings > div');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("SOTA's public alerts feed currently only covers");
  await expect(rows.nth(1)).toContainText('W6/ND-XXX');
  await rows.nth(1).evaluate(r => { r.e2eSame = true; });

  await page.locator('#warnings').focus();
  await pressTab(page, browserName);
  expect(await page.evaluate(() => document.activeElement === document.querySelector('#warnings .warning-close'))).toBe(true);
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(rows.nth(0)).toContainText('W6/ND-XXX');
  // the same node: not rebuilt, so not announced again (SC 4.1.3)
  expect(await rows.nth(0).evaluate(r => r.e2eSame === true)).toBe(true);
  expect(await page.evaluate(() => document.activeElement.closest('#warnings > div')?.e2eSame === true
    && document.activeElement.classList.contains('warning-close'))).toBe(true);

  // a filter change: the range warning stays closed
  await openGroups(page, ['btn-group-filters']);
  await page.locator('label[for="band-checks-40m"]').click();
  await expect(page.locator('#stats')).toHaveText(/^1 alerts? /);
  await page.locator('label[for="band-checks-40m"]').click();
  await expect(rows).toHaveCount(1);
  await expect(page.locator('#warnings')).not.toContainText("SOTA's public alerts feed");

  // another range: it comes back
  const evenEarlier = new Date(Date.now() - 3 * 86400_000).toISOString().slice(0, 10);
  await from.fill(evenEarlier);
  await from.press('Tab');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("SOTA's public alerts feed currently only covers");
});

test('a closed warning about a failed refresh comes back when the refresh fails again; the status line still says so', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  const busy = route => route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' });
  const good = route => route.fulfill({ json: alertsIn(3) });
  const answers = [good, busy, busy, good];
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => answers[calls++](route),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  const box = page.locator('#warnings');
  const age = page.locator('#alerts-age');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const refresh = page.locator('#btn-refresh-alerts');

  await refresh.click();
  await expect(box).toContainText('could not refresh SOTA alerts');
  await closeButtons(page).click();
  await expect(box).toBeHidden();
  expect(await focusOnMap(page)).toBe(true);
  await expect(age).toHaveText(/^⚠ alerts as of .+ \(refresh failed\)$/);

  await refresh.click();
  await expect.poll(() => calls).toBe(3);
  await expect(box).toContainText('could not refresh SOTA alerts');

  await refresh.click();
  await expect(age).toHaveText(AGE);
  await expect(box).toBeHidden();
});

test.describe('ISO dates and times', () => {
test.use({ locale: 'en-US', timezoneId: 'America/New_York' });
test('the date range is typed as ISO dates, and local times are ISO and 24-hour', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'desktop layout: the range is visible without the phone toggle');
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await page.route('https://api2.sota.org.uk/**', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/alerts') return route.fulfill({ json: alertsIn(3) });
    if (url.pathname === '/api/summits/ZZ/TE-001') {
      return route.fulfill({ json: { name: 'Test Peak', altM: 1000, points: 4, latitude: 47.5, longitude: 15.5, locator: 'JN77SM' } });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const from = page.locator('#range-from'), to = page.locator('#range-to');
  for (const f of [from, to]){
    await expect(f).toHaveAttribute('type', 'text');
    await expect(f).toHaveValue(/^\d{4}-\d{2}-\d{2}$/); // the default window, ISO
  }
  const today = new Date().toISOString().slice(0, 10);
  // typed in other forms: rewritten as ISO and used
  await from.fill(today.replace(/-/g, ''));
  await from.press('Tab');
  await expect(from).toHaveValue(today);
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  // not a date: marked, filters nothing on that side
  await to.fill('31.12.2099');
  await to.press('Tab');
  await expect(to).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#btn-today').click();
  await expect(to).toHaveValue(today);
  await expect(to).not.toHaveAttribute('aria-invalid', /.*/);
  // a calendar button per field, when the browser has showPicker
  const supported = await page.evaluate(() => 'showPicker' in HTMLInputElement.prototype);
  for (const id of ['range-from', 'range-to']) await expect(page.locator(`button.date-pick[data-for="${id}"]`)).toBeVisible({ visible: supported });
  if (supported){
    await page.locator('button.date-pick[data-for="range-to"]').click();
    // the native calendar can't be driven: its input gets a value as a pick would
    await page.locator('#iso-date-picker').evaluate(i => { i.value = '2099-12-31'; i.dispatchEvent(new Event('change')); });
    await expect(to).toHaveValue('2099-12-31');
  }
  // alert times in local mode: YYYY-MM-DD HH:MM in a 12-hour, month-first
  // locale too (this test runs as en-US in New York)
  await page.locator('[data-time-choice="local"]').click();
  await expect(page.locator('#list-items .li-meta').first()).toHaveText(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} · /);
  expect(await page.locator('body').textContent()).not.toMatch(/\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b[AP]M\b/);
});
});

test('the local time choice names the zone and its offset', async ({ page }) => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await page.route('https://api2.sota.org.uk/**', route => route.fulfill({ json: [] }));
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#time-toggle button[data-time-choice="local"]')).toHaveText(/^Europe\/Vienna \(UTC\+[12]\)$/);
});

/* ---------- the move to Bootstrap (#239) ---------- */

const stubAll = async page => {
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await stubLookup(page);
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: alertsIn(3) }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
    '/api/summits/ZZ/TE-002': route => route.fulfill({ json: { ...summitJson, name: 'Test Two' } }),
  });
};

// The Tab stops with every group open, a reference and a pin, from "← All
// tools" to the last row of the list, by id or by the hook the code uses
// (never a look class). Each group's content follows its button (#372).
// "share" is a menu over the map: the clicks of the test close it (the
// dropdown test has its entries).
const BANDS = ['80m', '40m', '30m', '20m', '17m', '15m', '12m', '10m', '6m', '2m', '70cm', '23cm'];
const TAB_ORDER = ['home-link', 'timeChoice=utc', 'timeChoice=local', 'lang=de', 'lang=en',
  'themeChoice=light', 'themeChoice=auto', 'themeChoice=dark', 'btn-controls', 'github-link', 'btn-help',
  'btn-group-filters', 'range-from', 'for=range-from', 'range-to', 'for=range-to', 'btn-today',
  ...BANDS.map(b => `band-checks-${b}`), 'mode-checks-CW', 'mode-checks-FM', 'btn-clear-bandmode',
  'btn-group-summits', 'summit-search', 'btn-area-search', 'btn-refresh-summits',
  'btn-toggle-all-summits', 'sf-pts-min', 'sf-pts-max', 'sf-act-min', 'sf-act-max', 'btn-sf-never', 'sf-year-any', 'btn-clear-summitfilter',
  'btn-toggle-list', 'btn-group-share', 'btn-refresh-alerts',
  'btn-clear-ref-toolbar',
  'map', 'callsigns-input', 'toggleRef=', 'removeCandidate=ZZ/TE-002', 'row ZZ/TE-001', 'row OE/WI-001'];
const tabStop = () => {
  const e = document.activeElement;
  if (!e || e === document.body) return '';
  if (e.closest('#map') && e.id !== 'map') return 'in map';
  if (e.id) return e.id;
  for (const k of ['timeChoice', 'lang', 'themeChoice', 'for', 'toggleRef', 'removeCandidate']) if (e.dataset[k] !== undefined) return `${k}=${e.dataset[k]}`;
  return e.dataset.summitKey ? `row ${e.dataset.summitKey}` : e.tagName.toLowerCase();
};
// "share" last: it is a menu, and a click outside closes it
const GROUPS = ['btn-group-filters', 'btn-group-summits', 'btn-group-share'];
const openGroups = async (page, ids = GROUPS) => {
  for (const id of ids) {
    const button = page.locator(`#${id}`);
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
    await expect(page.locator(`#${await button.getAttribute('aria-controls')}`)).toHaveClass(/\bshow\b/); // fully open: nothing moves any more
  }
};

test('keyboard: the Tab order with every group open', async ({ page, browserName }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'the order of the desktop layout');
  await page.setViewportSize({ width: 1100, height: 900 });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await page.locator('#btn-toggle-list').click();
  await openGroups(page);
  await page.locator('#summit-search').fill('test');
  await page.locator('#summit-pop .ac-item', { hasText: 'ZZ/TE-002' }).click();
  await page.locator('#list-items .list-item', { hasText: 'ZZ/TE-001' }).click();
  await expect(page.locator('#ref-indicator')).toContainText('(ZZ/TE-001)');
  // no browser calendar: no calendar buttons (isodate.js)
  const picker = await page.evaluate(() => 'showPicker' in HTMLInputElement.prototype);
  const order = TAB_ORDER.filter(n => picker || !n.startsWith('for='));
  await page.locator('#home-link').focus();
  const out = [];
  for (let i = 0; i < 120 && out.at(-1) !== order.at(-1); i++) {
    const stop = await page.evaluate(tabStop);
    if (stop !== 'in map') out.push(stop); // pins and Leaflet's own controls
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); // Safari: Option+Tab reaches links and buttons
  }
  expect(out).toEqual(order);
});

const active = page => page.evaluate(() => document.activeElement.id);
const pressTab = (page, browserName) => page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

/* ---------- the groups of the toolbar (#371, #372) ---------- */

// What the shared disclosure look shows (bootstrap-theme.css, .btn.disclosure):
// the chevron (::after, 12 px, turned when open) and the fill of an open
// button, beside aria-expanded. Keys only: a hovered button is filled too.
const look = button => button.evaluate(b => {
  const after = getComputedStyle(b, '::after');
  return {
    expanded: b.getAttribute('aria-expanded'), chevronUp: after.transform !== 'none',
    size: `${after.width} ${after.height}`, filled: getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)',
  };
});
const expectLook = (button, open) => expect.poll(() => look(button)).toEqual({ expanded: String(open), chevronUp: open, size: '12px 12px', filled: open });
const settled = panel => expect(panel).not.toHaveClass(/\bcollapsing\b/);

// [name, button, panel, a field in the panel and what to type there (null:
// not a text field), the first Tab stop after the open button (null: the
// list stands beside the map, after it)]
const DISCLOSURES = [
  ['filters', 'btn-group-filters', 'filters-panel', '#band-checks input', null, 'range-from'],
  ['summits', 'btn-group-summits', 'summits-panel', '#sf-act-min', '3', 'summit-search'],
  ['list', 'btn-toggle-list', 'list-panel', '#list-items .list-item', null, null],
];
for (const [name, id, panelId, field, typed, first] of DISCLOSURES) {
  test(`groups: "${name}" opens in place, the focus stays, its content follows; Esc closes it, the focus goes back and the input stays`, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await stubAll(page);
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
    const button = page.locator(`#${id}`);
    const panel = page.locator(`#${panelId}`);
    await expect(button).toHaveAccessibleName(name); // no chevron and no icon in the name
    await expect(button).toHaveAttribute('aria-controls', panelId);
    await expectLook(button, false);
    await expect(panel).toBeHidden(); // hidden: no Tab stops
    await button.focus();
    await pressTab(page, browserName);
    expect(await panel.evaluate(p => p.contains(document.activeElement))).toBe(false);

    await button.focus();
    await page.keyboard.press('Enter');
    await settled(panel);
    await expect(panel).toBeVisible();
    expect(await active(page)).toBe(id);
    await expectLook(button, true);
    await expect(button).toHaveAccessibleName(name);
    // opens in place: the button keeps its place and stays uncovered (SC 2.4.11)
    expect(await button.evaluate(b => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b || b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
    if (first) {
      await pressTab(page, browserName);
      expect(await active(page)).toBe(first);
    }
    const input = page.locator(field).first();
    if (typed) await input.fill(typed); else await input.focus();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    expect(await active(page)).toBe(id);
    await expectLook(button, false);
    // open again: what was typed is still there
    await page.keyboard.press('Enter');
    await settled(panel);
    await expectLook(button, true);
    if (typed) await expect(input).toHaveValue(typed);
    await page.keyboard.press('Enter');
    await settled(panel);
    await expect(panel).toBeHidden();
    await expectLook(button, false);
    expect(await active(page)).toBe(id);
  });
}

// "share" is a Bootstrap dropdown over the map (#400): a choice, Esc and a
// click outside close it, and the focus goes back to its button.
test('groups: "share" is a menu over the map; a choice, Esc and a click outside close it; "link copied" shows first and is announced', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true });
    window.open = (...a) => { window.__opened = a; return null; };
  });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const button = page.locator('#btn-group-share');
  const menu = page.locator('#share-panel');
  const copy = page.locator('#btn-share');
  const toolbarHeight = () => page.locator('#toolbar').evaluate(t => t.getBoundingClientRect().height);
  const closed = await toolbarHeight();
  await expect(button).toHaveAccessibleName('share');
  await expect(menu).toBeHidden();
  await button.focus();
  await pressTab(page, browserName);
  expect(await active(page)).toBe('btn-refresh-alerts'); // a closed menu has no Tab stops
  const open = async () => {
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toBeVisible();
    await expect(copy).toBeFocused(); // the first entry
    await expectLook(button, true);
  };

  // a choice: the text shows while the menu is open, then it closes
  await open();
  expect(await toolbarHeight()).toBe(closed); // over the map, not in the toolbar
  await page.keyboard.press('Enter');
  await expect(copy).toHaveText('link copied ✓');
  await expect(menu).toBeVisible();
  await expect(page.locator('#share-status')).toHaveText('share link copied to the clipboard');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
  await expectLook(button, false);
  await expect(copy).toHaveText('copy link to this view');
  await expect(page.locator('#share-status')).toHaveText('');
  expect(await page.evaluate(() => window.__copied)).toContain('tools/sota-alerts/');

  // the other entry
  await open();
  await page.locator('#btn-open-sotlas').click();
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
  expect(await page.evaluate(() => window.__opened?.[0])).toMatch(/^https:\/\/sotl\.as\//);

  // Esc
  await open();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();

  // a click outside, where nothing takes the focus
  await open();
  await page.locator('#stats').click();
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
  await expectLook(button, false);

  // a click on Leaflet's zoom button (Leaflet stops its click): the map
  // moves, the menu closes, and the focus stays on the zoom button
  await open();
  await page.locator('.leaflet-control-zoom-in').click();
  await expect(menu).toBeHidden();
  await expectLook(button, false);

  // the zoom button with Enter from the keyboard: the same
  await open();
  await page.locator('.leaflet-control-zoom-in').focus();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expectLook(button, false);
});

// A move of the map by the tool is not the operator's: the start framing
// after the alerts load (fitBounds) leaves "share" open.
test('groups: "share" stays open while the map frames the alerts that come in', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true });
  });
  await hookLeaflet(page);
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let held;
  const asked = new Promise(resolve => { held = resolve; });
  await stubSota(page, {
    '/api/alerts': route => held(route),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  const route = await asked;
  const menu = page.locator('#share-panel');
  await page.locator('#btn-group-share').click();
  await expect(menu).toBeVisible();
  const before = await page.evaluate(() => window.__map.getCenter());
  await route.fulfill({ json: alertsIn(3) });
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  // the map has framed the markers
  await expect.poll(() => page.evaluate(() => window.__map.getCenter())).not.toEqual(before);
  await expect(menu).toBeVisible();
  await page.locator('#btn-share').click();
  await expect(page.locator('#btn-share')).toHaveText('link copied ✓');
  expect(await page.evaluate(() => window.__copied)).toContain('tools/sota-alerts/');
});

test('toolbar: the buttons are as high as the date fields; the controls of a row in "filters" and "summits" share one centre line', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'a phone has the 44 px buttons of touch');
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const box = sel => page.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(); return { height: r.height, centre: r.top + r.height / 2 }; });
  const field = await box('#range-from');
  for (const sel of ['#btn-today', '#btn-group-filters', '#btn-group-summits', '#btn-toggle-list', '#btn-group-share', '#btn-refresh-alerts']) {
    const b = await box(sel);
    expect(Math.abs(b.height - field.height), sel).toBeLessThanOrEqual(1);
    expect(Math.abs(b.centre - field.centre), sel).toBeLessThanOrEqual(1);
  }
  await openGroups(page, ['btn-group-filters', 'btn-group-summits']);
  const centres = async sels => Promise.all(sels.map(async sel => [sel, (await box(sel)).centre]));
  const oneLine = rows => { for (const [sel, c] of rows) expect(Math.abs(c - rows[0][1]), sel).toBeLessThanOrEqual(1); };
  oneLine(await centres(['#band-checks .form-check', '#mode-checks .form-check', '#btn-clear-bandmode']));
  oneLine(await centres(['#summit-search', '#btn-area-search', '#btn-refresh-summits']));
  oneLine(await centres(['#btn-toggle-all-summits', '#sf-pts-min', '#sf-act-min', '#btn-sf-never', 'label[for="sf-year-any"]', '#btn-clear-summitfilter']));
});

test('list: "highlight my callsign(s)" above the rows marks own alerts, and the field keeps its value for the next visit', async ({ page }) => {
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  const stats = page.locator('#stats');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await page.locator('#btn-toggle-list').click();
  const input = page.getByLabel('highlight my callsign(s)');
  await expect(input).toHaveId('callsigns-input');
  // the first control of the list
  expect(await page.locator('#list-panel').evaluate(p => p.querySelector('input, button, [tabindex]').id)).toBe('callsigns-input');
  await input.fill('OE3XYZ/P');
  await input.press('Tab');
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 1 yours');
  await expect(page.locator('#list-items .list-item.own')).toHaveCount(1);
  await expect(page.locator('#list-items .list-item.own')).toContainText('ZZ/TE-001');
  await page.reload();
  await expect(stats).toHaveText('2 alerts · 2 summits on map · 1 yours');
  await expect(page.locator('#callsigns-input')).toHaveValue('OE3XYZ/P');
});

test('groups: disclosure buttons only, no menu or toolbar roles; the icons are hidden from assistive technology', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#toolbar [role="menu"], #toolbar [role="menubar"], #toolbar [role="toolbar"], #toolbar[role]')).toHaveCount(0);
  for (const id of [...GROUPS, 'btn-toggle-list']) {
    const button = page.locator(`#${id}`);
    await expect(button).toHaveJSProperty('tagName', 'BUTTON');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button.locator('svg.group-icon')).toBeVisible();
    await expect(button.locator('svg.group-icon')).toHaveAttribute('aria-hidden', 'true');
  }
});

test('toolbar: from 1024 px the closed toolbar is one row in English and German, "refresh alerts" last', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'a phone has the 44 px buttons of touch');
  await page.setViewportSize({ width: 1024, height: 800 });
  // two-digit counts: every offered band, three filters of the dots
  await page.addInitScript(bands => {
    localStorage.setItem('sota-alerts-band-filter', JSON.stringify(bands));
    localStorage.setItem('sota-alerts-summit-filter', JSON.stringify({ pts: { min: 6 }, act: { max: 3 }, year: 'yes' }));
  }, BANDS);
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  const row = ['btn-group-filters', 'range-box', 'btn-group-summits', 'btn-toggle-list', 'btn-group-share', 'btn-refresh-alerts'];
  for (const [lang, filters, summits] of [['en', 'filters (12)', 'summits (3)'], ['de', 'Filter (12)', 'Gipfel (3)']]) {
    if (lang === 'de') await page.locator('[data-lang="de"]').click();
    await expect(page.locator('#btn-group-filters')).toHaveAccessibleName(filters);
    await expect(page.locator('#btn-group-summits')).toHaveAccessibleName(summits);
    await expect(page.locator('#range-from')).toHaveValue(/^\d{4}-\d\d-\d\d$/);
    const boxes = await page.locator('#toolbar > *').evaluateAll(ns => ns.filter(n => n.getClientRects().length)
      .map(n => { const r = n.getBoundingClientRect(); return { id: n.id || n.querySelector('button').id, top: r.top, bottom: r.bottom, left: r.left }; }));
    expect(boxes.map(b => b.id), lang).toEqual(row);
    const first = boxes[0];
    for (const b of boxes) expect(b.top, `${lang} ${b.id}`).toBeLessThan(first.bottom); // one row
    expect([...boxes].sort((a, b) => a.left - b.left).map(b => b.id), lang).toEqual(row);
    // a date fits its field
    expect(await page.locator('#range-from').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  }
  await expect(page.locator('#toolbar .btn-primary')).toHaveCount(1);
});

test('toolbar below 768 px: one row at 320 px; the date range is part of "filters", Esc there closes it; icons only on "refresh alerts"', async ({ page, browserName }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  // the closed toolbar is one row (also with the 44 px targets of touch), the icon in the middle of its button
  const row = ['btn-group-filters', 'btn-group-summits', 'btn-toggle-list', 'btn-group-share', 'btn-refresh-alerts'];
  for (const lang of ['en', 'de']) {
    if (lang === 'de') await page.locator('[data-lang="de"]').click();
    await expect(page.locator('#btn-group-filters')).toHaveAccessibleName(lang === 'de' ? 'Filter' : 'filters');
    const boxes = await page.locator('#toolbar > *').evaluateAll(ns => ns.filter(n => n.getClientRects().length)
      .map(n => { const r = n.getBoundingClientRect(); return { id: n.id || n.querySelector('button').id, top: r.top, bottom: r.bottom, width: r.width }; }));
    expect(boxes.map(b => b.id), lang).toEqual(row);
    for (const b of boxes) {
      expect(b.top, `${lang} ${b.id}`).toBeLessThan(boxes[0].bottom);
      if (testInfo.project.name.startsWith('mobile')) expect(b.width, `${lang} ${b.id}`).toBeGreaterThanOrEqual(44);
    }
  }
  expect(await page.locator('#btn-refresh-alerts').evaluate(b => {
    const a = b.getBoundingClientRect(), i = b.querySelector('.icon-refresh').getBoundingClientRect();
    return Math.abs(i.left + i.width / 2 - (a.left + a.width / 2));
  })).toBeLessThanOrEqual(1);
  await page.locator('[data-lang="en"]').click();
  const filters = page.locator('#btn-group-filters');
  await expect(page.locator('#range-from')).toBeHidden();
  await expect(page.locator('#toolbar .group-icon')).toHaveCount(4);
  for (const icon of await page.locator('#toolbar .group-icon').all()) await expect(icon).toBeHidden();
  await expect(page.locator('#github-link')).toBeHidden();
  const refresh = page.locator('#btn-refresh-alerts');
  await expect(refresh).toHaveAccessibleName('refresh alerts');
  await expect(refresh.locator('.icon-refresh')).toBeVisible();
  expect((await refresh.locator('.refresh-label').boundingBox()).width).toBeLessThanOrEqual(1);

  await filters.focus();
  await page.keyboard.press('Enter');
  await settled(page.locator('#filters-panel'));
  await expect(page.locator('#range-from')).toBeVisible();
  expect(await active(page)).toBe('btn-group-filters');
  await pressTab(page, browserName);
  expect(await active(page)).toBe('range-from');
  await page.keyboard.press('Escape');
  await expect(page.locator('#filters-panel')).toBeHidden();
  await expect(page.locator('#range-from')).toBeHidden();
  expect(await active(page)).toBe('btn-group-filters');
  await expectLook(filters, false);
});

test('toolbar from 768 px: the date range always shown, the group icons and the source link visible', async ({ page }) => {
  await stubAll(page);
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#range-from')).toBeVisible();
  await expect(page.locator('#btn-group-filters .group-icon')).toBeVisible();
  const github = page.locator('#github-link');
  await expect(github).toBeVisible();
  await expect(github).toHaveAttribute('target', '_blank');
  await expect(github.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#btn-refresh-alerts .icon-refresh')).toBeHidden();
  await expect(page.locator('#btn-refresh-alerts')).toHaveText('refresh alerts');
  // directly before the help
  expect(await github.evaluate(a => a.nextElementSibling.id)).toBe('btn-help');
  await page.setViewportSize({ width: 767, height: 800 });
  await expect(page.locator('#range-from')).toBeHidden();
  await expect(github).toBeHidden();
});

test('"filters" offers the 12 usual bands and the modes of the alerts; the count leaves out own callsigns', async ({ page }) => {
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-filters']);
  await expect(page.locator('#band-checks input')).toHaveCount(12);
  expect(await page.locator('#band-checks input').evaluateAll(ns => ns.map(n => n.value))).toEqual(BANDS);
  expect(await page.locator('#mode-checks input').evaluateAll(ns => ns.map(n => n.value))).toEqual(['CW', 'FM']);
  await page.locator('#btn-toggle-list').click(); // the callsign field is in "list" (#400)
  await page.locator('#callsigns-input').fill('OE1ABC');
  await page.locator('#callsigns-input').press('Tab');
  await expect(page.locator('#btn-group-filters')).toHaveAccessibleName('filters');
  await page.locator('label[for="band-checks-23cm"]').click();
  await expect(page.locator('#stats')).toHaveText(/^0 alerts /);
  await expect(page.locator('#btn-group-filters')).toHaveAccessibleName('filters (1)');
});

test('"locate me" on the map: below the zoom buttons, from the keyboard, a target of 24 px (44 px on touch)', async ({ page, context }, testInfo) => {
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const locate = page.locator('#map #btn-locate');
  await expect(locate).toHaveJSProperty('tagName', 'BUTTON');
  const box = await locate.boundingBox();
  const min = testInfo.project.name.startsWith('mobile') ? 44 : 24;
  expect(box.width).toBeGreaterThanOrEqual(min);
  expect(box.height).toBeGreaterThanOrEqual(min);
  const zoomOut = await page.locator('.leaflet-control-zoom-out').boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(zoomOut.y + zoomOut.height);
  expect(Math.abs(box.x + box.width / 2 - (zoomOut.x + zoomOut.width / 2))).toBeLessThan(8);
  // the next Tab stop after the zoom buttons
  expect(await page.evaluate(() => {
    const all = [...document.querySelectorAll('#map a[href], #map button')];
    return all[all.indexOf(document.querySelector('.leaflet-control-zoom-out')) + 1]?.id;
  })).toBe('btn-locate');
  await context.setGeolocation({ latitude: 40, longitude: -3.7 });
  await context.grantPermissions(['geolocation']);
  await locate.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => storedView(page)).toEqual({ lat: 40, lng: -3.7, zoom: 9 });
});

test('groups: a language switch and a filter change keep the open look and the count', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const button = page.locator('#btn-group-filters');
  await button.focus();
  await page.keyboard.press('Enter');
  await settled(page.locator('#filters-panel'));
  await page.locator('#band-checks input').first().check();
  await expect(button).toHaveAccessibleName('filters (1)');
  await expectLook(button, true);
  await page.locator('[data-lang="de"]').focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAccessibleName('Filter (1)');
  await expect(button.locator('.group-icon')).toBeVisible(); // the label changes, the icon stays
  await expectLook(button, true);
  await expect(page.locator('#btn-group-summits')).toHaveAccessibleName('Gipfel');
  await expectLook(page.locator('#btn-group-summits'), false);
});

for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`groups: axe-core WCAG 2.2 A/AA on the toolbar, closed and with every group open, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await stubAll(page);
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
    const axe = () => page.evaluate(async () => {
      await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
      // the header, the toolbar, the list and "locate me": the map's attribution (Leaflet) is not part of this check
      const include = ['#site-header', '#toolbar', '#list-panel', '.locate-control'].map(s => [s]);
      const r = await globalThis.axe.run({ include }, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    expect(await axe()).toEqual([]);
    await page.locator('#btn-toggle-list').click();
    await openGroups(page);
    expect(await axe()).toEqual([]);
    // the list of the search, open (inside #toolbar)
    await page.locator('#summit-search').fill('schnee');
    await expect(page.locator('#summit-pop .ac-item')).toHaveCount(3);
    expect(await axe()).toEqual([]);
    // folded in (#373): the header with the summary and its signs
    await page.locator('#band-checks input').first().check();
    // the keyboard: a hovered button would change its colours while axe reads them
    await page.locator('#btn-controls').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#btn-controls')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#fold-filter')).toBeVisible();
    expect(await axe()).toEqual([]);
  });
}

for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`all summits: axe-core WCAG 2.2 A/AA on the map with the dots on, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await stubDots(page);
    // zoom 12: at zoom 10 the markers of the alerted and the pinned summit
    // overlap (target size), with or without the dots
    await keepView(page, { ...VIEW, zoom: 12 });
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
    await openGroups(page, ['btn-group-summits']);
    await page.locator('#btn-toggle-all-summits').click();
    await expect.poll(() => page.evaluate(() => window.__dots.filter(m => m._map).length)).toBe(900);
    const violations = await page.evaluate(async () => {
      await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
      // the map's attribution (Leaflet) is not part of this check, as in the toolbar test
      const r = await globalThis.axe.run({ include: [['#map'], ['#toolbar']], exclude: [['.leaflet-control-attribution']] },
        { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    expect(violations).toEqual([]);
  });
}

// No sideways scroll at 320 CSS px (WCAG 1.4.10): not of the page, and not
// inside the boxes that scroll themselves (the page's width hides those).
// 640 px is 200 % zoom of a 1280 px window (SC 1.4.4). "share" is opened
// last: it is a menu, and a click outside closes it.
for (const width of [320, 640]) {
  test(`reflow: the page, every open group and the help fit ${width} px, in English and German`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await stubAll(page);
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
    const fits = async sel => expect(await page.locator(sel).evaluate(e => e.scrollWidth - e.clientWidth), sel).toBeLessThanOrEqual(0);
    await fits('html');
    await page.locator('#btn-toggle-list').click();
    await openGroups(page, ['btn-group-filters', 'btn-group-summits']);
    await expect(page.locator('#list-panel')).toBeVisible();
    await expect(page.locator('#range-from')).toBeVisible();
    for (const lang of ['en', 'de']) {
      if (lang === 'de') await page.locator('[data-lang="de"]').click();
      await openGroups(page, ['btn-group-share']);
      for (const sel of ['html', '#toolbar', '#list-panel']) await fits(sel);
      // the list of the search, open: inside the window, no sideways scroll
      await page.locator('#summit-search').fill('');
      await page.locator('#summit-search').fill('schnee');
      await expect(page.locator('#summit-pop .ac-item')).toHaveCount(3);
      for (const sel of ['html', '#toolbar', '#summit-pop']) await fits(sel);
      expect(await page.locator('#summit-pop').evaluate(m => m.getBoundingClientRect().right <= innerWidth && m.getBoundingClientRect().left >= 0), lang).toBe(true);
      // the menu is inside the window (Popper rounds its offset: 1 px)
      expect(await page.locator('#share-panel').evaluate(m => m.getBoundingClientRect().right <= innerWidth + 1 && m.getBoundingClientRect().left >= -1), lang).toBe(true);
      await page.locator('#btn-help').click();
      await expect(page.locator('#help-dlg')).toBeVisible();
      await fits('#help-dlg .modal-body');
      await page.locator('#help-close').click();
    }
  });
}

/* ---------- "controls": the area above the map folds in (#373) ---------- */

// What folds in with "controls" (aria-controls), and what stays.
const FOLDS = ['#toolbar', '#statusbar', '#time-toggle', '#lang-toggle', '#theme-toggle', '#github-link'];
const controls = page => page.locator('#btn-controls');
const mapHeight = page => page.locator('#map').evaluate(m => m.getBoundingClientRect().height);

// Where a marker stands on the screen, from the centre of the map's box.
const markerOffset = page => page.evaluate(() => {
  const m = document.getElementById('map').getBoundingClientRect();
  const k = document.querySelector('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]').getBoundingClientRect();
  return { x: k.x + k.width / 2 - (m.x + m.width / 2), y: k.y + k.height - (m.y + m.height / 2) };
});

test('controls: folds the area above the map in and out; the focus and the name stay; the map grows and keeps its centre and zoom', async ({ page }) => {
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  const button = controls(page);
  // in the header, before the source link and the help
  expect(await button.evaluate(b => [b.nextElementSibling.id, b.nextElementSibling.nextElementSibling.id])).toEqual(['github-link', 'btn-help']);
  await expect(button).toHaveAttribute('aria-controls', 'controls-area time-toggle lang-toggle theme-toggle github-link');
  await expect(button).toHaveAccessibleName('controls');
  await expectLook(button, true); // open by default
  await expect(page.locator('#fold-summary')).toBeHidden();

  await button.focus();
  await page.keyboard.press('Enter');
  await expectLook(button, false);
  expect(await active(page)).toBe('btn-controls');
  await expect(button).toHaveAccessibleName('controls');
  for (const sel of FOLDS) await expect(page.locator(sel), sel).toBeHidden();
  await expect(page.locator('#fold-summary')).toBeVisible();
  await expect(page.locator('#fold-count')).toHaveText('2 alerts');
  await expect(page.locator('#fold-filter')).toBeHidden(); // no filter set
  await expect(page.locator('#fold-stale')).toBeHidden();
  await expect(page.locator('#home-link')).toBeVisible();
  await expect(page.locator('#btn-help')).toBeVisible();

  // Out again, and then the measured fold: Leaflet does not see that the
  // status line fills after the start, so only a fold gives it its true size.
  await page.keyboard.press('Enter');
  await expectLook(button, true);
  expect(await active(page)).toBe('btn-controls');
  await expect(page.locator('#toolbar')).toBeVisible();
  await expect(page.locator('#fold-summary')).toBeHidden();
  const before = await settledView(page);
  const high = await mapHeight(page);
  const offset = await markerOffset(page);
  await page.keyboard.press('Enter');
  await expectLook(button, false);
  // the map has the room at once; the marker keeps its place from the centre
  expect(await mapHeight(page)).toBeGreaterThan(high + 20);
  const moved = await markerOffset(page);
  expect(Math.abs(moved.x - offset.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.y - offset.y)).toBeLessThanOrEqual(1);
  expect((await settledView(page)).zoom).toBe(before.zoom);
});

// The button keeps its place when the area folds in, also where the GitHub
// link stands after it (from 768 px) and in both languages.
for (const width of [320, 768, 800, 1280]) {
  test(`controls: the button keeps its place at ${width} px, in English and German`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await stubAll(page);
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
    // (the open button is bold, so its left edge moves a little: the right edge counts)
    const box = () => controls(page).evaluate(b => { const r = b.getBoundingClientRect(); return { right: r.right, top: r.top, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    for (const lang of ['en', 'de']) {
      if (lang === 'de') await page.locator('[data-lang="de"]').click();
      const open = await box();
      await page.mouse.click(open.x, open.y);
      await expect(controls(page)).toHaveAttribute('aria-expanded', 'false');
      const folded = await box();
      expect(Math.abs(folded.right - open.right), `${lang} right`).toBeLessThanOrEqual(1);
      expect(Math.abs(folded.top - open.top), `${lang} top`).toBeLessThanOrEqual(1);
      // a second click at the same place folds out again
      await page.mouse.click(open.x, open.y);
      await expect(controls(page)).toHaveAttribute('aria-expanded', 'true');
    }
  });
}

test('controls: folded in, Tab goes from "controls" to the help and then to the map', async ({ page, browserName }) => {
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await controls(page).click();
  await expect(page.locator('#toolbar')).toBeHidden();
  await page.locator('#home-link').focus();
  const out = [];
  for (let i = 0; i < 3; i++) {
    await pressTab(page, browserName);
    out.push(await page.evaluate(tabStop));
  }
  expect(out).toEqual(['btn-controls', 'btn-help', 'map']);
});

test('controls: the list and the warnings stay; open groups and input are there again after folding out', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubAll(page);
  await page.route('**/data/summit-lookup.json', route => route.fulfill({ json: { summits: [] } })); // a warning
  await page.route('https://api2.sota.org.uk/api/summits/OE/WI-001', route => route.fulfill({ json: summitJson }));
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#warnings')).toBeVisible();
  await page.locator('#btn-toggle-list').click();
  await openGroups(page, ['btn-group-summits']);
  await page.locator('#sf-act-min').fill('3');
  await controls(page).click();
  await expect(page.locator('#summits-panel')).toBeHidden();
  await expect(page.locator('#list-panel')).toBeVisible();
  await expect(page.locator('#warnings')).toBeVisible();
  await controls(page).click();
  await expect(page.locator('#summits-panel')).toBeVisible();
  await expect(page.locator('#btn-group-summits')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#sf-act-min')).toHaveValue('3');
  await expect(page.locator('#list-panel')).toBeVisible();
});

test('controls: folded in, a sign with text for set filters and for old alerts after a failed refresh', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sota-alerts-band-filter', '["40m"]'));
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  let calls = 0;
  await stubSota(page, {
    '/api/alerts': route => (++calls === 2
      ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
      : route.fulfill({ json: alertsIn(3) })),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#alerts-age')).toHaveText(AGE);
  await page.locator('#btn-refresh-alerts').click();
  await expect(page.locator('#alerts-age')).toHaveClass(/stale/);
  await controls(page).click();
  const filter = page.locator('#fold-filter');
  const stale = page.locator('#fold-stale');
  await expect(page.locator('#fold-count')).toHaveText('1 alerts'); // 40m
  await expect(filter.locator('[aria-hidden="true"]')).toHaveText('filter');
  await expect(filter.locator('.visually-hidden')).toHaveText('filters are set');
  await expect(stale.locator('[aria-hidden="true"]')).toHaveText('⚠ old');
  await expect(stale.locator('.visually-hidden')).toHaveText(await page.locator('#alerts-age').textContent());
  for (const sign of [filter, stale]) await expect(sign).toBeVisible();
  // no filter set: no sign; the sign for old alerts stays
  await controls(page).click();
  await page.locator('#btn-clear-bandmode').evaluate(b => b.click()); // inside the closed "filters"
  await controls(page).click();
  await expect(filter).toBeHidden();
  await expect(stale).toBeVisible();
});

test('controls: a filter of "all summits" alone shows the filter sign', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sota-alerts-summit-filter', JSON.stringify({ pts: { min: 6 } })));
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#btn-group-filters')).toHaveAccessibleName('filters'); // no band or mode
  await expect(page.locator('#btn-group-summits')).toHaveAccessibleName('summits (1)');
  await controls(page).click();
  await expect(page.locator('#fold-filter')).toBeVisible();
  await expect(page.locator('#fold-filter [aria-hidden="true"]')).toHaveText('filter');
});

test('controls: kept for the next visit, open on the first; a shared link does not carry it', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true });
  });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(controls(page)).toHaveAttribute('aria-expanded', 'true');
  // after the start: its framing moves the map, and a move closes "share"
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-share']);
  await page.locator('#btn-share').click();
  await expect(page.locator('#share-status')).toHaveText('share link copied to the clipboard');
  const shared = await page.evaluate(() => window.__copied);
  await controls(page).click();
  expect(await page.evaluate(() => localStorage.getItem('sota-alerts-controls'))).toBe('folded');
  await page.reload();
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours'); // still counted while folded in
  await expect(controls(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#toolbar')).toBeHidden();
  await expect(page.locator('#fold-count')).toHaveText('2 alerts');
  // the link has the same view whether folded in or not, and opens with this browser's choice
  expect(new URL(shared).search).not.toMatch(/fold|controls/);
  await page.goto(new URL(shared).pathname + new URL(shared).search + '&pins=ZZ/TE-002');
  await expect(controls(page)).toHaveAttribute('aria-expanded', 'false');
  await controls(page).click();
  expect(await page.evaluate(() => localStorage.getItem('sota-alerts-controls'))).toBe('open');
});

test('controls: with blocked storage the button works and warns about nothing', async ({ page }) => {
  await page.addInitScript(() => {
    for (const m of ['getItem', 'setItem', 'removeItem']) Storage.prototype[m] = () => { throw new DOMException('blocked', 'SecurityError'); };
  });
  await stubAll(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toContainText(/^2 /); // German: the language is not kept either
  await expect(controls(page)).toHaveAttribute('aria-expanded', 'true');
  const warnings = await page.locator('#warnings').textContent();
  await controls(page).click();
  await expect(controls(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#toolbar')).toBeHidden();
  await controls(page).click();
  await expect(controls(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#toolbar')).toBeVisible();
  expect(await page.locator('#warnings').textContent()).toBe(warnings);
});

// One line, back link first and help last (accessible-ui, "The header is the
// same"), at 320 px and at 640 px (1280 px at 200 %), in German with both signs.
for (const width of [320, 640]) {
  test(`controls: folded in at ${width} px in German with both signs, the header is one line`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 640 });
    await page.addInitScript(() => {
      localStorage.setItem('oe1ebg-sota-lang', 'de');
      localStorage.setItem('sota-alerts-band-filter', '["40m"]');
    });
    await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
    let calls = 0;
    await stubSota(page, {
      '/api/alerts': route => (++calls === 2
        ? route.fulfill({ contentType: 'text/html', body: '<html>busy</html>' })
        : route.fulfill({ json: alertsIn(3) })),
      '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
    });
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#alerts-age')).toContainText('Alerts von');
    await page.locator('#btn-refresh-alerts').click();
    await expect(page.locator('#alerts-age')).toHaveClass(/stale/);
    await controls(page).click();
    await expect(controls(page)).toHaveAccessibleName('Bedienung');
    await expect(page.locator('#fold-filter [aria-hidden="true"]')).toHaveText('Filter');
    await expect(page.locator('#fold-stale [aria-hidden="true"]')).toHaveText('⚠ alt');
    // the number with its word: not to be read as a count of filters
    await expect(page.locator('#fold-count')).toBeVisible();
    await expect(page.locator('#fold-count')).toHaveText('1 Alerts'); // 40m
    const line = ['home-link', 'fold-summary', 'btn-controls', 'btn-help'];
    const boxes = await page.evaluate(ids => ids.map(id => {
      const r = document.getElementById(id).getBoundingClientRect();
      return { id, top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    }), line);
    for (const b of boxes) {
      expect(b.top, b.id).toBeLessThan(boxes[0].bottom);
      expect(b.bottom, b.id).toBeGreaterThan(boxes[0].top);
    }
    expect([...boxes].sort((a, b) => a.left - b.left).map(b => b.id)).toEqual(line);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) expect(boxes[a].right, `${line[a]} ${line[b]}`).toBeLessThanOrEqual(boxes[b].left);
    // both signs in full
    for (const id of ['fold-count', 'fold-filter', 'fold-stale']) {
      expect(await page.locator(`#${id}`).evaluate(e => e.scrollWidth - e.clientWidth), id).toBeLessThanOrEqual(0);
    }
    expect(await page.locator('html').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    if (testInfo.project.name.startsWith('mobile')) expect((await controls(page).boundingBox()).height).toBeGreaterThanOrEqual(24);
  });
}

/* ---------- the filters of "all summits" (#344) ---------- */

// 900 summits in a small square around 47.5/15.5, all in view at zoom 10:
// the first 40 have 10 points, the rest 2; every third (i % 3 == 0) was
// never activated, the others i % 3 times, last on 2020-06-01. So 14 have
// 10 points and no activation, 13 have 10 points and 2 activations.
const DOTS = Array.from({ length: 900 }, (_, i) => {
  const r = { key: `ZZ/DT-${String(i).padStart(3, '0')}`, name: `Dot ${i}`, lat: 47.47 + Math.floor(i / 30) * 0.002, lon: 15.47 + (i % 30) * 0.002, altM: 1000, points: i < 40 ? 10 : 2 };
  if (i % 3) Object.assign(r, { activations: i % 3, lastActivated: '2020-06-01' });
  return r;
});
const VIEW = { lat: 47.5, lng: 15.5, zoom: 10 };
// an alerted summit and a pinned one, both with 1 point
const ALERTED = { ...summitJson, name: 'Alerted', points: 1, latitude: 47.505, longitude: 15.505 };
const PINNED = { key: 'ZZ/TE-002', assoc: 'ZZ', code: 'TE-002', name: 'Pinned', points: 1, lat: 47.495, lon: 15.495 };

// The dots are drawn on a canvas: count the circle markers that are on the
// map (L.circleMarker wrapped as Leaflet defines L). The map is
// window.__map (L.map wrapped the same way).
function hookLeaflet(page) {
  return page.addInitScript(() => {
    window.__dots = [];
    Object.defineProperty(window, 'L', {
      configurable: true,
      get: () => undefined,
      set(v) {
        const make = v.circleMarker, makeMap = v.map;
        v.circleMarker = (...a) => { const m = make(...a); window.__dots.push(m); return m; };
        v.map = (...a) => (window.__map = makeMap(...a));
        Object.defineProperty(window, 'L', { value: v, writable: true, configurable: true });
      },
    });
  });
}
async function stubDots(page, { records = DOTS, keep = null } = {}) {
  await page.addInitScript(([view, pinned, kept]) => {
    localStorage.setItem('sota-alerts-map-view', JSON.stringify(view));
    localStorage.setItem('sota-alerts-candidates', JSON.stringify([pinned]));
    if (kept) localStorage.setItem('sota-alerts-summit-filter', JSON.stringify(kept));
  }, [VIEW, PINNED, keep]);
  await hookLeaflet(page);
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  const at = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 19);
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: [{ id: 1, dateActivated: at, associationCode: 'ZZ', summitCode: 'TE-001', summitDetails: 'Alerted',
      frequency: '7.032-cw', comments: '', activatingCallsign: 'OE3XYZ', activatorName: '', posterCallsign: 'OE3XYZ' }] }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: ALERTED }),
  });
  const loads = { n: 0 };
  await page.route('**/data/summits.json', route => { loads.n++; return route.fulfill({ json: records }); });
  return loads;
}
const dotKeys = page => page.evaluate(() => window.__dots.filter(m => m._map).map(m => m.getLatLng()))
  .then(lls => lls.map(ll => DOTS.find(d => Math.abs(d.lat - ll.lat) < 1e-9 && Math.abs(d.lon - ll.lng) < 1e-9)));
const dotAt = (page, lat, lon) => page.evaluate(([la, lo]) => window.__dots.some(m => m._map && m.getLatLng().lat === la && m.getLatLng().lng === lo), [lat, lon]);
// the distinct radii of the dots on the map
const dotRadii = page => page.evaluate(() => [...new Set(window.__dots.filter(m => m._map).map(m => m.options.radius))]);
async function expectDots(page, n) {
  await expect.poll(async () => (await dotKeys(page)).length).toBe(n);
}
// Opens the popup of the dot of `key` and returns its activations line.
async function dotPopupLine(page, key) {
  const d = DOTS.find(x => x.key === key);
  // the one before is closed and gone (Leaflet fades a popup out)
  await page.evaluate(() => { for (const m of window.__dots) m.closePopup(); });
  await expect(page.locator('.leaflet-popup')).toHaveCount(0);
  await page.evaluate(([lat, lon]) => window.__dots.find(m => m._map && m.getLatLng().lat === lat && m.getLatLng().lng === lon).openPopup(), [d.lat, d.lon]);
  const line = page.locator('.leaflet-popup .sota-popup .activations');
  await expect(page.locator('.leaflet-popup .sota-popup')).toContainText(key);
  return line;
}

test('all summits: a filter switches the dots on and acts before the limit; markers stay; "never"; a wrong entry; the popup', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'desktop layout: the dots in a wide view');
  const loads = await stubDots(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  expect(loads.n).toBe(0);
  const allBtn = page.locator('#btn-toggle-all-summits');
  const button = page.locator('#btn-group-summits');
  await expect(allBtn).not.toBeChecked();
  await openGroups(page, ['btn-group-summits']);

  // a filter while the dots are off: on, and 40 of 900 without a note
  await page.locator('#sf-pts-min').selectOption('8');
  await expect(allBtn).toBeChecked();
  await expectDots(page, 40);
  await expect(page.locator('#all-summits-note')).toHaveText('');
  expect(await dotRadii(page)).toEqual([9]);
  expect(loads.n).toBe(1);
  await expect(page.locator('#sf-status')).toHaveText('activations up to 2020-06-01');
  // the alerted and the pinned summit (1 point each) keep their markers and rows
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-002:"]')).toHaveCount(1);
  await page.locator('#btn-toggle-list').click();
  await expect(page.locator('#list-items .list-item', { hasText: 'ZZ/TE-001' })).toHaveCount(1);
  await expect(page.locator('#candidates-items .list-item', { hasText: 'ZZ/TE-002' })).toHaveCount(1);

  // limits in the wrong order: exchanged when the focus leaves the pair, and
  // the fields show it
  await page.locator('#sf-pts-min').selectOption('10');
  await page.locator('#sf-pts-max').selectOption('4');
  await page.locator('#sf-pts-max').press('Tab');
  await expect(page.locator('#sf-pts-min')).toHaveValue('4');
  await expect(page.locator('#sf-pts-max')).toHaveValue('10');
  await expectDots(page, 40);

  // "never": only summits without an activation; two filters in the button
  await page.locator('#btn-sf-never').click();
  await expectDots(page, 14);
  expect((await dotKeys(page)).every(d => !d.activations)).toBe(true);
  await expect(button).toHaveText('summits (2)');
  await expectLook(button, true); // a filter change keeps the open look
  await expect(await dotPopupLine(page, 'ZZ/DT-000')).toHaveText('never activated');

  // after "never", a minimum of 5: it stays in its field while the operator
  // goes on to "to" (no exchange with the 0 there), and applies on leaving
  await page.locator('#sf-act-min').fill('5');
  await page.locator('#sf-act-min').press('Tab');
  await expect(page.locator('#sf-act-min')).toHaveValue('5');
  await expect(page.locator('#sf-act-max')).toHaveValue('0');
  await expectDots(page, 14);
  await page.locator('#sf-act-max').fill('');
  await page.locator('#sf-act-max').press('Tab');
  await expect(page.locator('#sf-act-min')).toHaveValue('5');
  await expect(page.locator('#sf-act-max')).toHaveValue('');
  await expectDots(page, 0); // none of them has 5 or more
  await page.locator('#btn-sf-never').click();
  await expectDots(page, 14);

  // a wrong entry: the text at the field, and the dots stay
  for (const wrong of ['-1', 'abc']) {
    await page.locator('#sf-act-min').fill(wrong);
    await page.locator('#sf-act-min').press('Enter');
    await expect(page.locator('#sf-act-error')).toBeVisible();
    await expect(page.locator('#sf-act-error')).toHaveText('whole number from 0, or empty');
    await expect(page.locator('#sf-act-min')).toHaveAttribute('aria-invalid', 'true');
    await expectDots(page, 14);
  }

  // a valid entry: applied with Enter, the text goes
  await page.locator('#sf-act-max').fill('2');
  await page.locator('#sf-act-min').fill('2');
  await page.locator('#sf-act-min').press('Enter');
  await expect(page.locator('#sf-act-error')).toBeHidden();
  await expectDots(page, 13);
  await expect(await dotPopupLine(page, 'ZZ/DT-002')).toHaveText('2 activations, last 2020-06-01');

  // "clear filter": all 900 again, below the limit, smaller at level 10
  await page.locator('#btn-clear-summitfilter').click();
  await expect(button).toHaveText('summits');
  await expectDots(page, 900);
  await expect(page.locator('#all-summits-note')).toHaveText('');
  expect(await dotRadii(page)).toEqual([6]);
  expect(loads.n).toBe(1);
});

// 10,001 summits in a 101 x 100 grid around 47.5/15.5: the first 900 have
// 8 points, the rest 2.
const MANY = Array.from({ length: 10001 }, (_, i) => ({ key: `ZZ/MY-${i}`, name: `Many ${i}`,
  lat: 47.4 + Math.floor(i / 100) * 0.002, lon: 15.4 + (i % 100) * 0.002, altM: 1000, points: i < 900 ? 8 : 2 }));
const dotCount = page => page.evaluate(() => window.__dots.filter(m => m._map).length);

test('all summits: dots at level 8, smaller; more than 10,000 gives the note', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubDots(page, { records: MANY });
  await keepView(page, { ...VIEW, zoom: 8 });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  await page.locator('#btn-toggle-all-summits').click();
  await expect(page.locator('#all-summits-note')).toHaveText('10001 summits in view — zoom in further to show them');
  expect(await dotCount(page)).toBe(0);
  // 900 pass: more than 800 below level 9, and smaller
  await page.locator('#sf-pts-min').selectOption('8');
  await expect.poll(() => dotCount(page)).toBe(900);
  await expect(page.locator('#all-summits-note')).toHaveText('');
  expect(await dotRadii(page)).toEqual([4.5]);
});

test('all summits: the dot comes back after "remove pin", and a summit whose alert is filtered out has a dot', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  const asRecord = (key, lat, lon) => ({ key, name: key, lat, lon, altM: 1000, points: 1 });
  await stubDots(page, { records: [...DOTS.slice(0, 40), asRecord(PINNED.key, PINNED.lat, PINNED.lon), asRecord('ZZ/TE-001', ALERTED.latitude, ALERTED.longitude)] });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  await page.locator('#btn-toggle-all-summits').click();
  // the pinned and the alerted summit have markers, and no dots
  await expect.poll(() => dotCount(page)).toBe(40);
  expect(await dotAt(page, PINNED.lat, PINNED.lon)).toBe(false);
  expect(await dotAt(page, ALERTED.latitude, ALERTED.longitude)).toBe(false);

  await page.locator('#btn-toggle-list').click();
  await page.locator('#candidates-items').getByRole('button', { name: 'remove pin' }).click();
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-002:"]')).toHaveCount(0);
  await expect.poll(() => dotAt(page, PINNED.lat, PINNED.lon)).toBe(true);

  // a band without the alert: its marker goes, its dot comes
  await openGroups(page, ['btn-group-filters']);
  await page.locator('#band-checks label', { hasText: /^20m$/ }).click();
  await expect(page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]')).toHaveCount(0);
  await expect.poll(() => dotAt(page, ALERTED.latitude, ALERTED.longitude)).toBe(true);
  await expect.poll(() => dotCount(page)).toBe(42);
});

test('all summits: a switch that keeps the focus while its data loads; Space switches the dots on and off', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'desktop layout: the dots in a wide view');
  // a kept filter: 40 dots, below the limit
  const loads = await stubDots(page, { keep: { pts: { min: 8 } } });
  let release;
  const gate = new Promise(r => { release = r; });
  await page.route('**/data/summits.json', async route => { await gate; return route.fallback(); });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  const sw = page.locator('#btn-toggle-all-summits');
  await expect(sw).toHaveAttribute('role', 'switch');
  await expect(sw).toHaveAccessibleName('all summits');
  await expect(sw).not.toBeChecked();
  await sw.focus();
  await page.keyboard.press('Space');
  // the first load is pending: on, enabled and focused
  await expect(page.locator('#all-summits-note')).toHaveText('loading…');
  await expect(sw).toBeChecked();
  await expect(sw).toBeEnabled();
  await expect(sw).toBeFocused();
  release();
  await expectDots(page, 40);
  await expect(sw).toBeFocused();
  await page.keyboard.press('Space');
  await expect(sw).not.toBeChecked();
  await expectDots(page, 0);
  await expect(sw).toBeFocused();
  expect(loads.n).toBe(1);
});

test('all summits: a failed load switches it off with a warning; the focus stays', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'desktop layout: the dots in a wide view');
  await stubDots(page, { records: { not: 'a list' } });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  const sw = page.locator('#btn-toggle-all-summits');
  await sw.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#warnings')).toContainText('could not load the all-summits data');
  await expect(sw).not.toBeChecked();
  await expect(sw).toBeFocused();
  await expect(page.locator('#all-summits-note')).toHaveText('');
});

test('all summits: a kept filter loads nothing; a link sets its filter over the kept one; "share" passes both on', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  const loads = await stubDots(page, { keep: { act: { min: 0, max: 0 } } });
  // what "share" copies
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true });
  });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await expect(page.locator('#btn-group-summits')).toHaveText('summits (1)');
  await expect(page.locator('#btn-toggle-all-summits')).not.toBeChecked();
  expect(loads.n).toBe(0);

  await page.goto('tools/sota-alerts/?pts=8-10');
  await expect(page.locator('#btn-toggle-all-summits')).toBeChecked();
  await expect(page.locator('#btn-group-summits')).toHaveText('summits (2)');
  await expectDots(page, 14);
  expect(loads.n).toBe(1);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('sota-alerts-summit-filter'))))
    .toEqual({ pts: { min: 8, max: 10 }, act: { min: 0, max: 0 }, year: 'any' });
  await openGroups(page, ['btn-group-share']);
  await page.locator('#btn-share').click();
  await expect(page.locator('#share-status')).toHaveText('share link copied to the clipboard');
  expect(new URL(await page.evaluate(() => window.__copied)).search).toMatch(/[?&]pts=8-10&act=0-0(&|$)/);
});

test('all summits: a list without activation data ignores those filters and says so', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  const old = DOTS.map(({ activations, lastActivated, ...r }) => r);
  await stubDots(page, { records: old, keep: { act: { min: 0, max: 0 } } });
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  await page.locator('#btn-toggle-all-summits').click();
  // "never" does not act: all 900
  await expectDots(page, 900);
  await expect(page.locator('#all-summits-note')).toHaveText('');
  await expect(page.locator('#sf-status')).toHaveText('this summit list has no activation data.');
  for (const id of ['sf-act-min', 'sf-act-max', 'btn-sf-never', 'sf-year-yes']) await expect(page.locator(`#${id}`)).toBeDisabled();
  // the points still work
  await page.locator('#sf-pts-min').selectOption('10');
  await expectDots(page, 40);
  // and the popup has no line on activations
  await expect(await dotPopupLine(page, 'ZZ/DT-000')).toHaveCount(0);
});

/* ---------- the hiking map of Maptoolkit (#345) ---------- */

// Maptoolkit's style and tiles stubbed: a tiny style with one vector source
// (empty tiles: a valid, empty vector tile), a background and a fill layer,
// no fonts or symbols. Every host of the layer is stubbed, so a request to
// one of them is counted, never sent. These tests run under the example
// policy (serve.py, nginx in CI): the tiles are fetched by MapLibre's worker,
// so a tile that reaches the stub shows that the policy lets the worker
// load it (a check of the page alone would not, see the network-policy spec).
const HIKING_HOSTS = /^https:\/\/((styles|tiles|fonts|icons)\.maptoolkit\.org|tiles\.mapterhorn\.com)\//;
const HIKING_STYLE = {
  version: 8,
  sources: { mtk: { type: 'vector', tiles: ['https://tiles.maptoolkit.org/e2e/{z}/{x}/{y}.pbf'], maxzoom: 14 } },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#eeeedd' } },
    { id: 'land', type: 'fill', source: 'mtk', 'source-layer': 'land', paint: { 'fill-color': '#99cc99' } },
  ],
};
const HIKING = 'Hiking (Maptoolkit)';
const LAYER_KEY = 'sota-alerts-base-layer';

// -> counts of the requests: the style, the tiles, any other hiking host and
// the vendored library. `seen.styleStatus` is the style's answer (changeable).
async function stubHiking(page) {
  const seen = { style: 0, tiles: 0, other: 0, library: 0, styleStatus: 200 };
  page.on('request', r => { if (r.url().includes('/vendor/maplibre-gl/')) seen.library++; });
  await page.route(HIKING_HOSTS, route => {
    const host = new URL(route.request().url()).host;
    if (host === 'styles.maptoolkit.org') {
      seen.style++;
      return seen.styleStatus === 200 ? route.fulfill({ json: HIKING_STYLE }) : route.fulfill({ status: seen.styleStatus, body: '' });
    }
    if (host === 'tiles.maptoolkit.org') { seen.tiles++; return route.fulfill({ contentType: 'application/x-protobuf', body: Buffer.alloc(0) }); }
    seen.other++;
    return route.fulfill({ json: { summits: [] } });
  });
  return seen;
}

// (a click, not check(): after a fallback the radio is not checked)
async function chooseLayer(page, label) {
  await page.locator('.leaflet-control-layers').hover();
  await page.getByLabel(label).click();
}

// The tests that draw the hiking map need WebGL 2. Firefox in the pinned
// Linux image (CI) has no GL driver at all, also with webgl.force-enabled:
// there it skips them, and the fallback test below runs the path it takes.
// Elsewhere a missing WebGL 2 fails: Chromium and WebKit carry the worker
// check of the example policy.
async function needWebGL2(page, browserName) {
  const gl2 = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  test.skip(!gl2 && browserName === 'firefox', 'no WebGL 2 in this Firefox (no GL driver in the Linux image)');
}

const hikingShown = page => expect(page.locator('#map .leaflet-gl-layer canvas.maplibregl-canvas')).toBeVisible();

test('hiking map: not loaded until chosen; the four layers in order', async ({ page }) => {
  await stubAll(page);
  const seen = await stubHiking(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await expect(page.locator('.leaflet-control-layers-base label')).toHaveText(
    ['Outdoor (OpenTopoMap)', HIKING, 'Streets (OpenStreetMap)', 'Austria (basemap.at)']);
  await expect(page.getByLabel('Outdoor (OpenTopoMap)')).toBeChecked();
  await expect(page.locator('.maptoolkit-logo')).toHaveCount(0);
  expect(seen).toEqual({ style: 0, tiles: 0, other: 0, library: 0, styleStatus: 200 });
  expect(await page.evaluate(() => typeof globalThis.maplibregl)).toBe('undefined');
});

test('hiking map: chosen, drawn by the worker below the markers, with logo and credits; kept for the next visit', async ({ page, browserName }) => {
  await needWebGL2(page, browserName);
  await stubAll(page);
  const seen = await stubHiking(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await chooseLayer(page, HIKING);
  await hikingShown(page);
  await expect.poll(() => seen.tiles, 'vector tiles fetched by the worker under the policy').toBeGreaterThan(0);
  expect(seen.style).toBe(1);
  await expect(page.locator('#warnings')).toBeEmpty();

  // the credits (bottom right) and the logo (bottom left, 24 px, linked, named)
  const credits = page.locator('.leaflet-bottom.leaflet-right .leaflet-control-attribution');
  await expect(credits.locator('a[href="https://www.maptoolkit.com/copyright/"]')).toHaveText('Maptoolkit');
  await expect(credits.locator('a[href="https://www.openstreetmap.org/copyright"]')).toHaveText('OpenStreetMap');
  await expect(credits).toContainText('alert & summit data from SOTA (unofficial)');
  await expect(credits).not.toContainText('OpenTopoMap');
  const logo = page.locator('.leaflet-bottom.leaflet-left a.maptoolkit-logo');
  await expect(logo).toHaveAttribute('href', 'https://www.maptoolkit.org/');
  await expect(logo).toHaveAccessibleName('Maptoolkit');
  expect((await logo.locator('img').boundingBox()).height).toBe(24);

  // the markers are above the map: what is at a pin's point is the pin (one
  // step out first: the framing can put a pin under a control on a phone)
  await page.locator('.leaflet-control-zoom-out').click();
  const pin = page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]');
  await expect.poll(() => pin.evaluate(p => {
    const r = p.getBoundingClientRect();
    return p.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 3));
  })).toBe(true);

  // the next visit: the same layer
  await page.reload();
  await expect(page.getByLabel(HIKING)).toBeChecked();
  await hikingShown(page);
  // another layer: no logo, no hiking map
  await chooseLayer(page, 'Outdoor (OpenTopoMap)');
  await expect(page.locator('.maptoolkit-logo')).toHaveCount(0);
  await expect(page.locator('#map .leaflet-gl-layer')).toHaveCount(0);
  expect(await page.evaluate(k => localStorage.getItem(k), LAYER_KEY)).toBe('Outdoor (OpenTopoMap)');
});

test('hiking map at 320 px: the logo and the credits are visible and not covered', async ({ page, browserName }) => {
  await needWebGL2(page, browserName);
  await page.setViewportSize({ width: 320, height: 640 });
  await stubAll(page);
  await stubHiking(page);
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [LAYER_KEY, HIKING]);
  await page.goto('tools/sota-alerts/');
  await hikingShown(page);
  const map = await page.locator('#map').boundingBox();
  for (const sel of ['a.maptoolkit-logo', '.leaflet-control-attribution']) {
    const box = await page.locator(sel).boundingBox();
    expect(box.x >= map.x && box.y >= map.y && box.x + box.width <= map.x + map.width + 0.5 && box.y + box.height <= map.y + map.height + 0.5,
      `${sel} inside the map`).toBe(true);
    // nothing on top of it, at its corners and its centre
    expect(await page.locator(sel).evaluate(e => {
      const r = e.getBoundingClientRect();
      return [[0.05, 0.1], [0.95, 0.1], [0.5, 0.5], [0.05, 0.9], [0.95, 0.9]]
        .every(([fx, fy]) => e.contains(document.elementFromPoint(r.x + r.width * fx, r.y + r.height * fy)));
    }), `${sel} not covered`).toBe(true);
  }
});

test('hiking map without WebGL 2: OpenTopoMap and a warning, the library not loaded, the choice kept', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...rest);
    };
  });
  await stubAll(page);
  const seen = await stubHiking(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 2 summits on map · 0 yours');
  await chooseLayer(page, HIKING);
  await expect(page.locator('#warnings span')).toHaveText('⚠ the hiking map is not available, so the map shows OpenTopoMap.');
  await expect(page.getByLabel('Outdoor (OpenTopoMap)')).toBeChecked();
  await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenTopoMap');
  await expect(page.locator('.maptoolkit-logo')).toHaveCount(0);
  expect(seen).toEqual({ style: 0, tiles: 0, other: 0, library: 0, styleStatus: 200 });
  expect(await page.evaluate(k => localStorage.getItem(k), LAYER_KEY)).toBe(HIKING);
});

test('hiking map kept, the style answers 503: OpenTopoMap and a warning; the next visit shows the hiking map', async ({ page, browserName, expectConsoleError }) => {
  await needWebGL2(page, browserName);
  if (browserName !== 'firefox') expectConsoleError(/Failed to load resource.*503/);
  await stubAll(page);
  const seen = await stubHiking(page);
  seen.styleStatus = 503;
  await page.goto('tools/sota-alerts/');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [LAYER_KEY, HIKING]);
  await page.reload();
  await expect(page.locator('#warnings span')).toHaveText('⚠ the hiking map is not available, so the map shows OpenTopoMap.');
  await expect(page.getByLabel('Outdoor (OpenTopoMap)')).toBeChecked();
  await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenTopoMap');
  await expect(page.locator('.maptoolkit-logo')).toHaveCount(0);
  await expect(page.locator('#map .leaflet-gl-layer')).toHaveCount(0);
  expect(seen.style).toBe(1);
  expect(await page.evaluate(k => localStorage.getItem(k), LAYER_KEY)).toBe(HIKING);

  seen.styleStatus = 200;
  await page.reload();
  await hikingShown(page);
  await expect(page.getByLabel(HIKING)).toBeChecked();
  await expect(page.locator('#warnings')).toBeEmpty();
});

/* ---------- the cards (#403, part of #397) ---------- */

// One summit, ZZ/TE-001, with `n` alerts; the view kept at its place, so
// the start does not move the map.
const CARD_ALERTS = n => Array.from({ length: n }, (_, i) => ({ id: i + 1, dateActivated: new Date(Date.now() + (3 + i) * 3600_000).toISOString().slice(0, 19),
  associationCode: 'ZZ', summitCode: 'TE-001', summitDetails: 'Test Peak', frequency: '7.032-cw', comments: i ? '' : 'first one',
  activatingCallsign: `OE${i}XYZ`, activatorName: '', posterCallsign: 'OE3XYZ' }));
async function stubCard(page, alerts) {
  await hookLeaflet(page);
  await keepView(page, VIEW);
  await page.route(TILE_HOSTS, route => route.fulfill({ contentType: 'image/png', body: TILE }));
  await stubSota(page, {
    '/api/alerts': route => route.fulfill({ json: alerts }),
    '/api/summits/ZZ/TE-001': route => route.fulfill({ json: summitJson }),
  });
}

// Moves the map so that the pin of the marker (or of the dot at `dot`)
// stands at the fractions fx, fy of the map, 10 px inside its edges, and
// opens its card as a click does. Returns the card, the map, the visible
// controls and the pin, in the coordinates of the window, and how often
// the map started to move for the card.
const openCardAt = (page, fx, fy, dot = null) => page.evaluate(([fx, fy, dot]) => {
  const map = window.__map;
  map.closePopup();
  // a move draws the dots again: find the dot after it
  const find = () => {
    let found = null;
    if (dot) found = window.__dots.find(m => m._map && m.getLatLng().lat === dot.lat && m.getLatLng().lng === dot.lon);
    else map.eachLayer(l => { if (l instanceof L.Marker && l.getPopup()) found = l; });
    return found;
  };
  const size = map.getSize();
  const p = map.latLngToContainerPoint(find().getLatLng());
  map.panBy([p.x - (10 + fx * (size.x - 20)), p.y - (10 + fy * (size.y - 20))], { animate: false });
  const layer = find();
  let moves = 0;
  const count = () => { moves++; };
  map.on('movestart', count);
  const centre = map.getCenter();
  layer.fire('click');
  map.off('movestart', count);
  const box = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  const c = map.getContainer();
  const m = c.getBoundingClientRect();
  const pin = map.latLngToContainerPoint(layer.getLatLng());
  // this card: Leaflet fades the one before out, and removes it later
  const popup = layer.getPopup().getElement();
  const tip = popup.querySelector('.leaflet-popup-tip');
  const content = popup.querySelector('.leaflet-popup-content');
  return {
    card: box(popup.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect()),
    map: box(m),
    controls: [...c.querySelectorAll('.leaflet-control')].filter(n => n.getClientRects().length).map(n => box(n.getBoundingClientRect())),
    pin: { x: m.left + pin.x, y: m.top + pin.y },
    tip: tip.getClientRects().length ? box(tip.getBoundingClientRect()) : null,
    scrolls: content.scrollHeight > content.clientHeight && getComputedStyle(content).overflowY === 'auto',
    sideways: content.scrollWidth - content.clientWidth,
    text: content.textContent,
    moves, moved: !map.getCenter().equals(centre),
  };
}, [fx, fy, dot]);

// The card is completely in the map, under no control, the map did not
// move, and the tip shows only below a card that is above its pin.
function expectCardPlaced(at, label) {
  const { card, map, controls, pin, tip } = at;
  expect(card.left, label).toBeGreaterThanOrEqual(map.left);
  expect(card.top, label).toBeGreaterThanOrEqual(map.top);
  expect(card.right, label).toBeLessThanOrEqual(map.right);
  expect(card.bottom, label).toBeLessThanOrEqual(map.bottom);
  for (const c of controls) {
    const apart = card.right <= c.left || c.right <= card.left || card.bottom <= c.top || c.bottom <= card.top;
    expect(apart, `${label}: under the control at ${JSON.stringify(c)}`).toBe(true);
  }
  expect([at.moves, at.moved], label).toEqual([0, false]);
  if (tip) {
    expect(card.bottom, `${label}: a tip, so the card is above the pin`).toBeLessThanOrEqual(pin.y);
    expect(Math.abs((tip.left + tip.right) / 2 - pin.x), `${label}: the tip is on the pin`).toBeLessThanOrEqual(2);
  }
}

const PLACES = [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]];
for (const width of [1400, 390, 320]) {
  test(`cards: at the corners, the edges and the centre of the map, ${width} px wide, the card is in the map and under no control`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await stubCard(page, CARD_ALERTS(8));
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('8 alerts · 1 summits on map · 0 yours');
    for (const [fx, fy] of PLACES) {
      const at = await openCardAt(page, fx, fy);
      expectCardPlaced(at, `${width} px, pin at ${fx}, ${fy}`);
      // eight alerts are higher than the room on a phone: they scroll in the card
      if (width === 320) expect(at.scrolls, `${fx}, ${fy}`).toBe(true);
    }
  });
}

test('cards: the card of a dot in a corner is in the map, and the map does not move for it', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'desktop layout: the dots in a wide view');
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubDots(page);
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('1 alerts · 2 summits on map · 0 yours');
  await openGroups(page, ['btn-group-summits']);
  await page.locator('#btn-toggle-all-summits').click();
  await expectDots(page, 900);
  for (const [fx, fy] of [[0, 0], [1, 1]]) {
    const at = await openCardAt(page, fx, fy, DOTS[0]);
    expect(at.text).toContain('ZZ/DT-000');
    expectCardPlaced(at, `dot at ${fx}, ${fy}`);
  }
});

test('cards: the pointer on a pin at the edge opens its card in the map, and the map does not move', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'hover: desktop');
  await page.setViewportSize({ width: 1100, height: 800 });
  await stubCard(page, CARD_ALERTS(2));
  await page.goto('tools/sota-alerts/');
  await expect(page.locator('#stats')).toHaveText('2 alerts · 1 summits on map · 0 yours');
  await openCardAt(page, 1, 0.5);
  await page.evaluate(() => window.__map.closePopup());
  await expect(page.locator('.leaflet-popup')).toHaveCount(0);
  const centre = await page.evaluate(() => window.__map.getCenter());
  // a real pointer: hover() would first scroll the pin into the window,
  // and Firefox scrolls the map's own box for that
  const pin = await page.locator('.leaflet-marker-icon[aria-label^="ZZ/TE-001:"]').boundingBox();
  await page.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2);
  const card = page.locator('.leaflet-popup-content-wrapper');
  await expect(card).toBeVisible();
  const [c, m] = await Promise.all([card.boundingBox(), page.locator('#map').boundingBox()]);
  expect(c.x + c.width).toBeLessThanOrEqual(m.x + m.width);
  expect(c.y).toBeGreaterThanOrEqual(m.y);
  expect(await page.evaluate(() => window.__map.getCenter())).toEqual(centre);
});

// Two alerts at fixed times in Vienna (UTC+1 in December): the second one
// is on the next day there.
const DATED = ['2027-12-17T14:05:00Z', '2027-12-17T23:30:00Z'].map((d, i) => ({ ...CARD_ALERTS(1)[0], id: i + 1, dateActivated: d, activatingCallsign: `OE${i + 1}XYZ` }));

test.describe('cards in Vienna', () => {
  test.use({ timezoneId: 'Europe/Vienna' });
  test('cards: the order of the parts; each alert has its date and time, the other zone below with its date only on another day', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await stubCard(page, DATED);
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('2 alerts · 1 summits on map · 0 yours');
    // the centre of a desktop map has room: the card is above the pin, with the tip
    const centre = await openCardAt(page, 0.5, 0.5);
    if (!testInfo.project.name.startsWith('mobile')) expect(centre.tip).not.toBeNull();
    const popup = page.locator('.leaflet-popup .sota-popup');
    // name; reference, height and points; the two links on one line; the buttons; the alerts
    await expect(popup.locator(':scope > *')).toHaveText([
      'Test Peak', 'ZZ/TE-001 · 1000m · 4 pts · JN77SM', 'sotadata ↗sotl.as ↗', /^set as referencepin this summit$/, /^OE1XYZ/, /^OE2XYZ/]);
    const tops = await popup.locator('a').evaluateAll(as => as.map(a => a.getBoundingClientRect().top));
    expect(tops[0]).toBe(tops[1]);
    const times = page.locator('.leaflet-popup .sota-popup .alert-time');
    const others = page.locator('.leaflet-popup .sota-popup .alert-time-other');
    await expect(times).toHaveText(['2027-12-17 14:05Z', '2027-12-17 23:30Z']);
    await expect(others).toHaveText(['local 15:05', 'local 2027-12-18 00:30']);
    // local selected: UTC is the other zone
    await page.locator('[data-time-choice="local"]').click();
    await openCardAt(page, 0.5, 0.5);
    await expect(times).toHaveText(['2027-12-17 15:05', '2027-12-18 00:30']);
    await expect(others).toHaveText(['UTC 14:05Z', 'UTC 2027-12-17 23:30Z']);
  });
});

// No sideways scroll with a card open, at 320 px and at 200 % zoom of a
// 1280 px window (WCAG 1.4.10, 1.4.4), in English and German.
for (const width of [320, 640]) {
  test(`cards: reflow at ${width} px with a card open, in English and German`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await stubCard(page, CARD_ALERTS(3));
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('3 alerts · 1 summits on map · 0 yours');
    for (const lang of ['en', 'de']) {
      if (lang === 'de') await page.locator('[data-lang="de"]').click();
      const at = await openCardAt(page, 1, 0);
      expectCardPlaced(at, lang);
      expect(await page.locator('html').evaluate(e => e.scrollWidth - e.clientWidth), lang).toBeLessThanOrEqual(0);
      expect(at.sideways, lang).toBeLessThanOrEqual(0);
    }
  });
}

// The credits are in this check: their links are underlined (WCAG 1.4.1).
for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`cards: axe-core WCAG 2.2 A/AA on the map with a card open and the credits, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await stubCard(page, CARD_ALERTS(2));
    await page.goto('tools/sota-alerts/');
    await expect(page.locator('#stats')).toHaveText('2 alerts · 1 summits on map · 0 yours');
    await openCardAt(page, 0.5, 0.5);
    await expect(page.locator('.leaflet-popup .sota-popup')).toBeVisible();
    const violations = await page.evaluate(async () => {
      await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
      const r = await globalThis.axe.run({ include: [['#map']] },
        { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    expect(violations).toEqual([]);
    // axe leaves `link-in-text-block` open over the tiles (it cannot read
    // the background there): the links of the credits are underlined
    const lines = await page.locator('.leaflet-control-attribution a').evaluateAll(as => as.map(a => getComputedStyle(a).textDecorationLine));
    expect(lines.length).toBeGreaterThan(1);
    expect(new Set(lines)).toEqual(new Set(['underline']));
  });
}
