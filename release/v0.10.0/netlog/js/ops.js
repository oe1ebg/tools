// Every Netlog write, each one store.atomic() transaction: read the
// current records, change them, keep the replaced versions as revisions
// and the undo step, all or nothing. "Saved" in the UI means this promise
// resolved (the transaction committed). No DOM.
//
// A writing tab holds its session's lease (a `meta` record
// `lease:<session id>` with the tab's id, claimSession()): every write
// checks the lease of the session it belongs to before it starts, and of
// every session whose records it wrote before it commits (runOp, undo).
// So a tab that lost the session to another one (Web Locks steal, or a
// tab without Web Locks) gets a LeaseError and goes read-only instead of
// overwriting, and a write from the list or the station history cannot
// change a session that another tab edits. The lease is a record of its
// own, so claiming it never changes the session (and never breaks an undo).

import { newId, nowIso, laterIso } from '../../shared/js/time.js';
import { NETLOG_STORES, SESSION_STORES } from './db.js';
import { BACKUP_STORES, planImport } from './backup.js';
import { eraseSettings } from './settings.js';
import {
  normCall, callBase, isUnresolved, timeOf, changeStatus, nextOrder, moveInOrder,
  rosterSorted, seriesSessionNumber, seriesDefaults, live, FLAGS, NET_STYLES,
  nextSeq, nextRoundNumber, latestContribution, responseOf, queueItems, openTurn, QUEUE_KINDS, isCommentNote,
} from './model.js';

export const ALL_STORES = Object.keys(NETLOG_STORES);
// Stores whose replaced records are kept as revisions.
const REVISED = new Set(['series', 'sessions', 'profiles', 'participants', 'rounds', 'contributions', 'notes', 'items', 'events']);
// Undo steps kept per session (oldest dropped first).
export const UNDO_MAX = 200;

export class LeaseError extends Error {
  constructor(sessionId) {
    super('lease');
    this.name = 'LeaseError';
    this.sessionId = sessionId;
  }
}
export class UndoConflictError extends Error {
  constructor(store, id) {
    super('undo-conflict');
    this.name = 'UndoConflictError';
    this.store = store;
    this.id = id;
  }
}

const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
// A record's key across stores (undo steps, erasure).
const recKey = (store, id) => `${store}\u0000${id}`;

// The writer handed to an op: reads go to the transaction, writes record
// the before-image (once per record) for undo and a revision of the
// replaced version, and the sessions whose records changed (their
// leases are checked before the commit).
function writer(api, sessionId, now) {
  const before = new Map();
  const written = new Map();
  const sessions = new Set();
  const remember = (store, id, prev) => {
    const k = recKey(store, id);
    if (!before.has(k)) before.set(k, { store, id, value: clone(prev ?? null) });
  };
  const w = {
    now,
    sessionId,
    get: (store, id) => api.get(store, id),
    all: (store, sid = sessionId) => (NETLOG_STORES[store].byEvent ? api.getByEvent(store, sid) : api.getAll(store)),
    // Store `next` replacing `prev` (the record as read in this
    // transaction, or null for a new one).
    put(store, next, prev, { revise = true } = {}) {
      const rec = { ...next };
      rec.created = prev ? prev.created : (rec.created || now);
      rec.updated = laterIso(prev ? prev.updated : null, now);
      remember(store, rec.id, prev);
      if (prev && revise && REVISED.has(store)) {
        api.put('revisions', { id: newId(), eventId: prev.eventId || sessionId || '', store, recordId: prev.id, at: now, record: clone(prev) });
      }
      api.put(store, rec);
      const sid = store === 'sessions' ? rec.id : NETLOG_STORES[store].byEvent ? (prev && prev.eventId) || rec.eventId : null;
      if (sid) sessions.add(sid);
      written.set(recKey(store, rec.id), { store, id: rec.id, updated: rec.updated });
      return rec;
    },
    async update(store, id, change) {
      const prev = await api.get(store, id);
      if (!prev) throw new Error(`${store} ${id} not found`);
      const next = typeof change === 'function' ? change(clone(prev)) : { ...prev, ...change };
      if (!next) return prev;
      return w.put(store, next, prev);
    },
    create(store, fields) {
      const rec = { id: newId(), ...fields };
      if (NETLOG_STORES[store].byEvent && !rec.eventId) rec.eventId = sessionId;
      return w.put(store, rec, null);
    },
    raw: api,
    changes: () => [...written.values()],
    before: () => [...before.values()],
    sessions: () => [...sessions],
  };
  return w;
}

// Run `fn(w)` as one transaction. opts:
//   sessionId   the session the op belongs to (lease check, undo history)
//   tab         this tab's id: the lease of sessionId, and of every
//               session the op wrote to, must be this tab's or no tab's
//   label       the undo step's name (a translation key); null: not undoable
// Resolves to fn's result after the commit.
export async function runOp(store, { sessionId = null, tab = null, label = null } = {}, fn) {
  return store.atomic(ALL_STORES, async api => {
    const now = nowIso();
    if (sessionId && tab) await checkLease(api, sessionId, tab);
    const w = writer(api, sessionId, now);
    const result = await fn(w);
    if (tab) await checkWritten(api, w, tab);
    if (label && w.changes().length) await pushUndo(api, sessionId, label, w, now);
    return result;
  });
}

async function pushUndo(api, sessionId, label, w, now) {
  const eventId = sessionId || '';
  const steps = (await api.getByEvent('undo', eventId)).sort((a, b) => a.seq - b.seq);
  // a new change ends what could be redone
  for (const s of steps.filter(s => s.undone)) api.del('undo', s.id);
  const kept = steps.filter(s => !s.undone);
  const seq = (steps.length ? steps[steps.length - 1].seq : 0) + 1;
  api.put('undo', { id: newId(), eventId, seq, label, at: now, undone: false, before: w.before(), after: w.changes() });
  for (const s of kept.slice(0, Math.max(0, kept.length + 1 - UNDO_MAX))) api.del('undo', s.id);
}

