// Netlog's writes (tools/netlog/js/ops.js) against the in-memory backend
// (js/memstore.js, the storage API of shared/js/storage.js): each op one
// transaction with revisions and an undo step; a failing write changes
// nothing; a tab without the session's lease cannot write; undo/redo
// refuse when a record changed since. Synthetic callsigns only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../tools/netlog/js/memstore.js';
import { NETLOG_STORES, NETLOG_SCHEMA } from '../tools/netlog/js/db.js';
import {
  createSession, createSeries, assignSeries, addParticipant, updateParticipant, setStatus, setFlag,
  moveParticipant, deleteParticipant, claimSession, undo, undoStep, LeaseError, UndoConflictError, UNDO_MAX, writeDraft, updateSession,
} from '../tools/netlog/js/ops.js';

const TAB = 'tab-1';

async function fresh() {
  const store = memoryStore(NETLOG_STORES);
  const s = await createSession(store, { tab: TAB }, { own: 'oe0qxa', round: 1 });
  const ctx = { sessionId: s.id, tab: TAB };
  return { store, s, ctx };
}

const dump = async store => Object.fromEntries(await Promise.all(Object.keys(NETLOG_STORES).map(async n => [n, await store.getAll(n)])));

test('schema: stable name, every session store indexed by eventId', () => {
  assert.equal(NETLOG_SCHEMA.name, 'oe1ebg-netlog');
  assert.equal(NETLOG_SCHEMA.version, 1);
  for (const s of ['participants', 'rounds', 'contributions', 'notes', 'items', 'events', 'turns', 'revisions', 'undo', 'drafts']) {
    assert.equal(NETLOG_STORES[s].byEvent, true, s);
  }
  const created = [];
  NETLOG_SCHEMA.upgrade(0, n => created.push(n));
  assert.deepEqual(created.sort(), Object.keys(NETLOG_STORES).sort());
});

test('a session joined in round 4 starts there, without invented earlier rounds or start time', async () => {
  const store = memoryStore(NETLOG_STORES);
  const s = await createSession(store, { tab: TAB }, { round: 4, joined: true, own: 'OE0QXA/P' });
  const rounds = await store.getByEvent('rounds', s.id);
  assert.equal(rounds.length, 1);
  assert.equal(rounds[0].number, 4);
  assert.equal(s.currentRoundId, rounds[0].id);
  assert.deepEqual(s.start, { iso: null, quality: 'unknown' });
  assert.deepEqual(s.own, { call: 'OE0QXA/P', base: 'OE0QXA' });
  assert.equal((await store.get('meta', `lease:${s.id}`)).tab, TAB);
});

test('series: number suggested, defaults copied; an ad-hoc session joins later unchanged', async () => {
  const store = memoryStore(NETLOG_STORES);
  const series = await createSeries(store, { tab: TAB }, { name: 'Evening net', defaults: { repeater: 'OE0XRA' } });
  const a = await createSession(store, { tab: TAB }, { seriesId: series.id });
  assert.equal(a.number, 1);
  assert.equal(a.radio.repeater, 'OE0XRA');
  const adhoc = await createSession(store, { tab: TAB }, {});
  const p = await addParticipant(store, { sessionId: adhoc.id, tab: TAB }, { call: 'OE0QXB' });
  const moved = await assignSeries(store, { tab: TAB, sessionId: adhoc.id }, adhoc.id, series.id);
  assert.equal(moved.id, adhoc.id);
  assert.equal(moved.number, 2);
  assert.equal(moved.currentRoundId, adhoc.currentRoundId);
  assert.deepEqual((await store.getByEvent('participants', adhoc.id)).map(x => x.id), [p.id]);
});

test('series: a session moved into a series with no numbers gets none; a number given is kept', async () => {
  const store = memoryStore(NETLOG_STORES);
  const none = await createSeries(store, { tab: TAB }, { name: 'Irregular net', numbering: 'none' });
  const numbered = await createSeries(store, { tab: TAB }, { name: 'Evening net' });
  const move = (s, seriesId, number) => assignSeries(store, { tab: TAB, sessionId: s.id }, s.id, seriesId, number);
  const created = await createSession(store, { tab: TAB }, { seriesId: none.id });
  assert.equal(created.number, null, 'created in the series: no number');
  const adhoc = await createSession(store, { tab: TAB }, {});
  assert.equal((await move(adhoc, none.id)).number, null, 'moved in: the same rule as created');
  // the number set by a move follows the target series' rule
  const seven = await createSession(store, { tab: TAB }, { number: 7 });
  assert.equal((await move(seven, none.id)).number, null);
  const given = await createSession(store, { tab: TAB }, {});
  assert.equal((await move(given, none.id, 12)).number, 12, 'a number given in the same step is kept');
  const blank = await createSession(store, { tab: TAB }, {});
  assert.equal((await move(blank, none.id, '')).number, null);
  // a session that stays in its series keeps its number (the next would be 3)
  const first = await createSession(store, { tab: TAB }, { seriesId: numbered.id });
  await createSession(store, { tab: TAB }, { seriesId: numbered.id });
  assert.equal((await move(first, numbered.id)).number, 1);
  // one undo step: back to ad hoc with the old number
  await undo(store, { sessionId: seven.id, tab: TAB });
  const back = await store.get('sessions', seven.id);
  assert.equal(back.seriesId, null);
  assert.equal(back.number, 7);
});

