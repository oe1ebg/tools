// The entry form of the message book as plain data: what the inputs hold
// (strings and booleans) <-> the message fields of model.js. Pure, no DOM,
// unit-tested (oe1ebg/tests/notfunk-form.test.mjs); app.js reads and writes
// the inputs.
//
// From/To are one text each, as heard ("Lichtinsel 12 Floridsdorf",
// "OE1ABC", "Stab S4 / OE1ABC"): a lone callsign goes to `call`, "name /
// CALL" is split, anything else is the name. The operation's own post
// (`op.home`, e.g. "Stab") is the default recipient of incoming and the
// default sender of outgoing messages.

import { STATUS_FLOW, statusLabel, currentStatus, nextHandover, messageFields, validateMessage, commentFields, validateComment, liveMessages, matchesQuery, normFreq, fmtFreq, ZONE } from './model.js';
import { numberGaps, parseNumber, formatNumber } from './numbering.js';
import { normalizeCall, isPlausibleCall } from '../../shared/js/callbook.js';
import { wallClock, wallToInstants, closestTo } from '../../shared/js/time.js';

export const FORM_DEFAULTS = {
  direction: 'in', date: '', time: '', channel: 'funk', freq: '', via: '', type: 'meldung', priority: 'routine',
  from: '', to: '', peer: '', subject: '', text: '', readBack: false, stichzeit: '', distribution: '', remarks: '',
  origStation: '', origPlace: '', origPlaceLoc: null, origFiled: '', replyTo: null, refKind: 'antwort', ref: '',
  location: null, locationText: '',
  // the stored times of an edited message: kept as they are (seconds
  // included) as long as the fields still show them
  ts: null, stichzeitTs: null, origFiledTs: null,
  // what is typed: a message, or an operator comment (its text and category;
  // date and time are shared). Drafts from before comments are messages.
  kind: 'message', commentText: '', category: '',
};

// A fresh form for an operation: its default frequency/relay and own post.
export function emptyForm(op) {
  return { ...FORM_DEFAULTS, freq: op?.freq ? normFreq(op.freq) : '', via: op?.via || '', to: op?.home || '' };
}

// Switching Eingang/Ausgang moves the own post to the other side when it
// is still where the default put it.
export function setDirection(form, direction, op) {
  const home = op?.home || '';
  const next = { ...form, direction };
  if (!home || form.direction === direction) return next;
  if (direction === 'out' && form.to === home && !form.from) return { ...next, from: home, to: '' };
  if (direction === 'in' && form.from === home && !form.to) return { ...next, to: home, from: '' };
  return next;
}

// The fields of a new message that the header fills, as the form shows
// them: frequency, relay and the own post (An for Eingang, Von for Ausgang).
function headerDefaults(op, direction) {
  return { freq: fmtFreq(op.freq || ''), via: op.via || '', [direction === 'out' ? 'from' : 'to']: op.home || '' };
}

// The header of the operation changed from prev to next: the fields of a new
// message that follow it, as the form shows them ({} = none). A field follows
// while it still has the default of prev; anything else was typed and stays,
// also a half-typed "145,5" that reads as the default 145,500.
export function followHeader(form, prev, next) {
  const old = headerDefaults(prev, form.direction);
  return Object.fromEntries(Object.entries(headerDefaults(next, form.direction)).filter(([k, v]) => form[k] === old[k] && v !== old[k]));
}

// A draft of a new message comes back: prev is the header its defaults came
// from (draft.header; missing in older drafts), next the header now.
// follow: what followHeader() moves to the header of now. kept: the fields
// the operator typed that differ from the header of now, where the header
// changed since (all of them when prev is unknown), with the value of the
// header of now: the operator checks them.
export function restoreHeader(form, prev, next) {
  const follow = prev ? followHeader(form, prev, next) : {};
  const old = prev && headerDefaults(prev, form.direction);
  const shown = (k, v) => k === 'freq' ? fmtFreq(v) : String(v ?? '').trim();
  const kept = Object.fromEntries(Object.entries(headerDefaults(next, form.direction)).filter(([k, now]) => !(k in follow)
    && (!old || old[k] !== now) && shown(k, form[k]) !== '' && shown(k, form[k]) !== now));
  return { follow, kept };
}

