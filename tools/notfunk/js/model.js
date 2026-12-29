// Data model of the emergency traffic log (Nachrichtenbuch). Pure functions,
// no DOM, no storage — unit-tested in oe1ebg/tests/notfunk-*.test.mjs.
//
// One record per message, modelled on the SKKM Meldeaufnahmeformular
// (Richtlinie für das Führen im Katastropheneinsatz, 4.10.1; ÖBFV E-31
// annex): direction, running number, time, channel, sender/recipient,
// subject, verbatim text, operator, further handling. Field choices and
// open questions: ../README.md. Times are stored as ISO 8601 UTC and shown
// in Austrian local time (ZONE, fmtVienna).
//
// Message numbers come from numbering.js and are immutable: editMessage()
// never touches prefix/seq/number. Edits keep the previous version as a
// revision; deletes are soft (`deleted` timestamp).

import { wallClock, isoInZone, laterIso } from '../../shared/js/time.js';
import { COMMENT_KIND, COMMENT_CATEGORIES, isComment } from '../../shared/js/commententry.js';

export const DIRECTIONS = { in: 'Eingang', out: 'Ausgang' };
export const CHANNELS = {
  funk: 'Funk', telefon: 'Telefon', muendlich: 'mündlich', melder: 'Melder', email: 'E-Mail', fax: 'Fax', anders: 'anders',
};
export const MESSAGE_TYPES = {
  meldung: 'Meldung', auftrag: 'Auftrag', frage: 'Frage', anforderung: 'Anforderung', lagemeldung: 'Lagemeldung',
};
// Dringlichkeit. Provisional: no Austrian staff document defines levels
// (README, open question 3); three levels after the IARU/ARENA radiogram
// precedences (keys kept from the first draft). Records from earlier
// drafts may still carry `alarm` / `alarmDone` ("Stab herhören!"); they
// are kept as they are but no longer shown or set.
export const PRIORITIES = { routine: 'Routine', priority: 'Dringend', emergency: 'Notfall' };
// Handling states in order; a message can skip states but never go back.
// The words depend on the direction: an incoming message is handed over to
// the Meldesammelstelle (übergeben) and taken over by it (übernommen), an
// outgoing one is transmitted (übertragen) and its receipt confirmed. None
// of them means that an order in the text has been carried out.
export const STATUS_FLOW = ['logged', 'forwarded', 'acknowledged', 'answered'];
export const STATUS_WORDS = {
  in: { logged: 'erfasst', forwarded: 'übergeben', acknowledged: 'übernommen', answered: 'beantwortet' },
  out: { logged: 'zur Übertragung', forwarded: 'übertragen', acknowledged: 'Empfang bestätigt', answered: 'beantwortet' },
};
// The label of a state for a message (or a direction).
export function statusLabel(state, direction) {
  return (STATUS_WORDS[direction] || STATUS_WORDS.in)[state] || state;
}
// Bezug: what a message refers to (replyTo = the id of that message in
// this operation, refNumber = its number as typed, also from elsewhere).
// weiterleitung: an outgoing message that passes an incoming one on
// verbatim (Verbindungsstation, see markForwarded()). Records without a
// kind (older drafts) still read as antwort.
export const REF_KINDS = { antwort: 'Antwort auf', korrektur: 'Korrektur zu', ergaenzung: 'Ergänzung zu', weiterleitung: 'Weiterleitung von' };

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function trimmed(v) {
  return String(v ?? '').trim();
}

// A frequency as typed ("145,5", "145.500 MHz") -> "145.500" (point, at
// least three decimals); anything that isn't a number is kept as typed.
export function normFreq(v) {
  const t = trimmed(v).replace(/\s*mhz$/i, '');
  if (!/^\d{1,5}([.,]\d{1,6})?$/.test(t)) return t;
  const [int, dec = ''] = t.replace(',', '.').split('.');
  return `${int}.${dec.padEnd(3, '0')}`;
}

// "145.500" -> "145,500" (German decimal comma, as shown and printed).
export function fmtFreq(v) {
  const t = normFreq(v);
  return /^\d+\.\d+$/.test(t) ? t.replace('.', ',') : t;
}

function party(p) {
  return { name: trimmed(p?.name), call: trimmed(p?.call).toUpperCase(), contact: trimmed(p?.contact) };
}

// An Inhalt as it is stored by a save: line breaks as LF, trimmed.
const normText = t => String(t ?? '').replace(/\r\n?/g, '\n').trim();