// Erasure: empty every undo history (a session's, or '' for series) that
// has a step holding a copy of erased data; `holds(entry)` gets an entry
// { store, id, value?, updated? } of a step. Whole histories, not single
// steps: a removed step would leave stale stamps in the steps before it,
// and undo would refuse them all.
async function clearUndoHolding(api, holds) {
  const steps = await api.getAll('undo');
  const fields = ['before', 'after', 'redoValues', 'redoExpect'];
  const hit = new Set(steps.filter(s => fields.some(f => (s[f] || []).some(holds))).map(s => s.eventId));
  for (const s of steps) if (hit.has(s.eventId)) api.del('undo', s.id);
}

// The step undo() (or redo()) would apply, or null.
export async function undoStep(store, sessionId, redo = false) {
  const steps = (await store.getByEvent('undo', sessionId || '')).filter(s => !!s.undone === redo);
  if (!steps.length) return null;
  steps.sort((a, b) => a.seq - b.seq);
  return redo ? steps[0] : steps[steps.length - 1];
}

// Undo the latest step of a session (redo: the oldest undone one). Only
// when every record it changed is still as that step left it; otherwise
// an UndoConflictError and nothing changes. Restoring writes new versions
// (with revisions), so the undone state stays in the history too. A
// record the step created is soft-deleted.
export async function undo(store, { sessionId, tab = null, redo = false }) {
  return store.atomic(ALL_STORES, async api => {
    const now = nowIso();
    if (sessionId && tab) await checkLease(api, sessionId, tab);
    const steps = (await api.getByEvent('undo', sessionId || '')).filter(s => !!s.undone === redo).sort((a, b) => a.seq - b.seq);
    if (!steps.length) return null;
    const step = redo ? steps[0] : steps[steps.length - 1];
    const expect = redo ? step.redoExpect : step.after;
    const target = redo ? step.redoValues : step.before;
    const w = writer(api, sessionId, now);
    for (const e of expect) {
      const cur = await api.get(e.store, e.id);
      if ((cur ? cur.updated : null) !== e.updated) throw new UndoConflictError(e.store, e.id);
    }
    // what redo would put back
    const redoValues = [];
    for (const b of target) {
      const cur = await api.get(b.store, b.id);
      redoValues.push({ store: b.store, id: b.id, value: clone(cur ?? null) });
      if (b.value) w.put(b.store, { ...b.value }, cur);
      else if (cur && !cur.deleted) w.put(b.store, { ...cur, deleted: now }, cur);
    }
    if (tab) await checkWritten(api, w, tab);
    const after = w.changes();
    if (redo) api.put('undo', { ...step, undone: false, after, redoExpect: undefined, redoValues: undefined });
    else api.put('undo', { ...step, undone: true, redoExpect: after, redoValues });
    // The restored records have new `updated` stamps: the neighbouring step
    // that expects such a record (the next undo, or the next redo) now
    // expects the new stamp, so a chain of undos (or redos) goes on.
    const all = await api.getByEvent('undo', sessionId || '');
    const stamp = new Map(after.map(a => [recKey(a.store, a.id), a.updated]));
    const chain = redo
      ? all.filter(s => s.undone && s.seq > step.seq).sort((a, b) => a.seq - b.seq)
      : all.filter(s => !s.undone && s.seq < step.seq).sort((a, b) => b.seq - a.seq);
    for (const s of chain) {
      const field = redo ? 'redoExpect' : 'after';
      let touched = false;
      const list = (s[field] || []).map(e => {
        const k = recKey(e.store, e.id);
        if (!stamp.has(k)) return e;
        touched = true;
        const v = { ...e, updated: stamp.get(k) };
        stamp.delete(k); // only the nearest step expects it
        return v;
      });
      if (touched) api.put('undo', { ...s, [field]: list });
      if (!stamp.size) break;
    }
    return step;
  });
}

// ---------- lease (one writing tab per session) ----------

export const leaseKey = sessionId => `lease:${sessionId}`;

async function checkLease(api, sessionId, tab) {
  const l = await api.get('meta', leaseKey(sessionId));
  if (l && l.tab !== tab) throw new LeaseError(sessionId);
}

// Every session whose records the writer changed (a follow-up or a
// station of another session, too); a throw aborts the transaction.
async function checkWritten(api, w, tab) {
  for (const id of w.sessions()) await checkLease(api, id, tab);
}

// Make this tab the session's writer (opening it, or "Edit here").
export function claimSession(store, sessionId, tab) {
  return store.atomic(['meta'], async api => {
    const l = await api.get('meta', leaseKey(sessionId));
    if (l && l.tab === tab) return l;
    const rec = { id: leaseKey(sessionId), tab, at: nowIso() };
    api.put('meta', rec);
    return rec;
  });
}

// ---------- series ----------

export function createSeries(store, ctx, fields) {
  return runOp(store, { ...ctx, sessionId: null, label: 'undo.createSeries' }, async w => w.create('series', {
    name: String(fields.name || '').trim(),
    description: fields.description || '',
    schedule: fields.schedule || '',
    defaults: { repeater: '', freq: '', mode: '', ncs: '', style: 'star', ...(fields.defaults || {}) },
    numbering: fields.numbering === 'none' ? 'none' : 'sequential',
    deleted: null,
  }));
}

export function updateSeries(store, ctx, id, patch) {
  return runOp(store, { ...ctx, sessionId: null, label: 'undo.editSeries' }, w => w.update('series', id, s => ({
    ...s, ...patch, defaults: { ...s.defaults, ...(patch.defaults || {}) },
  })));
}

// ---------- sessions ----------

