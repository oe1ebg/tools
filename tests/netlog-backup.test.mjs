// Netlog's JSON backup (tools/netlog/js/backup.js, ops.js importBackup)
// and permanent erasure: lossless round trip (relationships, history,
// response state and order, drafts), copies with every reference remapped
// on id clashes, invalid/unsupported/oversized files rejected before any
// write, the size limits at export. Synthetic callsigns only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../tools/netlog/js/memstore.js';
import { NETLOG_STORES } from '../tools/netlog/js/db.js';
import {
  toBackup, backupText, checkBackup, planImport, utf8Bytes, BACKUP_FORMAT, BACKUP_MAX_BYTES, BACKUP_MAX_RECORDS, BACKUP_STORES,
} from '../tools/netlog/js/backup.js';
import {
  createSeries, createSession, addParticipant, createNote, setItemText, addPoint, moveItem, setItemDone, startTurn, setNcs,
  createRound, addContribution, toggleTask, writeDraft, importBackup, readAll, eraseSession, eraseParticipant, eraseProfile,
  eraseAll, saveProfile, updateNote, undoStep, updateSeries, updateParticipant, linkSameStation, undo, carryForward,
  resolveFollowUp, deleteSession, addTask,
} from '../tools/netlog/js/ops.js';

const TAB = 'tab-1';

// A session with a bit of everything.
async function sample() {
  const store = memoryStore(NETLOG_STORES);
  const series = await createSeries(store, { tab: TAB }, { name: 'Evening net' });
  const s = await createSession(store, { tab: TAB }, { seriesId: series.id, own: 'OE0QXA' });
  const ctx = { sessionId: s.id, tab: TAB };
  const a = await addParticipant(store, ctx, { call: 'OE0QXA', name: 'Mira' });
  const b = await addParticipant(store, ctx, { call: 'OE0QXB', name: 'Jonas' });
  await saveProfile(store, ctx, b.id);
  await setNcs(store, ctx, a.id);
  await addContribution(store, ctx, b.id);
  const n = await createNote(store, ctx, { participantId: b.id, text: 'Interference persists.', flagged: true });
  await updateNote(store, ctx, n.id, 'Interference persists after the change.');
  const items = await store.getByEvent('items', s.id);
  await setItemText(store, ctx, items[0].id, 'Ask about common-mode current.');
  await toggleTask(store, ctx, n.id);
  await addPoint(store, ctx, 'Mention the portable test.');
  await moveItem(store, ctx, items[0].id, 1);
  await startTurn(store, ctx);
  await setItemDone(store, ctx, items[0].id, true);
  await createRound(store, ctx, { topic: 'antennas' });
  await writeDraft(store, ctx, `new:${b.id}`, { text: 'half typed', selStart: 4, selEnd: 4 });
  return { store, s, ctx, a, b, n, series };
}

const strip = all => Object.fromEntries(BACKUP_STORES.map(s => [s, [...all[s]].sort((x, y) => (x.id < y.id ? -1 : 1))]));

test('round trip: everything comes back exactly, the backup checks clean', async () => {
  const { store } = await sample();
  const before = await readAll(store);
  const data = toBackup(before);
  assert.equal(data.format, BACKUP_FORMAT);
  assert.deepEqual(checkBackup(JSON.parse(backupText(data).text)), { ok: true });
  const fresh = memoryStore(NETLOG_STORES);
  const report = await importBackup(fresh, JSON.parse(backupText(data).text));
  assert.equal(report.sessions, 1);
  assert.equal(report.copies, 0);
  assert.deepEqual(strip(await readAll(fresh)), strip(before));
});