test('check-in with a partial callsign, corrected later: same id, history kept', async () => {
  const { store, ctx } = await fresh();
  const p = await addParticipant(store, ctx, { call: 'OE0QX?', name: '' });
  assert.equal(p.unresolved, true);
  assert.equal(p.presence.length, 1);
  await setStatus(store, ctx, p.id, 'out');
  await setStatus(store, ctx, p.id, 'active');
  const fixed = await updateParticipant(store, ctx, p.id, { call: 'oe0qxc/p', name: 'Lea' });
  assert.equal(fixed.id, p.id);
  assert.equal(fixed.call, 'OE0QXC/P');
  assert.equal(fixed.base, 'OE0QXC');
  assert.equal(fixed.unresolved, false);
  assert.equal(fixed.presence.length, 2, 'reentry kept');
  const events = await store.getByEvent('events', ctx.sessionId);
  assert.deepEqual(events.filter(e => e.participantId === p.id).map(e => e.type).sort(), ['presence', 'status', 'status']);
  const revs = (await store.getByEvent('revisions', ctx.sessionId)).filter(r => r.recordId === p.id);
  assert.ok(revs.some(r => r.record.call === 'OE0QX?'), 'the replaced version is a revision');
});

test('roster and planned order change only order fields', async () => {
  const { store, ctx } = await fresh();
  const a = await addParticipant(store, ctx, { call: 'OE0QXA' });
  const b = await addParticipant(store, ctx, { call: 'OE0QXB' });
  await moveParticipant(store, ctx, b.id, -1, 'rosterOrder');
  let ps = await store.getByEvent('participants', ctx.sessionId);
  const order = Object.fromEntries(ps.map(p => [p.call, p.rosterOrder]));
  assert.ok(order.OE0QXB < order.OE0QXA);
  await moveParticipant(store, ctx, a.id, -1, 'plannedOrder');
  ps = await store.getByEvent('participants', ctx.sessionId);
  assert.ok(ps.every(p => Number.isInteger(p.plannedOrder)));
  assert.equal(await moveParticipant(store, ctx, b.id, -1, 'rosterOrder'), false, 'already first');
});

test('a failing write changes nothing and rejects with the original error', async () => {
  const { store, ctx } = await fresh();
  const before = await dump(store);
  const quota = Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
  store.failWrites = s => (s === 'events' ? quota : null);
  await assert.rejects(addParticipant(store, ctx, { call: 'OE0QXB' }), e => e === quota);
  store.failWrites = null;
  assert.deepEqual(await dump(store), before);
});

test('a tab without the lease cannot write; claiming takes it over', async () => {
  const { store, ctx } = await fresh();
  const other = { ...ctx, tab: 'tab-2' };
  await assert.rejects(addParticipant(store, other, { call: 'OE0QXB' }), LeaseError);
  await claimSession(store, ctx.sessionId, 'tab-2');
  await assert.rejects(addParticipant(store, ctx, { call: 'OE0QXB' }), LeaseError);
  const p = await addParticipant(store, other, { call: 'OE0QXB' });
  assert.equal(p.call, 'OE0QXB');
});

test('undo and redo restore the previous state; a changed record refuses', async () => {
  const { store, ctx } = await fresh();
  const p = await addParticipant(store, ctx, { call: 'OE0QXB' });
  await updateParticipant(store, ctx, p.id, { name: 'Jonas' });
  await setFlag(store, ctx, p.id, 'reception', true);
  assert.equal((await undoStep(store, ctx.sessionId)).label, 'undo.flag');
  await undo(store, ctx);
  let cur = await store.get('participants', p.id);
  assert.equal(cur.flags.reception, false);
  assert.equal(cur.name, 'Jonas');
  await undo(store, ctx);
  cur = await store.get('participants', p.id);
  assert.equal(cur.name, '');
  await undo(store, { ...ctx, redo: true });
  cur = await store.get('participants', p.id);
  assert.equal(cur.name, 'Jonas');
  // undo of the check-in soft-deletes the participant (and its event)
  await undo(store, ctx);
  await undo(store, ctx);
  cur = await store.get('participants', p.id);
  assert.ok(cur.deleted, 'soft-deleted, not erased');
  await undo(store, { ...ctx, redo: true });
  cur = await store.get('participants', p.id);
  assert.equal(cur.deleted, null);
  // a new change ends redo; a record changed outside the step refuses undo
  const q = await addParticipant(store, ctx, { call: 'OE0QXC' });
  assert.equal(await undoStep(store, ctx.sessionId, true), null);
  await setFlag(store, ctx, q.id, 'reception', true);
  const raw = await store.get('participants', q.id);
  await store.tx([{ store: 'participants', put: { ...raw, name: 'changed elsewhere', updated: '2099-01-01T00:00:00.000Z' } }]);
  await assert.rejects(undo(store, ctx), UndoConflictError);
  assert.equal((await store.get('participants', q.id)).flags.reception, true, 'nothing changed');
});

