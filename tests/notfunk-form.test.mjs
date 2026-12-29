// Emergency traffic log: entry form <-> message fields, and the printouts
// (tools/notfunk/js/form.js, print.js).
process.env.TZ = 'America/New_York'; // Austrian time must not depend on the device's zone
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyForm, setDirection, followHeader, restoreHeader, parseParty, partyText, formToFields, messageToForm, replyForm, forwardForm,
  nextStep, statusSteps, bookSummary, normDate, normTime, readDateTime, readClock, readBound, dateText, clockText, upgradeForm, formIsBlank, normalizeRef, refChoices,
} from '../tools/notfunk/js/form.js';
import { formSheet, blankFormSheet, bookSheet } from '../tools/notfunk/js/print.js';
import { newMessage, setStatus, softDelete, addAttempt, normFreq, fmtFreq } from '../tools/notfunk/js/model.js';
import { formatNumber } from '../tools/notfunk/js/numbering.js';

const NOW = '2026-10-07T12:53:00.000Z'; // 14:53 MESZ
const OP = { id: 'op1', name: 'Übung Blackout Wien', prefix: 'W1', call: 'OE1XKS', station: 'Einsatzleitstelle', home: 'Stab', freq: '145.500', via: '' };

function save(form, seq, now = NOW) {
  const { fields, errors } = formToFields(form, { now });
  assert.deepEqual(errors, []);
  return newMessage(fields, { prefix: 'W1', seq, number: formatNumber('W1', seq) }, { id: `m${seq}`, opId: 'op1', operator: 'oe1ebg', now });
}

const filled = {
  ...emptyForm(OP), from: 'Lichtinsel 12 Floridsdorf', subject: 'Aggregat ausgefallen',
  text: 'Aggregat seit 14:45 aus.\n40 Personen vor Ort.', priority: 'emergency', type: 'anforderung',
};

test('Ort: an unresolved Ort is kept as text; a resolved one keeps its snapshot, no extra text', () => {
  const base = { ...emptyForm(OP), from: 'FF', to: 'Stab', subject: 'Lage', text: 'Lage.' };
  const text = save({ ...base, location: null, locationText: '  Hinterhof beim Gemeindebau  ' }, 1);
  assert.equal(text.location, null);
  assert.equal(text.locationText, 'Hinterhof beim Gemeindebau');
  assert.equal(messageToForm(text).locationText, 'Hinterhof beim Gemeindebau');
  assert.equal(formSheet(text, OP, { now: NOW }).location, 'Hinterhof beim Gemeindebau', 'printed');
  const loc = { type: 'place', label: 'Donauturm', lat: 48.24, lon: 16.41, input: 'Donauturm', confidence: 'exact', maidenhead: 'JN88EF' };
  const resolved = save({ ...base, location: loc, locationText: 'Donauturm' }, 2);
  assert.deepEqual(resolved.location, loc);
  assert.equal(resolved.locationText, '', 'the text is in the snapshot');
  assert.equal(messageToForm(resolved).locationText, 'Donauturm');
  // a message from before (no locationText) reads as before
  const { locationText: _t, ...old } = resolved;
  assert.equal(messageToForm(old).locationText, 'Donauturm');
});

test('empty form: operation defaults, own post receives', () => {
  const f = emptyForm(OP);
  assert.equal(f.direction, 'in');
  assert.equal(f.to, 'Stab');
  assert.equal(f.freq, '145.500');
  assert.equal(f.channel, 'funk');
});

test('direction switch moves the untouched own post', () => {
  const out = setDirection(emptyForm(OP), 'out', OP);
  assert.equal(out.from, 'Stab');
  assert.equal(out.to, '');
  assert.equal(setDirection(out, 'in', OP).to, 'Stab');
  // typed values stay where they are
  const typed = setDirection({ ...emptyForm(OP), from: 'LI 3' }, 'out', OP);
  assert.equal(typed.from, 'LI 3');
  assert.equal(typed.to, 'Stab');
});

test('parties: callsign, name / call, plain name', () => {
  assert.deepEqual(parseParty('oe1abc'), { name: '', call: 'OE1ABC', contact: '' });
  assert.deepEqual(parseParty('Stab S4 / oe1abc'), { name: 'Stab S4', call: 'OE1ABC', contact: '' });
  assert.deepEqual(parseParty('Lichtinsel 12'), { name: 'Lichtinsel 12', call: '', contact: '' });
  assert.deepEqual(parseParty('S4 / Versorgung'), { name: 'S4 / Versorgung', call: '', contact: '' });
  assert.equal(partyText({ name: 'Stab S4', call: 'OE1ABC' }), 'Stab S4 / OE1ABC');
  assert.equal(partyText({ name: '', call: 'OE1ABC' }), 'OE1ABC');
});