test('importing the same backup again changes nothing; a changed local session gets an imported copy', async () => {
  const { store, s, ctx, n } = await sample();
  const data = JSON.parse(backupText(toBackup(await readAll(store))).text);
  let report = await importBackup(store, data);
  assert.equal(report.identical, 1);
  assert.equal(report.sessions, 0);
  // the local session moves on; the backup is now a different state of it
  await updateNote(store, ctx, n.id, 'edited locally');
  const local = await readAll(store);
  report = await importBackup(store, data, { copySuffix: ' (import)' });
  assert.equal(report.copies, 1);
  const all = await readAll(store);
  assert.equal(all.sessions.length, 2);
  const copy = all.sessions.find(x => x.id !== s.id);
  assert.match(copy.name, /\(import\)$/);
  // nothing local was overwritten
  assert.equal(all.notes.find(x => x.id === n.id).text, 'edited locally');
  for (const st of BACKUP_STORES) for (const r of local[st]) assert.deepEqual(all[st].find(x => x.id === r.id), r, `${st} ${r.id} unchanged`);
  // the copy is consistent: every reference points into the copy
  const own = st => all[st].filter(r => r.eventId === copy.id);
  const ids = st => new Set(own(st).map(r => r.id));
  assert.ok(ids('rounds').has(copy.currentRoundId));
  assert.ok(ids('participants').has(copy.ncsId));
  for (const note of own('notes')) {
    assert.ok(ids('participants').has(note.participantId));
    assert.ok(ids('rounds').has(note.roundId));
    assert.ok(!note.contributionId || ids('contributions').has(note.contributionId));
  }
  for (const it of own('items')) if (it.noteId) assert.ok(ids('notes').has(it.noteId));
  for (const it of own('items')) if (it.doneTurnId) assert.ok(ids('turns').has(it.doneTurnId));
  for (const r of own('revisions')) assert.ok(ids(r.store).has(r.recordId) || r.store === 'sessions');
  for (const d of own('drafts')) {
    assert.equal(d.id, `${copy.id}|${d.key}`);
    assert.ok(ids('participants').has(d.key.split(':')[1]));
  }
  assert.equal(own('undo').length, 0, 'the copy has no undo history (it refers to other states)');
  assert.equal(all.notes.filter(x => x.eventId === copy.id && x.text === 'Interference persists after the change.').length, 1);
});

test('response state and order, the open turn and drafts survive the trip', async () => {
  const { store, s } = await sample();
  const fresh = memoryStore(NETLOG_STORES);
  await importBackup(fresh, toBackup(await readAll(store)));
  const items = await fresh.getByEvent('items', s.id);
  const resp = items.find(i => i.kind === 'response');
  assert.equal(resp.state, 'done');
  assert.equal(resp.text, 'Ask about common-mode current.');
  assert.deepEqual(resp.history.map(h => h.state), ['open', 'done']);
  assert.ok(items.find(i => i.kind === 'task'));
  assert.equal((await fresh.getByEvent('turns', s.id)).filter(t => !t.ended).length, 1);
  assert.equal((await fresh.getByEvent('drafts', s.id))[0].text, 'half typed');
  assert.ok(await undoStep(fresh, s.id), 'the undo history came over');
});

test('one session: with its series and the profiles it uses, restorable on its own', async () => {
  const { store, s } = await sample();
  const other = await createSession(store, { tab: TAB }, {});
  await addParticipant(store, { sessionId: other.id, tab: TAB }, { call: 'OE0QXC' });
  const data = toBackup(await readAll(store), { sessionId: s.id });
  assert.equal(data.scope, 'session');
  assert.deepEqual(data.stores.sessions.map(x => x.id), [s.id]);
  assert.equal(data.stores.series.length, 1);
  assert.equal(data.stores.profiles.length, 1);
  assert.ok(data.stores.participants.every(p => p.eventId === s.id));
  assert.deepEqual(checkBackup(data), { ok: true });
  const fresh = memoryStore(NETLOG_STORES);
  await importBackup(fresh, data);
  assert.equal((await fresh.getAll('sessions')).length, 1);
});