// A new session, ready for logging: its first round is `round` (default
// 1; joining a running net in round 4 starts there, with no invented
// earlier rounds). The series' defaults are copied, not linked.
export function createSession(store, ctx, fields) {
  return runOp(store, { ...ctx, sessionId: null, label: null }, async w => {
    const series = fields.seriesId ? await w.get('series', fields.seriesId) : null;
    const defs = seriesDefaults(series);
    let number = fields.number;
    if (number === undefined && series) number = seriesSessionNumber(series, await w.all('sessions'));
    const id = newId();
    const roundNo = Number.isInteger(fields.round) && fields.round > 0 ? fields.round : 1;
    const round = w.create('rounds', { eventId: id, number: roundNo, order: roundNo, topic: '', start: timeOf(fields.joined ? null : w.now, 'exact'), deleted: null });
    const own = normCall(fields.own || '');
    const session = w.put('sessions', {
      id,
      seriesId: series ? series.id : null,
      number: number === '' || number == null ? null : Number(number),
      name: String(fields.name || '').trim(),
      date: fields.date || w.now.slice(0, 10),
      own: { call: own, base: callBase(own) },
      radio: { ...defs.radio, ...(fields.radio || {}) },
      suggestedNcs: defs.suggestedNcs,
      style: NET_STYLES.includes(fields.style) ? fields.style : defs.style,
      start: fields.joined ? timeOf(null) : timeOf(w.now),
      end: timeOf(null),
      joinedLate: !!fields.joined,
      currentRoundId: round.id,
      ncsId: null,
      deleted: null,
    }, null);
    if (ctx.tab) w.raw.put('meta', { id: leaseKey(id), tab: ctx.tab, at: w.now });
    return session;
  });
}

const SESSION_FIELDS = ['name', 'date', 'number', 'radio', 'own', 'start', 'end', 'seriesId', 'style'];

export function updateSession(store, ctx, id, patch) {
  return runOp(store, { ...ctx, sessionId: id, label: 'undo.editSession' }, w => w.update('sessions', id, s => {
    const next = { ...s };
    for (const k of SESSION_FIELDS) if (k in patch) next[k] = patch[k];
    if ('own' in patch) {
      const call = normCall(patch.own && patch.own.call !== undefined ? patch.own.call : patch.own);
      next.own = { call, base: callBase(call) };
    }
    if ('number' in patch) next.number = patch.number === '' || patch.number == null ? null : Number(patch.number);
    // radio fields merge into the stored ones (repeater and mode are saved
    // separately; the later save must not bring back an older repeater)
    if ('radio' in patch) next.radio = { ...(s.radio || {}), ...(patch.radio || {}) };
    return next;
  }));
}

// Put an ad-hoc session into a series later (or take it out: null). Its
// identity, notes and history stay. Number: the one given; else, moved
// into another series, the number by that series' rule (as a new session
// of it); else (stays in its series, or leaves to ad hoc) unchanged.
export function assignSeries(store, ctx, id, seriesId, number) {
  return runOp(store, { ...ctx, sessionId: id, label: 'undo.assignSeries' }, async w => {
    const cur = await w.get('sessions', id);
    // out of a series into ad hoc: an unnamed session keeps the series'
    // name as its title (it would be just "Session" otherwise)
    const old = cur && cur.seriesId && !seriesId ? await w.get('series', cur.seriesId) : null;
    const target = seriesId && cur && cur.seriesId !== seriesId ? await w.get('series', seriesId) : null;
    const next = target && number === undefined ? seriesSessionNumber(target, await w.all('sessions')) : null;
    return w.update('sessions', id, s => ({
      ...s,
      name: old && !s.name ? old.name : s.name,
      seriesId: seriesId || null,
      number: number !== undefined ? (number === '' || number == null ? null : Number(number))
        : (target ? next : s.number),
    }));
  });
}

export function deleteSession(store, ctx, id, restore = false) {
  return runOp(store, { ...ctx, sessionId: id, label: restore ? 'undo.restoreSession' : 'undo.deleteSession' },
    w => w.update('sessions', id, s => ({ ...s, deleted: restore ? null : w.now })));
}

// ---------- participants ----------

const DETAIL_FIELDS = ['name', 'qth', 'locator', 'rst', 'echolink', 'member', 'note'];

function participantRecord(fields, w, order, roundId) {
  const call = normCall(fields.call);
  const rec = {
    eventId: w.sessionId,
    call,
    base: callBase(call),
    unresolved: isUnresolved(call),
    profileId: fields.profileId || null,
    status: 'active',
    flags: { reception: false },
    presence: [{ from: timeOf(w.now), to: null }],
    rosterOrder: order,
    plannedOrder: null,
    checkinRoundId: roundId || null,
    deleted: null,
  };
  for (const k of DETAIL_FIELDS) rec[k] = k === 'echolink' ? !!fields[k] : String(fields[k] || '');
  return rec;
}

// Check a station in (also partial or unknown callsigns: "OE0QX?", "?").
// Late check-ins join the current round; nothing about earlier rounds is
// assumed.
// The series' usual net control checking in while the session has none: that station becomes
// net control (an ordinary handover event, undone with the check-in).
function autoNcs(w, session, p) {
  if (!session || session.ncsId || !session.suggestedNcs || p.deleted) return;
  const usual = normCall(session.suggestedNcs);
  if (!usual || (p.call !== usual && p.base !== callBase(usual))) return;
  w.create('events', { type: 'ncs', from: null, to: p.id, roundId: session.currentRoundId, time: timeOf(w.now), deleted: null });
  w.put('sessions', { ...session, ncsId: p.id }, session);
}

export function addParticipant(store, ctx, fields) {
  return runOp(store, { ...ctx, label: 'undo.addParticipant' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    const list = await w.all('participants');
    let fromProfile = {};
    if (fields.profileId) {
      const prof = await w.get('profiles', fields.profileId);
      if (prof && live(prof)) fromProfile = { call: prof.call, name: prof.name, qth: prof.qth, locator: prof.locator, echolink: prof.echolink, member: prof.member };
    }
    const rec = w.create('participants', participantRecord({ ...fromProfile, ...fields }, w, nextOrder(list, 'rosterOrder'), session && session.currentRoundId));
    w.create('events', { type: 'presence', kind: 'checkin', participantId: rec.id, roundId: session && session.currentRoundId, time: timeOf(w.now), deleted: null });
    autoNcs(w, session, rec);
    return rec;
  });
}

// Correct identity or details. A callsign correction keeps the
// participant's id, so its notes, responses, intervals and events stay.
export function updateParticipant(store, ctx, id, patch) {
  return runOp(store, { ...ctx, label: 'call' in patch ? 'undo.correctCall' : 'undo.editParticipant' }, w => w.update('participants', id, p => {
    const next = { ...p };
    if ('call' in patch) {
      next.call = normCall(patch.call);
      next.base = callBase(next.call);
      next.unresolved = isUnresolved(next.call);
    }
    for (const k of DETAIL_FIELDS) if (k in patch) next[k] = k === 'echolink' ? !!patch[k] : String(patch[k] ?? '');
    if ('profileId' in patch) next.profileId = patch.profileId || null;
    if ('presence' in patch) next.presence = patch.presence;
    return next;
  }));
}

