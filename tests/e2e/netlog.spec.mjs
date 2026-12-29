// Netlog (/tools/netlog/), the MVP gates of issue #68: sessions and
// series, check-ins with partial callsigns, roster, status and presence,
// the read-only second tab, both languages, the note editor and drafts, My
// Turn, net control, the Continuous Log, search, correction and undo,
// @CALLSIGN mentions, backup/restore, failed saves, storage without IndexedDB, offline after
// the install, privacy controls and lookup links. Synthetic callsigns only
// (OE0QX…).
import { writeFile, readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join as pathJoin } from 'node:path';
import { AXE, chromiumForcedColors, requireAxe } from './axe.mjs';
import { test, expect, offlineSettled, closeWhileOpening } from './fixtures.mjs';

// The test browsers run with locale de-AT: Netlog starts in German. Tests
// that need English set the pref first.
async function open(page, { lang } = {}) {
  if (lang) await page.addInitScript(l => { try { localStorage.setItem('oe1ebg-netlog-lang', l); } catch { /* blocked */ } }, lang);
  await page.goto('tools/netlog/');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await offlineSettled(page);
}

async function startSession(page, { round, own = 'OE0QXZ' } = {}) {
  await page.locator('#btn-new-session').click();
  // (open: while the form opens, its buttons are clipped and still move)
  await page.locator('#session-form.show').waitFor();
  await page.locator('#sf-own').fill(own);
  if (round) {
    await page.locator('#sf-round').fill(String(round));
    await page.locator('#sf-joined').check();
  }
  await page.locator('#session-form button[type=submit]').click();
  await expect(page.locator('#view-live')).toBeVisible();
}

async function checkIn(page, call, name = '') {
  await page.locator('#checkin-call').fill(call);
  if (name) await page.locator('#checkin-name').fill(name);
  await page.locator('#checkin-name').press('Enter');
  await expect(page.locator('#roster')).toContainText(call);
}

const roster = page => page.locator('#roster button.person .call');

test('starts in German, switches to English and back, keeping the input', async ({ page }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('#btn-sessions')).toHaveText('← Sitzungen');
  await startSession(page);
  await page.locator('#checkin-call').fill('OE0QX');
  await page.locator('#lang-toggle button[data-lang=en]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#tab-live')).toHaveText('Notes');
  await expect(page.locator('#checkin-call')).toHaveValue('OE0QX');
  await expect(page.locator('#st-offline')).toHaveText('offline ready ✓');
  await page.reload();
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await expect(page.locator('#tab-live')).toHaveText('Notes');
  await page.locator('#lang-toggle button[data-lang=de]').click();
  await expect(page.locator('#tab-live')).toHaveText('Notizen');
});

test('ad-hoc session mid-net: partial callsign resolved later, series assigned later', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { round: 3 });
  await expect(page.locator('#round-indicator')).toHaveText('Round 3');
  await checkIn(page, 'OE0QXB', 'Jonas');
  await checkIn(page, 'OE0QX?');
  await expect(page.locator('#station-sub')).toContainText('not confirmed');
  // correct inline: the same participant keeps its identity
  const id = await page.evaluate(() => globalThis.NETLOG_APP.ui.selected);
  await page.locator('#btn-edit-identity').click();
  await page.locator('#identity-call').fill('OE0QXC');
  await page.locator('#identity-name').fill('Lea');
  await page.locator('#identity-call').press('Enter');
  await expect(page.locator('#station-call')).toHaveText('OE0QXC');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.ui.selected)).toBe(id);
  await expect(roster(page)).toHaveText(['OE0QXB', 'OE0QXC']);

  // a series afterwards: the session moves into it, numbered #1
  await toSessions(page);
  await page.locator('#btn-new-series').click();
  await page.locator('#series-form.show').waitFor();
  await page.locator('#srf-name').fill('Fictional evening net');
  await page.locator('#series-form button[type=submit]').click();
  await expect(page.locator('#series-list')).toContainText('Fictional evening net');
  await page.locator('#series-list select[data-assign]').first().selectOption({ label: 'Fictional evening net' });
  await expect(page.locator('#session-line')).toContainText('Fictional evening net #1');
  await page.locator('button.session-open').first().click(); // back into the session
  await expect(roster(page)).toHaveText(['OE0QXB', 'OE0QXC']);
});

test('keyboard only: check in, move through the roster, status and order', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB', 'OE0QXC']) {
    await page.locator('#checkin-call').focus();
    await page.keyboard.type(c.toLowerCase());
    await page.keyboard.press('Enter'); // to the name field
    await page.keyboard.press('Enter'); // check in
  }
  await expect(roster(page)).toHaveText(['OE0QXA', 'OE0QXB', 'OE0QXC']);
  // Esc leaves the field; j/k move through the roster without typing anything
  await page.keyboard.press('Escape');
  await expect(page.locator('#mode-indicator')).toHaveText('Navigation');
  await page.locator('#roster button.person').first().focus();
  await page.keyboard.press('j');
  await expect(page.locator('#roster li.active .call')).toHaveText('OE0QXB');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#roster li.active .call')).toHaveText('OE0QXC');
  await page.keyboard.press('k');
  await expect(page.locator('#roster li.active .call')).toHaveText('OE0QXB');
  // reorder with the labelled buttons
  await page.getByRole('button', { name: 'Move OE0QXB up' }).click();
  await expect(roster(page)).toHaveText(['OE0QXB', 'OE0QXA', 'OE0QXC']);
  // status: check out and back in = a reentry (two presence intervals)
  await page.locator('#station-status').selectOption('out');
  await expect(page.locator('#roster li.active .dot')).toHaveClass(/out/);
  await page.locator('#station-status').selectOption('active');
  await page.locator('#btn-edit-identity').click();
  await expect(page.locator('#presence-list li')).toHaveCount(2);
  // typing j/k in a field types them
  await page.locator('#det-qth').fill('');
  await page.locator('#det-qth').type('jk');
  await expect(page.locator('#det-qth')).toHaveValue('jk');
  await page.locator('#det-qth').press('Enter');
  await expect(page.locator('#st-save')).toContainText('saved');
  await page.reload();
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await expect(page.locator('#det-qth')).toHaveValue('jk');
});

test('a second tab is read-only until "Edit here"', async ({ page, context }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXA');
  const url = page.url();
  const other = await context.newPage();
  await other.goto(url);
  await expect.poll(() => other.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await expect(other.locator('#lock-banner')).toBeVisible();
  await expect(other.locator('#checkin-call')).toBeDisabled();
  await other.locator('#btn-edit-here').click();
  await expect(other.locator('#lock-banner')).toBeHidden();
  await expect(page.locator('#lock-banner')).toBeVisible();
  await expect(page.locator('#checkin-call')).toBeDisabled();
  await other.close();
});

const sessionRow = (page, id, act) => page.locator(`#series-list button[data-act=${act}][data-id="${id}"]`);
const deletedAt = (page, id) => page.evaluate(i => globalThis.NETLOG_APP.data.sessions.find(s => s.id === i).deleted, id);
// the card of deleted sessions starts collapsed
const openDeleted = page => page.locator('#series-list section[data-key=deleted] [data-act=toggle-card][aria-expanded=false]').click();

test('the list cannot change a session another tab edits; it can once that tab has left it (#316)', async ({ page, context }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  const id = await page.evaluate(() => globalThis.NETLOG_APP.s.id);
  const list = await context.newPage();
  list.on('dialog', d => d.accept());
  await open(list, { lang: 'en' });
  const session = () => list.evaluate(i => globalThis.NETLOG_APP.store.get('sessions', i), id);
  const banner = list.locator('#banner');
  let stored = await session();
  // each refusal: the message (with the session and the next step),
  // nothing changed, the tab stays writable
  const refused = async action => {
    await list.evaluate(() => globalThis.NETLOG_APP.hideBanner());
    await action();
    await expect(banner).toContainText(`the session "${stored.date} Session" is open for editing in another tab`);
    await expect(banner).toContainText('Then try again here.');
    expect(await session()).toEqual(stored);
    expect(await list.evaluate(() => globalThis.NETLOG_APP.readOnly)).toBe(false);
  };
  await refused(() => sessionRow(list, id, 'delete').click());
  // series assignment: refused, and the field shows the stored series again
  await list.evaluate(async () => {
    const ops = await import(new URL('js/ops.js', location.href).href);
    const app = globalThis.NETLOG_APP;
    await app.act(store => ops.createSeries(store, { tab: app.tab }, { name: 'Sonntagsrunde' }), { global: true });
  });
  const assign = list.locator(`#series-list select[data-assign="${id}"]`);
  await refused(() => assign.selectOption({ label: 'Sonntagsrunde' }));
  await expect(assign).toHaveValue('');
  // restore and erase of a deleted session that the other tab still holds
  await page.evaluate(async () => {
    const ops = await import(new URL('js/ops.js', location.href).href);
    const app = globalThis.NETLOG_APP;
    await app.act(store => ops.deleteSession(store, app.ctx(), app.s.id));
  });
  await expect.poll(() => deletedAt(list, id)).not.toBe(null);
  stored = await session();
  await openDeleted(list);
  await refused(() => sessionRow(list, id, 'restore').click());
  await refused(() => sessionRow(list, id, 'erase').click());
  // the editing tab goes back to the list: the session is free, and the
  // next save takes the message away
  await page.evaluate(() => globalThis.NETLOG_APP.go(null));
  await expect(page.locator('#btn-new-session')).toBeVisible();
  await sessionRow(list, id, 'restore').click();
  await expect.poll(() => deletedAt(list, id)).toBe(null);
  await expect(banner).toBeHidden();
  await list.locator(`#series-list select[data-assign="${id}"]`).selectOption({ label: 'Sonntagsrunde' });
  await expect.poll(async () => (await session()).seriesId).not.toBe(null);
  await list.close();
});

test('after a reload the list deletes and restores a session that no tab has open (its old lease is stale)', async ({ page }) => {
  page.on('dialog', d => d.accept());
  await open(page, { lang: 'en' });
  await startSession(page);
  const id = await page.evaluate(() => globalThis.NETLOG_APP.s.id);
  // a new page load is a new tab id; the stored lease names the old one
  await page.goto('tools/netlog/#/');
  await page.reload();
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await sessionRow(page, id, 'delete').click();
  await expect.poll(() => deletedAt(page, id)).not.toBe(null);
  await openDeleted(page);
  await sessionRow(page, id, 'restore').click();
  await expect(sessionRow(page, id, 'delete')).toBeVisible();
  expect(await deletedAt(page, id)).toBe(null);
  await expect(page.locator('#banner')).toBeHidden();
});

// ---------- live logging and My Turn ----------

const notesOf = page => page.locator('#station-rounds section.round.current li.note textarea.note-text');
const values = loc => loc.evaluateAll(els => els.map(e => e.value));
// the caret to the end of a field (End does not do that in WebKit)
const toEnd = loc => loc.evaluate(ta => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
// the sessions screen: the back link in a session, nothing to click when it is open already
const toSessions = async page => { const b = page.locator('#btn-sessions'); if (await b.isVisible() && /\/series$/.test(await b.getAttribute('href'))) await b.click(); };
const composer = page => page.locator('#station-rounds .composer-text');
const ready = page => expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
async function openStation(page, call) {
  await page.locator('#roster button.person', { hasText: call }).click();
  await expect(page.locator('#station-call')).toHaveText(call);
  // opening leaves the keyboard in navigation mode; i enters the note field
  await expect(page.locator('#roster button.person', { hasText: call })).toBeFocused();
  await page.keyboard.press('i');
  await expect(composer(page)).toBeFocused();
}
async function newRound(page) {
  const before = await page.locator('#round-indicator').textContent();
  await page.locator('#btn-new-round').evaluate(b => b.click());
  await expect(page.locator('#round-indicator')).not.toHaveText(before);
}

test('Ctrl+Enter in the new-note field saves the note and hands over to the next station; Shift+Enter is a line break; Ctrl+Shift+Enter saves a question', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await checkIn(page, 'OE0QXC', 'Lea');
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await page.locator('#btn-ncs').click();
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Is the antenna ready?');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('Please repeat.');
  await expect(composer(page)).toHaveValue('Is the antenna ready?\nPlease repeat.');
  await page.keyboard.press('Control+Shift+Enter'); // saved as a question: stays on this station
  await expect(notesOf(page)).toHaveCount(1);
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#station-rounds li.note').first()).toHaveClass(/flagged/);
  await page.keyboard.type('Over to you.');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('#station-call')).toHaveText('OE0QXC');
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXC');
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await expect.poll(() => values(notesOf(page))).toEqual(['Is the antenna ready?\nPlease repeat.', 'Over to you.']);
});

test('notes: Enter saves and goes on, empty and IME Enter save nothing; order stays', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await checkIn(page, 'OE0QXC', 'Lea');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Antenna changed.');
  await page.keyboard.press('Enter');
  await expect(notesOf(page)).toHaveCount(1);
  await expect(composer(page)).toBeFocused();
  await expect(composer(page)).toHaveValue('');
  await page.keyboard.press('Enter'); // empty: nothing
  await page.keyboard.type('Interference remains after the change.');
  // an Enter that confirms an IME composition is not a save
  await composer(page).evaluate(ta => ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true })));
  await page.keyboard.press('Enter');
  await expect.poll(() => values(notesOf(page))).toEqual(['Antenna changed.', 'Interference remains after the change.']);
  // typed characters never run commands
  await page.keyboard.type('jkmrnpxb?');
  await expect(composer(page)).toHaveValue('jkmrnpxb?');
  await expect(page.locator('#view-live')).toBeVisible();
  await page.keyboard.press('Enter');
  // correcting a note keeps its place
  await notesOf(page).first().click();
  await toEnd(notesOf(page).first());
  await page.keyboard.type(' (corrected)');
  await page.keyboard.press('Enter');
  await expect(composer(page)).toBeFocused();
  const expected = ['Antenna changed. (corrected)', 'Interference remains after the change.', 'jkmrnpxb?'];
  await expect.poll(() => values(notesOf(page))).toEqual(expected);
  // ... through a station change, collapse/expand and a reload
  await openStation(page, 'OE0QXC');
  await openStation(page, 'OE0QXB');
  await page.locator('#station-rounds section.round.current button.round-toggle').click();
  await page.locator('#station-rounds section.round.current button.round-toggle').click();
  await expect.poll(() => values(notesOf(page))).toEqual(expected);
  await expect(page.locator('#st-save')).toContainText('saved');
  await page.reload();
  await ready(page);
  await expect.poll(() => values(notesOf(page))).toEqual(expected);
});

// ---------- keyboard: every shortcut of the table, the Tab order ----------