test('rejected before any write: not a backup, other version, newer schema, broken references, duplicates', async () => {
  const { store } = await sample();
  const good = toBackup(await readAll(store));
  const cases = [
    [null, 'notBackup'], [[], 'notBackup'], [{ format: 'oe1ebg-confirm-backup' }, 'notBackup'],
    [{ ...good, version: 2 }, 'version'], [{ ...good, schema: 99 }, 'newer'],
    [{ ...good, stores: { ...good.stores, bogus: [] } }, 'malformed'],
    [{ ...good, stores: { ...good.stores, notes: [...good.stores.notes, { ...good.stores.notes[0] }] } }, 'malformed'],
    [{ ...good, stores: { ...good.stores, notes: [{ ...good.stores.notes[0], participantId: 'nobody' }] } }, 'malformed'],
    [{ ...good, stores: { ...good.stores, items: [{ ...good.stores.items[0], kind: 'x' }] } }, 'malformed'],
    [{ ...good, stores: { ...good.stores, participants: [{ ...good.stores.participants[0], id: '../evil' }] } }, 'malformed'],
    [{ ...good, stores: { ...good.stores, rounds: [] } }, 'malformed'],
    // a note of a session not in the file; a series revision without its series
    [{ ...good, stores: { ...good.stores, notes: [{ ...good.stores.notes[0], eventId: 'nope' }] } }, 'malformed'],
    [{ ...good, stores: { ...good.stores, revisions: [{ id: 'rv1', eventId: '', store: 'series', recordId: 'nope' }] } }, 'malformed'],
  ];
  for (const [data, error] of cases) assert.equal(checkBackup(data).error, error, JSON.stringify(data && data.version));
  // a record set over the limit
  const many = { ...good, stores: { ...good.stores, revisions: Array.from({ length: BACKUP_MAX_RECORDS + 1 }, (_, i) => ({ id: `r${i}`, eventId: good.stores.sessions[0].id, store: 'notes', recordId: 'x' })) } };
  assert.equal(checkBackup(many).error, 'tooManyRecords');
});

test('series edits: a full backup restores with the series history', async () => {
  const { store, series } = await sample();
  await updateSeries(store, { tab: TAB }, series.id, { name: 'Evening net 80 m', numbering: 'none' });
  const before = await readAll(store);
  assert.ok(before.revisions.some(r => r.eventId === '' && r.store === 'series'));
  const data = JSON.parse(backupText(toBackup(before)).text);
  assert.deepEqual(checkBackup(data), { ok: true });
  // into an empty Netlog: everything, the series history too; again: nothing new
  const fresh = memoryStore(NETLOG_STORES);
  await importBackup(fresh, data);
  assert.deepEqual(strip(await readAll(fresh)), strip(before));
  assert.ok(await undoStep(fresh, null));
  await importBackup(fresh, data);
  assert.deepEqual(strip(await readAll(fresh)), strip(before));
  // the series was renamed here: a copy, with the file's earlier versions
  await updateSeries(store, { tab: TAB }, series.id, { name: 'Renamed' });
  const local = await readAll(store);
  await importBackup(store, data);
  const all = await readAll(store);
  const copy = all.series.find(x => x.name === 'Evening net 80 m (import)');
  assert.ok(copy && copy.id !== series.id);
  const fileRevs = data.stores.revisions.filter(r => r.eventId === '');
  const copyRevs = all.revisions.filter(r => r.recordId === copy.id);
  assert.equal(copyRevs.length, fileRevs.length);
  for (const r of copyRevs) {
    assert.ok(!fileRevs.some(f => f.id === r.id));
    assert.equal(r.eventId, '');
    assert.equal(r.record.id, copy.id);
  }
  for (const r of local.revisions) assert.deepEqual(all.revisions.find(x => x.id === r.id), r);
});

test('size limits at export: below and above refuse nothing / everything; UTF-8 bytes counted', () => {
  assert.equal(utf8Bytes('aä€😀'), 1 + 2 + 3 + 4);
  const sid = 's1';
  const base = { sessions: [{ id: sid, currentRoundId: 'r1', seriesId: null, ncsId: null }], rounds: [{ id: 'r1', eventId: sid }] };
  const small = toBackup({ ...base, notes: [] });
  assert.ok(backupText(small).text);
  // just above the byte limit: refused, nothing to download
  const big = toBackup({ ...base, participants: [{ id: 'p', eventId: sid }], notes: [{ id: 'n', eventId: sid, participantId: 'p', roundId: 'r1', text: 'x'.repeat(BACKUP_MAX_BYTES) }] });
  assert.deepEqual(backupText(big), { error: 'tooLarge' });
  // multi-byte text counts by bytes: half the limit in 3-byte characters is over it
  const wide = toBackup({ ...base, participants: [{ id: 'p', eventId: sid }], notes: [{ id: 'n', eventId: sid, participantId: 'p', roundId: 'r1', text: '€'.repeat(Math.ceil(BACKUP_MAX_BYTES / 2)) }] });
  assert.deepEqual(backupText(wide), { error: 'tooLarge' });
  const many = toBackup({ ...base, revisions: Array.from({ length: BACKUP_MAX_RECORDS }, (_, i) => ({ id: `r${i}`, eventId: sid })) });
  assert.deepEqual(backupText(many), { error: 'tooManyRecords' }, 'rounds + revisions are one over the limit');
});

