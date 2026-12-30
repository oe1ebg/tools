// ADIF editor (/tools/adif/): a file loads into the table, the .adi export passes
// the strict ADIF 3.1.7 reader, CSV export downloads.
import { fileURLToPath } from 'node:url';
import { test, expect, downloadText } from './fixtures.mjs';
import { readADI } from '../adif-spec.mjs';
import { validateAdif } from '../../tools/shared/js/adif-validate.js';
import { parseADIFAuto } from '../../tools/shared/js/adif.js';
import { serializeADIF } from '../../tools/adif/js/export.js';
import { ADIF_CORE_COLUMNS } from '../../tools/adif/js/columns.js';
import { readFileSync } from 'node:fs';

// The editor follows the browser's language (de-AT here: German); these
// tests read the English texts (adif-i18n.spec.mjs covers German).
test.beforeEach(({ page }) => page.addInitScript(() => { try { localStorage.setItem('oe1ebg-adif-lang', 'en'); } catch { /* blocked */ } }));

const SAMPLE = fileURLToPath(new URL('fixtures/sample.adi', import.meta.url));

async function loadSample(page) {
  await page.goto('tools/adif/');
  await expect(page).toHaveTitle('ADIF Editor');
  await expect(page.locator('#btn-export')).toBeDisabled();
  await page.locator('#file-input').setInputFiles(SAMPLE);
  await expect(page.locator('#drop table')).toBeVisible();
  await expect(page.locator('#stats')).toContainText('3 QSOs');
}

test('loads an .adi file and exports it again', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  const body = page.locator('#drop table tbody');
  for (const call of ['OE1ABC', 'OE3XYZ', 'DL1AA']) await expect(body).toContainText(call);
  await expect(page.locator('#file-info')).toContainText('sample.adi: ADIF 3.1.7');

  await expect(page.locator('#btn-export')).toBeEnabled();
  const adiDownload = page.waitForEvent('download');
  await page.locator('#btn-export').click();
  const adi = await adiDownload;
  expect(adi.suggestedFilename()).toBe('sample.adi'); // named after the loaded file
  const { records } = readADI(await downloadText(adi));
  expect(records.map(r => r.CALL)).toEqual(['OE1ABC', 'OE3XYZ', 'DL1AA']);
  expect(records[2].MY_SOTA_REF).toBe('OE/WI-001');

  const csvDownload = page.waitForEvent('download');
  await page.locator('#btn-export-csv').click();
  const csv = await downloadText(await csvDownload);
  expect(csv.split(/\r?\n/)[0]).toContain('CALL');
  expect(csv).toContain('OE3XYZ');
});

test('compliance panel names the spec, the cross-check tools and this build', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  const panel = page.locator('#compliance');
  await panel.locator('summary').click();
  await expect(panel).toContainText('ADIF 3.1.8');
  await expect(panel.getByRole('link', { name: 'adifmt' })).toHaveAttribute('rel', 'noopener');
  await expect(panel.getByRole('link', { name: 'adif-checker' })).toBeVisible();
  // build-info.js (scripts/build_adif.py): a commit link, unless built outside git
  const commit = await page.evaluate(() => globalThis.ADIF_BUILD?.commit);
  expect(commit).toBeTruthy();
  if (commit === 'dev') await expect(panel).toContainText('Development build');
  else await expect(panel.getByRole('link', { name: 'checks for this commit' })).toHaveAttribute('href', /\/commit\/[0-9a-f]+\/checks$/);
});

// The official ADIF test QSOs: 6202 QSOs × 180 fields. The table body is
// virtualized (tools/adif/js/table.js): only the rows around the visible
// part exist; an edit at the end of the log survives scrolling away and
// back and lands in the export.
const OFFICIAL = fileURLToPath(new URL('../fixtures/adif-spec/test-qsos.adi', import.meta.url));

test('a large log loads fast, scrolls and exports edits', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('tools/adif/');
  const start = Date.now();
  await page.locator('#file-input').setInputFiles(OFFICIAL);
  await expect(page.locator('#stats')).toContainText('6,202 QSOs', { timeout: 30_000 });
  await expect(page.locator('#validation-summary')).toContainText('ADIF valid');
  // generous: ~0.15 s in desktop Chromium, 4.4 s before the virtual table
  expect(Date.now() - start).toBeLessThan(20_000);
  const rows = page.locator('#drop tbody tr[data-ri]');
  expect(await rows.count()).toBeGreaterThan(5);
  expect(await rows.count()).toBeLessThan(400);

  await page.locator('#drop').evaluate(d => { d.scrollTop = d.scrollHeight; });
  const lastCall = page.locator('#drop tbody tr[data-ri="6201"] td[data-col="CALL"]');
  await expect(lastCall).toBeVisible();
  expect(await rows.count()).toBeLessThan(400);
  await lastCall.click();
  await lastCall.fill('OE1ZZZ');
  await lastCall.press('Enter'); // last row: takes the value
  await expect(page.locator('#validation-summary')).toContainText('current log');

  await page.locator('#drop').evaluate(d => { d.scrollTop = 0; });
  await expect(page.locator('#drop tbody tr[data-ri="0"]')).toBeVisible();
  await expect(lastCall).toHaveCount(0); // scrolled out of the DOM
  await page.locator('#drop').evaluate(d => { d.scrollTop = d.scrollHeight; });
  await expect(lastCall).toHaveText('OE1ZZZ');

  const adiDownload = page.waitForEvent('download');
  await page.locator('#btn-export').click();
  // (the strict reader of adif-spec.mjs rejects the official file's
  // application-defined fields without a type indicator; see the README's
  // known gaps)
  const check = validateAdif(await downloadText(await adiDownload), { today: '20991231' });
  expect(check.errors).toBe(0);
  expect(check.records).toHaveLength(6202);
  expect(check.records[6201].fields.CALL).toBe('OE1ZZZ');
});

// Search & filter: only the table's view changes, exports keep every QSO.
const INVALID_DATE = fileURLToPath(new URL('../fixtures/adif/invalid-date.adi', import.meta.url));
// rendered rows (the log is small enough for the virtual window to hold all)
const shownRows = page => page.locator('#drop table tbody tr[data-ri]');

test('search finds a callsign, clearing shows all again', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await expect(page.locator('#filter-bar')).toBeVisible();
  await expect(page.locator('#flt-file-wrap')).toBeHidden(); // one file only
  await page.locator('#flt-text').fill('oe3');
  await expect(shownRows(page)).toHaveCount(1);
  await expect(shownRows(page)).toContainText('OE3XYZ');
  await expect(page.locator('#flt-count')).toHaveText('1 of 3 QSOs shown');
  await expect(page.locator('#flt-note')).toBeVisible();
  await page.locator('#flt-text-field').selectOption('MODE');
  await expect(shownRows(page)).toHaveCount(0);
  await page.locator('#flt-clear').click();
  await expect(shownRows(page)).toHaveCount(3);
  await expect(page.locator('#flt-count')).toHaveText('');
  await expect(page.locator('#flt-note')).toBeHidden();
});

test('an edited QSO stays shown until the filter changes', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await page.locator('#flt-text').fill('oe3');
  await expect(page.locator('#flt-count')).toHaveText('1 of 3 QSOs shown');
  const call = page.locator('#drop tbody tr[data-ri="1"] td[data-col="CALL"]');
  await call.click();
  await call.fill('DL9ZZ');
  await call.press('Enter');
  await expect(call).toHaveText('DL9ZZ');
  await expect(page.locator('#validation-summary')).toContainText('current log'); // re-checked
  await expect(shownRows(page)).toHaveCount(1);
  // a new filter drops it: "oe" now matches OE1ABC and DL1AA (MY_SOTA_REF OE/WI-001)
  await page.locator('#flt-text').fill('oe');
  await expect(page.locator('#flt-count')).toHaveText('2 of 3 QSOs shown');
  await expect(call).toHaveCount(0);
});

test('status and file filters; the issue list reveals a hidden QSO', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await page.locator('#file-input').setInputFiles(INVALID_DATE);
  await expect(page.locator('#stats')).toContainText('4 QSOs');
  await expect(page.locator('#flt-file-wrap')).toBeVisible();

  await page.locator('#flt-status').selectOption('errors');
  await expect(shownRows(page)).toHaveCount(1);
  await expect(shownRows(page)).toContainText('2026-02-30'); // QSO_DATE 20260230, shown as ISO
  await expect(page.locator('#flt-count')).toHaveText('1 of 4 QSOs shown');

  await page.locator('#flt-status').selectOption('any');
  await page.locator('#flt-file').selectOption('sample.adi');
  await expect(shownRows(page)).toHaveCount(3);

  // the issue's "row 4" clears the file filter that hides it and goes there
  await page.locator('#btn-issues').click();
  await page.getByRole('button', { name: 'show row 4 in the table' }).click();
  await expect(page.locator('#flt-file')).toHaveValue('');
  await expect(shownRows(page)).toHaveCount(4);
  await expect(page.locator('#drop tbody tr[data-ri="3"] td:focus')).toHaveCount(1);
});

test('field condition: counter, and the export still has every QSO', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await page.locator('#flt-add-cond').click();
  await page.getByLabel('condition 1 field').fill('MODE');
  await page.getByLabel('condition 1 operator').selectOption('eq');
  await page.getByLabel('condition 1 value').fill('fm');
  await expect(page.locator('#flt-count')).toHaveText('1 of 3 QSOs shown');
  await expect(shownRows(page)).toContainText('OE1ABC');
  await page.getByLabel('condition 1 operator').selectOption('notempty');
  await expect(page.locator('#flt-count')).toHaveText('3 of 3 QSOs shown');
  await page.getByLabel('condition 1 field').fill('MY_SOTA_REF');
  await expect(page.locator('#flt-count')).toHaveText('1 of 3 QSOs shown');

  const adiDownload = page.waitForEvent('download');
  await page.locator('#btn-export').click();
  const { records } = readADI(await downloadText(await adiDownload));
  expect(records.map(r => r.CALL)).toEqual(['OE1ABC', 'OE3XYZ', 'DL1AA']);
});

