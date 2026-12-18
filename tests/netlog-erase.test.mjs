// Netlog's "erase all" (ops.js eraseAll, settings.js): every record, then
// Netlog's own settings on this device; the Wavelog address (shared with
// the Wavelog import page), the shared callsign lists and the other tools'
// data stay. A failed record erase removes no setting. Issue #320.
// Synthetic callsigns only.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// A Map-backed localStorage, installed before the modules that read it.
const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const ls = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: k => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: k => ls.delete(k),
    key: i => [...ls.keys()][i] ?? null,
    get length() { return ls.size; },
    clear: () => ls.clear(),
  },
});
after(() => {
  if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
  else delete globalThis.localStorage;
});

const { memoryStore } = await import('../tools/netlog/js/memstore.js');
const { NETLOG_STORES } = await import('../tools/netlog/js/db.js');
const ops = await import('../tools/netlog/js/ops.js');
const settings = await import('../tools/netlog/js/settings.js');
const keys = await import('../tools/netlog/js/keys.js');

const TAB = 't';
const WAVELOG = 'https://wavelog.example/';
const FOREIGN = {
  'oe1ebg-callsigns:v1:list': '["OE0QXA"]',
  'oe1ebg-confirm-lang': 'de',
  'oe1ebg-places:v1:x': '{}',
};

async function sample() {
  const store = memoryStore(NETLOG_STORES);
  const series = await ops.createSeries(store, { tab: TAB }, { name: 'Evening net' });
  const s = await ops.createSession(store, { tab: TAB }, { seriesId: series.id, own: 'OE0QXZ' });
  const ctx = { sessionId: s.id, tab: TAB };
  const p = await ops.addParticipant(store, ctx, { call: 'OE0QXA', name: 'Mira' });
  await ops.saveProfile(store, ctx, p.id);
  await ops.createNote(store, ctx, { participantId: p.id, text: 'Test note.' });
  return store;
}

function seedSettings() {
  ls.clear();
  for (const k of settings.ERASED_PREFS) ls.set(k, `value of ${k}`);
  ls.set(settings.OWN_PREF, 'OE0QXZ');
  ls.set(settings.WAVELOG_PREF, WAVELOG);
  for (const [k, v] of Object.entries(FOREIGN)) ls.set(k, v);
}

test('erase all: the own callsign and every other Netlog setting go; the Wavelog address, callsign lists and other tools stay', async () => {
  const store = await sample();
  seedSettings();
  assert.equal(await ops.eraseAll(store), true);
  for (const k of settings.ERASED_PREFS) assert.equal(localStorage.getItem(k), null, k);
  assert.equal(localStorage.getItem('oe1ebg-netlog-own-call'), null);
  assert.equal(localStorage.getItem('oe1ebg-netlog-wavelog'), WAVELOG);
  for (const [k, v] of Object.entries(FOREIGN)) assert.equal(localStorage.getItem(k), v, k);
  for (const st of Object.keys(NETLOG_STORES)) assert.equal((await store.getAll(st)).length, 0, st);
});

test('erase all: when the record erase fails, no setting is removed', async () => {
  const store = await sample();
  const failing = { ...store, atomic: () => Promise.reject(new Error('disk full')) };
  seedSettings();
  const before = new Map(ls);
  await assert.rejects(ops.eraseAll(failing), /disk full/);
  assert.deepEqual(new Map(ls), before);
  assert.ok((await store.getAll('sessions')).length > 0, 'the records stay');
});

test('settings.js is the one place that names Netlog settings; the erase list is all of them but the Wavelog address', () => {
  const dir = new URL('../tools/netlog/js/', import.meta.url);
  // no settings: the session locks (lock.js) and the backup format (backup.js)
  const allowed = /^oe1ebg-netlog-(session-|backup$)/;
  for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'settings.js')) {
    const names = [...readFileSync(new URL(f, dir), 'utf8').matchAll(/['"`](oe1ebg-netlog-[^'"`]*)['"`]/g)].map(m => m[1]);
    for (const n of names) assert.match(n, allowed, `${f} names ${n}: declare it in settings.js`);
  }
  const src = readFileSync(new URL('settings.js', dir), 'utf8');
  const declared = new Set([...src.matchAll(/['"`](oe1ebg-netlog-[^'"`]*)['"`]/g)].map(m => m[1]));
  assert.deepEqual(declared, new Set([...settings.ERASED_PREFS, settings.WAVELOG_PREF]));
  assert.ok(!settings.ERASED_PREFS.includes(settings.WAVELOG_PREF));
});

test('keys: loading the bindings again after an erase gives the defaults (an open tab writes no old binding back)', () => {
  ls.clear();
  keys.registerEditCommand('eraseTest', 'Ctrl+Enter', 'keys.x');
  assert.equal(keys.setEditBinding('eraseTest', 'Ctrl+Shift+K'), '');
  assert.equal(keys.EDIT_COMMANDS.eraseTest.binding, 'Ctrl+Shift+K');
  ls.clear();
  keys.loadEditBindings();
  assert.equal(keys.EDIT_COMMANDS.eraseTest.binding, 'Ctrl+Enter');
});
