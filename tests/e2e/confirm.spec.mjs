// Confirmation log (/tools/confirm/): loads, a log can be created and a check-in
// logged, the offline location search answers, CSV and ADIF export download
// and the ADI file passes the strict ADIF 3.1.7 reader the unit tests use.
import { readFileSync, writeFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as pathJoin } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, downloadText, offlineSettled, closeWhileOpening } from './fixtures.mjs';
import { readADI } from '../adif-spec.mjs';

async function openNewLog(page, title, template = null) {
  await page.goto('tools/confirm/');
  // (the <h1> is hidden at phone widths)
  await expect(page).toHaveTitle('Bestätigungsverkehr');
  await expect(page.locator('#view-events')).toBeVisible();
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  await offlineSettled(page);
  await page.getByRole('button', { name: '+ Neues Log' }).click();
  // the title has the focus at once; the buttons below it are clipped
  // until the panel has finished opening
  await expect(page.locator('#new-event input[name="title"]')).toBeFocused();
  await expect(page.locator('#new-event.show')).toBeVisible();
  await page.locator('#new-event input[name="title"]').fill(title);
  if (template) await page.locator('#new-template').selectOption(template);
  await page.getByRole('button', { name: /Log anlegen/ }).click();
  await expect(page.locator('#view-log')).toBeVisible();
  await expect(page.locator('#log-title')).toHaveValue(title);
}

// The stored event of the open log, read or patched behind the app's back
// (another tab's write).
const storedEvent = page => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('oe1ebg-confirm');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const all = db.transaction('events').objectStore('events').getAll();
    all.onsuccess = () => { db.close(); resolve(all.result[0]); };
  };
}));
const patchStoredEvent = (page, patch) => page.evaluate(p => new Promise((resolve, reject) => {
  const open = indexedDB.open('oe1ebg-confirm');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const t = db.transaction('events', 'readwrite');
    const os = t.objectStore('events');
    const all = os.getAll();
    all.onsuccess = () => { os.put({ ...all.result[0], ...p }); };
    t.oncomplete = () => { db.close(); resolve(); };
    t.onerror = () => reject(t.error);
  };
}), patch);

async function logCall(page, call) {
  await page.locator('#f-call').fill(call);
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText(call);
}

async function exportAs(page, kind) {
  await page.locator('#btn-export-menu').click();
  const download = page.waitForEvent('download');
  await page.locator(`#export-list [data-export="${kind}"]`).click();
  return download;
}

test('loads and shows the log list', async ({ page }) => {
  await page.goto('tools/confirm/');
  await expect(page.locator('#view-events')).toBeVisible();
  await expect(page.locator('#banner')).toBeHidden();
  // The app started (index.html shows a banner after 8 s otherwise).
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_STARTED === true)).toBe(true);
  // Storage opened (not the #st-storage chip: Firefox asks the user before
  // navigator.storage.persist() resolves, so it stays "prüfe…" headless).
  await expect(page.locator('#st-backend')).toHaveText('IndexedDB');
});

test('logs a check-in and exports CSV and ADIF', async ({ page }) => {
  await openNewLog(page, 'E2E Rundspruch');
  await logCall(page, 'OE1ABC');
  await logCall(page, 'OE3XYZ');
  await expect(page.locator('#st-unique')).toHaveText('2');
  await expect(page.locator('#st-total')).toHaveText('2');

  const csvDownload = await exportAs(page, 'csv');
  expect(csvDownload.suggestedFilename()).toMatch(/_E2E-Rundspruch\.csv$/);
  const csv = await downloadText(csvDownload);
  expect(csv).toContain('OE1ABC');
  expect(csv).toContain('OE3XYZ');

  // An empty header (no frequency/mode) makes the ADIF export list what a
  // logbook program would miss first; export anyway.
  await page.locator('#btn-export-menu').click();
  const adifDownload = page.waitForEvent('download');
  await page.locator('#export-list [data-export="adif"]').click();
  const force = page.getByRole('button', { name: 'Trotzdem exportieren' });
  await Promise.race([adifDownload, force.waitFor()]);
  if (await force.isVisible()) await force.click();
  const adi = await adifDownload;
  expect(adi.suggestedFilename()).toMatch(/\.adi$/);
  const text = await downloadText(adi);
  expect(text).toMatch(/<EOH>/i);
  const { records } = readADI(text);
  expect(records.map(r => r.CALL)).toEqual(['OE1ABC', 'OE3XYZ']);
});

test('offline location search finds a landmark', async ({ page }) => {
  await page.goto('tools/confirm/');
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  const btn = page.getByRole('button', { name: /Standort/ });
  // Enter, then typing at once: the search field has every key, none is
  // lost while the panel opens (#252)
  await btn.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Donauturm');
  await expect(page.locator('#loc-panel')).toBeVisible();
  await expect(page.locator('#loc-q')).toBeFocused();
  await expect(page.locator('#loc-q')).toHaveValue('Donauturm');
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#loc-results .loc-cand').first()).toContainText('Donauturm', { timeout: 30_000 });
  await expect(page.locator('#loc-status')).toHaveClass(/ok/);
  // (Bootstrap ignores a close while the panel still opens, 0.35 s)
  await expect(page.locator('#loc-panel.show')).toBeVisible();
  // "schließen" closes it, the focus goes back to the button (#252)
  await page.locator('#loc-close').click();
  await expect(page.locator('#loc-panel')).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  // also while the panel still opens (#237)
  expect(await closeWhileOpening(page, '#btn-loc', '#loc-panel', '#loc-close')).toBe(true);
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#loc-panel')).toBeHidden();
});

// "Exportieren" is a Bootstrap dropdown with the keys of the APG menu
// button: Enter (or ↓) opens it with the first entry focused, ↑/↓ move,
// Esc closes it and the focus goes back; the CSV options keep it open and
// the separator keeps its own arrow keys (#252).
test('Exportieren menu: keyboard, Esc returns the focus, CSV options keep it open', async ({ page }) => {
  await openNewLog(page, 'E2E Menü');
  const btn = page.locator('#btn-export-menu');
  const list = page.locator('#export-list');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.focus();
  await page.keyboard.press('Enter');
  await expect(list).toBeVisible();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(list.locator('[data-export="csv"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(list.locator('[data-export="adif"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');

  await page.keyboard.press('ArrowDown');
  await expect(list).toBeVisible();
  await expect(list.locator('[data-export="csv"]')).toBeFocused();
  // the CSV options: a click keeps the menu open, ↓ changes the separator.
  // A click on the label text, not the checkbox: Bootstrap never closes a
  // menu for a click on an <input>, so only the label proves auto-close
  // "outside".
  await page.getByText('mit Operator-Kommentaren').click();
  await expect(page.locator('#csv-comments')).toBeChecked();
  await expect(list).toBeVisible();
  // (a synthetic key: a real ↓ opens the native list on some platforms)
  await page.locator('#csv-sep').focus();
  const kept = await page.locator('#csv-sep').evaluate(sel =>
    sel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })));
  expect(kept).toBe(true); // not prevented: the select changes its value
  await expect(page.locator('#csv-sep')).toBeFocused();
  await expect(list).toBeVisible();
  // a click outside closes it
  await page.locator('#log-title').click();
  await expect(list).toBeHidden();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
});

// "Zusammenfassung" opens the summary text in the shared dialog frame
// (<dialog class="modal">, as the help): the text is there, the copy
// button reports in the dialog, Esc and "Schließen" close it and the focus
// is on "Exportieren" again (#260). The text has the first focus, also when
// a short window makes the dialog body scroll.
test('Zusammenfassung: the summary dialog shows the text, copies it, closes with Esc and Schließen and returns the focus', async ({ page }) => {
  await openNewLog(page, 'E2E Zusammenfassung');
  await logCall(page, 'OE1ABC');
  await page.setViewportSize({ width: 640, height: 450 });
  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="summary"]').click();
  const dlg = page.getByRole('dialog', { name: 'Zusammenfassung' });
  await expect(dlg).toBeVisible();
  await expect(page.locator('#dlg-text')).toHaveValue(/OE1ABC/);
  await expect(page.locator('#dlg-text')).toBeFocused();
  await page.locator('#dlg-copy').click();
  await expect(page.locator('#dlg-status')).toHaveText(/kopiert ✓|Kopieren nicht möglich/);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.locator('#view-log')).toBeVisible();
  await expect(page.locator('#btn-export-menu')).toBeFocused();

  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="summary"]').click();
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: 'Schließen' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('#btn-export-menu')).toBeFocused();
});

