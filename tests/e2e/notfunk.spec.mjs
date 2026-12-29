// Notfunk-Meldebuch (/tools/notfunk/): an operation is created, messages get
// gapless numbers (a deleted one keeps its number), the status moves on,
// a reply marks the original answered, an edit keeps a revision, the
// Geschäftsbuch CSV downloads, the printouts open as PDFs, the help opens and closes without touching the form.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as pathJoin } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, downloadText, offlineSettled, closeWhileOpening } from './fixtures.mjs';
import { AXE, chromiumForcedColors, requireAxe } from './axe.mjs';

// invented places only: the real lists are private (issue #181)
const PLACES_CSV = fileURLToPath(new URL('../fixtures/places/orte-erfunden.csv', import.meta.url));

async function openNewOp(page, name, prefix) {
  await page.goto('tools/notfunk/');
  await expect(page).toHaveTitle('Notfunk-Meldebuch');
  await expect(page.locator('#view-ops')).toBeVisible();
  // the buttons work only once the app has started
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await offlineSettled(page);
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  // (open: while the form opens, its buttons are clipped and still move)
  await page.locator('#new-op.show').waitFor();
  await page.locator('#n-name').fill(name);
  await page.locator('#n-prefix').fill(prefix);
  await page.locator('#n-operator').fill('oe1ebg');
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await expect(page.locator('#view-book')).toBeVisible();
  await expect(page.locator('#book-title')).toHaveText(name);
}

async function addMessage(page, from, subject, text = `${subject}, wörtlich.`) {
  await page.locator('#m-from').fill(from);
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill(subject);
  await page.locator('#m-text').fill(text);
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText(subject);
}

const numbers = page => page.locator('#book-body td.num a').allTextContents();

test('loads and shows the operations', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect(page.locator('#view-ops')).toBeVisible();
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_STARTED === true)).toBe(true);
  await expect(page.locator('#st-backend')).toHaveText('IndexedDB');
  await expect(page.locator('#draft-banner')).toContainText('Entwurf');
});

// The form is a Bootstrap collapse: it opens in 0.35 s, Playwright types and
// clicks faster (so does an operator who knows the keys).
test('+ Neuer Einsatz: the name has the focus at once, typing keeps every key, Abbrechen and Esc return the focus, also while it opens', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  const btn = page.getByRole('button', { name: '+ Neuer Einsatz' });
  const form = page.locator('#new-op');
  const name = page.locator('#n-name');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(name).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#new-op.show')).toBeVisible();
  await page.getByRole('button', { name: 'Abbrechen (Esc)' }).click();
  await expect(form).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  // Enter, then typing at once: no key is lost while the form opens
  await page.keyboard.press('Enter');
  await page.keyboard.type('Blackout');
  await expect(name).toHaveValue('Blackout');
  await expect(page.locator('#new-op.show')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(form).toBeHidden();
  await expect(btn).toBeFocused();
  // Esc while the form still opens, where Bootstrap's own hide() does nothing
  expect(await closeWhileOpening(page, '#btn-new-op', '#new-op')).toBe(true);
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(form).toBeHidden();
});

test('+ Neuer Einsatz: closed when the operator comes back to the list', async ({ page }) => {
  await openNewOp(page, 'E2E zurück', 'z1');
  await page.locator('#btn-back').click();
  await expect(page.locator('#op-list')).toContainText('E2E zurück');
  await expect(page.locator('#new-op')).toBeHidden();
  await expect(page.getByRole('button', { name: '+ Neuer Einsatz' })).toHaveAttribute('aria-expanded', 'false');
});

test('Drucken / PDF…: opens the print range with "Von: Datum" focused, Schließen returns the focus', async ({ page }) => {
  await openNewOp(page, 'E2E Zeitraum', 'z2');
  const btn = page.getByRole('button', { name: 'Drucken / PDF…' });
  await btn.click();
  await expect(page.locator('#pr-from-date')).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#print-range.show').waitFor();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#print-range')).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
});

// SC 1.4.10: at 320 px nothing scrolls sideways
test('320 px: the filters, the whole form and a message fit the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openNewOp(page, 'E2E schmal', 'n1');
  await addMessage(page, 'Leitstelle Floridsdorf', 'Schmaler Schirm');
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  const filters = page.locator('.filter-bar .btn-group button');
  await expect(filters).toHaveCount(6);
  for (const b of await filters.all()) {
    const box = await b.boundingBox();
    expect(box.x >= 0 && box.x + box.width <= 320, await b.textContent()).toBe(true);
  }
  await page.locator('#m-more > summary').click();
  expect(await width()).toBe(320);
  await page.locator('#m-ref').fill('N1'); // the list of messages opens
  await expect(page.locator('#m-ref-pop')).toBeVisible();
  expect(await width()).toBe(320);
  await page.locator('#m-ref').fill('');
  await page.locator('#book-body td.num a').first().click();
  await expect(page.locator('#msg-title')).toHaveText('N1-001');
  expect(await width()).toBe(320);
});

test('numbers, status, reply, edit, delete and CSV', async ({ page }) => {
  await openNewOp(page, 'E2E Übung', 'w1');
  await expect(page.locator('#form-number')).toHaveText('→ W1-001');
  await addMessage(page, 'Lichtinsel 3', 'Wasser');
  await addMessage(page, 'Lichtinsel 4', 'Strom');
  await addMessage(page, 'Lichtinsel 5', 'Diesel');
  expect(await numbers(page)).toEqual(['W1-003', 'W1-002', 'W1-001']);

  // hand W1-001 over from the table
  await page.getByRole('button', { name: 'W1-001 übergeben' }).click();
  await expect(page.locator('#step-dlg')).toBeVisible();
  await page.locator('#step-dlg').getByRole('button', { name: 'Übergabe eintragen' }).click();
  await expect(page.locator('#step-dlg')).toBeHidden();
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'W1-001' }) })).toContainText('übergeben');

  // delete W1-002: the number stays taken
  await page.locator('#book-body a', { hasText: 'W1-002' }).click();
  await expect(page.locator('#msg-title')).toHaveText('W1-002');
  page.once('dialog', d => d.accept());
  await page.getByRole('button', { name: 'Löschen' }).click();
  await expect(page.locator('#msg-detail')).toContainText('gelöscht');
  await page.getByRole('button', { name: '← Meldebuch' }).click();
  await expect.poll(() => numbers(page)).toEqual(['W1-003', 'W1-001']);
  await expect(page.locator('#form-number')).toHaveText('→ W1-004');

  // reply to W1-001 (opened by a click on its row, not the number): the
  // reply gets W1-004, the original is answered
  await page.locator('#book-body tr', { has: page.locator('td.num', { hasText: 'W1-001' }) }).locator('td.content').click();
  await page.getByRole('button', { name: 'Antwort erfassen' }).click();
  await expect(page.locator('#form-reply')).toContainText('Antwort auf W1-001');
  await expect(page.locator('#m-to')).toHaveValue('Lichtinsel 3');
  await page.locator('#m-text').fill('Tankwagen um 16 Uhr.');
  await page.locator('#btn-save').click();
  await expect.poll(() => numbers(page)).toEqual(['W1-004', 'W1-003', 'W1-001']);
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'W1-001' }) })).toContainText('beantwortet');

  // edit W1-003: one earlier version kept, the number unchanged
  await page.locator('#book-body a', { hasText: 'W1-003' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.locator('#m-subject').fill('Diesel 60 Liter');
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'W1-003' }) })).toContainText('Diesel 60 Liter');
  await page.locator('#book-body a', { hasText: 'W1-003' }).click();
  await expect(page.locator('#msg-detail')).toContainText('geändert, vorher');
  await page.getByRole('button', { name: '← Meldebuch' }).click();

  const csv = page.waitForEvent('download');
  await page.locator('#btn-csv').click();
  const download = await csv;
  expect(download.suggestedFilename()).toMatch(/^meldebuch-W1-\d{4}-\d{2}-\d{2}\.csv$/);
  const text = await downloadText(download);
  expect(text.split('\r\n')[0]).toContain('Notfunk-Nr.;Referenz Meldesammelstelle;Datum;Uhrzeit');
  for (const n of ['W1-001', 'W1-003', 'W1-004']) expect(text).toContain(n);
  expect(text).not.toContain('W1-002');
});

// Issue #184: the Bezug is picked from a list of this operation's messages,
// searched live by number or Betreff; free text for other stations stays.
test('Bezug: search by number and Betreff, pick from the list, saved linked', async ({ page }) => {
  await openNewOp(page, 'E2E Bezug', 'w1');
  await addMessage(page, 'Lichtinsel 3', 'Wasser');
  await addMessage(page, 'Lichtinsel 4', 'Strom ausgefallen');
  await addMessage(page, 'Lichtinsel 5', 'Diesel');
  await page.locator('#m-from').fill('Stab');
  await page.locator('#m-subject').fill('Rückfrage');
  await page.locator('#m-text').fill('Wie viel Diesel?');
  await page.locator('#m-more summary').click();
  const ref = page.locator('#m-ref');
  const pop = page.locator('#m-ref-pop');
  const options = pop.getByRole('option');
  await expect(ref).toHaveRole('combobox');
  await expect(ref).toHaveAttribute('aria-expanded', 'false');

  // by number: the typed number first
  await ref.pressSequentially('2');
  await expect(ref).toHaveAttribute('aria-expanded', 'true');
  await expect(options.first()).toContainText('W1-002');
  await expect(options.first()).toContainText('Strom ausgefallen');
  // Esc closes the list first; the text stays and the form is not discarded
  await ref.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref).toHaveAttribute('aria-expanded', 'false');
  await expect(ref).toHaveValue('2');
  await expect(page.locator('#btn-discard-yes')).toBeHidden();

  // by a word of the Betreff, any case; newest first without a query
  await ref.fill('');
  await ref.press('ArrowDown');
  await expect(options).toHaveText([/W1-003/, /W1-002/, /W1-001/]);
  // phone: the open list is scrolled clear of the sticky save row
  const overlap = await page.evaluate(() => {
    const bar = document.querySelector('#msg-form .form-actions');
    if (getComputedStyle(bar).position !== 'sticky') return 0;
    return document.querySelector('#m-ref-pop').getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
  });
  expect(overlap).toBeLessThanOrEqual(0);
  await ref.press('Escape');
  await ref.pressSequentially('strom');
  await expect(options).toHaveCount(1);
  await expect(options.first()).toContainText('W1-002');
  // ↓ marks it, Enter picks it: the Bezug info line shows it
  await ref.press('ArrowDown');
  await expect(options.first()).toBeFocused();
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(ref).toHaveValue('W1-002');
  await expect(ref).toBeFocused();
  await expect(pop).toBeHidden();
  await expect(page.locator('#m-ref-info')).toHaveText('W1-002: Strom ausgefallen');
  await expect(page.locator('#form-reply')).toContainText('Antwort auf W1-002');

  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#btn-save').click();
  const row = page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'W1-004' }) });
  await expect(row).toContainText('↪ W1-002');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'W1-002' }) })).toContainText('beantwortet');
  await row.locator('td.num a').click();
  await expect(page.locator('.detail-bezug a')).toHaveText('W1-002');
  await page.getByRole('button', { name: '← Meldebuch' }).click();

  // the message being edited is not offered; free text stays text
  await page.locator('#book-body a', { hasText: 'W1-004' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.locator('#m-more')).toHaveAttribute('open', ''); // a Bezug opens "Weitere Felder"
  await expect(ref).toHaveValue('W1-002');
  await ref.fill('');
  await ref.press('ArrowDown');
  await expect(options).toHaveText([/W1-003/, /W1-002/, /W1-001/]);
  await ref.press('Escape');
  await ref.pressSequentially('K2-010');
  await page.keyboard.press('Tab');
  await expect(ref).toHaveValue('K2-010');
  await expect(page.locator('#m-ref-info')).toContainText('nicht in diesem Einsatz');

  // emptied by hand, the field drops the link too: saved without a Bezug
  await ref.fill('');
  await page.locator('#btn-save').click();
  await expect(row).not.toContainText('↪');
  await row.locator('td.num a').click();
  await expect(page.locator('.detail-bezug')).toHaveCount(0);
});

// Issue #15: the book keeps its rows between renders (keyed by message and
// its `updated` token); search and filter show exactly the matching rows.
test('search, filter and a status step keep the rows of unchanged messages', async ({ page }) => {
  await openNewOp(page, 'E2E Zeilen', 'w1');
  await addMessage(page, 'Lichtinsel 3', 'Wasser');
  await addMessage(page, 'Lichtinsel 4', 'Strom');
  await addMessage(page, 'Lichtinsel 5', 'Diesel');
  const rows = page.locator('#book-body tr[data-id]');
  await expect(rows).toHaveCount(3);
  await page.evaluate(() => document.querySelectorAll('#book-body tr[data-id]').forEach((tr, i) => { tr.probe = i; }));
  const kept = () => page.evaluate(() => [...document.querySelectorAll('#book-body tr[data-id]')].map(tr => tr.probe ?? null));
  expect(await numbers(page)).toEqual(['W1-003', 'W1-002', 'W1-001']);

  // search: only the match, the same row node
  await page.locator('#book-search').fill('strom');
  await expect.poll(() => numbers(page)).toEqual(['W1-002']);
  expect(await kept()).toEqual([1]);
  await page.locator('#book-search').fill('gibtsnicht');
  await expect(page.locator('#book-body td.empty')).toContainText('Keine Meldung passt zum Filter.');
  await page.locator('#book-search').fill('');
  await expect.poll(() => numbers(page)).toEqual(['W1-003', 'W1-002', 'W1-001']);

  // filter: open messages, then incoming; all three are open and incoming
  await page.locator('[data-filter="out"]').click();
  await expect(page.locator('#book-body td.empty')).toBeVisible();
  await page.locator('[data-filter="all"]').click();
  await expect.poll(() => numbers(page)).toEqual(['W1-003', 'W1-002', 'W1-001']);
  await page.evaluate(() => document.querySelectorAll('#book-body tr[data-id]').forEach((tr, i) => { tr.probe = i; }));

  // a status step rebuilds that row only, and the order stays
  await page.getByRole('button', { name: 'W1-002 übergeben' }).click();
  await page.locator('#step-dlg').getByRole('button', { name: 'Übergabe eintragen' }).click();
  await expect.poll(kept).toEqual([0, null, 2]);
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'W1-002' }) }).locator('.pill')).toContainText('übergeben');
  expect(await numbers(page)).toEqual(['W1-003', 'W1-002', 'W1-001']);

  // a click on a row still opens the message
  await page.locator('#book-body tr', { has: page.locator('td.num', { hasText: 'W1-001' }) }).locator('td.content').click();
  await expect(page.locator('#msg-title')).toHaveText('W1-001');
});