test('claiming the lease never changes the session: an undo after a reopen still works', async () => {
  const { store, s, ctx, } = await fresh();
  const p = await addParticipant(store, ctx, { call: 'OE0QXB' });
  await setFlag(store, ctx, p.id, 'reception', true);
  const before = await store.get('sessions', s.id);
  await claimSession(store, s.id, 'tab-2');
  await claimSession(store, s.id, TAB);
  assert.deepEqual(await store.get('sessions', s.id), before);
  await undo(store, ctx);
  assert.equal((await store.get('participants', p.id)).flags.reception, false);
});

test('undo history is capped per session', async () => {
  const { store, ctx } = await fresh();
  const p = await addParticipant(store, ctx, { call: 'OE0QXB' });
  for (let i = 0; i < UNDO_MAX + 5; i++) await setFlag(store, ctx, p.id, 'reception', i % 2 === 0);
  assert.equal((await store.getByEvent('undo', ctx.sessionId)).length, UNDO_MAX);
});

test('deleting a participant is a soft delete, restorable', async () => {
  const { store, ctx } = await fresh();
  const p = await addParticipant(store, ctx, { call: 'OE0QXB' });
  await deleteParticipant(store, ctx, p.id);
  assert.ok((await store.get('participants', p.id)).deleted);
  await deleteParticipant(store, ctx, p.id, true);
  assert.equal((await store.get('participants', p.id)).deleted, null);
});

test('drafts: kept with selection, removed when empty, not undoable', async () => {
  const { store, ctx } = await fresh();
  await writeDraft(store, ctx, 'new:p1', { text: 'Antenna chang', selStart: 13, selEnd: 13 });
  const d = await store.get('drafts', `${ctx.sessionId}|new:p1`);
  assert.equal(d.text, 'Antenna chang');
  assert.equal(d.selStart, 13);
  assert.equal(await undoStep(store, ctx.sessionId), null);
  await writeDraft(store, ctx, 'new:p1', { text: '' });
  assert.equal(await store.get('drafts', `${ctx.sessionId}|new:p1`), undefined);
});

import {
  createRound, setCurrentRound, addContribution, createNote, updateNote, deleteNote, toggleResponse, setItemDone, setItemText,
  addPoint, moveItem, toggleTask, startTurn, endTurn,
} from '../tools/netlog/js/ops.js';
import { queueItems, openTurn as openTurnOf, roundSummary } from '../tools/netlog/js/model.js';

async function withStations() {
  const { store, s, ctx } = await fresh();
  const a = await addParticipant(store, ctx, { call: 'OE0QXA' });
  const b = await addParticipant(store, ctx, { call: 'OE0QXB' });
  return { store, s, ctx, a, b };
}
const get = (store, ctx, name) => store.getByEvent(name, ctx.sessionId);

test('rounds start only explicitly; notes go into the current one, in a stable order', async () => {
  const { store, s, ctx, a, b } = await withStations();
  const n1 = await createNote(store, ctx, { participantId: a.id, text: 'first' });
  const n2 = await createNote(store, ctx, { participantId: b.id, text: 'second' });
  assert.equal(n1.roundId, s.currentRoundId);
  assert.ok(n2.seq > n1.seq);
  assert.equal((await get(store, ctx, 'rounds')).length, 1, 'notes never start a round');
  const r2 = await createRound(store, ctx, { topic: 'antennas' });
  assert.equal(r2.number, 2);
  assert.equal((await store.get('sessions', s.id)).currentRoundId, r2.id);
  const n3 = await createNote(store, ctx, { participantId: a.id, text: 'round two' });
  assert.equal(n3.roundId, r2.id);
  // editing the text keeps the position and the timestamps
  const e = await updateNote(store, ctx, n1.id, 'first, corrected');
  assert.equal(e.seq, n1.seq);
  assert.equal(e.time.iso, n1.time.iso);
  assert.equal(e.created, n1.created);
  await setCurrentRound(store, ctx, s.currentRoundId);
  const events = (await get(store, ctx, 'events')).filter(x => x.type === 'round').map(x => x.kind);
  assert.deepEqual(events.sort(), ['new', 'select']);
});

test('a retried note save with the same id does not double it; it removes its draft', async () => {
  const { store, ctx, a } = await withStations();
  await writeDraft(store, ctx, `new:${a.id}`, { text: 'half' });
  const id = 'note-fixed-id';
  await createNote(store, ctx, { participantId: a.id, text: 'once', id, draftKey: `new:${a.id}` });
  await createNote(store, ctx, { participantId: a.id, text: 'once', id });
  assert.equal((await get(store, ctx, 'notes')).length, 1);
  assert.equal(await store.get('drafts', `${ctx.sessionId}|new:${a.id}`), undefined);
});