test('filters the large official log; the export keeps all 6202 QSOs', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(OFFICIAL);
  await expect(page.locator('#stats')).toContainText('6,202 QSOs', { timeout: 30_000 });
  const count = page.locator('#flt-count');
  await page.locator('#flt-add-cond').click();
  await page.getByLabel('condition 1 field').fill('MODE');
  await page.getByLabel('condition 1 operator').selectOption('eq');
  await page.getByLabel('condition 1 value').fill('CW');
  await expect(count).toHaveText('154 of 6202 QSOs shown'); // <MODE:2>CW in the file
  // MODE cells are selects (the stored value selected)
  const modes = await page.locator('#drop tbody tr[data-ri] td[data-col="MODE"] select').evaluateAll(sels => sels.map(s => s.value));
  expect(modes.length).toBeGreaterThan(0);
  expect(modes.every(m => m === 'CW')).toBe(true);
  // a search on top of it
  await page.locator('#flt-text').fill('zzzz-no-such-value');
  await expect(count).toHaveText('0 of 6202 QSOs shown');
  await expect(shownRows(page)).toHaveCount(0);

  const adiDownload = page.waitForEvent('download');
  await page.locator('#btn-export').click();
  const check = validateAdif(await downloadText(await adiDownload), { today: '20991231' });
  expect(check.records).toHaveLength(6202);
});

/* ---------- big imports: progress, cancel, limits, re-check (issue #15) ---------- */

// n QSOs of 180 fields made from the official test QSOs (as scripts/bench_ui.mjs does)
function bigAdi(n) {
  const base = parseADIFAuto(readFileSync(OFFICIAL, 'utf8'), [], 'test-qsos.adi', {});
  const recs = [];
  for (let i = 0; recs.length < n; i++) {
    const r = { ...base[i % base.length] };
    if (r.CALL) r.CALL = `${r.CALL}${i % 10}`.slice(0, 13);
    recs.push(r);
  }
  const cols = [...new Set(recs.flatMap(r => Object.keys(r)))];
  return { name: 'big.adi', mimeType: 'application/octet-stream', buffer: Buffer.from(serializeADIF(recs, cols, '2026-01-01T00:00:00Z')) };
}

test('a big import shows its progress and finishes', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('tools/adif/');
  // what the progress line said, in order
  await page.evaluate(() => {
    window.__seen = [];
    new MutationObserver(() => window.__seen.push(document.querySelector('#import-text').textContent))
      .observe(document.querySelector('#import-text'), { childList: true, characterData: true, subtree: true });
  });
  await page.locator('#file-input').setInputFiles(bigAdi(30000));
  const progress = page.locator('#import-progress');
  await expect(progress).toBeVisible();
  await expect(page.locator('#import-bar')).toHaveAttribute('max', '100');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused(); // keyboard users can cancel at once
  await expect(page.locator('#stats')).toContainText('30,000 QSOs', { timeout: 120_000 });
  await expect(progress).toBeHidden();
  await expect(page.locator('#btn-open')).toBeEnabled();
  const seen = await page.evaluate(() => window.__seen);
  expect(seen.some(t => /Reading big\.adi: [\d,]+ QSOs read \(\d+ %\)/.test(t))).toBe(true);
  expect(seen.some(t => /Checking big\.adi: [\d,]+ of 30,000 QSOs \(\d+ %\)/.test(t))).toBe(true);
  await expect(page.locator('#validation-summary')).toContainText('ADIF');
});

test('cancelling a big import leaves the loaded log as it was', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(180_000);
  await loadSample(page);
  // the user presses Cancel once the import has read something: done in the
  // page at that moment, so the test does not race the import's speed
  await page.evaluate(() => {
    const line = document.querySelector('#import-text');
    new MutationObserver(() => {
      if (/QSOs read/.test(line.textContent)) document.querySelector('#btn-cancel-import').click();
    }).observe(line, { childList: true, characterData: true, subtree: true });
  });
  await page.locator('#file-input').setInputFiles(bigAdi(100000));
  await expect(page.locator('#import-progress')).toBeHidden({ timeout: 30_000 });
  await expect(page.locator('#warnings')).toContainText('Import cancelled. The log is unchanged.');
  await expect(page.locator('#stats')).toContainText(/Whole log: 3 QSOs/);
  await expect(page.locator('#file-info')).toHaveText('sample.adi: ADIF 3.1.7');
  await expect(page.locator('#drop tbody')).toContainText('OE3XYZ');
  await expect(page.locator('#btn-open')).toBeEnabled();
  // the editor still works: the same big file can be added again afterwards
  await expect(page.locator('#validation-summary')).toContainText('ADIF');
});

test('Escape cancels a running import', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(180_000);
  await loadSample(page);
  await page.locator('#file-input').setInputFiles(bigAdi(200000));
  await expect(page.locator('#import-progress')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#import-progress')).toBeHidden({ timeout: 30_000 });
  await expect(page.locator('#stats')).toContainText(/Whole log: 3 QSOs/);
});

test('a file over a limit is refused with a message and the log stays', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  const huge = `<CALL:5>OE1AB <NOTES:150000>${'x'.repeat(150000)} <EOR>\n`;
  await page.locator('#file-input').setInputFiles({ name: 'huge-value.adi', mimeType: 'text/plain', buffer: Buffer.from(huge) });
  await expect(page.locator('#warnings')).toContainText('huge-value.adi: not loaded, NOTES in QSO 1 has 150,000 characters, the editor takes values up to 100,000.');
  await expect(page.locator('#warnings')).toContainText('The log is unchanged');
  await expect(page.locator('#stats')).toContainText(/Whole log: 3 QSOs/);
  await expect(page.locator('#import-progress')).toBeHidden();
});

test('an edit during a re-check supersedes it; the result is the check of the current log', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(bigAdi(30000));
  await expect(page.locator('#stats')).toContainText('30,000 QSOs', { timeout: 120_000 });
  await expect(page.locator('#validation-summary')).toContainText('ADIF');
  // a text cell (BAND is a select)
  const time = page.locator('#drop tbody tr[data-ri="0"] td[data-col="TIME_ON"]');
  const box = page.locator('#validation');
  // 1st edit: an invalid time; its re-check starts after the debounce
  await time.click();
  await time.fill('zz');
  await time.press('Enter');
  await expect(box).toHaveClass(/is-checking/);
  await page.waitForTimeout(400); // the check is running now (30000 QSOs take longer than that)
  // 2nd edit, during the check: the value is taken at once, and the editor answers
  const time0 = page.locator('#drop tbody tr[data-ri="0"] td[data-col="TIME_ON"]');
  await time0.click();
  await time0.fill('1200');
  await time0.press('Enter');
  await expect(box).toHaveClass(/is-checking/);
  await expect(box).not.toHaveClass(/is-checking/, { timeout: 120_000 });
  // the finished check is the one of the log with "1200": nothing is flagged in that cell
  await expect(time0).not.toHaveClass(/cell-error/);
  await expect(page.locator('#validation-summary')).toContainText('current log');
});

test('column headers of short fields keep their sort and remove buttons visible and apart', { tag: '@adif' }, async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(OFFICIAL);
  await expect(page.locator('#stats')).toContainText('6,202 QSOs', { timeout: 30_000 });
  // every header: name button and x button inside the cell, not overlapping each other
  const bad = await page.locator('#drop thead th[data-col]').evaluateAll(ths => ths.flatMap(th => {
    const th0 = th.getBoundingClientRect(), s = th.querySelector('.sortcol').getBoundingClientRect(), r = th.querySelector('.rmcol').getBoundingClientRect();
    const out = [];
    if (s.right > r.left + 1) out.push(`${th.dataset.col}: name overlaps the remove button`);
    if (r.right > th0.right + 1 || s.left < th0.left - 1) out.push(`${th.dataset.col}: buttons stick out of the header`);
    if (r.width < 4 || s.width < 4) out.push(`${th.dataset.col}: a button has no width`);
    return out;
  }));
  expect(bad).toEqual([]);
  const th = page.locator('#drop thead th[data-col="MY_GRIDSQUARE"]');
  await th.locator('.sortcol').click();
  await expect(th).toHaveAttribute('aria-sort', 'ascending');
  await th.locator('.rmcol').focus();
  await expect(th.locator('.rmcol')).toBeFocused();
});

test('adding a file while an edit of the log was already checked re-checks the combined log', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  // hold back the read of the second file until the test lets it go
  await page.evaluate(() => {
    const orig = FileReader.prototype.readAsArrayBuffer;
    window.__held = [];
    FileReader.prototype.readAsArrayBuffer = function (file) {
      if (file.name === 'second.adi') window.__held.push(() => orig.call(this, file));
      else orig.call(this, file);
    };
  });
  const second = '<CALL:5>DL2BB <QSO_DATE:8>20260903 <TIME_ON:4>1000 <BAND:3>20m <MODE:2>CW <EOR>\n';
  await page.locator('#file-input').setInputFiles({ name: 'second.adi', mimeType: 'text/plain', buffer: Buffer.from(second) });
  await expect(page.locator('#import-progress')).toBeVisible();
  // meanwhile: an invalid time in the first QSO, and its check finishes
  const time = page.locator('#drop tbody tr[data-ri="0"] td[data-col="TIME_ON"]');
  await time.click();
  await time.fill('zz');
  await time.press('Enter');
  await expect(time).toHaveClass(/cell-error/);
  await expect(page.locator('#validation')).not.toHaveClass(/is-checking/);
  await page.evaluate(() => window.__held.forEach(f => f()));
  await expect(page.locator('#stats')).toContainText('4 QSOs');
  await expect(page.locator('#validation')).not.toHaveClass(/is-checking/, { timeout: 30_000 });
  // the error of the edit is still there, in the check of the combined log
  await expect(time).toHaveClass(/cell-error/);
  await expect(page.locator('#validation-summary')).toContainText('current log');
});

test('statistics update after callsign edits, deletion and actual-view filtering', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  const overview = page.locator('#stats');
  await expect(overview).toContainText('Whole log:');
  await expect(overview).toContainText('3 reported callsigns');
  await page.locator('#log-statistics summary').click();
  await expect(page.locator('#statistics-body')).toContainText('Whole log: 3 QSOs');
  await page.locator('#flt-text').fill('OE1ABC');
  await expect(page.locator('#flt-count')).toContainText('1 of 3');
  await page.locator('#statistics-scope').selectOption('shown');
  await expect(page.locator('#statistics-body')).toContainText('Shown QSOs: 1 QSOs');
  const cell = page.locator('td[data-col="CALL"]').first();
  await cell.fill('OE1ABC/P');
  await cell.press('Tab');
  await expect(page.locator('#statistics-body')).toContainText('Shown QSOs: 1 QSOs');
  await page.locator('#flt-clear').click();
  await expect(page.locator('#statistics-body')).toContainText('Shown QSOs: 3 QSOs');
  await page.locator('td[data-col="CALL"]').nth(1).fill('OE1ABC/P');
  await page.locator('td[data-col="CALL"]').nth(1).press('Tab');
  await expect(overview).toContainText('2 reported callsigns');
});