// The shortcuts as the operators know them, written out here and not taken
// from js/keys.js: a key that is changed or lost there fails its test, a key
// added there fails the help test. [command, keys…]
const SHORTCUTS = [
  ['next', 'j', 'ArrowDown'],
  ['prev', 'k', 'ArrowUp'],
  ['open', 'Enter'],
  ['newNote', 'n'],
  ['insert', 'i'],
  ['flag', 'r'],
  ['myTurn', 'm'],
  ['nextSpeaker', '.'],
  ['prevSpeaker', ','],
  ['stActive', 'a'],
  ['stPaused', 'p'],
  ['stListening', 'l'],
  ['complete', 'x'],
  ['back', 'b'],
  ['search', '/'],
  ['help', '?'],
  ['escape', 'Escape'],
];
// One check per command. Each starts from the state `keyNet()` leaves: Live Notes, OE0QXB
// selected with its roster row focused (navigation mode).
const keyNet = async page => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB', 'OE0QXC']) await checkIn(page, c);
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await page.locator('#btn-ncs').click();
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Antenna changed.');
  await page.keyboard.press('Enter');
  await expect(notesOf(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXB' })).toBeFocused();
};
const active = page => page.locator('#roster li.active .call');
const statusOf = (page, call) => page.evaluate(c => globalThis.NETLOG_APP.sd.participants.find(p => p.call === c).status, call);
const noteRowOf = page => page.locator('#station-rounds li.note').first();
const KEY_CHECKS = {
  next: async (page, key) => { await page.keyboard.press(key); await expect(active(page)).toHaveText('OE0QXC'); },
  prev: async (page, key) => { await page.keyboard.press(key); await expect(active(page)).toHaveText('OE0QXA'); },
  open: async (page, key) => { await noteRowOf(page).focus(); await page.keyboard.press(key); await expect(notesOf(page).first()).toBeFocused(); },
  newNote: async (page, key) => {
    await page.locator('#tab-log').click(); // from any view of the session
    await expect(page.locator('#view-log')).toBeVisible();
    await page.keyboard.press(key);
    await expect(page.locator('#view-live')).toBeVisible();
    await expect(composer(page)).toBeFocused();
  },
  insert: async (page, key) => { await page.keyboard.press(key); await expect(composer(page)).toBeFocused(); },
  flag: async (page, key) => {
    await noteRowOf(page).focus(); await page.keyboard.press(key);
    await expect(noteRowOf(page)).toHaveClass(/flagged/);
    await expect(noteRowOf(page)).toHaveCSS('border-left-width', '4px'); // the bar that marks an open response
  },
  myTurn: async (page, key) => { await page.keyboard.press(key); await expect(page.locator('#view-turn')).toBeVisible(); },
  nextSpeaker: async (page, key) => { await page.keyboard.press(key); await expect(page.locator('#roster li.on-air .call')).not.toHaveText('OE0QXB'); },
  prevSpeaker: async (page, key) => { await page.keyboard.press(key); await expect(active(page)).toHaveText('OE0QXA'); },
  stActive: async (page, key) => {
    await page.locator('#btn-status-quick').click(); // paused
    await expect.poll(() => statusOf(page, 'OE0QXB')).toBe('paused');
    await page.locator('#roster li.active button.person').focus();
    await page.keyboard.press(key);
    await expect.poll(() => statusOf(page, 'OE0QXB')).toBe('active');
  },
  stPaused: async (page, key) => { await page.keyboard.press(key); await expect.poll(() => statusOf(page, 'OE0QXB')).toBe('paused'); },
  stListening: async (page, key) => { await page.keyboard.press(key); await expect.poll(() => statusOf(page, 'OE0QXB')).toBe('listening'); },
  complete: async (page, key) => {
    await noteRowOf(page).focus();
    await page.keyboard.press('r');
    await expect(noteRowOf(page)).toHaveClass(/flagged/);
    await page.keyboard.press('m');
    const item = page.locator('#turn-items > li').first();
    await item.focus();
    await page.keyboard.press(key);
    await expect(page.locator('#turn-items > li')).toHaveCount(0);
    await expect(page.locator('#turn-history-list li')).toHaveCount(1);
  },
  back: async (page, key) => {
    await page.keyboard.press('m');
    await expect(page.locator('#view-turn')).toBeVisible();
    await page.keyboard.press(key);
    await expect(page.locator('#view-live')).toBeVisible();
    await expect(page.locator('#roster button.person', { hasText: 'OE0QXB' })).toBeFocused();
  },
  search: async (page, key) => { await page.keyboard.press(key); await expect(page.locator('#search-q')).toBeFocused(); },
  help: async (page, key) => {
    await page.keyboard.press(key);
    await expect(page.locator('#help-dlg')).toBeVisible();
    // the help lists exactly these keys, in this order
    const shown = k => ({ ArrowDown: '↓', ArrowUp: '↑', Escape: 'Esc' }[k] || k);
    await expect(page.locator('#help-body table.keys').first().locator('tbody td:first-child'))
      .toHaveText(SHORTCUTS.map(([, ...keys]) => keys.map(shown).join(' / ')));
    // the link to the manual (docs/netlog-anleitung.md), next to Close
    const manual = page.locator('#help-manual');
    await expect(manual).toBeVisible();
    await expect(manual).toHaveAttribute('href', '../netlog-anleitung/');
    await expect(manual).toHaveText('Detailed manual with pictures, in German (online)');
    await page.keyboard.press('Escape');
    await expect(page.locator('#help-dlg')).toBeHidden();
    await expect(page.locator('#roster button.person', { hasText: 'OE0QXB' })).toBeFocused();
  },
  escape: async (page, key) => {
    await page.keyboard.press('i');
    await page.keyboard.type('half');
    await page.keyboard.press(key);
    await expect(page.locator('#mode-indicator')).toHaveText('Navigation');
    await expect(composer(page)).toHaveValue('half'); // the input stays
  },
};
for (const [cmd, ...keys] of SHORTCUTS) {
  for (const k of keys) {
    test(`keyboard: ${k} (${cmd})`, async ({ page }) => {
      await keyNet(page);
      await KEY_CHECKS[cmd](page, k);
    });
  }
}

test('keyboard: Ctrl+Z undoes, Ctrl+Shift+Z and Ctrl+Y redo outside text fields', async ({ page }) => {
  await keyNet(page);
  const n = () => page.evaluate(() => globalThis.NETLOG_APP.sd.notes.filter(x => !x.deleted).length);
  await page.keyboard.press('Control+z');
  await expect.poll(n).toBe(0);
  await page.keyboard.press('Control+Shift+Z');
  await expect.poll(n).toBe(1);
  await page.keyboard.press('Control+z');
  await expect.poll(n).toBe(0);
  await page.keyboard.press('Control+y');
  await expect.poll(n).toBe(1);
});

test('keyboard: Ctrl+Enter outside a text field hands over, in the notes and in My Turn', async ({ page }) => {
  await keyNet(page);
  const onAir = page.locator('#roster li.on-air .call');
  await expect(onAir).toHaveText('OE0QXB'); // it spoke: its note was typed
  await page.keyboard.press('Control+Enter');
  await expect(onAir).toHaveText('OE0QXA'); // a star net: back to the net control
  await page.keyboard.press('m');
  await expect(page.locator('#btn-handover')).toBeEnabled();
  await page.locator('#turn-title').focus();
  await page.keyboard.press('Control+Enter');
  await expect(onAir).toHaveText('OE0QXC');
});

// The Tab stops of a view, from "← All tools" to the footer's first link, by
// their id or the hook the code uses (never a look class). The lists were
// taken from the interface before its move to Bootstrap (#237).
const TAB_HEADER = ['home-link', 'btn-undo', 'st-summary', 'time=utc', 'time=local', 'lang=de', 'lang=en',
  'themeChoice=light', 'themeChoice=auto', 'themeChoice=dark', 'btn-help'];
const TAB_SIDEBAR = ['btn-sessions', 'strip', 'strip', 'person', 'btn-roster-down', 'mode=checkin', 'mode=comment', 'checkin-call', 'checkin-name', 'submit checkin-form',
  'tab-live', 'tab-log', 'tab-control'];
const TAB_ORDER = {
  live: [...TAB_HEADER, ...TAB_SIDEBAR,
    'btn-edit-identity', 'btn-status-quick', 'station-status', 'flag=reception', 'btn-ncs', 'a in station-links', 'a in station-links', 'a in station-links', 'a in station-links',
    'round-toggle', 'note-text', 'act=flag', 'act=task', 'act=move', 'act=delete', 'reply-text', 'item-done', 'composer', 'act=save-new', 'act=flag-new', 'btn-next'],
  control: [...TAB_HEADER, ...TAB_SIDEBAR,
    'act=open', 'status-sel', 'act=me', 'act=ncs',
    'act=open', 'status-sel', 'act=me', 'act=ncs', 'act=down',
    'act=open', 'status-sel', 'act=me', 'act=ncs', 'act=up',
    'btn-close-net', 'mode=checkin', 'mode=comment', 'ctl-add-call', 'ctl-add-name', 'ctl-add-status', 'ctl-add-me', 'ctl-add-ncs', 'submit ctl-add-form', 'rr-details',
    'se-own', 'se-name', 'se-repeater', 'se-freq', 'se-mode', 'se-style', 'btn-checkin-own',
    'btn-export-stations', 'btn-export-notes', 'btn-export-adif', 'btn-export-print', 'btn-export-roster-pdf', 'export-report-notes',
    'ev-time', 'ev-est', 'task-text', 'submit task-form'],
  series: [...TAB_HEADER, 'btn-new-session', 'btn-new-series', 'act=toggle-card', 'act=open', 'act=export', 'assign', 'act=delete',
    'profiles-group', 'btn-export-all', 'btn-import', 'btn-lists-open', 'btn-erase-all', 'a in offline-card'],
};
const stopName = () => {
  const e = document.activeElement;
  if (!e || e === document.body) return '';
  if (e.id) return e.id.replace(/^composer-.*/, 'composer');
  const hook = ['person', 'round-toggle', 'note-text', 'reply-text', 'item-done', 'status-sel', 'ev-time', 'ev-est'].find(c => e.classList.contains(c));
  if (hook) return hook;
  const d = e.dataset;
  if (d.act) return `act=${d.act}`;
  for (const k of ['time', 'lang', 'themeChoice', 'flag', 'mode']) if (d[k]) return `${k}=${d[k]}`;
  if (d.assign) return 'assign';
  if (e.closest('#speak-strip')) return 'strip';
  if (e.tagName === 'SUMMARY') return e.parentElement.id || 'profiles-group';
  if (e.form && e.type === 'submit') return `submit ${e.form.id}`;
  return `${e.tagName.toLowerCase()} in ${e.closest('[id]')?.id}`;
};
async function tabStops(page, browserName) {
  await page.locator('#home-link').focus();
  const out = [];
  while (out.length < 120) {
    const name = await page.evaluate(stopName);
    if (name === 'a in st-version') break;
    out.push(name);
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); // Safari: Option+Tab reaches links and buttons
  }
  return out;
}
test('keyboard: the Tab order of Live Notes, Net Control and Sessions & series', async ({ page, browserName }) => {
  await keyNet(page);
  await noteRowOf(page).focus();
  await page.keyboard.press('r'); // a reply field and its check box
  await expect(noteRowOf(page)).toHaveClass(/flagged/);
  expect(await tabStops(page, browserName)).toEqual(TAB_ORDER.live);
  await page.locator('#tab-control').click();
  await expect(page.locator('#view-control')).toBeVisible();
  expect(await tabStops(page, browserName)).toEqual(TAB_ORDER.control);
  await toSessions(page);
  await expect(page.locator('#view-series')).toBeVisible();
  expect(await tabStops(page, browserName)).toEqual(TAB_ORDER.series);
});

test('drafts: unfinished text comes back after a station switch and a reload', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXB');
  await checkIn(page, 'OE0QXC');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Half typed thought');
  await openStation(page, 'OE0QXC');
  await expect(composer(page)).toHaveValue('');
  await page.keyboard.type('Other station');
  await openStation(page, 'OE0QXB');
  await expect(composer(page)).toHaveValue('Half typed thought');
  await expect(page.locator('#st-save')).toContainText('draft kept');
  await page.reload();
  await ready(page);
  await expect(composer(page)).toHaveValue('Half typed thought');
  await openStation(page, 'OE0QXC');
  await expect(composer(page)).toHaveValue('Other station');
  // the caret comes back where it was (end of the text)
  expect(await composer(page).evaluate(ta => ta.selectionStart)).toBe('Other station'.length);
});

// A session with four rounds (round 2 empty), a flagged note in round 1,
// an after-net task, a personal point; plus an earlier session with an
// open response of its own.
async function fourRounds(page) {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Earlier session, open response');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.locator('#station-rounds li.note').first().focus();
  await page.keyboard.press('r');
  await expect(page.locator('#station-rounds li.note').first()).toHaveClass(/flagged/);
  // the session under test
  await toSessions(page);
  await startSession(page);
  for (const [c, n] of [['OE0QXB', 'Jonas'], ['OE0QXC', 'Lea'], ['OE0QXD', 'Felix']]) await checkIn(page, c, n);
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Interference persists after antenna change.');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.locator('#station-rounds li.note').first().focus();
  await page.keyboard.press('r');
  await page.locator('#station-rounds li.note').first().locator('textarea.reply-text').fill('Ask about common-mode current.');
  await page.locator('#station-rounds li.note').first().locator('textarea.reply-text').press('Enter');
  await openStation(page, 'OE0QXC');
  await page.keyboard.type('Send QSL card');
  await page.keyboard.press('Enter');
  await page.locator('#station-rounds li.note').first().getByRole('button', { name: 'After-net task for this note' }).click();
  await newRound(page); // 2: stays empty
  await newRound(page); // 3
  await openStation(page, 'OE0QXD');
  await page.keyboard.type('Antenna changed.');
  await page.keyboard.press('Enter');
  await openStation(page, 'OE0QXC');
  await page.keyboard.type('Plans a portable test.');
  await page.keyboard.press('Enter');
  await newRound(page); // 4
  await expect(page.locator('#round-indicator')).toHaveText('Round 4');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Round four note.');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
}

const queue = page => page.locator('#turn-items > li');

test('My Turn: round 1 response above the round 4 summary, points in, tasks and other sessions out', async ({ page }) => {
  await fourRounds(page);
  await page.keyboard.press('m');
  await expect(page.locator('#view-turn')).toBeVisible();
  await expect(page.locator('#turn-title')).toHaveText('My Turn — OE0QXZ — Round 4');
  await page.locator('#point-text').fill('Mention the next portable test.');
  await page.locator('#point-text').press('Enter');
  await expect(queue(page)).toHaveCount(2);
  // the newest on top: the point just added, then the response
  await expect(queue(page).nth(0)).toContainText('Personal talking point');
  await expect(queue(page).nth(1)).toContainText('OE0QXB');
  await expect(queue(page).nth(1)).toContainText('Interference persists after antenna change.');
  await expect(queue(page).nth(1).locator('textarea')).toHaveValue('Ask about common-mode current.');
  await expect(page.locator('#turn-items')).not.toContainText('Send QSL card');
  await expect(page.locator('#turn-items')).not.toContainText('Earlier session');
  // the responses come before the round notes on the page
  const [qy, sy] = await Promise.all([page.locator('#turn-items').boundingBox(), page.locator('#sum-groups').boundingBox()]);
  expect(qy.y).toBeLessThan(sy.y);
  // both rounds at once (round 4 current, round 3 previous), by station,
  // each note marked with its round; no switching
  await expect(page.locator('#sum-topic')).toHaveText('Round 4 (current) · Round 3 (previous)');
  await expect(page.locator('#sum-groups')).toContainText('Round four note.');
  await expect(page.locator('#sum-groups')).toContainText('Plans a portable test.');
  const prevNote = page.locator('#sum-groups li.sum-note', { hasText: 'Plans a portable test.' });
  await expect(prevNote).toHaveClass(/previous/);
  await expect(prevNote.locator('.sum-round')).toHaveText('R3');
  await expect(prevNote.locator('.sum-round')).toHaveAttribute('title', 'previous round 3');
  await expect(page.locator('#sum-groups li.sum-note', { hasText: 'Round four note.' }).locator('.sum-round')).toHaveText('R4');
  // prepared replies are not repeated in the summary
  await expect(page.locator('#sum-groups')).not.toContainText('common-mode');
  const before = await queue(page).allTextContents();
  await page.locator('#turn-title').focus();
  await page.keyboard.press('p'); // no longer a command: nothing changes
  expect(await queue(page).allTextContents()).toEqual(before);
  await expect(page.locator('#sum-topic')).toHaveText('Round 4 (current) · Round 3 (previous)');
  // manual order: the response moves above the point, with a button
  await queue(page).nth(1).getByRole('button', { name: /Move up/ }).click();
  await expect(queue(page).nth(0)).toContainText('Interference persists');
  // in the first round there is no previous one
  // (the round list in Net Control is gone: make round 1 current through the app's own operation)
  await page.evaluate(async () => { const { setCurrentRound } = await import('./js/ops.js'); const a = globalThis.NETLOG_APP; await a.act(store => setCurrentRound(store, a.ctx(), a.sd.rounds.slice().sort((x, y) => x.number - y.number)[0].id)); });
  await page.keyboard.press('m'); // My Turn (the Notes tab opens it for my own station)
  await expect(page.locator('#sum-topic')).toHaveText('Round 1 (current) · no previous round yet');
});

test('My Turn: Enter opens the source, b comes back to the same place; x completes, End Turn clears', async ({ page }) => {
  await fourRounds(page);
  await page.keyboard.press('m');
  await expect(page.locator('#view-turn')).toBeVisible();
  await queue(page).first().focus();
  await page.keyboard.press('Enter');
  // the source: OE0QXB, round 1 expanded, the note focused
  await expect(page.locator('#view-live')).toBeVisible();
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#station-rounds li.note:focus textarea.note-text')).toHaveValue('Interference persists after antenna change.');
  await page.keyboard.press('b');
  await expect(page.locator('#view-turn')).toBeVisible();
  await expect(queue(page).first()).toBeFocused();
  // the station link with the pointer does the same, the checkbox does not navigate
  await queue(page).first().locator('input.turn-done').click();
  await expect(page.locator('#view-turn')).toBeVisible();
  // an answered item leaves the list and goes to the collapsed "Answered" list, where it can be reopened
  await expect(queue(page)).toHaveCount(0);
  await expect(page.locator('#turn-history-summary')).toHaveText('Answered (1)');
  await page.locator('#turn-history-summary').click();
  await page.locator('#turn-history-list').getByRole('button', { name: 'Reopen' }).click();
  await expect(queue(page)).toHaveCount(1);
  await expect(page.locator('#turn-history')).toBeHidden();
  // x completes the focused item; it stays answered through a reload
  await queue(page).first().focus();
  await page.keyboard.press('x');
  await expect(queue(page)).toHaveCount(0);
  await expect(page.locator('#tab-turn-count')).toHaveText('');
  await page.reload();
  await ready(page);
  await expect(page.locator('#view-turn')).toBeVisible();
  await expect(queue(page)).toHaveCount(0);
  await expect(page.locator('#turn-history-summary')).toHaveText('Answered (1)');
  await page.locator('#btn-end-turn').click();
  await expect(queue(page)).toHaveCount(0);
  await expect(page.locator('#turn-history-summary')).toHaveText('Answered (1)');
  await expect(page.locator('#round-indicator')).toHaveText('Round 4');
});

// ---------- NCS, log, search, correction, undo ----------

test('net control: keyboard handover, history with old/new, time correction, undo; no round from it', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXA', 'Mira');
  await checkIn(page, 'OE0QXB', 'Jonas');
  await openStation(page, 'OE0QXA');
  await page.locator('#btn-ncs').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#btn-ncs')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#roster li', { hasText: 'OE0QXA' }).locator('.pill.ncs')).toHaveText('NCS');
  await page.locator('#tab-control').click();
  await page.getByRole('button', { name: /Net control: OE0QXB/ }).press('Enter');
  await expect(page.locator('#ncs-current')).toHaveText('Net control: OE0QXB · Jonas');
  await expect(page.locator('#roster .pill.ncs')).toHaveCount(1);
  await expect(page.locator('#ncs-history li .ev-what')).toHaveText(['— → OE0QXA', 'OE0QXA → OE0QXB']);
  const time = page.locator('#ncs-history li').nth(1).locator('input.ev-time');
  await time.fill('19:05');
  await page.locator('#ncs-history li').nth(1).locator('input.ev-est').check();
  await expect(page.locator('#st-save')).toContainText('saved');
  await page.reload();
  await ready(page);
  await expect(page.locator('#ncs-history li').nth(1).locator('input.ev-time')).toHaveValue('19:05');
  await expect(page.locator('#ncs-history li').nth(1).locator('input.ev-est')).toBeChecked();
  // undo the estimate flag and the time correction, then the handover
  await page.locator('#btn-undo').click();
  await expect(page.locator('#ncs-history li').nth(1).locator('input.ev-est')).not.toBeChecked();
  await page.locator('#tab-control').focus();
  await page.keyboard.press('Control+z');
  await expect(page.locator('#ncs-history li').nth(1).locator('input.ev-time')).not.toHaveValue('19:05');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#ncs-current')).toHaveText('Net control: OE0QXA · Mira');
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator('#ncs-current')).toHaveText('Net control: OE0QXB · Jonas');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.rounds.length)).toBe(1);
});

test('presence: late check-in, pause, checkout, reentry; reorders keep the speaking history', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { round: 2 });
  await checkIn(page, 'OE0QXA');
  await checkIn(page, 'OE0QXB');
  // round-robin: no net control needed for the speaking turn below
  await page.locator('#tab-control').click();
  await page.locator('#se-style').selectOption('circle');
  await page.locator('#tab-live').click();
  await openStation(page, 'OE0QXB');
  await page.locator('#btn-next').click(); // a speaking turn
  await page.keyboard.press('Escape');
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await page.locator('#station-status').selectOption('paused');
  await page.locator('#station-status').selectOption('out');
  await page.locator('#station-status').selectOption('active');
  await page.locator('#btn-edit-identity').click();
  await expect(page.locator('#presence-list li')).toHaveCount(2);
  const before = await page.evaluate(() => JSON.stringify(globalThis.NETLOG_APP.sd.contributions.map(c => [c.id, c.participantId, c.roundId, c.seq])));
  await page.getByRole('button', { name: 'Move OE0QXB up' }).click();
  await page.locator('#tab-control').click();
  await page.locator('#order-list li').nth(1).getByRole('button', { name: 'Move OE0QXA up' }).click();
  await page.getByRole('button', { name: /Net control: OE0QXA/ }).click();
  expect(await page.evaluate(() => JSON.stringify(globalThis.NETLOG_APP.sd.contributions.map(c => [c.id, c.participantId, c.roundId, c.seq])))).toBe(before);
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.rounds.length)).toBe(1);
  // a late arrival in round 3
  await newRound(page);
  await checkIn(page, 'OE0QXC');
  expect(await page.evaluate(() => { const a = globalThis.NETLOG_APP; const p = a.sd.participants.find(x => x.call === 'OE0QXC'); return p.checkinRoundId === a.s.currentRoundId; })).toBe(true);
});

