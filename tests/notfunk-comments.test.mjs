// Operator comments in the Notfunk-Meldebuch (issue #352): records of the
// messages store with `kind: 'comment'` and no number. They take no number,
// leave no gap, are merged by id, make a backup version 2, and are rows of
// the printed book and (on request) of the CSV. On the real shared storage
// layer (Node: its localStorage fallback; the IndexedDB path is covered by
// tests/e2e/notfunk.spec.mjs).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openToolStorage, ConflictError } from '../tools/shared/js/storage.js';
import { groupParts, partFileName } from '../tools/shared/js/backup-parts.js';
import { NOTFUNK_STORES } from '../tools/notfunk/js/db.js';
import {
  newMessage, messageFields, newComment, editComment, validateComment, commentFields, splitEntries, softDelete, restoreDeleted,
  liveComments, withComments, matchesComment, entryLabel, filterMessages,
} from '../tools/notfunk/js/model.js';
import { formatNumber, counterKey, numberGaps, nextSeq } from '../tools/notfunk/js/numbering.js';
import { saveNewMessage, saveNewComment, updateMessage, patchOperation, editBaseOf, applyBackup } from '../tools/notfunk/js/ops.js';
import { toBackup, toBackupTexts, parseBackup, combineBackupParts, mergeBackup, toGeschaeftsbuchCSV, backupVersion, BACKUP_VERSION } from '../tools/notfunk/js/export.js';
import { formToComment, commentToForm, formIsBlank, isTyped, emptyForm, setDirection, upgradeForm } from '../tools/notfunk/js/form.js';
import { bookSummary } from '../tools/notfunk/js/form.js';
import { bookSheet } from '../tools/notfunk/js/print.js';
import { bookPdf } from '../tools/notfunk/js/bookpdf.js';
import { latin1, pdfTexts } from './pdf-text.mjs';