test('official overview stays bounded and statistics controls support keyboard use', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(OFFICIAL);
  await expect(page.locator('#stats')).toContainText('33 bands');
  await expect(page.locator('#stats')).toContainText('49 modes');
  expect((await page.locator('#stats').textContent()).length).toBeLessThan(230);
  const summary = page.locator('#log-statistics summary');
  await summary.focus(); await summary.press('Enter');
  await expect(page.locator('#statistics-scope')).toBeVisible();
  await expect(page.locator('#statistics-body')).toContainText('340 DXCC entities');
});

/* ---------- enumeration cells, suggestions, new and clear ---------- */

// An .adi file from records ({FIELD: value}), with optional header fields.
function adiFile(name, recs, header = '') {
  const f = (k, v) => `<${k}:${v.length}>${v} `;
  const text = `${header}<ADIF_VER:5>3.1.8 <EOH>\n` + recs.map(r => Object.entries(r).map(([k, v]) => f(k, v)).join('') + '<EOR>\n').join('');
  return { name, mimeType: 'application/octet-stream', buffer: Buffer.from(text) };
}

const cell = (page, ri, col) => page.locator(`#drop tbody tr[data-ri="${ri}"] td[data-col="${col}"]`);
// the export without its CREATED_TIMESTAMP (the only part that changes by
// itself); read back with the tolerant parser (these logs are not all valid).
// An invalid log is exported only after its errors are approved (export-ui.js).
async function exportAdi(page, { invalid = false } = {}) {
  const download = page.waitForEvent('download');
  await page.locator('#btn-export').click();
  if (invalid) await page.locator('#export-decisions').getByRole('button', { name: 'Export with reported validation errors', exact: true }).click();
  return (await downloadText(await download)).replace(/<CREATED_TIMESTAMP:15>\d{8} \d{6}/, '');
}
// Would leaving the page ask? (the beforeunload handler cancels the event)
const asksBeforeLeaving = page => page.evaluate(() => {
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
});