test('Continuous Log: the same notes, in order; edits show in Live Notes; bulk move and undo', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB', 'OE0QXC']) await checkIn(page, c);
  for (const [c, text] of [['OE0QXA', 'first'], ['OE0QXB', 'second'], ['OE0QXA', 'third']]) {
    await openStation(page, c);
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
  }
  await page.locator('#tab-log').click();
  const rows = page.locator('#log-rounds li.note textarea.note-text');
  await expect.poll(() => values(rows)).toEqual(['first', 'second', 'third']);
  await expect(page.locator('#log-rounds li.note .station')).toHaveText(['OE0QXA', 'OE0QXB', 'OE0QXA']);
  // edit in the log
  await rows.nth(1).click();
  await toEnd(rows.nth(1));
  await page.keyboard.type(' (log edit)');
  await page.keyboard.press('Enter');
  await expect(page.locator('#log-rounds li.note').nth(1)).toBeFocused();
  // the station link opens Live Notes at the note; b comes back
  await page.locator('#log-rounds li.note').nth(1).locator('.station').click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect.poll(() => values(notesOf(page))).toEqual(['second (log edit)']);
  await page.keyboard.press('b');
  await expect(page.locator('#view-log')).toBeVisible();
  // select two notes and move them to OE0QXC
  await page.locator('#btn-log-select').click();
  await page.locator('#log-rounds li.note').nth(0).locator('input.note-select').check();
  await page.locator('#log-rounds li.note').nth(2).locator('input.note-select').check();
  await expect(page.locator('#log-selected')).toHaveText('2 notes selected');
  await page.locator('#btn-log-move').click();
  await page.locator('#move-station').selectOption({ label: 'OE0QXC' });
  await page.locator('#move-form button[value=ok]').click();
  await expect(page.locator('#log-rounds li.note .station')).toHaveText(['OE0QXC', 'OE0QXB', 'OE0QXC']);
  await expect.poll(() => values(rows)).toEqual(['first', 'second (log edit)', 'third']);
  await page.locator('#btn-undo').click();
  await expect(page.locator('#log-rounds li.note .station')).toHaveText(['OE0QXA', 'OE0QXB', 'OE0QXA']);
});

test('search: history and collapsed rounds, Enter opens the exact match, b returns with the draft', async ({ page }) => {
  await open(page, { lang: 'en' });
  // an earlier session with the text to find
  await startSession(page);
  await checkIn(page, 'OE0QXC', 'Lea');
  await openStation(page, 'OE0QXC');
  await page.keyboard.type('Plans a portable test on the Kahlenberg.');
  await page.keyboard.press('Enter');
  await toSessions(page);
  // the current one: a note in a round that will be collapsed, and a draft
  await startSession(page);
  await checkIn(page, 'OE0QXB');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Interference with the beam antenna.');
  await page.keyboard.press('Enter');
  await newRound(page);
  await newRound(page);
  await newRound(page);
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('unfinished draft');
  const session = await page.evaluate(() => globalThis.NETLOG_APP.s.id);
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await expect(page.locator('#search-dlg')).toBeVisible();
  await page.keyboard.type('beam');
  await expect(page.locator('#search-results li')).toHaveCount(1);
  await expect(page.locator('#search-results li')).toContainText('Round 1 · OE0QXB · note');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#station-rounds li.note.highlight textarea.note-text')).toBeFocused();
  await expect(page.locator('#station-rounds li.note.highlight textarea.note-text')).toHaveValue('Interference with the beam antenna.');
  // history: in all sessions
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await page.locator('#search-scope').selectOption('all');
  await page.locator('#search-q').fill('kahlenberg');
  await expect(page.locator('#search-results li')).toHaveCount(1);
  await page.locator('#search-results button').first().click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXC');
  await expect(page.locator('#station-rounds li.note.highlight textarea.note-text')).toBeFocused();
  expect(await page.evaluate(() => globalThis.NETLOG_APP.s.id)).not.toBe(session);
  await page.keyboard.press('Escape');
  await page.keyboard.press('b');
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.s.id)).toBe(session);
  await page.keyboard.press('b');
  await expect(composer(page)).toHaveValue('unfinished draft');
});

test('a partial callsign resolved to a station already checked in: preview, merge, undo', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await checkIn(page, 'OE0QX?');
  await openStation(page, 'OE0QX?');
  await page.keyboard.type('heard only partly');
  await page.keyboard.press('Enter');
  await page.locator('#btn-edit-identity').click();
  await page.locator('#identity-call').fill('OE0QXB');
  await page.locator('#identity-call').press('Enter');
  await expect(page.locator('#merge-dlg')).toBeVisible();
  await expect(page.locator('#merge-preview')).toContainText('notes moving over: 1');
  await page.locator('#merge-form button[value=merge]').click();
  await expect(roster(page)).toHaveText(['OE0QXB']);
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect.poll(() => values(notesOf(page))).toEqual(['heard only partly']);
  await page.locator('#btn-undo').click();
  await expect(roster(page)).toHaveText(['OE0QXB', 'OE0QX?']);
});

// ---------- backup, recovery, offline, privacy, links ----------


async function oneNote(page, text = 'A note to keep.') {
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect.poll(() => values(notesOf(page))).toEqual([text]);
}

// Netlog's settings in localStorage: "erase all" removes them, except the
// Wavelog address (shared with the Wavelog import page).
const SETTING_KEYS = ['own-call', 'lang', 'time', 'keys', 'ui', 'series-open', 'expanded', 'wavelog'].map(k => `oe1ebg-netlog-${k}`);
const ERASED_SETTINGS = Object.fromEntries(SETTING_KEYS.map(k => [k, k === 'oe1ebg-netlog-wavelog' ? 'https://wavelog.example/' : null]));
const setSettings = () => {
  localStorage.setItem('oe1ebg-netlog-wavelog', 'https://wavelog.example/');
  localStorage.setItem('oe1ebg-netlog-time', 'local');
  localStorage.setItem('oe1ebg-netlog-keys', JSON.stringify({ flag: 'Ctrl+Shift+K' }));
  localStorage.setItem('oe1ebg-netlog-expanded', '5');
  localStorage.setItem('oe1ebg-netlog-series-open', '{"x":true}');
};
const readSettings = page => page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), SETTING_KEYS);

test('backup: export, erase everything, import back; the same file again changes nothing; bad files change nothing', async ({ page }) => {
  await open(page, { lang: 'en' });
  await oneNote(page);
  await toSessions(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-export-all').click()]);
  await expect(page.locator('#data-msg')).toContainText('Download of the backup (JSON) started');
  expect(dl.suggestedFilename()).toMatch(/^\d{4}-\d{2}-\d{2}_netlog_backup\.json$/);
  const file = await dl.path();
  await page.evaluate(setSettings);
  const asked = [];
  page.on('dialog', d => { asked.push(d.message()); d.accept(); });
  await page.locator('#btn-erase-all').click();
  await expect(page.locator('#data-msg')).toHaveText('All Netlog data on this device was erased.');
  await expect(page.locator('#series-list .session-row')).toHaveCount(0);
  expect(asked[0]).toContain('and also the Netlog settings and your own callsign? The Wavelog address stays.');
  expect(await readSettings(page)).toEqual(ERASED_SETTINGS);
  await page.locator('#import-file').setInputFiles(file);
  await expect(page.locator('#data-msg')).toContainText('Imported: 1 sessions');
  await page.locator('#series-list button[data-act=open]').first().click();
  await expect(roster(page)).toHaveText(['OE0QXB']);
  await openStation(page, 'OE0QXB');
  await expect.poll(() => values(notesOf(page))).toEqual(['A note to keep.']);
  await toSessions(page);
  await page.locator('#import-file').setInputFiles(file);
  await expect(page.locator('#data-msg')).toContainText('1 already here unchanged');
  await expect(page.locator('#series-list .session-row')).toHaveCount(1);
  // a file that is no backup / a damaged one: refused, nothing changes
  const dir = await mkdtemp(pathJoin(tmpdir(), 'netlog-'));
  const bad = pathJoin(dir, 'bad.json');
  await writeFile(bad, '{"format":"oe1ebg-netlog-backup","version":1,"schema":1,"stores":{"notes":[{"id":"n","eventId":"nowhere","text":"x"}]}}');
  await page.locator('#import-file').setInputFiles(bad);
  await expect(page.locator('#data-msg')).toContainText('damaged or incomplete');
  const notJson = pathJoin(dir, 'x.json');
  await writeFile(notJson, 'not json');
  await page.locator('#import-file').setInputFiles(notJson);
  await expect(page.locator('#data-msg')).toHaveText('Not imported: this is not a JSON file. Nothing was changed.');
  await expect(page.locator('#series-list .session-row')).toHaveCount(1);
});

test('erase all, in German: the question names what stays; the own callsign and the settings go; another open tab uses the default shortcuts again', async ({ page, context }) => {
  await open(page, { lang: 'de' });
  const defaultKey = await page.evaluate(() => globalThis.NETLOG_APP.editKeyText('flag'));
  await startSession(page);
  await toSessions(page);
  await page.evaluate(setSettings);
  const other = await context.newPage();
  await other.goto('tools/netlog/');
  await ready(other);
  expect(await other.evaluate(() => globalThis.NETLOG_APP.editKeyText('flag'))).not.toBe(defaultKey);
  const asked = [];
  page.on('dialog', d => { asked.push(d.message()); d.accept(); });
  await page.locator('#btn-erase-all').click();
  await expect(page.locator('#data-msg')).toHaveText('Alle Netlog-Daten auf diesem Gerät wurden gelöscht.');
  expect(asked).toHaveLength(2);
  expect(asked[0]).toContain('dazu die Netlog-Einstellungen und das eigene Rufzeichen? Die Wavelog-Adresse bleibt.');
  await expect.poll(() => other.evaluate(() => globalThis.NETLOG_APP.editKeyText('flag'))).toBe(defaultKey);
  expect(await readSettings(page)).toEqual(ERASED_SETTINGS);
  await other.close();
});

test('a failed save keeps the text, never says saved, and saving again works', async ({ page, problems }) => {
  await open(page, { lang: 'en' });
  await oneNote(page);
  await page.evaluate(() => {
    globalThis.__tx = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function () { throw new DOMException('quota', 'QuotaExceededError'); };
  });
  await page.keyboard.type('Must not be lost.');
  await page.keyboard.press('Enter');
  await expect(page.locator('#st-save')).toHaveText('NOT SAVED');
  await expect(page.locator('#banner')).toContainText('browser storage is full');
  await expect(composer(page)).toHaveValue('Must not be lost.');
  await expect.poll(() => values(notesOf(page))).toEqual(['A note to keep.']);
  await page.evaluate(() => { IDBDatabase.prototype.transaction = globalThis.__tx; });
  await composer(page).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => values(notesOf(page))).toEqual(['A note to keep.', 'Must not be lost.']);
  await expect(page.locator('#st-save')).toContainText('saved');
  for (let i = problems.length - 1; i >= 0; i--) if (/QuotaExceededError: quota/.test(problems[i])) problems.splice(i, 1);
});

test('without IndexedDB: works in memory, says nothing is stored, offers an export', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(globalThis, 'indexedDB', { value: undefined }); });
  await open(page, { lang: 'en' });
  await expect(page.locator('#storage-banner')).toContainText('NOTHING is saved');
  await expect(page.locator('#st-save')).toHaveText('NOT STORED (memory only)');
  await expect(page.locator('#st-backend')).toHaveText('memory only, not saved');
  await oneNote(page, 'kept in memory');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-memory-export').click()]);
  expect(JSON.parse(await readFile(await dl.path(), 'utf8')).stores.notes[0].text).toBe('kept in memory');
});

test('a database of a newer version is left alone: memory mode, the records stay', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'IndexedDB version handling: Chromium is enough');
  await open(page, { lang: 'en' });
  await oneNote(page);
  // another (newer) Netlog upgraded the database
  await page.evaluate(() => new Promise((resolve, reject) => {
    const r = indexedDB.open('oe1ebg-netlog', 99);
    r.onsuccess = () => { r.result.close(); resolve(); };
    r.onerror = () => reject(r.error);
  }));
  await page.reload();
  await ready(page);
  await expect(page.locator('#storage-banner')).toContainText('A newer version of Netlog has updated the data on this device');
  await expect(page.locator('#st-save')).toHaveText('NOT STORED (memory only)');
  const kept = await page.evaluate(() => new Promise(resolve => {
    const r = indexedDB.open('oe1ebg-netlog', 99);
    r.onsuccess = () => {
      const tx = r.result.transaction('notes').objectStore('notes').getAll();
      tx.onsuccess = () => { resolve(tx.result.map(n => n.text)); r.result.close(); };
    };
  }));
  expect(kept).toEqual(['A note to keep.']);
});

test('offline after the install: reload, notes, search, My Turn, net control, backup', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers: Chromium only');
  await open(page, { lang: 'en' });
  await expect(page.locator('#st-offline')).toHaveText('offline ready ✓', { timeout: 45_000 });
  await oneNote(page, 'Before going offline.');
  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#station-links')).toBeHidden();
  await composer(page).focus();
  await page.keyboard.type('Written offline.');
  await page.keyboard.press('Enter');
  await expect.poll(() => values(notesOf(page))).toEqual(['Before going offline.', 'Written offline.']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await page.keyboard.type('offline');
  await expect(page.locator('#search-results li')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await page.keyboard.press('m');
  await expect(page.locator('#view-turn')).toBeVisible();
  await page.locator('#tab-control').click();
  await page.getByRole('button', { name: /Net control: OE0QXB/ }).click();
  await expect(page.locator('#ncs-current')).toContainText('OE0QXB');
  await toSessions(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-export-all').click()]);
  expect(await dl.path()).toBeTruthy();
  await context.setOffline(false);
});

test('privacy: remove and restore a station, erase it for good; lookup links only for real callsigns', async ({ page }) => {
  await open(page, { lang: 'en' });
  await oneNote(page);
  await expect(page.locator('#station-links a')).toHaveText(['QRZ.com ↗', 'HamQTH ↗', 'QRZCQ ↗', 'APRS.fi ↗']);
  await expect(page.locator('#station-links a').first()).toHaveAttribute('href', 'https://www.qrz.com/db/OE0QXB');
  await expect(page.locator('#station-links a').first()).toHaveAttribute('rel', 'noopener noreferrer');
  await checkIn(page, 'OE0QX?');
  await openStation(page, 'OE0QX?');
  await expect(page.locator('#station-links')).toBeHidden();
  await openStation(page, 'OE0QXB');
  page.on('dialog', d => d.accept());
  await page.locator('#btn-edit-identity').click();
  await page.locator('#btn-remove-station').click();
  await expect(roster(page)).toHaveText(['OE0QX?']);
  await page.locator('#tab-control').click();
  await page.getByRole('button', { name: 'Restore OE0QXB' }).click();
  await expect(roster(page)).toHaveText(['OE0QXB', 'OE0QX?']);
  await page.locator('#tab-live').click();
  await openStation(page, 'OE0QXB');
  await page.locator('#btn-remove-station').click();
  await page.locator('#tab-control').click();
  await page.getByRole('button', { name: 'Erase OE0QXB and everything recorded about it permanently' }).click();
  await expect(page.locator('#removed-list')).toHaveText('No removed stations.');
  expect(await page.evaluate(async () => (await globalThis.NETLOG_APP.store.getAll('notes')).length)).toBe(0);
});

test('Net Control: the roster report is collapsed, then shows the table and the presence timeline', async ({ page }) => {
  await open(page, { lang: 'en' });
  await oneNote(page);
  await checkIn(page, 'OE0QXC');
  await page.locator('#tab-control').click();
  await expect(page.locator('#rr-details')).not.toHaveAttribute('open', '');
  await expect(page.locator('.rr-table')).toHaveCount(0);
  await page.locator('#rr-details summary').click();
  await expect(page.locator('.rr-table tbody tr')).toHaveCount(await page.locator('#order-list > li').count());
  await expect(page.locator('.rr-table tbody tr').first()).toContainText('OE0QX');
  await expect(page.locator('svg.rr-chart')).toHaveAttribute('role', 'img');
  await expect(page.locator('svg.rr-chart rect.rr-bar').first()).toBeVisible();
  await expect(page.locator('.rr-legend li')).toHaveCount(6);
});

// ---------- time display, callsign list ----------

test('times in UTC or local time, always labelled; a handover typed in local time is stored in UTC', async ({ page }) => {
  await open(page, { lang: 'en' });
  await oneNote(page);
  const noteTime = page.locator('#station-rounds li.note .note-lead .time').first();
  await expect(noteTime).toHaveText(/^\d{2}:\d{2} UTC$/);
  await expect(page.locator('#clock-zone')).toHaveText('UTC');
  await page.locator('#time-toggle button[data-time=local]').click();
  await expect(page.locator('#time-toggle button[data-time=local]')).toHaveAttribute('aria-pressed', 'true');
  // the test browsers run in Europe/Vienna
  await expect(noteTime).toHaveText(/^\d{2}:\d{2}$/); // no zone name in local-time lines
  await expect(page.locator('#clock-zone')).toHaveText(/^(CEST|CET)$/);
  await expect(page.locator('#st-save')).toHaveText(/ (CEST|CET)$/);
  await expect(page.locator('#time-toggle button[data-time=local]')).toHaveText(/^Europe\/Vienna \((CEST|CET)\)$/);
  // the zone name follows the interface language
  await page.locator('#lang-toggle button[data-lang=de]').click();
  await expect(page.locator('#clock-zone')).toHaveText(/^(MESZ|MEZ)$/);
  await expect(noteTime).toHaveText(/^\d{2}:\d{2}$/);
  await expect(page.locator('#time-toggle button[data-time=local]')).toHaveText(/^Europe\/Vienna \((MESZ|MEZ)\)$/);
  await page.locator('#lang-toggle button[data-lang=en]').click();
  await expect(page.locator('#clock-zone')).toHaveText(/^(CEST|CET)$/);
  // a handover time typed in local time
  await page.locator('#btn-ncs').click();
  await page.locator('#tab-control').click();
  const time = page.locator('#ncs-history li input.ev-time');
  await expect(page.locator('#ncs-history li label:has(.ev-time) span')).toHaveText(/^Time \((CEST|CET)\)$/);
  await time.fill('21:05');
  await time.press('Enter');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_APP.sd.events.find(e => e.type === 'ncs').time.iso.slice(11, 16))).toMatch(/^(19|20):05$/);
  // the choice is kept; back to UTC shows the stored time
  await page.reload();
  await ready(page);
  await expect(page.locator('#ncs-history li input.ev-time')).toHaveValue('21:05');
  await page.locator('#time-toggle button[data-time=utc]').click();
  await expect(page.locator('#ncs-history li input.ev-time')).toHaveValue(/^(19|20):05$/);
});

// A synthetic stand-in for the shared callsign list (no real people).
const CALLBOOK = { stand: '2026-09-10', source: 'test', fields: ['call', 'name', 'location'], calls: [['OE0QXB', 'Jonas Test', 'Musterdorf'], ['OE0QXC', 'Lea Probe', 'Beispielstadt']] };

test('the callsign list fills name and QTH at check-in and when a partial callsign is resolved', async ({ page }) => {
  // a page route (it takes precedence over the fixture's catch-all)
  await page.route('**/shared/data/callsigns-oe.json', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CALLBOOK) }));
  await open(page, { lang: 'en' });
  await expect(page.locator('#st-callbook')).toContainText('as of 2026-09-10, 2 callsigns');
  await startSession(page);
  await page.locator('#checkin-call').fill('OE0QXB');
  await expect(page.locator('#checkin-info')).toHaveText('Callsign list: Jonas Test · Musterdorf');
  await page.locator('#checkin-call').press('Enter');
  await page.locator('#checkin-name').press('Enter');
  await expect(page.locator('#roster li', { hasText: 'OE0QXB' })).toContainText('Jonas Test');
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await page.locator('#btn-edit-identity').click();
  await expect(page.locator('#det-qth')).toHaveValue('Musterdorf');
  // a name typed by hand is kept
  await page.locator('#checkin-call').fill('OE0QXC');
  await page.locator('#checkin-name').fill('Lea');
  await page.locator('#checkin-name').press('Enter');
  await expect(page.locator('#roster li', { hasText: 'OE0QXC' })).toContainText('Lea');
  await expect(page.locator('#roster li', { hasText: 'OE0QXC' })).not.toContainText('Probe');
  // a partial callsign: the list suggests what fits; resolving fills the rest
  await page.locator('#checkin-call').fill('OE0QX?');
  await expect(page.locator('#checkin-pop')).toContainText('callsign list');
  await page.locator('#checkin-name').press('Enter');
  await page.locator('#roster button.person', { hasText: 'OE0QX?' }).click();
  await page.locator('#btn-edit-identity').click();
  await page.locator('#identity-call').fill('OE0QXD');
  await expect(page.locator('#identity-info')).toHaveText('');
  // searching by name
  await page.locator('#identity-call').fill('probe');
  await expect(page.locator('#identity-pop button')).toContainText(['OE0QXC']);
});