// "Stab S4 / OE1ABC" -> { name: 'Stab S4', call: 'OE1ABC' }; "oe1abc" ->
// { call: 'OE1ABC' }; anything else -> { name }.
export function parseParty(text) {
  const t = String(text ?? '').trim();
  const m = /^(.*\S)\s*\/\s*([A-Za-z0-9/]+)$/.exec(t);
  if (m && isPlausibleCall(normalizeCall(m[2]))) return { name: m[1], call: normalizeCall(m[2]), contact: '' };
  const call = normalizeCall(t);
  if (t && !/\s/.test(t) && isPlausibleCall(call)) return { name: '', call, contact: '' };
  return { name: t, call: '', contact: '' };
}

export function partyText(p) {
  if (!p) return '';
  if (p.name && p.call && p.call !== p.name) return `${p.name} / ${p.call}`;
  return p.name || p.call || '';
}

// Times in the form are Austrian local time (ZONE), typed as text in a
// fixed format, never the browser's locale: date 'YYYY-MM-DD' (ISO 8601),
// time 'HH:MM' (24 hours; "1405" and "14.05" are read too). The hour that
// repeats when the clocks go back (last Sunday of October, 02:00–02:59) is
// resolved without asking, see readDateTime().

// 'YYYY-MM-DD' / 'HH:MM' of an instant in Austrian local time.
export function dateText(iso) {
  return iso ? wallClock(iso, ZONE).date : '';
}

export function clockText(iso) {
  return iso ? wallClock(iso, ZONE).time.slice(0, 5) : '';
}