test('an import that fails midway leaves storage unchanged', async () => {
  const { store } = await sample();
  const data = toBackup(await readAll(store));
  const target = memoryStore(NETLOG_STORES);
  const before = await readAll(target);
  target.failWrites = s => (s === 'notes' ? Object.assign(new Error('quota'), { name: 'QuotaExceededError' }) : null);
  await assert.rejects(importBackup(target, data));
  target.failWrites = null;
  assert.deepEqual(await readAll(target), before);
});

test('series and profiles: identical skipped, different imported as copies', () => {
  const data = { stores: { series: [{ id: 'S', name: 'Net' }], profiles: [{ id: 'P', call: 'OE0QXB' }], sessions: [{ id: 's', seriesId: 'S' }], participants: [{ id: 'p', eventId: 's', profileId: 'P' }] } };
  const existing = Object.fromEntries(BACKUP_STORES.map(s => [s, new Map()]));
  existing.series.set('S', { id: 'S', name: 'Net (local edit)' });
  existing.profiles.set('P', { id: 'P', call: 'OE0QXB' });
  let n = 0;
  const { puts, report } = planImport(data, existing, () => `new${++n}`, ' (import)');
  const series = puts.filter(p => p.store === 'series');
  assert.deepEqual(series.map(p => [p.value.id, p.value.name]), [['new1', 'Net (import)']]);
  assert.equal(puts.filter(p => p.store === 'profiles').length, 0);
  assert.equal(puts.find(p => p.store === 'sessions').value.seriesId, 'new1');
  assert.equal(puts.find(p => p.store === 'participants').value.profileId, 'P');
  assert.equal(report.series, 1);
});

test('erasure: a station with its notes, revisions and drafts; the session keeps the rest', async () => {
  const { store, s, ctx, a, b, n } = await sample();
  await eraseParticipant(store, ctx, b.id);
  const all = await readAll(store);
  assert.equal(all.participants.find(p => p.id === b.id), undefined);
  assert.equal(all.notes.find(x => x.id === n.id), undefined);
  assert.ok(!all.items.some(i => i.noteId === n.id));
  assert.ok(!all.revisions.some(r => r.recordId === n.id || r.recordId === b.id));
  assert.ok(!all.drafts.some(d => d.key === `new:${b.id}`));
  assert.ok(!all.contributions.some(c => c.participantId === b.id));
  assert.equal(all.undo.filter(u => u.eventId === s.id).length, 0, 'the undo history is cleared');
  assert.ok(all.participants.find(p => p.id === a.id));
  assert.ok(all.items.some(i => i.kind === 'point'), 'the talking point stays');
  // the profile saved from it stays (a separate record), until erased
  assert.equal(all.profiles.length, 1);
  await eraseProfile(store, all.profiles[0].id);
  assert.equal((await store.getAll('profiles')).length, 0);
});

test('erasure: a session with everything it owns (also the lease); all data', async () => {
  const { store, s } = await sample();
  await eraseSession(store, { tab: TAB }, s.id);
  const all = await readAll(store);
  for (const st of BACKUP_STORES) if (st !== 'series' && st !== 'profiles' && st !== 'undo') assert.equal(all[st].length, 0, st);
  assert.equal(await store.get('meta', `lease:${s.id}`), undefined);
  assert.equal(all.series.length, 1, 'the series stays');
  await eraseAll(store);
  for (const st of Object.keys(NETLOG_STORES)) assert.equal((await store.getAll(st)).length, 0, st);
});