test('check-in: a complete known callsign comes first and fills the name; prefixes suggest profiles and earlier sessions; a typed name stays', async ({ page }) => {
  await page.route('**/shared/data/callsigns-oe.json', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CALLBOOK) }));
  await open(page, { lang: 'en' });
  // an earlier session: two stations known only from it, one also saved as a profile
  await page.evaluate(async () => {
    const ops = await import('./js/ops.js');
    const app = globalThis.NETLOG_APP;
    const { store, tab } = app;
    const s1 = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, date: '2026-10-02' });
    const ctx = { sessionId: s1.id, tab };
    await ops.claimSession(store, s1.id, tab);
    await ops.addParticipant(store, ctx, { call: 'OE0QXD', name: 'Dora' });
    await ops.addParticipant(store, ctx, { call: 'OE0QXE', name: 'Emil' });
    await ops.addParticipant(store, ctx, { call: 'OE0QXF', name: 'Fritz' });
    const b = await ops.addParticipant(store, ctx, { call: 'OE0QXB', name: 'Jonny' });
    await ops.saveProfile(store, ctx, b.id);
    await app.reload();
  });
  await expect(page.locator('#st-callbook')).toContainText('2 callsigns');
  await startSession(page);
  const call = page.locator('#checkin-call');
  const name = page.locator('#checkin-name');
  const first = page.locator('#checkin-pop button').first();
  const row = c => page.locator('#roster li', { hasText: c });

  // from the callsign list: listed first, the name filled before submit
  await call.fill('OE0QXC');
  await expect(first).toContainText('OE0QXC');
  await expect(name).toHaveValue('Lea Probe');
  await call.press('Enter');
  await name.press('Enter');
  await expect(row('OE0QXC')).toContainText('Lea Probe');

  // known only from an earlier session
  await call.fill('OE0QXD');
  await expect(first).toContainText('OE0QXD');
  await expect(first).toContainText('earlier session');
  await expect(name).toHaveValue('Dora');
  await call.press('Enter');
  await name.press('Enter');
  await expect(row('OE0QXD')).toContainText('Dora');

  // a profile goes before the callsign list
  await call.fill('OE0QXB');
  await expect(name).toHaveValue('Jonny');
  // the name follows the callsign until the operator types one
  await call.fill('OE0QXC');
  await expect(name).toHaveValue('Lea Probe');
  await call.fill('OE0QXQ');
  await expect(name).toHaveValue('');
  await name.fill('Bernd');
  await call.fill('OE0QXC');
  await expect(name).toHaveValue('Bernd');
  await page.locator('#checkin-pop button', { hasText: 'OE0QXC' }).first().click();
  await expect(name).toHaveValue('Bernd');
  await name.fill('');

  // a partial callsign: the beginning finds profiles and earlier sessions too; Enter never picks
  await call.fill('OE0QX');
  for (const c of ['OE0QXB', 'OE0QXC', 'OE0QXD', 'OE0QXE']) await expect(page.locator('#checkin-pop')).toContainText(c);
  await expect(name).toHaveValue('');
  await call.press('Enter');
  await expect(call).toHaveValue('OE0QX');
  await expect(name).toBeFocused();
  await call.fill('');

  // a filled-in name the operator deletes stays deleted
  await call.fill('OE0QXB');
  await expect(name).toHaveValue('Jonny');
  await name.fill('');
  await name.press('Enter');
  await expect(row('OE0QXB')).toBeVisible();
  await expect(row('OE0QXB')).not.toContainText(/Jonny|Jonas/);

  // the correction panel does the same
  await checkIn(page, 'OE0QX?');
  await page.locator('#roster button.person', { hasText: 'OE0QX?' }).click();
  await page.locator('#btn-edit-identity').click();
  await page.locator('#identity-call').fill('OE0QXE');
  await expect(page.locator('#identity-pop button').first()).toContainText('OE0QXE');
  await expect(page.locator('#identity-name')).toHaveValue('Emil');
  await page.locator('#identity-call').press('Enter');
  await expect(row('OE0QXE')).toContainText('Emil');

  // ... keeps a typed name and a deleted name deleted
  await checkIn(page, '?QXF');
  await page.locator('#roster button.person', { hasText: '?QXF' }).click();
  await page.locator('#btn-edit-identity').click();
  await page.locator('#identity-call').fill('OE0QXF');
  await expect(page.locator('#identity-name')).toHaveValue('Fritz');
  await page.locator('#identity-name').fill('Ida');
  await page.locator('#identity-call').fill('OE0QXD');
  await expect(page.locator('#identity-name')).toHaveValue('Ida');
  await page.locator('#identity-call').fill('OE0QXF');
  await page.locator('#identity-name').fill('');
  await page.locator('#identity-name').press('Enter');
  await expect(row('OE0QXF')).toBeVisible();
  await expect(row('OE0QXF')).not.toContainText('Fritz');
});

test('check-in and correction: typing replaces a filled-in name; no suggestions of an earlier station', async ({ page, hasTouch }) => {
  await page.route('**/shared/data/callsigns-oe.json', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CALLBOOK) }));
  await open(page, { lang: 'en' });
  await expect(page.locator('#st-callbook')).toContainText('2 callsigns');
  await startSession(page);
  const call = page.locator('#checkin-call');
  const name = page.locator('#checkin-name');
  const pop = page.locator('#checkin-pop');

  // Enter goes to the filled-in name; what the operator types replaces it
  await call.fill('OE0QXC');
  await expect(name).toHaveValue('Lea Probe');
  await call.press('Enter');
  await expect(name).toBeFocused();
  await page.keyboard.type('Lena');
  await expect(name).toHaveValue('Lena');
  await name.press('Enter');
  await expect(page.locator('#roster li', { hasText: 'OE0QXC' })).toContainText('Lena');
  // the emptied callsign field shows no suggestions of the station just checked in
  await expect(call).toBeFocused();
  await expect(pop).toBeHidden();
  await expect(call).toHaveAttribute('aria-expanded', 'false');
  // also after a click or tap on the name (WebKit drops the selection on release)
  await call.fill('OE0QXC');
  await expect(name).toHaveValue('Lea Probe');
  await call.press('Escape');
  await expect(pop).toBeHidden();
  await (hasTouch ? name.tap() : name.click());
  await expect(name).toBeFocused();
  await page.keyboard.type('Lena');
  await expect(name).toHaveValue('Lena');
  // a second click places the caret as usual
  await (hasTouch ? name.tap() : name.click());
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  await expect(name).toHaveValue('Lena!');
  await name.fill('');

  // the correction panel: no suggestions or list entry of an earlier edit
  await checkIn(page, 'OE0QX?');
  await page.locator('#roster button.person', { hasText: 'OE0QX?' }).click();
  await page.locator('#btn-edit-identity').click();
  await page.locator('#identity-call').fill('OE0QXB');
  await expect(page.locator('#identity-pop')).toBeVisible();
  await expect(page.locator('#identity-info')).toContainText('Jonas Test');
  await page.locator('#identity-call').press('Escape');
  await page.locator('#identity-call').press('Escape');
  await expect(page.locator('#station-edit')).toBeHidden();
  await page.locator('#btn-edit-identity').click();
  await expect(page.locator('#identity-call')).toHaveValue('OE0QX?');
  await expect(page.locator('#identity-pop')).toBeHidden();
  await expect(page.locator('#identity-info')).toHaveText('');
  // a picked name is replaced by typing here too
  await page.locator('#identity-call').fill('OE0QXB');
  await page.locator('#identity-call').press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#identity-name')).toBeFocused();
  await expect(page.locator('#identity-name')).toHaveValue('Jonas Test');
  await page.keyboard.type('Jo');
  await expect(page.locator('#identity-name')).toHaveValue('Jo');
});

test('an open suggestion list never covers "+ Add participant" on phones and touch screens', async ({ page }, testInfo) => {
  await page.route('**/shared/data/callsigns-oe.json', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CALLBOOK) }));
  await open(page, { lang: 'en' });
  await startSession(page);
  // the button in view (the sidebar may push it below a phone's screen;
  // elementFromPoint sees only the viewport)
  await page.locator('#checkin-form button[type=submit]').scrollIntoViewIfNeeded();
  await page.locator('#checkin-call').fill('OE0QX?');
  await expect(page.locator('#checkin-pop')).toContainText('callsign list');
  const hit = () => page.evaluate(() => {
    const b = document.querySelector('#checkin-form button[type=submit]');
    const r = b.getBoundingClientRect();
    // the top edge is where the list reaches first; the centre as well
    return [r.top + 2, r.top + r.height / 2].every(y => {
      const top = document.elementFromPoint(r.left + r.width / 2, y);
      return top === b || b.contains(top);
    });
  });
  if (/mobile/.test(testInfo.project.name)) expect(await hit()).toBe(true);
  else testInfo.annotations.push({ type: 'info', description: `mouse: button is hit target = ${await hit()} (the list may lie over it)` });
});

test('Net Control: check stations out and in, pause them, from the list; presence follows', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXA');
  await checkIn(page, 'OE0QXB');
  await page.locator('#tab-control').click();
  const sel = page.getByRole('combobox', { name: 'Status of OE0QXB' });
  await expect(sel).toHaveValue('active');
  await sel.selectOption('paused');
  await expect(page.locator('#roster li', { hasText: 'OE0QXB' }).locator('.dot')).toHaveClass(/paused/);
  await sel.selectOption('out');
  await expect(page.locator('#order-list li', { hasText: 'OE0QXB' })).toHaveClass(/out/);
  await sel.selectOption('active');
  await expect(sel).toHaveValue('active');
  // checkout closed the interval, coming back opened a new one
  await page.locator('#tab-live').click();
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await page.locator('#btn-edit-identity').click();
  await expect(page.locator('#presence-list li')).toHaveCount(2);
  const events = await page.evaluate(() => globalThis.NETLOG_APP.sd.events.filter(e => e.type === 'status').sort((a, b) => (a.created < b.created ? -1 : 1)).map(e => e.to));
  expect(events).toEqual(['paused', 'out', 'active']);
});

test('my own callsign: changed in Net Control, marked "me" in the lists; the backup chip', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { own: '' });
  await checkIn(page, 'OE0QXB');
  await page.locator('#tab-control').click();
  await expect(page.locator('#btn-checkin-own')).toBeHidden();
  await page.locator('#se-own').fill('oe0qxa');
  await page.locator('#se-own').press('Enter');
  await expect(page.locator('#session-line')).toContainText('me: OE0QXA');
  await page.locator('#btn-checkin-own').click();
  await expect(page.locator('#roster li', { hasText: 'OE0QXA' }).locator('.pill.own')).toHaveText('me');
  await expect(page.locator('#roster li', { hasText: 'OE0QXB' }).locator('.pill.own')).toHaveCount(0);
  await expect(page.locator('#order-list li.own')).toContainText('OE0QXA (me)');
  await expect(page.locator('#btn-checkin-own')).toBeHidden();
  // the backup chip: notes not in a backup yet, a click downloads one
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('One note.');
  await page.keyboard.press('Enter');
  await expect(page.locator('#st-backup')).toHaveText('no backup yet · 1 note');
  await page.locator('#st-summary').click(); // the backup chip is in the status panel
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#st-backup').click()]);
  expect(dl.suggestedFilename()).toMatch(/_backup\.json$/);
  await expect(page.locator('#st-backup')).toHaveText(/^backup started \d{2}:\d{2} UTC · nothing new since$/);
  await composer(page).focus();
  await page.keyboard.type('Another.');
  await page.keyboard.press('Enter');
  await expect(page.locator('#st-backup')).toHaveText(/· 1 note not in it$/);
});

test('series and session fields: repeater search and callsign completion', async ({ page }) => {
  const repeaters = { source: 'test', retrieved: '2026-10-01', repeaters: [
    { call: 'OE0XRA', site: 'Testberg', city: 'Musterdorf', lat: 48.2, lon: 16.4, locator: 'JN88EF', alt: 500, band: '2m', out: 145.6, in: 145.0, shift: -0.6, ctcss: 88.5, modes: ['FM'], status: 'active', comment: '' },
    { call: 'OE0XRB', site: 'Zweiberg', city: 'Musterdorf', lat: 48.2, lon: 16.4, locator: 'JN88EF', alt: 500, band: '70cm', out: 438.5, in: 430.9, shift: -7.6, ctcss: null, modes: ['DMR', 'C4FM'], status: 'active', comment: '' },
    { call: 'OE0XRT', site: 'Funkberg', city: 'Musterdorf', lat: 48.2, lon: 16.4, locator: 'JN88EF', alt: 500, band: '70cm', out: 430.4, in: 430.4, shift: 0, ctcss: null, modes: ['TETRA'], status: 'active', comment: '' },
  ] };
  await page.route('**/shared/data/repeaters-at.json', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repeaters) }));
  await page.route('**/shared/data/callsigns-oe.json', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CALLBOOK) }));
  await open(page, { lang: 'en' });
  await page.locator('#btn-new-series').click();
  await page.locator('#series-form.show').waitFor();
  await page.locator('#srf-repeater').fill('testberg');
  await expect(page.locator('#srf-repeater').locator('xpath=..').locator('.ac-pop button')).toContainText(['OE0XRA']);
  await page.locator('#srf-repeater').press('ArrowDown');
  await page.keyboard.press('Enter');
  // the pick fills the repeater, its frequency and its only mode
  await expect(page.locator('#srf-repeater')).toHaveValue('OE0XRA');
  await expect(page.locator('#srf-freq')).toHaveValue('145.600');
  await expect(page.locator('#srf-mode')).toHaveValue('FM');
  await page.locator('#srf-ncs').fill('OE0QX');
  const pop = page.locator('#srf-ncs').locator('xpath=..').locator('.ac-pop');
  await expect(pop.locator('button')).toContainText(['OE0QXB', 'OE0QXC']);
  await pop.locator('button', { hasText: 'OE0QXC' }).click();
  await expect(page.locator('#srf-ncs')).toHaveValue('OE0QXC');
  // Enter in the field keeps what was typed (no suggestion swapped in)
  await page.locator('#srf-name').fill('Evening net');
  await page.locator('#series-form button[type=submit]').click();
  await expect(page.locator('#series-list')).toContainText('Evening net');
  await expect(page.locator('#series-list')).toContainText('OE0XRA · 145.600 · FM');
  // the same in "This session": all three saved
  await page.locator('#btn-new-session').click();
  await page.locator('#session-form.show').waitFor();
  await page.locator('#sf-own').fill('OE0QXZ');
  await page.locator('#session-form button[type=submit]').click();
  await page.locator('#tab-control').click();
  await page.locator('#se-freq').fill('3.650');
  await page.locator('#se-freq').press('Tab');
  await page.locator('#se-repeater').fill('testberg');
  await expect(page.locator('#se-repeater').locator('xpath=..').locator('.ac-pop button')).toContainText(['OE0XRA']);
  await page.locator('#se-repeater').press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#se-repeater')).toHaveValue('OE0XRA');
  await expect(page.locator('#se-freq')).toHaveValue('145.600');
  await expect(page.locator('#se-mode')).toHaveValue('FM');
  await expect.poll(() => page.evaluate(() => JSON.stringify(globalThis.NETLOG_APP.s.radio)))
    .toBe(JSON.stringify({ repeater: 'OE0XRA', freq: '145.600', mode: 'FM' }));
  // the mode follows the repeater: several modes without FM clear it (and say why)
  const pick = async (q, call) => {
    await page.locator('#se-repeater').fill(q);
    await expect(page.locator('#se-repeater').locator('xpath=..').locator('.ac-pop button').first()).toContainText(call);
    await page.locator('#se-repeater').press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('#se-repeater')).toHaveValue(call);
  };
  await pick('zweiberg', 'OE0XRB');
  await expect(page.locator('#se-mode')).toHaveValue('');
  await expect(page.locator('#se-freq')).toHaveValue('438.500');
  await expect(page.locator('#se-mode-hint')).toHaveText('OE0XRB works in DMR, C4FM: choose the mode');
  // a mode the repeater has stays
  await page.locator('#se-mode').selectOption('C4FM');
  await expect(page.locator('#se-mode-hint')).toHaveText('');
  await pick('OE0XRB', 'OE0XRB');
  await expect(page.locator('#se-mode')).toHaveValue('C4FM');
  // a single mode always wins
  await pick('testberg', 'OE0XRA');
  await expect(page.locator('#se-mode')).toHaveValue('FM');
  // none usable (TETRA): cleared
  await pick('funkberg', 'OE0XRT');
  await expect(page.locator('#se-mode')).toHaveValue('');
  await expect(page.locator('#se-mode-hint')).toHaveText('OE0XRT (TETRA): no mode for the log, mode cleared');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_APP.s.radio.mode)).toBe('');
});

test('j/k and the arrow keys wrap around at the ends of the roster', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB', 'OE0QXC']) await checkIn(page, c);
  await page.locator('#roster button.person', { hasText: 'OE0QXC' }).focus();
  await page.keyboard.press('j');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXA' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXC' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXA' })).toBeFocused();
  await page.keyboard.press('k');
  await expect(page.locator('#roster li.active .call')).toHaveText('OE0QXC');
});