test('contributions are optional, repeated ones allowed; a note joins the latest of its station', async () => {
  const { store, ctx, a, b } = await withStations();
  const plain = await createNote(store, ctx, { participantId: a.id, text: 'no turn recorded' });
  assert.equal(plain.contributionId, null);
  const c1 = await addContribution(store, ctx, b.id);
  const nb = await createNote(store, ctx, { participantId: b.id, text: 'b spoke' });
  const c2 = await addContribution(store, ctx, b.id);
  const nb2 = await createNote(store, ctx, { participantId: b.id, text: 'b again' });
  assert.equal(nb.contributionId, c1.id);
  assert.equal(nb2.contributionId, c2.id);
  const all = { notes: await get(store, ctx, 'notes'), contributions: await get(store, ctx, 'contributions'), participants: await get(store, ctx, 'participants') };
  const sum = roundSummary({ ...all, roundId: nb.roundId });
  assert.deepEqual(sum.map(g => g.participant.call), ['OE0QXA', 'OE0QXB']);
  assert.deepEqual(sum[1].notes.map(n => n.text), ['b spoke', 'b again']);
});

test('response flag: one item per note, unflag keeps the note, reflag reuses the item and its reply', async () => {
  const { store, ctx, a } = await withStations();
  const n = await createNote(store, ctx, { participantId: a.id, text: 'Interference persists.', flagged: true });
  let items = await get(store, ctx, 'items');
  assert.equal(items.length, 1);
  await setItemText(store, ctx, items[0].id, 'Ask about common-mode current.');
  await toggleResponse(store, ctx, n.id); // unflag
  items = await get(store, ctx, 'items');
  assert.equal(items[0].active, false);
  assert.ok(await store.get('notes', n.id), 'the note stays');
  await toggleResponse(store, ctx, n.id); // reflag
  items = await get(store, ctx, 'items');
  assert.equal(items.length, 1, 'no duplicate');
  assert.equal(items[0].active, true);
  assert.equal(items[0].text, 'Ask about common-mode current.');
  // complete; reflagging a completed response reopens the same item
  await setItemDone(store, ctx, items[0].id, true);
  await toggleResponse(store, ctx, n.id, true);
  items = await get(store, ctx, 'items');
  assert.equal(items.length, 1);
  assert.equal(items[0].state, 'open');
  assert.deepEqual(items[0].history.map(h => h.state), ['open', 'done', 'open']);
});

test('after-net task and response of one note are independent', async () => {
  const { store, ctx, a } = await withStations();
  const n = await createNote(store, ctx, { participantId: a.id, text: 'send QSL info', flagged: true });
  await toggleTask(store, ctx, n.id);
  let items = await get(store, ctx, 'items');
  const resp = items.find(i => i.kind === 'response');
  const task = items.find(i => i.kind === 'task');
  await setItemDone(store, ctx, task.id, true);
  items = await get(store, ctx, 'items');
  assert.equal(items.find(i => i.id === resp.id).state, 'open');
  const notes = await get(store, ctx, 'notes');
  assert.deepEqual(queueItems(items, notes, null).map(i => i.id), [resp.id], 'tasks stay out of My Turn');
});

test('My Turn cycle: completed items stay until End Turn, open ones carry over, the round stays', async () => {
  const { store, s, ctx, a } = await withStations();
  const n = await createNote(store, ctx, { participantId: a.id, text: 'x', flagged: true });
  const p = await addPoint(store, ctx, 'Mention the next portable test.');
  const turn = await startTurn(store, ctx);
  assert.equal((await startTurn(store, ctx)).id, turn.id, 'resumed, not a second one');
  const resp = (await get(store, ctx, 'items')).find(i => i.noteId === n.id);
  await setItemDone(store, ctx, resp.id, true);
  let items = await get(store, ctx, 'items');
  let notes = await get(store, ctx, 'notes');
  assert.deepEqual(queueItems(items, notes, turn.id).map(i => i.id).sort(), [resp.id, p.id].sort());
  assert.equal(items.find(i => i.id === resp.id).doneTurnId, turn.id);
  await endTurn(store, ctx);
  const turns = await get(store, ctx, 'turns');
  assert.equal(openTurnOf(turns), null);
  items = await get(store, ctx, 'items');
  assert.deepEqual(queueItems(items, notes, null).map(i => i.id), [p.id]);
  assert.equal((await store.get('sessions', s.id)).currentRoundId, s.currentRoundId, 'no new round');
  // undo of the accidental completion brings it back
  const q = await addPoint(store, ctx, 'second');
  await setItemDone(store, ctx, q.id, true);
  await undo(store, ctx);
  assert.equal((await store.get('items', q.id)).state, 'open');
});

test('manual queue order: move up/down among queued items only', async () => {
  const { store, ctx } = await withStations();
  const p1 = await addPoint(store, ctx, 'one');
  const p2 = await addPoint(store, ctx, 'two');
  const p3 = await addPoint(store, ctx, 'three');
  await moveItem(store, ctx, p3.id, -1);
  const items = await get(store, ctx, 'items');
  assert.deepEqual(queueItems(items, [], null).map(i => i.text), ['one', 'three', 'two']);
  assert.equal(await moveItem(store, ctx, p1.id, -1), false);
  assert.ok(p2);
});

test('deleting a note takes its response out of the queue; restoring brings it back', async () => {
  const { store, ctx, a } = await withStations();
  const n = await createNote(store, ctx, { participantId: a.id, text: 'x', flagged: true });
  await deleteNote(store, ctx, n.id);
  let items = await get(store, ctx, 'items');
  assert.equal(queueItems(items, await get(store, ctx, 'notes'), null).length, 0);
  await deleteNote(store, ctx, n.id, true);
  items = await get(store, ctx, 'items');
  assert.equal(queueItems(items, await get(store, ctx, 'notes'), null).length, 1);
});