test('keyboard: Shift+Enter saves, warnings ask once, Esc asks before discarding', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-08T10:00:00Z')); // 12:00
  await openNewOp(page, 'E2E Tastatur', 'k1');
  // date and time show "now" from the start, running with the clock
  await expect(page.locator('#m-date')).toHaveValue('2026-10-08');
  await expect(page.locator('#m-time')).toHaveValue('12:00');
  await expect(page.locator('#m-time')).toHaveClass(/\blive\b/);
  await page.locator('#m-from').fill('LI 9');
  // the first keystroke of the message keeps that moment
  await expect(page.locator('#m-time')).not.toHaveClass(/\blive\b/);
  await expect(page.locator('#m-time')).toHaveValue('12:00');
  await page.locator('#m-subject').fill('Probe');
  // missing text: an error at the field, nothing saved
  await page.locator('#m-subject').press('Shift+Enter');
  await expect(page.locator('#m-text-err')).toHaveText('Inhalt fehlt');
  // the 5 W reminder is always there and part of the field's description
  await expect(page.locator('#m-text-5w')).toHaveText('Vollständig? Wer · Wann · Was · Wo · Wie');
  await expect(page.locator('#m-text')).toHaveAttribute('aria-describedby', 'm-text-5w m-text-err');
  await expect(page.locator('#m-text')).toBeFocused();
  // Enter in the text is a new line
  await page.locator('#m-text').type('Zeile 1');
  await page.locator('#m-text').press('Enter');
  await page.locator('#m-text').type('Zeile 2');
  await expect(page.locator('#m-text')).toHaveValue('Zeile 1\nZeile 2');
  // warnings (no Funkstelle): asked once, marked at the field, then saved
  await page.locator('#m-text').press('Control+Enter');
  await expect(page.locator('#warn-bar')).toBeVisible();
  await expect(page.locator('#warn-list')).toContainText('Funkstelle fehlt');
  await expect(page.locator('#m-peer-warn')).toHaveText('Funkstelle fehlt');
  await expect(page.locator('#m-peer')).toHaveAttribute('data-warned', 'true');
  // a time in the future: marked at date and time too
  await page.locator('#m-time').fill('23:59');
  await page.locator('#m-text').press('Control+Enter');
  await expect(page.locator('#m-time-warn')).toHaveText('Zeit liegt in der Zukunft');
  await expect(page.locator('#m-time')).toHaveAttribute('data-warned', 'true');
  await expect(page.locator('#m-date')).toHaveAttribute('data-warned', 'true');
  await page.locator('#btn-warn-back').click();
  await expect(page.locator('#m-time-warn')).toBeEmpty();
  await expect(page.locator('#m-time')).not.toHaveAttribute('data-warned', 'true');
  await page.locator('#m-time').fill('12:00');
  await page.locator('#m-text').press('Control+Enter');
  await expect(page.locator('#warn-bar')).toBeVisible();
  await page.locator('#m-text').press('Shift+Enter');
  await expect(page.locator('#book-body')).toContainText('K1-001');
  // Esc on a filled form asks; Esc again keeps it
  await page.locator('#m-subject').fill('halb');
  await page.locator('#m-subject').press('Escape');
  await expect(page.locator('#discard-bar')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#discard-bar')).toBeHidden();
  await expect(page.locator('#m-subject')).toHaveValue('halb');
  await expect(page.locator('#m-subject')).toBeFocused();
  // discard, then undo
  await page.locator('#m-subject').press('Escape');
  await page.getByRole('button', { name: 'Verwerfen', exact: true }).last().click();
  await expect(page.locator('#m-subject')).toHaveValue('');
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.locator('#m-subject')).toHaveValue('halb');
});

test('time: Austrian local time; the repeated hour needs no zone choice', async ({ page }) => {
  // 02:10 MEZ on 25 Oct 2026: the second 02:10 of that night
  await page.clock.setFixedTime(new Date('2026-10-25T01:10:00Z'));
  await openNewOp(page, 'E2E Zeitumstellung', 'z1');
  await expect(page.locator('#clock-local')).toHaveText('02:10');
  await page.locator('#m-from').fill('LI 9');
  await expect(page.locator('#m-date')).toHaveValue('2026-10-25');
  await expect(page.locator('#m-time')).toHaveValue('02:10');
  await expect(page.locator('#m-zone')).toHaveCount(0);
  await page.locator('#m-time').fill('02:05');
  await expect(page.locator('#m-zone')).toHaveCount(0);
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Zeitumstellung');
  await page.locator('#m-text').fill('Probe in der doppelten Stunde.');
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  const row = page.locator('#book-body tr[data-id]').first();
  await expect(row).toContainText('02:05');
  await expect(row).not.toContainText(/MESZ|MEZ/);
  // now is in the second run (02:10 MEZ): the entered 02:05 is the second 02:05 (no future-time warning)
  await expect(row.locator('.when')).toHaveAttribute('title', '2026-10-25 02:05');
  // the nonexistent hour in March is refused, with what to do
  await page.locator('#m-from').fill('LI 9');
  await page.locator('#m-date').fill('2026-03-29');
  await page.locator('#m-time').fill('02:30');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('März');
  await page.locator('#m-text').fill('Stunde gibt es nicht.');
  await page.locator('#btn-save').click();
  await expect(page.locator('.ferr[data-field="time"]')).toContainText('von 02:00 auf 03:00');
});

test('pickers: calendar and time grid write YYYY-MM-DD and 24-hour HH:MM', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-08T12:05:00Z')); // 14:05
  await openNewOp(page, 'E2E Auswahl', 'p1');
  const form = page.locator('#msg-form');
  await form.getByRole('button', { name: 'Kalender' }).first().click();
  const cal = form.getByRole('dialog', { name: 'Kalender' }).first();
  await expect(cal).toContainText('Oktober 2026');
  await cal.getByRole('button', { name: 'Voriger Monat' }).click();
  await expect(cal).toContainText('September 2026');
  await cal.getByRole('button', { name: '30. September 2026' }).click();
  await expect(page.locator('#m-date')).toHaveValue('2026-09-30');
  await expect(cal).toBeHidden();
  await form.getByRole('button', { name: 'Uhrzeit wählen' }).first().click();
  const grid = form.getByRole('dialog', { name: 'Uhrzeit wählen' }).first();
  await grid.getByRole('button', { name: '21 Uhr' }).click();
  await grid.getByRole('button', { name: '21:45' }).click();
  await expect(page.locator('#m-time')).toHaveValue('21:45');
  // empty field: opens on now; Jetzt / Heute fill it
  await page.locator('#m-date').fill('');
  await form.getByRole('button', { name: 'Kalender' }).first().click();
  await expect(cal).toContainText('Oktober 2026');
  await cal.getByRole('button', { name: 'Heute' }).click();
  await expect(page.locator('#m-date')).toHaveValue('2026-10-08');
  await form.getByRole('button', { name: 'Uhrzeit wählen' }).first().click();
  await grid.getByRole('button', { name: 'Jetzt' }).click();
  await expect(page.locator('#m-time')).toHaveValue('14:05');
  // Esc closes without a change
  await form.getByRole('button', { name: 'Kalender' }).first().click();
  await page.keyboard.press('Escape');
  await expect(cal).toBeHidden();
  await expect(page.locator('#m-date')).toHaveValue('2026-10-08');
});

test('help: F1 opens it, Esc closes it, the form and the focus stay', async ({ page }) => {
  await openNewOp(page, 'E2E Hilfe', 'q1');
  await page.locator('#m-to').fill('Stab S4');
  await page.locator('#m-to').press('F1');
  await expect(page.locator('#help-dlg')).toBeVisible();
  await expect(page.locator('#help-dlg')).toContainText('Funkstelle');
  // the same words as the Einsatz fields
  await expect(page.locator('#help-dlg')).toContainText('Für Stelle');
  await expect(page.locator('#help-dlg')).toContainText('Standort der Station');
  await page.keyboard.press('Escape');
  await expect(page.locator('#help-dlg')).toBeHidden();
  await expect(page.locator('#m-to')).toBeFocused();
  await expect(page.locator('#m-to')).toHaveValue('Stab S4');
  await page.getByRole('button', { name: 'Hilfe' }).click();
  await expect(page.locator('#help-dlg')).toBeVisible();
  await page.getByRole('button', { name: 'Schließen (Esc)' }).click();
  await expect(page.locator('#help-dlg')).toBeHidden();
});

test('handover: steps with who and when, the staff reference apart from the number', async ({ page }) => {
  await openNewOp(page, 'E2E Übergabe', 'u1');
  await addMessage(page, 'Lichtinsel 2', 'Wasser');
  await page.locator('#book-body a', { hasText: 'U1-001' }).click();
  await page.getByLabel('Übergeben an').fill('Meldesammelstelle');
  await page.getByRole('button', { name: 'Übergabe eintragen' }).click();
  await expect(page.locator('#msg-detail')).toContainText('an Meldesammelstelle');
  await page.getByLabel('Übernommen durch').fill('S6 Huber');
  await page.getByRole('button', { name: 'Übernahme eintragen' }).click();
  await expect(page.locator('#msg-detail')).toContainText('durch S6 Huber');
  await expect(page.getByRole('button', { name: 'Übernahme eintragen' })).toHaveCount(0);
  await page.getByLabel('Referenz / Geschäftsbuch-Nr.').fill('GZ 0412');
  await page.getByRole('button', { name: 'Referenz eintragen' }).click();
  await expect(page.locator('#msg-detail .detail-tags')).toContainText('Ref. GZ 0412');
  await page.getByRole('button', { name: '← Meldebuch' }).click();
  const row = page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'U1-001' }) });
  await expect(row).toContainText('übernommen');
  // the reference bare, below the number (no "Ref." prefix in the book)
  await expect(row.locator('td.num .ref')).toHaveText('GZ 0412');
});

// Issue #185: a Verbindungsstation passes an incoming message on; one save
// numbers the outgoing message and records the original's handover.
test('forward: an incoming message becomes a new Ausgang, the original is handed over', async ({ page }) => {
  await openNewOp(page, 'E2E Weiterleiten', 'v1');
  await addMessage(page, 'Lichtinsel 12 Floridsdorf', 'Diesel benötigt', 'Aggregat läuft bis 18 Uhr.\n6 beatmete Bewohner.');
  await page.locator('#book-body a', { hasText: 'V1-001' }).click();
  await page.getByRole('button', { name: 'Weiterleiten', exact: true }).click();
  await expect(page.locator('#form-reply')).toContainText('Weiterleitung von V1-001');
  await expect(page.locator('#m-dir-out')).toBeChecked();
  await expect(page.locator('#m-from')).toHaveValue('Lichtinsel 12 Floridsdorf');
  await expect(page.locator('#m-subject')).toHaveValue('Diesel benötigt');
  await expect(page.locator('#m-text')).toHaveValue('Aggregat läuft bis 18 Uhr.\n6 beatmete Bewohner.');
  await expect(page.locator('#m-orig-station')).toHaveValue('OE1ABC');
  await expect(page.locator('#m-to')).toBeFocused();
  await page.locator('#m-to').fill('Meldesammelstelle');
  await page.locator('label[for="m-channel-melder"]').click();
  await expect(page.locator('#m-channel-melder')).toBeChecked();
  await page.locator('#btn-save').click();
  await expect.poll(() => numbers(page)).toEqual(['V1-002', 'V1-001']);
  await expect(page.locator('#book-status')).toContainText('V1-001 als übergeben vermerkt');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'V1-001' }) })).toContainText('übergeben');
  // the original: handed over with the way on, the forwarding linked
  await page.locator('#book-body a', { hasText: 'V1-001' }).click();
  await expect(page.locator('#msg-detail')).toContainText('an Meldesammelstelle');
  await expect(page.locator('#msg-detail')).toContainText('weitergeleitet als V1-002 · Melder');
  await expect(page.getByRole('region', { name: 'Weitergeleitet als' })).toContainText('V1-002 Melder');
  await expect(page.getByRole('region', { name: 'Antworten' })).toContainText('noch keine');
  // the forwarding: an Ausgang with its Bezug; no Weiterleiten on an Ausgang
  await page.getByRole('region', { name: 'Weitergeleitet als' }).getByRole('link', { name: 'V1-002' }).click();
  await expect(page.locator('#msg-title')).toHaveText('V1-002');
  await expect(page.locator('#msg-detail .detail-bezug')).toContainText('Weiterleitung von V1-001');
  await expect(page.locator('#msg-detail')).toContainText('Melder');
  await expect(page.getByRole('button', { name: 'Weiterleiten', exact: true })).toHaveCount(0);
});

// Verbindungsstation (#201): from saving an Eingang to a prefilled Ausgang to
// the Leitstelle in one key or click, from the status line and the row.
test('forward from the status line and the row: Alt+W, prefilled from the last forwarding, the filter, back to Eingang', async ({ page }) => {
  await openNewOp(page, 'E2E Weitergeben', 'v1');
  const rowOf = n => page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: n }) });
  // saved: the status line offers to pass it on; nothing moves the focus
  await addMessage(page, 'Lichtinsel 3', 'Wasser knapp');
  const offer = page.locator('#book-status').getByRole('button', { name: 'Jetzt weiterleiten' });
  await expect(offer).toBeVisible();
  await expect(offer).toHaveAttribute('aria-keyshortcuts', 'Alt+W');
  await expect(page.locator('#m-from')).toBeFocused();
  const inFreq = await page.locator('#m-freq').inputValue();
  const inTo = await page.locator('#m-to').inputValue();
  // Alt+W from the text field (the key's place: ⌥W types no "∑" on a Mac)
  await page.locator('#m-from').press('Alt+KeyW');
  await expect(page.locator('#form-reply')).toContainText('Weiterleitung von V1-001');
  await expect(page.locator('#m-dir-out')).toBeChecked();
  await expect(page.locator('#m-subject')).toHaveValue('Wasser knapp');
  await expect(page.locator('#m-from')).toHaveValue('Lichtinsel 3');
  await expect(page.locator('#m-to')).toBeFocused();
  // the first forwarding of the Einsatz: An and the way typed once
  await page.locator('#m-to').fill('Leitstelle');
  await page.locator('#m-freq').fill('438,950');
  await page.locator('#m-peer').fill('OE1ELS');
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-status')).toContainText('V1-001 als übergeben vermerkt');
  // a saved Ausgang is not offered; the row button goes with the handover
  await expect(offer).toHaveCount(0);
  await expect(rowOf('V1-001').getByRole('button', { name: 'V1-001 weiterleiten' })).toHaveCount(0);
  // the next message is taken on the receiving side again: Eingang, its frequency, An as before
  await expect(page.locator('#m-dir-in')).toBeChecked();
  await expect(page.locator('#m-freq')).toHaveValue(inFreq);
  await expect(page.locator('#m-to')).toHaveValue(inTo);
  await addMessage(page, 'Lichtinsel 5', 'Strom aus');
  await addMessage(page, 'Lichtinsel 7', 'Alles ruhig');
  await expect(page.locator('#book-status')).toContainText('V1-004 gespeichert');
  // the filter: only the Eingänge still to be passed on
  await page.locator('[data-filter="toPass"]').click();
  await expect(page.locator('[data-filter="toPass"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => numbers(page)).toEqual(['V1-004', 'V1-003']);
  // typed input is never replaced: neither the row button nor Alt+W forward over it
  await page.locator('#m-subject').fill('halb getippt');
  await rowOf('V1-003').getByRole('button', { name: 'V1-003 weiterleiten' }).click();
  await expect(page.locator('#form-status')).toContainText('V1-003 nicht weitergeleitet');
  await expect(page.locator('#book-status')).toContainText('V1-003 nicht weitergeleitet');
  // the refusal is added to the status line: its offer for V1-004 stays
  await expect(page.locator('#btn-forward-now')).toBeVisible();
  await page.locator('#m-subject').press('Alt+KeyW');
  await expect(page.locator('#form-status')).toContainText('V1-004 nicht weitergeleitet');
  await expect(page.locator('#m-subject')).toHaveValue('halb getippt');
  await expect(page.locator('#m-dir-in')).toBeChecked();
  await expect(page.locator('#form-reply')).toBeHidden();
  // with the form empty: one click, An and the way of the last forwarding
  await page.locator('#m-subject').fill('');
  await rowOf('V1-003').getByRole('button', { name: 'V1-003 weiterleiten' }).click();
  await expect(page.locator('#form-reply')).toContainText('Weiterleitung von V1-003');
  await expect(page.locator('#m-to')).toHaveValue('Leitstelle');
  await expect(page.locator('#m-channel-funk')).toBeChecked();
  await expect(page.locator('#m-freq')).toHaveValue('438,950');
  await expect(page.locator('#m-peer')).toHaveValue('OE1ELS');
  await expect(page.locator('#m-to')).toBeFocused();
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-status')).toContainText('V1-003 als übergeben vermerkt');
  await expect.poll(() => numbers(page)).toEqual(['V1-004']);
  // the offer belongs to its Einsatz: gone in another one, and Alt+W does nothing there
  await addMessage(page, 'Lichtinsel 9', 'Wasser da');
  await expect(offer).toBeVisible();
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('#view-ops')).toBeVisible();
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await page.locator('#new-op.show').waitFor();
  await page.locator('#n-name').fill('E2E Zweiter Einsatz');
  await page.locator('#n-prefix').fill('v2');
  await page.locator('#n-operator').fill('oe1ebg');
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await expect(page.locator('#book-title')).toHaveText('E2E Zweiter Einsatz');
  await expect(offer).toHaveCount(0);
  await page.locator('#m-from').press('Alt+KeyW');
  await expect(page.locator('#form-reply')).toBeHidden();
  await expect(page.locator('#m-dir-in')).toBeChecked();
});