// "+ Neues Log" opens in place (a collapse, not a dialog): the title gets
// the focus; Abbrechen and Esc close it and the focus goes back (#252).
test('+ Neues Log: opens with the title focused, typing at once keeps every key, Abbrechen and Esc return the focus, also while it opens', async ({ page }) => {
  await page.goto('tools/confirm/');
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  const btn = page.getByRole('button', { name: '+ Neues Log' });
  const title = page.locator('#new-event input[name="title"]');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(title).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  // (Bootstrap ignores a toggle while the panel still opens, 0.35 s)
  const open = page.locator('#new-event.show');
  await expect(open).toBeVisible();
  await page.getByRole('button', { name: 'Abbrechen (Esc)' }).click();
  await expect(page.locator('#new-event')).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  // Enter, then typing at once: the title has every key (none is lost
  // while the form opens)
  await page.keyboard.press('Enter');
  await page.keyboard.type('Rundspruch');
  await expect(title).toBeFocused();
  await expect(title).toHaveValue('Rundspruch');
  await expect(open).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#new-event')).toBeHidden();
  await expect(btn).toBeFocused();
  // Esc while the form still opens, where Bootstrap's own hide() does nothing (#237)
  expect(await closeWhileOpening(page, '#btn-new-event', '#new-event')).toBe(true);
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#new-event')).toBeHidden();
  // a click on the button of the open form closes it
  await btn.click();
  await expect(page.locator('#new-event.show')).toBeVisible();
  await btn.click();
  await expect(page.locator('#new-event')).toBeHidden();
});

