// The single-file bundles (confirm/confirm-offline.html,
// notfunk/notfunk-offline.html, netlog/netlog-offline.html,
// adif/adif-editor.html) are made for file:// (USB stick, laptop without a
// server): download each from the built site, open the saved copy from
// file:// and check that it starts without errors and loads nothing else.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { test, expect, bootstrapApplied } from './fixtures.mjs';

async function openSavedCopy(page, request, path, testInfo, { offline = false } = {}) {
  const res = await request.get(path);
  expect(res.status(), path).toBe(200);
  const file = testInfo.outputPath(path.split('/').pop());
  await writeFile(file, await res.body());
  const url = pathToFileURL(file).href;
  const requests = [];
  page.on('request', req => requests.push(req.url()));
  if (offline) await page.context().setOffline(true); // before the file opens
  await page.goto(url);
  return { url, requests };
}

test('confirm-offline.html runs from file://', async ({ page, request }, testInfo) => {
  const { url, requests } = await openSavedCopy(page, request, 'tools/confirm/confirm-offline.html', testInfo);
  await expect(page).toHaveTitle('Bestätigungsverkehr');
  await expect(page.locator('#view-events')).toBeVisible();
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  // the offline data is inlined: the location search works without a server
  await page.getByRole('button', { name: /Standort/ }).click();
  await page.locator('#loc-q').fill('Donauturm');
  await expect(page.locator('#loc-results .loc-cand').first()).toContainText('Donauturm', { timeout: 30_000 });
  // the main workflow: a log and a saved entry
  await page.getByRole('button', { name: '+ Neues Log' }).click();
  await page.locator('#new-event input[name="title"]').fill('E2E Datei');
  await page.getByRole('button', { name: /Log anlegen/ }).click();
  await expect(page.locator('#view-log')).toBeVisible();
  await page.locator('#f-call').fill('OE1ABC');
  await page.locator('#f-call').press('Shift+Enter');
  await expect(page.locator('#log-body')).toContainText('OE1ABC');
  expect(requests.filter(u => u !== url && !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([]);
});

test('notfunk-offline.html runs from file://', async ({ page, request }, testInfo) => {
  const { url, requests } = await openSavedCopy(page, request, 'tools/notfunk/notfunk-offline.html', testInfo, { offline: true });
  await expect(page).toHaveTitle('Notfunk-Meldebuch');
  await expect(page.locator('#view-ops')).toBeVisible();
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_STARTED === true)).toBe(true);
  // the file is the offline copy: no download card, no links out of it
  await expect(page.locator('#offline-card')).toBeHidden();
  await expect(page.locator('#st-offline')).toHaveText('Offline-Datei');
  // the location search too (#108): its data is inlined
  await page.getByRole('button', { name: /Standort/ }).click();
  await page.locator('#loc-q').fill('Donauturm');
  await expect(page.locator('#loc-results .loc-cand').first()).toContainText('Donauturm', { timeout: 30_000 });
  // the empty form (Vordruck) is a PDF written in the page: no request, from file:// too
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    window.__blobs = new Map();
    const make = URL.createObjectURL;
    URL.createObjectURL = blob => { const u = make(blob); window.__blobs.set(u, blob); return u; };
    window.open = u => { window.__opened = u; return {}; };
  });
  await page.getByRole('button', { name: 'Leeres Formular (PDF)' }).click();
  const pdf = await page.evaluate(async () => {
    const blob = window.__blobs.get(window.__opened);
    return { type: blob.type, text: await blob.text() };
  });
  expect(pdf.type).toBe('application/pdf');
  expect(pdf.text.startsWith('%PDF-1.4')).toBe(true);
  expect(pdf.text).toContain('/Count 1');
  // Bootstrap is in the file: its button paints the primary action in the
  // theme's accent, its collapse opens the form
  const newOp = page.getByRole('button', { name: '+ Neuer Einsatz' });
  await bootstrapApplied(newOp);
  // the main workflow: an operation and a saved message
  await newOp.click();
  await page.locator('#new-op.show').waitFor();
  await page.locator('#n-name').fill('E2E Datei');
  await page.locator('#n-prefix').fill('d1');
  await page.locator('#n-operator').fill('oe1ebg');
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await page.locator('#m-from').fill('Leitstelle');
  await page.locator('#m-to').fill('Stab');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Ohne Netz');
  await page.locator('#m-text').fill('Meldung aus der Datei');
  await page.locator('#m-readback').check();
  await page.locator('#m-text').press('Shift+Enter');
  await expect(page.locator('#book-body')).toContainText('Ohne Netz');
  expect(requests.filter(u => u !== url && !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([]);
});