// A status changed again within this long is taken as a slip of the finger, not as a state.
const STATUS_SLIP_MS = 10000;

export function setStatus(store, ctx, id, status) {
  return runOp(store, { ...ctx, label: 'undo.status' }, async w => {
    const p = await w.get('participants', id);
    const ch = changeStatus(p, status, w.now);
    if (!ch) return p;
    const session = await w.get('sessions', ctx.sessionId);
    // The station's last status change is only seconds old: this one replaces it (A-B-A leaves
    // nothing, A-B-C becomes A-C). The replaced event is soft-deleted, so undo and the revisions
    // keep it. Changes to or from "checked out" are never merged (they carry presence times).
    const last = p.status !== 'out' && status !== 'out'
      ? (await w.all('events')).filter(e => e.type === 'status' && !e.deleted && e.participantId === id && e.time && e.time.iso)
        .sort((x, y) => (x.time.iso < y.time.iso ? -1 : x.time.iso > y.time.iso ? 1 : 0)).pop()
      : null;
    const age = last ? Date.parse(w.now) - Date.parse(last.time.iso) : NaN;
    if (last && last.to === p.status && last.from !== 'out' && age >= 0 && age < STATUS_SLIP_MS) {
      w.update('events', last.id, e => ({ ...e, deleted: w.now }));
      if (last.from !== status) w.create('events', { ...ch.event, from: last.from, roundId: session && session.currentRoundId, deleted: null });
      return w.put('participants', ch.participant, p);
    }
    w.create('events', { ...ch.event, roundId: session && session.currentRoundId, deleted: null });
    if (p.status === 'out') autoNcs(w, session, ch.participant);
    return w.put('participants', ch.participant, p);
  });
}

// Close the net: every station that is still in is checked out (each with
// its own status event and time), and one general "net closed" event with
// the time goes into the log. One undo step takes all of it back.
export function closeNet(store, ctx) {
  return runOp(store, { ...ctx, label: 'undo.closeNet' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    const list = (await w.all('participants')).filter(p => !p.deleted && p.status !== 'out');
    for (const p of list) {
      const ch = changeStatus(p, 'out', w.now);
      if (!ch) continue;
      w.create('events', { ...ch.event, roundId: session && session.currentRoundId, deleted: null });
      w.put('participants', ch.participant, p);
    }
    const rid = (session && session.currentRoundId) || null;
    w.create('events', { type: 'round', kind: 'closed', from: rid, to: rid, roundId: rid, time: timeOf(w.now), deleted: null });
    return { checkedOut: list.length };
  });
}

export function setFlag(store, ctx, id, flag, on) {
  if (!FLAGS.includes(flag)) throw new Error(`flag ${flag}`);
  return runOp(store, { ...ctx, label: 'undo.flag' }, w => w.update('participants', id, p => (
    !!p.flags[flag] === !!on ? null : { ...p, flags: { ...p.flags, [flag]: !!on } })));
}

// Move a station up/down in the roster (field 'rosterOrder') or the
// planned speaking order ('plannedOrder'). Never touches contributions.
// The NCS is listed first (and stays there): the others move among
// themselves, as shown.
export function moveParticipant(store, ctx, id, dir, field = 'rosterOrder') {
  return runOp(store, { ...ctx, label: 'undo.reorder' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    const ncs = session && session.ncsId;
    if (id === ncs) return false;
    const list = await w.all('participants');
    const sorted = (field === 'rosterOrder' ? rosterSorted(list)
      : rosterSorted(list).sort((a, b) => (a.plannedOrder ?? Infinity) - (b.plannedOrder ?? Infinity))).filter(p => p.id !== ncs);
    const changes = moveInOrder(sorted.map(p => ({ ...p, order: p[field] })), id, dir, 'order');
    for (const c of changes) {
      const p = list.find(x => x.id === c.id);
      w.put('participants', { ...p, [field]: c.order }, p);
    }
    return changes.length > 0;
  });
}

export function deleteParticipant(store, ctx, id, restore = false) {
  return runOp(store, { ...ctx, label: restore ? 'undo.restoreParticipant' : 'undo.deleteParticipant' },
    w => w.update('participants', id, p => ({ ...p, deleted: restore ? null : w.now })));
}

// ---------- rounds ----------

// A new round, made the current one: only ever by this explicit action
// (a note, a reorder or a return to the NCS never starts one).
export function createRound(store, ctx, { number, topic = '' } = {}) {
  return runOp(store, { ...ctx, label: 'undo.newRound' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    const rounds = await w.all('rounds');
    const no = Number.isInteger(number) && number > 0 ? number : nextRoundNumber(rounds);
    const order = Math.max(0, ...rounds.filter(live).map(r => r.order ?? 0)) + 1;
    const round = w.create('rounds', { number: no, order, topic: String(topic || '').trim(), start: timeOf(w.now), deleted: null });
    w.create('events', { type: 'round', kind: 'new', from: session.currentRoundId, to: round.id, time: timeOf(w.now), deleted: null });
    w.put('sessions', { ...session, currentRoundId: round.id }, session);
    return round;
  });
}

// Select another round as the current one (a correction, or going back).
export function setCurrentRound(store, ctx, roundId) {
  return runOp(store, { ...ctx, label: 'undo.currentRound' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    if (session.currentRoundId === roundId) return session;
    w.create('events', { type: 'round', kind: 'select', from: session.currentRoundId, to: roundId, time: timeOf(w.now), deleted: null });
    return w.put('sessions', { ...session, currentRoundId: roundId }, session);
  });
}

// Correct a round's number or topic (its notes stay where they are).
export function updateRound(store, ctx, id, patch) {
  return runOp(store, { ...ctx, label: 'undo.editRound' }, w => w.update('rounds', id, r => {
    const next = { ...r };
    if ('topic' in patch) next.topic = String(patch.topic || '').trim();
    if ('number' in patch && Number.isInteger(patch.number) && patch.number > 0) next.number = patch.number;
    return next;
  }));
}