test('running a round: NCS first, Next through the order, my turn opens My Turn, the next round offered; status lines in the log', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { own: 'OE0QXA' });
  for (const c of ['OE0QXA', 'OE0QXB', 'OE0QXN', 'OE0QXC']) await checkIn(page, c);
  await page.locator('#roster button.person', { hasText: 'OE0QXN' }).click();
  await page.locator('#btn-ncs').click();
  await expect(roster(page)).toHaveText(['OE0QXN', 'OE0QXA', 'OE0QXB', 'OE0QXC']);
  await expect(page.locator('#speak-style')).toHaveText('Central control');
  await expect(page.locator('#roster')).toHaveClass(/topo-star/);
  await expect(page.locator('#topo-hint')).toHaveText('Central control: every station gives back to OE0QXN.');
  // the NCS opens the round; I am next
  await expect(page.locator('#speak-state')).toHaveText('Speaking: OE0QXN · Next to speak: OE0QXA (me)');
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXN');
  await expect(page.locator('#speak-me')).toHaveText('▶ You are next');
  // my turn: Next opens My Turn, not notes about myself
  await page.locator('#btn-next').click();
  await expect(page.locator('#view-turn')).toBeVisible();
  await expect(page.locator('#speak-me')).toHaveText('🎙 Your turn now');
  await expect(page.locator('#tab-live')).toHaveClass(/me-onAir/);
  // star: back to the NCS, then the next station
  await expect(page.locator('#speak-state')).toHaveText('Speaking: OE0QXA (me) · Next: back to OE0QXN, then OE0QXB');
  await expect(page.locator('#turn-handover')).toContainText('OE0QXN');
  await page.locator('#btn-handover').click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXN');
  await expect(page.locator('#roster li.on-air')).toContainText('OE0QXN');
  await page.locator('#btn-next').click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXB' })).toBeFocused();
  // a station that is away is skipped
  await page.locator('#tab-control').click();
  await page.getByRole('combobox', { name: 'Status of OE0QXC' }).selectOption('paused');
  await expect(page.locator('#speak-state')).toHaveText('Speaking: OE0QXB · Next to speak: OE0QXN');
  await page.locator('#tab-live').click();
  await page.locator('#btn-next').click();
  await expect(page.locator('#speak-state')).toHaveText('Speaking: OE0QXN · round 1: everyone has spoken');
  await page.locator('#btn-next').click();
  await expect(page.locator('#round-indicator')).toHaveText('Round 2');
  // the last one wraps around in one press: the new round's first station (me) is on air at once
  await expect(page.locator('#speak-state')).toHaveText('Speaking: OE0QXA (me) · Next: back to OE0QXN, then OE0QXB');
  await expect(page.locator('#speak-me')).toHaveText('🎙 Your turn now');
  // one click: no dialog; undo takes it back
  await page.locator('#btn-new-round').evaluate(b => b.click());
  await expect(page.locator('#round-indicator')).toHaveText('Round 3');
  await page.locator('#btn-undo').click();
  await expect(page.locator('#round-indicator')).toHaveText('Round 2');
  // the status change is a line in the station's log and the Continuous Log
  await page.locator('#tab-live').click();
  await page.locator('#roster button.person', { hasText: 'OE0QXC' }).click();
  await expect(page.locator('#station-rounds li.event-line').filter({ hasText: 'paused / away' })).toHaveCount(1);
  await page.locator('#tab-log').click();
  await expect(page.locator('#log-rounds li.event-line').filter({ hasText: 'OE0QXC: paused / away' })).toHaveCount(1);
  await expect(page.locator('#log-rounds li.event-line').first()).toHaveCSS('border-left-width', '4px'); // the bar of a status line
  // the NCS stays first; the others reorder below it
  await page.locator('#tab-control').click();
  await expect(page.locator('#order-list li').first()).toContainText('OE0QXN');
  await expect(page.getByRole('button', { name: 'Move OE0QXA up' })).toBeDisabled();
});

test('my own station shows My Turn for a click and for j/k alike; j/k switch stations from My Turn', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { own: 'OE0QXA' });
  for (const c of ['OE0QXA', 'OE0QXB']) await checkIn(page, c);
  // the check-in fields are at the bottom of the column
  const [list, form] = await Promise.all([page.locator('#roster').boundingBox(), page.locator('#checkin-form').boundingBox()]);
  expect(form.y).toBeGreaterThan(list.y);
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).focus();
  await page.keyboard.press('k');
  await expect(page.locator('#view-turn')).toBeVisible();
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXA' })).toBeFocused();
  await page.keyboard.press('j');
  await expect(page.locator('#view-live')).toBeVisible();
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await expect(page.locator('#view-turn')).toBeVisible();
  // in My Turn, with the focus in the roster, j/k still switch stations
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).focus();
  await page.keyboard.press('j');
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
});

test('circle net: stations pass on in turn, the NCS included; the roster draws a chain', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXN', 'OE0QXA', 'OE0QXB']) await checkIn(page, c);
  await page.locator('#roster button.person', { hasText: 'OE0QXN' }).click();
  await page.locator('#btn-ncs').click();
  await page.locator('#tab-control').click();
  await page.locator('#se-style').selectOption('circle');
  await expect(page.locator('#speak-style')).toHaveText('Round-robin');
  await expect(page.locator('#roster')).toHaveClass(/topo-circle/);
  await expect(page.locator('#topo-hint')).toContainText('back to the first');
  await page.locator('#tab-live').click();
  for (const call of ['OE0QXN', 'OE0QXA', 'OE0QXB']) {
    await page.locator('#btn-next').click();
    await expect(page.locator('#roster li.on-air .call')).toHaveText(call);
  }
  await expect(page.locator('#btn-next')).toHaveText('▶ Start round 2 · next: OE0QXN');
});

test('status looks the same in both lists; checked-out stations are struck through and reached by j/k; "me" from Net Control', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { own: '' });
  for (const c of ['OE0QXA', 'OE0QXB', 'OE0QXC']) await checkIn(page, c);
  await page.locator('#tab-control').click();
  await page.getByRole('combobox', { name: 'Status of OE0QXB' }).selectOption('out');
  await page.getByRole('combobox', { name: 'Status of OE0QXC' }).selectOption('listening');
  await expect(page.locator('#roster li', { hasText: 'OE0QXB' })).toHaveClass(/st-out/);
  await expect(page.locator('#order-list li', { hasText: 'OE0QXB' })).toHaveClass(/st-out/);
  await expect(page.locator('#roster li', { hasText: 'OE0QXB' }).locator('.call')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(page.locator('#order-list li', { hasText: 'OE0QXB' }).locator('.open .call')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(page.locator('#roster li', { hasText: 'OE0QXC' }).locator('.dot.sym')).toHaveText('🎧'); // the symbol stands in front of the call
  await expect(page.locator('#order-list li', { hasText: 'OE0QXC' }).locator('.st-mark')).toHaveText('🎧');
  // j/k also visit the checked-out and the monitoring station
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).focus();
  await page.keyboard.press('j');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXB' })).toBeFocused();
  await page.keyboard.press('j');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXC' })).toBeFocused();
  // "me" set from the Net Control list
  await page.getByRole('button', { name: 'This is me: OE0QXA' }).click();
  await expect(page.locator('#session-line')).toContainText('me: OE0QXA');
  await expect(page.locator('#roster li', { hasText: 'OE0QXA' }).locator('.pill.own')).toHaveText('me');
});

test('"." moves the net on; j/k only move in the list; the panel and tabs keep their size', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page, { own: 'OE0QXA' });
  for (const c of ['OE0QXN', 'OE0QXA', 'OE0QXB', 'OE0QXC']) await checkIn(page, c);
  await page.locator('#roster button.person', { hasText: 'OE0QXN' }).click();
  await page.locator('#btn-ncs').click();
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).focus();
  const size = () => page.evaluate(() => {
    const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return [Math.round(b.y + scrollY), Math.round(b.height)]; };
    return { panel: r('#speak-panel'), tabs: [...document.querySelectorAll('.viewbar a')].map(a => Math.round(a.getBoundingClientRect().x)) };
  });
  const first = await size();
  await page.keyboard.press('j');
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXN'); // j moved nothing on
  let prev = 'OE0QXN';
  for (const call of ['OE0QXA', 'OE0QXN', 'OE0QXB']) {
    // "." on the station that is on air hands over (elsewhere it only moves the selection)
    await page.locator('#roster button.person', { hasText: prev }).focus();
    await page.keyboard.press('.');
    prev = call;
    await expect(page.locator('#roster li.on-air .call')).toHaveText(call);
    // the station opens in navigation mode (my own turn opens My Turn)
    if (call !== 'OE0QXA') await expect(page.locator('#roster button.person', { hasText: call })).toBeFocused();
    expect(await size()).toEqual(first);
  }
});

test('export: stations and notes as CSV, check-ins as ADIF (what is left out listed), a printable report', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const [c, n] of [['OE0QXN', 'Nora'], ['OE0QXA', 'Anna'], ['OE0QX?', '']]) await checkIn(page, c, n);
  await page.locator('#roster button.person', { hasText: 'OE0QXN' }).click();
  await page.locator('#btn-ncs').click();
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await page.locator('#station-rounds .composer-text').fill('asks about the antenna');
  await page.locator('#station-rounds .composer-text').press('Enter');
  await expect(page.locator('#st-save')).toContainText('saved');
  await page.locator('#tab-control').click();
  // nothing says which frequency or mode yet
  await expect(page.locator('#export-issues')).toContainText('No mode');
  await expect(page.locator('#export-issues')).toContainText('No frequency');
  await expect(page.locator('#export-issues')).toContainText('OE0QX?: partial callsign, left out');
  await page.locator('#se-repeater').fill('OE0XQR');
  await page.locator('#se-repeater').press('Tab');
  await page.locator('#se-freq').fill('438.950');
  await page.locator('#se-freq').press('Tab');
  await page.locator('#se-mode').selectOption('FM');
  await expect(page.locator('#export-issues')).not.toContainText('No mode');
  await expect(page.locator('#export-issues')).not.toContainText('No frequency');
  const save = async button => {
    const dl = page.waitForEvent('download');
    await page.locator(button).click();
    const d = await dl;
    return { name: d.suggestedFilename(), text: (await readFile(await d.path(), 'utf8')) };
  };
  const st = await save('#btn-export-stations');
  expect(st.name).toMatch(/^\d{4}-\d\d-\d\d_netlog_stations\.csv$/);
  expect(st.text.split('\r\n')[1]).toMatch(/^OE0QXN;Nora;;;active \(checked in\);NCS;\d{4}-\d\d-\d\d;\d\d:\d\d:\d\d;exact;/);
  const notes = await save('#btn-export-notes');
  expect(notes.text).toContain(';OE0QXA;Anna;asks about the antenna;');
  const adi = await save('#btn-export-adif');
  expect(adi.name).toMatch(/_log\.adi$/);
  expect(adi.text).toContain('<CALL:6>OE0QXN');
  expect(adi.text).toContain('<CALL:6>OE0QXA');
  expect(adi.text).not.toContain('OE0QX?');
  expect(adi.text).toContain('<MODE:2>FM');
  expect(adi.text).toContain('<BAND:4>70cm');
  expect(adi.text).not.toContain('antenna');
  // the report: print is stubbed, the content checked
  await page.evaluate(() => { window.print = () => { globalThis.__printed = true; }; });
  // notes only when chosen
  await page.locator('#btn-export-print').click();
  await expect(page.locator('#print-report')).toContainText('Without notes and replies');
  await expect(page.locator('#print-report')).not.toContainText('asks about the antenna');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.locator('#export-report-notes').check();
  await page.locator('#btn-export-print').click();
  await expect.poll(() => page.evaluate(() => globalThis.__printed === true)).toBe(true);
  await expect(page.locator('#print-report h1')).toHaveText('Netlog · ad-hoc session');
  await expect(page.locator('#print-report table tbody tr')).toHaveCount(3);
  await expect(page.locator('#print-report .rp-round')).toContainText('asks about the antenna');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('#print-report')).toBeHidden();
});