test('time: date and time in Austrian local time; empty = now, no date = today', () => {
  assert.equal(readDateTime('', '', NOW), NOW);
  assert.equal(readDateTime('', '14:05', NOW), '2026-10-07T12:05:00.000Z');
  assert.equal(readDateTime('2026-10-06', '23:30', NOW), '2026-10-06T21:30:00.000Z');
  assert.equal(readDateTime('2026-01-06', '23:30', NOW), '2026-01-06T22:30:00.000Z', 'winter time');
  assert.equal(readDateTime('2026-10-06', '', NOW), null, 'date without time');
  assert.equal(readDateTime('2026-03-29', '02:30', NOW), null, 'skipped when the clocks go forward');
  assert.equal(readDateTime('', '25:00', NOW), null);
  const { errors, fieldErrors } = formToFields({ ...filled, date: '2026-10-07', time: '' }, { now: NOW });
  assert.deepEqual(errors, ['Uhrzeit fehlt']);
  assert.deepEqual(Object.keys(fieldErrors), ['time']);
  assert.deepEqual(formToFields({ ...filled, date: '2026-03-29', time: '02:30' }, { now: NOW }).fieldErrors,
    { time: 'Diese Uhrzeit gibt es nicht: bei der Zeitumstellung springt die Uhr von 02:00 auf 03:00. Bitte 03:00 oder später (oder 01:59 oder früher) eintragen' });
  assert.deepEqual(formToFields({ ...filled, date: '2026-02-30', time: '10:00' }, { now: NOW }).fieldErrors,
    { time: 'Datum gibt es nicht. Bitte als JJJJ-MM-TT eintragen, zum Beispiel 2026-10-08' });
});

test('dates and times are typed in one fixed format: YYYY-MM-DD, 24-hour HH:MM', () => {
  assert.deepEqual(['14:05', '9:05', '14.05', '1405', '905', ''].map(normTime), ['14:05', '09:05', '14:05', '14:05', '09:05', '']);
  assert.deepEqual(['2:30 PM', '24:00', '14:60', '14'].map(normTime), [null, null, null, null]);
  assert.deepEqual(['2026-10-08', '20261008', ''].map(normDate), ['2026-10-08', '2026-10-08', '']);
  assert.deepEqual(['10/08/2026', '08.10.2026', '2026/10/08'].map(normDate), [null, null, null], 'no US order, no slashes');
  assert.equal(readDateTime('20261006', '2330', NOW), '2026-10-06T21:30:00.000Z');
  assert.equal(formToFields({ ...filled, date: '10/07/2026', time: '14:05' }, { now: NOW }).fieldErrors.time, 'Datum als JJJJ-MM-TT, zum Beispiel 2026-10-08');
  assert.equal(formToFields({ ...filled, date: '', time: '2:05 PM' }, { now: NOW }).fieldErrors.time, 'Uhrzeit als HH:MM, zum Beispiel 14:05');
});

test('time: the hour that repeats when the clocks go back is resolved without a choice', () => {
  const night = '2026-10-25T02:10:00.000Z'; // 03:10 MEZ, after the change: not in the hour any more
  assert.equal(readDateTime('2026-10-25', '02:30', night), '2026-10-25T00:30:00.000Z', 'now is outside the hour: the first run');
  const m = save({ ...filled, date: '2026-10-25', time: '02:30' }, 1, night);
  assert.equal(m.ts, '2026-10-25T00:30:00.000Z');
  const f = messageToForm(m);
  assert.ok(!('zone' in f), 'the form has no zone field');
  assert.deepEqual([f.date, f.time], ['2026-10-25', '02:30']);
  assert.equal(formToFields(f, { now: night, editing: true }).fields.ts, '2026-10-25T00:30:00.000Z', 'an edit keeps the stored instant');
  const second = save({ ...filled, date: '2026-10-25', time: '02:30' }, 2, '2026-10-25T01:10:00.000Z'); // typed at 02:10 MEZ
  assert.equal(second.ts, '2026-10-25T01:30:00.000Z', 'now is in the hour: the nearer run');
  const s = formSheet(m, OP, { now: night });
  assert.deepEqual([s.date, s.time], ['2026-10-25', '02:30'], 'no zone on the printout');
  // a draft from before (zone choice) restores; the stray field is dropped
  assert.ok(!('zone' in upgradeForm({ ...filled, date: '2026-10-25', time: '02:30', zone: 'MEZ' })));
});

test('time of day (Stichzeit, Aufgabezeit, handover): the last one before, also the day before', () => {
  assert.equal(readClock('14:40', NOW), '2026-10-07T12:40:00.000Z');
  assert.equal(readClock('14:56', NOW), '2026-10-07T12:56:00.000Z', 'a few minutes ahead (clock drift)');
  assert.equal(readClock('15:30', NOW), '2026-10-06T13:30:00.000Z', 'later today = yesterday');
  assert.equal(readClock('23:50', '2026-10-07T22:10:00.000Z'), '2026-10-07T21:50:00.000Z', '00:10 → 23:50 the day before');
  assert.equal(readClock('', NOW), null);
  assert.equal(readClock('x', NOW), null);
});