// issue #326
test('Standard-Leitstelle: prefills the first forwarding, offered again', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await offlineSettled(page);
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await page.locator('#new-op.show').waitFor();
  for (const [k, v] of Object.entries({ '#n-name': 'E2E Leitstelle', '#n-prefix': 'v1', '#n-operator': 'oe1ebg', '#n-freq': '145,5', '#n-fwd-to': 'Leitstelle', '#n-fwd-freq': '438,95', '#n-fwd-peer': 'oe1els' })) await page.locator(k).fill(v);
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await expect(page.locator('#book-title')).toHaveText('E2E Leitstelle');
  // "Für Stelle" stays the addressee of an Eingang
  await expect(page.locator('#m-to')).toHaveValue('Stab');
  await addMessage(page, 'Lichtinsel 3', 'Wasser knapp');
  await expect(page.locator('#btn-forward-now')).toBeVisible();
  await page.locator('#m-from').press('Alt+KeyW');
  await expect(page.locator('#m-dir-out')).toBeChecked();
  await expect(page.locator('#m-to')).toHaveValue('Leitstelle');
  await expect(page.locator('#m-channel-funk')).toBeChecked();
  await expect(page.locator('#m-freq')).toHaveValue('438,950');
  await expect(page.locator('#m-via')).toHaveValue('');
  await expect(page.locator('#m-peer')).toHaveValue('OE1ELS');
  // changed now: the open forwarding stays
  await page.locator('#op-panel > summary').click();
  await expect(page.locator('#e-fwd-peer')).toHaveValue('OE1ELS');
  await page.locator('#e-fwd-to').fill('Leitstelle 2');
  await page.locator('#e-fwd-to').press('Tab');
  await expect(page.locator('#book-status')).toContainText('Einsatz geändert: Leitstelle');
  await expect(page.locator('#m-to')).toHaveValue('Leitstelle');
  // the next Einsatz: the last values are offered
  await page.evaluate(() => { location.hash = '#/'; });
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await expect(page.locator('#n-fwd-to')).toHaveValue('Leitstelle');
  await expect(page.locator('#n-fwd-freq')).toHaveValue('438,950');
  await expect(page.locator('#n-fwd-peer')).toHaveValue('OE1ELS');
});

test('Standard-Leitstelle: a restore fills it in; a relay pick and typed values in the panel are stored', async ({ page }) => {
  await openNewOp(page, 'E2E Panel', 'v1');
  await page.locator('#op-panel > summary').click();
  const f = k => page.locator(`#e-fwd-${k}`);
  const status = page.locator('#book-status');
  const download = page.waitForEvent('download');
  await page.locator('#btn-backup').click();
  const backup = JSON.parse(await downloadText(await download));
  expect(Object.keys(backup.operation).filter(k => k.startsWith('fwd'))).toEqual([]);
  // restored into the operation that never had one
  await page.evaluate(() => { location.hash = '#/'; });
  Object.assign(backup.operation, { name: 'Alt', fwdTo: 'Leitstelle', fwdFreq: '433.500' });
  await page.locator('#import-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.locator('#import-msg')).toContainText('Standard-Leitstelle aus der Sicherung übernommen.');
  await page.locator('#op-list').getByText('E2E Panel').first().click();
  await expect(page.locator('#book-title')).toHaveText('E2E Panel');
  await expect(f('to')).toHaveValue('Leitstelle');
  await expect(f('freq')).toHaveValue('433,500');
  // a relay: its frequency goes to the Leitstelle, not to the own station
  await f('via').fill('oe1xuu');
  await expect(page.locator('#e-fwd-via-pop .ac-item').first()).toBeVisible();
  await f('via').press('ArrowDown');
  await page.keyboard.press('Enter'); // (on the item: the focus is in the list)
  await expect(f('via')).toHaveValue('OE1XUU');
  await expect(f('freq')).toHaveValue('438,950');
  await expect(page.locator('#e-freq')).toHaveValue('');
  await expect(status).toHaveText(/Einsatz geändert: .*Leitstelle: Frequenz/);
  // stored when the field is left, one way to write a frequency
  await f('freq').fill('145,5');
  await f('freq').press('Tab');
  await expect(f('freq')).toHaveValue('145,500');
  await f('peer').fill('oe1els');
  await f('peer').press('Tab');
  await expect(status).toHaveText(/Einsatz geändert: Leitstelle: Funkstelle$/);
  await page.reload();
  await expect(f('via')).toHaveValue('OE1XUU');
  await expect(f('freq')).toHaveValue('145,500');
  await expect(f('peer')).toHaveValue('OE1ELS');
});

// The book's step button opens a small dialog with the step's inputs.
test('book step dialog: prefilled with the last target, Enter records, focus returns to the row, the reference shows', async ({ page }) => {
  await openNewOp(page, 'E2E Schritt', 's1');
  await addMessage(page, 'Lichtinsel 2', 'Wasser');
  await addMessage(page, 'Lichtinsel 3', 'Strom');
  const dlg = page.locator('#step-dlg');
  const rowOf = n => page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: n }) });
  // the first handover: typed, recorded with the button
  await page.getByRole('button', { name: 'S1-001 übergeben' }).click();
  await expect(dlg).toBeVisible();
  await expect(dlg.getByLabel('Übergeben an')).toBeFocused();
  await dlg.getByLabel('Übergeben an').fill('Meldesammelstelle');
  await dlg.getByRole('button', { name: 'Übergabe eintragen' }).click();
  await expect(dlg).toBeHidden();
  // Esc / Abbrechen leave without a step
  await page.getByRole('button', { name: 'S1-002 übergeben' }).click();
  await dlg.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(dlg).toBeHidden();
  await expect(rowOf('S1-002').locator('.pill')).not.toContainText('übergeben');
  // the second: prefilled with the last target, Enter records
  await page.getByRole('button', { name: 'S1-002 übergeben' }).click();
  await expect(dlg.getByLabel('Übergeben an')).toHaveValue('Meldesammelstelle');
  // Enter in the name field records (the suggestion list never takes it)
  await dlg.getByLabel('Übergeben an').press('Enter');
  await expect(dlg).toBeHidden();
  await expect(rowOf('S1-002').locator('.pill')).toContainText('übergeben');
  // focus is back on the row (its next step button)
  await expect(rowOf('S1-002').locator('.act-stack button.next')).toBeFocused();
  // the takeover with the Meldesammelstelle's reference: bare in the row
  await page.getByRole('button', { name: 'S1-002 Übernahme bestätigt' }).click();
  await dlg.getByLabel('Übernommen durch').fill('S6 Huber');
  await dlg.getByLabel('Referenz der Meldesammelstelle (optional)').fill('GZ 0777');
  await dlg.getByLabel('Referenz der Meldesammelstelle (optional)').press('Enter');
  await expect(dlg).toBeHidden();
  await expect(rowOf('S1-002').locator('.pill')).toContainText('übernommen');
  await expect(rowOf('S1-002').locator('td.num .ref')).toHaveText('GZ 0777');
  await expect(rowOf('S1-001').locator('td.num .ref')).toHaveCount(0);
});

// The printouts are PDFs (tests/notfunk-paperpdf.test.mjs checks their
// content). They open in a new tab; here window.open is stubbed and the PDF
// is read from its Blob (fetching the blob: URL is not allowed by the
// page's CSP, connect-src 'self').
async function capturePdfs(page) {
  await page.evaluate(() => {
    window.__opened = [];
    window.__blobs = new Map();
    const make = URL.createObjectURL;
    URL.createObjectURL = blob => { const url = make(blob); window.__blobs.set(url, blob); return url; };
    window.open = url => { window.__opened.push(url); return {}; };
    globalThis.print = () => { window.__printed = true; };
  });
}

async function lastPdf(page) {
  await expect.poll(() => page.evaluate(() => window.__opened.length)).toBeGreaterThan(0);
  return page.evaluate(async () => {
    const blob = window.__blobs.get(window.__opened.at(-1));
    return { type: blob.type, text: await blob.text() };
  });
}

const pdfTexts = text => [...text.matchAll(/<([0-9a-f]+)> Tj/g)].map(m => m[1].match(/../g).map(h => String.fromCharCode(parseInt(h, 16))).join(''));

test('print: a message opens its filled form as a one-page A4 PDF', async ({ page }) => {
  await openNewOp(page, 'E2E Druck', 'p1');
  await addMessage(page, 'Lichtinsel 12', 'Aggregat ausgefallen');
  await capturePdfs(page);
  await page.getByRole('button', { name: 'PDF P1-001 (Meldeaufnahmeformular)' }).click();
  const doc = await lastPdf(page);
  expect(doc.type).toBe('application/pdf');
  expect(doc.text.startsWith('%PDF-1.4')).toBe(true);
  expect(doc.text).toContain('/Count 1');
  expect(doc.text).toContain('/MediaBox [0 0 595.28 841.89]');
  const t = pdfTexts(doc.text);
  expect(t).toContain('P1-001');
  expect(t).toContain('Lichtinsel 12');
  expect(t).toContain('Aggregat ausgefallen');
  expect(t).toContain('EINGANG');
  expect(t).toContain('NUR VON DER MELDESAMMELSTELLE AUSZUFÜLLEN');
  // the page itself is not printed, and no print sheet or dialog is left
  expect(await page.evaluate(() => window.__printed)).toBeUndefined();
  expect(await page.evaluate(() => document.documentElement.dataset.print)).toBeUndefined();
  await expect(page.locator('#print-dlg, #print-sheet')).toHaveCount(0);
  await expect(page.locator('#view-book')).toBeVisible();
  // the same from the message's detail view
  await page.locator('#book-body a', { hasText: 'P1-001' }).click();
  await page.getByRole('button', { name: 'Ausdruck / PDF' }).click();
  await expect.poll(() => page.evaluate(() => window.__opened.length)).toBe(2);
});

test('print: the book opens as an A4 landscape PDF with the chosen range', async ({ page }) => {
  await openNewOp(page, 'E2E Meldebuch', 'p1');
  await addMessage(page, 'Lichtinsel 12', 'Aggregat ausgefallen', 'Aggregat ausgefallen, 40 Personen.');
  await addMessage(page, 'Lichtinsel 14', 'Wasser steigt');
  await capturePdfs(page);
  await page.getByRole('button', { name: 'Drucken / PDF…' }).click();
  await page.locator('#print-range.show').waitFor();
  await page.getByRole('button', { name: 'Meldebuch als PDF' }).click();
  const doc = await lastPdf(page);
  expect(doc.type).toBe('application/pdf');
  expect(doc.text).toContain('/MediaBox [0 0 841.89 595.28]');
  const t = pdfTexts(doc.text);
  expect(t).toContain('Notfunk-Meldebuch');
  expect(t.some(x => /^Zeitraum: \d{4}-\d\d-\d\d \d\d:\d\d bis \d{4}-\d\d-\d\d \d\d:\d\d \(gesamter Einsatz\)$/.test(x))).toBe(true);
  expect(t).toContain('P1-001');
  expect(t).toContain('P1-002');
  expect(t).toContain('Aggregat ausgefallen, 40 Personen.');
  expect(t).toContain('Seite 1 von 1');
  expect(await page.evaluate(() => window.__printed)).toBeUndefined();
  // a time that does not exist is refused in text, no PDF
  await page.locator('#pr-from-date').fill('2026-03-29');
  await page.locator('#pr-from-time').fill('02:30');
  await page.getByRole('button', { name: 'Meldebuch als PDF' }).click();
  await expect(page.locator('#pr-status')).toContainText('Diese Zeit gibt es nicht');
  expect(await page.evaluate(() => window.__opened.length)).toBe(1);
});

test('Einsatz header: a change applies to new messages, the code stays once used', async ({ page }) => {
  await openNewOp(page, 'E2E Header', 'h1');
  await page.locator('#op-panel > summary').click();
  await expect(page.locator('#e-prefix')).toBeEditable();
  await addMessage(page, 'LI 1', 'Erste');
  await expect(page.locator('#e-prefix')).not.toBeEditable();
  // the book row: the other party's name with the direction (the Funkstelle and the way are in the detail view)
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'H1-001' }) }).locator('td.peer')).toContainText('von LI 1');
  // the own station's callsign, apart from the operator's
  await page.locator('#e-call').fill('oe1xks');
  await page.locator('#e-call').press('Tab');
  await expect(page.locator('#op-sum')).toContainText('OE1XKS');
  await expect(page.locator('#form-station')).toHaveText('Station OE1XKS · ');
  await expect(page.locator('#form-op')).toHaveText('OE1EBG');
  // a complete call that isn't in the callsign list: Enter keeps it, also
  // once the suggestions (100 ms after typing, e.g. OE3XYL) are there
  await page.locator('#e-operator').fill('oe3xyz');
  await page.waitForTimeout(300);
  await page.locator('#e-operator').press('Enter');
  await expect(page.locator('#op-sum')).toContainText('Op OE3XYZ');
  await addMessage(page, 'LI 2', 'Zweite');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'H1-002' }) })).toContainText('OE3XYZ');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'H1-001' }) })).toContainText('OE1EBG');
  // relay lookup from the ÖVSV list, as in the confirmation log: a pick
  // also sets the frequency
  await page.locator('#e-via').fill('oe1x');
  await expect(page.locator('#e-via-pop .ac-item').first()).toBeVisible();
  await page.locator('#e-via').press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#e-via')).toHaveValue(/^OE1X/);
  await expect(page.locator('#e-freq')).not.toHaveValue('');
  await expect(page.locator('#op-sum')).toContainText('via OE1X');
});

test('Einsatz panel: Esc puts a field back, Rückgängig restores the opened state', async ({ page }) => {
  await openNewOp(page, 'E2E Esc', 'k1');
  await page.locator('#op-panel > summary').click();
  const station = page.locator('#e-station'), undo = page.locator('#btn-op-undo');
  await expect(undo).toBeDisabled();
  // Esc: the value from before editing, nothing saved afterwards
  await station.fill('Keller');
  await station.press('Tab');
  await expect(page.locator('#book-status')).toContainText('Standort der Station');
  await station.focus();
  await station.fill('Dachboden');
  // the location lookup answers first (its list takes the first Esc)
  await expect(page.locator('#e-station-pop')).toContainText(/boden|Kein Treffer/, { timeout: 30_000 });
  await station.press('Escape');
  await expect(page.locator('#e-station-pop')).toBeHidden();
  await station.press('Escape');
  await expect(station).toHaveValue('Keller');
  await page.locator('#e-home').focus();
  await expect(station).toHaveValue('Keller');
  await expect.poll(async () => page.evaluate(() => new Promise(res => {
    const r = indexedDB.open('oe1ebg-notfunk');
    r.onsuccess = () => {
      const q = r.result.transaction('operations').objectStore('operations').getAll();
      q.onsuccess = () => res(q.result.map(o => o.station));
    };
  }))).toEqual(['Keller']);
  // an open suggestion list takes Esc first: it closes, the text stays
  await page.locator('#e-via').fill('oe1x');
  await expect(page.locator('#e-via-pop .ac-item').first()).toBeVisible();
  await page.locator('#e-via').press('Escape');
  await expect(page.locator('#e-via-pop')).toBeHidden();
  await expect(page.locator('#e-via')).toHaveValue('oe1x');
  await page.locator('#e-via').press('Escape');
  await expect(page.locator('#e-via')).toHaveValue('');
  // Rückgängig: back to the opened state (Keller was typed since), then disabled; survives a reload
  await expect(undo).toBeEnabled();
  await page.locator('#e-home').fill('Leitstelle');
  await page.locator('#e-operator').fill('oe3xyz');
  await page.locator('#e-operator').press('Enter');
  await expect(page.locator('#op-sum')).toContainText('Op OE3XYZ');
  await expect(page.locator('#m-from')).toBeFocused();
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(page.locator('#book-status')).toContainText('Einsatz zurückgesetzt: Standort der Station (Adresse), Für Stelle, Operator');
  await expect(page.locator('#e-operator')).toHaveValue('OE1EBG');
  await expect(page.locator('#e-home')).toHaveValue('Stab');
  await expect(station).toHaveValue('');
  await expect(undo).toBeDisabled();
  await page.reload();
  await expect(page.locator('#book-title')).toHaveText('E2E Esc');
  await page.locator('#op-panel > summary').click();
  await expect(page.locator('#e-operator')).toHaveValue('OE1EBG');
  await expect(page.locator('#e-station')).toHaveValue('');
  await expect(page.locator('#btn-op-undo')).toBeDisabled();
});