test('report: prints the same readable colours from the dark and the light theme, the screen keeps its theme (#268)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXN', 'Nora');
  await page.locator('#roster button.person', { hasText: 'OE0QXN' }).click();
  await page.locator('#station-rounds .composer-text').fill('asks about the antenna');
  await page.locator('#station-rounds .composer-text').press('Enter');
  await expect(page.locator('#st-save')).toContainText('saved');
  await page.locator('#tab-control').click();
  await page.evaluate(() => { window.print = () => {}; });
  const html = page.locator('html');
  const theme = () => html.evaluate(n => [n.dataset.theme, getComputedStyle(n).colorScheme, getComputedStyle(n).getPropertyValue('--text-dim')]);
  // the computed colours of one printout; every selector must be in it
  const printed = async selectors => {
    await page.locator('#btn-export-print').click();
    await expect(page.locator('#print-report')).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    const colours = await page.locator('#print-report').evaluate((report, sels) => Object.fromEntries(sels.map(sel => {
      const s = getComputedStyle(report.querySelector(sel));
      return [sel, { text: s.color, line: s.borderBottomColor }];
    })), selectors);
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(page.locator('#print-report')).toBeHidden();
    return colours;
  };
  // WCAG contrast of rgb()/rgba() on white paper
  const onWhite = colour => {
    const [r, g, b, a = 1] = colour.match(/[\d.]+/g).map(Number);
    const [lr, lg, lb] = [r, g, b].map(v => (v * a + 255 * (1 - a)) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 1.05 / (0.2126 * lr + 0.7152 * lg + 0.0722 * lb + 0.05);
  };
  const runs = {};
  for (const mode of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme: mode });
    await expect(html).toHaveAttribute('data-theme', mode);
    const before = await theme();
    await page.locator('#export-report-notes').uncheck();
    const without = await printed(['h1', '.rp-meta', 'th', 'td', '.hint']);
    await page.locator('#export-report-notes').check();
    const withNotes = await printed(['h1', '.rp-meta', 'th', 'td', '.rp-time', '.rp-round']);
    expect(await theme()).toEqual(before);
    runs[mode] = { without, withNotes };
    for (const [sel, { text }] of [...Object.entries(without), ...Object.entries(withNotes)]) {
      expect(onWhite(text), `${mode}: ${sel} ${text}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(runs.dark).toEqual(runs.light);
});

test('free-form: no net control needed, nothing predicted; selecting only opens; "." records the selected speaker', async ({ page }) => {
  await open(page, { lang: 'en' });
  await page.locator('#btn-new-session').click();
  await page.locator('#session-form.show').waitFor();
  await page.locator('#sf-own').fill('OE0QXZ');
  await page.locator('#sf-style').selectOption('free');
  await page.locator('#session-form button[type=submit]').click();
  await expect(page.locator('#view-live')).toBeVisible();
  for (const c of ['OE0QXA', 'OE0QXB']) await checkIn(page, c);
  await expect(page.locator('#speak-style')).toHaveText('Free-form');
  await expect(page.locator('#topo-hint')).toContainText('anyone may speak');
  await expect(page.locator('#speak-me')).toHaveText('No fixed order');
  await expect(page.locator('#roster')).not.toHaveClass(/topo-star|topo-circle/);
  await expect(page.locator('#roster li.ncs')).toHaveCount(0);
  // a draft for OE0QXA; switching with j/k records nothing and keeps it
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await page.locator('#station-rounds .composer-text').fill('half a thought');
  await page.keyboard.press('Escape');
  // Esc goes back to the station's row; j moves on
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXA' })).toBeFocused();
  await page.keyboard.press('j');
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#btn-next')).toHaveText('🎙 OE0QXB speaks');
  // typing the draft put OE0QXA on air (one turn); selecting recorded nothing more
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXA');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.contributions.length)).toBe(1);
  await expect(page.locator('#roster li.up-next')).toHaveCount(0);
  // "." records the selected station, also twice in a row; never a "next"
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).focus();
  await page.keyboard.press('.');
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXB');
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).focus();
  await page.keyboard.press('.');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_APP.sd.contributions.length)).toBe(3);
  await expect(page.locator('#roster li.up-next')).toHaveCount(0);
  await expect(page.locator('#btn-next')).not.toContainText('Start round');
  // a late arrival, then back to OE0QXA: the draft is still there
  await checkIn(page, 'OE0QXC');
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await expect(page.locator('#station-rounds .composer-text')).toHaveValue('half a thought');
  // switching to central control without a net control asks for one
  await page.locator('#tab-control').click();
  await page.locator('#se-style').selectOption('star');
  await expect(page.locator('#btn-next')).toHaveText('▶ assign a net control first');
  await expect(page.locator('#btn-next')).toBeDisabled();
  await expect(page.locator('#topo-hint')).toContainText('needs a net control');
  // the notes and turns survived the switches
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.contributions.length)).toBe(3);
});

test('a pointer released outside the list does not stop j/k from opening stations', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB']) await checkIn(page, c);
  // press on a row, release elsewhere (a tap that shifted the layout)
  await page.evaluate(() => {
    const b = document.querySelector('#roster button.person');
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  });
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).focus();
  await expect(page.locator('#station-call')).toHaveText('OE0QXA');
  await page.keyboard.press('j');
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
});

test('station history: earlier sessions with notes and open follow-ups, the exact source and back, explicit "same station"', async ({ page }) => {
  await open(page, { lang: 'en' });
  // two earlier sessions, seeded with the app's own ops (same store, same tab)
  await page.evaluate(async () => {
    const ops = await import('./js/ops.js');
    const app = globalThis.NETLOG_APP;
    const store = app.store;
    const tab = app.tab;
    const series = await ops.createSeries(store, { tab }, { name: 'Wiener Runde' });
    const s1 = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, seriesId: series.id, date: '2026-10-02' });
    let ctx = { sessionId: s1.id, tab };
    await ops.claimSession(store, s1.id, tab);
    const a = await ops.addParticipant(store, ctx, { call: 'OE0QXA', name: 'Anna' });
    const n = await ops.createNote(store, ctx, { participantId: a.id, text: 'new antenna, 7 el yagi\nSWR 1.2' });
    await ops.toggleTask(store, ctx, n.id, true);
    const s2 = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, date: '2026-10-05' });
    ctx = { sessionId: s2.id, tab };
    await ops.claimSession(store, s2.id, tab);
    await ops.addParticipant(store, ctx, { call: 'OE0QX?', name: '' });
    await app.reload();
  });
  await startSession(page);
  await checkIn(page, 'OE0QXA', 'Anna');
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  const toggle = page.locator('#btn-history');
  await expect(toggle).toHaveText('▸ History: 1 earlier session · 1 open · 1 possible');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  // a draft that must survive the trip
  await page.locator('#station-rounds .composer-text').fill('half typed');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const list = page.locator('#history-list');
  await expect(list).toContainText('2026-10-02 · Wiener Runde #1');
  // (innerText: as shown) a note keeps its line breaks
  expect(await list.locator('.history-text').first().evaluate(n => n.innerText)).toBe('new antenna, 7 el yagi\nSWR 1.2');
  await expect(list).toContainText('☐ task open');
  await expect(page.locator('#history-matches')).toContainText('OE0QX? — 2026-10-05 (callsign fits)');
  // the exact source in the other session, then back
  await list.locator('button.history-open', { hasText: 'new antenna' }).click();
  await expect(page.locator('#session-line')).toContainText('Wiener Runde');
  await expect(page.locator('#station-rounds textarea.note-text').first()).toBeFocused();
  await expect(page.locator('#station-rounds textarea.note-text').first()).toHaveValue('new antenna, 7 el yagi\nSWR 1.2');
  await page.keyboard.press('Escape');
  await page.keyboard.press('b');
  await expect(page.locator('#station-call')).toHaveText('OE0QXA');
  await expect(page.locator('#session-line')).not.toContainText('Wiener Runde');
  await expect(page.locator('#station-rounds .composer-text')).toHaveValue('half typed');
  // the explicit decision: the ad-hoc OE0QX? is the same station
  await page.locator('#history-matches').getByRole('button', { name: 'Same station' }).click();
  await expect(toggle).toHaveText('▾ History: 2 earlier sessions · 1 open');
  await expect(page.locator('#history-list')).toContainText('then: OE0QX?');
  // undo takes the link back
  await page.keyboard.press('Escape');
  await page.locator('#btn-undo').click();
  await expect(toggle).toHaveText(/1 earlier session · 1 open · 1 possible/);
  // a station seen nowhere else (OE0QX? could be OE0QXN, so another call)
  await checkIn(page, 'OE0QYN');
  await page.locator('#roster button.person', { hasText: 'OE0QYN' }).click();
  await expect(toggle).toHaveText('▸ History: no earlier sessions on this device');
  await expect(toggle).toBeDisabled();
});

test('open follow-ups from earlier sessions: done in place, carried into My Turn or the task list with their source', async ({ page }) => {
  await open(page, { lang: 'en' });
  await page.evaluate(async () => {
    const ops = await import('./js/ops.js');
    const app = globalThis.NETLOG_APP;
    const store = app.store;
    const tab = app.tab;
    const series = await ops.createSeries(store, { tab }, { name: 'Wiener Runde' });
    const s1 = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, seriesId: series.id, date: '2026-10-02' });
    const ctx = { sessionId: s1.id, tab };
    await ops.claimSession(store, s1.id, tab);
    const a = await ops.addParticipant(store, ctx, { call: 'OE0QXA', name: 'Anna' });
    const n1 = await ops.createNote(store, ctx, { participantId: a.id, text: 'asks about the QSL card' });
    await ops.toggleResponse(store, ctx, n1.id, true);
    const n2 = await ops.createNote(store, ctx, { participantId: a.id, text: 'send the antenna plan' });
    await ops.toggleTask(store, ctx, n2.id, true);
    const n3 = await ops.createNote(store, ctx, { participantId: a.id, text: 'lend a power supply' });
    await ops.toggleTask(store, ctx, n3.id, true);
    await app.reload();
  });
  await startSession(page);
  await checkIn(page, 'OE0QXA', 'Anna');
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await expect(page.locator('#btn-history')).toHaveText('▸ History: 1 earlier session · 3 open');
  await page.locator('#btn-history').click();
  const openList = page.locator('#history-open-list');
  await expect(openList.locator('li.history-followup')).toHaveCount(3);
  // My Turn stays empty until a follow-up is carried there on purpose
  await expect(page.locator('#tab-turn-count')).toHaveText('');
  await openList.locator('li', { hasText: 'asks about the QSL card' }).getByRole('button', { name: '→ My Turn' }).click();
  await expect(page.locator('#tab-turn-count')).toHaveText(' · 1');
  await openList.locator('li', { hasText: 'send the antenna plan' }).getByRole('button', { name: '→ after-net task' }).click();
  await openList.locator('li', { hasText: 'lend a power supply' }).getByRole('button', { name: '✓ done' }).click();
  await expect(page.locator('#btn-history')).toHaveText('▾ History: 1 earlier session · 0 open');
  await expect(page.locator('#history-list')).toContainText('→ carried forward');
  await expect(page.locator('#history-list')).toContainText('☑ task done');
  // in My Turn: the talking point with its source; the source opens, Back returns
  await page.keyboard.press('m'); // My Turn (the Notes tab opens it for my own station)
  const from = page.locator('#turn-items li button.item-from');
  await expect(from).toHaveText('↪ from 2026-10-02 · Wiener Runde #1 · OE0QXA');
  await expect(page.locator('#turn-items li textarea.ti-reply')).toHaveValue('asks about the QSL card');
  await from.click();
  await expect(page.locator('#session-line')).toContainText('Wiener Runde');
  await expect(page.locator('#station-rounds textarea.note-text').first()).toHaveValue('asks about the QSL card');
  await page.keyboard.press('Escape');
  await page.keyboard.press('b');
  await expect(page.locator('#view-turn')).toBeVisible();
  // in Net Control: the task with its source
  await page.locator('#tab-control').click();
  const task = page.locator('#task-list li', { has: page.locator('button.item-from') });
  await expect(task.locator('input.task-text')).toHaveValue('send the antenna plan');
  await expect(task.locator('button.item-from')).toHaveText('↪ from 2026-10-02 · Wiener Runde #1 · OE0QXA');
  // reopen the one marked done
  await page.locator('#tab-live').click();
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await page.locator('#history-list li.history-note', { hasText: 'lend a power supply' }).getByRole('button', { name: 'reopen' }).click();
  await expect(page.locator('#btn-history')).toHaveText(/1 earlier session · 1 open/);
});

test('search across nets: limited to a series, to the selected station, round topics open in Net Control', async ({ page }) => {
  await open(page, { lang: 'en' });
  await page.evaluate(async () => {
    const ops = await import('./js/ops.js');
    const app = globalThis.NETLOG_APP;
    const store = app.store;
    const tab = app.tab;
    const series = await ops.createSeries(store, { tab }, { name: 'Wiener Runde' });
    const s1 = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, seriesId: series.id, date: '2026-10-02' });
    let ctx = { sessionId: s1.id, tab };
    await ops.claimSession(store, s1.id, tab);
    const a = await ops.addParticipant(store, ctx, { call: 'OE0QXA' });
    await ops.createNote(store, ctx, { participantId: a.id, text: 'antenna on the roof' });
    const s = await store.get('sessions', s1.id);
    await ops.updateRound(store, ctx, s.currentRoundId, { topic: 'Antenna day' });
    const s2 = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, date: '2026-10-05' });
    ctx = { sessionId: s2.id, tab };
    await ops.claimSession(store, s2.id, tab);
    const b = await ops.addParticipant(store, ctx, { call: 'OE0QXB' });
    await ops.createNote(store, ctx, { participantId: b.id, text: 'antenna tuner' });
    await app.reload();
  });
  await startSession(page);
  await checkIn(page, 'OE0QXA');
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).focus();
  await page.keyboard.press('/');
  await page.keyboard.type('antenna');
  await page.locator('#search-scope').selectOption('all');
  const results = page.locator('#search-results li');
  await expect(results).toHaveCount(3);
  await page.locator('#search-series').selectOption({ label: 'without a series (ad hoc)' });
  await expect(results).toHaveCount(1);
  await expect(results).toContainText('antenna tuner');
  await page.locator('#search-series').selectOption('any');
  await expect(page.locator('#search-station-label')).toHaveText('only OE0QXA (also earlier sessions)');
  await page.locator('#search-station').check();
  await expect(results).toHaveCount(1);
  await expect(results).toContainText('antenna on the roof');
  await page.locator('#search-station').uncheck();
  await page.locator('#search-field').selectOption('topic');
  await expect(results).toHaveCount(1);
  await expect(results).toContainText('round topic');
  await results.locator('button').click();
  await expect(page.locator('#view-log')).toBeVisible();
  await expect(page.locator('#log-rounds section.round', { hasText: 'Antenna day' }).locator('button.round-toggle')).toBeFocused();
});

test('the station heading stays compact: status controls on the callsign line, meta and history on one line', async ({ page }, testInfo) => {
  test.skip(/mobile/.test(testInfo.project.name), 'desktop layout; phones wrap on purpose');
  await open(page, { lang: 'de' });
  await startSession(page);
  await checkIn(page, 'OE0QXA', 'Anna');
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  const box = sel => page.locator(sel).boundingBox();
  const mid = b => b.y + b.height / 2;
  const call = await box('#station-call');
  for (const sel of ['#station-status', '#btn-ncs']) {
    const b = await box(sel);
    expect(Math.abs(mid(b) - mid(call)), sel).toBeLessThan(call.height / 2);
  }
  const sub = await box('#station-sub');
  const links = await box('#station-links');
  expect(Math.abs(mid(links) - mid(sub))).toBeLessThan(sub.height);
  // the notes begin within two lines below the heading
  const rounds = await box('#station-rounds');
  expect(rounds.y - (call.y + call.height)).toBeLessThan(90);
});

test('series cards: collapsed with a summary, remembered; back up and restore one series', async ({ page }, testInfo) => {
  await open(page, { lang: 'en' });
  await page.evaluate(async () => {
    const ops = await import('./js/ops.js');
    const app = globalThis.NETLOG_APP;
    const store = app.store;
    const tab = app.tab;
    for (const [name, dates] of [['Evening net', ['2026-06-03', '2026-06-10']], ['Workshop net', ['2026-06-05']]]) {
      const sr = await ops.createSeries(store, { tab }, { name });
      for (const date of dates) {
        const s = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, seriesId: sr.id, date });
        const ctx = { sessionId: s.id, tab };
        await ops.claimSession(store, s.id, tab);
        const a = await ops.addParticipant(store, ctx, { call: 'OE0QXA' });
        await ops.addParticipant(store, ctx, { call: date === '2026-06-10' ? 'OE0QXC' : 'OE0QXB' });
        const n = await ops.createNote(store, ctx, { participantId: a.id, text: `note ${date}` });
        await ops.toggleTask(store, ctx, n.id, true);
      }
    }
    await app.reload();
  });
  const card = name => page.locator('#series-list section.series-card', { has: page.locator('.card-toggle', { hasText: name }) });
  const evening = card('Evening net');
  await expect(evening.locator('.card-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(evening.locator('.series-body')).toBeHidden();
  await expect(evening.locator('.series-stats')).toHaveText('2 sessions · 2026-06-03 – 2026-06-10 · ⌀ 2 stations · 3 different stations · 2 notes · 2 open');
  await expect(card('Workshop net').locator('.series-stats')).toHaveText('1 session · 2026-06-05 · ⌀ 2 stations · 2 different stations · 1 note · 1 open');
  await evening.locator('.card-toggle').click();
  await expect(evening.locator('.series-body')).toBeVisible();
  await expect(evening.locator('li.session-row')).toHaveCount(2);
  // a click on the band (not only the title) toggles too; its buttons don't
  await evening.locator('.series-stats').click();
  await expect(evening.locator('.series-body')).toBeHidden();
  await evening.locator('.series-head').click({ position: { x: 3, y: 3 } });
  await expect(evening.locator('.series-body')).toBeVisible();
  await page.reload();
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await expect(evening.locator('.card-toggle')).toHaveAttribute('aria-expanded', 'true');
  // back up the series
  const dl = page.waitForEvent('download');
  await evening.getByRole('button', { name: 'Back up series Evening net with all its sessions (JSON)' }).click();
  const d = await dl;
  expect(d.suggestedFilename()).toMatch(/^\d{4}-\d\d-\d\d_Evening-net_series_backup\.json$/);
  const file = testInfo.outputPath('series.json');
  await d.saveAs(file);
  const data = JSON.parse(await readFile(file, 'utf8'));
  expect(data.scope).toBe('series');
  expect(data.stores.sessions.map(s => s.date).sort()).toEqual(['2026-06-03', '2026-06-10']);
  expect(data.stores.series.map(s => s.name)).toEqual(['Evening net']);
  // restore it on its own card: already here, nothing doubled
  await evening.getByRole('button', { name: 'Restore series Evening net from a backup file' }).click();
  await page.locator('#series-import-file').setInputFiles(file);
  await expect(evening.locator('.card-msg')).toContainText('2 already here');
  await expect(evening.locator('li.session-row')).toHaveCount(2);
  // on another series' card: refused, nothing written
  const workshop = card('Workshop net');
  await workshop.getByRole('button', { name: 'Restore series Workshop net from a backup file' }).click();
  await page.locator('#series-import-file').setInputFiles(file);
  await expect(workshop.locator('.card-msg')).toContainText('not a backup of this series');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.data.sessions.length)).toBe(3);
});

// Callsign lists (#81): the shared dialog (shared/js/callsignlists.js)
// opened from "Backup and data": an own CSV and a PoLo notes file next to
// the Austrian list; sources stay separate, order and switches decide, and
// the check-in suggestions and the info line read the merged view. The
// dialog says first that the data is shared by all tools.
async function openLists(page) {
  await toSessions(page);
  await page.locator('#btn-lists-open').click();
  const dlg = page.locator('#callsign-lists-dlg');
  await expect(dlg).toBeVisible();
  return dlg;
}

test('callsign lists: shared dialog; import, merge order, switch off, replace and undo, delete and restore', async ({ page }) => {
  await open(page);
  const dlg = await openLists(page);
  await expect(dlg.locator('.cl-shared')).toContainText('Gemeinsam für alle Tools');
  const tmp = await mkdtemp(pathJoin(tmpdir(), 'netlog-lists-'));
  const csv = pathJoin(tmp, 'meine.csv');
  const notes = pathJoin(tmp, 'noten.txt');
  await writeFile(csv, 'call;name;qth\nOE0QXA;Anna Privat;Graz\nOE0QXB;Bernd\n');
  await writeFile(notes, '# TITLE: Hams of Note\nOE0QXA 🤩 [Elmer](https://example.org/e)\nOE0QXB 🌳 POTA\n');
  const rows = dlg.locator('table[aria-labelledby=cl-title] tbody tr');
  await expect(rows).toHaveCount(1);                       // the Austrian list
  await dlg.locator('input[type=file]').setInputFiles(csv);
  await expect(dlg.locator('.cl-msg')).toContainText('2 Einträge');
  await dlg.locator('input[type=file]').setInputFiles(notes);
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText('Hams of Note');
  await expect(rows.nth(2)).toContainText('Österreichische Rufzeichenliste');
  await expect(rows.first().locator('[data-act=up]')).toBeDisabled();
  await expect(page.locator('#lists-summary')).toContainText('3 von 3 Listen');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.locator('#btn-lists-open')).toBeFocused();

  await startSession(page);
  await page.locator('#checkin-call').fill('OE0QXA');
  await expect(page.locator('#checkin-info')).toContainText('Anna Privat');
  await expect(page.locator('#checkin-info')).toContainText('aus „meine“');          // a list other than the Austrian one is named
  await expect(page.locator('#checkin-info')).toContainText('Elmer');
  await expect(page.locator('#checkin-info')).not.toContainText('https://');
  await page.locator('#checkin-call').fill('OE0QX');          // suggestions come from the lists
  await expect(page.locator('#checkin-pop')).toContainText('Bernd');
  await expect(page.locator('#checkin-pop')).toContainText('Anna Privat');

  await openLists(page);
  await rows.nth(1).locator('[data-act=up]').click();      // notes list first: still no name there
  await expect(rows.first()).toContainText('Hams of Note');
  await expect(rows.first().locator('[data-act=up]')).toBeDisabled();
  await rows.first().locator('input[data-act=enable]').uncheck();
  await expect(rows.first().locator('input[data-act=enable]')).not.toBeChecked();
  await expect(page.locator('#lists-summary')).toContainText('2 von 3 Listen');

  // replace a list; undo brings the previous version back
  await rows.nth(1).locator('[data-act=replace]').click();
  await dlg.locator('input[type=file]').setInputFiles(csv);
  await expect(dlg.locator('.cl-msg')).toContainText('ersetzt');
  await expect(rows.nth(1).locator('[data-act=undo]')).toBeVisible();
  await rows.nth(1).locator('[data-act=undo]').click();
  await expect(dlg.locator('.cl-msg')).toContainText('andere Fassung');

  // delete is reversible
  await rows.nth(1).locator('[data-act=delete]').click();
  await expect(dlg.locator('.cl-msg')).toContainText('gelöscht');
  await expect(rows.last().locator('[data-act=restore]')).toBeVisible();
  await rows.last().locator('[data-act=restore]').click();
  await expect(dlg.locator('.cl-msg')).toContainText('wiederhergestellt');
});

test('callsign lists: a file without callsigns changes nothing and says why; English dialog', async ({ page }) => {
  await open(page, { lang: 'en' });
  const dlg = await openLists(page);
  await expect(dlg.locator('.cl-shared')).toContainText('Shared by all tools');
  const tmp = await mkdtemp(pathJoin(tmpdir(), 'netlog-lists-'));
  const bad = pathJoin(tmp, 'leer.txt');
  await writeFile(bad, 'nichts\nhier\n');
  await dlg.locator('input[type=file]').setInputFiles(bad);
  await expect(dlg.locator('.cl-msg')).toContainText('contains no callsign');
  await expect(dlg.locator('table[aria-labelledby=cl-title] tbody tr')).toHaveCount(1);
});

test('callsign lists: quick view of a list with search; columns are aligned', async ({ page }, info) => {
  await open(page);
  const dlg = await openLists(page);
  const tmp = await mkdtemp(pathJoin(tmpdir(), 'netlog-lists-'));
  const csv = pathJoin(tmp, 'club.csv');
  const lines = ['call;name;qth'];
  for (let i = 0; i < 300; i++) lines.push(`OE0Q${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))}A;Mitglied ${i};Ort ${i % 7}`);
  lines.push('OE0QXZ;Jürgen Müller;Graz');
  await writeFile(csv, lines.join('\n'));
  await dlg.locator('input[type=file]').setInputFiles(csv);
  const rows = dlg.locator('table[aria-labelledby=cl-title] tbody tr');
  await expect(rows).toHaveCount(2);
  // the numbers sit in one column, right-aligned, with the column names above (wide screens)
  if (!info.project.name.startsWith('mobile')) {
    const heads = await dlg.locator('table[aria-labelledby=cl-title] thead th').allTextContents();
    expect(heads).toEqual(['Aktiv', 'Liste', 'Einträge', 'Stand', 'Rang', 'Aktionen']);
    const xs = await rows.locator('td.cl-num').evaluateAll(n => n.map(c => Math.round(c.getBoundingClientRect().right)));
    expect(new Set(xs).size).toBe(1);
  }
  // quick view: the first rows, then a search narrows it (umlauts folded)
  await rows.first().locator('[data-act=view]').click();
  const view = dlg.locator('.cl-view');
  await expect(view).toBeVisible();
  await expect(dlg.locator('.cl-main-body')).toBeHidden();
  await expect(dlg.locator('#cl-view-search')).toBeFocused();
  await expect(dlg.locator('.cl-view .cl-count')).toContainText('200 von 301 Treffern angezeigt');
  await expect(view.locator('tbody tr')).toHaveCount(200);
  await dlg.locator('#cl-view-search').fill('muller graz');
  await expect(view.locator('tbody tr')).toHaveCount(1);
  await expect(view.locator('tbody tr')).toContainText('OE0QXZ');
  await expect(dlg.locator('.cl-view .cl-count')).toContainText('1 von 301 Einträgen');
  await dlg.locator('#cl-view-search').fill('kein-treffer-xyz');
  await expect(dlg.locator('.cl-view .cl-count')).toContainText('Kein Treffer');
  await dlg.locator('#cl-view-search').press('Escape');             // clears the search first
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('#cl-view-search')).toHaveValue('');
  await view.getByRole('button', { name: /Zurück zu den Listen/ }).click();
  await expect(dlg.locator('.cl-main-body')).toBeVisible();
  await expect(rows.first().locator('[data-act=view]')).toBeFocused();
  // the buttons of every row sit in the same columns
  if (!info.project.name.startsWith('mobile')) {
    const lefts = sel => rows.locator(sel).evaluateAll(n => n.map(b => Math.round(b.getBoundingClientRect().left)));
    expect(new Set(await lefts('[data-act=view]')).size).toBe(1);
    expect(new Set(await lefts('[data-act=up]')).size).toBe(1);
  }
  // looking at a list works while it is switched off, and while it is deleted
  await rows.first().locator('input[data-act=enable]').uncheck();
  await expect(rows.first()).toContainText('ausgeschaltet');
  await rows.first().locator('[data-act=view]').click();
  await expect(dlg.locator('#cl-view-search')).toBeFocused();
  await expect(dlg.locator('.cl-view .cl-count')).toContainText('301 Einträge');
  await view.getByRole('button', { name: /Zurück zu den Listen/ }).click();
  await rows.first().locator('[data-act=delete]').click();
  const deleted = rows.last();
  await expect(deleted.locator('[data-act=restore]')).toBeVisible();
  await deleted.locator('[data-act=view]').click();
  await expect(dlg.locator('.cl-view .cl-count')).toContainText('301 Einträge');
  await view.getByRole('button', { name: /Zurück zu den Listen/ }).click();
  await rows.last().locator('[data-act=restore]').click();
  // the Austrian list can be looked at too, and it has entries
  await expect(rows.nth(1).locator('td.cl-num')).not.toHaveText('0');
  await rows.nth(1).locator('[data-act=view]').click();
  await dlg.locator('#cl-view-search').fill('OE1');
  await expect(view.locator('tbody tr').first()).toContainText('OE1');
});

test('callsign lists: the test search covers the active lists and names the list of each entry', async ({ page }) => {
  await open(page);
  const dlg = await openLists(page);
  const tmp = await mkdtemp(pathJoin(tmpdir(), 'netlog-lists-'));
  const csv = pathJoin(tmp, 'meine.csv');
  const notes = pathJoin(tmp, 'noten.txt');
  await writeFile(csv, 'call;name;qth\nOE0QXA;Anna Privat;Graz\nOE0QXB;Bernd\n');
  await writeFile(notes, '# TITLE: Hams of Note\nOE0QXA 🤩 [Quirlmeister](https://example.org/e)\n');
  await dlg.locator('input[type=file]').setInputFiles(csv);
  await expect(dlg.locator('table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await dlg.locator('input[type=file]').setInputFiles(notes);
  await expect(dlg.locator('table[aria-labelledby=cl-title] tbody tr')).toHaveCount(3);
  const search = dlg.locator('#cl-test-search');
  await expect(dlg.locator('.cl-test .cl-count')).toContainText('Durchsucht 3 eingeschaltete');
  await search.fill('oe0qxa');
  const rows = dlg.locator('.cl-test table[aria-labelledby=cl-entries-title] tbody tr');   // entries per list
  // the exact callsign first, then similar ones (one edit away), as in the check-in field
  await expect(rows.filter({ hasText: 'OE0QXA' })).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Anna Privat');
  await expect(rows.nth(0)).toContainText('meine');          // the list it comes from
  await expect(rows.nth(1)).toContainText('Quirlmeister');
  await expect(rows.nth(1)).toContainText('Hams of Note');
  const box = dlg.locator('.cl-merged-box');                // the combined result, apart from the entries
  await expect(box).toBeVisible();
  await expect(box).toContainText('das sehen die Tools');
  const first = box.locator('tbody tr').first();               // the exact callsign comes first
  await expect(first).toContainText('OE0QXA');
  await expect(first).toContainText('Anna Privat');
  await expect(first).toContainText('aus meine');       // name and QTH from the CSV
  await expect(first).toContainText('Quirlmeister');
  await expect(first).toContainText('aus Hams of Note');
  await search.fill('oe0qx?');                                 // partial callsign, as in the check-in field
  await expect(box.locator('tbody tr').filter({ hasText: 'OE0QXA' })).toHaveCount(1);   // the pattern fits both of ours (and real ones of the Austrian list)
  await expect(box.locator('tbody tr').filter({ hasText: 'OE0QXB' })).toHaveCount(1);
  await search.fill('oe0qxa');
  await search.fill('quirlmeister');                                 // notes are searched too
  await expect(rows).toHaveCount(2);
  // a list that is switched off drops out of the results
  await dlg.locator('table[aria-labelledby=cl-title] tbody tr').nth(1).locator('input[data-act=enable]').uncheck();   // Hams of Note
  await expect(rows).toHaveCount(0);
  await expect(dlg.locator('.cl-test .cl-count')).toContainText('Kein Treffer in 2 eingeschalteten');
  await search.fill('OE0QXB');
  await expect(rows.filter({ hasText: 'OE0QXB' })).toHaveCount(1);
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(dlg).toBeVisible();

  // the order of the lists is the priority of the lookup: the top list wins
  const second = pathJoin(tmp, 'zweite.csv');
  await writeFile(second, 'call;name;qth\nOE0QXA;Anna Zweit;Wels\n');
  const lists = dlg.locator('table[aria-labelledby=cl-title] tbody tr');
  await dlg.locator('input[type=file]').setInputFiles(second);
  await expect(lists).toHaveCount(4);
  await expect(lists.nth(2)).toContainText('zweite');             // before the Austrian list
  await search.fill('oe0qxa');
  const winner = dlg.locator('.cl-merged-box tbody tr').first();
  await expect(winner).toContainText('Anna Privat');                // "meine" is above "zweite"
  await expect(winner).toContainText('aus meine');
  await lists.nth(2).locator('[data-act=up]').click();             // zweite above Hams of Note
  await lists.nth(1).locator('[data-act=up]').click();             // and above meine
  await expect(lists.first()).toContainText('zweite');
  await expect(winner).toContainText('Anna Zweit');                 // now it decides
  await expect(winner).toContainText('aus zweite');
  await expect(winner).toContainText('Wels');
  const entries = dlg.locator('.cl-test table[aria-labelledby=cl-entries-title] tbody tr');
  await expect(entries.nth(0)).toContainText('zweite');             // the entries follow the same order
  await expect(entries.nth(1)).toContainText('meine');
});

test('callsign lists: a change made in another tab shows when the window is looked at again', async ({ page }) => {
  await open(page);
  await toSessions(page);
  await expect(page.locator('#lists-summary')).toContainText('1 von 1 Listen');
  const other = await page.context().newPage();
  await other.goto('tools/netlog/');
  await expect.poll(() => other.evaluate(() => globalThis.NETLOG_READY === true)).toBe(true);
  await toSessions(other);
  await other.locator('#btn-lists-open').click();
  const tmp = await mkdtemp(pathJoin(tmpdir(), 'netlog-lists-'));
  const csv = pathJoin(tmp, 'drueben.csv');
  await writeFile(csv, 'call;name;qth\nOE0QXA;Anna Drüben;Steyr\n');
  await other.locator('#callsign-lists-dlg input[type=file]').setInputFiles(csv);
  await expect(other.locator('#callsign-lists-dlg table[aria-labelledby=cl-title] tbody tr')).toHaveCount(2);
  await other.close();
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));       // what the browser does on returning to the window
  await expect(page.locator('#lists-summary')).toContainText('2 von 2 Listen');
  await startSession(page);
  await page.locator('#checkin-call').fill('OE0QXA');
  await expect(page.locator('#checkin-info')).toContainText('Anna Drüben');
});

test('Close the net: every station is checked out, the log says "net closed", one undo takes it back', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB']) await checkIn(page, c);
  await page.locator('#tab-control').click();
  await page.locator('#btn-close-net').click();
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_APP.sd.participants.map(p => p.status).join())).toBe('out,out');
  await page.locator('#tab-log').click();
  await expect(page.locator('#log-rounds li.event-line').filter({ hasText: /UTC net closed$/ })).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_APP.sd.participants.map(p => p.status).join())).toBe('active,active');
  await expect(page.locator('#log-rounds li.event-line').filter({ hasText: 'net closed' })).toHaveCount(0);
});

test('header: one status chip says OK or what needs a look; its panel has the details; Esc closes it', async ({ page }) => {
  await open(page, { lang: 'en' });
  await ready(page);
  const sum = page.locator('#st-summary');
  await expect(sum).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#st-panel')).toBeHidden();
  await sum.click();
  await expect(page.locator('#st-panel')).toBeVisible();
  await expect(page.locator('#st-panel #st-offline')).toBeVisible();
  await expect(page.locator('#st-panel #st-storage')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#st-panel')).toBeHidden();
  await expect(sum).toBeFocused();
  // a session with unsaved notes: the chip warns, with a word, not only a colour
  await startSession(page);
  await checkIn(page, 'OE0QXB');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('a note');
  await page.keyboard.press('Enter');
  await expect(sum).toContainText(/⚠/);
});

// The status panel is a Bootstrap collapse that closes by Esc and by a click
// outside, also while it still opens; its chip keeps the arrow keys for the
// list of participants.
test('status panel: Esc from anywhere, Esc while it opens, a click outside, arrow keys on the chip', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB']) await checkIn(page, c);
  const chip = page.locator('#st-summary');
  const panel = page.locator('#st-panel');
  const shown = page.locator('#st-panel.show');
  const closed = async () => {
    await expect(panel).toBeHidden();
    await expect(chip).toHaveAttribute('aria-expanded', 'false');
  };
  // ↓ on the chip moves in the list, the panel stays closed
  await chip.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#roster button.person:focus')).toHaveCount(1);
  await closed();
  // the chip opens it and keeps the focus
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(shown).toBeVisible();
  await expect(chip).toBeFocused();
  await expect(chip).toHaveAttribute('aria-expanded', 'true');
  // Esc from another control
  await page.locator('#btn-help').focus();
  await page.keyboard.press('Escape');
  await closed();
  await expect(chip).toBeFocused();
  // a click outside
  await chip.click();
  await expect(shown).toBeVisible();
  await page.locator('footer').click({ position: { x: 2, y: 2 } });
  await closed();
  // Esc while the panel opens
  expect(await closeWhileOpening(page, '#st-summary', '#st-panel')).toBe(true);
  await closed();
  await expect(chip).toBeFocused();
});

// The forms of "Sessions & series" open in place (Bootstrap collapses).
test('panels: the two forms open with the focus in the first field, one at a time; Cancel and Esc return the focus', async ({ page }) => {
  await open(page, { lang: 'en' });
  const sBtn = page.locator('#btn-new-session');
  const srBtn = page.locator('#btn-new-series');
  const session = page.locator('#session-form');
  const series = page.locator('#series-form');
  const state = async (btn, on) => expect(btn).toHaveAttribute('aria-expanded', String(on));
  await sBtn.click();
  await expect(page.locator('#sf-series')).toBeFocused();
  await state(sBtn, true);
  await expect(page.locator('#session-form.show')).toBeVisible();
  await page.locator('#btn-session-cancel').click();
  await expect(session).toBeHidden();
  await expect(sBtn).toBeFocused();
  await state(sBtn, false);
  // the keyboard: Enter, then typing at once loses no character
  await srBtn.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Evening');
  await expect(page.locator('#srf-name')).toHaveValue('Evening');
  await expect(page.locator('#series-form.show')).toBeVisible();
  // the other form closes this one
  await sBtn.click();
  await expect(series).toBeHidden();
  await expect(page.locator('#session-form.show')).toBeVisible();
  await state(srBtn, false);
  await srBtn.click();
  await expect(session).toBeHidden();
  await expect(page.locator('#srf-name')).toBeFocused();
  await expect(page.locator('#srf-name')).toHaveValue(''); // a new form
  await page.keyboard.press('Escape');
  await expect(series).toBeHidden();
  await expect(srBtn).toBeFocused();
  // both at once, before the first animation ends
  await page.evaluate(() => { document.querySelector('#btn-new-session').click(); document.querySelector('#btn-new-series').click(); });
  await expect(page.locator('#series-form.show')).toBeVisible();
  await expect(session).toBeHidden();
  await state(sBtn, false);
  await page.locator('#btn-series-cancel').click();
  await expect(series).toBeHidden();
  // Esc while a form opens
  for (const [btn, form] of [['#btn-new-session', '#session-form'], ['#btn-new-series', '#series-form']]) {
    expect(await closeWhileOpening(page, btn, form), form).toBe(true);
    await expect(page.locator(form)).toBeHidden();
    await expect(page.locator(btn)).toBeFocused();
    await state(page.locator(btn), false);
  }
  // a click on the button while its form still closes opens it again
  await sBtn.click();
  await expect(page.locator('#session-form.show')).toBeVisible();
  expect(await page.evaluate(() => {
    document.querySelector('#btn-session-cancel').click();
    document.querySelector('#btn-new-session').click();
    return document.querySelector('#session-form').classList.contains('collapsing');
  })).toBe(true);
  await expect(page.locator('#session-form.show')).toBeVisible();
  await expect(page.locator('#sf-series')).toBeFocused();
  await state(sBtn, true);
  // a click on the button of an open form closes it, and it stays closed
  await sBtn.click();
  await expect(page.locator('#session-form')).toBeHidden();
  await state(sBtn, false);
});

test('panels: a series card opens the forms with its values, also when they are open; they are closed after saving', async ({ page }) => {
  await open(page, { lang: 'en' });
  const addSeries = async name => {
    await page.locator('#btn-new-series').click();
    await page.locator('#series-form.show').waitFor();
    await page.locator('#srf-name').fill(name);
    await page.locator('#series-form button[type=submit]').click();
    await expect(page.locator('#series-form')).toBeHidden();
    await expect(page.locator('#btn-new-series')).toBeFocused();
  };
  await addSeries('Net one');
  await addSeries('Net two');
  const card = name => page.locator('#series-list section.series-card', { hasText: name });
  const name = page.locator('#srf-name');
  const chosen = () => page.locator('#sf-series').evaluate(s => s.selectedOptions[0].text);
  // edit: closed form, then the open one filled again
  await card('Net one').locator('[data-act=edit-series]').click();
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('Net one');
  await expect(page.locator('#series-form-title')).toHaveText('Edit series');
  await expect(page.locator('#series-form.show')).toBeVisible();
  await card('Net two').locator('[data-act=edit-series]').click();
  await expect(name).toHaveValue('Net two');
  await expect(name).toBeFocused();
  // a session in a series
  await card('Net two').locator('[data-act=new-in]').click();
  await expect(page.locator('#sf-series')).toBeFocused();
  expect(await chosen()).toBe('Net two');
  await expect(page.locator('#series-form')).toBeHidden();
  await expect(page.locator('#session-form.show')).toBeVisible();
  await card('Net one').locator('[data-act=new-in]').click();
  await expect(page.locator('#sf-series')).toBeFocused();
  expect(await chosen()).toBe('Net one');
  // started: closed when the operator comes back
  await page.locator('#session-form button[type=submit]').click();
  await expect(page.locator('#view-live')).toBeVisible();
  await page.locator('#btn-sessions').click();
  await expect(card('Net one')).toBeVisible();
  await expect(page.locator('#session-form')).toBeHidden();
  await expect(page.locator('#btn-new-session')).toHaveAttribute('aria-expanded', 'false');
  // the toolbar's button starts with no series again
  await page.locator('#btn-new-session').click();
  await expect(page.locator('#sf-series')).toHaveValue('');
});

test('Back returns the focus to the button of the note it was on', async ({ page }) => {
  await open(page, { lang: 'en' });
  await oneNote(page, 'Comes back.');
  const del = page.locator('#station-rounds li.note button[data-act=delete]');
  await del.focus();
  await page.keyboard.press('m');
  await expect(page.locator('#view-turn')).toBeVisible();
  await page.keyboard.press('b');
  await expect(page.locator('#view-live')).toBeVisible();
  await expect(del).toBeFocused();
});

// The list is 270 px wide; "Return" takes a part of the row of a paused station.
test('roster: the badges of a paused net control stay in its row, beside "Return"', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jona');
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Antenna changed.');
  await page.keyboard.press('Enter');
  await page.locator('#btn-ncs').click();
  await page.locator('#station-rounds button.flag[data-act=flag]').first().click(); // an open response
  const row = page.locator('#roster li.ncs');
  await expect(row.locator('.badges')).toContainText('↩ 1');
  const before = await row.boundingBox();
  await page.locator('#btn-status-quick').click();
  await expect(row.locator('button.reactivate')).toBeVisible();
  // the list does not move under the pointer (on a phone "Return" is 44 px high)
  if (page.viewportSize().width >= 768) expect((await row.boundingBox()).height).toBeLessThanOrEqual(before.height + 2);
  const [badges, button] = await Promise.all([row.locator('.badges'), row.locator('button.person')].map(l => l.boundingBox()));
  expect(badges.x + badges.width).toBeLessThanOrEqual(button.x + button.width);
});

// No view scrolls sideways at 320 CSS px (WCAG 1.4.10); tables and the
// timeline scroll in their own region.
test('reflow: every view and panel fits 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, { lang: 'de' });
  await page.setInputFiles('#import-file', pathJoin(import.meta.dirname, '../../examples/backups/netlog-full.json'));
  await expect(page.locator('#data-msg')).toContainText('Importiert');
  // the page, and the views and cards in it: they scroll or clip on their own, so the page does not show it
  const fits = what => expect.poll(() => page.evaluate(() => [document.documentElement, ...document.querySelectorAll('section.view, section.view .card')]
    .filter(n => n.clientWidth > 0 && n.scrollWidth > n.clientWidth)
    .map(n => `${n.id || n.className || n.tagName}: ${n.scrollWidth} > ${n.clientWidth}`)), what).toEqual([]);
  await page.locator('#series-list .card-toggle').first().click();
  await fits('sessions');
  for (const form of ['session', 'series']) {
    await page.locator(`#btn-new-${form}`).click();
    await expect(page.locator(`#${form}-form.show`)).toBeVisible();
    await fits(`${form} form`);
  }
  await page.locator('#series-list button.session-open').first().click();
  await expect(page.locator('#view-live')).toBeVisible();
  await page.locator('#roster button.person').nth(2).click();
  await page.locator('#btn-history').click();
  await page.locator('#btn-edit-identity').click();
  await fits('notes, history, edit panel');
  await page.locator('#st-summary').click();
  await expect(page.locator('#st-panel.show')).toBeVisible();
  await fits('status panel');
  await page.keyboard.press('Escape');
  await page.locator('#tab-log').click();
  await expect(page.locator('#view-log')).toBeVisible();
  await fits('log');
  await page.locator('#tab-control').click();
  await page.locator('#rr-details summary').click();
  await expect(page.locator('#rr-body table')).toBeVisible();
  await fits('net control');
  await page.locator('#roster li.own button.person').click();
  await expect(page.locator('#view-turn')).toBeVisible();
  await fits('my turn');
});