import { setNcs, setEventTime, mergeParticipants, mergePreview, moveNotes, saveProfile } from '../tools/netlog/js/ops.js';

test('net control: at most one, handovers with old and new ids, first without predecessor, time correctable', async () => {
  const { store, s, ctx, a, b } = await withStations();
  await setNcs(store, ctx, a.id);
  await setNcs(store, ctx, b.id);
  const sess = await store.get('sessions', s.id);
  assert.equal(sess.ncsId, b.id);
  const ev = (await get(store, ctx, 'events')).filter(e => e.type === 'ncs').sort((x, y) => (x.created < y.created ? -1 : 1));
  assert.deepEqual(ev.map(e => [e.from, e.to]), [[null, a.id], [a.id, b.id]]);
  const fixed = await setEventTime(store, ctx, ev[1].id, { iso: '2026-10-16T19:05:00.000Z', quality: 'estimated' });
  assert.equal(fixed.time.quality, 'estimated');
  await undo(store, ctx);
  assert.notEqual((await store.get('events', ev[1].id)).time.quality, 'estimated');
  assert.equal((await get(store, ctx, 'rounds')).length, 1, 'no round from a handover');
});

test('merge: an unresolved station into its real one, everything kept; undo separates', async () => {
  const { store, s, ctx, b } = await withStations();
  const q = await addParticipant(store, ctx, { call: 'OE0QX?' });
  const n = await createNote(store, ctx, { participantId: q.id, text: 'heard partially', flagged: true });
  await addContribution(store, ctx, q.id);
  await setNcs(store, ctx, q.id);
  assert.deepEqual(await mergePreview(store, s.id, q.id), { notes: 1, contributions: 1, events: 2 });
  await mergeParticipants(store, ctx, q.id, b.id);
  const note = await store.get('notes', n.id);
  assert.equal(note.participantId, b.id);
  assert.equal(note.seq, n.seq);
  assert.equal(note.time.iso, n.time.iso);
  const gone = await store.get('participants', q.id);
  assert.ok(gone.deleted);
  assert.equal(gone.mergedInto, b.id);
  assert.equal((await store.get('sessions', s.id)).ncsId, b.id);
  assert.equal((await store.get('participants', b.id)).presence.length, 2);
  const items = await get(store, ctx, 'items');
  assert.equal(items.length, 1, 'the response follows its note');
  await undo(store, ctx);
  assert.equal((await store.get('notes', n.id)).participantId, q.id);
  assert.equal((await store.get('participants', q.id)).deleted, null);
  assert.equal((await store.get('sessions', s.id)).ncsId, q.id);
});

test('moving notes keeps ids, times, order and responses; contributions only where they still fit; undo', async () => {
  const { store, s, ctx, a, b } = await withStations();
  await addContribution(store, ctx, a.id);
  const n1 = await createNote(store, ctx, { participantId: a.id, text: 'one', flagged: true });
  const n2 = await createNote(store, ctx, { participantId: a.id, text: 'two' });
  const r2 = await createRound(store, ctx, {});
  const moved = await moveNotes(store, ctx, [n1.id, n2.id], { participantId: b.id, roundId: s.currentRoundId });
  assert.equal(moved.length, 2);
  const m1 = await store.get('notes', n1.id);
  assert.equal(m1.participantId, b.id);
  assert.equal(m1.roundId, s.currentRoundId);
  assert.equal(m1.contributionId, null, "a's turn does not fit b");
  assert.equal(m1.seq, n1.seq);
  assert.equal(m1.time.iso, n1.time.iso);
  const resp = (await get(store, ctx, 'items')).find(i => i.noteId === n1.id);
  assert.equal(resp.state, 'open', 'the response stays');
  await moveNotes(store, ctx, [n2.id], { roundId: r2.id });
  assert.equal((await store.get('notes', n2.id)).roundId, r2.id);
  await undo(store, ctx);
  assert.equal((await store.get('notes', n2.id)).roundId, s.currentRoundId);
  await undo(store, ctx);
  assert.equal((await store.get('notes', n1.id)).participantId, a.id);
});

test('a station profile is explicit and never rewrites a session', async () => {
  const { store, ctx, a } = await withStations();
  await updateParticipant(store, ctx, a.id, { name: 'Mira', qth: 'Wien' });
  const prof = await saveProfile(store, ctx, a.id);
  assert.equal(prof.name, 'Mira');
  assert.equal((await store.get('participants', a.id)).profileId, prof.id);
  // a second session checks in from the profile: a copy (snapshot)
  const s2 = await createSession(store, { tab: TAB }, {});
  const ctx2 = { sessionId: s2.id, tab: TAB };
  const p2 = await addParticipant(store, ctx2, { profileId: prof.id });
  assert.equal(p2.name, 'Mira');
  // the profile changes later (from session 2): session 1 stays as it was
  await updateParticipant(store, ctx2, p2.id, { name: 'Mira K.' });
  await saveProfile(store, ctx2, p2.id);
  assert.equal((await store.get('profiles', prof.id)).name, 'Mira K.');
  assert.equal((await store.get('participants', a.id)).name, 'Mira');
});