test('printed range: date alone = whole day, time alone = today', () => {
  assert.equal(readBound('', '', NOW), null);
  assert.equal(readBound('2026-10-06', '', NOW), '2026-10-05T22:00:00.000Z');
  assert.equal(readBound('2026-10-06', '', NOW, true), '2026-10-06T21:59:59.000Z');
  assert.equal(readBound('', '13:30', NOW), '2026-10-07T11:30:00.000Z');
});

test('drafts from before the split date/time fields are upgraded', () => {
  const f = upgradeForm({ ...filled, time: '2026-10-07 9:05', stichzeit: '2026-10-07 08:30', origFiled: '7:15' });
  assert.deepEqual([f.date, f.time, f.stichzeit, f.origFiled], ['2026-10-07', '09:05', '08:30', '07:15']);
  assert.equal(upgradeForm({ ...filled, date: '2026-10-07', time: '14:05' }).time, '14:05');
});

test('time prefill: with the date, so midnight and paper entries stay right', () => {
  assert.deepEqual([dateText(NOW), clockText(NOW)], ['2026-10-07', '14:53']);
  // begun 23:58, saved after midnight: the prefilled day is kept
  const begun = '2026-10-07T21:58:00.000Z';
  const { fields } = formToFields({ ...filled, date: dateText(begun), time: clockText(begun) }, { now: '2026-10-07T22:03:00.000Z' });
  assert.equal(fields.ts, '2026-10-07T21:58:00.000Z');
});

test('blank form: operation defaults and the time do not count', () => {
  assert.equal(formIsBlank(emptyForm(OP), OP), true);
  assert.equal(formIsBlank({ ...emptyForm(OP), date: '2026-10-07', time: '14:53' }, OP), true);
  assert.equal(formIsBlank({ ...emptyForm(OP), peer: 'OE1ABC' }, OP), false);
});

test('the header changed: untouched defaults follow, typed text stays', () => {
  const prev = { freq: '145.500', via: '', home: 'Stab' };
  const next = { freq: '438.950', via: 'OE1XUU', home: 'ELS' };
  const form = { ...emptyForm(prev), freq: '145,500' }; // the frequency as the field shows it
  assert.deepEqual(followHeader(form, prev, next), { freq: '438,950', via: 'OE1XUU', to: 'ELS' });
  assert.deepEqual(followHeader({ ...form, direction: 'out', from: 'Stab', to: '' }, prev, next), { freq: '438,950', via: 'OE1XUU', from: 'ELS' });
  // typed: stays; half-typed "145,5" is not the default 145,500
  assert.deepEqual(followHeader({ ...form, freq: '145,5', via: 'OE3XSA', to: 'FF Wien' }, prev, next), {});
  assert.deepEqual(followHeader({ ...form, freq: '' }, prev, { ...prev, freq: '438.950' }), {});
  // only what changed in the header; a default taken away goes
  assert.deepEqual(followHeader(form, prev, { ...prev, operator: 'OE3XYZ' }), {});
  assert.deepEqual(followHeader(form, prev, { ...prev, freq: '' }), { freq: '' });
});

// #299: a draft of a new message restored after the header changed
test('restored draft: defaults follow the header of now, typed values stay and are named', () => {
  const prev = { freq: '145.500', via: '', home: 'Stab' };
  const next = { freq: '438.950', via: '', home: 'S3' };
  const form = { ...emptyForm(prev), freq: '145,500', text: 'halb getippt' };
  assert.deepEqual(restoreHeader(form, prev, next), { follow: { freq: '438,950', to: 'S3' }, kept: {} });
  // typed: stays, named only where the header changed for that field
  const typed = { ...form, freq: '433,500', via: 'OE1XUU' };
  assert.deepEqual(restoreHeader(typed, prev, next), { follow: { to: 'S3' }, kept: { freq: '438,950' } });
  assert.deepEqual(restoreHeader(typed, prev, prev), { follow: {}, kept: {} });
  // typed the value of now (also as "438,95"), or emptied: nothing to check
  assert.deepEqual(restoreHeader({ ...form, freq: '438,95' }, prev, next).kept, {});
  assert.deepEqual(restoreHeader({ ...form, freq: '' }, prev, next).kept, {});
  // Ausgang: the own post is the sender
  const out = { ...form, direction: 'out', from: 'Stab', to: 'FF Wien' };
  assert.deepEqual(restoreHeader(out, prev, next), { follow: { freq: '438,950', from: 'S3' }, kept: {} });
});

test('restored draft of an older version (no header stored): nothing follows, every difference is named', () => {
  const next = { freq: '438.950', via: '', home: 'Stab' };
  const form = { ...emptyForm({ freq: '145.500', home: 'Stab' }), freq: '145,500', text: 'halb getippt' };
  assert.deepEqual(restoreHeader(form, undefined, next), { follow: {}, kept: { freq: '438,950' } });
  assert.deepEqual(restoreHeader({ ...form, freq: '438,950', to: 'FF Wien' }, undefined, next), { follow: {}, kept: { to: 'Stab' } });
  assert.deepEqual(restoreHeader({ ...form, freq: '438,95' }, undefined, next).kept, {});
});