test('enumeration cells are selects: Enter commits and moves down, Esc restores, Tab goes on', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  const band0 = cell(page, 0, 'BAND').locator('select');
  await expect(band0).toHaveAttribute('aria-label', 'BAND, row 1');
  await expect(band0).toHaveValue('2m');
  await band0.focus();
  await band0.selectOption('40m');
  await band0.press('Enter');
  const band1 = cell(page, 1, 'BAND').locator('select');
  await expect(band1).toBeFocused();
  await expect(page.locator('#validation-summary')).toContainText('current log');
  // Esc: the value from before
  await band1.selectOption('80m');
  await band1.press('Escape');
  await expect(band1).toHaveValue('40m');
  await expect(band1).not.toBeFocused();
  // the empty option removes the field
  const mode2 = cell(page, 2, 'MODE').locator('select');
  await mode2.focus();
  await mode2.selectOption('');
  await mode2.press('Enter'); // last row: takes the value
  // Tab at the end of a row (a select there) goes on to the next row
  for (const col of ['MY_SOTA_REF', 'RST_RCVD', 'RST_SENT']) {
    await page.getByRole('button', { name: `remove column ${col}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(page.locator('#confirm-dlg')).toBeHidden();
  }
  const lastMode = cell(page, 0, 'MODE').locator('select');
  await lastMode.focus();
  await lastMode.press('Tab');
  await expect(cell(page, 1, 'CALL')).toBeFocused();
  const records = parseADIFAuto(await exportAdi(page), [], 'export.adi', {});
  expect(records.map(r => r.BAND)).toEqual(['40m', '40m', '20m']);
  expect(records[2].MODE).toBeUndefined();
});

test('a select changed and exported while it still has the focus is exported with its new value', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  const band0 = cell(page, 0, 'BAND').locator('select');
  await band0.focus();
  await band0.selectOption('40m');
  // no Enter, no blur: the export takes the focused cell's value (in WebKit
  // clicking the button leaves the focus on the select)
  const records = parseADIFAuto(await exportAdi(page), [], 'export.adi', {});
  expect(records[0].BAND).toBe('40m');
});

test('stored values are kept as they are: marked options, no edit by tabbing, identical export',{ tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('odd.adi', [
    { CALL: 'OE1ABC', QSO_DATE: '20260901', TIME_ON: '1200', MODE: 'PSK31', BAND: '20M', QSL_RCVD: 'V', DXCC: '001', MYCLASS: 'Gamma', REGION: 'KO' },
    { CALL: 'OE3XYZ', QSO_DATE: '20260901', TIME_ON: '1300', MODE: 'zz', BAND: '40m', QSL_RCVD: 'Y', DXCC: '291', MYCLASS: 'Al', REGION: 'NONE' },
  ], '<USERDEF1:15:E>MYCLASS,{Al,Be} '));
  await expect(page.locator('#stats')).toContainText('2 QSOs');
  const before = await exportAdi(page, { invalid: true });
  const options = async (ri, col) => {
    const sel = cell(page, ri, col).locator('select');
    await sel.focus(); // fills the list
    return sel.evaluate(s => ({ value: s.value, options: [...s.options].map(o => [o.value, o.text]) }));
  };
  const has = (o, value, text) => expect(o.options).toContainEqual([value, text]);
  let o = await options(0, 'MODE');
  expect(o.value).toBe('PSK31');
  has(o, 'PSK31', 'PSK31 (import-only)');
  expect(o.options.some(([v]) => v === 'PSK')).toBe(true);
  expect(o.options[0]).toEqual(['', '']);
  o = await options(0, 'BAND');
  expect(o.value).toBe('20M');
  has(o, '20M', '20M');
  expect(o.options.some(([v]) => v === '20m')).toBe(false); // its own spelling, once
  o = await options(0, 'QSL_RCVD');
  has(o, 'V', 'V (import-only)');
  o = await options(0, 'DXCC');
  expect(o.value).toBe('001');
  has(o, '001', '001 – CANADA');
  o = await options(0, 'MYCLASS');
  has(o, 'Gamma', 'Gamma (not declared in USERDEF)');
  has(o, 'Be', 'Be');
  o = await options(0, 'REGION');
  expect(o.options.filter(([v]) => v === 'KO')).toHaveLength(1);
  o = await options(1, 'MODE');
  has(o, 'zz', 'zz (not in ADIF 3.1.8)');
  o = await options(1, 'DXCC');
  has(o, '291', '291 – UNITED STATES OF AMERICA');
  // through every cell with the keyboard
  await cell(page, 0, 'CALL').click();
  const cells = await page.locator('#drop tbody td[data-col]').count();
  for (let i = 1; i < cells; i++) await page.keyboard.press('Tab');
  await expect(cell(page, 1, 'REGION').locator('select')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#validation-summary')).not.toContainText('current log'); // nothing was edited
  expect(await asksBeforeLeaving(page)).toBe(false);
  expect(await exportAdi(page, { invalid: true })).toBe(before);
});

test('STATE is a select only where the DXCC has a list; unlisted values stay', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('states.adi', [
    { CALL: 'W1AW', DXCC: '291', STATE: 'ZZ' },
    { CALL: 'YA1A', DXCC: '3', STATE: 'XY' },
    { CALL: 'K1ABC', STATE: 'CA' },
  ]));
  await expect(page.locator('#stats')).toContainText('3 QSOs');
  const state = ri => cell(page, ri, 'STATE');
  const heights = () => page.locator('#drop tbody tr[data-ri]').evaluateAll(trs => trs.map(tr => tr.getBoundingClientRect().height));
  await expect(state(0).locator('select')).toHaveValue('ZZ');
  await expect(state(0).locator('select option:checked')).toHaveText('ZZ (not listed for DXCC=291)');
  await expect(state(1)).toHaveAttribute('contenteditable', /.+/);
  await expect(state(1)).toHaveText('XY');
  await expect(state(2)).toHaveText('CA');
  let h = await heights();
  expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.5);
  // DXCC set: the STATE cell gets the entity's list, the value stays
  const dxcc2 = cell(page, 2, 'DXCC').locator('select');
  await dxcc2.focus();
  await dxcc2.selectOption('291');
  await dxcc2.press('Enter');
  await expect(state(2).locator('select')).toHaveValue('CA');
  // ... also when Tab goes straight on into that cell
  const dxcc1 = cell(page, 1, 'DXCC').locator('select');
  await dxcc1.focus();
  await dxcc1.selectOption('291');
  await dxcc1.press('Tab');
  await expect(state(1).locator('select')).toBeFocused();
  await expect(state(1).locator('select')).toHaveValue('XY');
  await expect(state(1).locator('select option:checked')).toHaveText('XY (not listed for DXCC=291)');
  // DXCC cleared: text again
  const dxcc0 = cell(page, 0, 'DXCC').locator('select');
  await dxcc0.focus();
  await dxcc0.selectOption('');
  await dxcc0.press('Enter');
  await expect(state(0)).toHaveText('ZZ');
  await expect(state(0).locator('select')).toHaveCount(0);
  h = await heights();
  expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.5);
  const records = parseADIFAuto(await exportAdi(page, { invalid: true }), [], 'export.adi', {});
  expect(records.map(r => r.STATE)).toEqual(['ZZ', 'XY', 'CA']);
  expect(records.map(r => r.DXCC)).toEqual([undefined, '291', '291']);
});

test('CONTEST_ID and SUBMODE: free text with suggestions', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  for (const name of ['CONTEST_ID', 'SUBMODE']) {
    await page.getByLabel('new field name').fill(name);
    await page.getByRole('button', { name: '+ field' }).click();
  }
  const list = page.getByRole('listbox', { name: 'suggestions' });
  const contest = cell(page, 0, 'CONTEST_ID');
  await contest.click();
  await contest.pressSequentially('ARRL-1');
  await expect(list).toBeVisible();
  await expect(list.getByRole('option')).toHaveText(['ARRL-10', 'ARRL-10-GHZ', 'ARRL-160']);
  await contest.press('ArrowDown');
  await expect(list.getByRole('option', { name: 'ARRL-10', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#cell-suggest-status')).toHaveText('ARRL-10, 1 of 3');
  await contest.press('Enter');
  await expect(contest).toHaveText('ARRL-10');
  await expect(cell(page, 1, 'CONTEST_ID')).toBeFocused();
  await expect(list).toBeHidden();
  // free text stays free text
  await cell(page, 1, 'CONTEST_ID').pressSequentially('MY-OWN-TEST');
  await cell(page, 1, 'CONTEST_ID').press('Enter');
  await expect(cell(page, 1, 'CONTEST_ID')).toHaveText('MY-OWN-TEST');

  // SUBMODE follows the row's MODE
  const mode = cell(page, 0, 'MODE').locator('select');
  await mode.focus();
  await mode.selectOption('SSB');
  await mode.press('Enter');
  const sub = cell(page, 0, 'SUBMODE');
  await sub.click();
  await sub.press('ArrowDown');
  await expect(list.getByRole('option')).toHaveText(['LSB', 'USB']);
  // the first Esc closes the list, the second restores the value
  await sub.press('Escape');
  await expect(list).toBeHidden();
  await expect(sub).toBeFocused();
  await sub.pressSequentially('U');
  await expect(list.getByRole('option')).toHaveText(['USB']);
  await sub.press('Escape');
  await expect(list).toBeHidden();
  await expect(sub).toHaveText('U');
  await sub.press('Escape');
  await expect(sub).toHaveText('');
  await expect(sub).not.toBeFocused();
  // a click on an item takes it, the focus stays in the cell
  await sub.click();
  await sub.press('ArrowDown');
  await list.getByRole('option', { name: 'USB' }).click();
  await expect(sub).toBeFocused();
  await sub.press('Enter');
  const records = parseADIFAuto(await exportAdi(page), [], 'export.adi', {});
  expect(records.map(r => r.CONTEST_ID)).toEqual(['ARRL-10', 'MY-OWN-TEST', undefined]);
  expect(records[0].SUBMODE).toBe('USB');
});

test('new: an empty log at once, after edits only when confirmed; it resets the view', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await expect(page.locator('#btn-clear')).toBeDisabled();
  await page.locator('#btn-new').click();
  await expect(page.locator('#confirm-dlg')).toBeHidden();
  await expect(page.locator('#drop thead th[data-col]')).toHaveText(['CALL', 'QSO_DATE', 'TIME_ON', 'BAND', 'FREQ', 'MODE', 'RST_SENT', 'RST_RCVD'].map(c => new RegExp(`^${c}`)));
  await expect(page.locator('#drop tbody tr[data-ri]')).toHaveCount(1);
  await expect(cell(page, 0, 'CALL')).toBeFocused();
  await expect(page.locator('#filename-input')).toHaveValue('new.adi');
  await expect(page.locator('#btn-clear')).toBeEnabled();

  // a loaded log with edits, a filter, a sort order, warnings, validation, statistics
  await page.locator('#file-input').setInputFiles(SAMPLE);
  await expect(page.locator('#stats')).toContainText('4 QSOs');
  await cell(page, 1, 'CALL').click();
  await cell(page, 1, 'CALL').fill('OE1NEW');
  await cell(page, 1, 'CALL').press('Enter');
  await page.getByLabel('new field name').fill('1BAD');
  await page.getByRole('button', { name: '+ field' }).click();
  await expect(page.locator('#warnings')).toBeVisible();
  await page.locator('#drop thead th[data-col="CALL"] .sortcol').click();
  await page.locator('#flt-text').fill('oe');
  await expect(page.locator('#flt-count')).not.toHaveText('');
  await expect(page.locator('#validation')).toBeVisible();
  await page.locator('#log-statistics summary').click();

  const dlg = page.getByRole('dialog', { name: 'Start a new log?' });
  await page.locator('#btn-new').click();
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dlg.getByRole('button', { name: 'Cancel' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('#btn-new')).toBeFocused();
  await expect(page.locator('#stats')).toContainText('4 QSOs');

  await page.locator('#btn-new').click();
  await dlg.getByRole('button', { name: 'Discard and start new' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('#drop tbody tr[data-ri]')).toHaveCount(1);
  await expect(page.locator('#drop thead th[data-col]')).toHaveCount(8);
  await expect(cell(page, 0, 'CALL')).toBeFocused();
  await expect(page.locator('#flt-text')).toHaveValue('');
  await expect(page.locator('#flt-count')).toHaveText('');
  await expect(page.locator('#drop thead th[aria-sort]')).toHaveCount(0);
  await expect(page.locator('#warnings')).toBeHidden();
  await expect(page.locator('#validation')).toBeHidden();
  await expect(page.locator('#file-info')).toHaveText('');
  await expect(page.locator('#stats')).toContainText('1 QSOs');
  await expect(page.locator('#statistics-body')).toContainText('Whole log: 1 QSOs');
  expect(await asksBeforeLeaving(page)).toBe(false);
});

test('clear: asks every time; Esc and Cancel keep the log, OK empties the editor', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await cell(page, 0, 'CALL').click();
  await cell(page, 0, 'CALL').fill('OE1CLR');
  await cell(page, 0, 'CALL').press('Enter');
  expect(await asksBeforeLeaving(page)).toBe(true);
  const dlg = page.getByRole('dialog', { name: 'Clear the editor?' });
  await page.locator('#btn-clear').click();
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('you did not export');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.locator('#btn-clear')).toBeFocused();
  await page.locator('#btn-clear').click();
  await dlg.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('#stats')).toContainText('3 QSOs');
  await expect(cell(page, 0, 'CALL')).toHaveText('OE1CLR');

  await page.locator('#btn-clear').click();
  await dlg.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('#drop')).toHaveClass(/empty/);
  await expect(page.locator('#empty-msg')).toBeVisible();
  await expect(page.locator('#btn-export')).toBeDisabled();
  await expect(page.locator('#btn-clear')).toBeDisabled();
  await expect(page.locator('#btn-open')).toBeFocused();
  await expect(page.locator('#filter-bar')).toBeHidden();
  await expect(page.locator('#filename-input')).toHaveValue('export.adi');
  expect(await asksBeforeLeaving(page)).toBe(false);
  // an unedited log is cleared after the question too, without the warning
  await page.locator('#file-input').setInputFiles(SAMPLE);
  await expect(page.locator('#stats')).toContainText('3 QSOs');
  await page.locator('#btn-clear').click();
  await expect(dlg).toBeVisible();
  await expect(dlg).not.toContainText('you did not export');
  await dlg.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('#empty-msg')).toBeVisible();
});

test('new and clear wait while a file loads', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await page.evaluate(() => {
    const orig = FileReader.prototype.readAsArrayBuffer;
    window.__held = [];
    FileReader.prototype.readAsArrayBuffer = function (file) {
      if (file.name === 'second.adi') window.__held.push(() => orig.call(this, file));
      else orig.call(this, file);
    };
  });
  const second = '<CALL:5>DL2BB <QSO_DATE:8>20260903 <TIME_ON:4>1000 <BAND:3>20m <MODE:2>CW <EOR>\n';
  await page.locator('#file-input').setInputFiles({ name: 'second.adi', mimeType: 'text/plain', buffer: Buffer.from(second) });
  await expect(page.locator('#import-progress')).toBeVisible();
  await expect(page.locator('#btn-new')).toBeDisabled();
  await expect(page.locator('#btn-clear')).toBeDisabled();
  await page.evaluate(() => window.__held.forEach(f => f()));
  await expect(page.locator('#stats')).toContainText('4 QSOs');
  await expect(page.locator('#btn-new')).toBeEnabled();
  await expect(page.locator('#btn-clear')).toBeEnabled();
});

// (at most 1024 px: there the status line has two rows, so folding saves room)
const foldWidth = page => page.setViewportSize({ width: Math.min(1024, page.viewportSize().width), height: page.viewportSize().height });

test('the parts above the table fold away while it is scrolled down, and come back at the top', { tag: '@adif' }, async ({ page }) => {
  const recs = Array.from({ length: 300 }, (_, i) => ({ CALL: `OE${i % 9 + 1}AB`, QSO_DATE: '20260901', TIME_ON: '1200', BAND: '20m', MODE: 'SSB' }));
  await foldWidth(page);
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('many.adi', recs));
  await expect(page.locator('#stats')).toContainText('300 QSOs');
  const drop = page.locator('#drop');
  const top = () => drop.evaluate(d => d.getBoundingClientRect().top);
  const atRest = await top();
  for (const id of ['#stats', '#file-info', '#compliance > summary', '#log-statistics > summary', '#validation-summary']) await expect(page.locator(id)).toBeVisible();
  await drop.evaluate(d => { d.scrollTop = 600; });
  await expect(page.locator('body')).toHaveClass(/\bcompact\b/);
  for (const id of ['#stats', '#file-info', '#compliance', '#log-statistics']) await expect(page.locator(id)).toBeHidden();
  await expect(page.locator('#validation-summary')).toBeVisible(); // the verdict stays
  for (const id of ['#btn-open', '#btn-export', '#flt-text']) await expect(page.locator(id)).toBeVisible();
  expect(await top()).toBeLessThan(atRest);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); // no page-wide sideways scroll
  // a little scrolling back keeps it folded; the top of the table unfolds
  await drop.evaluate(d => { d.scrollTop = 20; });
  await expect(page.locator('body')).toHaveClass(/\bcompact\b/);
  await drop.evaluate(d => { d.scrollTop = 0; });
  await expect(page.locator('body')).not.toHaveClass(/\bcompact\b/);
  await expect(page.locator('#stats')).toBeVisible();
  expect(await top()).toBe(atRest);
  // what was opened, or has the focus, stays
  await page.locator('#compliance > summary').click();
  await page.locator('#log-statistics > summary').focus();
  await drop.evaluate(d => { d.scrollTop = 600; });
  await expect(page.locator('body')).toHaveClass(/\bcompact\b/);
  await expect(page.locator('#compliance-body')).toBeVisible();
  await expect(page.locator('#log-statistics > summary')).toBeFocused();
  await expect(page.locator('#log-statistics > summary')).toBeVisible();
  // clear: the empty editor is never folded
  await page.locator('#btn-clear').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('#empty-msg')).toContainText('.adi / .adx');
  await expect(page.locator('body')).not.toHaveClass(/\bcompact\b/);
});

test('a table that would stop scrolling once folded does not fold', { tag: '@adif' }, async ({ page }) => {
  await foldWidth(page);
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('few.adi', Array.from({ length: 30 }, (_, i) => ({ CALL: `OE${i % 9 + 1}AB`, QSO_DATE: '20260901', TIME_ON: '1200' }))));
  await expect(page.locator('#stats')).toContainText('30 QSOs');
  const drop = page.locator('#drop');
  // a window in which the table scrolls 60 px: past the threshold (48 px),
  // but folding would leave less than that
  const { width } = page.viewportSize();
  const { scrollHeight, top } = await drop.evaluate(d => ({ scrollHeight: d.scrollHeight, top: d.getBoundingClientRect().top }));
  await page.setViewportSize({ width, height: Math.round(scrollHeight + top - 60) });
  await expect.poll(() => drop.evaluate(d => d.scrollHeight - d.clientHeight)).toBeGreaterThan(48);
  await drop.evaluate(d => { d.scrollTop = d.scrollHeight; });
  const states = [];
  for (let i = 0; i < 5; i++){ await page.waitForTimeout(50); states.push(await page.evaluate(() => document.body.classList.contains('compact'))); }
  expect(states).toEqual([false, false, false, false, false]);
  expect(await drop.evaluate(d => d.scrollTop)).toBeGreaterThan(48); // where it was scrolled to
});

test('date and time cells show and take ISO, store ADIF, and leave other spellings alone', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('dates.adi', [
    { CALL: 'OE1ABC', QSO_DATE: '20260901', TIME_ON: '1200', TIME_OFF: '120530', QSLSDATE: '20260915' },
    { CALL: 'OE3XYZ', QSO_DATE: '2026-09-02', TIME_ON: '12:00', TIME_OFF: '7' },
  ]));
  await expect(page.locator('#stats')).toContainText('2 QSOs');
  await expect(cell(page, 0, 'QSO_DATE')).toHaveText('2026-09-01');
  await expect(cell(page, 0, 'TIME_ON')).toHaveText('12:00');
  await expect(cell(page, 0, 'TIME_OFF')).toHaveText('12:05:30');
  await expect(cell(page, 0, 'QSLSDATE')).toHaveText('2026-09-15');
  // not ADIF: shown as stored (the validator reports them)
  await expect(cell(page, 1, 'QSO_DATE')).toHaveText('2026-09-02');
  await expect(cell(page, 1, 'TIME_ON')).toHaveText('12:00');
  await expect(cell(page, 1, 'TIME_OFF')).toHaveText('7');
  const before = await exportAdi(page, { invalid: true });
  // through every cell with the keyboard: nothing changes
  await cell(page, 0, 'CALL').click();
  const cells = await page.locator('#drop tbody td[data-col]').count();
  for (let i = 1; i < cells; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  expect(await asksBeforeLeaving(page)).toBe(false);
  expect(await exportAdi(page, { invalid: true })).toBe(before);
  // typed as ISO, stored as ADIF
  const type = async (ri, col, text, key = 'Enter') => {
    const td = cell(page, ri, col);
    await td.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(text);
    await page.keyboard.press(key);
  };
  await type(1, 'QSO_DATE', '2026-9-3');
  await type(1, 'TIME_ON', '9:05');
  await type(1, 'TIME_OFF', '09:10:15');
  await type(0, 'QSLSDATE', '20261001');
  await expect(cell(page, 1, 'QSO_DATE')).toHaveText('2026-09-03');
  await expect(cell(page, 1, 'TIME_ON')).toHaveText('09:05');
  await expect(cell(page, 1, 'TIME_OFF')).toHaveText('09:10:15');
  await expect(cell(page, 0, 'QSLSDATE')).toHaveText('2026-10-01');
  // Esc restores the value from before
  await cell(page, 0, 'TIME_ON').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('23:59');
  await page.keyboard.press('Escape');
  await expect(cell(page, 0, 'TIME_ON')).toHaveText('12:00');
  const records = parseADIFAuto(await exportAdi(page), [], 'export.adi', {});
  expect(records.map(r => [r.QSO_DATE, r.TIME_ON, r.TIME_OFF, r.QSLSDATE])).toEqual([
    ['20260901', '1200', '120530', '20261001'],
    ['20260903', '0905', '091015', undefined],
  ]);
});

test('a date cell has a calendar button; a picked date is stored at once', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  const td = cell(page, 0, 'QSO_DATE');
  const supported = await page.evaluate(() => 'showPicker' in HTMLInputElement.prototype);
  await td.click();
  const btn = page.locator('#cell-date-btn');
  if (!supported){ await expect(btn).toBeHidden(); return; }
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('tabindex', '-1'); // not in the Tab order
  await cell(page, 0, 'TIME_ON').click();
  await expect(btn).toBeHidden();
  await td.click();
  await btn.click();
  await expect(td).toBeFocused(); // the button doesn't take the focus
  // the native calendar can't be driven: its input gets a value as a pick would
  await page.locator('#iso-date-picker').evaluate(i => { i.value = '2026-10-14'; i.dispatchEvent(new Event('change')); });
  await expect(td).toHaveText('2026-10-14');
  expect(await asksBeforeLeaving(page)).toBe(true);
  const records = parseADIFAuto(await exportAdi(page), [], 'export.adi', {});
  expect(records[0].QSO_DATE).toBe('20261014');
});

test('the QSO_DATE range is typed as ISO dates', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('range.adi', ['20260830', '20260901', '20260902', '20260910'].map((d, i) => ({ CALL: `OE${i + 1}AB`, QSO_DATE: d, TIME_ON: '1200' }))));
  await expect(page.locator('#stats')).toContainText('4 QSOs');
  for (const id of ['#flt-from', '#flt-to']){
    await expect(page.locator(id)).toHaveAttribute('type', 'text');
    await expect(page.locator(id)).toHaveAttribute('placeholder', 'YYYY-MM-DD');
  }
  const rows = page.locator('#drop tbody tr[data-ri]');
  await page.locator('#flt-from').fill('2026-9-1');
  await page.locator('#flt-from').press('Tab');
  await expect(page.locator('#flt-from')).toHaveValue('2026-09-01');
  await expect(rows).toHaveCount(3);
  await page.locator('#flt-to').fill('20260902');
  await page.locator('#flt-to').press('Tab');
  await expect(page.locator('#flt-to')).toHaveValue('2026-09-02');
  await expect(rows).toHaveCount(2);
  await page.locator('#flt-to').fill('02.09.2026');
  await page.locator('#flt-to').press('Tab');
  await expect(page.locator('#flt-to')).toHaveAttribute('aria-invalid', 'true');
  await expect(rows).toHaveCount(3); // an incomplete or other date filters nothing
  await page.locator('#flt-clear').click();
  await expect(page.locator('#flt-to')).not.toHaveAttribute('aria-invalid', /.*/);
  await expect(rows).toHaveCount(4);
});

// #108 B4: the table shows the core fields first; "file order" shows the
// file's order, remembered on this device. Exports keep the file's order
// either way.
test('core fields first in the table, file order on request; the export order stays the file order', async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(OFFICIAL);
  await expect(page.locator('#drop table')).toBeVisible();
  const heads = () => page.locator('#drop thead th[data-col]').evaluateAll(ths => ths.map(th => th.dataset.col));
  const fileOrder = Object.keys(parseADIFAuto(readFileSync(OFFICIAL, 'utf8'), []).reduce((o, r) => Object.assign(o, r), {}));
  const core = await heads();
  const coreHere = ADIF_CORE_COLUMNS.filter(c => fileOrder.includes(c));
  expect(coreHere.slice(0, 3)).toEqual(['CALL', 'QSO_DATE', 'TIME_ON']);
  expect(core.slice(0, coreHere.length)).toEqual(coreHere);
  await expect(page.locator('#col-order button[data-col-order="core"]')).toHaveAttribute('aria-pressed', 'true');

  const exportFields = async () => {
    const dl = page.waitForEvent('download');
    await page.locator('#btn-export').click();
    const text = await downloadText(await dl);
    return [...text.slice(text.indexOf('<EOH>')).matchAll(/<([A-Z_0-9]+):/gi)].map(m => m[1].toUpperCase());
  };
  const before = await exportFields();

  await page.locator('#col-order button[data-col-order="file"]').click();
  await expect(page.locator('#col-order button[data-col-order="file"]')).toHaveAttribute('aria-pressed', 'true');
  const file = await heads();
  expect(file).toEqual(fileOrder.filter(c => file.includes(c)));
  expect(new Set(file)).toEqual(new Set(core));
  expect(await exportFields()).toEqual(before);

  // remembered after a reload
  await page.reload();
  await page.locator('#file-input').setInputFiles(OFFICIAL);
  await expect(page.locator('#drop table')).toBeVisible();
  expect(await heads()).toEqual(file);
});

/* ---------- × asks before it removes a row or a column (#281) ---------- */

// Four valid QSOs with a user-defined and a typed application field.
const REMOVE_LOG = {
  name: 'remove.adi', mimeType: 'application/octet-stream',
  buffer: Buffer.from('<ADIF_VER:5>3.1.8 <USERDEF1:15:E>MYCLASS,{Al,Be} <EOH>\n' + ['<CALL:6>OE1ABC', '<CALL:5>DL1AA', '<CALL:6>OE3XYZ', '<CALL:6>OE5DEF'].map((call, i) => (
    `${call} <QSO_DATE:8>20260901 <TIME_ON:4>120${i} <BAND:3>20m <MODE:3>SSB <MYCLASS:2>${i % 2 ? 'Be' : 'Al'} <APP_TEST_N:1:N>${i} <EOR>\n`)).join('')),
};

async function loadRemoveLog(page) {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(REMOVE_LOG);
  await expect(page.locator('#stats')).toContainText('4 QSOs');
}
const rowX = (page, n) => page.getByRole('button', { name: `delete row ${n}`, exact: true });
const colX = (page, name) => page.getByRole('button', { name: `remove column ${name}`, exact: true });
const heads = page => page.locator('#drop thead th[data-col]').evaluateAll(ths => ths.map(th => th.dataset.col));
// "checking…" is gone: it can take a line above the table, so a click while it
// comes or goes can miss its button
const checked = page => expect(page.locator('#validation-summary')).toContainText('current log').then(() => expect(page.locator('#validation-checking')).toBeHidden());
const calls = text => parseADIFAuto(text, [], 'export.adi', {}).map(r => r.CALL);

// Answers the open question, which has this title and "Cancel" focused.
async function answer(page, title, button) {
  const dlg = page.getByRole('dialog', { name: title, exact: true });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('button', { name: 'Cancel' })).toBeFocused();
  if (button === 'Escape') await page.keyboard.press('Escape');
  else await dlg.getByRole('button', { name: button, exact: true }).click();
  await expect(dlg).toBeHidden();
}

test('remove a row or a column: after a no, by mouse and by keyboard, the log is as before', { tag: '@adif' }, async ({ page, browserName }) => {
  await loadRemoveLog(page);
  const before = await exportAdi(page);
  expect(before).toContain('<USERDEF1:15:E>MYCLASS,{Al,Be}');
  expect(before).toContain('<APP_TEST_N:1:N>');
  const order = await heads(page);

  await rowX(page, 2).click();
  await expect(page.locator('#confirm-msg')).toHaveText('This removes the QSO with DL1AA from the log. This cannot be undone.');
  await answer(page, 'Delete row 2?', 'Cancel');
  await expect(rowX(page, 2)).toBeFocused();
  // Shift+Tab from the first cell, then Enter (Safari: Option+Tab reaches buttons)
  await cell(page, 1, 'CALL').focus();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
  await expect(rowX(page, 2)).toBeFocused();
  await page.keyboard.press('Enter');
  await answer(page, 'Delete row 2?', 'Escape');
  await expect(rowX(page, 2)).toBeFocused();

  await colX(page, 'MYCLASS').click();
  await expect(page.locator('#confirm-msg')).toHaveText('This removes the field and its values from the whole log (4 QSOs have a value). This cannot be undone.');
  await answer(page, 'Remove column MYCLASS?', 'Cancel');
  await expect(colX(page, 'MYCLASS')).toBeFocused();
  await colX(page, 'APP_TEST_N').focus();
  await page.keyboard.press('Enter');
  await answer(page, 'Remove column APP_TEST_N?', 'Escape');
  await expect(colX(page, 'APP_TEST_N')).toBeFocused();

  expect(await heads(page)).toEqual(order);
  await expect(page.locator('#table-status')).toHaveText('');
  expect(await asksBeforeLeaving(page)).toBe(false);
  expect(await exportAdi(page)).toBe(before);
});

test('remove with an active filter: a no keeps all, a yes removes the QSO that the question named', { tag: '@adif' }, async ({ page }) => {
  await loadRemoveLog(page);
  const before = await exportAdi(page);
  await page.locator('#flt-text').fill('oe');
  await expect(page.locator('#flt-count')).toHaveText('3 of 4 QSOs shown');

  await rowX(page, 3).click(); // the second one shown
  await answer(page, 'Delete row 3?', 'Cancel');
  await expect(rowX(page, 3)).toBeFocused();
  await colX(page, 'MYCLASS').click();
  await expect(page.locator('#confirm-msg')).toContainText('(4 QSOs have a value), also from QSOs that the filter hides.');
  await answer(page, 'Remove column MYCLASS?', 'Cancel');
  await expect(colX(page, 'MYCLASS')).toBeFocused();
  await expect(page.locator('#flt-count')).toHaveText('3 of 4 QSOs shown');
  expect(await exportAdi(page)).toBe(before);

  await rowX(page, 3).click();
  await answer(page, 'Delete row 3?', 'Delete');
  await expect(page.locator('#flt-count')).toHaveText('2 of 3 QSOs shown');
  await expect(rowX(page, 3)).toBeFocused(); // OE5DEF moved up
  expect(calls(await exportAdi(page))).toEqual(['OE1ABC', 'DL1AA', 'OE5DEF']);
  await checked(page);

  // the last one shown: nothing is left in the table, the filter hides the rest
  await page.locator('#flt-text').fill('oe5');
  await expect(page.locator('#flt-count')).toHaveText('1 of 3 QSOs shown');
  await rowX(page, 3).click();
  await answer(page, 'Delete row 3?', 'Delete');
  await expect(page.locator('#flt-clear')).toBeFocused();
  expect(calls(await exportAdi(page))).toEqual(['OE1ABC', 'DL1AA']);
});

test('remove after a yes: the focus stays in the table, a status message says what is gone', { tag: '@adif' }, async ({ page }) => {
  await loadRemoveLog(page);
  const status = page.locator('#table-status');
  await expect(status).toHaveRole('status');
  // a cell of another row is still being edited, and the click leaves the
  // focus there (as Safari does)
  await cell(page, 2, 'CALL').click();
  await cell(page, 2, 'CALL').fill('OE3NEW');
  await rowX(page, 2).evaluate(b => b.click());
  await answer(page, 'Delete row 2?', 'Delete');
  await expect(status).toHaveText('Row 2 deleted, 3 QSOs in the log.');
  await expect(rowX(page, 2)).toBeFocused();
  expect(calls(await exportAdi(page))).toEqual(['OE1ABC', 'OE3NEW', 'OE5DEF']);
  await checked(page);

  const order = await heads(page);
  await colX(page, 'MYCLASS').click();
  await answer(page, 'Remove column MYCLASS?', 'Remove');
  await expect(status).toHaveText('Column MYCLASS removed.');
  await expect(colX(page, order[order.indexOf('MYCLASS') + 1])).toBeFocused();
  expect(await exportAdi(page)).not.toContain('MYCLASS');
  await checked(page);

  // the last row, then the last QSO of the log
  await rowX(page, 3).click();
  await answer(page, 'Delete row 3?', 'Delete');
  await expect(rowX(page, 2)).toBeFocused();
  await page.keyboard.press('Enter');
  await answer(page, 'Delete row 2?', 'Delete');
  await expect(status).toHaveText('Row 2 deleted, 1 QSO in the log.');
  await checked(page);
  await rowX(page, 1).click();
  await answer(page, 'Delete row 1?', 'Delete');
  await expect(page.locator('#empty-msg')).toBeVisible();
  await expect(page.locator('#btn-open')).toBeFocused();
});

test('remove the last column: the focus goes to the field for a new one', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('two.adi', [{ CALL: 'OE1ABC', NOTES: 'x' }]));
  await colX(page, 'NOTES').click();
  await expect(page.locator('#confirm-msg')).toContainText('(1 QSO has a value)');
  await answer(page, 'Remove column NOTES?', 'Remove');
  await expect(colX(page, 'CALL')).toBeFocused(); // the one before
  await page.keyboard.press('Enter');
  await answer(page, 'Remove column CALL?', 'Remove');
  await expect(page.getByLabel('new field name')).toBeFocused();
});

// Esc, and wait for the dialog's close event: it comes after the dialog is
// hidden, and the answer takes effect only then.
async function escapeQuestion(page) {
  await page.evaluate(() => { window.__closed = new Promise(done => document.getElementById('confirm-dlg').addEventListener('close', done, { once: true })); });
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__closed.then(() => {}));
}

// A point on a column's × that the confirm button of its own question
// covers, in this layout: there a double click could answer the question.
async function coveredColumnX(page) {
  const all = page.locator('#drop thead .rmcol');
  for (let i = 0; i < await all.count(); i++) {
    const box = await all.nth(i).boundingBox();
    if (box.x < 0 || box.x + box.width > page.viewportSize().width) continue;
    await all.nth(i).evaluate(b => b.click());
    await expect(page.locator('#confirm-cancel')).toBeFocused();
    const at = await page.evaluate(b => [.5, .25, .75].map(part => ({ x: b.x + b.width / 2, y: b.y + b.height * part }))
      .find(({ x, y }) => document.elementFromPoint(x, y)?.id === 'confirm-ok'), box);
    await escapeQuestion(page);
    if (at) return at;
  }
  throw new Error('no × lies under the confirm button: the test needs another layout');
}
const WIDE_QSO = { CALL: 'OE1ABC', QSO_DATE: '20260901', TIME_ON: '1200', BAND: '20m', FREQ: '14.200', MODE: 'SSB', RST_SENT: '59', RST_RCVD: '59', NAME: 'text', QTH: 'text', COMMENT: 'text', NOTES: 'text', RIG: 'text', MY_RIG: 'text' };

test('remove: a double click on × opens the question and does not confirm it', { tag: '@adif' }, async ({ page }) => {
  await page.setViewportSize({ width: 1728, height: 900 });
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('wide.adi', Array(60).fill(WIDE_QSO)));
  await expect(page.locator('#stats')).toContainText('60 QSOs');
  // scrolled down, the overview folds away and the toolbar has one row:
  // then the head of the table lies under the dialog's buttons
  await page.locator('#drop').evaluate(d => { d.scrollTop = 200; });
  await expect(page.locator('body')).toHaveClass(/\bcompact\b/);
  const order = await heads(page);
  const { x, y } = await coveredColumnX(page);
  const dlg = page.locator('#confirm-dlg');
  for (const delay of [0, 75]) { // held down so long each time
    await page.mouse.dblclick(x, y, { delay });
    await expect(dlg).toBeVisible();
    await expect(page.locator('#confirm-cancel')).toBeFocused();
    await escapeQuestion(page);
  }
  expect(await heads(page)).toEqual(order);
  // a click of its own at the same place is an answer
  await page.mouse.click(x, y);
  await expect(dlg).toBeVisible();
  await page.mouse.click(x, y);
  await expect.poll(() => heads(page)).toHaveLength(order.length - 1);
});

const DOUBLE_TAP_MS = 500; // as in app.js, askConfirm

// Records in window.__taps the times askConfirm compares: its performance.now()
// when the question opens, then the timeStamp of each touchend.
function recordTaps() {
  const dlg = document.getElementById('confirm-dlg');
  const now = performance.now.bind(performance), showModal = dlg.showModal.bind(dlg);
  let last;
  performance.now = () => (last = now());
  dlg.showModal = () => { window.__taps.push(last); showModal(); };
  document.addEventListener('touchend', e => { if (window.__taps.length) window.__taps.push(e.timeStamp); }, true);
  window.__taps = [];
}

test('remove: a double tap on × opens the question and does not confirm it', { tag: '@adif' }, async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'touch only');
  test.setTimeout(180_000); // each repeat loads the page anew
  const load = async () => {
    await page.goto('tools/adif/');
    await page.evaluate(recordTaps);
    await page.locator('#file-input').setInputFiles(adiFile('phone.adi', Array(60).fill(WIDE_QSO)));
    await expect(page.locator('#stats')).toContainText('60 QSOs');
    // scrolled down, the head of the table is near the top; the filter makes the question longer
    await page.locator('#flt-text').fill('oe1');
    await expect(page.locator('#flt-count')).toHaveText('60 of 60 QSOs shown');
    await page.locator('#drop').evaluate(d => { d.scrollTop = 600; });
    await expect(page.locator('body')).toHaveClass(/compact/);
  };
  await load();
  const order = await heads(page);
  // put the × of MODE under the confirm button of its question
  const mode = colX(page, 'MODE'), okBtn = page.locator('#confirm-ok');
  const moveX = async to => {
    const box = await mode.boundingBox();
    await page.locator('#drop').evaluate((d, by) => { d.scrollLeft += by; }, box.x + box.width / 2 - to);
  };
  await mode.evaluate(b => b.click());
  await expect(page.locator('#confirm-cancel')).toBeFocused();
  const ok = await okBtn.boundingBox();
  await escapeQuestion(page);
  await moveX(ok.x + ok.width / 2);
  const { x, y } = await coveredColumnX(page);

  // Taps `taps` times. A slow runner can deliver the taps too far apart for a
  // double tap, and the app then rightly takes one as an answer: only such a
  // sequence is repeated, from a new page. The gaps decide, never the outcome.
  const tapSequence = async (at, taps, gap) => {
    const slow = [];
    while (slow.length < 3) {
      if (slow.length) await load();
      await moveX(at);
      await page.evaluate(() => { window.__taps = []; });
      await page.touchscreen.tap(at, y);
      for (let i = 1; i < taps; i++) {
        await page.waitForTimeout(gap);
        await page.touchscreen.tap(at, y);
      }
      await page.waitForTimeout(100); // a click would have come by now
      const times = await page.evaluate(() => window.__taps);
      const gaps = times.slice(1).map((t, i) => t - times[i]);
      if (gaps.every(ms => ms < DOUBLE_TAP_MS)) return;
      slow.push(gaps.map(ms => ms.toFixed(1)).join(' + '));
    }
    throw new Error(`runner too slow for a double tap (${taps} taps, ${gap} ms wait): gaps of ${slow.join(' / ')} ms in ${slow.length} attempts, the app's limit is ${DOUBLE_TAP_MS} ms`);
  };

  // the second tap on the button, and just beside it: browsers move a tap to
  // a button close by. Three slow taps are one sequence too.
  const beside = ok.x + ok.width + 6;
  for (const at of [x, beside]) {
    for (const [taps, gap] of [[2, 0], [2, 150], [2, 300], [3, 300]]) {
      await tapSequence(at, taps, gap);
      await expect(page.getByRole('dialog', { name: 'Remove column MODE?' })).toBeVisible();
      await expect(page.locator('#confirm-cancel')).toBeFocused();
      expect(await heads(page)).toEqual(order);
      await escapeQuestion(page);
    }
  }
  // a tap of its own, after the time of a double tap, is an answer
  await mode.evaluate(b => b.click());
  await expect(okBtn).toBeVisible();
  await page.waitForTimeout(600);
  await page.touchscreen.tap(x, y);
  await expect.poll(() => heads(page)).toEqual(order.filter(c => c !== 'MODE'));
});

test('remove: a no finds the × again when a re-check rendered the table anew', { tag: '@adif' }, async ({ page }) => {
  // the re-check after an edit (app.js, scheduleRevalidate: 150 ms) waits for the test
  await page.addInitScript(() => {
    const orig = window.setTimeout;
    window.__held = [];
    window.setTimeout = (fn, ms, ...args) => (ms === 150 ? orig(() => window.__held.push(fn), 0) : orig(fn, ms, ...args));
  });
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('bad.adi', ['20261301', '20260901', '20261302'].map(QSO_DATE => (
    { CALL: 'OE1ABC', QSO_DATE, TIME_ON: '1200', BAND: '20m', MODE: 'SSB' }))));
  // corrected, but still an error for the filter until the re-check
  await cell(page, 0, 'QSO_DATE').fill('2026-09-01');
  await page.locator('#flt-status').focus(); // not in a row: the filter keeps the QSO that has the focus
  await page.locator('#flt-status').selectOption('errors');
  await expect(page.locator('#flt-count')).toHaveText('2 of 3 QSOs shown');

  await rowX(page, 3).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Delete row 3?' })).toBeVisible();
  const asked = await page.locator('#drop tbody tr[data-ri="2"]').elementHandle();
  await page.evaluate(() => window.__held.forEach(f => f()));
  await expect(page.locator('#flt-count')).toHaveText('1 of 3 QSOs shown');
  expect(await asked.evaluate(tr => tr.isConnected)).toBe(false);
  await answer(page, 'Delete row 3?', 'Cancel');
  await expect(rowX(page, 3)).toBeFocused();
});