// One Einsatz open in two tabs (issue #282). What is stored is read from the
// storage: without BroadcastChannel the other tab may show an older header.
const storedOp = page => page.evaluate(() => new Promise((res, rej) => {
  const open = indexedDB.open('oe1ebg-notfunk');
  open.onerror = () => rej(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction(['operations', 'messages']);
    const ops = tx.objectStore('operations').getAll(), msgs = tx.objectStore('messages').getAll();
    tx.oncomplete = () => {
      db.close();
      const { name, prefix, operator, home, freq } = ops.result[0];
      res({ name, prefix, operator, home, freq, msgs: msgs.result.sort((a, b) => a.seq - b.seq).map(m => `${m.number} ${m.operator} ${m.radio.freq}`) });
    };
  };
}));

async function twoTabs(page, context, { told = true } = {}) {
  if (!told) await context.addInitScript(() => { delete globalThis.BroadcastChannel; });
  await openNewOp(page, 'Test', 'w1');
  await page.locator('#op-panel > summary').click();
  await changeHeader(page, { freq: '145,500' });
  const b = await context.newPage();
  const problems = [];
  b.on('pageerror', e => problems.push(String(e)));
  await b.goto(page.url());
  await expect(b.locator('#e-freq')).toHaveValue('145,500'); // (the panel is open here too)
  return { a: page, b, problems };
}

// Types into fields of the panel, and waits until they are stored.
async function changeHeader(page, fields) {
  for (const [k, v] of Object.entries(fields)) {
    await page.locator(`#e-${k}`).fill(v);
    await page.locator(`#e-${k}`).press('Tab');
  }
  const want = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, k === 'freq' ? v.replace(',', '.') : v]));
  await expect.poll(() => storedOp(page)).toMatchObject(want);
}

for (const told of [true, false]) {
  const how = told ? '' : ' (no BroadcastChannel)';

  test(`two tabs: a change in the panel keeps what the other tab changed${how}`, async ({ page, context }) => {
    const { a, b, problems } = await twoTabs(page, context, { told });
    await changeHeader(b, { name: 'Neu', freq: '438,950' });
    if (told) {
      await expect(a.locator('#e-freq')).toHaveValue('438,950');
      await expect(a.locator('#book-title')).toHaveText('Neu');
      await expect(a).toHaveTitle('Neu – Notfunk-Meldebuch');
    }
    await changeHeader(a, { operator: 'OE3XYZ' });
    await expect(a.locator('#book-status')).toHaveText(/Einsatz geändert: Operator$/);
    expect(await storedOp(a)).toMatchObject({ name: 'Neu', freq: '438.950', operator: 'OE3XYZ' });
    await expect(a.locator('#e-name')).toHaveValue('Neu');
    await expect(a.locator('#e-freq')).toHaveValue('438,950');
    expect(problems).toEqual([]);
  });

  test(`two tabs: a new message gets the header and the station code as stored${how}`, async ({ page, context }) => {
    const { a, b, problems } = await twoTabs(page, context, { told });
    await changeHeader(b, { prefix: 'W2', operator: 'OE3XYZ', freq: '438,950' });
    if (told) await expect(a.locator('#btn-save')).toContainText('W2-001');
    await addMessage(a, 'Lichtinsel 1', 'von A');
    await addMessage(b, 'Lichtinsel 2', 'von B');
    expect((await storedOp(a)).msgs).toEqual(['W2-001 OE3XYZ 438.950', 'W2-002 OE3XYZ 438.950']);
    expect(problems).toEqual([]);
  });

  test(`two tabs: Rückgängig takes back only the changes of this tab${how}`, async ({ page, context }) => {
    const { a, b, problems } = await twoTabs(page, context, { told });
    await changeHeader(a, { home: 'Leitstelle', operator: 'OE3XYZ' });
    // another field, and one that tab A changed before
    await changeHeader(b, { freq: '438,950', operator: 'OE5ABC' });
    await a.locator('#btn-op-undo').click();
    // the frequency was set here too (twoTabs()), and is tab B's now
    await expect(a.locator('#book-status')).toHaveText(/Einsatz zurückgesetzt: Für Stelle$/);
    await expect(a.locator('#btn-op-undo')).toBeDisabled();
    expect(await storedOp(a)).toMatchObject({ home: 'Stab', freq: '438.950', operator: 'OE5ABC' });
    for (const id of ['#e-freq', '#m-freq']) await expect(a.locator(id)).toHaveValue('438,950');
    await expect(a.locator('#m-to')).toHaveValue('Stab');
    await addMessage(a, 'Lichtinsel 1', 'danach');
    expect((await storedOp(a)).msgs).toEqual(['W1-001 OE5ABC 438.950']);
    expect(problems).toEqual([]);
  });
}

// Issue #327: the status line's "Jetzt weiterleiten" is made at the save;
// another tab may pass the Eingang on before it is used. Told (broadcast),
// the offer goes by itself; not told, the click and Alt+W read the store
// first and forward nothing.
for (const told of [true, false]) {
  test(`two tabs: "Jetzt weiterleiten" after the other tab forwarded opens nothing${told ? '' : ' (no BroadcastChannel)'}`, async ({ page, context }) => {
    const { a, b, problems } = await twoTabs(page, context, { told });
    const offer = a.locator('#book-status').getByRole('button', { name: 'Jetzt weiterleiten' });
    const forwardIn = async (n, to) => {
      if (!told) await b.reload();
      await b.getByRole('button', { name: `${n} weiterleiten` }).click();
      await expect(b.locator('#form-reply')).toContainText(`Weiterleitung von ${n}`);
      await b.locator('#m-to').fill(to);
      await b.locator('#m-peer').fill('OE1ELS');
      await b.locator('#m-readback').check();
      await b.locator('#btn-save').click();
      await expect(b.locator('#book-status')).toContainText(`${n} als übergeben vermerkt`);
    };
    // nothing opened: the form stays an empty Eingang, one forwarding each
    const nothingOpened = async (n, book) => {
      await expect(a.locator('#book-status')).toHaveText(`${n} ist schon weitergeleitet.`);
      await expect(offer).toHaveCount(0);
      await expect(a.locator('#form-reply')).toBeHidden();
      await expect(a.locator('#m-dir-in')).toBeChecked();
      await expect(a.locator('#m-subject')).toHaveValue('');
      await expect.poll(() => numbers(a)).toEqual(book);
      expect((await storedOp(a)).msgs.map(m => m.split(' ')[0])).toEqual([...book].reverse());
    };
    await addMessage(a, 'Lichtinsel 3', 'Wasser knapp');
    await expect(offer).toBeVisible();
    await forwardIn('W1-001', 'Leitstelle');
    if (told) {
      // the other tab told: the offer goes without a click
      await nothingOpened('W1-001', ['W1-002', 'W1-001']);
    } else {
      await expect(offer).toBeVisible(); // (not told of it)
      await offer.click();
      await nothingOpened('W1-001', ['W1-002', 'W1-001']);
      // and Alt+W, the offer's key
      await addMessage(a, 'Lichtinsel 5', 'Strom aus');
      await expect(offer).toBeVisible();
      await forwardIn('W1-003', 'Leitstelle');
      await a.locator('#m-from').press('Alt+KeyW');
      await nothingOpened('W1-003', ['W1-004', 'W1-003', 'W1-002', 'W1-001']);
    }
    expect(problems).toEqual([]);
  });
}

// The other tab only records the handover (row button "übergeben"): no
// Ausgang went out, so the status line does not say "weitergeleitet".
test('two tabs: "Jetzt weiterleiten" goes when the other tab records the handover', async ({ page, context }) => {
  const { a, b, problems } = await twoTabs(page, context);
  const offer = a.locator('#book-status').getByRole('button', { name: 'Jetzt weiterleiten' });
  await addMessage(a, 'Lichtinsel 3', 'Wasser knapp');
  await expect(offer).toBeVisible();
  await b.getByRole('button', { name: 'W1-001 übergeben' }).click();
  await b.locator('#step-dlg').getByRole('button', { name: 'Übergabe eintragen' }).click();
  await expect(b.locator('#step-dlg')).toBeHidden();
  await expect(a.locator('#book-status')).toHaveText('W1-001 ist schon übergeben.');
  await expect(offer).toHaveCount(0);
  expect((await storedOp(a)).msgs.map(m => m.split(' ')[0])).toEqual(['W1-001']);
  expect(problems).toEqual([]);
});

test('two tabs: the station code stays when the other tab has saved a message', async ({ page, context }) => {
  const { a, b } = await twoTabs(page, context, { told: false });
  await addMessage(b, 'Lichtinsel 2', 'von B');
  await expect(a.locator('#e-prefix')).toBeEditable(); // (not told of it)
  await a.locator('#e-prefix').fill('W2');
  await a.locator('#e-prefix').press('Tab');
  await expect(a.locator('#op-status')).toHaveText('Das Stationskürzel ist schon in Meldungsnummern verwendet und bleibt.');
  await expect(a.locator('#e-prefix')).toHaveValue('W1');
  await expect(a.locator('#e-prefix')).not.toBeEditable();
  expect((await storedOp(a)).prefix).toBe('W1');
});

test('two tabs: a field being typed in the panel stays, a field only focused follows when it is left', async ({ page, context }) => {
  const { a, b } = await twoTabs(page, context);
  await a.locator('#e-operator').fill('oe3x');
  await changeHeader(b, { freq: '438,950' });
  await expect(a.locator('#op-sum')).toContainText('438,950 MHz');
  await expect(a.locator('#e-operator')).toHaveValue('oe3x');
  await a.locator('#e-operator').press('Tab');
  await expect.poll(() => storedOp(a)).toMatchObject({ operator: 'OE3X', freq: '438.950' });
  // focused, nothing typed: the old text is not written back
  await a.locator('#e-home').focus();
  await changeHeader(b, { home: 'ELS' });
  await expect(a.locator('#op-sum')).toContainText('für ELS');
  await a.locator('#e-home').press('Tab');
  await expect(a.locator('#e-home')).toHaveValue('ELS');
  await changeHeader(a, { operator: 'OE5ABC' });
  expect(await storedOp(a)).toMatchObject({ home: 'ELS', operator: 'OE5ABC' });
  // the same field in both: the later change
  await changeHeader(b, { operator: 'OE3XYZ' });
  await expect(a.locator('#op-sum')).toContainText('Op OE3XYZ');
  await changeHeader(a, { operator: 'OE5ABC' });
  // Esc leaves nothing typed, so "Für Stelle" follows too
  await a.locator('#e-home').fill('Leit');
  await changeHeader(b, { home: 'Stab' });
  await expect(a.locator('#op-sum')).toContainText('für Stab');
  await a.locator('#e-home').press('Escape');
  await a.locator('#e-home').press('Tab');
  await expect(a.locator('#e-home')).toHaveValue('Stab');
  expect((await storedOp(a)).home).toBe('Stab');
});

test('two tabs: typed text in the message form and a stored message open for an edit stay', async ({ page, context }) => {
  const { a, b } = await twoTabs(page, context);
  await addMessage(a, 'Lichtinsel 1', 'alt');
  // the edit of a stored message that still has the values of the header
  await a.locator('#book-body a', { hasText: 'W1-001' }).click();
  await a.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(a.locator('#m-subject')).toHaveValue('alt');
  await changeHeader(b, { freq: '430,025', home: 'ELS' });
  await expect(a.locator('#op-sum')).toContainText('430,025 MHz');
  await expect(a.locator('#op-sum')).toContainText('für ELS');
  await expect(a.locator('#m-freq')).toHaveValue('145,500');
  await expect(a.locator('#m-to')).toHaveValue('Stab');
  await a.locator('#m-subject').fill('neu');
  await a.locator('#btn-save').click();
  await expect(a.locator('#book-body')).toContainText('neu');
  // the next message has the header of now, not the values of the edited one
  await expect(a.locator('#m-to')).toHaveValue('ELS');
  await expect(a.locator('#m-freq')).toHaveValue('430,025');
  await addMessage(a, 'Lichtinsel 2', 'danach');
  expect((await storedOp(a)).msgs).toEqual(['W1-001 OE1EBG 145.500', 'W1-002 OE1EBG 430.025']);
  // typed text of a new message
  await a.locator('#m-freq').fill('433,500');
  await a.locator('#m-text').fill('halb getippt');
  await changeHeader(b, { freq: '438,950', home: 'Stab' });
  await expect(a.locator('#m-to')).toHaveValue('Stab');
  await expect(a.locator('#m-freq')).toHaveValue('433,500');
  await expect(a.locator('#m-text')).toHaveValue('halb getippt');
});

test('after an edit, also a discarded one, the form has the frequency and the relay of the Einsatz', async ({ page }) => {
  await openNewOp(page, 'E2E nach Bearbeiten', 'n2');
  await addMessage(page, 'Lichtinsel 1', 'direkt');
  await page.locator('#op-panel > summary').click();
  await changeHeader(page, { freq: '438,950' });
  await page.locator('#book-body a', { hasText: 'N2-001' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.locator('#m-freq')).toHaveValue('');
  await page.locator('#m-via').fill('OE1XUU');
  await page.locator('#m-subject').press('Escape');
  await page.locator('#btn-discard-yes').click();
  await expect(page.locator('#form-title')).toHaveText('Neue Meldung');
  await expect(page.locator('#m-freq')).toHaveValue('438,950');
  await expect(page.locator('#m-via')).toHaveValue('');
});

test('two tabs: defaults that followed the header survive a reload, without a draft conflict', async ({ page, context }) => {
  const { a, b } = await twoTabs(page, context);
  await a.locator('#m-text').fill('halb getippt');
  await expect(a.locator('#draft-status')).toContainText('Entwurf gesichert');
  await b.reload(); // both tabs have the draft now, and store it again
  await expect(b.locator('#m-text')).toHaveValue('halb getippt');
  await changeHeader(b, { freq: '438,950' });
  await expect(a.locator('#m-freq')).toHaveValue('438,950');
  await a.waitForTimeout(1000); // (longer than the 0.6 s of both drafts)
  for (const p of [a, b]) await expect(p.locator('#banner')).toBeHidden();
  await a.reload();
  await expect(a.locator('#m-text')).toHaveValue('halb getippt');
  await expect(a.locator('#m-freq')).toHaveValue('438,950');
  // once more, then typing on: it is still one draft
  await changeHeader(b, { freq: '430,025' });
  await expect(a.locator('#m-freq')).toHaveValue('430,025');
  await a.waitForTimeout(1000);
  await a.locator('#m-text').fill('halb getippt, weiter');
  await a.waitForTimeout(1000);
  for (const p of [a, b]) await expect(p.locator('#banner')).toBeHidden();
  await a.reload();
  await expect(a.locator('#m-text')).toHaveValue('halb getippt, weiter');
});

// The empty form (Vordruck) to print a stack of: a one-page PDF opened in a
// new tab, not the browser's print. Its content: tests/notfunk-paperpdf.test.mjs.
test('print: the empty form (Vordruck) opens a one-page A4 PDF', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  // the PDF is read from its Blob (fetching the blob: URL is not allowed
  // by the page's CSP, connect-src 'self')
  await page.evaluate(() => {
    window.__opened = [];
    window.__blobs = new Map();
    const make = URL.createObjectURL;
    URL.createObjectURL = blob => { const url = make(blob); window.__blobs.set(url, blob); return url; };
    window.open = url => { window.__opened.push(url); return {}; };
    globalThis.print = () => { window.__printed = true; };
  });
  await page.getByRole('button', { name: 'Leeres Formular (PDF)' }).click();
  const doc = await page.evaluate(async () => {
    const blob = window.__blobs.get(window.__opened.at(-1));
    return { type: blob.type, text: await blob.text() };
  });
  expect(doc.type).toBe('application/pdf');
  expect(doc.text.startsWith('%PDF-1.4')).toBe(true);
  expect(doc.text).toContain('/Count 1');
  expect(doc.text).toContain('/MediaBox [0 0 595.28 841.89]');
  // the page itself is not printed
  expect(await page.evaluate(() => window.__printed)).toBeUndefined();
  expect(await page.evaluate(() => document.documentElement.dataset.print)).toBeUndefined();
  await expect(page.locator('#view-ops')).toBeVisible();
});