// ---------- contributions (who spoke, in which order) ----------

// Record that a station spoke now (repeated and interrupted turns are just
// more contributions). Optional: notes never need one.
export function addContribution(store, ctx, participantId, { roundId = null, time = null } = {}) {
  return runOp(store, { ...ctx, label: 'undo.spoke' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    const [notes, contributions] = await Promise.all([w.all('notes'), w.all('contributions')]);
    return w.create('contributions', {
      participantId, roundId: roundId || session.currentRoundId, seq: nextSeq(notes, contributions),
      time: time || timeOf(w.now), deleted: null,
    });
  });
}

// ---------- notes ----------

// A new observation of a station in a round (default: the current one),
// at the end of the recorded order. flagged: also an on-air reminder.
// participantId null: an operator comment on the net (model.js
// isCommentNote): no contribution, never flagged.
export function createNote(store, ctx, { participantId, roundId = null, text, flagged = false, id = null, draftKey = null }) {
  const comment = isCommentNote({ participantId });
  return runOp(store, { ...ctx, label: comment ? 'undo.newComment' : 'undo.newNote' }, async w => {
    dropDraft(w, draftKey);
    // the editor's id makes a retried save idempotent
    if (id) {
      const done = await w.get('notes', id);
      if (done) return done;
    }
    const session = await w.get('sessions', ctx.sessionId);
    const [notes, contributions] = await Promise.all([w.all('notes'), w.all('contributions')]);
    const rid = roundId || session.currentRoundId;
    const c = comment ? null : latestContribution(contributions, participantId, rid);
    const note = w.put('notes', {
      id: id || newId(), eventId: ctx.sessionId, participantId: comment ? null : participantId, roundId: rid, contributionId: c ? c.id : null,
      text: String(text), seq: nextSeq(notes, contributions), time: timeOf(w.now), deleted: null,
    }, null);
    if (flagged && !comment) await setResponseFlag(w, note, true);
    return note;
  });
}

export function updateNote(store, ctx, id, text, draftKey = null) {
  return runOp(store, { ...ctx, label: 'undo.editNote' }, w => {
    dropDraft(w, draftKey);
    return w.update('notes', id, n => (n.text === text ? null : { ...n, text }));
  });
}

export function deleteNote(store, ctx, id, restore = false) {
  return runOp(store, { ...ctx, label: restore ? 'undo.restoreNote' : 'undo.deleteNote' },
    w => w.update('notes', id, n => ({ ...n, deleted: restore ? null : w.now })));
}

// A saved record replaces its draft in the same transaction, so a reload
// never shows the saved text again as unsaved input.
function dropDraft(w, key) {
  if (key && w.sessionId) w.raw.del('drafts', `${w.sessionId}|${key}`);
}

// ---------- on-air responses, talking points, after-net tasks ----------

async function nextItemOrder(w) {
  const items = await w.all('items');
  return Math.max(0, ...items.filter(i => live(i) && QUEUE_KINDS.includes(i.kind)).map(i => i.order ?? 0)) + 1;
}

function stateChange(item, state, at, turnId) {
  return {
    ...item,
    state,
    doneTurnId: state === 'done' ? turnId || null : null,
    history: [...(item.history || []), { state, at, turnId: turnId || null }],
  };
}

// Flag (on) or unflag a note for an on-air response. One response item per
// note: reflagging reactivates it (with its prepared text), never a
// duplicate; unflagging only takes it out of the queue. An operator
// comment gets none (null, nothing written).
async function setResponseFlag(w, note, on) {
  if (isCommentNote(note)) return null;
  const items = await w.all('items');
  const cur = responseOf(items, note.id);
  if (on) {
    if (cur && cur.active !== false && cur.state !== 'done') return cur;
    const order = await nextItemOrder(w);
    if (cur) {
      const reopened = cur.state === 'done' ? stateChange(cur, 'open', w.now, null) : cur;
      return w.put('items', { ...reopened, active: true, order }, cur);
    }
    return w.create('items', { kind: 'response', noteId: note.id, text: '', state: 'open', active: true, order, history: [{ state: 'open', at: w.now, turnId: null }], doneTurnId: null, deleted: null });
  }
  if (!cur || cur.active === false) return cur;
  return w.put('items', { ...cur, active: false }, cur);
}

// Toggle the on-air flag of a note; resolves to the response item.
export function toggleResponse(store, ctx, noteId, on = null) {
  return runOp(store, { ...ctx, label: 'undo.flagNote' }, async w => {
    const note = await w.get('notes', noteId);
    const cur = responseOf(await w.all('items'), noteId);
    const want = on === null ? !(cur && cur.active !== false && cur.state !== 'done') : on;
    return setResponseFlag(w, note, want);
  });
}

// The prepared reply / point text / task text.
export function setItemText(store, ctx, id, text, draftKey = null) {
  return runOp(store, { ...ctx, label: 'undo.editReply' }, w => {
    dropDraft(w, draftKey);
    return w.update('items', id, i => (i.text === text ? null : { ...i, text }));
  });
}

// Complete or reopen an item; the history keeps every change. Completion
// during an open My Turn cycle belongs to it (shown subdued until End
// Turn). Never advances the round.
// done null: toggle, decided on the stored state (not a stale copy).
export function setItemDone(store, ctx, id, done) {
  return runOp(store, { ...ctx, label: done === false ? 'undo.reopen' : 'undo.complete' }, async w => {
    const item = await w.get('items', id);
    const state = done === null ? (item.state === 'done' ? 'open' : 'done') : (done ? 'done' : 'open');
    if (item.state === state) return item;
    const turn = openTurn(await w.all('turns'));
    return w.put('items', stateChange(item, state, w.now, turn ? turn.id : null), item);
  });
}

// A personal talking point: no station, no note needed.
export function addPoint(store, ctx, text, draftKey = null) {
  return runOp(store, { ...ctx, label: 'undo.addPoint' }, async w => {
    dropDraft(w, draftKey);
    return w.create('items', {
      kind: 'point', noteId: null, text: String(text), state: 'open', active: true, order: await nextItemOrder(w),
      history: [{ state: 'open', at: w.now, turnId: null }], doneTurnId: null, deleted: null,
    });
  });
}