class MemoryStorage {
  #m = new Map();
  get length() { return this.#m.size; }
  key(i) { return [...this.#m.keys()][i] ?? null; }
  getItem(k) { return this.#m.has(k) ? this.#m.get(k) : null; }
  setItem(k, v) { this.#m.set(k, String(v)); }
  removeItem(k) { this.#m.delete(k); }
}

let store;
beforeEach(async () => {
  globalThis.localStorage = new MemoryStorage();
  store = await openToolStorage({ name: 'test', version: 1, lsPrefix: 'test:', stores: NOTFUNK_STORES, upgrade() {} });
});

const T0 = '2026-10-05T12:07:00.000Z';
const T1 = '2026-10-05T12:30:00.000Z';
const T2 = '2026-10-05T13:00:00.000Z';
const OP = { id: 'op1', name: 'Übung', prefix: 'W1', operator: 'OE1EBG', created: T0, updated: T0 };
const fields = (extra = {}) => messageFields({
  direction: 'in', ts: T0, channel: 'funk', radio: { freq: '145.500' }, peer: 'OE1ABC',
  from: { name: 'Lichtinsel 3' }, to: { name: 'Stab' }, subject: 'Wasser', text: 'Kein Wasser.', ...extra,
});
const META = { operator: 'OE1EBG', stationCall: 'OE1XKS', now: T0 };
const putOp = (op = OP) => store.tx([{ store: 'operations', put: op }]);
let n = 0;
const saveMsg = (extra = {}) => saveNewMessage(store, { op: OP, fields: fields(extra), messageId: `m${++n}`, meta: META });
const saveComment = (text, extra = {}) => saveNewComment(store, { op: OP, fields: { ts: T1, text, category: '', ...extra }, commentId: `c${++n}`, meta: { operator: 'OE1EBG', now: T1 } });
const mkMsg = seq => newMessage(fields(), { prefix: 'W1', seq, number: formatNumber('W1', seq) }, { id: `b${seq}`, opId: 'op1', ...META });
const mkComment = (id, text, extra = {}) => ({ ...newComment({ ts: T1, text, category: 'Technik' }, { id, opId: 'op1', operator: 'OE1EBG', now: T1 }), ...extra });
const backupOf = (messages, extra = {}) => ({
  format: 'oe1ebg-notfunk-backup', version: 1, exported: T0, operation: OP, messages, revisions: [],
  counters: [{ id: counterKey('op1', 'W1'), eventId: 'op1', prefix: 'W1', last: Math.max(0, ...messages.filter(m => m.seq).map(m => m.seq)) }], ...extra,
});

// ---------------------------------------------------------------- model

test('a comment: time, text and/or category, the operator; no number, status or prefix', () => {
  const c = newComment({ ts: T1, text: '  Notstrom läuft\r\n ', category: 'Technik' }, { id: 'c1', opId: 'op1', operator: 'oe1ebg', now: T1 });
  assert.deepEqual(c, { id: 'c1', eventId: 'op1', kind: 'comment', ts: T1, text: 'Notstrom läuft', category: 'Technik', operator: 'OE1EBG', created: T1, updated: T1, deleted: null });
  // a category alone is a comment; nothing is not
  assert.deepEqual(validateComment(commentFields({ ts: T1, text: '', category: 'Unterbrechung' })), []);
  assert.match(validateComment(commentFields({ ts: T1, text: ' ', category: '' })).join(), /Kommentartext oder Kategorie fehlt/);
  assert.throws(() => newComment({ ts: T1, text: '' }, { id: 'c2', opId: 'op1', operator: '', now: T1 }), /fehlt/);
  // an unknown category is none
  assert.equal(commentFields({ ts: T1, text: 'x', category: 'Kaffee' }).category, '');
  assert.equal(entryLabel(c), 'Kommentar 2026-10-05 14:30');
});

test('an edit of a comment keeps the version before it', () => {
  const c = mkComment('c1', 'Pause');
  const { next, revision } = editComment(c, { text: 'Pause bis 15:00' }, { revisionId: 'r1', operator: 'oe3xyz', now: T2 });
  assert.equal(next.text, 'Pause bis 15:00');
  assert.equal(next.kind, 'comment');
  assert.equal(next.editedBy, 'OE3XYZ');
  assert.deepEqual(revision, { id: 'r1', eventId: 'op1', messageId: 'c1', at: T2, by: 'OE3XYZ', old: c });
  assert.throws(() => editComment(c, { text: '', category: '' }, { revisionId: 'r2', operator: '', now: T2 }), /fehlt/);
});

test('splitEntries separates the comments; the book order puts a comment at its time, in the order of entry', () => {
  const m1 = { ...mkMsg(1), ts: T0 }, m2 = { ...mkMsg(2), ts: T1 }, m3 = { ...mkMsg(3), ts: T2 };
  const c = mkComment('c1', 'Pause'), gone = mkComment('c2', 'weg', { deleted: T2 });
  const { msgs, comments } = splitEntries([m1, c, m2, gone, m3]);
  assert.deepEqual(msgs.map(m => m.id), ['b1', 'b2', 'b3']);
  assert.deepEqual(comments.map(x => x.id), ['c1', 'c2']);
  assert.deepEqual(withComments([m1, m2, m3], liveComments(comments)).map(x => x.id), ['b1', 'b2', 'c1', 'b3']);
  // the same minute: the order of entry; a message without created first
  const later = { ...mkMsg(4), ts: T1, created: '2026-10-05T12:31:00.000Z' }, old = { ...mkMsg(5), ts: T1, created: undefined };
  assert.deepEqual(withComments([old, later], [c]).map(x => x.id), ['b5', 'c1', 'b4']);
  assert.ok(matchesComment(c, 'pause') && matchesComment(c, 'kommentar') && matchesComment(c, 'technik') && matchesComment(c, 'oe1ebg'));
  assert.ok(!matchesComment(c, 'wasser'));
});

test('the comment form: time and text, errors at the field; blank without text and category', () => {
  const now = T2;
  const f = { ...emptyForm(OP), kind: 'comment', commentText: ' Betrieb aufgenommen ', category: '' };
  const r = formToComment(f, { now });
  assert.deepEqual(r.fields, { ts: now, text: 'Betrieb aufgenommen', category: '' });
  assert.deepEqual(r.errors, []);
  assert.match(formToComment({ ...f, commentText: '' }, { now }).fieldErrors.ctext, /fehlt/);
  assert.match(formToComment({ ...f, time: '25:00' }, { now }).fieldErrors.time, /HH:MM/);
  // an edit keeps the stored time while the fields show it
  const c = mkComment('c1', 'Pause');
  assert.equal(formToComment(commentToForm(c), { now }).fields.ts, T1);
  assert.ok(formIsBlank({ ...emptyForm(OP), kind: 'comment' }, OP));
  assert.ok(!formIsBlank({ ...emptyForm(OP), kind: 'comment', category: 'Technik' }, OP));
  // a draft from before comments is a message
  assert.equal(upgradeForm({ text: 'x' }).kind, 'message');
  assert.deepEqual(editBaseOf(c).fields, { ts: T1, text: 'Pause', category: 'Technik' });
});

test('the own post that Ausgang puts into Von is not typed input', () => {
  const op = { ...OP, home: 'Stab' };
  const out = setDirection(emptyForm(op), 'out', op);
  assert.equal(out.from, 'Stab');
  assert.ok(!isTyped(out, 'from', op));
  // Esc still asks on it (notfunk-form, "Outgoing form with only the own post")
  assert.ok(!formIsBlank(out, op));
  assert.ok(isTyped({ ...out, from: 'Lichtinsel 3' }, 'from', op));
  // Eingang: the own post is the default of An, not of Von
  const inn = emptyForm(op);
  assert.ok(!isTyped(inn, 'to', op) && formIsBlank(inn, op));
  assert.ok(isTyped({ ...inn, from: 'Stab' }, 'from', op));
  assert.ok(isTyped({ ...out, to: 'Stab' }, 'to', op));
});

// ---------------------------------------------------------------- numbering

test('comments between messages take no number and leave no gap; the next number stays', async () => {
  await putOp();
  const a = await saveMsg();
  const before = nextSeq(await store.get('counters', counterKey('op1', 'W1')), await store.getByEvent('messages', 'op1'), 'W1');
  await saveComment('Pause');
  await saveComment('', { category: 'Unterbrechung' });
  const all = await store.getByEvent('messages', 'op1');
  assert.equal(nextSeq(await store.get('counters', counterKey('op1', 'W1')), all, 'W1'), before);
  const b = await saveMsg();
  assert.deepEqual([a.number, b.number], ['W1-001', 'W1-002']);
  const { msgs, comments } = splitEntries(await store.getByEvent('messages', 'op1'));
  assert.equal(comments.length, 2);
  assert.deepEqual(numberGaps(msgs), []);
  const sum = bookSummary(msgs);
  assert.equal(sum.total, 2);
  assert.deepEqual(sum.range, ['W1-001 bis W1-002']);
  // the filters of the book and the map get messages only
  assert.deepEqual(filterMessages(msgs).map(m => m.number), ['W1-001', 'W1-002']);
});

test('a retried comment save stores one record; a changed header is a conflict', async () => {
  await putOp();
  const args = { op: OP, fields: { ts: T1, text: 'Notstrom läuft', category: '' }, commentId: 'c-retry', meta: { operator: 'OE1EBG', now: T1 } };
  const first = await saveNewComment(store, args);
  const again = await saveNewComment(store, args);
  assert.deepEqual(again, first);
  assert.equal((await store.getByEvent('messages', 'op1')).length, 1);
  await store.tx([{ store: 'operations', put: { ...OP, operator: 'OE3XYZ', updated: T2 } }]);
  await assert.rejects(saveNewComment(store, { ...args, commentId: 'c-new' }), ConflictError);
  assert.equal((await store.getByEvent('messages', 'op1')).length, 1);
});

test('edit, delete and restore of a comment are compare-and-set with a version', async () => {
  await putOp();
  const c = await saveComment('Pause');
  const edited = await updateMessage(store, c, cur => editComment(cur, { text: 'Pause bis 15:00' }, { revisionId: 'r1', operator: 'OE1EBG', now: T2 }));
  assert.equal((await store.getByEvent('revisions', 'op1'))[0].old.text, 'Pause');
  await assert.rejects(updateMessage(store, c, cur => ({ next: softDelete(cur, { operator: 'X', now: T2 }) })), ConflictError);
  const gone = await updateMessage(store, edited, cur => ({ next: softDelete(cur, { operator: 'X', now: T2 }) }));
  assert.ok(gone.deleted);
  const back = await updateMessage(store, gone, cur => ({ next: restoreDeleted(cur, { now: T2 }) }));
  assert.equal(back.deleted, null);
  assert.equal(back.text, 'Pause bis 15:00');
});

test('the station code can change while the operation has comments only', async () => {
  await putOp();
  await saveComment('Betrieb aufgenommen');
  assert.equal((await patchOperation(store, 'op1', { prefix: 'W2' }, T1)).prefix, 'W2');
  await saveNewMessage(store, { op: { ...OP, prefix: 'W2', updated: (await store.get('operations', 'op1')).updated }, fields: fields(), messageId: 'mx', meta: META });
  assert.equal((await patchOperation(store, 'op1', { prefix: 'W3' }, T2)).prefix, 'W2');
});

// ---------------------------------------------------------------- backup

test('a backup without comments stays version 1 and as before; with one it is version 2', () => {
  const data = { operation: OP, messages: [mkMsg(1)], revisions: [], counters: [] };
  const plain = JSON.parse(toBackup(data, T0));
  assert.equal(plain.version, 1);
  assert.deepEqual(Object.keys(plain), ['format', 'version', 'exported', 'operation', 'messages', 'revisions', 'counters']);
  assert.equal(JSON.parse(toBackupTexts(data, T0, 's')[0]).version, 1);
  const withC = { ...data, messages: [mkMsg(1), mkComment('c1', 'Pause')] };
  assert.equal(JSON.parse(toBackupTexts(withC, T0, 's')[0]).version, 2);
  assert.equal(backupVersion(withC.messages), 2);
  assert.equal(BACKUP_VERSION, 2);
  // read back: the comment is there; a newer format than this one is refused
  assert.deepEqual(parseBackup(toBackup(withC, T0)).messages.map(m => m.id), ['b1', 'c1']);
  assert.throws(() => parseBackup(JSON.stringify({ ...backupOf([mkMsg(1)]), version: 3 })), /neueren Version/);
});

test('every part of a set with a comment is version 2; the set restores the comment', () => {
  const messages = [...Array.from({ length: 6 }, (_, i) => mkMsg(i + 1)), mkComment('c1', 'Pause')];
  const data = { operation: OP, messages, revisions: [{ id: 'r1', eventId: 'op1', messageId: 'c1', at: T2, by: 'X', old: mkComment('c1', 'vorher') }], counters: [{ id: counterKey('op1', 'W1'), eventId: 'op1', prefix: 'W1', last: 6 }] };
  // small limits: the same split as for a backup beyond 50 MB
  const texts = toBackupTexts(data, T0, 'set-c', { maxRecords: 3 });
  assert.ok(texts.length >= 3);
  const parts = texts.map(t => JSON.parse(t));
  assert.deepEqual([...new Set(parts.map(p => p.version))], [2], 'no part of the set is version 1');
  assert.ok(parts.some(p => !p.messages.some(m => m.kind === 'comment')), 'also a part without a comment');
  const g = groupParts(parts.map((data, i) => ({ name: partFileName('x', i + 1, parts.length), data })));
  const back = combineBackupParts(g.sets[0].files.map(f => f.data));
  assert.deepEqual(back.dropped, []);
  const r = mergeBackup(back, { operation: null, messages: [], revisions: [], counters: [] });
  assert.equal(r.added, 6);
  assert.equal(r.commentsAdded, 1);
  assert.equal(r.ops.filter(o => o.store === 'revisions').length, 1);
  assert.deepEqual(r.ops.filter(o => o.store === 'counters').map(o => o.put.last), [6]);
});

test('a version 1 file with comments (from an older version) is read; a bad comment refuses or is left out', () => {
  const d = parseBackup(JSON.stringify(backupOf([mkMsg(1), mkComment('c1', 'Pause'), mkComment('c2', 'zwei')])));
  assert.deepEqual(d.messages.map(m => m.id), ['b1', 'c1', 'c2']);
  assert.deepEqual(d.dropped, []);
  // a comment with a number, of another operation, or with an id twice: the file is refused
  assert.throws(() => parseBackup(JSON.stringify(backupOf([mkMsg(1), mkComment('c1', 'x', { prefix: 'W1', seq: 2, number: 'W1-002' })]))), /Kommentar mit Nummer/);
  assert.throws(() => parseBackup(JSON.stringify(backupOf([mkComment('c1', 'x', { eventId: 'op2' })]))), /anderen Einsatz/);
  assert.throws(() => parseBackup(JSON.stringify(backupOf([mkMsg(1), mkComment('b1', 'x')]))), /ID doppelt/);
  // a damaged comment is left out and listed; the rest stays
  const soft = parseBackup(JSON.stringify(backupOf([mkMsg(1), mkComment('c1', 'x', { category: 'Kaffee' }), mkComment('c2', '', { category: '' }), mkComment('c3', 'ok')])));
  assert.deepEqual(soft.messages.map(m => m.id), ['b1', 'c3']);
  assert.deepEqual(soft.dropped.map(x => x.why), ['ungültige Kategorie', 'Kommentartext oder Kategorie fehlt']);
  assert.match(soft.dropped[0].what, /^Kommentar 2026-10-05 14:30$/);
});

test('merge: two or more comments are added, never "Nummer doppelt"; the newer version wins; counters stay', () => {
  const stored = [mkMsg(1), mkComment('c1', 'alt')];
  const backup = parseBackup(JSON.stringify(backupOf([mkMsg(1), mkMsg(2), mkComment('c1', 'neu', { updated: T2 }), mkComment('c2', 'zwei'), mkComment('c3', 'drei')])));
  const existing = { operation: OP, messages: stored, revisions: [], counters: [{ id: counterKey('op1', 'W1'), eventId: 'op1', prefix: 'W1', last: 1 }] };
  const r = mergeBackup(backup, existing);
  assert.deepEqual(r.conflicts, []);
  assert.equal(r.added, 1);
  assert.equal(r.commentsAdded, 2);
  assert.equal(r.commentsUpdated, 1);
  assert.equal(r.ops.find(o => o.put.id === 'c1').put.text, 'neu');
  assert.deepEqual(r.ops.filter(o => o.store === 'counters').map(o => [o.put.prefix, o.put.last]), [['W1', 2]]);
  // an older version of a stored comment does not undo it
  const older = mergeBackup(parseBackup(JSON.stringify(backupOf([mkComment('c1', 'ganz alt', { updated: T0 })]))), { ...existing, messages: [mkComment('c1', 'neu', { updated: T2 })] });
  assert.equal(older.commentsUpdated, 0);
  assert.ok(!older.ops.some(o => o.put.id === 'c1'));
});

test('merge: a comment id of another operation or of a message is a clash; its revisions are kept', () => {
  const backup = parseBackup(JSON.stringify(backupOf([mkComment('c1', 'eins'), mkComment('c2', 'zwei')], {
    revisions: [{ id: 'r1', eventId: 'op1', messageId: 'c2', at: T2, by: 'X', old: mkComment('c2', 'vorher') }],
  })));
  const r = mergeBackup(backup, {
    operation: OP, messages: [], revisions: [], counters: [],
    allMessages: [{ ...mkComment('c1', 'fremd'), eventId: 'op9' }],
  });
  assert.deepEqual(r.conflicts, ['Kommentar 2026-10-05 14:30']);
  assert.equal(r.commentsAdded, 1);
  assert.deepEqual(r.ops.filter(o => o.store === 'revisions').map(o => o.put.id), ['r1']);
  const clash = mergeBackup(parseBackup(JSON.stringify(backupOf([mkComment('b1', 'x')]))), { operation: OP, messages: [mkMsg(1)], revisions: [], counters: [] });
  assert.equal(clash.commentsAdded, 0);
  assert.equal(clash.conflicts.length, 1);
});

test('restore in one transaction: comments and messages, numbering goes on after them', async () => {
  await putOp();
  const b = parseBackup(toBackup({ operation: OP, messages: [mkMsg(1), mkComment('c1', 'Pause'), mkComment('c2', 'weiter')], revisions: [], counters: [{ id: counterKey('op1', 'W1'), eventId: 'op1', prefix: 'W1', last: 1 }] }, T0));
  const r = await applyBackup(store, b);
  assert.equal(r.commentsAdded, 2);
  const next = await saveMsg();
  assert.equal(next.number, 'W1-002');
  assert.deepEqual(numberGaps(splitEntries(await store.getByEvent('messages', 'op1')).msgs), []);
});

// ---------------------------------------------------------------- CSV and print

test('the CSV has comments only on request, at their time, "Kommentar" in "Art"', () => {
  const m1 = { ...mkMsg(1), ts: T0 }, m2 = { ...mkMsg(2), ts: T2 };
  const c = mkComment('c1', 'Notstrom läuft'), gone = mkComment('c2', 'weg', { deleted: T2 });
  const plain = toGeschaeftsbuchCSV([m1, m2], ';', undefined, OP);
  assert.equal(toGeschaeftsbuchCSV([m1, m2], ';', undefined, OP, { comments: [] }), plain);
  assert.ok(!plain.includes('Notstrom'));
  const rows = toGeschaeftsbuchCSV([m1, m2], ';', undefined, OP, { comments: [c, gone] }).replace(/^\ufeff/, '').trim().split('\r\n').map(l => l.split(';'));
  const head = rows[0];
  assert.equal(rows.length, 4);
  const row = rows[2];
  assert.equal(row.length, head.length);
  const col = k => row[head.indexOf(k)];
  assert.equal(rows[1][0], 'W1-001');
  assert.equal(col('Notfunk-Nr.'), '');
  assert.equal(col('Art'), 'Kommentar');
  assert.equal(col('Betreff'), 'Technik');
  assert.equal(col('Inhalt'), 'Notstrom läuft');
  assert.equal(col('Aufgenommen von'), 'OE1EBG');
  assert.equal(col('Datum'), '2026-10-05');
  assert.equal(col('Uhrzeit'), '14:30:00+02:00');
  assert.equal(col('Übung'), 'nein');
  assert.equal(rows[3][0], 'W1-002');
});

test('the printed book has a comment as a band within the chosen range only', () => {
  const m1 = { ...mkMsg(1), ts: T0 }, m2 = { ...mkMsg(2), ts: T2 };
  const inside = mkComment('c1', 'Notstrom läuft'), outside = mkComment('c2', 'Pause', { ts: '2026-10-05T15:00:00.000Z' });
  const all = bookSheet([m1, m2], OP, { now: T2, comments: [inside, outside] });
  assert.deepEqual(all.rows.map(r => r.comment ? r.text : r.number), ['W1-001', 'Notstrom läuft', 'W1-002', 'Pause']);
  // the range is that of the messages
  assert.match(all.range, /2026-10-05 14:07 bis 2026-10-05 15:00/);
  const part = bookSheet([m1, m2], OP, { now: T2, toIso: T2, comments: [inside, outside] });
  assert.deepEqual(part.rows.map(r => r.comment ? r.text : r.number), ['W1-001', 'Notstrom läuft', 'W1-002']);
  assert.deepEqual(part.rows[1], { comment: true, date: '2026-10-05', time: '14:30', category: 'Technik', text: 'Notstrom läuft', operator: 'OE1EBG' });
  const t = pdfTexts(latin1(bookPdf([m1, m2], OP, { now: T2, toIso: T2, comments: [inside, outside] })));
  assert.ok(t.includes('KOMMENTAR') && t.includes('Notstrom läuft') && t.includes('Op OE1EBG'));
  assert.ok(!t.includes('Pause'));
  // a very long comment continues on the next page, nothing lost
  const long = mkComment('c3', Array.from({ length: 3000 }, (_, i) => `Wort${i}`).join(' '));
  const many = pdfTexts(latin1(bookPdf([], OP, { now: T2, comments: [long] }))).join(' ');
  assert.match(many, /Wort2999 /);
  assert.match(many, /Fortsetzung/);
});