// #186: an Einsatz flagged "Übung": "ÜBUNG" in the page header, the reminder
// under the Inhalt (also the Inhalt's description for screen readers), the
// printouts and the CSV marked; the stored text stays as typed.
test('Übung: header mark and reminder; printouts and CSV marked; the text verbatim; can be switched off', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await offlineSettled(page);
  await expect(page.locator('#st-exercise')).toBeHidden();
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await page.locator('#new-op.show').waitFor();
  await page.locator('#n-name').fill('E2E Übungsflag');
  await page.locator('#n-prefix').fill('u1');
  await page.locator('#n-operator').fill('oe1ebg');
  await page.getByRole('checkbox', { name: 'Übung' }).check();
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await expect(page.locator('#view-book')).toBeVisible();
  const mark = page.locator('#st-exercise'), hint = page.locator('#m-exercise'), text = page.locator('#m-text');
  await expect(mark).toBeVisible();
  await expect(mark).toHaveText('ÜBUNG');
  await expect(hint).toBeVisible();
  await expect(hint).toHaveText('ÜBUNG: Vor und nach dem Spruch: „ACHTUNG ÜBUNG“');
  await expect(text).toHaveAccessibleDescription(/Vor und nach dem Spruch: „ACHTUNG ÜBUNG“/);
  await expect(text).toHaveAccessibleDescription(/Wer · Wann · Was · Wo · Wie/); // the 5 W hint stays
  await expect(page.locator('#op-sum')).toContainText('Übung');
  // the text is stored as typed: nothing added
  await addMessage(page, 'Lichtinsel 3', 'Wasser', 'Kein Wasser im Haus.');
  // the sizes of style.css apply, not the smaller one of the header's chips
  await expect(mark).toHaveCSS('font-size', '13.5px');
  await expect(page.locator('#book-summary .chip').first()).toHaveCSS('font-size', '14.5px');
  await expect(page.locator('#book-body .badge.pill').first()).toHaveCSS('font-size', '13.5px');
  await page.locator('#book-body a', { hasText: 'U1-001' }).click();
  await expect(page.locator('#msg-detail')).toContainText('Kein Wasser im Haus.');
  await expect(page.locator('#msg-detail')).not.toContainText('ACHTUNG');
  await expect(mark).toBeVisible();
  await capturePdfs(page);
  await page.getByRole('button', { name: 'Ausdruck / PDF' }).click();
  const form = pdfTexts((await lastPdf(page)).text);
  expect(form).toContain('ÜBUNG');
  expect(form.some(x => x.startsWith('Notfunk-Meldebuch · ÜBUNG · '))).toBe(true);
  await page.getByRole('button', { name: '← Meldebuch' }).click();
  const csv = page.waitForEvent('download');
  await page.locator('#btn-csv').click();
  const lines = (await downloadText(await csv)).trimEnd().split('\r\n');
  expect(lines[0].endsWith(';Anmerkungen;Übung')).toBe(true);
  expect(lines[1].endsWith(';ja')).toBe(true);
  // kept over a reload
  await page.reload();
  await expect(mark).toBeVisible();
  await expect(hint).toBeVisible();
  // switched off in the Einsatz panel: mark and reminder go, the description too
  await page.locator('#op-panel > summary').click();
  await expect(page.locator('#e-exercise')).toBeChecked();
  await page.locator('#e-exercise').uncheck();
  await expect(mark).toBeHidden();
  await expect(hint).toBeHidden();
  await expect(text).not.toHaveAccessibleDescription(/ACHTUNG/);
  await expect(page.locator('#op-sum')).not.toContainText('Übung');
  // Rückgängig puts it back
  await page.locator('#btn-op-undo').click();
  await expect(page.locator('#e-exercise')).toBeChecked();
  await expect(mark).toBeVisible();
  // the list of operations: no mark in the header
  await page.getByRole('button', { name: '← Einsätze' }).click();
  await expect(mark).toBeHidden();
});

test('service worker installs the offline copy', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers: Chromium only');
  await page.goto('tools/notfunk/');
  await expect(page.locator('#st-offline')).toHaveText(/offline bereit/, { timeout: 45_000 });
});

// #11: the save is one transaction; what comes after it may fail without
// the message looking unsaved or a retry numbering it twice.
test('save: a failing station write after the commit warns only, the message is in the book, no duplicate', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function inject(...args) {
      if (this.name === 'stations') throw new DOMException('injected', 'DataError');
      return put.apply(this, args);
    };
  });
  await openNewOp(page, 'E2E Fehler', 'f1');
  await page.locator('#m-from').fill('Lichtinsel 3');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Wasser');
  await page.locator('#m-text').fill('Kein Wasser.');
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Wasser');
  expect(await numbers(page)).toEqual(['F1-001']);
  const banner = page.locator('#banner');
  await expect(banner).toContainText('F1-001 ist gespeichert');
  await expect(banner).not.toContainText('FEHLGESCHLAGEN');
  // the form is clear: the same text can't be saved again by a retry
  await expect(page.locator('#m-subject')).toHaveValue('');
  await expect(page.locator('#form-number')).toHaveText('→ F1-002');
  // a backup is built from what is stored
  const download = page.waitForEvent('download');
  await page.locator('#btn-backup').click();
  const backup = JSON.parse(await downloadText(await download));
  expect(backup.messages.map(m => m.number)).toEqual(['F1-001']);
});

test('two tabs: a stale edit is refused, the handover is not lost, the input stays', async ({ page, context }) => {
  await openNewOp(page, 'E2E Tabs', 't1');
  await addMessage(page, 'Lichtinsel 2', 'Wasser');
  // tab A starts editing T1-001
  await page.locator('#book-body a', { hasText: 'T1-001' }).click();
  const detailUrl = page.url();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.locator('#m-subject').fill('Wasser dringend');
  // tab B records the handover meanwhile
  const b = await context.newPage();
  await b.goto(detailUrl);
  await expect.poll(() => b.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await b.getByLabel('Übergeben an').fill('Meldesammelstelle');
  await b.getByRole('button', { name: 'Übergabe eintragen' }).click();
  await expect(b.locator('#msg-detail')).toContainText('an Meldesammelstelle');
  // tab A saves its edit: refused, with the current version loaded and the input kept
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'T1-001' }) })).toContainText('übergeben');
  await page.locator('#btn-save').click();
  await expect(page.locator('#banner')).toContainText('NICHT GESPEICHERT');
  await expect(page.locator('#banner')).toContainText('inzwischen geändert');
  await expect(page.locator('#m-subject')).toHaveValue('Wasser dringend');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'T1-001' }) })).toContainText('Wasser');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'T1-001' }) })).not.toContainText('dringend');
  // saving again (now based on the current version) keeps the handover
  await page.locator('#btn-save').click();
  const row = page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'T1-001' }) });
  await expect(row).toContainText('Wasser dringend');
  await expect(row).toContainText('übergeben');
  await b.close();
});

test('two tabs: a second draft is not saved over the first one silently', async ({ page, context }) => {
  await openNewOp(page, 'E2E Entwurf', 'e1');
  const b = await context.newPage();
  await b.goto(page.url());
  await expect.poll(() => b.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await expect(b.locator('#book-title')).toHaveText('E2E Entwurf');
  await page.locator('#m-from').fill('Tab A');
  await expect(page.locator('#draft-status')).toContainText('Entwurf gesichert');
  await b.locator('#m-from').fill('Tab B');
  await expect(b.locator('#banner')).toContainText('ENTWURF NICHT GESICHERT');
  await expect(b.locator('#m-from')).toHaveValue('Tab B');
  // B takes the other draft; A's draft is still the stored one
  await b.getByRole('button', { name: 'Den anderen Entwurf laden' }).click();
  await expect(b.locator('#m-from')).toHaveValue('Tab A');
  await b.close();
});

test('save while the draft debounce is pending: no draft of the saved message comes back', async ({ page }) => {
  await openNewOp(page, 'E2E Entwurf weg', 'd1');
  await page.locator('#m-from').fill('Lichtinsel 3');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Wasser');
  await page.locator('#m-text').fill('Kein Wasser.'); // the draft write is still pending (600 ms)
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Wasser');
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator('#view-book')).toBeVisible();
  await expect(page.locator('#book-body')).toContainText('D1-001');
  await expect(page.locator('#m-subject')).toHaveValue('');
  await expect(page.locator('#m-text')).toHaveValue('');
  expect(await numbers(page)).toEqual(['D1-001']);
});

test('edit draft restore: a change made meanwhile is a conflict, the old text is not written back', async ({ page }) => {
  await openNewOp(page, 'E2E Entwurf Bearbeiten', 'b1');
  await addMessage(page, 'Lichtinsel 2', 'Wasser', 'old text');
  await page.locator('#book-body a', { hasText: 'B1-001' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.locator('#m-subject').fill('Wasser dringend');
  await page.waitForTimeout(1000); // the edit draft is saved (with the version it was opened on)
  // another tab changes the stored text meanwhile
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('oe1ebg-notfunk');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('messages', 'readwrite');
      const os = tx.objectStore('messages');
      const all = os.getAll();
      all.onsuccess = () => {
        const m = all.result[0];
        m.text = 'new text from tab B';
        m.updated = new Date(Date.parse(m.updated) + 60000).toISOString();
        os.put(m);
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  await page.reload();
  await expect(page.locator('#m-subject')).toHaveValue('Wasser dringend');
  await page.locator('#btn-save').click();
  await expect(page.locator('#banner')).toContainText('NICHT GESPEICHERT');
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'B1-001' }) })).toContainText('Wasser dringend');
  await page.locator('#book-body a', { hasText: 'B1-001' }).click();
  await expect(page.locator('#msg-detail .verbatim')).toContainText('new text from tab B');
  await expect(page.locator('#msg-detail .verbatim')).not.toContainText('old text');
});

// #299: a draft of a new message that comes back after the header changed
// while no tab showed it (tab A navigated away; without BroadcastChannel a
// reload runs the same restore).
test('restored draft: defaults follow the header changed meanwhile', async ({ page, context }) => {
  const { a, b } = await twoTabs(page, context);
  const url = a.url();
  await a.locator('#m-text').fill('halb getippt');
  await expect(a.locator('#draft-status')).toContainText('Entwurf gesichert');
  await a.goto('about:blank');
  await changeHeader(b, { freq: '438,950', home: 'S3' });
  await a.goto(url);
  await expect(a.locator('#m-text')).toHaveValue('halb getippt');
  await expect(a.locator('#m-freq')).toHaveValue('438,950');
  await expect(a.locator('#m-to')).toHaveValue('S3');
  await expect(a.locator('#banner')).toBeHidden();
  await addMessage(a, 'Lichtinsel 1', 'nach Wiederherstellen', 'halb getippt');
  expect((await storedOp(a)).msgs).toEqual(['W1-001 OE1EBG 438.950']);
});

test('restored draft: a typed frequency stays and is named before saving', async ({ page, context }) => {
  const { a, b } = await twoTabs(page, context);
  const url = a.url();
  await a.locator('#m-freq').fill('433,500');
  await a.locator('#m-text').fill('halb getippt');
  await expect(a.locator('#draft-status')).toContainText('Entwurf gesichert');
  await a.goto('about:blank');
  await changeHeader(b, { freq: '438,950' });
  await a.goto(url);
  await expect(a.locator('#m-freq')).toHaveValue('433,500');
  await expect(a.locator('#m-text')).toHaveValue('halb getippt');
  await expect(a.locator('#banner')).toContainText('ENTWURF PRÜFEN');
  await expect(a.locator('#banner')).toContainText('Frequenz 433,500 (Einsatz: 438,950)');
  await expect(a.locator('#banner')).not.toContainText('Stab'); // An was not typed: not named
  // the notice is read out (role=alert) and can be closed with the keyboard
  await expect(a.locator('#banner')).toHaveAttribute('role', 'alert');
  await a.locator('#banner').getByRole('button', { name: 'ausblenden' }).focus();
  await a.keyboard.press('Enter');
  await expect(a.locator('#banner')).toBeHidden();
});

test('restored draft of an older version (no header stored): differing values stay and are named', async ({ page }) => {
  await openNewOp(page, 'E2E Alter Entwurf Kopf', 'h1');
  await page.locator('#m-freq').fill('145,500');
  await page.locator('#m-text').fill('halb getippt');
  await expect(page.locator('#draft-status')).toContainText('Entwurf gesichert');
  // the draft as it was written before the header was kept, and the frequency of the Einsatz changed after it
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('oe1ebg-notfunk');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['drafts', 'operations'], 'readwrite');
      tx.objectStore('drafts').getAll().onsuccess = ev => {
        const d = ev.target.result[0];
        delete d.header;
        tx.objectStore('drafts').put(d);
      };
      tx.objectStore('operations').getAll().onsuccess = ev => {
        const op = ev.target.result[0];
        op.freq = '438.950';
        tx.objectStore('operations').put(op);
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  await page.reload();
  await expect(page.locator('#m-text')).toHaveValue('halb getippt');
  await expect(page.locator('#m-freq')).toHaveValue('145,500');
  await expect(page.locator('#banner')).toContainText('älteren Version');
  await expect(page.locator('#banner')).toContainText('Frequenz 145,500 (Einsatz: 438,950)');
});

test('legacy edit draft (no base), message changed in between: shown, held back until reviewed', async ({ page }) => {
  await openNewOp(page, 'E2E Alter Entwurf', 'l1');
  await addMessage(page, 'Lichtinsel 2', 'Wasser', 'old text');
  await page.locator('#book-body a', { hasText: 'L1-001' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.locator('#m-subject').fill('Wasser dringend');
  await page.waitForTimeout(1000);
  // the draft as it was written before bases were kept (no base, no updated), and the message changed after it
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('oe1ebg-notfunk');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['drafts', 'messages'], 'readwrite');
      const drafts = tx.objectStore('drafts');
      const msgs = tx.objectStore('messages');
      drafts.getAll().onsuccess = ev => {
        const d = ev.target.result[0];
        delete d.base;
        delete d.updated;
        drafts.put(d);
        msgs.getAll().onsuccess = ev2 => {
          const m = ev2.target.result[0];
          m.text = 'new text from tab B';
          m.updated = new Date(Date.parse(d.saved) - 60000).toISOString(); // before the autosave, after the edit was opened
          msgs.put(m);
        };
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  await page.reload();
  await expect(page.locator('#m-subject')).toHaveValue('Wasser dringend');
  await expect(page.locator('#banner')).toContainText('ENTWURF PRÜFEN');
  await expect(page.locator('#banner')).toContainText('Betreff');
  // saving is held back
  await page.locator('#btn-save').click();
  await expect(page.locator('#banner')).toContainText('ENTWURF PRÜFEN');
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'L1-001' }) })).not.toContainText('dringend');
  // applying the draft is an explicit choice
  await page.getByRole('button', { name: 'Entwurf auf die aktuelle Fassung anwenden' }).click();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body tr', { has: page.locator('td.num a', { hasText: 'L1-001' }) })).toContainText('Wasser dringend');
});