// Erasure and the undo histories of other sessions (issues #304, #317):
// an erasure empties each history that holds a copy of the erased data,
// and leaves the others as they are.
const undoText = async store => JSON.stringify(await store.getAll('undo'));
const stepIds = async (store, eventId) => (await store.getByEvent('undo', eventId)).map(u => u.id).sort();

test('erasure: a station profile leaves no copy in any undo history', async () => {
  const store = memoryStore(NETLOG_STORES);
  const series = await createSeries(store, { tab: TAB }, { name: 'Evening net' });
  await updateSeries(store, { tab: TAB }, series.id, { description: 'weekly' });
  const s = await createSession(store, { tab: TAB }, { own: 'OE0QXA' });
  const sCtx = { sessionId: s.id, tab: TAB };
  const p = await addParticipant(store, sCtx, { call: 'OE0QXB', name: 'Jonas' });
  const prof = await saveProfile(store, sCtx, p.id);
  await updateParticipant(store, sCtx, p.id, { name: 'Jonas Alt' });
  await saveProfile(store, sCtx, p.id); // the step holds the profile with the earlier name
  const t = await createSession(store, { tab: TAB }, { own: 'OE0QXA' });
  const tCtx = { sessionId: t.id, tab: TAB };
  const o = await addParticipant(store, tCtx, { call: 'OE0QXC', name: 'Lena' });
  await createNote(store, tCtx, { participantId: o.id, text: 'Good signal.' });
  const tSteps = await stepIds(store, t.id);
  const seriesSteps = await stepIds(store, '');
  assert.ok(seriesSteps.length > 0);
  assert.ok((await undoText(store)).includes(prof.id));
  await eraseProfile(store, prof.id);
  const text = await undoText(store);
  assert.ok(!text.includes(prof.id), 'no undo step holds the profile');
  assert.equal((await store.getByEvent('undo', s.id)).length, 0, 'the history with a copy is emptied');
  assert.deepEqual(await stepIds(store, t.id), tSteps, 'an unrelated history stays');
  assert.deepEqual(await stepIds(store, ''), seriesSteps, 'the series history stays');
  const kept = await store.get('participants', p.id);
  assert.equal(kept.name, 'Jonas Alt');
  assert.equal(kept.profileId, null);
});

test('erasure: the profile link cannot come back by redo', async () => {
  const store = memoryStore(NETLOG_STORES);
  const s = await createSession(store, { tab: TAB }, { own: 'OE0QXA' });
  const sCtx = { sessionId: s.id, tab: TAB };
  const p = await addParticipant(store, sCtx, { call: 'OE0QXB', name: 'Jonas' });
  const t = await createSession(store, { tab: TAB }, { own: 'OE0QXA' });
  const tCtx = { sessionId: t.id, tab: TAB };
  const o = await addParticipant(store, tCtx, { call: 'OE0QXB', name: 'Jonas' });
  const prof = await saveProfile(store, tCtx, o.id);
  await linkSameStation(store, sCtx, p.id, o.id);
  await undo(store, sCtx); // redo would put the link back
  assert.ok(await undoStep(store, s.id, true));
  await eraseProfile(store, prof.id);
  assert.equal(await undoStep(store, s.id, true), null, 'nothing to redo');
  assert.equal(await undo(store, { ...sCtx, redo: true }), null);
  for (const ctx of [sCtx, tCtx]) await undo(store, ctx).catch(() => null);
  const all = await readAll(store);
  assert.ok(!all.participants.some(x => x.profileId === prof.id), 'no dangling link');
  assert.ok(!JSON.stringify(all.undo).includes(prof.id));
  assert.equal(checkBackup(toBackup(all)).ok, true);
});