// The editable fields of a message, normalised. Unknown keys are dropped.
export function messageFields(f) {
  return {
    direction: f.direction,
    ts: f.ts,
    channel: f.channel || 'funk',
    radio: { freq: normFreq(f.radio?.freq), via: trimmed(f.radio?.via).toUpperCase() },
    // Funkstelle: the radio station heard (in) or sent to (out); from/to
    // are the sender and addressee of the message itself.
    peer: trimmed(f.peer).toUpperCase(),
    type: f.type || 'meldung',
    priority: f.priority || 'routine',
    from: party(f.from),
    to: party(f.to),
    distribution: (f.distribution || []).map(trimmed).filter(Boolean),
    subject: trimmed(f.subject),
    text: normText(f.text), // verbatim: inner whitespace kept
    stichzeit: f.stichzeit || null,
    origin: {
      station: trimmed(f.origin?.station).toUpperCase(), place: trimmed(f.origin?.place), filed: f.origin?.filed || null,
      placeLoc: f.origin?.placeLoc || null,
    },
    readBack: !!f.readBack,
    location: f.location || null,
    // the Ort as typed when it isn't resolved (kept as text); with a
    // resolved Ort the text is in location.input/label
    locationText: f.location ? '' : trimmed(f.locationText),
    replyTo: f.replyTo || null,
    refKind: f.refKind in REF_KINDS ? f.refKind : (f.replyTo || trimmed(f.refNumber) ? 'antwort' : null),
    refNumber: trimmed(f.refNumber).toUpperCase(),
    // the Meldesammelstelle's own number for this message (Geschäftsbuch),
    // once it is reported back; never the Notfunk number
    staffRef: trimmed(f.staffRef),
    remarks: trimmed(f.remarks),
  };
}

// Problems that block saving (German, shown in the form). Logging is
// otherwise never blocked: everything but the essentials is optional.
// Longest Inhalt (characters): a radio message is a few hundred, this only stops pasted files.
export const MESSAGE_TEXT_MAX = 50000;

// lenient: an imported or already stored message (the limit applies to what is typed now).
// keepText: the stored Inhalt of a message being edited; unchanged text passes
// the length limit (an old or restored message stays editable, e.g. its Referenz).
export function validateMessage(f, { lenient = false, keepText = null } = {}) {
  const errs = [];
  if (!(f.direction in DIRECTIONS)) errs.push('Eingang oder Ausgang wählen');
  if (!ISO_RE.test(f.ts || '')) errs.push('Zeit fehlt oder ist ungültig');
  if (!(f.channel in CHANNELS)) errs.push('unbekannter Übermittlungsweg');
  if (!(f.type in MESSAGE_TYPES)) errs.push('unbekannte Nachrichtenart');
  if (!(f.priority in PRIORITIES)) errs.push('unbekannte Dringlichkeit');
  if (!f.from.name && !f.from.call) errs.push('Absender fehlt');
  if (!f.to.name && !f.to.call) errs.push('Adressat fehlt');
  // (the form asks for both; older records may have only one of them)
  if (!f.text && !f.subject) errs.push('Betreff oder Inhalt fehlt');
  if (!lenient && f.text.length > MESSAGE_TEXT_MAX && !(keepText != null && f.text === normText(keepText))) errs.push(`Inhalt ist zu lang (höchstens ${MESSAGE_TEXT_MAX} Zeichen, jetzt ${f.text.length})`);
  for (const k of ['stichzeit']) if (f[k] && !ISO_RE.test(f[k])) errs.push('Stichzeit ist ungültig');
  if (f.origin.filed && !ISO_RE.test(f.origin.filed)) errs.push('Aufgabezeit ist ungültig');
  return errs;
}

// What the time of a message is called: received (in) or sent (out).
export function timeLabel(direction) {
  return direction === 'out' ? 'Gesendet am' : 'Empfangen am';
}

// The read-back confirmation, worded for the direction.
export function readBackLabel(direction) {
  return direction === 'out'
    ? 'Von der Funkstelle rückgelesen und als richtig bestätigt'
    : 'Rücklesen erfolgt und vom Absender als richtig bestätigt';
}

// A new message record. numbered: { prefix, seq, number } from
// numbering.saveNumbered(); meta: { id, opId, operator, stationCall, now }
// (the own station's callsign and the operator as they were when it was
// taken down: a later change of the operation leaves them as they are).
export function newMessage(fields, numbered, meta) {
  const f = messageFields(fields);
  const errs = validateMessage(f);
  if (errs.length) throw new Error(errs.join('; '));
  return {
    id: meta.id, eventId: meta.opId,
    prefix: numbered.prefix, seq: numbered.seq, number: numbered.number,
    ...f,
    operator: trimmed(meta.operator).toUpperCase(),
    stationCall: trimmed(meta.stationCall).toUpperCase(),
    status: [{ state: 'logged', at: meta.now, by: trimmed(meta.operator).toUpperCase(), note: '' }],
    attempts: [],
    created: meta.now, updated: meta.now, deleted: null,
  };
}