/* ---------- the move to Bootstrap (#238) ---------- */

// The Tab stops with a log loaded, from "← All tools" to the first cells,
// by id or by the hook the code uses (never a look class). Taken from the
// page before its move to Bootstrap.
const TAB_ORDER = ['home-link', 'a', 'a', 'lang=de', 'lang=en', 'themeChoice=light', 'themeChoice=auto', 'themeChoice=dark', 'github-link', 'btn-help',
  'btn-open', 'btn-new', 'btn-clear', 'colOrder=core', 'colOrder=file', 'filename-input', 'btn-export', 'btn-export-adx', 'btn-export-csv',
  'sota-mode', 'btn-export-sota', 'btn-toggle-tools',
  'flt-text', 'flt-text-field', 'flt-status', 'flt-file', 'flt-from', 'for=flt-from', 'flt-to', 'for=flt-to', 'flt-add-cond', 'flt-clear',
  'btn-issues', 'log-statistics', 'compliance',
  ...['CALL', 'QSO_DATE', 'TIME_ON', 'BAND', 'FREQ', 'MODE', 'RST_SENT', 'RST_RCVD', 'MY_SOTA_REF'].flatMap(c => [`sort ${c}`, `remove ${c}`]),
  'delete row 1', 'cell CALL'];
const tabStop = () => {
  const e = document.activeElement;
  if (!e || e === document.body) return '';
  if (e.id) return e.id;
  for (const k of ['lang', 'themeChoice', 'colOrder', 'for']) if (e.dataset[k]) return `${k}=${e.dataset[k]}`;
  const col = e.closest('[data-col]')?.dataset.col;
  if (e.classList.contains('sortcol')) return `sort ${col}`;
  if (e.classList.contains('rmcol')) return `remove ${col}`;
  if (e.classList.contains('del')) return e.getAttribute('aria-label');
  if (col) return `cell ${col}`;
  return e.tagName === 'SUMMARY' ? e.parentElement.id : e.tagName.toLowerCase();
};