// #20: a typed Stichzeit survives a draft restore
test('draft restore keeps a Stichzeit typed as 1405', async ({ page }) => {
  await openNewOp(page, 'E2E Stichzeit', 's1');
  await page.locator('#m-type').selectOption('lagemeldung');
  await page.locator('#m-stichzeit').fill('1405'); // not left yet: the field still shows 1405
  await expect(page.locator('#draft-status')).toContainText('Entwurf gesichert');
  await page.reload();
  await expect(page.locator('#view-book')).toBeVisible();
  await expect(page.locator('#m-type')).toHaveValue('lagemeldung');
  await expect(page.locator('#m-stichzeit')).toHaveValue('14:05');
  // text that can't be read stays, with the warning at the field
  await page.locator('#m-stichzeit').fill('mitta');
  await page.waitForTimeout(1000); // the draft is saved 600 ms after the last keystroke
  await page.reload();
  await expect(page.locator('#m-stichzeit')).toHaveValue('mitta');
});

// #335: the form shows only when the draft of its operation is in it, so a
// slow read of the draft never replaces typed text.
// Makes the app's reads of a draft slow ('slow') or refused ('fail'), from
// setDraftReads() on, also after a reload; DRAFT_READS counts them. Reads in a
// readwrite transaction (the compare-and-set of a draft write) stay as they
// are: a wait there lets IndexedDB commit early.
async function hookDraftReads(page) {
  await page.addInitScript(() => {
    const reads = globalThis.DRAFT_READS = { started: 0, answered: 0 };
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key) {
      const mode = sessionStorage.getItem('test-draft-reads');
      if (!mode || this.name !== 'drafts' || this.transaction.mode !== 'readonly') return get.call(this, key);
      reads.started++;
      const real = get.call(this, key);
      const req = {}; // what reqPromise() (shared/js/storage.js) uses of a request
      real.onsuccess = () => setTimeout(() => {
        reads.answered++;
        if (mode === 'fail') {
          req.error = new DOMException('refused by the test', 'UnknownError');
          req.onerror();
        } else {
          req.result = real.result;
          req.onsuccess();
        }
      }, mode === 'slow' ? 400 : 0);
      return req;
    };
  });
}
const setDraftReads = (page, mode) => page.evaluate(m => sessionStorage.setItem('test-draft-reads', m), mode);
const draftReads = (page, what) => expect.poll(() => page.evaluate(w => globalThis.DRAFT_READS[w], what));

test('slow draft read: from an opened message to the book meanwhile, typed text stays', async ({ page }) => {
  await hookDraftReads(page);
  await openNewOp(page, 'E2E Langsam zurück', 'l2');
  await addMessage(page, 'Lichtinsel 3', 'Wasser');
  const book = new URL(page.url()).hash;
  await page.locator('#book-body td.num a').click();
  await expect(page.locator('#view-msg')).toBeVisible();
  await setDraftReads(page, 'slow');
  await page.reload();
  await draftReads(page, 'started').toBe(1);
  await page.evaluate(h => { location.hash = h; }, book);
  await page.locator('#m-from').fill('Lichtinsel 4');
  await draftReads(page, 'answered').toBe(1);
  await expect(page.locator('#m-from')).toHaveValue('Lichtinsel 4');
});

test('slow draft read: from one operation straight to another, typed text stays', async ({ page }) => {
  await hookDraftReads(page);
  await openNewOp(page, 'E2E Einsatz B', 'lb');
  const b = new URL(page.url()).hash;
  await openNewOp(page, 'E2E Einsatz A', 'la');
  await setDraftReads(page, 'slow');
  await page.evaluate(h => { location.hash = h; }, b);
  await expect(page.locator('#book-title')).toHaveText('E2E Einsatz B');
  await page.locator('#m-from').fill('Lichtinsel 5');
  await draftReads(page, 'answered').toBe(1);
  await expect(page.locator('#m-from')).toHaveValue('Lichtinsel 5');
});

test('refused draft read: the form opens and says so, the stored draft is not overwritten', async ({ page }) => {
  await hookDraftReads(page);
  await openNewOp(page, 'E2E Nicht gelesen', 'l4');
  await page.locator('#m-from').fill('Gesicherter Entwurf');
  await expect(page.locator('#draft-status')).toContainText('Entwurf gesichert');
  await setDraftReads(page, 'fail');
  await page.reload();
  await expect(page.locator('#view-book')).toBeVisible();
  await expect(page.locator('#draft-status')).toHaveText('Entwurf nicht gelesen!');
  await page.locator('#m-from').fill('Neue Eingabe');
  await expect(page.locator('#banner')).toContainText('ENTWURF NICHT GESICHERT');
  await expect(page.locator('#m-from')).toHaveValue('Neue Eingabe');
  await page.getByRole('button', { name: 'Den anderen Entwurf laden' }).click();
  await expect(page.locator('#m-from')).toHaveValue('Gesicherter Entwurf');
});