test('a session moved out of its series into ad hoc keeps the series name as its title', async () => {
  const store = memoryStore(NETLOG_STORES);
  const series = await createSeries(store, { tab: TAB }, { name: 'Evening net' });
  const s = await createSession(store, { tab: TAB }, { seriesId: series.id });
  const moved = await assignSeries(store, { tab: TAB, sessionId: s.id }, s.id, null);
  assert.equal(moved.seriesId, null);
  assert.equal(moved.name, 'Evening net');
  assert.equal(moved.number, 1);
  // a session with its own name keeps it
  const named = await createSession(store, { tab: TAB }, { seriesId: series.id, name: 'Special' });
  assert.equal((await assignSeries(store, { tab: TAB, sessionId: named.id }, named.id, null)).name, 'Special');
});

test('flags from earlier versions (speak, short, priority) are kept but can no longer be set', async () => {
  const { store, ctx } = await fresh();
  const p = await addParticipant(store, ctx, { call: 'OE0QXB' });
  assert.deepEqual(p.flags, { reception: false });
  const raw = await store.get('participants', p.id);
  await store.tx([{ store: 'participants', put: { ...raw, flags: { speak: true, short: false, reception: false, priority: true } } }]);
  await setFlag(store, ctx, p.id, 'reception', true);
  assert.deepEqual((await store.get('participants', p.id)).flags, { speak: true, short: false, reception: true, priority: true });
  assert.throws(() => setFlag(store, ctx, p.id, 'priority', false), /flag priority/);
});

test('session radio fields merge: saving the mode keeps a repeater saved just before', async () => {
  const { store, ctx, s } = await fresh();
  await Promise.all([
    updateSession(store, ctx, s.id, { radio: { repeater: 'OE0XQR 438.950' } }),
    updateSession(store, ctx, s.id, { radio: { mode: 'FM' } }),
  ]);
  const cur = await store.get('sessions', s.id);
  assert.equal(cur.radio.repeater, 'OE0XQR 438.950');
  assert.equal(cur.radio.mode, 'FM');
});

test('the series\' usual net control becomes net control when it checks in and there is none', async () => {
  const store = memoryStore(NETLOG_STORES);
  const series = await createSeries(store, { tab: TAB }, { name: 'Evening net', defaults: { ncs: 'oe0qxb' } });
  const s = await createSession(store, { tab: TAB }, { own: 'oe0qxa', seriesId: series.id });
  const ctx = { sessionId: s.id, tab: TAB };
  const a = await addParticipant(store, ctx, { call: 'OE0QXA' });
  assert.equal((await store.get('sessions', s.id)).ncsId, null, 'another station: no net control');
  const b = await addParticipant(store, ctx, { call: 'OE0QXB/P' });
  assert.equal((await store.get('sessions', s.id)).ncsId, b.id, 'the usual one (same base call) checks in');
  const ev = (await get(store, ctx, 'events')).filter(e => e.type === 'ncs');
  assert.deepEqual(ev.map(e => [e.from, e.to]), [[null, b.id]]);
  // an existing net control is never replaced; a return from "out" counts as checking in
  await setNcs(store, ctx, a.id);
  await setStatus(store, ctx, b.id, 'out');
  await setStatus(store, ctx, b.id, 'active');
  assert.equal((await store.get('sessions', s.id)).ncsId, a.id);
  await undo(store, ctx);
  await undo(store, ctx);
  await undo(store, ctx);
  assert.equal((await store.get('sessions', s.id)).ncsId, b.id);
  await undo(store, ctx);
  assert.equal((await store.get('sessions', s.id)).ncsId, null, 'undoing the check-in undoes the handover with it');
});

test('status: a change repeated within seconds replaces the last one (A-B-A nothing, A-B-C one), undo keeps it', async () => {
  const { store, ctx, a } = await withStations();
  const live = async () => (await get(store, ctx, 'events')).filter(e => e.type === 'status' && !e.deleted && e.participantId === a.id);
  await setStatus(store, ctx, a.id, 'paused');
  assert.equal((await live()).length, 1);
  await setStatus(store, ctx, a.id, 'active'); // back at once: A-B-A
  assert.equal((await live()).length, 0);
  assert.equal((await store.get('participants', a.id)).status, 'active');
  await setStatus(store, ctx, a.id, 'paused');
  await setStatus(store, ctx, a.id, 'listening'); // A-B-C: one change, active -> listening
  const one = await live();
  assert.deepEqual(one.map(e => [e.from, e.to]), [['active', 'listening']]);
  assert.equal((await store.get('participants', a.id)).status, 'listening');
  await undo(store, ctx); // back to paused, with the replaced event again
  assert.equal((await store.get('participants', a.id)).status, 'paused');
  assert.deepEqual((await live()).map(e => [e.from, e.to]), [['active', 'paused']]);
});