test('keyboard: the Tab order of the page with a log', { tag: '@adif' }, async ({ page, browserName }) => {
  await loadSample(page);
  // an issue, so "show issues" is there
  await page.locator('#file-input').setInputFiles(INVALID_DATE);
  await expect(page.locator('#btn-issues')).toBeVisible();
  // no browser calendar: no calendar buttons (isodate.js)
  const picker = await page.evaluate(() => 'showPicker' in HTMLInputElement.prototype);
  // the GitHub link is hidden below 768 px (the help links the project)
  const github = await page.locator('#github-link').isVisible();
  const order = TAB_ORDER.filter(n => (picker || !n.startsWith('for=')) && (github || n !== 'github-link'));
  await page.locator('#home-link').focus();
  const out = [];
  while (out.length < 90) {
    out.push(await page.evaluate(tabStop));
    if (out.at(-1) === 'cell CALL') break;
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); // Safari: Option+Tab reaches links and buttons
  }
  expect(out).toEqual(order);
});

// The column widths are computed from the measured font (app.js, measureFont):
// it must be the font and the padding of the cells.
test('a value of 30 characters is not cut by its column', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  // seven such columns: wider than the window, so no column is stretched
  const cols = ['COMMENT', 'NOTES', 'NAME', 'QTH', 'ADDRESS', 'RIG', 'MY_RIG'];
  await page.locator('#file-input').setInputFiles(adiFile('wide.adi', [Object.fromEntries(cols.map(c => [c, 'W'.repeat(30)]))]));
  await expect(cell(page, 0, 'COMMENT')).toBeVisible();
  expect(await page.locator('#drop').evaluate(d => d.scrollWidth > d.clientWidth)).toBe(true);
  for (const col of cols) {
    const cut = await cell(page, 0, col).evaluate(td => td.scrollWidth - td.clientWidth);
    expect(cut, col).toBeLessThanOrEqual(0);
  }
});