// Session A with follow-ups that B carried forward and closed; C unrelated.
async function followUps() {
  const store = memoryStore(NETLOG_STORES);
  const mk = async () => {
    const s = await createSession(store, { tab: TAB }, { own: 'OE0QXA' });
    return { s, ctx: { sessionId: s.id, tab: TAB } };
  };
  const A = await mk();
  const pa = await addParticipant(store, A.ctx, { call: 'OE0QXD', name: 'Pia' });
  const na = await createNote(store, A.ctx, { participantId: pa.id, text: 'Antenna test pending.' });
  await toggleTask(store, A.ctx, na.id);
  const t2 = await addTask(store, A.ctx, 'Send the QSL card.');
  const t1 = (await store.getByEvent('items', A.s.id)).find(i => i.kind === 'task' && i.noteId === na.id);
  const B = await mk();
  await addParticipant(store, B.ctx, { call: 'OE0QXE', name: 'Max' });
  const copy = await carryForward(store, B.ctx, t1.id, 'task', { date: '2026-12-01', label: 'Evening net', call: 'OE0QXD' });
  await resolveFollowUp(store, B.ctx, t2.id, true);
  const C = await mk();
  const pc = await addParticipant(store, C.ctx, { call: 'OE0QXF', name: 'Eva' });
  await createNote(store, C.ctx, { participantId: pc.id, text: 'Mobile today.' });
  await writeDraft(store, B.ctx, 'point', { text: 'B draft', selStart: 0, selEnd: 0 });
  await writeDraft(store, C.ctx, 'point', { text: 'C draft', selStart: 0, selEnd: 0 });
  const aIds = [A.s.id, pa.id, na.id, t1.id, t2.id, ...(await store.getByEvent('rounds', A.s.id)).map(r => r.id)];
  return { store, A, B, C, copy, aIds };
}

test('erasure: a session leaves no copy in another session\'s undo history', async () => {
  const { store, A, B, C, copy, aIds } = await followUps();
  const cSteps = await stepIds(store, C.s.id);
  const before = await readAll(store);
  const keep = st => before[st].filter(r => r.eventId !== A.s.id).map(r => r.id).sort();
  assert.ok(aIds.some(id => (JSON.stringify(before.undo.filter(u => u.eventId === B.s.id))).includes(id)));
  await deleteSession(store, { tab: TAB }, A.s.id);
  await eraseSession(store, { tab: TAB }, A.s.id);
  const text = await undoText(store);
  for (const id of aIds) assert.ok(!text.includes(id), `no undo step holds ${id}`);
  for (const s of ['Antenna test pending.', 'Send the QSL card.']) assert.ok(!text.includes(s), s);
  assert.equal((await store.getByEvent('undo', B.s.id)).length, 0, 'the history with a copy is emptied');
  assert.deepEqual(await stepIds(store, C.s.id), cSteps, 'an unrelated history stays');
  const all = await readAll(store);
  assert.ok(all.items.some(i => i.id === copy.id && i.from && i.from.itemId), 'the carried copy stays');
  for (const st of ['revisions', 'drafts', 'items', 'notes', 'participants']) {
    assert.deepEqual(all[st].map(r => r.id).sort(), keep(st), st);
  }
});

test('erasure: undo and redo in the other sessions still work afterwards', async () => {
  const { store, A, B, C, aIds } = await followUps();
  await deleteSession(store, { tab: TAB }, A.s.id);
  await eraseSession(store, { tab: TAB }, A.s.id);
  assert.equal(await undo(store, B.ctx), null, 'B has nothing to undo');
  const pt = await addPoint(store, B.ctx, 'New point.');
  await undo(store, B.ctx);
  assert.ok((await store.get('items', pt.id)).deleted);
  await undo(store, { ...B.ctx, redo: true });
  assert.equal((await store.get('items', pt.id)).deleted, null);
  const cNote = (await store.getByEvent('notes', C.s.id))[0];
  await undo(store, C.ctx);
  assert.ok((await store.get('notes', cNote.id)).deleted);
  await undo(store, { ...C.ctx, redo: true });
  assert.equal((await store.get('notes', cNote.id)).deleted, null);
  const all = await readAll(store);
  for (const st of BACKUP_STORES) for (const r of all[st]) assert.notEqual(r.eventId, A.s.id, `${st} holds nothing of A`);
  for (const id of aIds) assert.ok(![...all.items, ...all.notes, ...all.participants].some(r => r.id === id), id);
});