test('warnings ask, they do not block: Funkstelle, time far off', () => {
  const ok = formToFields({ ...filled, peer: 'oe1abc', readBack: true }, { now: NOW });
  assert.deepEqual(ok.warnings, []);
  assert.equal(ok.fields.peer, 'OE1ABC');
  const w = formToFields({ ...filled, date: '2026-10-07', time: '11:00' }, { now: NOW });
  assert.deepEqual(w.errors, []);
  assert.deepEqual(w.warnings, ['Funkstelle fehlt', 'Zeit liegt 4 h zurück (Nachtrag?)']);
  assert.deepEqual(w.fieldWarnings, { peer: 'Funkstelle fehlt', time: 'Zeit liegt 4 h zurück (Nachtrag?)' }, 'each warning names its field');
  assert.deepEqual(formToFields({ ...filled, peer: 'X', readBack: true, time: '15:30' }, { now: NOW }).warnings, ['Zeit liegt in der Zukunft']);
  assert.deepEqual(formToFields({ ...filled, peer: 'X', readBack: false }, { now: NOW }).warnings, [], 'read-back is optional, never asked');
  // an edit keeps its old time without asking; no radio station by phone
  assert.deepEqual(formToFields({ ...filled, channel: 'telefon', readBack: true, date: '2026-10-07', time: '11:00' }, { now: NOW, editing: true }).warnings, []);
  // outgoing: read back at the transmission, not asked here
  assert.deepEqual(formToFields({ ...filled, direction: 'out', peer: 'X' }, { now: NOW }).warnings, []);
});

test('frequency: comma or point, one way to show it', () => {
  assert.equal(normFreq('145,5'), '145.500');
  assert.equal(normFreq('438.9375 MHz'), '438.9375');
  assert.equal(normFreq('145'), '145.000');
  assert.equal(normFreq('KW'), 'KW');
  assert.equal(fmtFreq('145.500'), '145,500');
  assert.equal(save({ ...filled, freq: '145,5' }, 1).radio.freq, '145.500');
});

test('Bezug: a number of this operation links, anything else stays text', () => {
  const a = save(filled, 3);
  const byNumber = new Map([[a.number, a]]);
  assert.equal(normalizeRef('w1-3'), 'W1-003');
  const linked = formToFields({ ...filled, ref: 'w1-3', refKind: 'korrektur' }, { now: NOW, byNumber }).fields;
  assert.deepEqual([linked.replyTo, linked.refNumber, linked.refKind], ['m3', 'W1-003', 'korrektur']);
  const other = formToFields({ ...filled, ref: 'K2-010' }, { now: NOW, byNumber }).fields;
  assert.deepEqual([other.replyTo, other.refNumber, other.refKind], [null, 'K2-010', 'antwort']);
  assert.equal(formToFields(filled, { now: NOW, byNumber }).fields.refKind, null);
});

test('Bezug list: newest first, searched like the book, the typed number first, limited', () => {
  const at = h => `2026-10-07T${String(h).padStart(2, '0')}:00:00.000Z`;
  const msg = (seq, h, extra) => save({ ...filled, ...extra }, seq, at(h));
  const msgs = [
    msg(1, 6, { subject: 'Strom weg', peer: 'OE3ABC' }),
    msg(2, 7, { subject: 'Wasser', text: 'Kein Strom im Heim.' }),
    msg(3, 8, { subject: 'Lage', peer: 'OE1XYZ' }),
    msg(13, 9, { subject: 'Nachtrag' }),
    msg(30, 10, { subject: 'Ende' }),
  ];
  const nums = r => r.items.map(m => m.number);
  // empty: all, newest first
  assert.deepEqual(nums(refChoices(msgs, '')), ['W1-030', 'W1-013', 'W1-003', 'W1-002', 'W1-001']);
  // a word of Betreff or Inhalt, any case
  assert.deepEqual(nums(refChoices(msgs, 'STROM')), ['W1-002', 'W1-001']);
  // the Gegenstelle (Funkstelle)
  assert.deepEqual(nums(refChoices(msgs, 'oe1xyz')), ['W1-003']);
  // a number as typed: the exact one first, then numbers containing it, newest first
  assert.deepEqual(nums(refChoices(msgs, 'w1-3')), ['W1-003']);
  // the sequence number alone, too; then numbers containing it, then other text (OE3ABC)
  assert.deepEqual(nums(refChoices(msgs, '3')), ['W1-003', 'W1-030', 'W1-013', 'W1-001']);
  assert.deepEqual(nums(refChoices(msgs, '03')), ['W1-003', 'W1-030']);
  // the message being edited and deleted ones are not offered
  assert.deepEqual(nums(refChoices(msgs, '', { excludeId: 'm30' })), ['W1-013', 'W1-003', 'W1-002', 'W1-001']);
  assert.deepEqual(nums(refChoices([...msgs.slice(1), softDelete(msgs[0], { now: NOW, operator: 'x' })], 'strom')), ['W1-002']);
  // limited, with the number of all matches
  const many = Array.from({ length: 120 }, (_, i) => save(filled, i + 1, at(0).replace('00:00:00', `00:${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`)));
  const r = refChoices(many, '', { limit: 50 });
  assert.equal(r.items.length, 50);
  assert.equal(r.total, 120);
  assert.equal(r.items[0].number, 'W1-120');
  assert.deepEqual(refChoices(msgs, 'nichts dergleichen'), { items: [], total: 0 });
});