test('two immediate submits create one line with number 1', async ({ page }) => {
  await openNewLog(page, 'E2E Doppelt');
  await page.locator('#f-call').fill('OE1ABC');
  // Enter and button in the same tick: the second must be ignored.
  await page.evaluate(() => {
    const form = document.querySelector('#entry-form');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#log-body')).toContainText('OE1ABC');
  await expect(page.locator('#st-total')).toHaveText('1');
  const backup = JSON.parse(await downloadText(await exportAs(page, 'json')));
  const { event, entries } = backup.events[0];
  expect(entries.map(e => e.seq)).toEqual([1]);
  expect(event.nextSeq).toBe(2);
  // the guard is released: the next line is number 2
  await logCall(page, 'OE3XYZ');
  const again = JSON.parse(await downloadText(await exportAs(page, 'json')));
  expect(again.events[0].entries.map(e => e.seq).sort()).toEqual([1, 2]);
});

// The logs view on Bootstrap (#250): a restore from examples/backups shows
// its result as a warning alert with role=status and the OK button
// focused; the logs are cards; the tabs are a switch (aria-pressed).
test('a restore shows an alert, the logs as cards, the tabs as a switch', async ({ page }) => {
  await page.goto('tools/confirm/');
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  await offlineSettled(page);
  await page.locator('#import-file').setInputFiles(fileURLToPath(new URL('../../examples/backups/confirm-full.json', import.meta.url)));
  const msg = page.locator('#import-msg');
  await expect(msg).toContainText('4 Logs importiert');
  await expect(msg).toHaveClass('alert alert-warning');
  await expect(msg).toHaveAttribute('role', 'status');
  await expect(msg.getByRole('button', { name: 'OK' })).toBeFocused();
  const cards = page.locator('#event-list > li.event-card.card');
  await expect(cards).toHaveCount(4);
  await expect(cards.first().getByRole('button', { name: /öffnen/ })).toBeVisible();
  const archive = page.locator('#event-tabs').getByRole('button', { name: 'Archiv' });
  await archive.click();
  await expect(archive).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#event-tabs').getByRole('button', { name: 'Aktiv' })).toHaveAttribute('aria-pressed', 'false');
});

test('importing a backup that reuses a line id leaves the existing log untouched', async ({ page }) => {
  await openNewLog(page, 'E2E Bestand');
  await logCall(page, 'OE1ABC');
  const backup = JSON.parse(await downloadText(await exportAs(page, 'json')));
  const orig = backup.events[0];
  // Same line id (and a revision of it), fresh event id, other callsign.
  const foreign = JSON.parse(JSON.stringify(orig));
  foreign.event.id = 'fremdes-log';
  foreign.event.title = 'E2E Fremd';
  foreign.entries[0].eventId = 'fremdes-log';
  foreign.entries[0].call = 'OE9ZZZ';
  foreign.revisions = [{ id: 'rev-1', eventId: 'fremdes-log', entryId: foreign.entries[0].id, savedAt: foreign.entries[0].created, reason: 'edit', data: { ...orig.entries[0], eventId: 'fremdes-log' } }];
  await page.getByRole('button', { name: '← Logs' }).click();
  await expect(page.locator('#view-events')).toBeVisible();
  await page.locator('#import-file').setInputFiles({
    name: 'fremd.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...backup, events: [foreign] })),
  });
  await expect(page.locator('#import-msg')).toContainText('1 Log importiert');
  await expect(page.locator('#import-msg')).toContainText('als Kopie');
  await expect(page.locator('#import-msg')).toContainText('Das Werkzeug hat nichts überschrieben');
  // Open the original: still OE1ABC, still its own log.
  await page.locator('#event-list').getByText('E2E Bestand', { exact: true }).first().click();
  await expect(page.locator('#log-body')).toContainText('OE1ABC');
  await expect(page.locator('#log-body')).not.toContainText('OE9ZZZ');
  await expect(page.locator('#st-total')).toHaveText('1');
});

test('a malformed backup is rejected as a whole and changes nothing', async ({ page }) => {
  await openNewLog(page, 'E2E Unberührt');
  await logCall(page, 'OE1ABC');
  const backup = JSON.parse(await downloadText(await exportAs(page, 'json')));
  const bad = JSON.parse(JSON.stringify(backup.events[0]));
  bad.event.id = 'kaputt';
  bad.entries = [{ id: 'x', eventId: 'anderes-log', seq: 1, call: 'OE1X', ts: '2026-10-04T16:00:00.000Z' }];
  const valid = JSON.parse(JSON.stringify(backup.events[0]));
  valid.event.id = 'gueltig';
  valid.event.title = 'E2E Gültig';
  valid.entries[0] = { ...valid.entries[0], id: 'gueltig-1', eventId: 'gueltig' };
  await page.getByRole('button', { name: '← Logs' }).click();
  await page.locator('#import-file').setInputFiles({
    name: 'kaputt.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...backup, events: [valid, bad] })),
  });
  await expect(page.locator('#import-msg')).toContainText('Nicht importiert');
  await expect(page.locator('#import-msg')).toContainText('das Werkzeug hat nichts geändert');
  // not even the valid first log was added
  await expect(page.locator('#event-list')).not.toContainText('E2E Gültig');
  await expect(page.locator('#event-list')).toContainText('E2E Unberührt');
});

test('a title edit pending in the debounce survives an immediate save', async ({ page }) => {
  await openNewLog(page, 'E2E Alt');
  await page.locator('#log-title').fill('E2E Neu');
  await page.locator('#f-call').fill('OE1ABC');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('OE1ABC');
  await expect(page.locator('#log-title')).toHaveValue('E2E Neu');
  await expect.poll(() => storedEvent(page).then(e => e.title)).toBe('E2E Neu');
  expect((await storedEvent(page)).nextSeq).toBe(2);
});

test('a header write from a tab with a stale counter never lowers nextSeq', async ({ page }) => {
  await openNewLog(page, 'E2E Zähler');
  await logCall(page, 'OE1ABC');
  // another tab issued numbers up to 8
  await patchStoredEvent(page, { nextSeq: 9 });
  await page.locator('#log-title').fill('E2E Zähler 2');
  await expect.poll(() => storedEvent(page).then(e => e.title)).toBe('E2E Zähler 2');
  expect((await storedEvent(page)).nextSeq).toBe(9);
  await logCall(page, 'OE3XYZ');
  const backup = JSON.parse(await downloadText(await exportAs(page, 'json')));
  expect(backup.events[0].entries.map(e => e.seq).sort()).toEqual([1, 9]);
  expect(backup.events[0].event.nextSeq).toBe(10);
  // an export mark doesn't touch the counter either
  await patchStoredEvent(page, { nextSeq: 20 });
  await exportAs(page, 'csv');
  await expect.poll(() => storedEvent(page).then(e => e.lastExport !== undefined)).toBe(true);
  expect((await storedEvent(page)).nextSeq).toBe(20);
});

test('an out-of-range stored counter is repaired by the next save', async ({ page }) => {
  await openNewLog(page, 'E2E Zähler kaputt');
  await logCall(page, 'OE1ABC');
  await patchStoredEvent(page, { nextSeq: 1e15 });
  await logCall(page, 'OE3XYZ');
  const e = await storedEvent(page);
  expect(e.nextSeq).toBe(3);
  const backup = JSON.parse(await downloadText(await exportAs(page, 'json')));
  expect(backup.events[0].entries.map(l => l.seq).sort()).toEqual([1, 2]);
});

test('a save while the header write is in flight keeps the typed title', async ({ page }) => {
  await openNewLog(page, 'E2E Flug');
  // slow the title write down: hold the events transaction open a moment
  await page.locator('#log-title').fill('E2E Flug neu');
  await page.waitForTimeout(450); // debounce fired, write in flight or done
  await page.locator('#f-call').fill('OE1ABC');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('OE1ABC');
  await expect(page.locator('#log-title')).toHaveValue('E2E Flug neu');
  await page.locator('#log-title').fill('E2E Flug neu 2');
  await expect.poll(() => storedEvent(page).then(e => e.title)).toBe('E2E Flug neu 2');
});

// Issue #15: the log's rows are kept between renders; typing only toggles the
// "match" class of a station's rows, a save adds one row.
test('typing marks the rows of the call without rebuilding the table, a save adds one row', async ({ page }) => {
  await openNewLog(page, 'E2E Zeilen');
  await logCall(page, 'OE1ABC');
  await logCall(page, 'OE3XYZ');
  await logCall(page, 'OE1ABC');
  const rows = page.locator('#log-body tr[data-id]');
  await expect(rows).toHaveCount(3);
  // number the existing row nodes (newest first)
  await page.evaluate(() => document.querySelectorAll('#log-body tr[data-id]').forEach((tr, i) => { tr.probe = i; }));
  const kept = () => page.evaluate(() => [...document.querySelectorAll('#log-body tr[data-id]')].map(tr => tr.probe ?? null));
  const matching = () => page.locator('#log-body tr.match').evaluateAll(trs => trs.map(tr => tr.querySelector('td.call').firstChild.textContent));
  await page.locator('#f-call').focus();
  await page.keyboard.type('oe1abc');
  await expect(page.locator('#log-body tr.match')).toHaveCount(2);
  expect(await matching()).toEqual(['OE1ABC', 'OE1ABC']);
  await expect(page.locator('#f-call')).toBeFocused();
  expect(await kept()).toEqual([0, 1, 2]); // the same nodes
  await page.locator('#f-call').fill('OE3XYZ');
  await expect(page.locator('#log-body tr.match')).toHaveCount(1);
  expect(await matching()).toEqual(['OE3XYZ']);
  await page.locator('#f-call').fill('OE9ZZZ');
  await expect(page.locator('#log-body tr.match')).toHaveCount(0);
  expect(await kept()).toEqual([0, 1, 2]);
  // a save: one new row on top, the others are the same nodes
  await logCall(page, 'OE9ZZZ');
  await expect(rows).toHaveCount(4);
  expect(await kept()).toEqual([null, 0, 1, 2]);
  await expect(page.locator('#log-body tr.match')).toHaveCount(0);
  // the repeat check-in badge follows the new count
  await logCall(page, 'OE1ABC');
  await expect(rows.first().locator('.badge')).toHaveText('3×');
});

test('editing a line and deleting one keep the other rows', async ({ page }) => {
  await openNewLog(page, 'E2E Bearbeiten');
  await logCall(page, 'OE1ABC');
  await logCall(page, 'OE3XYZ');
  await page.evaluate(() => document.querySelectorAll('#log-body tr[data-id]').forEach((tr, i) => { tr.probe = i; }));
  const kept = () => page.evaluate(() => [...document.querySelectorAll('#log-body tr[data-id]')].map(tr => tr.probe ?? null));
  await page.getByRole('button', { name: /^Bearbeiten\W+Nr\. 1 OE1ABC$/ }).click();
  await expect(page.locator('#log-body tr.row-editing')).toHaveCount(1);
  await expect(page.locator('#log-body tr.row-editing')).toContainText('OE1ABC');
  await page.locator('#f-note').fill('geändert');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('geändert');
  await expect(page.locator('#log-body tr.row-editing')).toHaveCount(0);
  expect(await kept()).toEqual([0, null]); // the edited row is new, the other one is the same
  await page.getByRole('button', { name: /Nr\. 2 OE3XYZ löschen/ }).click();
  await expect(page.locator('#log-body tr[data-id]')).toHaveCount(1);
  await expect(page.locator('#st-total')).toHaveText('1');
});

// Issue #15 review: a row is reused while its signature is equal. With a clock
// that does not advance (or a coarse one) an edit gets the same `updated`
// as the stored line; the changed note / comment must still be shown.
test('an edit made at an unchanged clock time still replaces the row (note and comment)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-04T16:00:00.000Z'));
  await openNewLog(page, 'E2E Uhr');
  await logCall(page, 'OE1ABC');
  await page.locator('#f-call').fill('!');
  await page.locator('#f-ctext').fill('Wechsel auf 145.500');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('Wechsel auf 145.500');
  await page.getByRole('button', { name: /^Bearbeiten\W+Nr\. 1 OE1ABC$/ }).click();
  await page.locator('#f-note').fill('erste Notiz');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('erste Notiz');
  await page.getByRole('button', { name: /^Bearbeiten\W+Nr\. 1 OE1ABC$/ }).click();
  await page.locator('#f-note').fill('zweite Notiz');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('zweite Notiz');
  await expect(page.locator('#log-body')).not.toContainText('erste Notiz');
  await page.getByRole('button', { name: /^Bearbeiten\W+Kommentar/ }).click();
  await page.locator('#f-ctext').fill('Wechsel auf 145.600');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('Wechsel auf 145.600');
  await expect(page.locator('#log-body')).not.toContainText('145.500');
});