test('series backup: the series, all its sessions (also deleted ones) and their records and profiles; restores alone', async () => {
  const { memoryStore } = await import('../tools/netlog/js/memstore.js');
  const { NETLOG_STORES } = await import('../tools/netlog/js/db.js');
  const ops = await import('../tools/netlog/js/ops.js');
  const { toBackup, checkBackup } = await import('../tools/netlog/js/backup.js');
  const store = memoryStore(NETLOG_STORES);
  const tab = 't';
  const sA = await ops.createSeries(store, { tab }, { name: 'A' });
  const sB = await ops.createSeries(store, { tab }, { name: 'B' });
  const mk = async (seriesId, date) => {
    const s = await ops.createSession(store, { tab }, { own: 'OE0QXZ', round: 1, seriesId, date });
    const ctx = { sessionId: s.id, tab };
    const p = await ops.addParticipant(store, ctx, { call: 'OE0QXA', name: 'Anna' });
    await ops.saveProfile(store, ctx, p.id);
    await ops.createNote(store, ctx, { participantId: p.id, text: `note ${date}` });
    return s;
  };
  const a1 = await mk(sA.id, '2026-06-01');
  const a2 = await mk(sA.id, '2026-06-08');
  await mk(sB.id, '2026-06-02');
  await mk(null, '2026-06-03');
  await ops.deleteSession(store, { tab }, a2.id);
  const all = Object.fromEntries(await Promise.all(Object.keys(NETLOG_STORES).map(async s => [s, await store.getAll(s)])));
  const b = toBackup(all, { seriesId: sA.id, now: '2026-10-17T00:00:00.000Z' });
  assert.equal(b.scope, 'series');
  assert.equal(b.seriesId, sA.id);
  assert.deepEqual(b.stores.series.map(s => s.name), ['A']);
  assert.deepEqual(b.stores.sessions.map(s => s.id).sort(), [a1.id, a2.id].sort(), 'the deleted one too');
  assert.deepEqual([...new Set(b.stores.notes.map(n => n.eventId))].sort(), [a1.id, a2.id].sort());
  assert.ok(b.stores.profiles.length >= 1);
  assert.ok(b.stores.profiles.every(pr => b.stores.participants.some(p => p.profileId === pr.id)), 'only profiles in use');
  assert.equal(checkBackup(JSON.parse(JSON.stringify(b))).ok, true);
  // restored into an empty database: just that series
  const fresh = memoryStore(NETLOG_STORES);
  const report = await ops.importBackup(fresh, JSON.parse(JSON.stringify(b)), { copySuffix: ' (import)' });
  assert.equal(report.sessions, 2);
  assert.deepEqual((await fresh.getAll('series')).map(s => s.name), ['A']);
  // again: identical, nothing doubled
  const again = await ops.importBackup(fresh, JSON.parse(JSON.stringify(b)), { copySuffix: ' (import)' });
  assert.equal(again.identical, 2);
  assert.equal((await fresh.getAll('sessions')).length, 2);
  assert.throws(() => toBackup(all, { seriesId: 'nope' }), /series not found/);
});

test('operator comments (issue #351): checked clean, round trip and imported copy keep them without a station', async () => {
  const { store, s, ctx, n } = await sample();
  const c = await createNote(store, ctx, { participantId: null, text: 'Relais ausgefallen' });
  await writeDraft(store, ctx, 'comment:control', { text: 'Netz pausiert' });
  const before = await readAll(store);
  const data = JSON.parse(backupText(toBackup(before)).text);
  assert.deepEqual(checkBackup(data), { ok: true });
  const fresh = memoryStore(NETLOG_STORES);
  await importBackup(fresh, data);
  assert.deepEqual(strip(await readAll(fresh)), strip(before));
  // a copy: every reference remapped, the comment still has none
  await updateNote(store, ctx, n.id, 'edited locally');
  await importBackup(store, data, { copySuffix: ' (import)' });
  const all = await readAll(store);
  const copy = all.sessions.find(x => x.id !== s.id);
  const cc = all.notes.find(x => x.eventId === copy.id && x.text === 'Relais ausgefallen');
  assert.notEqual(cc.id, c.id);
  assert.equal(cc.participantId, null);
  assert.equal(cc.contributionId, null);
  assert.ok(all.drafts.some(d => d.id === `${copy.id}|comment:control` && d.text === 'Netz pausiert'));
});