test('netlog-offline.html runs from file://: a session, a check-in from the callsign list, kept over a reload', async ({ page, request }, testInfo) => {
  const { url, requests } = await openSavedCopy(page, request, 'tools/netlog/netlog-offline.html', testInfo, { offline: true });
  await expect(page).toHaveTitle('Netlog');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  // the file is the offline copy: no download card, no link out of it
  await expect(page.locator('#st-offline')).toHaveText('Offline-Datei');
  await expect(page.locator('#offline-card')).toBeHidden();
  await expect(page.locator('#home-link')).toBeHidden();
  // the manual is online: the help has no link to it
  await page.locator('#btn-help').click();
  await expect(page.locator('#help-dlg')).toBeVisible();
  await expect(page.locator('#help-manual')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#help-dlg')).toBeHidden();
  // Bootstrap is in the file: its look, and its collapse opens the form
  await bootstrapApplied(page.locator('#btn-new-session'));
  await page.locator('#btn-new-session').click();
  await page.locator('#session-form.show').waitFor();
  await page.locator('#sf-own').fill('OE0QXZ');
  await page.locator('#session-form button[type=submit]').click();
  await expect(page.locator('#checkin-call')).toBeVisible();
  // the inlined callsign list suggests (any real OE callsign will do)
  await page.locator('#checkin-call').fill('OE1');
  await expect(page.locator('#checkin-pop button').first()).toBeVisible({ timeout: 30_000 });
  await page.locator('#checkin-call').fill('OE0QXA');
  await page.locator('#checkin-name').fill('Probe');
  await page.locator('#checkin-name').press('Enter');
  await expect(page.locator('#roster li', { hasText: 'OE0QXA' })).toBeVisible();
  // the main workflow: a saved note
  await page.locator('#station-rounds textarea.composer-text').fill('Notiz aus der Datei');
  await page.locator('#station-rounds textarea.composer-text').press('Enter');
  await expect(page.locator('#station-rounds li.note textarea.note-text')).toHaveValue('Notiz aus der Datei');
  await expect(page.locator('#st-save')).toContainText(/gespeichert/);
  await page.reload();
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await expect(page.locator('#station-rounds li.note textarea.note-text')).toHaveValue('Notiz aus der Datei');
  await expect(page.locator('#roster li', { hasText: 'OE0QXA' })).toBeVisible();
  expect(requests.filter(u => u !== url && !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([]);
});

test('adif-editor.html runs from file://', { tag: '@adif' }, async ({ page, request }, testInfo) => {
  await page.addInitScript(() => { try { localStorage.setItem('oe1ebg-adif-lang', 'en'); } catch { /* blocked */ } }); // English texts below (the editor follows the browser: de-AT)
  const { url, requests } = await openSavedCopy(page, request, 'tools/adif/adif-editor.html', testInfo, { offline: true });
  await expect(page).toHaveTitle('ADIF Editor');
  // Bootstrap is in the file: its look, and its collapse opens the panel
  await bootstrapApplied(page.locator('#btn-open'));
  await page.getByRole('button', { name: 'tools', exact: true }).click();
  await page.locator('#tools-panel.show').waitFor();
  // the shared Esc rule (panels.js) is in the file too
  await page.locator('#tpl-input').press('Escape');
  await expect(page.locator('#tools-panel')).toBeHidden();
  await expect(page.getByRole('button', { name: 'tools', exact: true })).toBeFocused();
  // new and clear (its <dialog>) work in the bundle too
  await page.locator('#btn-new').click();
  await expect(page.locator('#drop thead th[data-col]')).toHaveCount(8);
  await expect(page.locator('#drop tbody tr[data-ri="0"] td[data-col="CALL"]')).toBeFocused();
  await expect(page.locator('#drop tbody tr[data-ri="0"] td[data-col="BAND"] select')).toHaveAttribute('aria-label', 'BAND, row 1');
  await page.locator('#btn-clear').click();
  const dlg = page.getByRole('dialog', { name: 'Clear the editor?' });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('#empty-msg')).toBeVisible();
  expect(requests.filter(u => u !== url && !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([]);
});

// The licence of the inlined Bootstrap (#274): at the end of the help, reached
// with the keyboard only, on the narrowest screen. WebKit skips links with
// Tab, so the number of presses differs between the browsers.
for (const [lang, label] of [['de', 'Lizenztext bootstrap'], ['en', 'Licence text bootstrap']]) {
  test(`adif-editor.html: the licence text opens with the keyboard (${lang})`, { tag: '@adif' }, async ({ page, request }, testInfo) => {
    await page.addInitScript(l => { try { localStorage.setItem('oe1ebg-adif-lang', l); } catch { /* blocked */ } }, lang);
    await page.setViewportSize({ width: 320, height: 640 });
    await openSavedCopy(page, request, 'tools/adif/adif-editor.html', testInfo, { offline: true });
    const help = page.locator('#help-dlg');
    const summary = help.locator('.vendor-license summary');
    const text = help.locator('.vendor-license pre');
    await page.keyboard.press('?');
    await expect(help).toBeVisible();
    for (let i = 0; i < 15 && !await summary.evaluate(el => el === document.activeElement); i++) await page.keyboard.press('Tab');
    await expect(summary).toBeFocused();
    await expect(summary).toHaveText(label);
    expect((await summary.boundingBox()).height, 'target size (SC 2.5.8)').toBeGreaterThanOrEqual(24);
    await expect(text).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(text).toBeVisible();
    await expect(text).toContainText('Permission is hereby granted');
    for (const box of [help.locator('.modal-body'), text]) {
      expect(await box.evaluate(el => el.scrollWidth - el.clientWidth), 'no sideways scrolling').toBeLessThanOrEqual(0);
    }
    await page.keyboard.press('Escape');
    await expect(help).toBeHidden();
  });
}

// The download link must save the bundle itself, also while the service
// worker controls the page: Firefox sends the <a download> click as a
// navigation, and the worker's old navigation fallback answered it with the
// start page (~30 KB instead of the multi-MB file).
for (const [tool, bundle, saveAs] of [
  ['confirm', 'confirm-offline.html', 'bestaetigungsverkehr-offline.html'],
  ['notfunk', 'notfunk-offline.html', 'notfunk-meldebuch-offline.html'],
  ['netlog', 'netlog-offline.html', 'netlog-offline.html'],
]) {
  test(`${bundle} downloads whole from the installed tool`, async ({ page, request, browserName }) => {
    test.skip(browserName === 'webkit', 'service workers: Chromium and Firefox only');
    const expected = await (await request.get(`tools/${tool}/${bundle}`)).body();
    await page.goto(`tools/${tool}/`);
    await expect(page.locator('#st-offline')).toHaveText(/offline bereit/, { timeout: 45_000 });
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const download = page.waitForEvent('download');
    await page.locator('#offline-card a[download]').click();
    const file = await (await download).path();
    expect((await download).suggestedFilename()).toBe(saveAs);
    expect((await readFile(file)).equals(expected)).toBe(true);
    // the same fallback, reproducible in every browser with service workers:
    // opening the bundle is a navigation too
    await page.goto(`tools/${tool}/${bundle}`);
    expect(await page.evaluate(() => typeof globalThis.OE1EBG_DATA)).toBe('object');
  });
}

test('saved ADIF editor imports, edits and exports Unicode ADX without networking', { tag: '@adif' }, async ({ page, request }, testInfo) => {
  await page.addInitScript(() => { try { localStorage.setItem('oe1ebg-adif-lang', 'en'); } catch { /* blocked */ } }); // English texts below (the editor follows the browser: de-AT)
  const { url, requests } = await openSavedCopy(page, request, 'tools/adif/adif-editor.html', testInfo, { offline: true });
  const source = '<ADX><HEADER><ADIF_VER>3.1.8</ADIF_VER></HEADER><RECORDS><RECORD><CALL>OE1AB</CALL><QSO_DATE>20261012</QSO_DATE><TIME_ON>1200</TIME_ON><BAND>20m</BAND><MODE>SSB</MODE><NAME_INTL>Éva 😀</NAME_INTL></RECORD></RECORDS></ADX>';
  await page.locator('#file-input').setInputFiles({ name: 'offline.adx', mimeType: 'application/xml', buffer: Buffer.from(source) });
  await expect(page.locator('#stats')).toContainText('1 QSOs');
  const name = page.locator('td[data-col="NAME_INTL"]');
  await name.fill('Änne 😀'); await name.press('Tab');
  await expect(page.locator('#validation-summary')).toContainText('current log');
  const download = page.waitForEvent('download');
  await page.locator('#btn-export-adx').click();
  const result = await download;
  expect(result.suggestedFilename()).toBe('offline.adx');
  const { readFile } = await import('node:fs/promises');
  expect(await readFile(await result.path(), 'utf8')).toContain('<NAME_INTL>Änne 😀</NAME_INTL>');
  expect(requests.filter(u => u !== url && !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([]);
});