// OE0QXA's note mentions OE0QXB (and OE0QXY, who is not checked in).
const MENTION_NOTE = 'Ask @oe0qxb about the antenna. @OE0QXY too';
async function mentionNet(page) {
  await startSession(page);
  for (const c of ['OE0QXA', 'OE0QXB']) await checkIn(page, c);
  await openStation(page, 'OE0QXA');
  await page.keyboard.type(MENTION_NOTE);
  await page.keyboard.press('Enter');
  await expect(notesOf(page)).toHaveCount(1);
}
const onAirB = async page => {
  await openStation(page, 'OE0QXB');
  await page.keyboard.type('Copy.');
  await page.keyboard.press('Enter');
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXB');
};

test('@CALLSIGN mentions: a bold pill that opens the station by click and Enter; during its turn emphasised and listed in its notes as a reference', async ({ page, browserName }) => {
  await open(page, { lang: 'en' });
  await mentionNet(page);
  const row = page.locator('#station-rounds li.note').first();
  const ta = row.locator('textarea.note-text');
  const mention = row.locator('.note-view button.mention');
  // only the checked-in station is a link; the field keeps the text as typed
  await expect(mention).toHaveCount(1);
  await expect(mention).toHaveText('@oe0qxb');
  await expect(mention).toHaveAccessibleName('@oe0qxb: open the notes of OE0QXB');
  await expect(ta).toHaveValue(MENTION_NOTE);
  const look = await mention.evaluate(b => { const c = getComputedStyle(b); return { weight: Number(c.fontWeight), radius: parseFloat(c.borderTopLeftRadius), border: parseFloat(c.borderTopWidth) }; });
  expect(look.weight).toBeGreaterThanOrEqual(700);
  expect(look.radius).toBeGreaterThan(0);
  expect(look.border).toBeGreaterThan(0);
  const color = () => ta.evaluate(e => getComputedStyle(e).color);
  expect(await color()).toBe('rgba(0, 0, 0, 0)');
  // a click on the text edits the note: the field shows its own text
  await ta.click({ position: { x: 8, y: 10 } });
  await expect(ta).toBeFocused();
  expect(await color()).not.toBe('rgba(0, 0, 0, 0)');
  // keyboard: Tab from the field reaches the mention (Safari: Option+Tab
  // reaches buttons by default), Enter opens the station
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(mention).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#roster button.person', { hasText: 'OE0QXB' })).toBeFocused();
  await page.keyboard.press('b');
  await expect(page.locator('#station-call')).toHaveText('OE0QXA');
  await mention.click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');
  await expect(page.locator('#station-mentions')).toBeHidden(); // not on air yet

  // OE0QXB's turn: the mention is emphasised, the note is listed in its notes
  await onAirB(page);
  const refs = page.locator('#station-mentions li.mention-ref');
  await expect(page.locator('#station-mentions')).toBeVisible();
  await expect(refs).toHaveCount(1);
  const utc = await page.evaluate(text => globalThis.NETLOG_APP.sd.notes.find(n => n.text === text).time.iso.slice(11, 16), MENTION_NOTE);
  await expect(refs.locator('.time')).toHaveText(`${utc} UTC`);
  // the reference keeps UTC when the header shows local time
  await page.locator('#time-toggle button[data-time=local]').click();
  await expect(refs.locator('.time')).toHaveText(`${utc} UTC`);
  await page.locator('#time-toggle button[data-time=utc]').click();
  await expect(refs.locator('.ref-round')).toHaveText('Round 1');
  await expect(refs.locator('button.station')).toHaveText('OE0QXA');
  await expect(refs.locator('.ref-text')).toHaveText(MENTION_NOTE.replace('@oe0qxb', '● @oe0qxb'));
  // a reference, not a copy: still two notes, the original at OE0QXA
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.notes.length)).toBe(2);
  await page.locator('#roster button.person', { hasText: 'OE0QXA' }).click();
  await expect(mention).toHaveClass(/on-air/);
  await expect(mention.locator('.sym')).toBeVisible();
  await expect(mention).toHaveAccessibleName('@oe0qxb: open the notes of OE0QXB, speaking now');
  // the reference's station link opens the original note
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await refs.locator('button.station').click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXA');
  await expect(row).toBeFocused();

  // the Continuous Log: the same link
  await page.locator('#tab-log').click();
  const logMention = page.locator('#log-rounds .note-view button.mention');
  await expect(logMention).toHaveCount(1);
  await expect(logMention).toHaveClass(/on-air/);
  await logMention.click();
  await expect(page.locator('#station-call')).toHaveText('OE0QXB');

  // after the turn: no emphasis, no references
  await openStation(page, 'OE0QXA');
  await page.keyboard.type('Over.');
  await page.keyboard.press('Enter');
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXA');
  await expect(mention).not.toHaveClass(/on-air/);
  await expect(mention.locator('.sym')).toBeHidden();
  await page.locator('#roster button.person', { hasText: 'OE0QXB' }).click();
  await expect(page.locator('#station-mentions')).toBeHidden();
});