test('form -> message: verbatim text, Stichzeit only for Lagemeldung', () => {
  const m = save({ ...filled, stichzeit: '14:15' }, 1);
  assert.equal(m.ts, NOW);
  assert.equal(m.text, 'Aggregat seit 14:45 aus.\n40 Personen vor Ort.');
  assert.equal(m.to.name, 'Stab');
  assert.equal(m.radio.freq, '145.500');
  assert.equal(m.stichzeit, null);
  const lm = save({ ...filled, type: 'lagemeldung', stichzeit: '14:15' }, 2);
  assert.equal(lm.stichzeit, '2026-10-07T12:15:00.000Z');
});

test('form errors at the fields: sender, addressee, subject, text', () => {
  const { errors, fieldErrors } = formToFields(emptyForm({ ...OP, home: '' }), { now: NOW });
  assert.deepEqual(Object.keys(fieldErrors), ['from', 'to', 'subject', 'text']);
  assert.equal(fieldErrors.from, 'Absender fehlt: wer gibt die Meldung auf?');
  assert.equal(errors.length, 4);
});

test('message -> form -> message round trip', () => {
  const m = save({ ...filled, distribution: 'S3, S4', remarks: 'Rückruf zugesagt', origStation: 'oe3xyz', origFiled: '14:40' }, 1);
  const again = formToFields(messageToForm(m), { now: '2026-10-08T00:00:00.000Z' }).fields;
  for (const k of ['direction', 'channel', 'type', 'priority', 'subject', 'text', 'remarks', 'readBack']) assert.deepEqual(again[k], m[k], k);
  assert.equal(again.ts, '2026-10-07T12:53:00.000Z');
  assert.deepEqual(again.distribution, ['S3', 'S4']);
  assert.deepEqual(again.from, m.from);
  assert.deepEqual(again.origin, { station: 'OE3XYZ', place: '', filed: '2026-10-07T12:40:00.000Z', placeLoc: null });
  const p = save({ ...filled, peer: 'oe1abc', ref: 'K2-001' }, 2);
  const back = messageToForm(p);
  assert.deepEqual([back.peer, back.ref, back.refKind], ['OE1ABC', 'K2-001', 'antwort']);
});

test('edit keeps the stored time to the second unless the time is changed', () => {
  const m = save(filled, 1, '2026-10-07T12:53:41.250Z');
  const f = messageToForm(m);
  assert.equal(formToFields(f, { now: NOW }).fields.ts, '2026-10-07T12:53:41.250Z');
  assert.equal(formToFields({ ...f, time: '14:50' }, { now: NOW }).fields.ts, '2026-10-07T12:50:00.000Z');
});

test('reply: other direction, parties swapped, linked', () => {
  const m = save(filled, 1);
  const r = replyForm(m, OP);
  assert.equal(r.direction, 'out');
  assert.equal(r.from, 'Stab');
  assert.equal(r.to, 'Lichtinsel 12 Floridsdorf');
  assert.equal(r.replyTo, 'm1');
  assert.deepEqual([r.ref, r.refKind], ['W1-001', 'antwort']);
  assert.equal(r.type, 'meldung');
  assert.equal(r.subject, 'Antwort: Aggregat ausgefallen');
  assert.equal(replyForm(save({ ...r, text: 'Tankwagen um 16 Uhr.' }, 2), OP).subject, 'Antwort: Aggregat ausgefallen');
});