export function deleteItem(store, ctx, id, restore = false) {
  return runOp(store, { ...ctx, label: restore ? 'undo.restoreItem' : 'undo.deleteItem' },
    w => w.update('items', id, i => ({ ...i, deleted: restore ? null : w.now })));
}

// Move an item up (dir +1) or down (-1) in the My Turn checklist (manual order; the newest is on top).
export function moveItem(store, ctx, id, dir) {
  return runOp(store, { ...ctx, label: 'undo.reorderItems' }, async w => {
    const [items, notes, turns] = await Promise.all([w.all('items'), w.all('notes'), w.all('turns')]);
    const turn = openTurn(turns);
    // among the open items (what is ticked off is not on the list); the list shows the highest order on top
    const queue = queueItems(items, notes, turn ? turn.id : null).filter(i => i.state !== 'done');
    const changes = moveInOrder(queue, id, dir, 'order');
    for (const c of changes) {
      const it = items.find(x => x.id === c.id);
      w.put('items', { ...it, order: c.order }, it);
    }
    return changes.length > 0;
  });
}

// An after-net follow-up task for a note (separate from its on-air
// response; completing one never completes the other), toggled like the
// flag. Without a note: a task of its own. An operator comment gets none.
export function toggleTask(store, ctx, noteId, on = null) {
  return runOp(store, { ...ctx, label: 'undo.task' }, async w => {
    if (noteId && isCommentNote(await w.get('notes', noteId))) return null;
    const cur = responseOf(await w.all('items'), noteId, 'task');
    const want = on === null ? !(cur && cur.active !== false) : on;
    if (want) {
      if (cur && cur.active !== false) return cur;
      if (cur) return w.put('items', { ...cur, active: true }, cur);
      return w.create('items', { kind: 'task', noteId, text: '', state: 'open', active: true, order: 0, history: [{ state: 'open', at: w.now, turnId: null }], doneTurnId: null, deleted: null });
    }
    if (!cur || cur.active === false) return cur;
    return w.put('items', { ...cur, active: false }, cur);
  });
}

export function addTask(store, ctx, text) {
  return runOp(store, { ...ctx, label: 'undo.task' }, w => w.create('items', {
    kind: 'task', noteId: null, text: String(text), state: 'open', active: true, order: 0,
    history: [{ state: 'open', at: w.now, turnId: null }], doneTurnId: null, deleted: null,
  }));
}

// ---------- My Turn review cycles ----------

// The open cycle, started when My Turn is opened and none is open; it
// survives navigation and reloads until End Turn.
export function startTurn(store, ctx) {
  return runOp(store, { ...ctx, label: null }, async w => {
    const cur = openTurn(await w.all('turns'));
    return cur || w.create('turns', { started: w.now, ended: null, deleted: null });
  });
}

// End Turn: completed items leave the checklist (their history stays),
// open ones carry over. The round does not change.
export function endTurn(store, ctx) {
  return runOp(store, { ...ctx, label: 'undo.endTurn' }, async w => {
    const cur = openTurn(await w.all('turns'));
    if (!cur) return null;
    return w.put('turns', { ...cur, ended: w.now }, cur);
  });
}

// ---------- net control ----------

// Make a participant the net control (null: none). At most one current
// NCS; the event keeps the old and new participant ids. The first
// assignment has no predecessor; nothing earlier is invented.
export function setNcs(store, ctx, participantId, { time = null } = {}) {
  return runOp(store, { ...ctx, label: 'undo.ncs' }, async w => {
    const session = await w.get('sessions', ctx.sessionId);
    if ((session.ncsId || null) === (participantId || null)) return session;
    w.create('events', { type: 'ncs', from: session.ncsId || null, to: participantId || null, roundId: session.currentRoundId, time: time || timeOf(w.now), deleted: null });
    return w.put('sessions', { ...session, ncsId: participantId || null }, session);
  });
}

// Correct the time of an event (a handover heard late, an estimate).
export function setEventTime(store, ctx, id, time) {
  return runOp(store, { ...ctx, label: 'undo.eventTime' }, w => w.update('events', id, e => ({ ...e, time })));
}

// ---------- identity: merge, profiles ----------

// What merging `fromId` into `intoId` would change (a preview; nothing is
// written): the records that would point to the other participant.
export async function mergePreview(store, sessionId, fromId) {
  const [notes, contributions, events] = await Promise.all(['notes', 'contributions', 'events'].map(s => store.getByEvent(s, sessionId)));
  const mine = r => live(r) && r.participantId === fromId;
  return {
    notes: notes.filter(mine).length,
    contributions: contributions.filter(mine).length,
    events: events.filter(e => live(e) && (e.participantId === fromId || e.from === fromId || e.to === fromId)).length,
  };
}

// Merge a participant into another of the same session (an unresolved
// "OE0QX?" that turned out to be OE0QXB): its notes, contributions, events
// and presence intervals move over with their ids, times and order; it is
// soft-deleted with `mergedInto`. One undo step restores both.
export function mergeParticipants(store, ctx, fromId, intoId) {
  return runOp(store, { ...ctx, label: 'undo.merge' }, async w => {
    if (fromId === intoId) throw new Error('merge into itself');
    const [from, into, session] = await Promise.all([w.get('participants', fromId), w.get('participants', intoId), w.get('sessions', ctx.sessionId)]);
    for (const n of await w.all('notes')) if (n.participantId === fromId) w.put('notes', { ...n, participantId: intoId }, n);
    for (const c of await w.all('contributions')) if (c.participantId === fromId) w.put('contributions', { ...c, participantId: intoId }, c);
    for (const e of await w.all('events')) {
      if (e.participantId !== fromId && e.from !== fromId && e.to !== fromId) continue;
      const m = { ...e };
      if (m.participantId === fromId) m.participantId = intoId;
      if (m.type === 'ncs') { if (m.from === fromId) m.from = intoId; if (m.to === fromId) m.to = intoId; }
      w.put('events', m, e);
    }
    const presence = [...(into.presence || []), ...(from.presence || [])]
      .sort((a, b) => String(a.from && a.from.iso || '').localeCompare(String(b.from && b.from.iso || '')));
    const merged = { ...into, presence };
    for (const k of ['name', 'qth', 'locator', 'rst', 'member']) if (!merged[k] && from[k]) merged[k] = from[k];
    w.put('participants', merged, into);
    w.put('participants', { ...from, deleted: w.now, mergedInto: intoId }, from);
    if (session.ncsId === fromId) w.put('sessions', { ...session, ncsId: intoId }, session);
    return merged;
  });
}