// The row number column is as wide as the bold number of a row with an issue
// and the × (app.js, buildColgroup). Where it is too narrow, the browser
// draws "…" for the ×, and the box of the button can still be inside the
// cell: so the overflow is checked too (issue #272).
for (const n of [9, 60, 600]) {
  test(`the row number and its × are not cut in a wide log of ${n} QSOs`, { tag: '@adif' }, async ({ page }) => {
    await page.goto('tools/adif/');
    // wider than the window, so no column is stretched; every second date is wrong
    const wide = Object.fromEntries(['COMMENT', 'NOTES', 'NAME', 'QTH', 'ADDRESS', 'RIG', 'MY_RIG'].map(c => [c, 'W'.repeat(30)]));
    await page.locator('#file-input').setInputFiles(adiFile('wide.adi', Array.from({ length: n }, (_, i) =>
      ({ CALL: 'OE1ABC', QSO_DATE: i % 2 ? '20261399' : '20260102', TIME_ON: '1200', BAND: '40m', MODE: 'SSB', ...wide }))));
    const drop = page.locator('#drop');
    await expect(drop.locator('td.rownum.row-error').first()).toBeVisible();
    expect(await drop.evaluate(d => d.scrollWidth > d.clientWidth)).toBe(true);
    // the end of the log has the widest numbers
    await drop.evaluate(d => { d.scrollTop = d.scrollHeight; });
    await expect(rowX(page, n)).toBeVisible();
    const rows = await drop.locator('td.rownum').evaluateAll(tds => tds.map(td => {
      const c = td.getBoundingClientRect();
      const x = td.querySelector('.del').getBoundingClientRect();
      return {
        row: td.textContent,
        flagged: td.classList.contains('row-error'),
        cut: td.scrollWidth > td.clientWidth,
        inside: x.left >= c.left && x.right <= c.right,
        target: x.width >= 24 && x.height >= 24,
      };
    }));
    expect(new Set(rows.map(r => r.flagged))).toEqual(new Set([true, false]));
    expect(rows.filter(r => r.cut || !r.inside || !r.target)).toEqual([]);
  });
}