// A typed time as 'HH:MM' ("9:05", "14.05", "1405"), a typed date as
// 'YYYY-MM-DD' (also "20261008"); '' when blank, null when unreadable.
export function normTime(text) {
  const t = String(text ?? '').trim();
  if (!t) return '';
  const m = /^(\d{1,2})[:.]?(\d{2})$/.exec(t);
  return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

export function normDate(text) {
  const t = String(text ?? '').trim();
  if (!t) return '';
  const m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(t);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

// The occurrence of a repeated wall-clock time (the clocks went back) that a
// typed time means: when `now` itself is in that hour (the two hours from
// the start of its first run to the end of its second), the one nearest
// now; otherwise the first (summer time). One candidate: that one; none
// (the hour skipped when the clocks go forward): null.
function pickInstant(candidates, now) {
  if (candidates.length < 2) return candidates[0] ?? null;
  const t = wallClock(candidates[0], ZONE).time;
  const start = Date.parse(candidates[0]) - ((+t.slice(3, 5)) * 60 + (+t.slice(6, 8))) * 1000;
  const at = Date.parse(now);
  return at >= start && at < start + 2 * 3600e3 ? closestTo(candidates, now) : candidates[0];
}

// The message time: date + time as ISO UTC; both empty = now; no date =
// today. null when it can't be read (no time, impossible date, a time
// skipped when the clocks go forward).
export function readDateTime(date, time, now) {
  const d = normDate(date), t = normTime(time);
  if (d === '' && t === '') return now;
  if (!t || d === null) return null;
  return pickInstant(wallToInstants(d || dateText(now), t, ZONE), now);
}

// A time of day ('HH:MM') before ref: the latest such time at most five
// minutes after ref (clock drift), so "23:50" for a message at 00:10 is
// the day before. For the Stichzeit, the Aufgabezeit and the handover
// steps; null when empty or unreadable.
export function readClock(time, ref) {
  const t = normTime(time);
  if (!t || !ref) return null;
  const limit = Date.parse(ref) + 5 * 60e3;
  const today = dateText(ref);
  const [y, m, d] = today.split('-').map(Number);
  const yesterday = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  const all = [...wallToInstants(yesterday, t, ZONE), ...wallToInstants(today, t, ZONE)].filter(iso => Date.parse(iso) <= limit);
  return all.length ? all[all.length - 1] : null;
}

// A bound of the printed range: date and/or time; a date alone is the
// start (or with end, the last minute) of that day, a time alone today.
export function readBound(date, time, now, end = false) {
  const d = normDate(date), t = normTime(time);
  if (d === null || t === null || (!d && !t)) return null;
  const at = wallToInstants(d || dateText(now), t || (end ? '23:59:59' : '00:00'), ZONE);
  return at.length ? at[end ? at.length - 1 : 0] : null;
}

// A typed message number ("w1-7") as stored ("W1-007"); anything else as typed.
export function normalizeRef(text) {
  const t = String(text ?? '').trim();
  const n = parseNumber(t);
  return n ? formatNumber(n.prefix, n.seq) : t.toUpperCase();
}

// The messages offered for the Bezug: the live messages of this operation
// (msgs) except the one being edited (excludeId), newest first. Typed text
// filters them as the book's search does (number, Betreff, Inhalt,
// Funkstelle, …); a message whose number is the typed one ("w1-3" or
// just "3" = W1-003) comes first, then those whose number contains it, then the
// rest. At most `limit`; total = all that match.
export function refChoices(msgs, query, { excludeId = null, limit = 50 } = {}) {
  const q = String(query ?? '').trim().toLowerCase();
  const exactNo = q ? normalizeRef(q) : '';
  const seq = /^\d{1,6}$/.test(q) ? Number(q) : null;
  const exact = m => m.number === exactNo || m.seq === seq;
  const rank = m => (!q ? 2 : exact(m) ? 0 : m.number.toLowerCase().includes(q) ? 1 : 2);
  const hits = liveMessages(msgs).filter(m => m.id !== excludeId && (exact(m) || matchesQuery(m, q))).reverse();
  const ranked = hits.map((m, i) => [rank(m), i, m]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  return { items: ranked.slice(0, limit), total: ranked.length };
}

// Drafts from before date and time were split hold "2026-10-07 14:05" in
// `time`; Stichzeit and Aufgabezeit may hold a date too. A time typed in
// another spelling ("1405", "14.05": the field turns it into 14:05 only when
// it is left, the draft can be saved before) is normalised; text that can't
// be read is kept as typed, so the warning at the field shows it.
export function upgradeForm(f) {
  const out = { ...FORM_DEFAULTS, ...f };
  delete out.zone; // drafts from before the zone choice was dropped (#153)
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}:\d{2})/.exec(out.time || '');
  if (m && !out.date) Object.assign(out, { date: m[1], time: m[2].padStart(5, '0') });
  for (const k of ['stichzeit', 'origFiled']) {
    const raw = String(out[k] ?? '');
    const t = normTime(raw) ?? /(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(raw);
    out[k] = typeof t === 'string' ? t : t ? `${t[1].padStart(2, '0')}:${t[2]}` : raw;
  }
  return out;
}

const isBlankText = v => !String(v ?? '').trim();

// The time of the form (message or comment): { ts } or { ts: null, error }.
// An edited record keeps its stored time while the fields still show it.
function formTime(form, now) {
  const keptTs = form.ts && form.date === dateText(form.ts) && form.time === clockText(form.ts) ? form.ts : null;
  const ts = keptTs || readDateTime(form.date, form.time, now);
  if (ts) return { ts };
  const error = normDate(form.date) === null ? 'Datum als JJJJ-MM-TT, zum Beispiel 2026-10-08'
    : isBlankText(form.time) ? 'Uhrzeit fehlt'
      : normTime(form.time) === null ? 'Uhrzeit als HH:MM, zum Beispiel 14:05'
        : wallToInstants(normDate(form.date) || dateText(now), '12:00', ZONE).length
          ? `Diese Uhrzeit gibt es nicht: bei der Zeitumstellung springt die Uhr von 02:00 auf 03:00. Bitte 03:00 oder später (oder 01:59 oder früher) eintragen`
          : 'Datum gibt es nicht. Bitte als JJJJ-MM-TT eintragen, zum Beispiel 2026-10-08';
  return { ts: null, error };
}

// Form -> { fields, errors, fieldErrors, warnings, fieldWarnings }: fields for
// model.newMessage()/editMessage(); fieldErrors (German, by form field:
// time, from, to, subject, text, stichzeit, origFiled) block saving and are
// shown at the field, errors is the same as a list; warnings only ask
// before saving (missing Funkstelle, a time far off); the read-back is
// optional and never asked for.
// byNumber: the operation's messages by number, to link the Bezug.
// editing: an edit of a stored message (no time warnings); keepText: its stored
// Inhalt, which passes the length limit while unchanged.
export function formToFields(form, { now, byNumber = new Map(), editing = false, keepText = null }) {
  const fieldErrors = {};
  const { ts, error } = formTime(form, now);
  if (error) fieldErrors.time = error;
  // Stichzeit/Aufgabezeit show no date: the stored one is kept only while the
  // message's own date and time are the stored ones too (a moved message
  // would keep a time of the old day); otherwise it is read again against
  // the new message time.
  const sameMessageTime = !!form.ts && ts === form.ts;
  const keep = (stored, time) => (stored && sameMessageTime && time === clockText(stored) ? stored : null);
  if (isBlankText(form.from)) fieldErrors.from = 'Absender fehlt: wer gibt die Meldung auf?';
  if (isBlankText(form.to)) fieldErrors.to = 'Adressat fehlt: für wen ist die Meldung?';
  if (isBlankText(form.subject)) fieldErrors.subject = 'Betreff fehlt';
  if (isBlankText(form.text)) fieldErrors.text = 'Inhalt fehlt';
  let stichzeit = null;
  if (form.type === 'lagemeldung' && !isBlankText(form.stichzeit)) {
    stichzeit = keep(form.stichzeitTs, form.stichzeit) || readClock(form.stichzeit, ts || now);
    if (!stichzeit) fieldErrors.stichzeit = 'Stichzeit als Uhrzeit (HH:MM)';
  }
  let filed = null;
  if (!isBlankText(form.origFiled)) {
    filed = keep(form.origFiledTs, form.origFiled) || readClock(form.origFiled, ts || now);
    if (!filed) fieldErrors.origFiled = 'Aufgabezeit als Uhrzeit (HH:MM)';
  }
  // Bezug: a number of this operation links the message, anything else is
  // kept as typed (e.g. a number of another station).
  const refNumber = normalizeRef(form.ref);
  const refMsg = refNumber ? byNumber.get(refNumber) : null;
  const fields = messageFields({
    direction: form.direction,
    ts: ts || now,
    channel: form.channel,
    radio: { freq: form.freq, via: form.via },
    peer: form.channel === 'funk' ? form.peer : '',
    type: form.type,
    priority: form.priority,
    from: parseParty(form.from),
    to: parseParty(form.to),
    distribution: String(form.distribution ?? '').split(/[,;]/),
    subject: form.subject,
    text: form.text,
    stichzeit,
    origin: { station: form.origStation, place: form.origPlace, filed, placeLoc: isBlankText(form.origPlace) ? null : form.origPlaceLoc || null },
    readBack: form.readBack,
    location: form.location || null,
    locationText: form.locationText,
    replyTo: refMsg ? refMsg.id : refNumber ? null : form.replyTo || null,
    refKind: refNumber || form.replyTo ? form.refKind : null,
    refNumber: refMsg ? refMsg.number : refNumber,
    remarks: form.remarks,
  });
  // Unreadable times were replaced above (now / none), and the form asks
  // for more than the model, so the model adds only what is left.
  const errors = Object.values(fieldErrors);
  if (!errors.length) errors.push(...validateMessage(fields, { keepText }));
  // warnings by field too, so the form marks where they come from
  const fieldWarnings = {};
  if (fields.channel === 'funk' && !fields.peer) fieldWarnings.peer = 'Funkstelle fehlt';
  if (ts && !editing) {
    const min = Math.round((Date.parse(now) - Date.parse(ts)) / 60000);
    if (min < -5) fieldWarnings.time = 'Zeit liegt in der Zukunft';
    else if (min > 60) fieldWarnings.time = `Zeit liegt ${min < 120 ? `${min} min` : `${Math.round(min / 60)} h`} zurück (Nachtrag?)`;
  }
  return { fields, errors, fieldErrors, warnings: Object.values(fieldWarnings), fieldWarnings };
}

// An operator comment form -> the same shape as formToFields(): fields for
// model.newComment()/editComment(), fieldErrors at time and ctext (the
// comment text); no warnings. keepText: the stored text of an edited comment.
export function formToComment(form, { now, keepText = null }) {
  const fieldErrors = {};
  const { ts, error } = formTime(form, now);
  if (error) fieldErrors.time = error;
  const fields = commentFields({ ts: ts || now, text: form.commentText, category: form.category });
  const errs = validateComment(fields, { keepText });
  if (errs.length) fieldErrors.ctext = errs.join(', ');
  return { fields, errors: Object.values(fieldErrors), fieldErrors, warnings: [], fieldWarnings: {} };
}

// A stored comment back into the form (editing).
export function commentToForm(c) {
  return { ...FORM_DEFAULTS, kind: 'comment', date: dateText(c.ts), time: clockText(c.ts), ts: c.ts, commentText: c.text, category: c.category || '' };
}

// Has anything of the message been typed yet? (The time is prefilled at
// the first keystroke.) Defaults from the operation don't count; nor does
// the comment mode alone (an empty comment).
export function formIsBlank(f, op) {
  const def = emptyForm(op);
  return ['from', 'to', 'peer', 'subject', 'text', 'remarks', 'distribution', 'locationText', 'ref', 'origStation', 'origPlace', 'origFiled', 'stichzeit', 'commentText', 'category']
    .every(k => isBlankText(f[k]) || f[k] === def[k]) && !f.replyTo;
}

// Field k holds typed input for the comment switch: not blank, and not the
// default of a fresh form of its direction (the own post is in An for
// Eingang, in Von for Ausgang). Esc is stricter: for formIsBlank() only the
// own post in An is empty, so an Ausgang with it still asks.
export function isTyped(f, k, op) {
  return !isBlankText(f[k]) && f[k] !== setDirection(emptyForm(op), f.direction, op)[k];
}

// The way of a stored message (Übermittlung) as form fields: channel,
// frequency, relay and Funkstelle.
export function wayOf(msg) {
  return { channel: msg.channel, freq: msg.radio?.freq || '', via: msg.radio?.via || '', peer: msg.peer || '' };
}

// A stored message back into the form (editing).
export function messageToForm(msg) {
  return {
    ...FORM_DEFAULTS,
    direction: msg.direction, date: dateText(msg.ts), time: clockText(msg.ts), ts: msg.ts, ...wayOf(msg),
    type: msg.type, priority: msg.priority,
    from: partyText(msg.from), to: partyText(msg.to), subject: msg.subject, text: msg.text, readBack: !!msg.readBack,
    stichzeit: clockText(msg.stichzeit), stichzeitTs: msg.stichzeit || null, distribution: (msg.distribution || []).join(', '),
    remarks: msg.remarks || '', origStation: msg.origin?.station || '', origPlace: msg.origin?.place || '',
    origPlaceLoc: msg.origin?.placeLoc || null,
    origFiled: clockText(msg.origin?.filed), origFiledTs: msg.origin?.filed || null, replyTo: msg.replyTo || null,
    refKind: msg.refKind || 'antwort', ref: msg.refNumber || '',
    location: msg.location || null,
    locationText: msg.location ? msg.location.input || msg.location.label || '' : msg.locationText || '',
  };
}

// The form for answering msg: the other direction, sender and recipient
// swapped, same channel and frequency, linked by replyTo.
const REPLY_TYPE = { frage: 'meldung', anforderung: 'meldung', auftrag: 'meldung' };

export function replyForm(msg, op) {
  return {
    ...emptyForm(op),
    direction: msg.direction === 'in' ? 'out' : 'in',
    ...wayOf(msg),
    type: REPLY_TYPE[msg.type] || msg.type, priority: msg.priority,
    from: partyText(msg.to), to: partyText(msg.from),
    subject: msg.subject ? `Antwort: ${msg.subject.replace(/^Antwort: /, '')}` : 'Antwort',
    replyTo: msg.id, refKind: 'antwort', ref: msg.number,
  };
}

// The default Leitstelle of the operation as the An and the way on of a
// forwarding. Frequency and relay go together: with one of them set, an empty
// relay is "direkt", not the relay of the operation; with neither, both stay
// those of a new message.
function forwardDefault(op) {
  return {
    to: op?.fwdTo || '', peer: op?.fwdPeer || '',
    ...(op?.fwdFreq || op?.fwdVia ? { freq: normFreq(op.fwdFreq), via: op.fwdVia || '' } : {}),
  };
}

// The form for passing an incoming message on (Verbindungsstation): a new
// outgoing message with the same Von, Betreff and Inhalt (verbatim, still
// editable), Art, Dringlichkeit, Ort and Verteiler; the Ursprung as recorded,
// else the station it came from and the time it came in; An = the original
// addressee unless that is the own post. prev: the last forwarding of the
// operation (model.lastForwarding()) or null; a Verbindungsstation passes on
// to the same Leitstelle, so its An fills an empty An and its way on
// (Übermittlung) is taken; without it both come from the default Leitstelle
// of the operation (forwardDefault()).
// Linked by replyTo as "Weiterleitung von"; saving it records the original's
// handover (ops.saveNewMessage()).
export function forwardForm(msg, op, prev = null) {
  const own = partyText(msg.to);
  const start = prev ? { to: partyText(prev.to), ...wayOf(prev) } : forwardDefault(op);
  const origin = msg.origin || {};
  const recorded = !!(origin.station || origin.place || origin.filed);
  return {
    ...emptyForm(op),
    ...start,
    direction: 'out',
    type: msg.type, priority: msg.priority,
    from: partyText(msg.from), to: own && own !== (op?.home || '') ? own : start.to,
    subject: msg.subject || '', text: msg.text || '',
    stichzeit: msg.type === 'lagemeldung' ? clockText(msg.stichzeit) : '',
    distribution: (msg.distribution || []).join(', '),
    origStation: recorded ? origin.station || '' : msg.peer || msg.from?.call || '',
    origPlace: origin.place || '', origPlaceLoc: origin.place ? origin.placeLoc || null : null,
    origFiled: clockText(recorded ? origin.filed : msg.ts),
    location: msg.location || null,
    locationText: msg.location ? msg.location.input || msg.location.label || '' : msg.locationText || '',
    replyTo: msg.id, refKind: 'weiterleitung', ref: msg.number,
  };
}

// The next handling step offered as a button in the book: handing over /
// transmitting and the confirmation are explicit; "beantwortet" follows
// from saving a reply (and doesn't stop the handover being recorded).
const STEP_LABELS = {
  in: { forwarded: 'übergeben', acknowledged: 'Übernahme bestätigt' },
  out: { forwarded: 'übertragen', acknowledged: 'Empfang bestätigt' },
};

export function nextStep(msg) {
  const state = nextHandover(msg);
  return state ? { state, label: (STEP_LABELS[msg.direction] || STEP_LABELS.in)[state], done: statusLabel(state, msg.direction) } : null;
}

// Status steps for the detail view: every state of the flow, done or not
// (a handover step is skipped when a later one is recorded without it).
export function statusSteps(msg) {
  const at = new Map(msg.status.map(s => [s.state, s]));
  const next = nextHandover(msg);
  return STATUS_FLOW.map(state => ({
    state, label: statusLabel(state, msg.direction), entry: at.get(state) || null,
    done: at.has(state), skipped: state === 'forwarded' && !at.has(state) && at.has('acknowledged'), next: state === next,
  }));
}

// Counts for the summary above the book.
export function bookSummary(msgs) {
  const live = liveMessages(msgs);
  const open = m => !m.status.some(x => x.state === 'acknowledged');
  const prefixes = [...new Set(live.map(m => m.prefix))].sort();
  const range = prefixes.map(p => {
    const seqs = msgs.filter(m => m.prefix === p).map(m => m.seq);
    return `${p}-${String(Math.min(...seqs)).padStart(3, '0')} bis ${p}-${String(Math.max(...seqs)).padStart(3, '0')}`;
  });
  return {
    total: live.length,
    emergencyOpen: live.filter(m => m.priority === 'emergency' && open(m)).length,
    unacknowledged: live.filter(open).length,
    range,
    // deleted messages keep their number, so they count for gaps too
    gaps: numberGaps(msgs),
  };
}