// The switch above the form: Check-in | Kommentar (besides "!" in the
// callsign field). Typed input of the other kind is never thrown away.
test('the form switches between check-in and operator comment', async ({ page }) => {
  await openNewLog(page, 'E2E Umschalter');
  const mode = page.getByRole('group', { name: 'Art der Zeile' });
  const checkin = mode.getByRole('button', { name: 'Check-in' });
  const comment = mode.getByRole('button', { name: 'Kommentar' });
  await expect(checkin).toHaveAttribute('aria-pressed', 'true');

  // a half-typed check-in stays: save or discard it first
  await page.locator('#f-call').fill('OE1ABC');
  await comment.click();
  await expect(page.locator('#log-status')).toContainText('erst diese Zeile speichern oder verwerfen');
  await expect(page.locator('#f-ctext')).toBeHidden();
  await expect(page.locator('#f-call')).toHaveValue('OE1ABC');
  await page.locator('#f-call').fill('');

  const height = async () => (await page.locator('#entry-form').boundingBox()).height;
  const before = await height();
  await comment.click();
  await expect(comment).toHaveAttribute('aria-pressed', 'true');
  // the form keeps its height: the log below doesn't move
  expect(Math.abs(await height() - before)).toBeLessThan(2);
  await checkin.click(); // empty comment: back without a question
  expect(Math.abs(await height() - before)).toBeLessThan(2);
  await comment.click();
  await expect(page.locator('#log-status')).toHaveText('');
  await expect(page.locator('#f-ctext')).toBeFocused();
  await expect(page.locator('#f-call')).toBeHidden();
  await page.locator('#f-ctext').fill('Operatorwechsel auf OE1XYZ');
  await checkin.click();
  await expect(page.locator('#log-status')).toContainText('Erst den Kommentar speichern');
  await expect(page.locator('#f-ctext')).toHaveValue('Operatorwechsel auf OE1XYZ');
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body tr.marker')).toContainText('Operatorwechsel auf OE1XYZ');
  // after saving: back to check-ins
  await expect(checkin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-call')).toBeVisible();
  // comment mode hides every check-in field and shows the comment's, over
  // the d-flex of the field wrappers
  await comment.click();
  for (const id of ['#f-fields', '#f-rpt-q', '#f-note', '#f-call']) await expect(page.locator(id)).toBeHidden();
  for (const id of ['#f-ctext', '#c-cat']) await expect(page.locator(id)).toBeVisible();
  await checkin.click();
  for (const id of ['#f-fields', '#f-rpt-q', '#f-note', '#f-call']) await expect(page.locator(id)).toBeVisible();
  await expect(page.locator('#f-ctext')).toBeHidden();
});

// "!" as the first character of the callsign starts a comment; the rest is
// its text (shared/js/commententry.js). Typed key by key: the input events
// see the "!" first, as for a user.
test('"!" in the callsign starts a comment, Shift+Enter saves it', async ({ page }) => {
  await openNewLog(page, 'E2E Ausrufezeichen');
  const mode = page.getByRole('group', { name: 'Art der Zeile' });
  await page.locator('#f-call').pressSequentially('!Netz pausiert');
  await expect(mode.getByRole('button', { name: 'Kommentar' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-ctext')).toHaveValue('Netz pausiert');
  await page.locator('#f-ctext').press('Shift+Enter');
  await expect(page.locator('#log-body tr.marker')).toContainText('Netz pausiert');
  await expect(mode.getByRole('button', { name: 'Check-in' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-call')).toHaveValue('');
});

test('Backspace in an empty comment goes back to the check-in', async ({ page }) => {
  await openNewLog(page, 'E2E Rücktaste');
  const mode = page.getByRole('group', { name: 'Art der Zeile' });
  await page.locator('#f-call').pressSequentially('!');
  await expect(page.locator('#f-ctext')).toBeFocused();
  await expect(mode.getByRole('button', { name: 'Kommentar' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Backspace');
  await expect(mode.getByRole('button', { name: 'Check-in' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-call')).toBeFocused();
  await expect(page.locator('#f-call')).toHaveValue('');
});

// Issue #356: going back with Backspace removes a refusal of the switch
// (the comment it names is gone), but no other message of the status line.
test('Backspace clears a refusal, not other messages', async ({ page }) => {
  await openNewLog(page, 'E2E Rücktaste Hinweis');
  const mode = page.getByRole('group', { name: 'Art der Zeile' });
  const checkin = mode.getByRole('button', { name: 'Check-in' });
  const comment = mode.getByRole('button', { name: 'Kommentar' });
  const status = page.locator('#log-status');
  await comment.click();
  await page.locator('#f-ctext').fill('Netz pausiert');
  await checkin.click();
  await expect(status).toHaveText('Erst den Kommentar speichern oder verwerfen (Esc).');
  await expect(comment).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#f-ctext').fill('');
  await page.locator('#f-ctext').press('Backspace');
  await expect(checkin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-call')).toBeFocused();
  await expect(status).toHaveText('');

  await logCall(page, 'OE1ABC');
  await expect(status).toContainText('OE1ABC gespeichert');
  const saved = await status.textContent();
  await page.locator('#f-call').pressSequentially('!');
  await expect(comment).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Backspace');
  await expect(checkin).toHaveAttribute('aria-pressed', 'true');
  await expect(status).toHaveText(saved);
});

// The change of form hides no input: "!" with a note already typed stays a
// check-in and keeps the note, and its short refusal under the callsign is
// in view.
test('"!" with other input typed is refused and keeps the input', async ({ page }) => {
  await openNewLog(page, 'E2E Abgelehnt');
  const mode = page.getByRole('group', { name: 'Art der Zeile' });
  await page.locator('#f-note').fill('schwaches Signal');
  // the callsign field flush with the bottom edge, the hint slot below it
  // out of view: WebKit's scroll to the field ended there only sometimes
  // (issue #361)
  await page.evaluate(() => scrollBy(0, document.querySelector('#f-call').getBoundingClientRect().bottom - innerHeight));
  await page.locator('#f-call').pressSequentially('!');
  await expect(mode.getByRole('button', { name: 'Check-in' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-call')).toBeFocused();
  await expect(page.locator('#f-note')).toHaveValue('schwaches Signal');
  await expect(page.locator('#f-call')).toHaveValue('');
  await expect(page.locator('#f-ctext')).toBeHidden();
  // the text says what to do (issue #354): in full in the status line
  // (read out), short under the callsign, where the operator looks (the
  // status line is off screen on a phone and with Betrieb open)
  await expect(page.locator('#log-status')).toHaveText('Für einen Kommentar erst diese Zeile speichern oder verwerfen (Esc).');
  await expect(page.locator('#call-warn')).toHaveText('Erst speichern/verwerfen');
  await expect(page.locator('#call-warn')).toBeInViewport();
  expect(await page.locator('#call-warn').evaluate(n => n.scrollHeight <= n.clientHeight + 1), 'one line, not cut').toBe(true);
  // the next input replaces the short form; without the other input, "!"
  // switches, and the refusal is gone
  await page.locator('#f-note').fill('');
  await expect(page.locator('#call-warn')).toHaveText('');
  await page.locator('#f-call').pressSequentially('!');
  await expect(mode.getByRole('button', { name: 'Kommentar' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#f-ctext')).toBeVisible();
  await expect(page.locator('#log-status')).toHaveText('');
});

// The info lines under the fields have a fixed slot: no control of the
// entry form, the form itself or the status line above the log moves while
// they appear (page coordinates: focusing a field may scroll).
test('the entry form does not move while its info lines appear', async ({ page }) => {
  await openNewLog(page, 'E2E Hinweise', 'zivilschutz');
  const boxes = () => page.evaluate(() => [
    ...document.querySelectorAll('#entry-form input:not([type=radio]), #entry-form .radio-group label, #entry-form button:not(.ac-pop *, .ac-hints *)'),
    document.querySelector('#entry-form'), document.querySelector('#log-status'),
  ].filter(n => n.offsetParent).map(n => {
    const r = n.getBoundingClientRect();
    return [n.id || n.name || n.textContent.trim().slice(0, 12), [r.x + scrollX, r.y + scrollY, r.width, r.height].map(Math.round)];
  }));
  const before = await boxes();
  const same = async step => {
    const now = await boxes();
    expect(now.map(b => b[0]), step).toEqual(before.map(b => b[0]));
    now.forEach(([name, b], i) => b.forEach((v, j) => expect(Math.abs(v - before[i][1][j]), `${step}: ${name}`).toBeLessThanOrEqual(1)));
  };
  const call = page.locator('#f-call');
  await call.fill('OE1AAB');
  await expect(page.locator('#call-info')).toContainText('Alexander Aranyos');
  await same('call info');
  await call.fill('QQQ');
  await expect(page.locator('#call-warn')).toHaveText('Unbekanntes Rufzeichen');
  await same('call warning');
  await page.locator('#f_address').fill('Xyzzyweg');
  await expect(page.locator('#f_address-info')).not.toHaveText('');
  await page.locator('#f-fields input[name="f_plz"]').fill('9999');
  await expect(page.locator('#plz-note')).toHaveText('⚠ PLZ 9999 unbekannt');
  await same('place and PLZ notes');
});

// The row keeps the height of the taller mode (lockEntryHeight()): the
// comment's line must fit on one line too, or the check-in row gets an
// empty band.
test('on a wide screen Name, RST and QTH stay on one line, and so does a comment', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await openNewLog(page, 'E2E Eine Zeile', 'rst');
  const top = async key => (await page.locator(`#f-fields [data-field="${key}"]`).boundingBox()).y;
  expect(await top('qth')).toBe(await top('name'));
  expect(await top('rst_sent')).toBe(await top('name'));
  const field = (await page.locator('#f-fields [data-field="name"]').boundingBox()).height;
  const row = page.locator('#entry-form > .entry-row');
  expect((await row.boundingBox()).height).toBeLessThan(2 * field);
  await page.getByRole('group', { name: 'Art der Zeile' }).getByRole('button', { name: 'Kommentar' }).click();
  await expect(page.locator('#f-ctext')).toBeVisible();
  expect((await page.locator('#c-cat').boundingBox()).y).toBeLessThan((await page.locator('#f-ctext').boundingBox()).y + field);
  expect((await row.boundingBox()).height).toBeLessThan(2 * field);
});

// AT-Alert's block (placeChains()): the fields its answer shows go under
// it, in its block.
test('the fields an AT-Alert answer shows go under it, without scrolling sideways at 320 px', async ({ page }) => {
  await openNewLog(page, 'E2E AT-Alert', 'zivilschutz');
  const at = page.locator('#f-fields [data-field="atalert"]');
  const handy = page.locator('#f-fields [data-field="platform"]');
  const version = page.locator('#f-fields [data-field="os_version"]');
  await expect(handy).toBeHidden();
  await at.getByText('fehlt').click();
  await expect(handy).toBeVisible();
  await handy.getByText('Android').click();
  await expect(version).toBeVisible();
  const chain = page.locator('#f-fields .field-chain:has(> [data-field="atalert"])');
  await expect(chain.locator('.chain-more [data-field="platform"]')).toBeVisible();
  await expect(chain.locator('.chain-more [data-field="os_version"]')).toBeVisible();
  const a = await at.boundingBox();
  expect((await handy.boundingBox()).y).toBeGreaterThanOrEqual(a.y + a.height);
  await page.setViewportSize({ width: 320, height: 640 });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await expect.poll(fits).toBe(true);
  // also with the callsign's completion list open
  await page.locator('#f-call').fill('OE1XYZ');
  await expect(page.locator('#call-suggest .ac-item').first()).toBeVisible();
  expect(await fits()).toBe(true);
});

// The empty form to print in advance (Leerformular): a one-page PDF in the
// log's columns, opened in a new tab; also from the overview, per template.
// After the choice, the focus is on the button of the menu (#260).
// Its content: tests/confirm-paperpdf.test.mjs.
test('the empty form (Leerformular) opens a one-page PDF', async ({ page }) => {
  await openNewLog(page, 'E2E Papier');
  // the PDF is read from its Blob (fetching the blob: URL is not allowed
  // by the page's CSP, connect-src 'self')
  await page.evaluate(() => {
    window.__opened = [];
    window.__blobs = new Map();
    const make = URL.createObjectURL;
    URL.createObjectURL = blob => { const url = make(blob); window.__blobs.set(url, blob); return url; };
    window.open = url => { window.__opened.push(url); return {}; };
  });
  const pdf = async () => page.evaluate(async () => {
    const blob = window.__blobs.get(window.__opened.at(-1));
    return { type: blob.type, text: await blob.text() };
  });
  await page.locator('#btn-export-menu').click();
  await page.getByRole('button', { name: 'Leerformular (PDF)' }).click();
  await expect(page.locator('#btn-export-menu')).toBeFocused();
  let doc = await pdf();
  expect(doc.type).toBe('application/pdf');
  expect(doc.text.startsWith('%PDF-1.4')).toBe(true);
  expect(doc.text).toContain('/Count 1');
  expect(doc.text).not.toContain('E2E Papier'); // empty: not even the log's title
  // the page itself is not printed
  expect(await page.evaluate(() => document.documentElement.dataset.print)).toBeUndefined();

  // the overview: one entry per template
  await page.getByRole('button', { name: '← Logs' }).click();
  await page.getByRole('button', { name: /^Leerformular/ }).click();
  await page.getByRole('button', { name: 'Zivilschutz-Probealarm' }).click();
  await expect(page.locator('#paper-list')).toBeHidden();
  await expect(page.locator('#btn-paper-menu')).toBeFocused();
  doc = await pdf();
  expect(await page.evaluate(() => window.__opened.length)).toBe(2);
  expect(doc.text).toContain('/Count 1');
});

// "Drucken": the log as a PDF (tests/confirm-logpdf.test.mjs has the content
// in detail), oldest line first, opened in a new tab; the page itself is
// not printed and the screen keeps its order (newest first).
test('Drucken opens the log as a PDF, oldest first', async ({ page }) => {
  await openNewLog(page, 'E2E Druck');
  await page.evaluate(() => {
    window.__opened = [];
    window.__blobs = new Map();
    window.__printed = 0;
    window.print = () => { window.__printed++; };
    const make = URL.createObjectURL;
    URL.createObjectURL = blob => { const url = make(blob); window.__blobs.set(url, blob); return url; };
    window.open = url => { window.__opened.push(url); return {}; };
  });
  await logCall(page, 'OE1AAA');
  await logCall(page, 'OE3BBB');
  await logCall(page, 'OE5CCC');
  await page.getByRole('button', { name: /Nr\. 2 OE3BBB löschen/ }).click();
  await expect(page.locator('#log-body tr[data-id]')).toHaveCount(2);
  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="print"]').click();
  await expect.poll(() => page.evaluate(() => window.__opened.length)).toBe(1);
  const doc = await page.evaluate(async () => {
    const blob = window.__blobs.get(window.__opened.at(-1));
    return { type: blob.type, text: await blob.text() };
  });
  expect(doc.type).toBe('application/pdf');
  expect(doc.text.startsWith('%PDF-1.4')).toBe(true);
  expect(doc.text).toContain('/Count 1');
  // the drawn texts (hex, WinAnsi) in order: oldest first, the deleted line left out
  const texts = [...doc.text.matchAll(/<([0-9a-f]+)> Tj/g)].map(m => m[1].match(/../g).map(h => String.fromCharCode(parseInt(h, 16))).join('').trim());
  expect(texts).toContain('E2E Druck');
  expect(texts).toContain('Seite 1 von 1');
  expect(texts.filter(t => /^OE\d[A-Z]{3}$/.test(t))).toEqual(['OE1AAA', 'OE5CCC']);
  expect(await page.evaluate(() => window.__printed)).toBe(0); // not the browser's print
  // the screen: newest first, as before
  await expect(page.locator('#log-body tr[data-id]').first()).toContainText('OE5CCC');
});

test('a re-render after a highlight set from outside the field leaves no stale match', async ({ page }) => {
  await openNewLog(page, 'E2E Match');
  await logCall(page, 'OE1ABC');
  await logCall(page, 'OE3XYZ');
  await page.locator('#f-call').fill('OE1ABC');
  await expect(page.locator('#log-body tr.match')).toHaveCount(1);
  // the field is emptied without an input event (like a map pick leaves it),
  // then a data change re-renders the log
  await page.evaluate(() => { document.querySelector('#f-call').value = ''; });
  await page.getByRole('button', { name: /Nr\. 2 OE3XYZ löschen/ }).click();
  await expect(page.locator('#log-body tr[data-id]')).toHaveCount(1);
  await expect(page.locator('#log-body tr.match')).toHaveCount(0);
});

test('service worker installs the offline copy', async ({ page, browserName }) => {
  // Playwright drives service workers reliably only in Chromium.
  test.skip(browserName !== 'chromium', 'service workers: Chromium only');
  await page.goto('tools/confirm/');
  await expect(page.locator('#st-offline')).toHaveText(/offline bereit/, { timeout: 45_000 });
});

// Issue #15 review: a backup beyond the import limits is exported in parts and
// imported together. The test hook CONFIRM_PART_LIMITS lowers the limits, so
// a small log is split (nothing heavy).
test('a split export is imported from all its parts together, one part alone is refused', async ({ page, browser, baseURL }, testInfo) => {
  await page.addInitScript(() => { globalThis.CONFIRM_PART_LIMITS = { maxRecords: 2 }; });
  await openNewLog(page, 'E2E Teile');
  for (const c of ['OE1AAA', 'OE1BBB', 'OE1CCC', 'OE1DDD', 'OE1EEE']) await logCall(page, c);
  const downloads = [];
  page.on('download', d => downloads.push(d));
  const first = page.waitForEvent('download');
  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="json"]').click();
  const count = Number((await first).suggestedFilename().match(/_teil-\d+-von-(\d+)\.json$/)[1]);
  expect(count).toBeGreaterThanOrEqual(3);
  await expect.poll(() => downloads.length).toBe(count);
  await expect(page.locator('#log-status')).toContainText(`Download von ${count} Dateien gestartet`);
  const paths = [];
  for (const d of downloads) {
    const p = testInfo.outputPath(d.suggestedFilename());
    await d.saveAs(p);
    paths.push(p);
  }
  const ctx = await browser.newContext({ baseURL, locale: 'de-AT', timezoneId: 'Europe/Vienna' });
  try {
    const b = await ctx.newPage();
    await b.goto('tools/confirm/');
    await expect.poll(() => b.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
    await b.locator('#import-file').setInputFiles(paths.slice(0, 1));
    await expect(b.locator('#import-msg')).toContainText('es fehlen die Teile');
    await expect(b.locator('#import-msg')).toContainText('nichts importiert');
    await expect(b.locator('#event-list')).not.toContainText('E2E Teile');
    await b.locator('#import-file').setInputFiles(paths);
    await expect(b.locator('#import-msg')).toContainText('1 Log importiert');
    await expect(b.locator('#import-msg')).not.toContainText('Kopie');
    await b.getByText('E2E Teile').first().click();
    await expect(b.locator('#log-body tr[data-id]')).toHaveCount(5);
    for (const c of ['OE1AAA', 'OE1EEE']) await expect(b.locator('#log-body')).toContainText(c);
  } finally {
    await ctx.close();
  }
});

// An export that could not be restored as one set is refused before anything is downloaded.
test('a split export beyond the set limits is refused without any download', async ({ page }) => {
  await page.addInitScript(() => { globalThis.CONFIRM_PART_LIMITS = { maxRecords: 2, maxParts: 2 }; });
  await openNewLog(page, 'E2E Zu groß');
  for (const c of ['OE1AAA', 'OE1BBB', 'OE1CCC', 'OE1DDD', 'OE1EEE']) await logCall(page, c);
  let downloads = 0;
  page.on('download', () => { downloads++; });
  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="json"]').click();
  await expect(page.locator('#export-msg')).toContainText('Zu groß für eine einzige Sicherung');
  await expect(page.locator('#export-msg')).toContainText('Das Tool hat nichts heruntergeladen');
  await expect(page.locator('#export-msg')).toContainText('einzelnen Logs');
  await page.waitForTimeout(1000);
  expect(downloads).toBe(0);
});

// A note beyond the file limit is written as chunks across the parts and put
// together again (the hook lowers the limits, so a small note stands in for 50 MB).
test('a note beyond the per-file limit is chunked across the parts and restored whole', async ({ page, browser, baseURL }, testInfo) => {
  await page.addInitScript(() => { globalThis.CONFIRM_PART_LIMITS = { maxBytes: 9000, chunkChars: 3000 }; });
  await openNewLog(page, 'E2E Notiz');
  const note = 'Anfang-' + 'n'.repeat(20000) + '-Ende';
  await page.locator('#f-call').fill('OE1AAA');
  await page.locator('#f-note').fill(note);
  await page.locator('#btn-save').click();
  await expect(page.locator('#log-body')).toContainText('-Ende');
  const downloads = [];
  page.on('download', d => downloads.push(d));
  const first = page.waitForEvent('download');
  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="json"]').click();
  const count = Number((await first).suggestedFilename().match(/_teil-\d+-von-(\d+)\.json$/)[1]);
  expect(count).toBeGreaterThanOrEqual(3);
  await expect.poll(() => downloads.length).toBe(count);
  const paths = [];
  for (const d of downloads) {
    const p = testInfo.outputPath(d.suggestedFilename());
    await d.saveAs(p);
    paths.push(p);
  }
  const ctx = await browser.newContext({ baseURL, locale: 'de-AT', timezoneId: 'Europe/Vienna' });
  try {
    const b = await ctx.newPage();
    await b.goto('tools/confirm/');
    await expect.poll(() => b.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
    // a tampered set (chunk kind "__proto__"): a clear refusal reaches the user, nothing is imported
    const tampered = paths.map((fp, i) => {
      const d = JSON.parse(readFileSync(fp, 'utf8'));
      for (const c of d.chunks || []) c.kind = '__proto__';
      const out = testInfo.outputPath(`tampered-${i}.json`);
      writeFileSync(out, JSON.stringify(d));
      return out;
    });
    await b.locator('#import-file').setInputFiles(tampered);
    await expect(b.locator('#import-msg')).toContainText('nichts importiert');
    await expect(b.locator('#event-list')).not.toContainText('E2E Notiz');
    await b.locator('#import-file').setInputFiles(paths);
    await expect(b.locator('#import-msg')).toContainText('1 Log importiert');
    await b.getByText('E2E Notiz').first().click();
    await expect(b.locator('#log-body')).toContainText(note);
  } finally {
    await ctx.close();
  }
});

test('the local time choice names the zone and its short name', async ({ page }) => {
  await page.goto('tools/confirm/');
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  // the test browsers run in Europe/Vienna
  await expect(page.locator('#time-toggle button[data-time-mode="local"]')).toHaveText(/^Europe\/Vienna \((MESZ|MEZ)\)$/);
});

// The callsign lists (shared callsign service, #81): own lists next to the
// Austrian list in the info line and the suggestions; the typo warning "not
// in the list" stays about the Austrian list only.
test('callsign lists: own lists answer in the info line; the typo warning stays about the official list', async ({ page }) => {
  await openNewLog(page, 'E2E Listen');
  const info = page.locator('#call-info');
  const call = page.locator('#f-call');
  // the Austrian list as before, without a list name
  await call.fill('OE1AAB');
  await expect(info).toContainText('Alexander Aranyos');
  await expect(info).not.toContainText('aus „');
  await call.fill('OE0QXA');
  await expect(info).toContainText('Tippfehler');
  await expect(page.locator('#lists-summary')).toContainText('1 von 1 eingeschaltet');

  // an own list, added in the shared dialog from the footer
  await page.locator('#btn-lists-open').click();
  const dlg = page.locator('#callsign-lists-dlg');
  await expect(dlg.locator('.cl-shared')).toContainText('Gemeinsam für alle Tools');
  const csv = pathJoin(mkdtempSync(pathJoin(tmpdir(), 'confirm-lists-')), 'meine.csv');
  writeFileSync(csv, 'call;name;qth\nOE0QXA;Anna Privat;Graz\nOE0QXB;Bernd Muster;Linz\n');
  await dlg.locator('input[type=file]').setInputFiles(csv);
  const rows = dlg.locator('table[aria-labelledby=cl-title] tbody tr');
  await expect(rows).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#callsign-lists-dlg')).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();      // the dialog gives the focus back, then we type
  await expect(page.locator('#lists-summary')).toContainText('2 von 2 eingeschaltet');
  // redrawn by itself: the list names, the warning is still about the official list
  await expect(info).toContainText('Anna Privat · Graz (aus „meine“)');
  await expect(info).toContainText('nicht in der Rufzeichenliste (Stand');
  await expect(info).toHaveClass(/unknown/);
  // the shared callsign search under the field: a typo of an own-list call is offered with its list
  await call.fill('OE0QXC');
  await expect(page.locator('#call-suggest')).toContainText('Rufzeichenlisten');
  await expect(page.locator('#call-suggest')).toContainText('OE0QXA');
  await expect(page.locator('#call-suggest')).toContainText('aus „meine“');
  // ... and so is a partial callsign, with the names of the lists
  await call.fill('OE0QX');
  await expect(page.locator('#call-suggest .ac-item', { hasText: 'OE0QXB' })).toContainText('Bernd Muster');
  await expect(page.locator('#call-suggest .ac-item', { hasText: 'OE0QXB' })).toContainText('aus „meine“');
  // a pattern as in every callsign field
  await call.fill('OE0QX?');
  await expect(page.locator('#call-suggest .ac-item', { hasText: 'OE0QXA' })).toBeVisible();

  // the Austrian list switched off: no warning at all, the own list still answers
  await page.locator('#btn-lists-open').click();
  await rows.last().locator('input[data-act=enable]').uncheck();
  await page.keyboard.press('Escape');
  await expect(page.locator('#callsign-lists-dlg')).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();      // the dialog gives the focus back, then we type
  await call.fill('OE0QXA');
  await expect(info).toContainText('Anna Privat');
  await expect(info).not.toContainText('nicht in');
  await expect(info).toHaveClass(/known/);
  await call.fill('OE0QXZ');
  await expect(info).toHaveText('');
  await call.fill('OE1AAB');
  await expect(info).toHaveText('');                                  // nothing from the switched-off list
});

test('callsign lists: the name from the lists shows in the log row and the location offers the list\'s city', async ({ page }) => {
  await openNewLog(page, 'E2E Zeilen');
  await page.locator('#btn-lists-open').click();
  const csv = pathJoin(mkdtempSync(pathJoin(tmpdir(), 'confirm-lists-')), 'meine.csv');
  writeFileSync(csv, 'call;name;qth\nOE0QXA;Anna Privat;Graz\n');
  await page.locator('#callsign-lists-dlg input[type=file]').setInputFiles(csv);
  await expect(page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#callsign-lists-dlg')).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();      // the dialog gives the focus back, then we type
  await logCall(page, 'OE0QXA');
  await expect(page.locator('#log-body')).toContainText('Anna Privat');          // the row redraws with the merged name
});

test('callsign lists: the call field uses the shared search; Enter saves what was typed, ↓ takes a suggestion', async ({ page }) => {
  await openNewLog(page, 'E2E Suche');
  await page.locator('#btn-lists-open').click();
  const csv = pathJoin(mkdtempSync(pathJoin(tmpdir(), 'confirm-lists-')), 'meine.csv');
  writeFileSync(csv, 'call;name;qth\nOE0QXA;Anna Privat;Graz\nOE0QXB;Bernd Muster;Linz\n');
  await page.locator('#callsign-lists-dlg input[type=file]').setInputFiles(csv);
  await expect(page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#callsign-lists-dlg')).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();      // the dialog gives the focus back, then we type
  const call = page.locator('#f-call');
  const pop = page.locator('#call-suggest');
  // a complete call of a list: nothing to suggest
  await call.fill('OE0QXA');
  await expect(pop.locator('.ac-item')).toHaveCount(0);
  // Enter keeps a plausible call that is not in any list, it is never swapped for a neighbour
  await call.fill('OE0QXQ');
  await expect(pop.locator('.ac-item').first()).toBeVisible();
  await call.press('Enter');
  await expect(call).toHaveValue('OE0QXQ');
  await page.keyboard.press('Shift+Enter');                          // saves the line as typed
  await expect(page.locator('#log-body')).toContainText('OE0QXQ');
  await expect(call).toHaveValue('');
  await expect(pop.locator('.ac-item')).toHaveCount(0);              // no stale dropdown after saving
  // ↓ then Enter takes a suggestion, the info line follows
  await call.fill('OE0QXC');
  await expect(pop.locator('.ac-item').first()).toBeVisible();     // the list shows after a moment
  await call.press('ArrowDown');                                   // the focus moves to the suggestion
  const focused = pop.locator('.ac-item:focus');                   // and it shows the ring (SC 2.4.7)
  await expect(focused).toHaveCSS('outline-style', 'solid');
  await expect(focused).toHaveCSS('outline-width', '2px');
  await page.keyboard.press('Enter');
  await expect(call).toHaveValue(/OE0QX[AB]/);
  await expect(page.locator('#call-info')).toContainText('aus „meine“');
});

test('an odd callsign says "Unbekanntes Rufzeichen" and nothing more; a normal one says nothing', async ({ page }) => {
  await openNewLog(page, 'E2E Warnung');
  const warn = page.locator('#call-warn');
  await page.locator('#f-call').fill('QQQ');
  await expect(warn).toHaveText('Unbekanntes Rufzeichen');
  await page.locator('#f-call').fill('OE1ABC');
  await expect(warn).toHaveText('');
});

// The repeater of a saved line (#285): an edit starts with the line's own
// one, whatever the Betrieb uses by now.
const XUU = { viaRepeater: true, repeaterCall: 'OE1XUU', repeaterFreq: '438.950', repeaterShift: '-7.6', repeaterTone: '162.2' };
const XSA = { viaRepeater: true, repeaterCall: 'OE3XSA', repeaterFreq: '145.700', repeaterShift: '-0.6', repeaterTone: '162.2' };
const DIRECT = { viaRepeater: false };

const storedLines = page => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('oe1ebg-confirm');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const all = db.transaction('entries').objectStore('entries').getAll();
    all.onsuccess = () => { db.close(); resolve(all.result.filter(e => e.kind !== 'comment').sort((a, b) => a.seq - b.seq)); };
  };
}));
const patchStoredLine = (page, patch, snap) => page.evaluate(([p, s]) => new Promise((resolve, reject) => {
  const open = indexedDB.open('oe1ebg-confirm');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const t = db.transaction('entries', 'readwrite');
    const os = t.objectStore('entries');
    const all = os.getAll();
    all.onsuccess = () => { const e = all.result.find(x => x.seq === 1); os.put({ ...e, ...p, snap: { ...e.snap, ...s } }); };
    t.oncomplete = () => { db.close(); resolve(); };
    t.onerror = () => reject(t.error);
  };
}), [patch, snap]);

// Load the page again (the open log comes back by itself). Not while the
// large data files still load: Firefox reports the cut request as an error.
async function reopen(page) {
  await expect(page.locator('#st-location-wien')).not.toHaveText(/werden geladen/);
  await page.reload();
  await expect.poll(() => page.evaluate(() => globalThis.CONFIRM_READY === true)).toBe(true);
  await expect(page.locator('#view-log')).toBeVisible();
  await offlineSettled(page);
}
async function setBetrieb(page, header) {
  const old = (await storedEvent(page)).header;
  await patchStoredEvent(page, { header: { ...old, operator: 'OE1TST', ...header } });
  await reopen(page);
}
const rptField = page => page.locator('#f-rpt-q');
const row1 = page => page.locator('#log-body tr[data-id]', { hasText: 'OE1ABC' });
const line1 = async page => (await storedLines(page))[0];
async function edit1(page) {
  await page.getByRole('button', { name: /^Bearbeiten\W+Nr\. 1 OE1ABC$/ }).click();
  await expect(page.locator('#form-status')).toContainText('Bearbeite Nr. 1');
}
async function saveNote(page, note) {
  await page.locator('#f-note').fill(note);
  await page.locator('#btn-save').click();
  await expect(row1(page)).toContainText(note);
}
// A log with line 1 (OE1ABC) over the first Betrieb, then the second one.
async function lineOver(page, title, first, then) {
  await openNewLog(page, title);
  await setBetrieb(page, first);
  await logCall(page, 'OE1ABC');
  if (then) await setBetrieb(page, then);
}

test('repeater of an edited line: a note edit keeps it, the Betrieb is direct now (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 1', XUU, DIRECT);
  await expect(rptField(page)).toHaveValue('');
  await edit1(page);
  await expect(rptField(page)).toHaveValue('OE1XUU');
  const before = await line1(page);
  await saveNote(page, 'nur die Notiz');
  await expect(row1(page)).toContainText('OE1XUU');
  const after = await line1(page);
  expect(after.viaRepeater).toBe(true);
  expect(after.snap).toEqual(before.snap);
  // the next line starts from the Betrieb again
  await expect(rptField(page)).toHaveValue('');
  await expect(rptField(page)).not.toHaveClass(/override/);
  await logCall(page, 'OE3XYZ');
  expect((await storedLines(page))[1].viaRepeater).toBe(false);
});

test('repeater of an edited line: it survives a reload and Esc with Rückgängig (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 2', XUU, DIRECT);
  await edit1(page);
  await page.locator('#f-note').fill('halb getippt');
  await page.waitForTimeout(500); // the draft is written after 300 ms
  await reopen(page);
  await expect(page.locator('#f-note')).toHaveValue('halb getippt');
  await expect(rptField(page)).toHaveValue('OE1XUU');
  await page.locator('#f-note').press('Escape');
  await expect(rptField(page)).toHaveValue('');
  await page.locator('#log-status').getByRole('button', { name: 'Rückgängig' }).click();
  await expect(rptField(page)).toHaveValue('OE1XUU');
  await saveNote(page, 'fertig');
  const after = await line1(page);
  expect([after.viaRepeater, after.snap.repeaterCall, after.snap.repeaterOverride]).toEqual([true, 'OE1XUU', undefined]);
});

test('repeater of an edited line: the Betrieb has another one; picking that one stores it (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 3', XUU, XSA);
  await expect(rptField(page)).toHaveValue('OE3XSA');
  await edit1(page);
  await expect(rptField(page)).toHaveValue('OE1XUU');
  await expect(rptField(page)).toHaveClass(/override/);
  await saveNote(page, 'unverändert');
  expect((await line1(page)).snap).toMatchObject({ repeaterCall: 'OE1XUU', repeaterFreq: '438.950' });
  await expect(rptField(page)).toHaveValue('OE3XSA');

  await edit1(page);
  await rptField(page).fill('OE3XSA');
  // saved at once, before the list has answered: the typed call counts
  await page.keyboard.press('Shift+Enter');
  await expect(row1(page)).toContainText('OE3XSA');
  let s = (await line1(page)).snap;
  expect(s).toMatchObject({ repeaterCall: 'OE3XSA', repeaterFreq: '145.700', repeaterShift: '-0.6' });
  expect(s.repeaterOverride).toBeUndefined();

  // typed and taken from the list's answer: the Betrieb's, so not marked
  await patchStoredLine(page, {}, XUU);
  await reopen(page);
  await edit1(page);
  await rptField(page).fill('OE3XSA');
  await expect(rptField(page)).not.toHaveClass(/override/);
  await saveNote(page, 'getippt');
  expect((await line1(page)).snap).toMatchObject({ repeaterCall: 'OE3XSA', repeaterFreq: '145.700' });

  // the same callsign on another band is another repeater
  await edit1(page);
  await rptField(page).fill('OE3XSA 70cm');
  await page.locator('#f-rpt-sug .ac-item', { hasText: '438.350' }).click();
  await expect(rptField(page)).toHaveClass(/override/);
  await saveNote(page, '70 cm');
  s = (await line1(page)).snap;
  expect(s).toMatchObject({ repeaterCall: 'OE3XSA', repeaterFreq: '438.350', repeaterOverride: true });
  // ... and typing the callsign again keeps the one of the line
  await edit1(page);
  await rptField(page).fill('OE3XS');
  await rptField(page).fill('OE3XSA');
  await expect(page.locator('#f-rpt-sug .ac-item').first()).toBeVisible();
  await saveNote(page, 'noch 70 cm');
  expect((await line1(page)).snap).toEqual(s);
});

test('repeater of an edited line: a change in the Betrieb panel during the edit leaves it (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 4', XUU);
  await edit1(page);
  await expect(rptField(page)).not.toHaveClass(/override/);
  await page.locator('#hdr-panel > summary').click();
  await page.locator('#log-header label', { hasText: 'direkt (Simplex)' }).click();
  await expect.poll(async () => (await storedEvent(page)).header.viaRepeater).toBe(false);
  await expect(rptField(page)).toHaveValue('OE1XUU');
  await expect(rptField(page)).toHaveClass(/override/);
  await saveNote(page, 'nach dem Wechsel');
  const after = await line1(page);
  expect([after.viaRepeater, after.snap.repeaterCall]).toEqual([true, 'OE1XUU']);
  await expect(rptField(page)).toHaveValue('');
});

test('repeater of an edited line: direct stays direct, an emptied field makes it direct (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 5', { ...XUU, viaRepeater: false }, XUU);
  await edit1(page);
  await expect(rptField(page)).toHaveValue('');
  await saveNote(page, 'bleibt direkt');
  expect((await line1(page)).viaRepeater).toBe(false);
  await expect(row1(page)).toContainText('direkt');

  await edit1(page);
  await rptField(page).fill('OE1XUU');
  await saveNote(page, 'über Relais');
  expect(await line1(page)).toMatchObject({ viaRepeater: true, snap: { repeaterCall: 'OE1XUU', repeaterFreq: '438.950' } });

  await edit1(page);
  await rptField(page).fill('');
  await page.keyboard.press('Shift+Enter');
  await expect(row1(page)).toContainText('direkt');
  expect((await line1(page)).viaRepeater).toBe(false);
});

test('Esc in the repeater field puts back what it started with (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 6', XUU, XSA);
  const rpt = rptField(page);
  await edit1(page);
  await rpt.fill('OE9ZZZ'); // no such repeater: no list is open
  await page.waitForTimeout(300);
  await rpt.press('Escape');
  await expect(rpt).toHaveValue('OE1XUU');
  await expect(page.locator('#form-status')).toContainText('Bearbeite Nr. 1');
});

test('repeater of an edited line: one without a callsign stays (#285)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 7', XUU);
  const none = { repeaterCall: '', repeaterFreq: '', repeaterShift: '', repeaterTone: '', colorCode: '' };
  await patchStoredLine(page, { viaRepeater: true }, none);
  await setBetrieb(page, DIRECT);
  await edit1(page);
  await expect(rptField(page)).toHaveValue('');
  await expect(rptField(page)).toHaveAttribute('placeholder', 'Relais');
  await saveNote(page, 'ohne Rufzeichen');
  expect(await line1(page)).toMatchObject({ viaRepeater: true, snap: none });
  await expect(rptField(page)).toHaveAttribute('placeholder', 'direkt');
});

test('ADIF export names a line over a repeater without an output before it writes a file (#286)', async ({ page }) => {
  await lineOver(page, 'E2E Relais 8',
    { viaRepeater: true, repeaterCall: 'OE9ZZZ', repeaterFreq: '', repeaterShift: '', freq: '145.500', mode: 'FM' });
  const downloads = [];
  page.on('download', d => downloads.push(d));
  await page.locator('#btn-export-menu').click();
  await page.locator('#export-list [data-export="adif"]').click();
  await expect(page.locator('#export-msg')).toContainText('ADIF: 1 Zeile(n) unvollständig.');
  await expect(page.locator('#export-msg')).toContainText('Nr. 1 OE1ABC: keine Frequenz');
  expect(downloads).toHaveLength(0);
});