test('status: not merged when older than 10 s or when it involves "checked out"', async () => {
  const { store, ctx, a } = await withStations();
  const live = async () => (await get(store, ctx, 'events')).filter(e => e.type === 'status' && !e.deleted && e.participantId === a.id);
  await setStatus(store, ctx, a.id, 'paused');
  const [ev] = await live();
  await setEventTime(store, ctx, ev.id, { iso: new Date(Date.now() - 20000).toISOString(), quality: 'estimated' });
  await setStatus(store, ctx, a.id, 'active');
  assert.equal((await live()).length, 2, 'a stay of 20 s is a state');
  await setStatus(store, ctx, a.id, 'out');
  await setStatus(store, ctx, a.id, 'active');
  assert.equal((await live()).length, 4, 'check-out and check-in are always recorded');
  const p = await store.get('participants', a.id);
  assert.equal(p.presence.length, 2);
});

// ---------- the lease on every write of a session (issue #316) ----------

import {
  deleteSession, eraseSession, eraseParticipant, resolveFollowUp, carryForward, linkSameStation, updateSeries,
} from '../tools/netlog/js/ops.js';

// Two sessions: `earlier` (with a station, a note and an open task) and
// `now` (the one in this tab's view). Both leases are this tab's (TAB).
async function twoSessions() {
  const store = memoryStore(NETLOG_STORES);
  const series = await createSeries(store, { tab: TAB }, { name: 'Wiener Runde' });
  const earlier = await createSession(store, { tab: TAB }, { own: 'OE0QXZ', round: 1, date: '2026-10-09' });
  const now = await createSession(store, { tab: TAB }, { own: 'OE0QXZ', round: 1, date: '2026-10-16' });
  const ectx = { sessionId: earlier.id, tab: TAB };
  const nctx = { sessionId: now.id, tab: TAB };
  const pe = await addParticipant(store, ectx, { call: 'OE0QXA' });
  const pn = await addParticipant(store, nctx, { call: 'OE0QXA' });
  const note = await createNote(store, ectx, { participantId: pe.id, text: 'asks about the QSL' });
  await toggleTask(store, ectx, note.id, true);
  const task = (await store.getByEvent('items', earlier.id)).find(i => i.kind === 'task');
  return { store, series, earlier, now, nctx, pe, pn, task };
}

// Each write that changes records of `earlier`, from the list, the
// station history of `now`, erasure or undo. setup runs first, with every
// lease this tab's.
const LEASE_ROUTES = {
  'delete from the list': { run: (f, tab) => deleteSession(f.store, { tab }, f.earlier.id) },
  'restore from the list': {
    setup: f => deleteSession(f.store, { tab: TAB }, f.earlier.id),
    run: (f, tab) => deleteSession(f.store, { tab }, f.earlier.id, true),
  },
  'series assignment from the list': { run: (f, tab) => assignSeries(f.store, { tab }, f.earlier.id, f.series.id) },
  'erase a session': { run: (f, tab) => eraseSession(f.store, { tab }, f.earlier.id) },
  'erase a station': { run: (f, tab) => eraseParticipant(f.store, { sessionId: f.earlier.id, tab }, f.pe.id) },
  'close a follow-up of an earlier session': { run: (f, tab) => resolveFollowUp(f.store, { ...f.nctx, tab }, f.task.id, true) },
  'carry a follow-up of an earlier session': { run: (f, tab) => carryForward(f.store, { ...f.nctx, tab }, f.task.id, 'task') },
  '"same station" with a station of an earlier session': { run: (f, tab) => linkSameStation(f.store, { ...f.nctx, tab }, f.pn.id, f.pe.id) },
  'undo of a carried follow-up': {
    setup: f => carryForward(f.store, f.nctx, f.task.id, 'task'),
    run: (f, tab) => undo(f.store, { ...f.nctx, tab }),
  },
};

for (const [name, route] of Object.entries(LEASE_ROUTES)) {
  test(`lease: ${name} — refused with nothing changed while another tab holds the session`, async () => {
    const f = await twoSessions();
    if (route.setup) await route.setup(f);
    await claimSession(f.store, f.earlier.id, 'tab-2');
    const before = await dump(f.store);
    await assert.rejects(route.run(f, TAB), e => e instanceof LeaseError && e.sessionId === f.earlier.id);
    assert.deepEqual(await dump(f.store), before);
  });
  test(`lease: ${name} — works with this tab's lease, and with no lease at all`, async () => {
    for (const lease of ['own', 'none']) {
      const f = await twoSessions();
      if (route.setup) await route.setup(f);
      if (lease === 'none') await f.store.tx([{ store: 'meta', del: `lease:${f.earlier.id}` }]);
      assert.ok(await route.run(f, TAB), lease);
    }
  });
}

test('lease: series edits check no lease (they change no session), also of a session in that series', async () => {
  const f = await twoSessions();
  await assignSeries(f.store, { tab: TAB }, f.earlier.id, f.series.id);
  await claimSession(f.store, f.earlier.id, 'tab-2');
  await claimSession(f.store, f.now.id, 'tab-2');
  const session = await f.store.get('sessions', f.earlier.id);
  assert.equal((await updateSeries(f.store, { tab: TAB }, f.series.id, { name: 'Wiener Runde Ost', defaults: { freq: '145.500' } })).name, 'Wiener Runde Ost');
  assert.deepEqual(await f.store.get('sessions', f.earlier.id), session, 'the session in the series is not touched');
  assert.equal((await createSeries(f.store, { tab: TAB }, { name: 'Bergrunde' })).name, 'Bergrunde');
});