// An edit: { next, revision }. Store both in one tx. The revision is the
// previous version as it was; identity, number and history are kept.
export function editMessage(msg, changes, { revisionId, operator, now }) {
  const f = messageFields({ ...msg, ...changes });
  const errs = validateMessage(f, { keepText: msg.text });
  if (errs.length) throw new Error(errs.join('; '));
  const next = { ...msg, ...f, updated: laterIso(msg.updated, now), editedBy: trimmed(operator).toUpperCase() };
  const revision = { id: revisionId, eventId: msg.eventId, messageId: msg.id, at: now, by: next.editedBy, old: msg };
  return { next, revision };
}

export function softDelete(msg, { operator, now }) {
  return { ...msg, deleted: now, deletedBy: trimmed(operator).toUpperCase(), updated: laterIso(msg.updated, now) };
}

export function restoreDeleted(msg, { now }) {
  return { ...msg, deleted: null, updated: laterIso(msg.updated, now) };
}

// Operator comments (issue #352): a line for the operation itself
// ("Pause", "Notstrom läuft") in the messages store, `kind: 'comment'`
// (isComment() of the shared commententry.js). A comment has a time, a text
// and/or a category (COMMENT_CATEGORIES), the operator, and NO prefix, seq
// or number: it takes no number and is no message. splitEntries() is the
// one place that separates the two kinds; numbering, gaps, the summary, the
// map, the Bezug list and forwarding read only the messages it returns.
export function splitEntries(records) {
  const msgs = [], comments = [];
  for (const r of records) (isComment(r) ? comments : msgs).push(r);
  return { msgs, comments };
}

// The editable fields of a comment, normalised (the text like the Inhalt:
// verbatim, trimmed). An unknown category is none.
export function commentFields(f) {
  return { ts: f.ts, text: normText(f.text), category: COMMENT_CATEGORIES.includes(f.category) ? f.category : '' };
}

// The editable fields of a stored record of either kind (an edit's base).
export function entryFields(rec) {
  return isComment(rec) ? commentFields(rec) : messageFields(rec);
}

// Problems that block saving a comment (German). lenient / keepText as for
// validateMessage().
export function validateComment(f, { lenient = false, keepText = null } = {}) {
  const errs = [];
  if (!ISO_RE.test(f.ts || '')) errs.push('Zeit fehlt oder ist ungültig');
  if (!f.text && !f.category) errs.push('Kommentartext oder Kategorie fehlt');
  if (!lenient && f.text.length > MESSAGE_TEXT_MAX && !(keepText != null && f.text === normText(keepText))) errs.push(`Kommentar ist zu lang (höchstens ${MESSAGE_TEXT_MAX} Zeichen, jetzt ${f.text.length})`);
  return errs;
}

// A new comment record. meta: { id, opId, operator, now }.
export function newComment(fields, meta) {
  const f = commentFields(fields);
  const errs = validateComment(f);
  if (errs.length) throw new Error(errs.join('; '));
  return {
    id: meta.id, eventId: meta.opId, kind: COMMENT_KIND, ...f,
    operator: trimmed(meta.operator).toUpperCase(),
    created: meta.now, updated: meta.now, deleted: null,
  };
}

// An edit of a comment: { next, revision }, as editMessage().
export function editComment(c, changes, { revisionId, operator, now }) {
  const f = commentFields({ ...c, ...changes });
  const errs = validateComment(f, { keepText: c.text });
  if (errs.length) throw new Error(errs.join('; '));
  const next = { ...c, ...f, updated: laterIso(c.updated, now), editedBy: trimmed(operator).toUpperCase() };
  return { next, revision: { id: revisionId, eventId: c.eventId, messageId: c.id, at: now, by: next.editedBy, old: c } };
}

// Live comments, oldest first (equal times in the order they were taken).
export function liveComments(list) {
  return list.filter(c => !c.deleted).sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : a.created < b.created ? -1 : a.created > b.created ? 1 : 0));
}