// Issue #15 review: a backup the tool wrote must be restorable. 1100 messages
// of 50000 characters (~56 MB) exceed the import limit as one file, so the
// export is written in parts; selected together they restore everything.
test('a backup beyond the import limit is exported in parts and restored from them', async ({ page, browser, baseURL, browserName }, testInfo) => {
  // ~55 MB in IndexedDB, the DOM and a second profile: Chromium only, and slow
  test.skip(browserName !== 'chromium', 'heavy (55 MB); one engine is enough');
  test.slow();
  test.setTimeout(360_000);
  await openNewOp(page, 'E2E Groß', 'G1');
  await page.evaluate(async () => {
    const { newMessage, messageFields } = await import(new URL('js/model.js', location.href).href);
    const { formatNumber } = await import(new URL('js/numbering.js', location.href).href);
    const open = await new Promise((res, rej) => { const r = indexedDB.open('oe1ebg-notfunk'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const op = await new Promise(res => { const q = open.transaction('operations').objectStore('operations').getAll(); q.onsuccess = () => res(q.result[0]); });
    const t = open.transaction(['messages', 'counters'], 'readwrite');
    const text = 'x'.repeat(50000);
    for (let i = 1; i <= 1100; i++) {
      const f = messageFields({ direction: 'in', ts: '2026-10-04T16:00:00.000Z', channel: 'funk', radio: { freq: '145.500' }, peer: 'OE1ABC', from: { name: 'Lichtinsel' }, to: { name: 'Stab' }, subject: `Groß ${i}`, text });
      t.objectStore('messages').put(newMessage(f, { prefix: op.prefix, seq: i, number: formatNumber(op.prefix, i) }, { id: `big${i}`, opId: op.id, operator: 'OE1EBG', stationCall: '', now: '2026-10-04T16:00:00.000Z' }));
    }
    t.objectStore('counters').put({ id: `${op.id}:${op.prefix}`, eventId: op.id, prefix: op.prefix, last: 1100 });
    await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
    open.close();
  });
  await page.reload();
  await expect(page.locator('#book-body tr[data-id]')).toHaveCount(1100, { timeout: 60_000 });
  const downloads = [];
  page.on('download', d => downloads.push(d));
  const first = page.waitForEvent('download', { timeout: 120_000 });
  await page.locator('#btn-backup').click();
  // the part count is in the file name (_teil-n-von-M): wait for exactly that many
  const count = Number((await first).suggestedFilename().match(/_teil-\d+-von-(\d+)\.json$/)[1]);
  expect(count).toBeGreaterThanOrEqual(2);
  await expect.poll(() => downloads.length, { timeout: 120_000 }).toBe(count);
  await expect(page.locator('#book-status')).toContainText(`Download von ${count} Dateien gestartet`);
  await expect(page.locator('#st-backup')).toContainText('Noch keine Sicherung'); // not recorded for parts
  const paths = [];
  for (const d of downloads) {
    expect(d.suggestedFilename()).toMatch(/_teil-\d+-von-\d+\.json$/);
    const p = testInfo.outputPath(d.suggestedFilename());
    await d.saveAs(p);
    paths.push(p);
  }
  // a fresh browser profile: one part alone is refused, all together restore the operation
  const ctx = await browser.newContext({ baseURL, locale: 'de-AT', timezoneId: 'Europe/Vienna' });
  try {
    const b = await ctx.newPage();
    await b.goto('tools/notfunk/');
    await expect.poll(() => b.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
    await b.locator('#import-file').setInputFiles(paths.slice(0, 1));
    await expect(b.locator('#import-msg')).toContainText('es fehlen die Teile', { timeout: 60_000 });
    await expect(b.locator('#import-msg')).toContainText('nichts importiert');
    await b.locator('#import-file').setInputFiles(paths);
    await expect(b.locator('#import-msg')).toContainText('1100 Meldungen neu', { timeout: 180_000 });
    await b.getByRole('button', { name: /„E2E Groß“ öffnen/ }).click();
    await expect(b.locator('#book-body tr[data-id]')).toHaveCount(1100, { timeout: 60_000 });
  } finally {
    await ctx.close();
  }
});

// "📍 Standort" in the header, as in Confirm: the offline location search
// (Vienna), on the start page and inside an operation; the form keeps its
// input.
test('offline location search: Standort in the header finds a landmark', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  const btn = page.getByRole('button', { name: /Standort/ });
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  // Enter, then typing at once: no key is lost while the panel opens (#252)
  await btn.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Donauturm');
  await expect(page.locator('#loc-panel')).toBeVisible();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#loc-q')).toBeFocused();
  await expect(page.locator('#loc-q')).toHaveValue('Donauturm');
  await expect(page.locator('#loc-results .loc-cand').first()).toContainText('Donauturm', { timeout: 30_000 });
  await expect(page.locator('#loc-status')).toHaveClass(/ok/);
  // (Bootstrap ignores a close while the panel still opens, 0.35 s)
  await expect(page.locator('#loc-panel.show')).toBeVisible();
  await page.locator('#loc-close').click();
  await expect(page.locator('#loc-panel')).toBeHidden();
  // the focus goes back to the button (#252)
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  // also while the panel still opens (#237)
  expect(await closeWhileOpening(page, '#btn-loc', '#loc-panel', '#loc-close')).toBe(true);
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#loc-panel')).toBeHidden();

  await openNewOp(page, 'E2E Standort', 's1');
  await page.locator('#m-text').fill('Halb getippt');
  await btn.click();
  await expect(page.locator('#loc-q')).toBeFocused();
  await page.locator('#loc-q').fill('Stephansplatz');
  await expect(page.locator('#loc-results .loc-cand').first()).toContainText('Stephansplatz', { timeout: 30_000 });
  await expect(page.locator('#loc-panel.show')).toBeVisible();
  await btn.click();
  await expect(page.locator('#loc-panel')).toBeHidden();
  await expect(page.locator('#m-text')).toHaveValue('Halb getippt');
});

// "Karte" in the book: the messages of the book's list at their Ort on the
// offline map of Vienna (nothing requested), pins coloured by priority,
// a card with links to the messages; the map follows filter and search.
test('map: messages with an Ort as pins, priority colour, link to the message, follows the filter', async ({ page }) => {
  await openNewOp(page, 'E2E Karte', 'k1');
  const msg = async (from, subject, { loc, prio } = {}) => {
    await page.locator('#m-from').fill(from);
    await page.locator('#m-peer').fill('OE1ABC');
    await page.locator('#m-subject').fill(subject);
    if (loc) {
      await page.locator('#m-loc').fill(loc);
      await expect(page.locator('#m-loc-info')).toContainText('✓', { timeout: 30_000 });
      await page.locator('#m-loc').press('Escape');
    }
    await page.locator('#m-text').fill(`${subject}, wörtlich.`);
    if (prio) await page.locator(`label[for="m-prio-${prio}"]`).click();
    await page.locator('#m-readback').check();
    await page.locator('#btn-save').click();
    await expect(page.locator('#book-body')).toContainText(subject);
  };
  await msg('FF Floridsdorf', 'Stromausfall Pflegeheim', { loc: 'Brünner Straße 68', prio: 'priority' });
  await msg('Polizei', 'Lage Donauinsel', { loc: 'Donauturm' });
  await msg('Stab', 'Ohne Ort');

  const btn = page.getByRole('button', { name: 'Karte' });
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#map')).toBeVisible();
  await expect(page.locator('#map .map-pin')).toHaveCount(2);
  await expect(page.locator('#map .map-pin.prio-priority')).toHaveCount(1);
  await expect(page.locator('#map-unplaced')).toContainText('1 ohne Ort');
  // the form on top; the button right above the map it opens
  const [form, b, panel] = await Promise.all(['#msg-form', '#btn-map', '#map-panel'].map(s => page.locator(s).boundingBox()));
  expect(form.y + form.height).toBeLessThanOrEqual(b.y);
  expect(panel.y).toBeGreaterThanOrEqual(b.y + b.height);
  expect(panel.y - (b.y + b.height)).toBeLessThan(80);

  // the filter and the search narrow the map too
  await page.locator('#book-search').fill('Donauinsel');
  await expect(page.locator('#map .map-pin')).toHaveCount(1);
  await expect(page.locator('#map .map-pin.prio-priority')).toHaveCount(0);
  await page.locator('#book-search').fill('');
  await expect(page.locator('#map .map-pin')).toHaveCount(2);

  // a pin's card links to the message; leaving the book closes the map
  await page.locator('#map .map-pin.prio-priority').click();
  const link = page.locator('.leaflet-popup a', { hasText: 'K1-001' });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.locator('#view-msg')).toBeVisible();
  await page.getByRole('button', { name: '← Meldebuch' }).click();
  await expect(page.locator('#map-panel')).toBeHidden();
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
});

// Named places (issue #181): a CSV of invented places imported in the
// shared "Ortslisten" dialog; Ort and Standort der Station offer them with
// their address, an exact name or alias is taken, and the map shows the
// message at the place and the station as the star. Delete is undoable.
test('named places: import, completion with address, map, delete and restore', async ({ page }) => {
  await openNewOp(page, 'E2E Orte', 'o1');
  await page.locator('#btn-places-open').click();
  const dlg = page.locator('#place-lists-dlg');
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('Noch keine Ortsliste.');
  await dlg.locator('input[type=file]').setInputFiles(PLACES_CSV);
  await expect(dlg.locator('.cl-msg')).toContainText('Liste „orte-erfunden“ hinzugefügt: 4 Orte. 2 Zeilen übersprungen: Zeile 6 ohne gültige Breite/Länge · Zeile 7 Breite und Länge vertauscht?');
  await expect(dlg.locator('.cl-table tbody tr')).toHaveCount(1);
  await dlg.locator('#pl-test-search').fill('vs nord');
  await expect(dlg.locator('.cl-entries tbody')).toContainText('Am Erfundenen Berg 2; 1190 Wien');
  await dlg.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#places-summary')).toHaveText('(4 Orte in 1 Liste)');

  // Ort: the places with their address, an alias is taken automatically
  await page.locator('#m-from').fill('Lichtinsel');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Wasser');
  await page.locator('#m-loc').fill('Lichtinsel');
  await expect(page.locator('#m-loc-pop .ac-item').first()).toContainText('Lichtinsel Musterhof', { timeout: 30_000 });
  await expect(page.locator('#m-loc-pop')).toContainText('Erfundene Gasse 1, 1210 Wien');
  await page.locator('#m-loc').fill('LI Testpark');
  await expect(page.locator('#m-loc-info')).toContainText('✓ Lichtinsel Testpark, Erfundene Gasse 1, 1210 Wien', { timeout: 30_000 });
  await expect(page.locator('#m-loc-info')).toContainText('eingegeben als „LI Testpark“');
  await page.locator('#m-loc').press('Escape');
  await page.locator('#m-text').fill('Kein Wasser.');
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Wasser');

  // Standort der Station: picked from the dropdown, saved, shown as the star
  await page.locator('#op-panel > summary').click();
  await page.locator('#e-station').fill('Musterhof');
  const pick = page.locator('#e-station-pop .ac-item', { hasText: 'Lichtinsel Musterhof' });
  await expect(pick).toContainText('Beispielweg 7, 1220 Wien', { timeout: 30_000 });
  await pick.click();
  await expect(page.locator('#e-station')).toHaveValue('Lichtinsel Musterhof');
  await expect(page.locator('#book-status')).toContainText('Standort der Station');
  await expect(page.locator('#e-station-info')).toContainText('Beispielweg 7, 1220 Wien');

  await page.getByRole('button', { name: 'Karte' }).click();
  await expect(page.locator('#map .map-pin')).toHaveCount(1);
  await expect(page.locator('#map .map-own')).toHaveCount(1);
  await page.getByRole('button', { name: 'Karte' }).click();

  // delete: the stored message keeps its place, the station text no longer
  // resolves; restore brings the list back
  await page.locator('#btn-places-open').click();
  await dlg.getByRole('button', { name: 'Löschen – orte-erfunden' }).click();
  await expect(dlg.locator('.cl-msg')).toContainText('gelöscht. Wiederherstellen ist möglich.');
  await expect(dlg.getByRole('button', { name: 'Wiederherstellen – orte-erfunden' })).toBeFocused();
  await dlg.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#places-summary')).toHaveText('(keine)');
  await page.getByRole('button', { name: 'Karte' }).click();
  await expect(page.locator('#map .map-pin')).toHaveCount(1);
  await expect(page.locator('#map .map-own')).toHaveCount(0);
  await page.locator('#btn-places-open').click();
  await dlg.getByRole('button', { name: 'Wiederherstellen – orte-erfunden' }).click();
  await dlg.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#map .map-own')).toHaveCount(1);
});

// An Ort that the lookup doesn't know is saved as text, as the field says
// ("nicht zugeordnet – wird als Text gespeichert"): in the message, the
// edit form, the CSV and the map's list of places not on the map.
test('Ort: an unresolved place is kept as text', async ({ page }) => {
  await openNewOp(page, 'E2E Ort als Text', 't1');
  await page.locator('#m-from').fill('FF Floridsdorf');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Sammelplatz');
  await page.locator('#m-loc').fill('Hinterhof beim Zirkuszelt');
  await expect(page.locator('#m-loc-info')).toContainText('nicht zugeordnet', { timeout: 30_000 });
  await page.locator('#m-text').fill('Sammelplatz, wörtlich.');
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Sammelplatz');

  await page.getByRole('button', { name: 'Karte' }).click();
  await expect(page.locator('#map-unplaced')).toContainText('1 Meldung mit nicht zugeordnetem Ort: T1-001');
  await page.getByRole('button', { name: 'Karte' }).click();

  await page.locator('#book-body tr[data-id]').first().click();
  await expect(page.locator('#view-msg')).toContainText('Hinterhof beim Zirkuszelt (nicht zugeordnet)');
  await page.getByRole('button', { name: 'Bearbeiten' }).first().click();
  await expect(page.locator('#m-loc')).toHaveValue('Hinterhof beim Zirkuszelt');
});

// The book row of the message in the form is marked (framed, ✎) and the
// mark follows the edit: gone after saving or discarding, moved when another
// message is opened. Rows are cached; no row is rebuilt for it.
test('the book row being edited is marked and the mark follows the edit', async ({ page }) => {
  await openNewOp(page, 'E2E Markierung', 'm1');
  await addMessage(page, 'LI 1', 'Erste');
  await addMessage(page, 'LI 2', 'Zweite');
  const row = n => page.locator('#book-body tr', { has: page.locator('td.num', { hasText: n }) });
  await expect(page.locator('table.book')).toHaveClass(/row-marks/);
  await expect(page.locator('#book-body tr.row-editing')).toHaveCount(0);
  const node = await row('M1-001').elementHandle();
  await page.locator('#book-body a', { hasText: 'M1-001' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(row('M1-001')).toHaveClass(/row-editing/);
  await expect(page.locator('#book-body tr.row-editing')).toHaveCount(1);
  expect(await row('M1-001').locator('td').first().evaluate(td => getComputedStyle(td, '::before').content)).toContain('✎');
  // typing in the form does not rebuild the row
  await page.locator('#m-subject').fill('Erste, geändert');
  expect(await node.evaluate((n, el) => n === el, await row('M1-001').elementHandle())).toBe(true);
  // saving: the mark goes with the form
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Erste, geändert');
  await expect(page.locator('#book-body tr.row-editing')).toHaveCount(0);
  // another message: the mark moves; discarding removes it
  await page.locator('#book-body a', { hasText: 'M1-002' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(row('M1-002')).toHaveClass(/row-editing/);
  await expect(row('M1-001')).not.toHaveClass(/row-editing/);
  await page.locator('#btn-discard').click();
  await page.locator('#btn-discard-yes').click();
  await expect(page.locator('#book-body tr.row-editing')).toHaveCount(0);
});

// Times: the full date and time as the title; the date in the
// cell when it is not the newest message's day.
test('book times: title with date and time, date shown on another day', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await page.locator('#import-file').setInputFiles(new URL('../../examples/backups/notfunk-full.json', import.meta.url).pathname);
  await expect(page.locator('#import-msg')).toContainText('30 Meldungen neu');
  await page.getByRole('button', { name: /„DEMO \/ ÜBUNG · Modellpark Lindenhain“ öffnen/ }).click();
  const rows = page.locator('#book-body tr[data-id]');
  await expect(rows).toHaveCount(30);
  const time = rows.first().locator('td.num .when');
  await expect(time).toHaveAttribute('title', /^2026-07-18 \d\d:\d\d$/); // Vienna's time, whatever the browser's zone, no zone name
  await expect(rows.locator('.date')).toHaveCount(0); // one day: no date in the cells
  // a message today (another day than the example's July): the older ones show their date
  await page.locator('#m-from').fill('LI 1');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Heute');
  await page.locator('#m-text').fill('Heute, wörtlich.');
  await page.locator('#m-readback').check();
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Heute');
  await expect(rows).toHaveCount(31);
  await expect(rows.first().locator('td.num .when .date')).toHaveCount(0);
  await expect(rows.nth(1).locator('td.num .when .date')).toHaveText('2026-07-18');
  await expect(rows.nth(1).locator('td.num .when')).toContainText(/2026-07-18\s+\d\d:\d\d/);
});

// A message's Ort on a small map in the detail view (one pin); "Im
// Meldebuch zeigen": the book's map, centred on that message, its card open.
test('message detail: the Ort on a small map; "Im Meldebuch zeigen" opens the book map at the message', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await page.locator('#import-file').setInputFiles(new URL('../../examples/backups/notfunk-full.json', import.meta.url).pathname);
  await page.locator('.op-card.clickable').first().click();
  await page.locator('#book-body td.num > a', { hasText: /^D1-001$/ }).click();
  await expect(page.locator('.msg-map .map-pin')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Karte: Ort der Meldung' })).toBeVisible();
  await page.getByRole('link', { name: 'Im Meldebuch zeigen' }).click();
  await expect(page.locator('#map-panel')).toBeVisible();
  await expect(page.locator('#btn-map')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.leaflet-popup')).toContainText('D1-001');
});

// The callsign lists (shared callsign service, #81): own lists next to the
// Austrian list in the info lines and the completion of Von/An and the
// operator fields; the own post gets no guesses from the lists.
async function addOwnList(page) {
  await page.locator('#btn-lists-open').click();
  const dlg = page.locator('#callsign-lists-dlg');
  await expect(dlg.locator('.cl-shared')).toContainText('Gemeinsam für alle Tools');
  const csv = pathJoin(mkdtempSync(pathJoin(tmpdir(), 'notfunk-lists-')), 'meine.csv');
  writeFileSync(csv, 'call;name;qth\nOE0QXA;Anna Privat;Graz\nOE0QXB;Bernd Muster;Linz\n');
  await dlg.locator('input[type=file]').setInputFiles(csv);
  await expect(dlg.locator('table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#callsign-lists-dlg')).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();      // the dialog gives the focus back, then we type
}

test('callsign lists: own lists answer in the info line and the completion, named when not the Austrian one', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await offlineSettled(page);
  await expect(page.locator('#lists-summary')).toContainText('1 von 1 eingeschaltet');
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await page.locator('#new-op.show').waitFor();
  const op = page.locator('#n-operator');
  await op.fill('OE1AAB');
  await expect(page.locator('#n-operator-info')).toContainText('Alexander Aranyos');      // the Austrian list as before
  await expect(page.locator('#n-operator-info')).not.toContainText('aus „');
  await op.fill('OE0QXA');
  await expect(page.locator('#n-operator-info')).toHaveText('');
  await addOwnList(page);
  await expect(page.locator('#lists-summary')).toContainText('2 von 2 eingeschaltet');
  await expect(page.locator('#n-operator-info')).toContainText('Anna Privat · Graz (aus „meine“)');   // redrawn by itself
  await expect(page.locator('#n-operator-info')).toHaveClass(/known/);
});

test('callsign lists: completion names the list; the own post gets no guesses from the lists', async ({ page }) => {
  await openNewOp(page, 'E2E Listen', 'l1');
  await addOwnList(page);
  const peer = page.locator('#m-peer');
  await peer.fill('OE0QXB');
  await peer.press('End');
  await page.locator('#m-peer').fill('OE0QX');
  await expect(page.locator('#m-peer-pop')).toContainText('Rufzeichenlisten');
  await expect(page.locator('#m-peer-pop')).toContainText('Bernd Muster');
  await expect(page.locator('#m-peer-pop')).toContainText('aus „meine“');
});

test('callsign lists: no guesses from the lists for the own post (the operation\'s "Für Stelle")', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await offlineSettled(page);
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await page.locator('#new-op.show').waitFor();
  await page.locator('#n-name').fill('E2E Stelle');
  await page.locator('#n-prefix').fill('s1');
  await page.locator('#n-operator').fill('oe1ebg');
  await page.locator('#n-home').fill('Stabsfeldwebel');
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await expect(page.locator('#view-book')).toBeVisible();
  await page.locator('#btn-lists-open').click();
  const csv = pathJoin(mkdtempSync(pathJoin(tmpdir(), 'notfunk-lists-')), 'meine.csv');
  writeFileSync(csv, 'call;name;qth\nOE0QXS;Stabsfeldwebel Sepp;Salzburg\n');
  await page.locator('#callsign-lists-dlg input[type=file]').setInputFiles(csv);
  await expect(page.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#callsign-lists-dlg')).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();      // the dialog gives the focus back, then we type
  const peer = page.locator('#m-peer');
  await peer.fill('stabsfeld');                       // not the own post: the lists answer
  await expect(page.locator('#m-peer-pop')).toContainText('OE0QXS');
  await peer.fill('Stabsfeldwebel');                  // exactly the own post: no guess from the lists
  await expect(page.locator('#m-peer-pop')).not.toContainText('OE0QXS');
});

test('callsign lists: the Stationsrufzeichen of the Einsatz has the same callsign search (new form and edit panel)', async ({ page }) => {
  await page.goto('tools/notfunk/');
  await expect.poll(() => page.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await offlineSettled(page);
  await addOwnList(page);
  await page.getByRole('button', { name: '+ Neuer Einsatz' }).click();
  await page.locator('#new-op.show').waitFor();
  const call = page.locator('#n-call');
  await call.fill('OE0QX');
  await expect(page.locator('#n-call-pop')).toContainText('Rufzeichenlisten');
  await expect(page.locator('#n-call-pop')).toContainText('Bernd Muster');
  await expect(page.locator('#n-call-pop')).toContainText('aus „meine“');
  await page.locator('#n-call-pop .ac-item', { hasText: 'OE0QXB' }).click();
  await expect(call).toHaveValue('OE0QXB');
  await expect(page.locator('#n-call-info')).toContainText('Bernd Muster · Linz (aus „meine“)');
  await page.locator('#n-name').fill('E2E Station');
  await page.locator('#n-prefix').fill('st1');
  await page.locator('#n-operator').fill('oe1ebg');
  await page.getByRole('button', { name: 'Einsatz anlegen' }).click();
  await expect(page.locator('#view-book')).toBeVisible();
  // the edit panel of the open Einsatz has it too
  await page.locator('#op-panel > summary').click();
  const ecall = page.locator('#e-call');
  await ecall.fill('OE0QX');
  await expect(page.locator('#e-call-pop')).toContainText('Rufzeichenlisten');
  await expect(page.locator('#e-call-pop')).toContainText('Anna Privat');
});

// ---------------------------------------------------------------- operator comments (issue #352)

const band = page => page.locator('#book-body tr.comment-row');

// "!" first in a field, then the rest of the text: typed key by key, as an operator does
async function addComment(page, text, category = null) {
  await page.locator('#m-from').pressSequentially(`!${text}`);
  await expect(page.locator('#msg-form')).toHaveClass(/comment-mode/);
  if (category) {
    // the category group; WebKit skips radios with Tab by default
    await page.locator('#m-ccat input').first().focus();
    await page.keyboard.press(String(category));
  }
  await page.keyboard.press('Shift+Enter');
  await expect(band(page).filter({ hasText: text })).toHaveCount(1);
}

test('comment: "!" in Von and Funkstelle, the switch, refusal and Backspace; no number taken', async ({ page }) => {
  await openNewOp(page, 'E2E Kommentar', 'k1');
  await addMessage(page, 'Lichtinsel 3', 'Wasser');
  await expect(page.locator('#form-number')).toHaveText('→ K1-002');
  // "!" in Von: a comment, the rest of the text kept, the focus in the comment
  await page.locator('#m-from').pressSequentially('!Notstrom läuft');
  const form = page.locator('#msg-form');
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-ctext')).toHaveValue('Notstrom läuft');
  await expect(page.locator('#m-ctext')).toBeFocused();
  await expect(page.locator('#m-from')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Kommentar', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#form-title')).toHaveText('Neuer Kommentar');
  await expect(page.locator('#form-number')).toHaveText('ohne Nummer');
  await expect(page.locator('#btn-save')).toHaveText('Kommentar speichern ⇧⏎');
  // a category by its digit (4 = Technik), then save
  // the category group; WebKit skips radios with Tab by default
  await page.locator('#m-ccat input').first().focus();
  await page.keyboard.press('4');
  await expect(page.locator('#m-ccat input[value="Technik"]')).toBeChecked();
  await page.keyboard.press('Shift+Enter');
  await expect(band(page)).toHaveCount(1);
  await expect(band(page)).toContainText('Kommentar');
  await expect(band(page)).toContainText('Technik');
  await expect(band(page)).toContainText('Notstrom läuft');
  // back to a message; the next number is unchanged
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#m-from')).toBeFocused();
  await expect(page.locator('#form-number')).toHaveText('→ K1-002');
  await expect(page.locator('#btn-save')).toHaveText('Speichern als K1-002 ⇧⏎');
  await addMessage(page, 'Lichtinsel 4', 'Strom');
  expect(await numbers(page)).toEqual(['K1-002', 'K1-001']);
  await expect(page.locator('#book-summary')).toContainText('2 Meldungen');
  await expect(page.locator('#book-summary')).not.toContainText('Lücke');
  // the comment is between the two messages, in its place in time
  expect(await page.locator('#book-body tr[data-id]').evaluateAll(rows => rows.map(r => (r.classList.contains('comment-row') ? 'Kommentar' : r.querySelector('td.num a').textContent)))).toEqual(['K1-002', 'Kommentar', 'K1-001']);

  // "!" in Funkstelle; Backspace in the empty comment goes back
  await page.locator('#m-peer').pressSequentially('!');
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-ctext')).toHaveValue('');
  await page.keyboard.press('Backspace');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#m-from')).toBeFocused();

  // refused with other input: nothing hidden, the reason next to the field, the focus stays
  await page.locator('#m-subject').fill('Diesel');
  // the field just above the bottom edge, or on the phone above the sticky
  // save row: the reason below it must still come into view
  await page.locator('#m-from').focus();
  await page.locator('#m-from').evaluate(n => {
    const bar = document.querySelector('#msg-form .form-actions');
    const row = getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0;
    window.scrollBy({ top: n.getBoundingClientRect().bottom - (innerHeight - row - 4), behavior: 'instant' });
  });
  await page.keyboard.type('!');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#m-from')).toHaveValue('');
  await expect(page.locator('#m-from')).toBeFocused();
  const hint = page.locator('.mode-warn[data-for="m-from"]');
  await expect(hint).toHaveText('Für einen Kommentar erst diese Meldung speichern oder verwerfen (Esc).');
  await expect(hint).toBeInViewport();
  // not only in view: nothing covers it (the element at its centre is the hint)
  const onTop = loc => loc.evaluate(n => {
    const r = n.getBoundingClientRect();
    return n.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  expect(await onTop(hint)).toBe(true);
  await expect(page.locator('#m-subject')).toHaveValue('Diesel');
  // in Funkstelle too: its list of stations used before (OE1ABC) opens on
  // focus and would cover the reason, so a refusal closes it
  await page.locator('#m-peer').click();
  await expect(page.locator('#m-peer-pop')).toBeVisible();
  // the field half under the sticky page header: the reason comes out below it
  await page.locator('#m-peer').evaluate(n => window.scrollBy({
    top: n.getBoundingClientRect().bottom - document.querySelector('#site-header').offsetHeight / 2, behavior: 'instant' }));
  await page.keyboard.type('!');
  const peerHint = page.locator('.mode-warn[data-for="m-peer"]');
  await expect(peerHint).toHaveText('Für einen Kommentar erst diese Meldung speichern oder verwerfen (Esc).');
  await expect(hint).toBeEmpty();
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#m-peer')).toBeFocused();
  await page.waitForTimeout(300); // a suggestion pending from the key would reopen the list
  await expect(page.locator('#m-peer-pop')).toBeHidden();
  await expect(peerHint).toBeInViewport();
  expect(await onTop(peerHint)).toBe(true);
  // the switch button: refused too, the reason next to it
  await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#m-mode-warn')).toHaveText('Für einen Kommentar erst diese Meldung speichern oder verwerfen (Esc).');
  await page.locator('#m-subject').fill('');
  // empty form: the button switches; typed comment text refuses the way back
  await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-mode-warn')).toBeHidden();
  await page.keyboard.type('Pause');
  await page.getByRole('button', { name: 'Meldung', exact: true }).click();
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-mode-warn')).toHaveText('Erst den Kommentar speichern oder verwerfen (Esc).');
  await expect(page.locator('#m-ctext')).toHaveValue('Pause');
  // Esc asks, Verwerfen: back to a message
  await page.locator('#m-ctext').press('Escape');
  await page.locator('#btn-discard-yes').click();
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#form-number')).toHaveText('→ K1-003');

  // filter "alle" only; the search finds it; not on the map's list or in the Bezug list
  await page.locator('[data-filter="open"]').click();
  await expect(band(page)).toHaveCount(0);
  await page.locator('[data-filter="all"]').click();
  await expect(band(page)).toHaveCount(1);
  await page.locator('#book-search').fill('notstrom');
  await expect(band(page)).toHaveCount(1);
  await expect(page.locator('#book-body td.num a')).toHaveCount(0);
  await page.locator('#book-search').fill('');
  await expect(page.locator('#book-body td.num a')).toHaveCount(2);
  await page.locator('#m-more > summary').click();
  await page.locator('#m-ref').press('ArrowDown');
  await expect(page.locator('#m-ref-pop .ref-item')).toHaveCount(2);
  await page.keyboard.press('Escape');
});

// Ausgang puts the own post ("Für Stelle") into Von: that default is no
// typed input, so the switch, "!" in Funkstelle and "!" over it all work.
test('comment: on an Ausgang with the own post in Von the switch and "!" work', async ({ page }) => {
  await openNewOp(page, 'E2E Kommentar Ausgang', 'k6');
  const form = page.locator('#msg-form');
  const from = page.locator('#m-from');
  const toOut = async () => {
    await page.locator('label[for="m-dir-out"]').click();
    await expect(from).toHaveValue('Stab');
  };
  await toOut();
  // (a) the button
  await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-ctext')).toHaveValue('');
  await expect(page.locator('#m-mode-warn')).toBeEmpty();
  await page.keyboard.press('Backspace');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(from).toHaveValue('Stab');
  // (b) "!x" in Funkstelle
  await page.locator('#m-peer').pressSequentially('!x');
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-ctext')).toHaveValue('x');
  await page.keyboard.press('Shift+Enter');
  await expect(band(page).filter({ hasText: 'x' })).toHaveCount(1);
  await expect(form).not.toHaveClass(/comment-mode/);
  // (c) "!" typed over the default in Von (the form stays Ausgang after a save)
  await expect(page.locator('#m-dir-out')).toBeChecked();
  await expect(from).toHaveValue('Stab');
  await from.selectText();
  await page.keyboard.type('!Pause');
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-ctext')).toHaveValue('Pause');
  await expect(page.locator('.mode-warn[data-for="m-from"]')).toBeEmpty();
  await page.keyboard.press('Shift+Enter');
  await expect(band(page).filter({ hasText: 'Pause' })).toHaveCount(1);
  await expect(band(page).filter({ hasText: 'Stab' })).toHaveCount(0);
  await expect(page.locator('#form-number')).toHaveText('→ K6-001');
});

// What was chosen for the next message is not part of the comment: a missing
// "Notfall" after it would go out unnoticed.
test('comment: the priority and the other choices for the next message survive it', async ({ page }) => {
  await openNewOp(page, 'E2E Kommentar Wahl', 'k7');
  const form = page.locator('#msg-form');
  const prio = v => page.locator(`#m-prio input[value="${v}"]`);
  const kept = async () => {
    await expect(form).not.toHaveClass(/comment-mode/);
    await expect(prio('emergency')).toBeChecked();
    await expect(form).toHaveClass(/urgent/);
    await expect(page.locator('#m-dir-out')).toBeChecked();
    await expect(page.locator('#m-from')).toHaveValue('Stab');
    await expect(page.locator('#m-type')).toHaveValue('lagemeldung');
    await expect(page.locator('#m-readback')).toBeChecked();
  };
  await page.locator('label[for="m-dir-out"]').click();
  await page.locator('#m-type').selectOption('lagemeldung');
  await page.locator('#m-readback').check();
  await prio('emergency').focus();
  await page.keyboard.press('Space');
  await kept();
  // saved
  await page.locator('#m-peer').pressSequentially('!Strom');
  await page.keyboard.press('Shift+Enter');
  await expect(band(page)).toHaveCount(1);
  await kept();
  // Backspace, also after "!" over the own post
  await page.locator('#m-from').selectText();
  await page.keyboard.type('!');
  await expect(form).toHaveClass(/comment-mode/);
  await page.keyboard.press('Backspace');
  await kept();
  // typed text: Esc asks, Verwerfen
  await page.locator('#m-peer').pressSequentially('!Pause');
  await page.keyboard.press('Escape');
  await expect(page.locator('#discard-bar')).toBeVisible();
  await page.locator('#btn-discard-yes').click();
  await kept();
  // a saved message still resets them (the direction stays)
  await page.locator('#m-type').selectOption('meldung');
  await page.locator('#m-to').fill('Lichtinsel 3');
  await page.locator('#m-peer').fill('OE1ABC');
  await page.locator('#m-subject').fill('Strom');
  await page.locator('#m-text').fill('Strom aus.');
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-body')).toContainText('Strom aus.');
  await expect(prio('routine')).toBeChecked();
  await expect(page.locator('#m-readback')).not.toBeChecked();
});

test('comment: Esc in an empty comment goes back without a question, also on an Ausgang', async ({ page }) => {
  await openNewOp(page, 'E2E Kommentar Esc', 'k8');
  const form = page.locator('#msg-form');
  await page.locator('label[for="m-dir-out"]').click();
  await expect(page.locator('#m-from')).toHaveValue('Stab');
  await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
  // a refused save: the empty message is not checked for it
  await page.keyboard.press('Shift+Enter');
  await expect(page.locator('#m-ctext-err')).not.toBeEmpty();
  await page.locator('#m-ctext').press('Escape');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#discard-bar')).toBeHidden();
  await expect(page.locator('#m-from')).toBeFocused();
  await expect(page.locator('#m-from')).toHaveValue('Stab');
  await expect(page.locator('#m-dir-out')).toBeChecked();
  await expect(page.locator('#m-subject')).not.toHaveAttribute('aria-invalid', 'true');
  // a category alone is input: Esc asks
  await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
  await page.locator('#m-ccat input').first().focus();
  await page.keyboard.press('4');
  await page.keyboard.press('Escape');
  await expect(page.locator('#discard-bar')).toBeVisible();
  await expect(form).toHaveClass(/comment-mode/);
});

test('comment: edit keeps a version, delete and restore, a draft after a reload', async ({ page }) => {
  await openNewOp(page, 'E2E Kommentar 2', 'k2');
  await addComment(page, 'Pause');
  // open it from its row, edit
  await band(page).locator('a.entry-link').click();
  await expect(page.locator('#msg-title')).toHaveText('Kommentar');
  await expect(page.locator('#msg-detail')).toContainText('ohne Nummer');
  await expect(page.locator('#msg-detail')).not.toContainText('Antwort erfassen');
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.locator('#form-title')).toHaveText('Kommentar bearbeiten');
  await expect(page.locator('#m-ctext')).toHaveValue('Pause');
  await expect(page.locator('#m-ctext')).toBeFocused();
  // a saved entry keeps its kind
  await page.getByRole('button', { name: 'Meldung', exact: true }).click();
  await expect(page.locator('#m-mode-warn')).toHaveText('Ein gespeicherter Eintrag bleibt, was er ist (Meldung oder Kommentar).');
  await page.locator('#m-ctext').fill('Pause bis 15:00');
  await page.locator('#btn-save').click();
  await expect(page.locator('#book-status')).toContainText('geändert (vorige Fassung gespeichert)');
  await expect(band(page)).toContainText('Pause bis 15:00');
  await expect(page.locator('#form-number')).toHaveText('→ K2-001');
  await band(page).locator('a.entry-link').click();
  await page.locator('#msg-detail summary', { hasText: 'geändert, vorher' }).click();
  await expect(page.locator('#msg-detail details')).toContainText('Pause');
  // delete: into the trash, restored from there
  page.once('dialog', d => d.accept());
  await page.getByRole('button', { name: 'Löschen' }).click();
  await expect(page.locator('#msg-detail')).toContainText('gelöscht');
  await page.getByRole('button', { name: '← Meldebuch' }).click();
  await expect(band(page)).toHaveCount(0);
  await page.locator('#trash-panel > summary').click();
  await expect(page.locator('#trash-list')).toContainText('Kommentar');
  await page.locator('#trash-list').getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(band(page)).toContainText('Pause bis 15:00');
  await expect(page.locator('#trash-panel')).toBeHidden();
  // a comment being typed comes back after a reload
  await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
  await page.keyboard.type('Funkstille');
  await expect(page.locator('#draft-status')).toContainText('Entwurf gesichert');
  await page.reload();
  await expect(page.locator('#view-book')).toBeVisible();
  await expect(page.locator('#msg-form')).toHaveClass(/comment-mode/);
  await expect(page.locator('#m-ctext')).toHaveValue('Funkstille');
  await expect(page.locator('#form-number')).toHaveText('ohne Nummer');
});

test('two tabs: a comment changed in the other tab is not overwritten', async ({ page, context }) => {
  await openNewOp(page, 'E2E Kommentar Tabs', 'k3');
  await addComment(page, 'Pause');
  await band(page).locator('a.entry-link').click();
  const detailUrl = page.url();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.locator('#m-ctext').fill('Pause A');
  const b = await context.newPage();
  await b.goto(detailUrl);
  await expect.poll(() => b.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await b.getByRole('button', { name: 'Bearbeiten' }).click();
  await b.locator('#m-ctext').fill('Pause B');
  await b.locator('#btn-save').click();
  await expect(b.locator('#book-body tr.comment-row')).toContainText('Pause B');
  await expect(band(page)).toContainText('Pause B');
  await page.locator('#btn-save').click();
  await expect(page.locator('#banner')).toContainText('NICHT GESPEICHERT');
  await expect(page.locator('#m-ctext')).toHaveValue('Pause A');
  await expect(band(page)).toContainText('Pause B');
  await b.close();
});

test('comment: CSV only with the box, printed book, backup version 2 restored in a fresh profile', async ({ page, browser, baseURL }) => {
  await openNewOp(page, 'E2E Kommentar Export', 'k4');
  await addMessage(page, 'Lichtinsel 3', 'Wasser');
  await addComment(page, 'Notstrom läuft', 4);
  await expect(page.locator('#st-backup')).toHaveText('Noch keine Sicherung · 1 Meldung · 1 Kommentar');
  const csvOf = async () => {
    const dl = page.waitForEvent('download');
    await page.locator('#btn-csv').click();
    return downloadText(await dl);
  };
  expect(await csvOf()).not.toContain('Notstrom läuft');
  await expect(page.locator('#csv-comments')).not.toBeChecked();
  await page.locator('#csv-comments').check();
  const csv = await csvOf();
  expect(csv).toContain(';Technik;Notstrom läuft;Kommentar;');
  // the printed book has the band (the app hands the comments to the print)
  await capturePdfs(page);
  await page.locator('#btn-print-book').click();
  await page.locator('#print-range.show').waitFor();
  await page.getByRole('button', { name: 'Meldebuch als PDF' }).click();
  const book = pdfTexts((await lastPdf(page)).text);
  expect(book).toContain('KOMMENTAR');
  expect(book.join(' ')).toContain('Notstrom läuft');
  // the backup: version 2 with the comment
  const dl = page.waitForEvent('download');
  await page.locator('#btn-backup').click();
  const text = await downloadText(await dl);
  const backup = JSON.parse(text);
  expect(backup.version).toBe(2);
  expect(backup.messages.filter(m => m.kind === 'comment').map(m => m.text)).toEqual(['Notstrom läuft']);
  await expect(page.locator('#st-backup')).toContainText('nichts ungesichert');
  await addComment(page, 'Pause');
  await expect(page.locator('#st-backup')).toContainText(' · 1 Kommentar ungesichert');
  // a fresh profile: restored, the band shown, the next number unchanged
  const ctx = await browser.newContext({ baseURL });
  const p2 = await ctx.newPage();
  await p2.goto('tools/notfunk/');
  await expect.poll(() => p2.evaluate(() => globalThis.NOTFUNK_READY === true)).toBe(true);
  await p2.locator('#import-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(p2.locator('#import-msg')).toContainText('1 Meldungen neu, 0 aktualisiert · 1 Kommentare neu, 0 aktualisiert');
  await p2.locator('#op-list').getByText('E2E Kommentar Export').first().click();
  await expect(p2.locator('#book-body tr.comment-row')).toContainText('Notstrom läuft');
  await expect(p2.locator('#form-number')).toHaveText('→ K4-002');
  await ctx.close();
});

for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`comment: axe-core WCAG 2.2 A/AA on the form, the book, the comment and the trash, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await openNewOp(page, 'E2E Kommentar axe', 'k5');
    await addMessage(page, 'Lichtinsel 3', 'Wasser');
    await addComment(page, 'Notstrom läuft', 4);
    await addComment(page, 'Pause');
    const axe = () => page.evaluate(async () => {
      await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
      // On the phone the page header and the save row are sticky: target-size
      // counts what is under them at this scroll position as covered, though
      // the user scrolls it free. Measure without them, then put them back.
      const sticky = [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'sticky');
      for (const e of sticky) e.style.setProperty('position', 'static', 'important');
      const r = await globalThis.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      for (const e of sticky) e.style.removeProperty('position');
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    // the form in comment mode with a refusal shown, the book with the bands
    await page.getByRole('button', { name: 'Kommentar', exact: true }).click();
    await page.keyboard.type('Funkstille');
    await page.getByRole('button', { name: 'Meldung', exact: true }).click();
    await expect(page.locator('#m-mode-warn')).not.toBeEmpty();
    expect(await axe()).toEqual([]);
    // a deleted comment: its view, then the trash
    await band(page).filter({ hasText: 'Pause' }).locator('a.entry-link').click();
    page.once('dialog', d => d.accept());
    await page.getByRole('button', { name: 'Löschen' }).click();
    await expect(page.locator('#msg-detail')).toContainText('gelöscht');
    expect(await axe()).toEqual([]);
    await page.getByRole('button', { name: '← Meldebuch' }).click();
    await page.locator('#trash-panel > summary').click();
    await expect(page.locator('#trash-list')).toContainText('Kommentar');
    expect(await axe()).toEqual([]);
  });
}