// Save a participant's identity and details as a reusable station profile
// (new, or updating the linked one). Explicit only; sessions keep their
// own snapshot, so editing a profile never changes history.
export function saveProfile(store, ctx, participantId) {
  return runOp(store, { ...ctx, label: 'undo.profile' }, async w => {
    const p = await w.get('participants', participantId);
    const fields = { call: p.call, base: p.base, name: p.name, qth: p.qth, locator: p.locator, echolink: p.echolink, member: p.member };
    const prof = p.profileId ? await w.get('profiles', p.profileId) : null;
    let saved;
    if (prof && live(prof)) saved = w.put('profiles', { ...prof, ...fields }, prof);
    else saved = w.create('profiles', { ...fields, deleted: null });
    if (p.profileId !== saved.id) w.put('participants', { ...p, profileId: saved.id }, p);
    return saved;
  });
}

// ---------- identity across sessions (station history) ----------

// "This is the same station": the current participant and one of another
// session share a station profile from now on (the current one's, else the
// other's, else a new one from the current snapshot). Only the profile
// links change: neither snapshot (call, name, ... as recorded) is touched.
export function linkSameStation(store, ctx, participantId, otherId) {
  return runOp(store, { ...ctx, label: 'undo.linkStation' }, async w => {
    const p = await w.get('participants', participantId);
    const o = await w.get('participants', otherId);
    let profileId = p.profileId || o.profileId;
    if (!profileId) {
      const prof = w.create('profiles', { call: p.call, base: p.base, name: p.name, qth: p.qth, locator: p.locator, echolink: p.echolink, member: p.member, deleted: null });
      profileId = prof.id;
    }
    if (p.profileId !== profileId) w.put('participants', { ...p, profileId }, p);
    if (o.profileId !== profileId) w.put('participants', { ...o, profileId }, o);
    return profileId;
  });
}

// A follow-up from an earlier session (a task or an on-air reply) done or
// reopened in place, from the station history: its own session's My Turn
// cycle is not touched (no doneTurnId).
export function resolveFollowUp(store, ctx, itemId, done) {
  return runOp(store, { ...ctx, label: done ? 'undo.complete' : 'undo.reopen' }, async w => {
    const item = await w.get('items', itemId);
    const state = done ? 'done' : 'open';
    if (item.state === state) return item;
    const next = stateChange(item, state, w.now, null);
    if (!done) delete next.carriedTo;
    return w.put('items', next, item);
  });
}

// Carry an open follow-up of an earlier session into this one, as an
// after-net task ('task') or a talking point for My Turn ('point'): a new
// item with its source (`from`: ids and, as recorded, date, net and
// station), and the original closed with a link to the copy (`carriedTo`).
// One step: undo takes both back. Nothing reaches My Turn without this.
// source: { date, label, call } of the original, as shown in the history.
export function carryForward(store, ctx, itemId, as, source = {}) {
  if (as !== 'task' && as !== 'point') throw new Error(`carry as ${as}`);
  return runOp(store, { ...ctx, label: 'undo.carryForward' }, async w => {
    const src = await w.get('items', itemId);
    if (!src || src.deleted || src.state === 'done' || src.eventId === ctx.sessionId) return null;
    const note = src.noteId ? await w.get('notes', src.noteId) : null;
    const text = String(src.text || '').trim() || (note ? note.text : '');
    const from = {
      sessionId: src.eventId, itemId: src.id, noteId: src.noteId || null, roundId: note ? note.roundId : null,
      participantId: note ? note.participantId : null, kind: src.kind,
      date: source.date || '', label: source.label || '', call: source.call || '',
    };
    const copy = w.create('items', {
      kind: as, noteId: null, text, state: 'open', active: true, order: as === 'point' ? await nextItemOrder(w) : 0,
      history: [{ state: 'open', at: w.now, turnId: null }], doneTurnId: null, deleted: null, from,
    });
    w.put('items', { ...stateChange(src, 'done', w.now, null), carriedTo: { sessionId: ctx.sessionId, itemId: copy.id } }, src);
    return copy;
  });
}

// "Not the same station": the suggestion is not offered again for this
// participant (p.notSame); undoable like any edit.
export function markNotSame(store, ctx, participantId, otherId) {
  return runOp(store, { ...ctx, label: 'undo.notSame' }, w => w.update('participants', participantId, p => (
    (p.notSame || []).includes(otherId) ? null : { ...p, notSame: [...(p.notSame || []), otherId] })));
}

// ---------- correction: moving notes ----------

// Move notes to another participant and/or round. Ids, times, the
// recorded order and the response/task items stay (their station and
// round follow the note). A note keeps its contribution only if that
// still matches the new participant and round. An operator comment moves
// between rounds only: it never gets a station, and a note never loses one.
export function moveNotes(store, ctx, ids, { participantId = null, roundId = null }) {
  return runOp(store, { ...ctx, label: ids.length > 1 ? 'undo.moveNotes' : 'undo.moveNote' }, async w => {
    const contributions = await w.all('contributions');
    const out = [];
    for (const id of ids) {
      const n = await w.get('notes', id);
      if (!n) continue;
      const next = { ...n, participantId: isCommentNote(n) ? null : participantId || n.participantId, roundId: roundId || n.roundId };
      if (next.participantId === n.participantId && next.roundId === n.roundId) continue;
      const c = n.contributionId && contributions.find(x => x.id === n.contributionId);
      if (!c || c.participantId !== next.participantId || c.roundId !== next.roundId) next.contributionId = null;
      out.push(w.put('notes', next, n));
    }
    return out;
  });
}