// Messages and comments in one list by time (both sorted, oldest first).
// Times have whole minutes, so within the same time the order of entry
// (created) decides; a message without created comes first. The book, its
// PDF and the CSV.
export function withComments(msgs, comments) {
  const out = [];
  let i = 0;
  const before = (m, c) => m.ts < c.ts || (m.ts === c.ts && !(m.created > c.created));
  for (const c of comments) {
    while (i < msgs.length && before(msgs[i], c)) out.push(msgs[i++]);
    out.push(c);
  }
  return out.concat(msgs.slice(i));
}

// The book's text search for a comment: text, category, operator and the
// word "Kommentar". q as for matchesQuery().
export function matchesComment(c, q) {
  return !q || ['Kommentar', c.category, c.text, c.operator].join(' ').toLowerCase().includes(q);
}

// How a record is named in texts: its number, or "Kommentar <time>".
export function entryLabel(x) {
  return isComment(x) ? `Kommentar ${fmtVienna(x.ts)}`.trim() : x.number;
}

// The furthest state reached. The handover steps (forwarded, acknowledged)
// and the answer are separate facts: a reply can come before the handover
// is recorded, and the handover can still be recorded after it.
export function currentStatus(msg) {
  return STATUS_FLOW[Math.max(...msg.status.map(s => STATUS_FLOW.indexOf(s.state)))];
}

const HANDOVER = ['forwarded', 'acknowledged'];

// The next handover step not recorded yet (forwarded, then acknowledged),
// or null.
export function nextHandover(msg) {
  const done = new Set(msg.status.map(s => s.state));
  if (done.has('acknowledged')) return null;
  return done.has('forwarded') ? 'acknowledged' : 'forwarded';
}

// Record a status step; throws when it is recorded already or would go
// back (handing over after the takeover, answering twice).
// at: when it happened (default now; `recorded` is always now), to: handed
// over / transmitted to whom, who: taken over / receipt confirmed by whom,
// readBack: an outgoing message was read back by the receiving station.
export function setStatus(msg, state, { operator, now, at = null, to = '', who = '', note = '', readBack = false }) {
  if (!STATUS_FLOW.includes(state) || state === 'logged') throw new Error(`unbekannter Status: ${state}`);
  const done = new Set(msg.status.map(s => s.state));
  const back = HANDOVER.includes(state)
    ? HANDOVER.slice(HANDOVER.indexOf(state)).some(s => done.has(s))
    : done.has(state);
  if (back) throw new Error(`Das Meldebuch setzt den Status nicht von „${statusLabel(currentStatus(msg), msg.direction)}“ auf „${statusLabel(state, msg.direction)}“ zurück`);
  if (at && !ISO_RE.test(at)) throw new Error('Zeitpunkt ist ungültig');
  const entry = {
    state, at: at || now, recorded: now, by: trimmed(operator).toUpperCase(),
    to: trimmed(to), who: trimmed(who), note: trimmed(note),
  };
  if (readBack) entry.readBack = true;
  return { ...msg, ...(readBack ? { readBack: true } : {}), status: [...msg.status, entry], updated: laterIso(msg.updated, now) };
}

// The status entry of a state, if it was reached.
export function statusEntry(msg, state) {
  return msg.status.find(s => s.state === state) || null;
}

// A failed transmission attempt or a query back (Rückfrage): logged, the
// status stays where it is.
export function addAttempt(msg, { operator, now, at = null, note = '' }) {
  if (at && !ISO_RE.test(at)) throw new Error('Zeitpunkt ist ungültig');
  return { ...msg, attempts: [...(msg.attempts || []), { at: at || now, recorded: now, by: trimmed(operator).toUpperCase(), note: trimmed(note) }], updated: laterIso(msg.updated, now) };
}

// Live (not deleted) messages in number order per prefix, then by time.
export function liveMessages(msgs) {
  return msgs.filter(m => !m.deleted).sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : a.prefix < b.prefix ? -1 : a.prefix > b.prefix ? 1 : a.seq - b.seq));
}

// Messages referring to a message (replyTo = its id), oldest first; the
// forwardings of it are listed apart (forwardsOf()).
export function repliesTo(msgs, id) {
  return liveMessages(msgs).filter(m => m.replyTo === id && m.refKind !== 'weiterleitung');
}

export function forwardsOf(msgs, id) {
  return liveMessages(msgs).filter(m => m.replyTo === id && m.refKind === 'weiterleitung');
}

// The forwarding made last in the operation (the live outgoing message with
// Bezug "Weiterleitung von" and the latest time), or null: a Verbindungsstation
// passes on to the same Leitstelle, so the next forwarding starts from it.
export function lastForwarding(msgs) {
  return liveMessages(msgs).filter(m => m.direction === 'out' && m.refKind === 'weiterleitung').at(-1) || null;
}