// ---------- operator comments (issue #351) ----------

import { turnSummary, mentioning, isCommentNote } from '../tools/netlog/js/model.js';

test('an operator comment: no station, no contribution, no turn and no response, even with a station on air', async () => {
  const { store, ctx, a } = await withStations();
  await addContribution(store, ctx, a.id);
  await writeDraft(store, ctx, 'comment:checkin', { text: 'Relais ausgefallen' });
  const c = await createNote(store, ctx, { participantId: null, text: 'Relais ausgefallen', flagged: true, id: 'comment-id', draftKey: 'comment:checkin' });
  assert.equal(c.participantId, null);
  assert.equal(c.contributionId, null);
  assert.ok(isCommentNote(c));
  assert.equal((await get(store, ctx, 'contributions')).length, 1, 'no turn recorded');
  assert.equal((await get(store, ctx, 'items')).length, 0, 'flagged is ignored');
  assert.equal(await store.get('drafts', `${ctx.sessionId}|comment:checkin`), undefined, 'the draft goes with the save');
  assert.equal((await undoStep(store, ctx.sessionId)).label, 'undo.newComment');
  // a retried save with the same id stores one comment
  await createNote(store, ctx, { participantId: null, text: 'Relais ausgefallen', id: 'comment-id' });
  assert.equal((await get(store, ctx, 'notes')).length, 1);
  // no response and no task: nothing written, no undo step
  const before = await undoStep(store, ctx.sessionId);
  assert.equal(await toggleResponse(store, ctx, c.id), null);
  assert.equal(await toggleTask(store, ctx, c.id), null);
  assert.equal((await get(store, ctx, 'items')).length, 0);
  assert.equal((await undoStep(store, ctx.sessionId)).id, before.id);
  assert.equal(isCommentNote(await createNote(store, ctx, { participantId: a.id, text: 'a note' })), false);
});

test('an operator comment is edited, deleted, restored and undone like a note', async () => {
  const { store, ctx } = await withStations();
  const c = await createNote(store, ctx, { participantId: null, text: 'Netz pausiert' });
  assert.equal((await updateNote(store, ctx, c.id, 'Netz pausiert bis 20:00')).text, 'Netz pausiert bis 20:00');
  assert.ok((await deleteNote(store, ctx, c.id)).deleted);
  assert.equal((await deleteNote(store, ctx, c.id, true)).deleted, null);
  await undo(store, ctx); // the restore
  assert.ok((await store.get('notes', c.id)).deleted);
  await undo(store, ctx); // the delete
  await undo(store, ctx); // the edit
  const back = await store.get('notes', c.id);
  assert.equal(back.text, 'Netz pausiert');
  assert.equal(back.participantId, null);
  await undo(store, ctx); // the comment itself: soft-deleted
  assert.ok((await store.get('notes', c.id)).deleted);
});

test('moving: a comment moves between rounds only and never gets a station; a note never becomes a comment', async () => {
  const { store, s, ctx, a, b } = await withStations();
  const c = await createNote(store, ctx, { participantId: null, text: 'Relais ausgefallen' });
  const n = await createNote(store, ctx, { participantId: a.id, text: 'a note' });
  const r2 = await createRound(store, ctx, {});
  const moved = await moveNotes(store, ctx, [c.id, n.id], { participantId: b.id, roundId: r2.id });
  assert.equal(moved.length, 2);
  const mc = await store.get('notes', c.id);
  assert.equal(mc.participantId, null);
  assert.equal(mc.contributionId, null);
  assert.equal(mc.roundId, r2.id);
  assert.equal((await store.get('notes', n.id)).participantId, b.id);
  // only a station given: the comment stays where it is
  assert.deepEqual(await moveNotes(store, ctx, [c.id], { participantId: a.id }), []);
  // no station in the target: notes keep theirs
  await moveNotes(store, ctx, [n.id], { participantId: null, roundId: s.currentRoundId });
  assert.equal((await store.get('notes', n.id)).participantId, b.id);
});

test('My Turn and mentions: an operator comment is no station\'s note (no "?" group)', async () => {
  const { store, s, ctx, a, b } = await withStations();
  await createNote(store, ctx, { participantId: a.id, text: 'a note' });
  await createNote(store, ctx, { participantId: null, text: 'Relais ausgefallen, @OE0QXB bitte warten' });
  await createNote(store, ctx, { participantId: a.id, text: 'frag @OE0QXB' });
  const all = { notes: await get(store, ctx, 'notes'), contributions: await get(store, ctx, 'contributions'), participants: await get(store, ctx, 'participants') };
  const sum = roundSummary({ ...all, roundId: s.currentRoundId });
  assert.deepEqual(sum.map(g => g.participant.call), ['OE0QXA']);
  const round = (await get(store, ctx, 'rounds'))[0];
  const turn = turnSummary({ ...all, current: round, previous: null });
  assert.deepEqual(turn.map(g => g.participant.call), ['OE0QXA']);
  assert.deepEqual(mentioning(all.notes, all.participants, b.id).map(n => n.text), ['frag @OE0QXB']);
});