test('forward: a new Ausgang, Von and verbatim Inhalt kept, Ursprung, linked as Weiterleitung', () => {
  const m = save({ ...filled, peer: 'oe1abc', to: 'K-Vorsorge Floridsdorf', text: 'Aggregat seit 14:45 aus.\n  40 Personen   vor Ort.', distribution: 'S3, S4', time: '14:50' }, 1);
  const f = forwardForm(m, OP);
  assert.equal(f.direction, 'out');
  assert.equal(f.from, 'Lichtinsel 12 Floridsdorf', 'the original sender, not the own post');
  assert.equal(f.to, 'K-Vorsorge Floridsdorf');
  assert.deepEqual([f.subject, f.text, f.type, f.priority, f.distribution], [m.subject, m.text, 'anforderung', 'emergency', 'S3, S4']);
  assert.deepEqual([f.replyTo, f.ref, f.refKind], ['m1', 'W1-001', 'weiterleitung']);
  // no Ursprung recorded: the station heard and the time it came in
  assert.deepEqual([f.origStation, f.origPlace, f.origFiled], ['OE1ABC', '', '14:50']);
  // the way on is for the operator to choose: a new message's defaults
  assert.deepEqual([f.channel, f.freq, f.peer, f.readBack, f.date, f.time], ['funk', '145.500', '', false, '', '']);
  // saved, the link and the text are kept; Bezug from the form
  const byNumber = new Map([[m.number, m]]);
  const { fields, errors } = formToFields({ ...f, channel: 'melder' }, { now: NOW, byNumber });
  assert.deepEqual(errors, []);
  assert.deepEqual([fields.replyTo, fields.refKind, fields.refNumber, fields.text], ['m1', 'weiterleitung', 'W1-001', m.text]);
  assert.deepEqual([fields.origin.station, fields.origin.filed], ['OE1ABC', '2026-10-07T12:50:00.000Z']);
  // the own post as addressee is not taken over; a recorded Ursprung is
  const viaRelay = save({ ...filled, to: 'Stab', origStation: 'oe3xyz', origPlace: 'Wolkersdorf', origFiled: '14:30', peer: 'OE1ABC' }, 2);
  const g = forwardForm(viaRelay, OP);
  assert.equal(g.to, '');
  assert.deepEqual([g.origStation, g.origPlace, g.origFiled], ['OE3XYZ', 'Wolkersdorf', '14:30']);
  // the form shows a forwarding as one; an edit keeps the kind
  const fwd = save({ ...f, to: 'Stab' }, 3);
  assert.equal(messageToForm(fwd).refKind, 'weiterleitung');
  // the printout shows the link where the Bezug is
  assert.equal(formSheet(fwd, OP, { now: NOW, byId: new Map([[m.id, m]]) }).ref, 'Weiterleitung von W1-001');
});

test('forward: An and the way on from the last forwarding of the operation', () => {
  const m = save({ ...filled, to: 'Stab', peer: 'oe1abc' }, 1);
  const prev = save({ ...filled, direction: 'out', from: 'Lichtinsel 3', to: 'Leitstelle / OE1ELS', channel: 'funk', freq: '438,950', via: 'oe1xuu', peer: 'oe1els', ref: 'W1-000', refKind: 'weiterleitung' }, 2);
  const f = forwardForm(m, OP, prev);
  assert.equal(f.to, 'Leitstelle / OE1ELS', 'the own post as addressee: the An of the last forwarding');
  assert.deepEqual([f.channel, f.freq, f.via, f.peer], ['funk', '438.950', 'OE1XUU', 'OE1ELS']);
  assert.deepEqual([f.direction, f.replyTo, f.refKind, f.text], ['out', m.id, 'weiterleitung', m.text], 'still the forwarding of m');
  // another addressee of the Eingang wins
  assert.equal(forwardForm(save({ ...filled, to: 'K-Vorsorge Floridsdorf' }, 3), OP, prev).to, 'K-Vorsorge Floridsdorf');
  // a runner: no frequency or Funkstelle
  const byRunner = save({ ...filled, direction: 'out', from: 'Lichtinsel 3', to: 'Meldesammelstelle', channel: 'melder', peer: '' }, 4);
  assert.deepEqual(['channel', 'freq', 'via', 'peer'].map(k => forwardForm(m, OP, byRunner)[k]), ['melder', '145.500', '', '']);
});

// issue #326
test('default Leitstelle: An and the way of the first forwarding, separate from "Für Stelle"', () => {
  const op = { ...OP, via: 'OE1XFW', fwdTo: 'Leitstelle / OE1ELS', fwdPeer: 'OE1ELS', fwdFreq: '438.950', fwdVia: 'OE1XUU' };
  const m = save({ ...filled, to: 'Stab', peer: 'oe1abc' }, 1);
  const start = (msg, o, prev) => { const f = forwardForm(msg, o, prev); return [f.to, f.channel, f.freq, f.via, f.peer]; };
  assert.deepEqual(start(m, op), ['Leitstelle / OE1ELS', 'funk', '438.950', 'OE1XUU', 'OE1ELS']);
  // the last forwarding ranks above it, and nothing is mixed: a Melder has no Funkstelle
  const byRunner = save({ ...filled, direction: 'out', from: 'Lichtinsel 3', to: 'Meldesammelstelle', channel: 'melder', freq: '', via: '', peer: '' }, 2);
  assert.deepEqual(start(m, op, byRunner), ['Meldesammelstelle', 'melder', '', '', '']);
  // another addressee of the Eingang keeps An, the way is the default
  assert.deepEqual(start(save({ ...filled, to: 'K-Vorsorge Floridsdorf' }, 3), op), ['K-Vorsorge Floridsdorf', 'funk', '438.950', 'OE1XUU', 'OE1ELS']);
  // frequency and relay go together: no relay = direct; neither = those of the operation
  assert.deepEqual(start(m, { ...op, fwdVia: '' }).slice(2, 4), ['438.950', '']);
  assert.deepEqual(start(m, { ...OP, via: 'OE1XFW', fwdTo: 'Leitstelle' }), ['Leitstelle', 'funk', '145.500', 'OE1XFW', '']);
  // no other new message starts with it
  for (const o of [op, { ...OP, via: 'OE1XFW' }]) {
    assert.deepEqual(emptyForm(o), { ...emptyForm(OP), via: 'OE1XFW' });
    assert.deepEqual([setDirection(emptyForm(o), 'out', o).from, setDirection(emptyForm(o), 'out', o).to], ['Stab', '']);
  }
});