// The default Leitstelle of an operation ("Standard-Leitstelle"), what its
// first forwarding starts with (form.js forwardForm()): An as one text like
// `home`, the Funkstelle, the frequency (stored like `freq`) and the relay.
// All optional: a missing field was never set, '' was cleared by the operator
// (a restore fills in only what was never set, export.js mergeBackup()).
export const FORWARD_DEFAULT_FIELDS = ['fwdTo', 'fwdPeer', 'fwdFreq', 'fwdVia'];

// An incoming message still to be passed on: neither its handover (übergeben)
// nor its takeover is recorded. A forwarding records the handover
// (markForwarded()), so it then stops being one.
export function awaitsForwarding(m) {
  return m.direction === 'in' && nextHandover(m) === 'forwarded';
}

// The way a message went: "Melder", "Funk 145,500 MHz via OE1XUU".
export function channelText(m) {
  if (m.channel !== 'funk') return CHANNELS[m.channel] || m.channel;
  return [CHANNELS.funk, m.radio?.freq && `${fmtFreq(m.radio.freq)} MHz`, m.radio?.via && `via ${m.radio.via}`].filter(Boolean).join(' ');
}

// An incoming message passed on as the outgoing message fwd (Bezug
// "Weiterleitung von"): its handover step, "übergeben an <An of fwd>" at the
// time of fwd, the note naming fwd and the way it went. null when there is
// nothing to record (not an incoming message, or its handover is recorded
// already: a step is never recorded twice or undone).
export function markForwarded(orig, fwd, { operator, now }) {
  if (!awaitsForwarding(orig) || fwd.direction !== 'out') return null;
  const to = [fwd.to.name, fwd.to.call && fwd.to.call !== fwd.to.name ? fwd.to.call : ''].filter(Boolean).join(' / ');
  return setStatus(orig, 'forwarded', { operator, now, at: fwd.ts, to, note: `weitergeleitet als ${fwd.number} · ${channelText(fwd)}` });
}

// Filters for the message book and the map: { direction, priority, status,
// open: true = not yet taken over / receipt not confirmed, toPass: true =
// incoming and still to be passed on (awaitsForwarding()), query: text search }.
export function filterMessages(msgs, flt = {}) {
  const q = trimmed(flt.query).toLowerCase();
  return liveMessages(msgs).filter(m =>
    (!flt.direction || m.direction === flt.direction)
    && (!flt.priority || m.priority === flt.priority)
    && (!flt.status || currentStatus(m) === flt.status)
    && (!flt.open || !m.status.some(x => x.state === 'acknowledged'))
    && (!flt.toPass || awaitsForwarding(m))
    && matchesQuery(m, q));
}

// The text search of the book (and of the Bezug list): `q` (lower case,
// trimmed; empty = every message) anywhere in number, reference, Funkstelle,
// Betreff, Inhalt, Von or An. The searched text is kept per stored message
// object (an edit stores a new one), so a search per keystroke stays cheap
// in a long book.
const searchTexts = new WeakMap();

export function matchesQuery(m, q) {
  if (!q) return true;
  let t = searchTexts.get(m);
  if (t === undefined) {
    t = [m.number, m.staffRef, m.peer, m.subject, m.text, m.from?.name, m.from?.call, m.to?.name, m.to?.call].join(' ').toLowerCase();
    searchTexts.set(m, t);
  }
  return t.includes(q);
}

// All times are Austrian local time (Europe/Vienna), on any device: typed,
// shown, printed and exported. Stored as ISO 8601 UTC (an absolute instant),
// so the change of time is no problem: no zone name is shown anywhere. The
// hour that repeats when the clocks go back is resolved when a time is
// typed (form.js, readDateTime()), not displayed.
export const ZONE = 'Europe/Vienna';

// "2026-10-05" (ISO 8601) and "14:07" (24-hour, no zone).
export function viennaDate(iso) {
  return wallClock(iso, ZONE).date;
}

export function viennaTime(iso) {
  const { time } = wallClock(iso, ZONE);
  return time ? time.slice(0, 5) : '';
}

// "2026-10-05 14:07": ISO date, 24-hour time.
export function fmtVienna(iso) {
  const d = viennaDate(iso);
  return d ? `${d} ${viennaTime(iso)}` : '';
}

// "2026-10-05T14:07:00+02:00": ISO 8601 with the offset, for the CSV.
export function isoVienna(iso) {
  return isoInZone(iso, ZONE);
}

// "14:07:00+02:00": the time of day with its offset, for the CSV.
export function isoTimeVienna(iso) {
  return isoVienna(iso).slice(11);
}