test('@CALLSIGN mentions: Tab after an edit reaches the mention; undo while it has the focus shows the stored text', async ({ page, browserName }) => {
  await open(page, { lang: 'en' });
  await mentionNet(page);
  const row = page.locator('#station-rounds li.note').first();
  const ta = row.locator('textarea.note-text');
  const view = row.locator('.note-view');
  const mention = view.locator('button.mention');
  await ta.click({ position: { x: 12, y: 12 } }); // on the first word, not on the mention
  await ta.evaluate(e => e.setSelectionRange(e.value.length, e.value.length));
  await page.keyboard.type(' Over.');
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(mention).toBeFocused();
  await expect(view).toHaveText(`${MENTION_NOTE} Over.`);
  await page.keyboard.press('Control+z');
  await expect(ta).toHaveValue(MENTION_NOTE);
  await expect(view).toHaveText(MENTION_NOTE);
  await expect(mention).toBeFocused();
});

test('@CALLSIGN mentions: Tab after an edit that removes the last mention moves on to the next control', async ({ page, browserName }) => {
  await open(page, { lang: 'en' });
  await mentionNet(page);
  const row = page.locator('#station-rounds li.note').first();
  const ta = row.locator('textarea.note-text');
  await ta.click({ position: { x: 12, y: 12 } }); // on the first word, not on the mention
  await ta.evaluate(e => e.select());
  await page.keyboard.type('Over.');
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(row.locator('button.flag')).toBeFocused();
  await expect(row.locator('.note-view')).toBeHidden();
});

for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`@CALLSIGN mentions: axe-core WCAG 2.2 A/AA in Live Notes and the log, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await open(page, { lang: 'en' });
    await mentionNet(page);
    await onAirB(page);
    await page.keyboard.press('Escape');
    const axe = () => page.evaluate(async () => {
      // (the colours of a tab just left fade for 0.15 s: measure the settled ones)
      await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
      const r = await globalThis.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    await expect(page.locator('#station-mentions li.mention-ref')).toHaveCount(1);
    expect(await axe()).toEqual([]);
    await page.locator('#tab-log').click();
    const logRow = page.locator('#log-rounds li.note', { has: page.locator('button.mention') });
    await expect(logRow.locator('button.mention')).toHaveClass(/on-air/);
    // the field under the links never paints its text over them
    expect(await logRow.locator('textarea.note-text').evaluate(e => getComputedStyle(e).color)).toBe('rgba(0, 0, 0, 0)');
    expect(await axe()).toEqual([]);
  });
}

// The turn strip's chips: their name starts with the call and the tags they
// show, then the state, so a speech user can say what they see (WCAG 2.5.3,
// #339).
test('turn strip: a chip\'s name starts with its visible text (label in name)', async ({ page }) => {
  requireAxe(test);
  await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
  await open(page, { lang: 'de' });
  await page.setInputFiles('#import-file', pathJoin(import.meta.dirname, '../../examples/backups/netlog-full.json'));
  await expect(page.locator('#data-msg')).toContainText('Importiert');
  await page.locator('#series-list .card-toggle').first().click();
  await page.locator('#series-list button.session-open').first().click();
  await expect(page.locator('#view-live')).toBeVisible();
  const chips = page.locator('#speak-strip button');
  await expect(chips).toHaveCount(2);
  await expect(chips.nth(0)).toHaveAccessibleName('OE0QXA ich – spricht gerade');
  await expect(chips.nth(1)).toHaveAccessibleName('OE0QXB NCS – als Nächstes, Rundenleitung');
  const violations = await page.evaluate(async () => (await globalThis.axe.run('#speak-strip', { runOnly: ['label-content-name-mismatch'], resultTypes: ['violations'] })).violations.map(v => v.id));
  expect(violations).toEqual([]);
});

// The view with the links lies over the note's field: one box, so the text
// does not move when the field takes the focus.
test('@CALLSIGN mentions: the linked text lies exactly over the field', async ({ page }) => {
  await open(page, { lang: 'en' });
  await mentionNet(page);
  const body = page.locator('#station-rounds li.note .note-body.has-view').first();
  await expect(body).toBeVisible();
  const box = await body.evaluate(b => [...b.children].map(n => {
    const c = getComputedStyle(n);
    const r = n.getBoundingClientRect();
    return [r.left, r.top, r.width, c.paddingTop, c.paddingLeft, c.paddingRight, c.borderTopWidth, c.borderLeftWidth, c.fontSize, c.lineHeight, c.fontFamily];
  }));
  expect(box[1]).toEqual(box[0]);
});

// ---------- operator comments with "!" (issue #351) ----------

async function logHas(page, text) {
  await page.locator('#tab-log').click();
  const row = page.locator('#log-rounds li.note.comment').filter({ has: page.locator('textarea.note-text') });
  await expect.poll(() => values(row.locator('textarea.note-text'))).toContain(text);
  return row;
}

test('operator comment from the check-in box: "!" and the buttons switch, other input is refused with the reason, Backspace goes back', async ({ page }) => {
  await open(page, { lang: 'en' });
  await startSession(page);
  const form = page.locator('#checkin-form');
  const call = page.locator('#checkin-call');
  const text = page.locator('#checkin-ctext');
  const [ciB, cB] = [form.locator('button[data-mode=checkin]'), form.locator('button[data-mode=comment]')];
  // "!" first: the form is a comment, the rest of the text stays
  await call.click();
  await page.keyboard.type('!Repeater');
  await expect(form).toHaveClass(/comment-mode/);
  await expect(text).toBeFocused();
  await expect(text).toHaveValue('Repeater');
  await expect(cB).toHaveAttribute('aria-pressed', 'true');
  await expect(call).toBeHidden();
  await expect(form.locator('button[type=submit]')).toHaveAccessibleName('Save comment');
  // Backspace in the empty comment goes back
  for (let i = 0; i < 'Repeater'.length; i++) await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(call).toBeFocused();
  await expect(ciB).toHaveAttribute('aria-pressed', 'true');
  // other input: refused with the reason, nothing hidden
  await page.locator('#checkin-name').fill('Jonas');
  await call.click();
  await page.keyboard.type('!');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#checkin-refuse')).toHaveText('For a comment, first add this station or clear the fields.');
  await expect(page.locator('#checkin-name')).toHaveValue('Jonas');
  await cB.click();
  await expect(form).not.toHaveClass(/comment-mode/);
  await page.locator('#checkin-name').fill('');
  // the button switches too; an empty comment is not saved
  await cB.click();
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#checkin-refuse')).toHaveText('');
  await text.press('Enter');
  await expect(page.locator('#checkin-refuse')).toHaveText('An empty comment is not saved: type the text first.');
  await text.fill('Repeater is down');
  await ciB.click();
  await expect(page.locator('#checkin-refuse')).toHaveText('First save the comment or delete its text.');
  await expect(form).toHaveClass(/comment-mode/);
  // saved: back to the check-in, the comment in the log, no station
  await text.press('Enter');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(call).toBeFocused();
  await expect(page.locator('#roster li')).toHaveCount(0);
  const rows = await logHas(page, 'Repeater is down');
  await expect(rows.first().locator('.comment-mark')).toHaveText('Comment');
  await expect(rows.first().locator('button.flag, button.task')).toHaveCount(2);
  await expect(rows.first().locator('button.flag')).toBeHidden();
  await expect(rows.first().locator('button.task')).toBeHidden();
  await expect(rows.first().locator('button.station')).toBeHidden();
  await expect(page.locator('#log-rounds section.round.current .card-header .hint')).toHaveText('0 notes · 1 comment');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.notes.map(n => [n.participantId, n.contributionId, n.text]))).toEqual([[null, null, 'Repeater is down']]);
});

test('operator comment from the add line of Net Control; a draft of it comes back after a reload', async ({ page }) => {
  await open(page, { lang: 'de' });
  await startSession(page);
  await page.locator('#tab-control').click();
  const form = page.locator('#ctl-add-form');
  const call = page.locator('#ctl-add-call');
  await page.locator('#ctl-add-ncs').check();
  await call.click();
  await page.keyboard.type('!');
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#ctl-add-refuse')).toHaveText('Für einen Kommentar erst diese Station eintragen oder die Felder leeren.');
  await page.locator('#ctl-add-ncs').uncheck();
  await call.fill('');
  await call.click();
  await page.keyboard.type('!Netz pausiert');
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#ctl-add-ctext')).toHaveValue('Netz pausiert');
  await expect(page.locator('#ctl-add-refuse')).toHaveText('');
  // the draft survives a reload: the form opens as a comment with its text
  await page.evaluate(() => globalThis.NETLOG_APP.flush());
  await page.reload();
  await ready(page);
  await page.locator('#tab-control').click();
  await expect(form).toHaveClass(/comment-mode/);
  await expect(page.locator('#ctl-add-ctext')).toHaveValue('Netz pausiert');
  await page.locator('#ctl-add-ctext').press('Enter');
  await expect(form).not.toHaveClass(/comment-mode/);
  await logHas(page, 'Netz pausiert');
  await page.reload();
  await ready(page);
  await page.locator('#tab-control').click();
  await expect(form).not.toHaveClass(/comment-mode/);
  await expect(page.locator('#ctl-add-ctext')).toHaveValue('');
});

test('"!" in the new-note field of a station: a comment on the net, no note, no turn, no question', async ({ page }) => {
  await open(page, { lang: 'de' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await openStation(page, 'OE0QXB');
  const line = page.locator('#station-rounds .composer-comment');
  const question = page.locator('#station-rounds .composer button.flag');
  await expect(line).toHaveAttribute('role', 'status');
  await page.keyboard.type('!Relais');
  await expect(line).toHaveText('Operator-Kommentar zur Runde, keine Notiz für OE0QXB');
  await expect(question).toBeDisabled();
  await expect(page.locator('#roster li.on-air')).toHaveCount(0);
  // the "!" removed: a note again (and the station speaks)
  await toEnd(composer(page));
  await composer(page).evaluate(ta => ta.setSelectionRange(0, 1));
  await page.keyboard.press('Delete');
  await expect(line).toHaveText('');
  await expect(question).toBeEnabled();
  await expect(page.locator('#roster li.on-air .call')).toHaveText('OE0QXB');
  await page.keyboard.press('Enter');
  await expect(notesOf(page)).toHaveCount(1);
  // an empty comment: nothing saved, the field keeps the "!"
  await page.keyboard.type('!  ');
  await page.keyboard.press('Enter');
  await expect(composer(page)).toHaveValue('!  ');
  expect(await page.evaluate(() => globalThis.NETLOG_APP.sd.notes.length)).toBe(1);
  // the reason is visible text next to the field; more typing clears it
  await expect(line).toHaveText('Ein leerer Kommentar wird nicht gespeichert: zuerst den Text eingeben.');
  await page.keyboard.type('x');
  await expect(line).toHaveText('Operator-Kommentar zur Runde, keine Notiz für OE0QXB');
  await page.keyboard.press('Backspace');
  await composer(page).fill('');
  // the comment: a draft through a reload, then saved without the "!"
  await page.keyboard.type('! Relais ausgefallen');
  await page.keyboard.press('Control+Shift+Enter'); // no question: nothing
  await expect(composer(page)).toHaveValue('! Relais ausgefallen');
  await page.evaluate(() => globalThis.NETLOG_APP.flush());
  await page.reload();
  await ready(page);
  await expect(composer(page)).toHaveValue('! Relais ausgefallen');
  await expect(line).toHaveText('Operator-Kommentar zur Runde, keine Notiz für OE0QXB');
  await composer(page).focus();
  await page.keyboard.press('Enter');
  await expect(composer(page)).toHaveValue('');
  await expect(line).toHaveText('');
  await expect(notesOf(page)).toHaveCount(1);
  const turns = () => page.evaluate(() => globalThis.NETLOG_APP.sd.contributions.length);
  expect(await turns()).toBe(1);
  // "!" added to a saved note changes nothing
  await notesOf(page).first().click();
  await notesOf(page).first().evaluate(ta => ta.setSelectionRange(0, 0));
  await page.keyboard.type('!');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => [...globalThis.NETLOG_APP.sd.notes].sort((a, b) => a.seq - b.seq).map(n => [n.participantId === null, n.text]))).toEqual([[false, '!Relais'], [true, 'Relais ausgefallen']]);
  await logHas(page, 'Relais ausgefallen');
  await expect(page.locator('#log-rounds section.round.current .card-header .hint')).toHaveText('1 Notiz · 1 Kommentar');
});

test('operator comment: the search finds it under "Operator-Kommentare" and opens it in the log; delete, restore, move dialog', async ({ page }) => {
  await open(page, { lang: 'de' });
  await startSession(page);
  await checkIn(page, 'OE0QXB', 'Jonas');
  await page.locator('#checkin-call').click();
  await page.keyboard.type('!Relais ausgefallen');
  await page.keyboard.press('Enter');
  await expect(page.locator('#checkin-form')).not.toHaveClass(/comment-mode/);
  await expect.poll(() => page.evaluate(() => globalThis.NETLOG_APP.sd.notes.length)).toBe(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await expect(page.locator('#search-q')).toBeFocused();
  await page.keyboard.type('relais');
  await expect(page.locator('#search-results li')).toHaveCount(1);
  await expect(page.locator('#search-results li')).toContainText('Runde 1 · Operator-Kommentar');
  await page.locator('#search-field').selectOption('note');
  await expect(page.locator('#search-results li')).toHaveCount(0);
  await page.locator('#search-field').selectOption('comment');
  await expect(page.locator('#search-results li')).toHaveCount(1);
  await page.locator('#search-q').press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-log')).toBeVisible();
  const row = page.locator('#log-rounds li.note.comment');
  await expect(row).toBeFocused();
  await expect(row).toHaveAttribute('aria-label', 'Operator-Kommentar, Runde 1: Relais ausgefallen');
  // delete, restore from the list, undo
  await row.locator('button[data-act=delete]').click();
  await expect(page.locator('#log-deleted-summary')).toHaveText('Gelöscht: 0 Notizen · 1 Kommentar');
  await expect(page.locator('#log-deleted-list li')).toContainText('Kommentar: Relais ausgefallen');
  await page.locator('#log-deleted').evaluate(d => { d.open = true; });
  await page.locator('#log-deleted-list button').click();
  await expect(page.locator('#log-rounds li.note.comment')).toHaveCount(1);
  await expect(page.locator('#log-deleted')).toBeHidden();
  // the move dialog of a comment: the round only
  await page.locator('#log-rounds li.note.comment button[data-act=move]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#move-what')).toHaveText('Kommentar: Relais ausgefallen');
  await expect(page.locator('#move-station')).toBeHidden();
  await expect(page.locator('#move-comments')).toBeVisible();
  await expect(page.locator('#move-round')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#log-rounds li.note.comment button[data-act=move]')).toBeFocused();
});

for (const [label, theme, forced] of [['light', 'light', 'none'], ['dark', 'dark', 'none'], ['forced colours', 'light', 'active']]) {
  test(`operator comments: axe-core WCAG 2.2 A/AA on the forms, the composer line and the log, ${label}`, async ({ page, browserName }) => {
    requireAxe(test);
    chromiumForcedColors(test, forced, browserName);
    await page.emulateMedia({ colorScheme: theme, forcedColors: forced });
    await page.addInitScript({ content: AXE }); // an init script is not subject to the page's CSP
    await open(page, { lang: 'de' });
    await startSession(page);
    await checkIn(page, 'OE0QXB', 'Jonas');
    const axe = () => page.evaluate(async () => {
      await Promise.all(document.getAnimations().map(x => x.finished.catch(() => {})));
      const r = await globalThis.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
    });
    // the check-in box as a comment, with a refusal shown; the composer line
    await page.locator('#checkin-call').click();
    await page.keyboard.type('!Relais ausgefallen');
    await page.locator('#checkin-form button[data-mode=checkin]').click();
    await expect(page.locator('#checkin-refuse')).not.toHaveText('');
    await openStation(page, 'OE0QXB');
    await page.keyboard.type('!Netz pausiert');
    await expect(page.locator('#station-rounds .composer-comment')).not.toHaveText('');
    expect(await axe()).toEqual([]);
    await page.keyboard.press('Enter');
    await page.locator('#tab-control').click();
    await page.locator('#ctl-add-form button[data-mode=comment]').click();
    await expect(page.locator('#ctl-add-form')).toHaveClass(/comment-mode/);
    expect(await axe()).toEqual([]);
    await page.locator('#tab-log').click();
    await expect(page.locator('#log-rounds li.note.comment')).toHaveCount(1);
    expect(await axe()).toEqual([]);
  });
}