test('next step and status steps', () => {
  let m = save(filled, 1);
  assert.deepEqual(nextStep(m), { state: 'forwarded', label: 'übergeben', done: 'übergeben' });
  const out = save({ ...filled, direction: 'out', from: 'Stab', to: 'LI 3' }, 9);
  assert.deepEqual(nextStep(out), { state: 'forwarded', label: 'übertragen', done: 'übertragen' });
  assert.deepEqual(nextStep(setStatus(out, 'forwarded', { operator: 'x', now: NOW })), { state: 'acknowledged', label: 'Empfang bestätigt', done: 'Empfang bestätigt' });
  m = setStatus(m, 'forwarded', { operator: 'oe1ebg', now: NOW });
  assert.equal(nextStep(m).state, 'acknowledged');
  m = setStatus(m, 'answered', { operator: 'oe1ebg', now: NOW });
  // answered, but the takeover is still to be recorded
  assert.equal(nextStep(m).state, 'acknowledged');
  assert.equal(nextStep(setStatus(m, 'acknowledged', { operator: 'x', now: NOW })), null);
  const steps = statusSteps(m);
  assert.deepEqual(steps.map(s => s.label), ['erfasst', 'übergeben', 'übernommen', 'beantwortet']);
  assert.deepEqual(steps.map(s => [s.state, s.done, s.skipped]), [
    ['logged', true, false], ['forwarded', true, false], ['acknowledged', false, false], ['answered', true, false],
  ]);
});

test('summary: open emergencies, unacknowledged, range, gaps', () => {
  const a = save(filled, 1);
  const b = setStatus(save({ ...filled, priority: 'routine' }, 2), 'acknowledged', { operator: 'x', now: NOW });
  const c = softDelete(save(filled, 3), { operator: 'x', now: NOW });
  const s = bookSummary([a, b, c]);
  assert.equal(s.total, 2);
  assert.equal(s.emergencyOpen, 1);
  assert.equal(s.unacknowledged, 1);
  assert.deepEqual(s.range, ['W1-001 bis W1-003']);
  assert.deepEqual(s.gaps, []);
  assert.deepEqual(bookSummary([a, save(filled, 3)]).gaps, ['W1-002']);
});

test('Meldeaufnahmeformular: fields, date + time, staff block, handover', () => {
  let m = save({ ...filled, distribution: 'S3', peer: 'oe1abc', readBack: true }, 7);
  m = { ...m, staffRef: 'GZ 0412' };
  m = setStatus(m, 'forwarded', { operator: 'oe1ebg', now: NOW, to: 'Meldesammelstelle', at: '2026-10-07T13:00:00.000Z' });
  const s = formSheet(m, OP, { now: NOW, revisions: 1 });
  assert.equal(s.number, 'W1-007');
  assert.equal(s.staffRef, 'GZ 0412');
  // the own station: code, callsign (kept with the message, else the operation's) and address
  assert.equal(s.station, 'W1 · OE1XKS · Einsatzleitstelle');
  assert.equal(formSheet({ ...m, stationCall: 'OE3ABC' }, { ...OP, call: 'OE1XKS' }, { now: NOW }).station, 'W1 · OE3ABC · Einsatzleitstelle', 'the message keeps its own');
  assert.deepEqual([s.timeLabel, s.date, s.time], ['Empfangen am', '2026-10-07', '14:53'], 'local time, no zone');
  assert.deepEqual(s.directions.map(d => [d.label, d.checked]), [['Eingang', true], ['Ausgang', false]]);
  assert.deepEqual(s.channels.filter(c => c.checked).map(c => c.label), ['Funk']);
  assert.deepEqual(s.priorities.filter(p => p.checked).map(p => p.label), ['Notfall']);
  assert.deepEqual(s.types.filter(t => t.checked).map(t => t.label), ['Anforderung']);
  assert.deepEqual([s.from, s.to, s.peer, s.distribution], ['Lichtinsel 12 Floridsdorf', 'Stab', 'OE1ABC', 'S3']);
  assert.equal(s.readBackLabel, 'Rücklesen erfolgt und vom Absender als richtig bestätigt');
  assert.deepEqual(s.handoverHeads, ['Übergeben an', 'Übergabezeitpunkt', 'Übernommen durch', 'Übernahme bestätigt']);
  assert.deepEqual(s.handover, ['Meldesammelstelle', '15:00', '', '']);
  assert.equal(s.status, 'übergeben');
  assert.equal(s.version, 2);
  assert.equal(s.operator, 'OE1EBG');
  const other = formSheet(save({ ...filled, channel: 'fax' }, 8), OP, { now: NOW });
  assert.deepEqual(other.channels.filter(c => c.checked).map(c => c.key), ['anders']);
  assert.equal(other.channelOther, 'Fax');
  // outgoing: sent, transmission, failed attempts
  let out = save({ ...filled, direction: 'out', from: 'Stab', to: 'LI 3', peer: 'oe3xyz' }, 9);
  out = addAttempt(out, { operator: 'x', now: NOW, note: 'keine Antwort' });
  const o = formSheet(out, OP, { now: NOW });
  assert.equal(o.timeLabel, 'Gesendet am');
  assert.equal(o.status, 'zur Übertragung');
  assert.deepEqual(o.handoverHeads, ['Übertragen an', 'Übertragungszeitpunkt', 'Empfang bestätigt durch', 'Fehlversuche / Rückfrage']);
  assert.equal(o.handover[3], '14:53 keine Antwort');
});