// ---------- drafts ----------

// The unfinished text of one editor (key: 'new:<participantId>' for a new
// note, 'note:<id>' / 'item:<id>' for an edit), with its selection. Not
// undoable and not revised: a draft is not a saved record.
export function writeDraft(store, ctx, key, draft) {
  return runOp(store, { ...ctx, label: null }, async w => {
    const id = `${ctx.sessionId}|${key}`;
    const prev = await w.get('drafts', id);
    if (!draft || (!draft.text && !draft.keep)) {
      if (prev) w.raw.del('drafts', id);
      return null;
    }
    return w.put('drafts', { id, eventId: ctx.sessionId, key, text: draft.text, selStart: draft.selStart ?? null, selEnd: draft.selEnd ?? null, base: draft.base ?? null }, prev, { revise: false });
  });
}

// ---------- backup import ----------

// Import a checked backup (backup.js checkBackup) in one transaction:
// planned against what is stored at that moment, nothing overwritten
// (planImport). Resolves to the report.
export function importBackup(store, data, { copySuffix } = {}) {
  return store.atomic(ALL_STORES, async api => {
    const existing = {};
    for (const s of BACKUP_STORES) existing[s] = new Map((await api.getAll(s)).map(r => [r.id, r]));
    const { puts, report } = planImport(data, existing, newId, copySuffix);
    for (const p of puts) api.put(p.store, p.value);
    return report;
  });
}

// Everything stored (for a backup), read in one transaction.
export function readAll(store) {
  return store.atomic(ALL_STORES, async api => {
    const out = {};
    for (const s of BACKUP_STORES) out[s] = await api.getAll(s);
    return out;
  });
}

// When a backup download of a session was last started (Notfunk-like
// chip): a `meta` record `backup:<session id>`, so it never changes the
// session (or its undo history). Not proof the file was kept.
export const backupKey = sessionId => `backup:${sessionId}`;
export function markBackup(store, sessionIds, at = nowIso()) {
  return store.atomic(['meta'], async api => {
    for (const id of sessionIds) api.put('meta', { id: backupKey(id), at });
    return at;
  });
}

// ---------- permanent erasure (explicit, not undoable) ----------

// A session and everything it owns, including its revisions, drafts, undo
// history and lease, and the undo history of each other session that holds
// a copy of its records (a follow-up carried forward or closed there).
// Profiles and series stay.
export function eraseSession(store, ctx, sessionId) {
  return runOp(store, { ...ctx, sessionId, label: null }, async w => {
    const api = w.raw;
    const gone = new Set([recKey('sessions', sessionId)]);
    for (const s of SESSION_STORES) {
      for (const r of await api.getByEvent(s, sessionId)) { gone.add(recKey(s, r.id)); api.del(s, r.id); }
    }
    api.del('sessions', sessionId);
    await clearUndoHolding(api, e => gone.has(recKey(e.store, e.id)));
    api.del('meta', leaseKey(sessionId));
    return true;
  });
}

// A participant of a session and what was recorded about it: its notes
// (with their responses and tasks), speaking turns, events, the revisions
// of all of these and the drafts of its editors. The session's undo
// history is cleared (its steps may hold copies of the erased records).
export function eraseParticipant(store, ctx, participantId) {
  return runOp(store, { ...ctx, label: null }, async w => {
    const api = w.raw;
    const sid = ctx.sessionId;
    const gone = new Set([participantId]);
    const notes = (await api.getByEvent('notes', sid)).filter(n => n.participantId === participantId);
    for (const n of notes) { gone.add(n.id); api.del('notes', n.id); }
    const noteIds = new Set(notes.map(n => n.id));
    for (const i of await api.getByEvent('items', sid)) if (noteIds.has(i.noteId)) { gone.add(i.id); api.del('items', i.id); }
    for (const c of await api.getByEvent('contributions', sid)) if (c.participantId === participantId) { gone.add(c.id); api.del('contributions', c.id); }
    for (const e of await api.getByEvent('events', sid)) {
      if (e.participantId === participantId || (e.type === 'ncs' && (e.from === participantId || e.to === participantId))) { gone.add(e.id); api.del('events', e.id); }
    }
    for (const r of await api.getByEvent('revisions', sid)) if (gone.has(r.recordId)) api.del('revisions', r.id);
    for (const d of await api.getByEvent('drafts', sid)) {
      const ref = String(d.key || '').split(':')[1];
      if (gone.has(ref)) api.del('drafts', d.id);
    }
    for (const u of await api.getByEvent('undo', sid)) api.del('undo', u.id);
    api.del('participants', participantId);
    const s = await api.get('sessions', sid);
    if (s && s.ncsId === participantId) api.put('sessions', { ...s, ncsId: null, updated: laterIso(s.updated) });
    return true;
  });
}

// A station profile; participants that linked to it keep their own copy.
// The undo histories that hold a copy are emptied: a step with the profile
// (an earlier name), with a station image that carries the link (a redo
// would restore a link to nothing, which a backup check refuses), or with
// a station unlinked here (its stamp changes, so the step would refuse).
export function eraseProfile(store, profileId) {
  return store.atomic(ALL_STORES, async api => {
    const gone = new Set([recKey('profiles', profileId)]);
    for (const p of await api.getAll('participants')) {
      if (p.profileId !== profileId) continue;
      gone.add(recKey('participants', p.id));
      api.put('participants', { ...p, profileId: null, updated: laterIso(p.updated) });
    }
    for (const r of await api.getAll('revisions')) if (r.recordId === profileId) api.del('revisions', r.id);
    api.del('profiles', profileId);
    await clearUndoHolding(api, e => gone.has(recKey(e.store, e.id)) || (e.value && e.value.profileId === profileId));
    return true;
  });
}

// Every Netlog record on this device, then Netlog's settings except the
// Wavelog address (settings.js); the settings only after the records are
// gone, so a failed erase removes nothing.
export async function eraseAll(store) {
  await store.atomic(ALL_STORES, async api => {
    for (const s of ALL_STORES) for (const r of await api.getAll(s)) api.del(s, r[NETLOG_STORES[s].keyPath]);
    return true;
  });
  eraseSettings();
  return true;
}