test('the row number and its × are not cut when added rows need one more digit', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(adiFile('wide.adi', Array(9).fill(WIDE_QSO)));
  await expect(rowX(page, 9)).toBeVisible();
  // drawn with 9 rows, the column has room for two digits
  await page.getByRole('button', { name: '+ row', exact: true }).evaluate(b => { for (let n = 10; n <= 100; n++) b.click(); });
  await expect(rowX(page, 100)).toBeVisible();
  expect(await page.locator('#drop').evaluate(d => d.scrollWidth > d.clientWidth)).toBe(true);
  const cut = await page.locator('td.rownum', { has: rowX(page, 100) }).evaluate(td => td.scrollWidth - td.clientWidth);
  expect(cut).toBeLessThanOrEqual(0);
});

// openspec/specs/adif-panels: one test per scenario.
async function openTools(page) {
  await page.goto('tools/adif/');
  const button = page.getByRole('button', { name: 'tools', exact: true });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#tools-panel')).toBeHidden();
  await button.focus();
  await page.keyboard.press('Enter');
  await page.locator('#tools-panel.show').waitFor();
  return button;
}

test('tools panel: opens with the keyboard, the next Tab goes to the template field', { tag: '@adif' }, async ({ page }) => {
  const button = await openTools(page);
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.locator('#tpl-input')).toBeFocused();
});

test('tools panel: closes with its button, and is no Tab stop then', { tag: '@adif' }, async ({ page, browserName }) => {
  const button = await openTools(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('#tools-panel')).toBeHidden();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(page.locator('#log-statistics > summary')).toBeFocused();
});

test('tools panel: the template fills the blank COMMENTs', { tag: '@adif' }, async ({ page }) => {
  await loadSample(page);
  await page.getByRole('button', { name: 'tools', exact: true }).click();
  await page.getByLabel('fill blank COMMENT:').fill('{MODE} tnx');
  await page.getByRole('button', { name: 'apply' }).click();
  await expect(cell(page, 0, 'COMMENT')).toHaveText('FM tnx');
});

test('tools panel: Esc in the template field closes it, the focus goes to "tools", the text stays', { tag: '@adif' }, async ({ page }) => {
  const button = await openTools(page);
  await page.locator('#tpl-input').fill('{MODE} tnx');
  await page.keyboard.press('Escape');
  await expect(page.locator('#tools-panel')).toBeHidden();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  // (Bootstrap ignores a click while the panel still moves)
  await expect(page.locator('#tools-panel')).not.toHaveClass(/collapsing/);
  await button.click();
  await expect(page.locator('#tpl-input')).toHaveValue('{MODE} tnx');
});

// The shared disclosure look (bootstrap-theme.css, .btn.disclosure): the
// chevron comes from aria-expanded and is no part of the name (#369).
test('tools panel / issues: the chevron follows aria-expanded and no label has ▾ or ▴', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await page.locator('#file-input').setInputFiles(INVALID_DATE);
  const tools = page.locator('#btn-toggle-tools');
  const issues = page.locator('#btn-issues');
  await expect(issues).toBeVisible();
  const look = b => b.evaluate(n => ({ text: n.textContent.trim(), turned: getComputedStyle(n, '::after').transform !== 'none', expanded: n.getAttribute('aria-expanded') }));
  const check = async (b, open, names) => {
    const l = await look(b);
    expect(l.text).not.toMatch(/[▾▴]/);
    expect(names).toContain(l.text);
    expect(l).toMatchObject({ turned: open, expanded: String(open) });
  };
  for (const lang of ['en', 'de']) {
    await page.locator(`#lang-toggle [data-lang=${lang}]`).click();
    await check(tools, false, ['tools', 'Werkzeuge']);
    await check(issues, false, ['show issues', 'Befunde zeigen']);
    await tools.click();
    await page.locator('#tools-panel.show').waitFor();
    await issues.click();
    await check(tools, true, ['tools', 'Werkzeuge']);
    await check(issues, true, ['hide issues', 'Befunde ausblenden']);
    await tools.click();
    await expect(page.locator('#tools-panel')).toBeHidden();
    await expect(page.locator('#tools-panel')).not.toHaveClass(/collapsing/);
    await issues.click();
  }
});

test('toolbar: two labelled groups, every control visible', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  for (const [lang, log, exp] of [['en', 'log', 'export'], ['de', 'Log', 'Export']]) {
    await page.locator(`#lang-toggle [data-lang=${lang}]`).click();
    const logGroup = page.getByRole('group', { name: log, exact: true });
    const exportGroup = page.getByRole('group', { name: exp, exact: true });
    for (const id of ['btn-open', 'btn-new', 'btn-clear', 'col-order', 'stats']) await expect(logGroup.locator(`#${id}`)).toBeVisible();
    for (const id of ['filename-input', 'btn-export', 'btn-export-adx', 'btn-export-csv', 'sota-mode', 'btn-export-sota']) await expect(exportGroup.locator(`#${id}`)).toBeVisible();
    await expect(page.locator('#toolbar > #btn-toggle-tools')).toBeVisible(); // in no group, last
  }
  // one below the other, the groups are further apart than the rows in a group
  await page.setViewportSize({ width: 390, height: 800 });
  const gaps = await page.locator('#toolbar').evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect();
    return { between: box('tb-export').top - box('tb-log').bottom, inside: parseFloat(getComputedStyle(document.getElementById('tb-log')).rowGap) };
  });
  expect(gaps.between).toBeGreaterThan(gaps.inside);
});

// The rows of the toolbar (#369): the number of distinct vertical centres
// of its visible controls. The limits are the rows of the toolbar before
// the groups, plus one row that the owner accepted where a wrapped group
// leaves no room for "tools" (openspec/specs/adif-editor/design.md).
const TOOLBAR_ROWS = { 1728: [2, 2], 1440: [2, 2], 1024: [3, 2], 768: [5, 5], 390: [7, 7], 320: [8, 7] }; // [de, en]
const toolbarRows = page => page.locator('#toolbar').evaluate(bar => {
  const ys = [...bar.querySelectorAll('button, input:not([hidden]), select, #stats, .btn-group')]
    .map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0)
    .map(r => r.top + r.height / 2).sort((a, b) => a - b);
  let rows = 0, last = -Infinity;
  for (const y of ys) if (y - last > 10) { rows++; last = y; }
  return rows;
});

test('toolbar: no more rows than recorded, empty and with a log, in both languages', { tag: '@adif' }, async ({ page }, testInfo) => {
  const mobile = testInfo.project.name.startsWith('mobile');
  const over = [];
  for (const width of mobile ? [390, 320] : [1728, 1440, 1024, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('tools/adif/');
    for (const state of ['empty', 'log']) {
      if (state === 'log') {
        await page.locator('#file-input').setInputFiles(SAMPLE);
        await expect(page.locator('#stats')).toContainText('QSO');
      }
      for (const [i, lang] of ['de', 'en'].entries()) {
        await page.locator(`#lang-toggle [data-lang=${lang}]`).click();
        const rows = await toolbarRows(page);
        if (rows > TOOLBAR_ROWS[width][i]) over.push(`${width} px, ${state}, ${lang}: ${rows} rows`);
      }
    }
  }
  expect(over).toEqual([]);
});

// No page-wide sideways scroll at 320 CSS px (WCAG 1.4.10); the table
// scrolls in its own region.
test('reflow: the page, its panels and dialogs fit 320 px', { tag: '@adif' }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const fits = what => expect.poll(() => page.evaluate(() => [document.documentElement, ...document.querySelectorAll('#toolbar, #filter-bar, #status-area, #validation-issues, #statistics-body, dialog[open], .modal-content, .modal-body')]
    .filter(n => n.clientWidth > 0 && n.scrollWidth > n.clientWidth)
    .map(n => `${n.id || n.className || n.tagName}: ${n.scrollWidth} > ${n.clientWidth}`)), what).toEqual([]);
  await page.goto('tools/adif/');
  await fits('empty');
  await page.locator('#file-input').setInputFiles([SAMPLE, INVALID_DATE]);
  await page.locator('#btn-issues').click();
  await page.locator('#flt-add-cond').click();
  await page.getByRole('button', { name: 'tools', exact: true }).click();
  await page.locator('#tools-panel.show').waitFor();
  await fits('issues, filter and tools open');
  await page.locator('#log-statistics > summary').click();
  await expect(page.locator('#statistics-body table').first()).toBeVisible();
  await fits('statistics open');
  await page.locator('#btn-clear').click();
  await expect(page.locator('#confirm-dlg')).toBeVisible();
  await fits('confirm dialog');
  await page.keyboard.press('Escape');
  await page.locator('#btn-export').click();
  await expect(page.locator('#export-decisions').getByRole('button', { name: 'Export with reported validation errors' })).toBeEnabled();
  await fits('export dialog');
  await page.keyboard.press('Escape');
  // a question with a long name that has no place to break
  const long = `APP_OE1EBG_${'X'.repeat(60)}`;
  await page.getByLabel('new field name').fill(long);
  await page.getByRole('button', { name: '+ field' }).click();
  await page.getByRole('button', { name: `remove column ${long}` }).click();
  await expect(page.getByRole('dialog', { name: `Remove column ${long}?` })).toBeVisible();
  // (only the dialog: with the table scrolled, the toolbar is one row that scrolls sideways)
  expect(await page.locator('#confirm-dlg .modal-content').evaluate(n => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(0);
});

// The editor has no service worker: once loaded, the served page needs no
// network (opening it without one is what adif-editor.html is for).
test('the loaded page edits and exports without a network', { tag: '@adif' }, async ({ page }) => {
  await page.goto('tools/adif/');
  await expect(page.locator('#empty-msg')).toBeVisible();
  await page.context().setOffline(true);
  const requests = [];
  page.on('request', r => { if (!/^(blob|data):/.test(r.url())) requests.push(r.url()); });
  await page.locator('#file-input').setInputFiles(SAMPLE);
  await cell(page, 0, 'CALL').fill('OE1OFF');
  await cell(page, 0, 'CALL').press('Enter');
  await expect(page.locator('#validation-summary')).toContainText('current log');
  const { records } = readADI(await exportAdi(page));
  expect(records.map(r => r.CALL)).toEqual(['OE1OFF', 'OE3XYZ', 'DL1AA']);
  expect(requests).toEqual([]);
});