test('blank form: nothing ticked, nothing filled in', () => {
  const s = blankFormSheet(OP, { now: NOW });
  assert.equal(s.blank, true);
  assert.equal(s.title, 'Übung Blackout Wien');
  assert.equal(s.number, '');
  assert.ok([...s.directions, ...s.channels, ...s.priorities].every(x => !x.checked));
  assert.deepEqual(s.priorities.map(p => p.label), ['Routine', 'Dringend', 'Notfall']);
  assert.deepEqual(s.types.map(t => [t.label, t.checked]), [['Meldung', false], ['Auftrag', false], ['Frage', false], ['Anforderung', false], ['Lagemeldung', false]]);
  assert.equal(s.timeLabel, 'Empfangen / gesendet am');
  assert.equal(blankFormSheet(null, { now: NOW }).title, '');
});

test('Meldebuch printout: range, deleted left out, oldest first', () => {
  const a = save(filled, 1, '2026-10-07T11:00:00.000Z');
  const b = save({ ...filled, direction: 'out', from: 'Stab', to: 'LI 3', priority: 'routine' }, 2, '2026-10-07T12:00:00.000Z');
  const c = softDelete(save(filled, 3, '2026-10-07T12:30:00.000Z'), { operator: 'x', now: NOW });
  const all = bookSheet([c, b, a], OP, { now: NOW });
  assert.deepEqual(all.rows.map(r => r.number), ['W1-001', 'W1-002']);
  assert.equal(all.range, '2026-10-07 13:00 bis 2026-10-07 14:00 (gesamter Einsatz)');
  assert.deepEqual([all.rows[1].direction, all.rows[1].party, all.rows[1].priority], ['Aus', 'LI 3', '']);
  const part = bookSheet([a, b], OP, { now: NOW, fromIso: '2026-10-07T11:30:00.000Z' });
  assert.deepEqual(part.rows.map(r => r.number), ['W1-002']);
  assert.match(part.range, /^2026-10-07 13:30 bis 2026-10-07 14:00$/);
});

test('printouts of an Einsatz flagged "Übung": every sheet says so, the text as stored', () => {
  const a = save(filled, 1, '2026-10-07T11:00:00.000Z');
  const flagged = { ...OP, exercise: true };
  assert.equal(formSheet(a, flagged, { now: NOW }).exercise, true);
  assert.equal(formSheet(a, flagged, { now: NOW }).text, a.text, 'nothing added to the Inhalt');
  assert.equal(blankFormSheet(flagged, { now: NOW }).exercise, true, 'Vordruck printed for a flagged Einsatz');
  assert.equal(bookSheet([a], flagged, { now: NOW }).exercise, true);
  // not flagged, an older Einsatz without the field, no Einsatz: not marked
  for (const op of [OP, { ...OP, exercise: false }, null]) {
    assert.equal(formSheet(a, op, { now: NOW }).exercise, false);
    assert.equal(blankFormSheet(op, { now: NOW }).exercise, false);
    assert.equal(bookSheet([a], op, { now: NOW }).exercise, false);
  }
});

test('date picker: months from Monday, ISO dates; month steps across the year', async () => {
  const { pickerMonth, shiftMonth } = await import('../tools/notfunk/js/picker.js');
  const oct = pickerMonth('2026-10');
  assert.equal(oct.title, 'Oktober 2026');
  // 1 Oct 2026 is a Thursday: three empty cells, then the 1st
  assert.deepEqual(oct.weeks[0], [null, null, null, '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04']);
  assert.equal(oct.weeks.flat().filter(Boolean).length, 31);
  assert.ok(oct.weeks.every(w => w.length === 7));
  assert.equal(pickerMonth('2028-02').weeks.flat().filter(Boolean).length, 29, 'leap year');
  assert.equal(pickerMonth('2026-01').title, 'Jänner 2026');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
});
