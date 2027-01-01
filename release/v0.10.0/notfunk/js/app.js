// Notfunk-Meldebuch: the page. Operations (Einsätze), the message book with
// its entry form, one message in detail, exports and printouts. Design,
// sources and open questions: ../README.md; rules: ../AGENTS.md.
//
// Persistence rules: a message number is taken only by saveNumbered()
// (numbering.js), in the same storage transaction as the message (and the
// "answered" status of the message a reply answers, ops.js), so a failed
// save consumes no number and two tabs never get the same one. Every write
// goes to storage before the UI reports it; a change of a stored message
// (edit, status, attempt, delete, restore) is a compare-and-set on its
// `updated`: a message changed meanwhile in another tab is not overwritten
// but reported (onConflict()). Edits keep the replaced version as a
// revision; deletes are soft and keep the number; the half-typed message is
// kept as a draft (never overwriting another tab's). The header of the
// operation can change in another tab too: a change here writes only its own
// fields, a new message is saved only with the header as stored, and
// adoptOp() takes a newer one over. Nothing here talks to the network.

import { openNotfunkStorage } from './db.js';
import { requestPersistence, ConflictError } from '../../shared/js/storage.js';
import { openStorageWithNotices, offerFallbackMigration } from '../../shared/js/storageui.js';
import { initHelpDialog } from '../../shared/js/helpdialog.js';
import { $, el, fill, alertState, alertButton, focusNext, submitForm, isComposing, rowRoles, tableRoles, revertOnEscape, popover } from '../../shared/js/dom.js';
import { prefGet, prefSet } from '../../shared/js/prefs.js';
import { loadDataFile } from '../../shared/js/data.js';
import { normalizeCall } from '../../shared/js/callbook.js';
import { createCallsignService } from '../../shared/js/callsign-service.js';
import { createCallsignLists } from '../../shared/js/callsignlists.js';
import { createPlacesService } from '../../shared/js/places-service.js';
import { createPlaceLists } from '../../shared/js/placelists.js';
import { formatMHz } from '../../shared/js/repeaters.js';
import { newId, nowIso } from '../../shared/js/time.js';
import { attachCallSearch } from '../../shared/js/callsearch.js';
import { attachRepeaterSearch, loadRepeaterIndex } from '../../shared/js/repeaterui.js';
import { createLocationField, describeLocation } from '../../shared/js/locfield.js';
import { initLocationPanel, loadLocationIndex } from '../../shared/js/locationui.js';
import { locate } from '../../shared/js/location/index.js';
import { notfunkOpenMap, notfunkCloseMap, notfunkRefreshMap, notfunkMapVisible, notfunkMiniMap } from './mapview.js';
import { sourceItem, standDate, trackOnline, mapLinks, repoLink } from '../../shared/js/sources.js';
import { initOffline, setChip, chipState } from '../../shared/js/offline.js';
import {
  DIRECTIONS, CHANNELS, MESSAGE_TYPES, PRIORITIES, REF_KINDS, statusLabel, statusEntry, timeLabel, readBackLabel,
  editMessage, editComment, entryFields, softDelete, restoreDeleted, setStatus, addAttempt, currentStatus, filterMessages,
  repliesTo, forwardsOf, lastForwarding, awaitsForwarding, channelText, fmtVienna, viennaTime, viennaDate, normFreq, fmtFreq, FORWARD_DEFAULT_FIELDS,
  splitEntries, liveComments, withComments, matchesComment, entryLabel,
} from './model.js';
import { isComment, commentEntry } from '../../shared/js/commententry.js';
import { normalizePrefix, PREFIX_RE, nextSeq, formatNumber, counterKey } from './numbering.js';
import { toGeschaeftsbuchCSV, toBackupTexts, checkBackup, combineBackupParts, BACKUP_MAX_BYTES } from './export.js';
import { groupParts, partFileName, partsTooLarge } from '../../shared/js/backup-parts.js';
import { saveNewMessage, saveNewComment, updateMessage, changedFields, editBaseOf, editTarget, draftEditState, applyBackup, patchOperation, writeDraft, clearDraft } from './ops.js';
import {
  emptyForm, setDirection, followHeader, restoreHeader, formToFields, formToComment, formIsBlank, isTyped, messageToForm, commentToForm, replyForm, forwardForm, wayOf, nextStep, statusSteps, bookSummary, partyText,
  readDateTime, readClock, readBound, normDate, normTime, dateText, clockText, upgradeForm, normalizeRef, refChoices,
} from './form.js';
import { blankFormPdf, formPdf } from './paperpdf.js';
import { bookPdf } from './bookpdf.js';
import { pdfOpen } from '../../shared/js/pdf.js';
import { attachDatePicker, attachTimePicker } from './picker.js';
import { createRowCache, syncRows, resetRows } from '../../shared/js/rowcache.js';
import { trackSiteHeaderHeight } from '../../shared/js/stickyhead.js';
import { onPanelOpen, closePanel } from '../../shared/js/panels.js';

const LAST_OP_KEY = 'oe1ebg-notfunk-last-op';

const state = {
  mapFocus: null, // a message to open the book's map at ("Auf der Karte")
  store: null,
  tab: 'active',
  op: null,
  msgs: [],         // the messages of the operation (numbered), deleted ones too
  comments: [],     // its operator comments (no number), deleted ones too
  revisions: [],
  counter: null,
  editing: null, // message or comment being edited (its current version)
  filter: 'all',
  query: '',
  // The callsign lookup (shared/js/callsign-service.js): the Austrian list
  // and the user's own lists; redraws via onCallsigns().
  calls: createCallsignService({ getLang: () => 'de', onChange: () => onCallsigns() }),
  // The user's named places (shared/js/places-service.js, issue #181):
  // offered by the location fields, placed on the map.
  places: createPlacesService({ onChange: () => onPlaces() }),
  locField: null,
  origLocField: null,
  opShown: {},       // per field of the Einsatz panel: what renderOpPanel() last put in (what the operator changed is the difference)
  opUndo: {},        // per field this tab stored since the panel was opened: { before, after } ("Rückgängig")
  stationFields: {}, // 'n' / 'e': the location field of "Standort der Station"
  rptSearch: null,
  callSearches: new Map(), // input -> attachCallSearch() (its hide())
  showErrors: false, // field errors are shown after the first save attempt
  warned: '',        // the warnings already shown once (saving again = save anyway)
  saving: false,
  forUpdate: false,  // the update flow is flushing the draft (offline.js beforeReload)
  noticeKey: null,   // which draft notice #banner shows (conflict / review), so typing does not re-show it
  heldForm: null,    // the form as the held-back draft shows it (readForm() as JSON)
  editStale: false,  // an older edit draft not reviewed yet: nothing is saved or overwritten
  editBase: null,    // { id, fields }: the fields of the version an edit was opened on, kept after a conflict
  saveKey: null,    // { sig, id }: the id a failed save used, kept while the form is unchanged (a retry can't number it twice)
  draftSeen: undefined, // `updated` of the draft this tab last read or wrote (undefined: none); another one = another tab's
  channel: null,
  draftTimer: null,
};

/* ---------------------------------------------------------------- errors */

function showFatal(msg) {
  const b = $('#banner');
  b.textContent = msg;
  b.hidden = false;
}

function showSaveError(err) {
  console.error(err);
  const b = $('#banner');
  fill(b,
    'SPEICHERN FEHLGESCHLAGEN – die Eingabe ist noch im Formular. Bitte sofort sichern („Sichern (JSON)“). ',
    el('small', {}, `(${err && (err.message || err.name) || err})`),
    alertButton('ausblenden', () => { b.hidden = true; }));
  b.hidden = false;
}

// A notice that is no failure (a conflict with another tab, a warning after
// a save that went through): in the banner, with what to do.
function showNotice(...content) {
  const b = $('#banner');
  fill(b, ...content, alertButton('ausblenden', () => { b.hidden = true; }));
  b.hidden = false;
}

// Another tab changed what this one wanted to write: nothing was written
// (compare-and-set), the current data is loaded, the user's input stays.
async function onConflict(what, keeps) {
  try { await reloadMsgs(); } catch (e) { console.warn(e); }
  showNotice(`NICHT GESPEICHERT – ${what} hat sich inzwischen geändert, zum Beispiel in einem anderen Tab oder Fenster. Die aktuelle Fassung ist geladen. `,
    keeps ? 'Ihre Eingabe steht noch im Formular: bitte prüfen und erneut speichern. Das Meldebuch übernimmt dabei nur die Felder, die Sie geändert haben. ' : 'Bitte die Angabe erneut eintragen. ');
}

// aria-live lines are read out on every write: only write real changes.
function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function bookStatus(...content) {
  fill($('#book-status'), el('span', { class: 'ok-mark', 'aria-hidden': 'true' }, '✓'), ...content);
}

/* ---------------------------------------------------------------- clock */

// Austrian local time ("14:53").
function tick() {
  setText($('#clock-local'), viennaTime(nowIso()));
  tickLive();
}

/* ---------------------------------------------------------------- "jetzt" */

// Date and time fields that show the current time and run with the clock
// (class "live") until someone types or picks a value, or, in the message
// form, the message is begun. A live field means "now" when it is saved.
function setLive(input, on) {
  input.classList.toggle('live', on);
  if (on) tickLive();
}

function isLive(input) {
  return input.classList.contains('live');
}

function tickLive() {
  const now = nowIso();
  for (const input of document.querySelectorAll('input.live')) {
    const v = input.classList.contains('dt-date') ? dateText(now) : clockText(now);
    // no input event: the clock writing is no change by the operator
    if (input.value !== v) input.value = v;
  }
}

/* ---------------------------------------------------------------- downloads */

function download(text, name, type) {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function fileStem() {
  const day = nowIso().slice(0, 10);
  return `meldebuch-${state.op.prefix}-${day}`;
}

/* ---------------------------------------------------------------- operations */

async function renderOps() {
  const ops = (await state.store.getAll('operations'))
    .filter(o => (state.tab === 'deleted' ? o.deleted : !o.deleted && (state.tab === 'archived' ? o.archived : !o.archived)))
    .sort((a, b) => (a.created < b.created ? 1 : -1));
  const counts = new Map();
  for (const m of splitEntries(await state.store.getAll('messages')).msgs) if (!m.deleted) counts.set(m.eventId, (counts.get(m.eventId) || 0) + 1);
  const list = $('#op-list');
  if (!ops.length) {
    fill(list, el('li', { class: 'text-body-secondary text-center p-4' }, state.tab === 'active' ? 'Noch keine Einsätze. „+ Neuer Einsatz“ legt einen an.' : 'Leer.'));
    return;
  }
  fill(list, ops.map(op => {
    const open = () => { location.hash = `#/e/${op.id}`; };
    const actions = op.deleted
      ? [el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => updateOp(op, { deleted: null }) }, 'Wiederherstellen')]
      : [
        el('button', { type: 'button', class: 'btn btn-primary', 'aria-label': `„${op.name}“ öffnen`, onclick: open }, 'Öffnen'),
        el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => updateOp(op, { archived: !op.archived }) }, op.archived ? 'Reaktivieren' : 'Archivieren'),
        el('button', {
          type: 'button', class: 'btn btn-outline-secondary danger',
          onclick: () => { if (confirm(`„${op.name}“ in den Papierkorb verschieben? (Lässt sich wiederherstellen.)`)) updateOp(op, { deleted: nowIso() }); },
        }, 'Löschen'),
      ];
    return el('li', {
      class: op.deleted ? 'op-card card' : 'op-card clickable card',
      title: op.deleted ? null : 'Meldebuch öffnen',
      onclick: op.deleted ? null : e => { if (!e.target.closest('button')) open(); },
    },
    el('div', { class: 'card-body py-2 d-flex flex-wrap align-items-center gap-3' },
      el('div', { class: 'grow-text' },
        el('div', { class: 'fs-6 fw-semibold' }, op.name),
        el('div', { class: 'small text-body-secondary' }, `${fmtVienna(op.created).split(' ')[0]} · ${['Station', op.prefix, op.call].filter(Boolean).join(' ')}${op.station ? ` · ${op.station}` : ''} · ${counts.get(op.id) || 0} Meldungen`),
        el('div', { class: 'small text-body-secondary' }, [op.operator && `Op ${op.operator}`, op.home && `für ${op.home}`, op.freq && `${fmtFreq(op.freq)} MHz`, op.via && `via ${op.via}`].filter(Boolean).join(' · '))),
      el('div', { class: 'd-flex flex-wrap gap-2' }, actions)));
  }));
}

// Stores a patch of an operation (patchOperation(): its fields, or a function
// of the operation as stored); another tab's change to other fields stays.
// Resolves to the operation as stored now, null when it could not be stored.
async function updateOp(op, patch) {
  let next = null;
  try {
    next = await patchOperation(state.store, op.id, patch, nowIso());
  } catch (e) {
    showSaveError(e);
  }
  if (next) {
    broadcast({ type: 'ops' });
    await adoptOp(next);
  }
  renderOps();
  return next;
}

// The only place that replaces the open operation: next is a newer version
// of it as stored, changed here or in another tab. The header, the panel and
// the untouched defaults of a new message follow; text being typed and a
// stored message open for an edit stay. An older version (a read that comes
// late) is ignored, unless it is known to have replaced the one shown here:
// replaces = the `updated` a ConflictError expected.
async function adoptOp(next, replaces) {
  const isNewer = () => state.op?.id === next.id && (state.op.updated === replaces || !(next.updated <= state.op.updated));
  if (!isNewer()) return;
  let counter = state.counter;
  if (next.prefix !== state.op.prefix) {
    counter = await state.store.get('counters', counterKey(next.id, next.prefix));
    if (!isNewer()) return;
  }
  const prev = state.op;
  state.op = next;
  state.counter = counter;
  if (!state.editing) {
    const form = readForm();
    const follow = Object.entries(followHeader(form, prev, next));
    for (const [k, val] of follow) $(`#m-${k}`).value = val;
    if (follow.length) state.rptSearch?.refresh();
    // the draft keeps the header its defaults are from (also when every field
    // was typed): a reload must not bring the old defaults back
    if (JSON.stringify(draftHeader(prev)) !== JSON.stringify(draftHeader(next))) scheduleDraft();
    // still the same entry: a retry of its save must not number it again
    if (state.saveKey?.sig === JSON.stringify(form)) state.saveKey.sig = JSON.stringify(readForm());
  }
  renderOpPanel();
  renderFormState();
}

// "+ Neuer Einsatz" and the print range are Bootstrap collapses (panels.js).
function closeNewOp(focusButton) {
  closePanel($('#new-op'), $('#btn-new-op'), focusButton);
}

function fillNewOpForm() {
  const last = JSON.parse(prefGet(LAST_OP_KEY) || '{}');
  $('#n-prefix').value = last.prefix || '';
  $('#n-call').value = last.call || '';
  $('#n-station').value = last.station || '';
  syncStationField('n');
  $('#n-operator').value = last.operator || '';
  $('#n-home').value = last.home || 'Stab';
  $('#n-freq').value = fmtFreq(last.freq || '');
  $('#n-via').value = last.via || '';
  for (const k of FORWARD_DEFAULT_FIELDS) newOpInput(k).value = opText(last, k);
  renderPartyInfo('#n-operator', '#n-operator-info');
  renderPartyInfo('#n-call', '#n-call-info');
  renderPartyInfo('#n-fwd-peer', '#n-fwd-peer-info');
  state.newOpRpt?.refresh();
}

async function createOp() {
  const v = id => $(id).value.trim();
  const prefix = normalizePrefix(v('#n-prefix'));
  const status = $('#new-op-status');
  if (!v('#n-name')) { status.textContent = 'Name des Einsatzes fehlt.'; $('#n-name').focus(); return; }
  if (!PREFIX_RE.test(prefix)) { status.textContent = 'Stationskürzel: 1–6 Buchstaben oder Ziffern, zum Beispiel W1.'; $('#n-prefix').focus(); return; }
  status.textContent = '';
  const now = nowIso();
  // an empty field is left out: never set, not cleared
  const forward = Object.fromEntries(FORWARD_DEFAULT_FIELDS.map(k => [k, readOpText(k, newOpInput(k).value)]).filter(([, text]) => text));
  const op = {
    id: newId(), name: v('#n-name'), prefix, call: normalizeCall(v('#n-call')), station: v('#n-station'), operator: normalizeCall(v('#n-operator')),
    home: v('#n-home'), freq: normFreq(v('#n-freq')), via: normalizeCall(v('#n-via')), exercise: $('#n-exercise').checked, ...forward,
    created: now, updated: now, archived: false, deleted: null,
  };
  try {
    await state.store.tx([{ store: 'operations', put: op }]);
  } catch (e) {
    showSaveError(e);
    return;
  }
  prefSet(LAST_OP_KEY, JSON.stringify({ prefix, call: op.call, station: op.station, operator: op.operator, home: op.home, freq: op.freq, via: op.via, ...forward }));
  closeNewOp(false);
  $('#new-op').reset();
  broadcast({ type: 'ops' });
  location.hash = `#/e/${op.id}`;
}

/* ---------------------------------------------------------------- the operation's header */

// The "Einsatz" panel above the form, like the confirmation log's header:
// changes apply to new messages (stored ones keep what they were saved
// with). The station code is the number prefix: it can only change while
// the operation has no message, so no number is ever ambiguous.
const OP_FIELDS = { name: '#e-name', prefix: '#e-prefix', call: '#e-call', station: '#e-station', operator: '#e-operator', home: '#e-home', freq: '#e-freq', via: '#e-via', fwdTo: '#e-fwd-to', fwdPeer: '#e-fwd-peer', fwdFreq: '#e-fwd-freq', fwdVia: '#e-fwd-via' };
const OP_LABELS = { name: 'Name', prefix: 'Stationskürzel', call: 'Stationsrufzeichen', station: 'Standort der Station (Adresse)', operator: 'Operator', home: 'Für Stelle', freq: 'Frequenz', via: 'Relais', exercise: 'Übung', fwdTo: 'Leitstelle', fwdPeer: 'Leitstelle: Funkstelle', fwdFreq: 'Leitstelle: Frequenz', fwdVia: 'Leitstelle: Relais' };
// The same field in the form of a new operation.
const newOpInput = k => $(OP_FIELDS[k].replace('#e-', '#n-'));
const OP_PANEL_KEY = 'oe1ebg-notfunk-op-open';

// A field of the operation as a value to compare: "Übung" a boolean (missing
// = false), the others text (missing = ''); as the panel shows it; and what is
// stored for a text typed in the panel.
const opValue = (op, k) => (k === 'exercise' ? !!op.exercise : op[k] || '');
const opText = (op, k) => (k === 'freq' || k === 'fwdFreq' ? fmtFreq(op[k] || '') : op[k] || '');
// (fwdPeer as messageFields() stores a Funkstelle: it can be a name)
const OP_NORMALIZE = { prefix: normalizePrefix, call: normalizeCall, operator: normalizeCall, freq: normFreq, via: normalizeCall, fwdPeer: t => t.toUpperCase(), fwdFreq: normFreq, fwdVia: normalizeCall };
const readOpText = (k, text) => (OP_NORMALIZE[k] ? OP_NORMALIZE[k](text.trim()) : text.trim());

function renderOpPanel() {
  const op = state.op;
  for (const [k, sel] of Object.entries(OP_FIELDS)) {
    const input = $(sel);
    // Text being typed stays. A field saved while it has the focus (a pick
    // from a list, Enter) holds what is stored now, so no change is left in it.
    if (document.activeElement !== input) input.value = opText(op, k);
    else if (readOpText(k, input.value) !== opValue(op, k)) continue;
    state.opShown[k] = input.value;
  }
  $('#e-exercise').checked = state.opShown.exercise = !!op.exercise;
  renderExercise();
  syncStationField('e');
  $('#e-prefix').readOnly = state.msgs.length > 0;
  renderPartyInfo('#e-operator', '#e-operator-info');
  renderPartyInfo('#e-call', '#e-call-info');
  renderPartyInfo('#e-fwd-peer', '#e-fwd-peer-info');
  state.opRpt?.refresh();
  setText($('#book-title'), op.name);
  document.title = `${op.name} – Notfunk-Meldebuch`;
  setText($('#op-sum'), [
    op.exercise && 'Übung',
    op.prefix,
    op.call,
    op.station,
    op.operator ? `Op ${op.operator}` : 'Operator fehlt',
    op.home && `für ${op.home}`,
    op.freq && `${fmtFreq(op.freq)} MHz`,
    op.via && `via ${op.via}`,
  ].filter(Boolean).join(' · '));
  renderBackupChip();
  $('#op-sum').classList.toggle('text-warning-emphasis', !op.operator);
  updateOpUndo();
}

// An Einsatz flagged "Übung" (op.exercise; missing = not flagged): "ÜBUNG"
// in the page header (a fixed place, next to the status chips) and the
// reminder under the Inhalt, read by screen readers as part of the Inhalt's
// description (not announced on every change). The stored text stays as
// typed: nothing is added to it.
function renderExercise() {
  const on = !!state.op?.exercise;
  $('#st-exercise').hidden = !on;
  $('#m-exercise').hidden = !on;
  $('#m-text').setAttribute('aria-describedby', on ? 'm-text-5w m-exercise m-text-err' : 'm-text-5w m-text-err');
}

// "Rückgängig" in the Einsatz panel: the changes of the header stored here
// since the panel was opened (or the book loaded with it open). Each field
// has the value that its first change here replaced, so what another tab
// changed is not undone: neither other fields nor a later change of the same
// one. The Stationskürzel is not part of it once messages use it.
function takeOpUndo() {
  state.opUndo = {};
}

function opUndoPatch(op) {
  return Object.fromEntries(Object.entries(state.opUndo)
    .filter(([k, u]) => opValue(op, k) === u.after && u.before !== u.after && !(k === 'prefix' && state.msgs.length))
    .map(([k, u]) => [k, u.before]));
}

function updateOpUndo() {
  $('#btn-op-undo').disabled = !state.op || !Object.keys(opUndoPatch(state.op)).length;
}

async function undoOp() {
  const stored = await storeHeader(opUndoPatch);
  if (!stored) return;
  takeOpUndo();
  updateOpUndo();
  if (Object.keys(stored).length) bookStatus(`Einsatz zurückgesetzt: ${opLabels(stored)}`);
}

// What the operator changed in the panel since renderOpPanel() filled it:
// only that is stored, the other fields may have changed in another tab.
async function saveOpPanel() {
  const fields = { exercise: $('#e-exercise').checked }, shown = { exercise: state.opShown.exercise };
  for (const [k, sel] of Object.entries(OP_FIELDS)) {
    fields[k] = readOpText(k, $(sel).value);
    shown[k] = readOpText(k, state.opShown[k]);
  }
  const changes = changedFields(fields, shown);
  $('#op-status').textContent = '';
  if (!changes.name) delete changes.name;
  if ('prefix' in changes && !PREFIX_RE.test(changes.prefix)) {
    $('#op-status').textContent = 'Stationskürzel: 1–6 Buchstaben oder Ziffern, zum Beispiel W1.';
    delete changes.prefix;
  }
  if (!Object.keys(changes).length) { renderOpPanel(); return; }
  const undo = state.opUndo;
  const stored = await storeHeader(() => changes);
  if (!stored) return; // (the error is shown, the text stays)
  for (const [k, { before, after }] of Object.entries(stored)) undo[k] = { before: undo[k]?.after === before ? undo[k].before : before, after };
  updateOpUndo();
  if (Object.keys(stored).length) bookStatus(`Einsatz geändert: ${opLabels(stored)}`);
}

const opLabels = stored => Object.keys(stored).map(k => OP_LABELS[k]).join(', ');

// Stores fields of the header: change(cur) gives them for the operation as
// stored. Resolves to what was stored, { field: { before, after } }, null when
// the save failed. A new Stationskürzel is not stored if a message uses the
// old one (perhaps one of another tab, so the messages are read again).
async function storeHeader(change) {
  let before, patch;
  const next = await updateOp(state.op, cur => {
    before = cur;
    patch = change(cur);
    return patch;
  });
  if (!next) return null;
  if ('prefix' in patch && next.prefix !== patch.prefix) {
    delete patch.prefix;
    $('#op-status').textContent = 'Das Stationskürzel ist schon in Meldungsnummern verwendet und bleibt.';
    await reloadMsgs();
  }
  return Object.fromEntries(Object.keys(patch).map(k => [k, { before: opValue(before, k), after: patch[k] }]));
}

// Completion on the callsign and relay fields of an operation (the
// "+ Neuer Einsatz" form and the Einsatz panel), as in the confirmation
// log's header: operators from earlier operations and the callsign list,
// relays from the ÖVSV list (a pick also sets the frequency).
async function recentOperators() {
  const ops = (await state.store.getAll('operations')).filter(o => o.operator && !o.deleted)
    .sort((a, b) => (a.updated < b.updated ? 1 : -1));
  const seen = new Set();
  return ops.filter(o => !seen.has(o.operator) && seen.add(o.operator)).map(o => ({ call: o.operator, title: o.name }));
}

// The station callsigns of earlier operations, most recent first.
async function recentStationCalls() {
  const ops = (await state.store.getAll('operations')).filter(o => o.call && !o.deleted)
    .sort((a, b) => (a.updated < b.updated ? 1 : -1));
  const seen = new Set();
  return ops.filter(o => !seen.has(o.call) && seen.add(o.call)).map(o => ({ call: o.call, title: o.name }));
}

function attachOpLookups(prefix, onChange) {
  // a callsign field: the same callsign search everywhere; recent (optional):
  // reads the callsigns offered first when the field gets the focus
  const attachCall = (field, recent) => {
    const input = $(`#${prefix}-${field}`);
    const info = () => renderPartyInfo(`#${prefix}-${field}`, `#${prefix}-${field}-info`);
    let calls = [];
    if (recent) input.addEventListener('focus', async () => { calls = await recent(); });
    attachCallSearch({
      input, pop: $(`#${prefix}-${field}-pop`),
      getCalls: () => state.calls,
      recent: () => calls,
      onPick: () => { info(); onChange(); },
    });
    input.addEventListener('input', info);
  };
  attachCall('operator', recentOperators);
  attachCall('call', recentStationCalls);
  attachCall('fwd-peer');
  // Standort der Station: completed like Ort (addresses and named places);
  // the operation stores the text, the map resolves it again.
  const station = $(`#${prefix}-station`);
  state.stationFields[prefix] = createLocationField({
    input: station, chip: $(`#${prefix}-station-info`), results: $(`#${prefix}-station-pop`),
    places: state.places, onChange: () => {}, onPick: () => { station.dataset.shown = station.value; onChange(); },
  });
  station.addEventListener('input', () => { station.dataset.shown = station.value; });
  // a relay field with the frequency field that a pick sets
  const attachRelay = (viaField, freqField) => {
    const via = $(`#${prefix}-${viaField}`), freq = $(`#${prefix}-${freqField}`);
    return attachRepeaterSearch({
      input: via, pop: $(`#${prefix}-${viaField}-pop`), info: $(`#${prefix}-${viaField}-info`),
      getHeader: () => ({ myGrid: '', repeaterFreq: freq.value }),
      onPick: r => {
        via.value = r.call;
        if (r.out) freq.value = fmtFreq(formatMHz(r.out));
        onChange();
      },
    });
  };
  const relays = [attachRelay('via', 'freq'), attachRelay('fwd-via', 'fwd-freq')];
  return { refresh: () => relays.forEach(r => r.refresh()) };
}

// The station field's info line follows a value put in from elsewhere (the
// stored operation, another tab, "Rückgängig"); typing resolves by itself.
function syncStationField(prefix) {
  const input = $(`#${prefix}-station`);
  const field = state.stationFields[prefix];
  if (!field || input.dataset.shown === input.value) return;
  input.dataset.shown = input.value;
  field.clear();
  if (input.value.trim()) field.refresh();
}

function initOpPanel() {
  state.opRpt = attachOpLookups('e', saveOpPanel);
  const panel = $('#op-panel');
  panel.open = prefGet(OP_PANEL_KEY) === '1';
  panel.addEventListener('toggle', () => {
    prefSet(OP_PANEL_KEY, panel.open ? '1' : '');
    if (panel.open) { takeOpUndo(); updateOpUndo(); }
  });
  $('#btn-op-undo').addEventListener('click', undoOp);
  const form = $('#op-form');
  form.addEventListener('change', saveOpPanel);
  // Esc in a field: back to the value it had when it got the focus (open
  // suggestion lists take Esc first). The reverted field has no change of the
  // operator any more, so the change/blur after it saves nothing.
  revertOnEscape(form, { onRevert: () => renderOpPanel() });
  // A field that another tab changed while it had the focus here: if nothing
  // was typed in it, it shows the new value when it is left.
  form.addEventListener('focusout', ev => {
    const k = Object.keys(OP_FIELDS).find(f => OP_FIELDS[f] === `#${ev.target.id}`);
    if (k && state.op && ev.target.value === state.opShown[k] && ev.target.value !== opText(state.op, k)) renderOpPanel();
  });
  form.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || isComposing(ev) || ev.target.tagName !== 'INPUT') return;
    ev.preventDefault();
    // Enter = next field; from the last one on to the message form.
    if (!focusNext(form, ev.target)) { saveOpPanel(); $('#m-from').focus(); }
  });
}

/* ---------------------------------------------------------------- views */

function showView(id) {
  for (const v of ['#view-ops', '#view-book', '#view-msg']) $(v).hidden = v !== id;
  if (id !== '#view-book') closeMap(); // the map belongs to the book
  renderBackupChip();
}

/* ---------------------------------------------------------------- map */

// "Karte" in the book: the messages of the book's current list (filter
// and search) at their Ort, the own station as the star (mapview.js).
function mapContext(list) {
  return {
    opId: state.op.id,
    msgs: list,
    station: state.op.station,
    call: state.op.call,
    describe: m => ({
      time: viennaTime(m.ts),
      dir: m.direction === 'in' ? '↓' : '↑',
      subject: m.subject || m.text.slice(0, 40),
      status: statusLabel(currentStatus(m), m.direction),
    }),
    hrefOf: m => `#/e/${state.op.id}/m/${m.id}`,
    // a place text counts only if it names a place of the own lists
    // exactly or resolves confidently (as in Confirm)
    resolve: async text => {
      const named = state.places.resolve(text);
      if (named) return named;
      const idx = await loadLocationIndex();
      return idx ? locate(idx, text, { autoSelect: 'high' }).autoSelect : null;
    },
    // texts resolved before are looked up again after the places changed
    resolveKey: state.places.version(),
  };
}

function setMapButton(on) {
  const btn = $('#btn-map');
  btn.classList.toggle('active', on);
  btn.setAttribute('aria-pressed', String(on));
}

function closeMap() {
  if (!notfunkMapVisible()) return;
  notfunkCloseMap();
  setMapButton(false);
}

async function toggleMap() {
  if (notfunkMapVisible()) { closeMap(); return; }
  setMapButton(true);
  await notfunkOpenMap(mapContext(state.bookList || []));
}

// Routes run one after the other, each reading the address when its turn
// comes: a second hashchange must not show the form of an operation whose
// draft is still being read (#335). routeNow() must not wait for route().
let routeChain = Promise.resolve();
function route() {
  routeChain = routeChain.then(routeNow, routeNow);
  return routeChain;
}

async function routeNow() {
  const m = /^#\/e\/([\w-]+)(?:\/m\/([\w-]+))?/.exec(location.hash);
  if (!m) {
    await leaveOp();
    showView('#view-ops');
    renderOps();
    return;
  }
  if (state.op?.id !== m[1]) {
    await leaveOp();
    // The form stays hidden until this operation's draft is in it, also when
    // the address goes from one operation straight to another.
    showView('#view-ops');
    const op = await state.store.get('operations', m[1]);
    if (!op) { location.hash = '#/'; return; }
    state.op = op;
    await loadOp();
    takeOpUndo();
    updateOpUndo();
    await restoreDraft();
  }
  if (m[2]) {
    showView('#view-msg');
    renderDetail(m[2]);
  } else {
    showView('#view-book');
    renderBook();
    // "Auf der Karte" from a message: the book's map, at that message
    // (added to the map's list when the filter or search hides it)
    if (state.mapFocus) {
      const id = state.mapFocus;
      state.mapFocus = null;
      const list = state.bookList || [];
      const msg = state.msgs.find(x => x.id === id);
      setMapButton(true);
      // not awaited: the next route must not wait for the map to load
      notfunkOpenMap(mapContext(msg && !list.includes(msg) ? [...list, msg] : list), id)
        .then(() => $('#map-panel')?.scrollIntoView({ block: 'start' }));
    }
  }
}

async function loadOp() {
  const [msgs, revisions, counter] = await Promise.all([
    state.store.getByEvent('messages', state.op.id),
    state.store.getByEvent('revisions', state.op.id),
    state.store.get('counters', counterKey(state.op.id, state.op.prefix)),
  ]);
  // the one split: everything that numbers, counts, maps or refers reads state.msgs
  ({ msgs: state.msgs, comments: state.comments } = splitEntries(msgs));
  state.revisions = revisions;
  state.counter = counter;
  renderOpPanel();
}

async function leaveOp() {
  if (!state.op) return;
  await flushDraft();
  state.op = null;
  state.msgs = [];
  state.comments = [];
  renderExercise();
  setEditing(null);
  // the status line is about this Einsatz (and may offer to forward one of its messages)
  fill($('#book-status'));
  document.title = 'Notfunk-Meldebuch';
}

async function reloadMsgs() {
  if (!state.op) return;
  await loadOp();
  renderBackupChip();
  if (!$('#view-book').hidden) renderBook();
  dropStaleOffer();
  const m = /\/m\/([\w-]+)/.exec(location.hash);
  if (m && !$('#view-msg').hidden) renderDetail(m[1]);
}

/* ---------------------------------------------------------------- the entry form */

function radioGroup(container, name, options) {
  fill(container, Object.entries(options).flatMap(([value, label], i) => {
    const r = el('input', { type: 'radio', class: 'btn-check', name, value, id: `${name}-${value}` });
    r.addEventListener('change', onFormChange);
    r.addEventListener('keydown', ev => radioKey(ev, [...container.querySelectorAll('input')]));
    return [r, el('label', { class: 'btn', for: r.id, title: `Taste ${i + 1}` }, label)];
  }));
}

// Digits pick the n-th option of a radio group (like the confirmation log).
function radioKey(ev, radios) {
  if (!/^[1-9]$/.test(ev.key) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const pick = radios[Number(ev.key) - 1];
  if (!pick) return;
  ev.preventDefault();
  pick.checked = true;
  pick.focus();
  onFormChange();
}

function radioValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value || '';
}

function setRadio(name, value) {
  for (const r of document.querySelectorAll(`input[name="${name}"]`)) r.checked = r.value === value;
}

function readForm() {
  const v = id => $(id).value;
  return {
    direction: radioValue('m-dir'), date: isLive($('#m-date')) ? '' : v('#m-date'), time: isLive($('#m-time')) ? '' : v('#m-time'), channel: radioValue('m-channel'),
    freq: v('#m-freq'), via: v('#m-via'), type: v('#m-type'), priority: radioValue('m-prio'),
    from: v('#m-from'), to: v('#m-to'), peer: v('#m-peer'), subject: v('#m-subject'), text: v('#m-text'), readBack: $('#m-readback').checked,
    stichzeit: v('#m-stichzeit'), distribution: v('#m-distribution'), remarks: v('#m-remarks'),
    origStation: v('#m-orig-station'), origPlace: v('#m-orig-place'), origPlaceLoc: state.origLocField?.get() || null, origFiled: v('#m-orig-filed'),
    refKind: v('#m-ref-kind') || 'antwort', ref: v('#m-ref'),
    replyTo: $('#msg-form').dataset.replyTo || null,
    ...keptTimes(),
    location: state.locField?.get() || null, locationText: v('#m-loc'),
    kind: commentForm.on() ? 'comment' : 'message', commentText: v('#m-ctext'), category: commentForm.category(),
  };
}

// The operator comment mode of the form (shared/js/commententry.js): "!"
// first in Von or Funkstelle, or the switch "Meldung | Kommentar" above the
// form; the message fields are hidden (CSS .m-only / .c-only), the comment
// text and the categories (digits 1–5) are shown. Backspace in the empty
// comment or Esc goes back. Created in initForm().
let commentForm = null;

// A refused switch (commentEntry's refuse): for "!" under the field it was
// typed in, for the switch next to it; brought into view with the smallest
// scroll, the focus stays where it is (as in Confirm, issue #361). '' clears.
function showModeRefusal(msg, input) {
  for (const n of document.querySelectorAll('#msg-form .mode-warn')) setText(n, '');
  if (!msg) return;
  const slot = input ? $(`#msg-form .mode-warn[data-for="${input.id}"]`) : $('#m-mode-warn');
  // the field's suggestion list opens below it and would cover the reason
  state.callSearches.get(input)?.hide();
  slot.textContent = msg;
  scrollClearOfSaveRow(slot);
}

// Brings a part of the form into view with the smallest scroll; on the phone
// not under the sticky save row.
function scrollClearOfSaveRow(node) {
  node.scrollIntoView({ block: 'nearest' });
  const bar = $('#msg-form .form-actions');
  const over = getComputedStyle(bar).position === 'sticky' ? node.getBoundingClientRect().bottom - bar.getBoundingClientRect().top : 0;
  if (over > 0) window.scrollBy(0, over + 4);
}

// The stored times of an edited message (form.js keeps them while the
// fields still show them), on the form element.
const KEPT_TIMES = ['ts', 'stichzeitTs', 'origFiledTs'];

function keptTimes() {
  const ds = $('#msg-form').dataset;
  return Object.fromEntries(KEPT_TIMES.map(k => [k, ds[k] || null]));
}

function writeForm(form) {
  const f = upgradeForm(form);
  setRadio('m-dir', f.direction);
  setRadio('m-channel', f.channel);
  setRadio('m-prio', f.priority);
  const set = (id, val) => { $(id).value = val ?? ''; };
  set('#m-date', f.date); set('#m-time', f.time);
  // a new message without a time yet: date and time run with the clock
  const live = !f.date && !f.time && !f.ts;
  setLive($('#m-date'), live);
  setLive($('#m-time'), live);
  set('#m-freq', fmtFreq(f.freq)); set('#m-via', f.via); set('#m-type', f.type);
  set('#m-from', f.from); set('#m-to', f.to); set('#m-peer', f.peer); set('#m-subject', f.subject); set('#m-text', f.text);
  set('#m-stichzeit', f.stichzeit); set('#m-distribution', f.distribution); set('#m-remarks', f.remarks);
  set('#m-orig-station', f.origStation); set('#m-orig-filed', f.origFiled);
  set('#m-ref-kind', f.refKind || 'antwort'); set('#m-ref', f.ref);
  $('#m-readback').checked = !!f.readBack;
  if (f.replyTo) $('#msg-form').dataset.replyTo = f.replyTo;
  else delete $('#msg-form').dataset.replyTo;
  for (const k of KEPT_TIMES) {
    if (f[k]) $('#msg-form').dataset[k] = f[k];
    else delete $('#msg-form').dataset[k];
  }
  if (state.locField) {
    // A stored resolution is restored as it was (edit, draft), not resolved again.
    $('#m-loc').value = f.locationText || '';
    if (f.location) state.locField.set(f.location);
    else { state.locField.clear(); if (f.locationText) state.locField.refresh(); }
  }
  if (state.origLocField) {
    $('#m-orig-place').value = f.origPlace || '';
    if (f.origPlaceLoc) state.origLocField.set(f.origPlaceLoc);
    else state.origLocField.clear();
  } else {
    set('#m-orig-place', f.origPlace);
  }
  $('#m-more').open = !!(f.ref || f.distribution || f.remarks || f.origStation || f.origPlace || f.origFiled);
  commentForm.set(f.kind === 'comment');
  $('#m-ctext').value = f.commentText;
  commentForm.setCategory(f.category);
  showModeRefusal('');
  state.rptSearch?.refresh();
  state.showErrors = false;
  state.warned = '';
  hideBars();
  renderFormState();
  growText();
}

// Number preview, edit/reply state, the fields that depend on others.
function renderFormState() {
  const f = readForm();
  const editing = state.editing;
  const comment = f.kind === 'comment';
  if (!editing && formIsEmpty(f)) clearForwardRefused();
  setText($('#form-title'), comment ? (editing ? 'Kommentar bearbeiten' : 'Neuer Kommentar') : editing ? 'Meldung bearbeiten' : 'Neue Meldung');
  // a comment takes no number: the next one shown stays where it is
  setText($('#form-number'), comment ? 'ohne Nummer' : editing ? editing.number : `→ ${previewNumber()}`);
  setText($('#form-station'), state.op.call ? `Station ${state.op.call} · ` : '');
  setText($('#form-op'), state.op.operator || 'Operator fehlt');
  $('#form-op').classList.toggle('text-warning-emphasis', !state.op.operator);
  // the Bezug: a number of this operation shows what it refers to
  const refNo = normalizeRef(f.ref);
  const refMsg = refNo && state.msgs.find(m => m.number === refNo && !m.deleted);
  const chip = $('#form-reply');
  chip.hidden = !refNo;
  if (refNo) {
    fill(chip, `${REF_KINDS[f.refKind] || REF_KINDS.antwort} ${refNo} `,
      el('button', { type: 'button', class: 'btn btn-link p-0', 'aria-label': `Bezug auf ${refNo} entfernen`, onclick: () => { delete $('#msg-form').dataset.replyTo; $('#m-ref').value = ''; onFormChange(); } }, '✕'));
  }
  setText($('#m-ref-info'), !refNo ? '' : refMsg ? `${refMsg.number}: ${refMsg.subject || refMsg.text.slice(0, 50)}` : 'nicht in diesem Einsatz – wird als Text gespeichert');
  setText($('#btn-save'), editing ? `Änderung speichern ⇧⏎` : comment ? 'Kommentar speichern ⇧⏎' : `Speichern als ${previewNumber()} ⇧⏎`);
  for (const n of document.querySelectorAll('#msg-form .lage-only')) n.hidden = f.type !== 'lagemeldung';
  for (const n of document.querySelectorAll('#msg-form .radio-only')) n.hidden = f.channel !== 'funk';
  $('#msg-form').classList.toggle('urgent', !comment && f.priority === 'emergency');
  $('#msg-form').classList.toggle('editing', !!editing);
  // the words that depend on the direction
  setText($('#m-time-label'), comment ? 'Zeit' : timeLabel(f.direction));
  setText($('#m-readback-label'), readBackLabel(f.direction));
  $('#m-peer').title = f.direction === 'out' ? 'Empfangende Funkstation' : 'Übermittelnde Funkstation';
  renderPartyInfo('#m-peer', '#m-peer-info');
  renderPartyInfo('#m-orig-station', '#m-orig-station-info');
  if (state.showErrors) showFieldErrors(check(f).fieldErrors);
}

// The form checked as it would be saved (a message or a comment).
function check(f = readForm()) {
  const keepText = state.editing ? state.editing.text : null;
  if (f.kind === 'comment') return formToComment(f, { now: nowIso(), keepText });
  return formToFields(f, { now: nowIso(), byNumber: new Map(state.msgs.filter(m => !m.deleted).map(m => [m.number, m])), editing: !!state.editing, keepText });
}

// Errors at the fields (German), aria-invalid on the inputs.
const ERROR_INPUTS = { time: '#m-time', ctext: '#m-ctext', from: '#m-from', to: '#m-to', subject: '#m-subject', text: '#m-text', stichzeit: '#m-stichzeit', origFiled: '#m-orig-filed' };

function showFieldErrors(errs) {
  for (const [k, sel] of Object.entries(ERROR_INPUTS)) {
    const msg = errs[k] || '';
    setText(document.querySelector(`#msg-form .ferr[data-field="${k}"]`), msg);
    for (const node of k === 'time' ? [$('#m-date'), $(sel)] : [$(sel)]) {
      if (msg) node.setAttribute('aria-invalid', 'true');
      else node.removeAttribute('aria-invalid');
    }
  }
}

// Warnings at the fields they come from (like the errors, in the warning
// colour), while the bar "Vor dem Speichern prüfen" is shown; hiding the
// bar clears them (an observer, so every way of hiding it does).
const WARN_INPUTS = { time: ['#m-date', '#m-time'], peer: ['#m-peer'] };

function showFieldWarnings(warns = {}) {
  for (const [k, sels] of Object.entries(WARN_INPUTS)) {
    setText(document.querySelector(`#msg-form .fwarn[data-warn="${k}"]`), warns[k] || '');
    for (const sel of sels) {
      if (warns[k]) $(sel).dataset.warned = 'true';
      else delete $(sel).dataset.warned;
    }
  }
}

// The message text grows with what is typed.
function growText() {
  const t = $('#m-text');
  t.style.height = '';
  if (t.scrollHeight > t.clientHeight) t.style.height = `${t.scrollHeight + 2}px`;
}

function hideBars() {
  $('#warn-bar').hidden = true;
  $('#discard-bar').hidden = true;
}

// The info line under Von/An and the operator fields: what the callsign
// lists say about a callsign in it (the list is named when it is not the
// Austrian one).
function renderPartyInfo(inputSel, infoSel) {
  const info = $(infoSel);
  const text = $(inputSel).value.trim();
  const call = /\/\s*([A-Za-z0-9/]+)$/.exec(text)?.[1] || (!/\s/.test(text) ? text : '');
  const e = call ? state.calls.entry(normalizeCall(call)) : null;
  info.className = e ? 'ac-info known' : 'ac-info';
  const bits = [e?.call, e?.name, e?.qth, e && !e.name && !e.qth ? e.note : ''].filter(Boolean).join(' · ');
  setText(info, e ? `${bits}${e.source ? ` (aus „${e.source}“)` : ''}` : '');
}

function previewNumber() {
  return formatNumber(state.op.prefix, nextSeq(state.counter, state.msgs, state.op.prefix));
}

function onFormChange(ev) {
  // Date and time run with the clock until the message is begun (the
  // first keystroke in any other field): then they stay at that moment,
  // with the date, and can be corrected.
  const d = $('#m-date'), t = $('#m-time');
  if (isLive(t) && ev?.target && ev.target !== t && ev.target !== d && !formIsBlank(readForm(), state.op)) {
    tickLive();
    setLive(d, false);
    setLive(t, false);
  }
  if (ev?.target?.id === 'm-text') growText();
  if (!$('#warn-bar').hidden) { $('#warn-bar').hidden = true; state.warned = ''; }
  renderFormState();
  scheduleDraft();
}

// The form changed: its draft is stored shortly after the last change.
function scheduleDraft() {
  clearTimeout(state.draftTimer);
  state.draftTimer = setTimeout(flushDraft, 600);
}

function formIsEmpty(f) {
  return formIsBlank(f, state.op);
}

// flushDraft() resolves true when the draft is safe (saved, or nothing to
// save) and false when it is not (storage error, conflict with another tab's
// draft): a string says why (shown by the update flow, shared/js/offline.js).
// An older draft held back for review is stored already: true while the form
// is unchanged since, else a message.
// Draft writes run one after the other, each reading the form and the token
// (draftSeen) when its turn comes: a debounce that fires during a save, or
// the clear after it, can't work with a stale token and leave the saved
// message's draft behind (it would come back on the next load).
// The message an edit is on, with the version it was opened on (editBase).
function setEditing(msg, savedBase = null) {
  state.editStale = false;
  state.editing = msg;
  state.editBase = msg ? editBaseOf(msg, savedBase) : null;
  markEditing();
}

// The book row of the message in the form gets `row-editing` (one at a
// time); rows are cached, so the class follows the state, not the build.
let editingRow = null;
function markEditing() {
  editingRow?.classList.remove('row-editing');
  editingRow = (state.editing && bookRows.get(state.editing.id)?.node) || null;
  editingRow?.classList.add('row-editing');
}

// What a draft keeps of the header: the values its untouched defaults are
// from (restoreHeader() in form.js follows them when the draft comes back).
function draftHeader(op) {
  return { freq: op.freq ?? '', via: op.via ?? '', home: op.home ?? '' };
}

let draftChain = Promise.resolve();
function flushDraft() {
  clearTimeout(state.draftTimer);
  draftChain = draftChain.then(flushDraftNow, flushDraftNow);
  return draftChain;
}

async function flushDraftNow() {
  // an older draft waiting for the user's review is left as it is (a new write would look current)
  if (state.editStale) {
    // the held-back draft is what is stored and what the form shows: nothing
    // is at risk until the user types something else
    if (JSON.stringify(readForm()) === state.heldForm) return true;
    if (state.forUpdate) reviewDraft(); // the notice is shown again if another message replaced it
    return staleResult();
  }
  if (!state.op || $('#view-book').hidden && $('#view-msg').hidden) return true;
  const f = readForm();
  const empty = formIsEmpty(f) && !state.editing;
  const opId = state.op.id;
  try {
    if (empty) {
      // an empty form never removes a draft that another tab wrote
      if (await clearDraft(state.store, opId, state.draftSeen)) state.draftSeen = undefined;
      setText($('#draft-status'), '');
    } else {
      // adoptOp() follows before it replaces state.op: the form's defaults are from state.op
      const draft = { form: f, header: draftHeader(state.op), editingId: state.editing?.id || null, base: state.editing ? state.editBase : null, saved: nowIso() };
      try {
        state.draftSeen = await writeDraft(state.store, opId, draft, state.draftSeen);
      } catch (e) {
        // the draft this tab knew is gone (another tab saved its message and removed it): ours is the only one
        if (!(e instanceof ConflictError) || e.current !== undefined) throw e;
        state.draftSeen = await writeDraft(state.store, opId, draft, undefined);
      }
      setText($('#draft-status'), `✓ Entwurf gesichert ${viennaTime(draft.saved)}`);
    }
    return true;
  } catch (e) {
    if (e instanceof ConflictError) {
      // the notice shows once per conflict (not on every keystroke), and again when the update asks
      if (state.forUpdate || state.noticeKey !== `conflict:${e.actual}`) draftConflict(e);
      return conflictResult(e);
    }
    console.warn('Entwurf nicht gespeichert', e);
    setText($('#draft-status'), 'Entwurf nicht gesichert!');
    return false;
  }
}

// Another tab saved a draft for this operation since this one read it:
// neither is overwritten silently. The user chooses.
// What the two choices do (also offered by the update banner, offline.js):
// keep mine = my text is saved and replaces the other window's draft; take
// the other = its draft replaces what is typed here.
async function keepMyDraft(e) {
  state.noticeKey = null;
  state.draftSeen = e.actual;
  $('#banner').hidden = true;
  await flushDraft();
}
function takeOtherDraft(e) {
  state.noticeKey = null;
  state.draftSeen = e.actual;
  $('#banner').hidden = true;
  applyDraft(e.current);
  setText($('#draft-status'), '✓ Entwurf aus dem anderen Tab geladen');
}
function conflictResult(e) {
  return {
    message: 'Zwei Fenster haben für diesen Einsatz verschiedene Entwürfe (ein Entwurf ist eine noch nicht gespeicherte Meldung). Ihr Text in diesem Fenster ist nicht gesichert. Wählen Sie, welcher Text bleibt: ',
    actions: [
      { label: 'Meinen Text sichern (ersetzt den Entwurf des anderen Fensters)', run: () => keepMyDraft(e) },
      { label: 'Entwurf des anderen Fensters laden (ersetzt meinen Text hier)', run: () => takeOtherDraft(e) },
    ],
    discards: 'Ihr aktueller Text in diesem Fenster geht verloren. Der Entwurf aus dem anderen Fenster bleibt.',
  };
}
function draftConflict(e) {
  state.noticeKey = `conflict:${e.actual}`;
  setText($('#draft-status'), 'Entwurf nicht gesichert: anderer Tab!');
  showNotice('ENTWURF NICHT GESICHERT – In einem anderen Tab oder Fenster liegt ein anderer Entwurf für diesen Einsatz. ',
    alertButton('Meinen Entwurf sichern (ersetzt den anderen)', () => keepMyDraft(e)),
    alertButton('Den anderen Entwurf laden (ersetzt meine Eingabe)', () => takeOtherDraft(e)));
}

// A stored draft into the form. An edit draft keeps the version the edit was
// opened on; one without it (older drafts) is checked against the message:
// its version is unknown, so it is only shown, saving is held back until
// the user has reviewed it (reviewDraft()). A message that is gone: the
// draft is shown as a new message, and the user is told.
function applyDraft(d) {
  const st = draftEditState(d?.editingId ? entryById(d.editingId) : undefined, d);
  setEditing(st.editing, st.base);
  writeForm(d?.form || emptyForm(state.op));
  // an older draft's version is unknown: reviewed unless it holds nothing the message doesn't
  state.editStale = st.stale && draftDiff().length > 0;
  state.heldForm = state.editStale ? JSON.stringify(readForm()) : null;
  if (state.editStale) reviewDraft();
  else if (st.gone) showNotice('ENTWURF – Die Meldung, die dieser Entwurf bearbeitet, gibt es in diesem Einsatz nicht mehr. Der Entwurf steht im Formular. Speichern legt ihn als neue Meldung an. ');
  else if (!d?.editingId && d?.form) draftFollowsHeader(d.header);
}

// A draft of a new message: its untouched defaults follow the header of now,
// as they would have in an open tab (adoptOp()); what the operator typed
// stays, and where the header changed since, the operator is told.
function draftFollowsHeader(header) {
  const form = readForm();
  const { follow, kept } = restoreHeader(form, header, state.op);
  for (const [k, val] of Object.entries(follow)) $(`#m-${k}`).value = val;
  if (Object.keys(follow).length) state.rptSearch?.refresh();
  // stored again with the header of now: what was told once is not told again
  if (JSON.stringify(header) !== JSON.stringify(draftHeader(state.op))) scheduleDraft();
  if (!Object.keys(kept).length) return;
  const label = { freq: 'Frequenz', via: 'Relais', to: 'An', from: 'Von' };
  const list = Object.entries(kept).map(([k, now]) => `${label[k]} ${form[k]} (Einsatz: ${now || 'leer'})`).join(', ');
  state.noticeKey = null;
  showNotice(header
    ? `ENTWURF PRÜFEN – Der Einsatz hat sich geändert, seit das Meldebuch diesen Entwurf gesichert hat. Diese selbst eingetragenen Angaben bleiben: ${list}. Bitte vor dem Speichern prüfen. `
    : `ENTWURF PRÜFEN – Dieser Entwurf stammt aus einer älteren Version. Diese Angaben weichen vom Einsatz ab und bleiben: ${list}. Bitte vor dem Speichern prüfen. `);
}

const FIELD_LABELS = {
  direction: 'Richtung', ts: 'Zeit', channel: 'Übermittlung', radio: 'Frequenz/Relais', peer: 'Funkstelle', type: 'Art', priority: 'Dringlichkeit',
  from: 'Absender', to: 'Adressat', distribution: 'Verteiler', subject: 'Betreff', text: 'Inhalt', stichzeit: 'Stichzeit', origin: 'Ursprung',
  readBack: 'Rücklesen', location: 'Ort', locationText: 'Ort', replyTo: 'Bezug', refKind: 'Bezug', refNumber: 'Bezug', remarks: 'Anmerkungen',
  category: 'Kategorie',
};

// The message changed after this (older) edit draft was saved: say which
// fields differ and let the user choose; nothing is saved before.
function draftDiff() {
  const { staffRef: _ref, ...mine } = check().fields;
  return [...new Set(Object.keys(changedFields(mine, entryFields(state.editing))).map(k => FIELD_LABELS[k] || k))];
}

function applyStaleDraft() {
  state.noticeKey = null;
  state.editStale = false;
  state.editBase = editBaseOf(state.editing);
  $('#banner').hidden = true;
}
function discardStaleDraft() {
  state.noticeKey = null;
  const m = state.editing;
  $('#banner').hidden = true;
  startEdit(m);
  return flushDraft();
}
function staleResult() {
  return {
    message: `Sie haben einen älteren Entwurf zu ${state.editing ? entryLabel(state.editing) : 'einer Meldung'} noch nicht geprüft und seither etwas geändert. Diese Änderung ist nicht gesichert. Wählen Sie: `,
    actions: [
      { label: 'Meinen Text auf die aktuelle Fassung anwenden (wird gesichert)', run: async () => { applyStaleDraft(); await flushDraft(); } },
      { label: 'Entwurf verwerfen, gespeicherte Fassung laden (meine Änderungen gehen verloren)', run: discardStaleDraft },
    ],
    discards: 'Ihre ungesicherten Änderungen an dieser Meldung gehen verloren. Die gespeicherte Fassung bleibt.',
  };
}

function reviewDraft() {
  const cur = state.editing;
  const diff = draftDiff();
  state.noticeKey = `review:${cur.id}:${diff.join(',')}`;
  showNotice(`ENTWURF PRÜFEN – Dieser Entwurf stammt aus einer älteren Version des Werkzeugs. Das Meldebuch weiß nicht, auf welcher Fassung von ${entryLabel(cur)} er beruht. Sie hat sich vielleicht inzwischen geändert, zum Beispiel in einem anderen Tab. Der Entwurf steht im Formular. Das Meldebuch speichert nichts, bevor Sie gewählt haben. Abweichend von der gespeicherten Fassung: ${diff.join(', ') || 'nichts'}. `,
    alertButton('Entwurf auf die aktuelle Fassung anwenden', applyStaleDraft),
    alertButton('Entwurf verwerfen (gespeicherte Fassung laden)', discardStaleDraft));
}

// A draft that can't be read does not keep the form closed. draftSeen then
// stays undefined, so a stored draft is not overwritten or removed: the next
// write is a conflict, and the user chooses.
async function restoreDraft() {
  let d;
  let failed = false;
  try {
    d = await state.store.get('drafts', state.op.id);
  } catch (e) {
    console.warn('Entwurf nicht gelesen', e);
    failed = true;
  }
  state.draftSeen = d ? d.updated ?? null : undefined;
  applyDraft(d);
  setText($('#draft-status'), failed ? 'Entwurf nicht gelesen!' : d ? `✓ Entwurf gesichert ${viennaTime(d.saved)}` : '');
}

// like: a stored message whose direction and way the next form takes instead
// of the form's (after a forwarding: the Eingang it passed on).
function resetForm(like = null) {
  const prev = like ? { direction: like.direction, ...wayOf(like) } : readForm();
  const next = setDirection(emptyForm(state.op), prev.direction, state.op);
  // Direction, channel and frequency usually stay the same for the next
  // message. The frequency of an edited message is that of its own time: after
  // an edit the header's applies.
  next.channel = prev.channel;
  // a comment uses none of the choices made for the next message: they stay
  if (prev.kind === 'comment') for (const k of ['type', 'priority', 'readBack', 'refKind']) next[k] = prev[k];
  if (!state.editing) Object.assign(next, { freq: prev.freq, via: prev.via });
  setEditing(null);
  state.saveKey = null;
  writeForm(next);
}

// Save (⇧⏎, Strg+⏎, the button). Errors block and are shown at the fields;
// warnings ask once (the bar), saving again saves anyway.
async function saveMessage({ anyway = false } = {}) {
  // a second ⇧⏎ while the first save is still running must not save twice
  if (state.saving) return;
  state.saving = true;
  try {
    await saveMessageNow(anyway);
  } finally {
    state.saving = false;
  }
}

async function saveMessageNow(anyway) {
  const status = $('#form-status');
  const form = readForm();
  const now = nowIso();
  const { fields, errors, fieldErrors, warnings, fieldWarnings } = check(form);
  state.showErrors = true;
  showFieldErrors(fieldErrors);
  if (errors.length) {
    status.className = 'form-status err';
    status.textContent = `Nicht gespeichert: ${errors.join(' · ')}`;
    const first = Object.keys(ERROR_INPUTS).find(k => fieldErrors[k]);
    if (first) {
      if (first === 'origFiled') $('#m-more').open = true;
      $(ERROR_INPUTS[first]).focus();
    }
    return;
  }
  const sig = warnings.join('|');
  if (warnings.length && !anyway && state.warned !== sig) {
    state.warned = sig;
    setText($('#warn-list'), warnings.join(' · '));
    $('#discard-bar').hidden = true;
    $('#warn-bar').hidden = false;
    showFieldWarnings(fieldWarnings);
    status.textContent = '';
    return;
  }
  if (state.editing && state.editStale) { reviewDraft(); return; }
  const operator = state.op.operator || '';
  const op = state.op;
  const wasEdit = !!state.editing;
  const comment = form.kind === 'comment';
  // The id of a new message stays the same while the form is unchanged, so a
  // retry after a save whose outcome was lost returns the committed message
  // instead of numbering a second one.
  const formSig = JSON.stringify(form);
  if (state.saveKey?.sig !== formSig) state.saveKey = { sig: formSig, id: newId() };
  let saved;
  try {
    if (wasEdit) {
      // The staff reference is kept with the message, not in the form. The
      // revision holds the record as it was stored when it was replaced.
      // The write is checked against the version the edit was opened on
      // (also after a draft restore), and only what the user changed against
      // it is sent, so a change another tab made is a conflict, never undone.
      const base = state.editBase;
      const { staffRef: _ref, ...all } = fields;
      const changes = changedFields(all, base.fields);
      const edit = comment ? editComment : editMessage;
      saved = await updateMessage(state.store, editTarget(state.editing, base), cur => edit(cur, changes, { revisionId: newId(), operator, now }));
    } else if (comment) {
      // no number: no counter, the next number stays
      saved = await saveNewComment(state.store, { op, fields, commentId: state.saveKey.id, meta: { operator, now } });
    } else {
      // number, message and the "answered" status of a replied-to message: one transaction
      saved = await saveNewMessage(state.store, { op, fields, messageId: state.saveKey.id, meta: { operator, stationCall: op.call || '', now } });
    }
  } catch (e) {
    if (e instanceof ConflictError && e.store === 'operations' && e.current) {
      // another tab changed the header: take it over and save again with it
      await adoptOp(e.current, e.expected);
      if (state.op?.id === op.id) await saveMessageNow(anyway); // (left meanwhile: the draft keeps the entry)
      return;
    }
    if (e instanceof ConflictError) {
      // changed meanwhile: the edit continues on the current version, the input stays
      // (the field values the user opened stay the baseline of "what did I change"; the token moves on)
      if (e.current) {
        state.editing = e.current;
        state.editBase = { ...state.editBase, updated: e.current.updated ?? null };
      }
      await onConflict(state.editing ? entryLabel(state.editing) : 'Die Meldung', true);
      return;
    }
    showSaveError(e);
    return;
  }
  // From here the message is committed: nothing below may make it look
  // unsaved or let a retry number it again. The form is cleared first.
  // After a forwarding, the next message is taken on the side the forwarded
  // one came in: Eingang, its channel and frequency (Verbindungsstation).
  resetForm(saved.refKind === 'weiterleitung' && !wasEdit ? state.msgs.find(x => x.id === saved.replyTo && x.direction === 'in') : null);
  status.className = 'form-status';
  status.textContent = '';
  const notes = [];
  // the draft of the message just saved goes first (queued behind any write in flight)
  await flushDraft();
  try {
    await rememberStations(fields);
  } catch (e) {
    console.warn('Funkstelle nicht für die Vervollständigung gemerkt', e);
    notes.push('Das Meldebuch konnte die Funkstelle nicht für die Vervollständigung merken.');
  }
  try {
    await loadOp();
    renderBook();
    renderBackupChip();
  } catch (e) {
    console.warn('Anzeige nach dem Speichern', e);
    notes.push('Das Meldebuch konnte die Anzeige nicht aktualisieren – bitte die Seite neu laden.');
  }
  // a forwarding marked its original "übergeben" in the same transaction
  const passedOn = !wasEdit && saved.refKind === 'weiterleitung' && state.msgs.find(x => x.id === saved.replyTo && statusEntry(x, 'forwarded')?.note?.includes(saved.number));
  const what = comment ? [saved.category, saved.text].filter(Boolean).join(': ') : saved.subject || saved.text;
  bookStatus(`${entryLabel(saved)} ${wasEdit ? 'geändert (vorige Fassung gespeichert)' : 'gespeichert'}: ${what.slice(0, 60)}${passedOn ? ` · ${passedOn.number} als übergeben vermerkt` : ''}`,
    // a new Eingang: passing it on is one click or Alt+W away (Verbindungsstation);
    // the offer lives as long as this status line
    !wasEdit && awaitsForwarding(saved) ? [' ', el('button', {
      type: 'button', id: 'btn-forward-now', class: 'btn btn-sm btn-outline-primary', 'aria-keyshortcuts': 'Alt+W', title: 'Alt+W',
      'data-id': saved.id,
      // another tab may have passed it on meanwhile: read the store first
      onclick: async ev => {
        const offer = ev.currentTarget;
        try {
          await reloadMsgs();
        } catch (e) {
          console.warn('Meldungen nicht neu geladen', e);
          dropStaleOffer();
        }
        if (offer.isConnected) startForward(state.msgs.find(x => x.id === saved.id) || saved);
      },
    }, 'Jetzt weiterleiten')] : '');
  if (notes.length) showNotice(`${entryLabel(saved)} ist gespeichert. `, ...notes, ' ');
  broadcast({ type: 'msgs', opId: op.id });
  flashRow(saved.id);
  $('#m-from').focus();
}

// Who was heard, per operation, for the completion of the Funkstelle and
// the Ursprungsstation (Von/An are free text, no callsign search).
async function rememberStations(fields) {
  const call = fields.peer;
  if (!call || call === state.op.home) return;
  await state.store.tx([{ store: 'stations', put: { id: `${state.op.id}:${call}`, eventId: state.op.id, text: call, call, last: nowIso() } }]);
}

async function recentStations() {
  const list = state.op ? await state.store.getByEvent('stations', state.op.id) : [];
  return list.sort((a, b) => (a.last < b.last ? 1 : -1));
}

// Esc / "Verwerfen": an empty form is left alone; a filled one asks first
// (the bar: "Verwerfen" or "Weiter erfassen", Esc again = keep). After
// discarding, "Rückgängig" brings it back.
let discardReturn = null;

function askDiscard() {
  const f = readForm();
  // an empty comment: back to a message (as Backspace does), whatever the hidden fields hold
  if (commentForm.on() && !state.editing && !f.commentText.trim() && !f.category) { commentForm.back(); return; }
  if (formIsEmpty(f) && !state.editing) return;
  if (!$('#discard-bar').hidden) { keepEditing(); return; }
  discardReturn = document.activeElement?.closest('#msg-form') ? document.activeElement : $('#m-from');
  $('#warn-bar').hidden = true;
  $('#discard-bar').hidden = false;
  $('#btn-discard-no').focus();
}

function keepEditing() {
  $('#discard-bar').hidden = true;
  (discardReturn || $('#m-from')).focus();
}

function discardForm() {
  const before = readForm();
  const editing = state.editing;
  const editBase = state.editBase;
  $('#discard-bar').hidden = true;
  if (formIsEmpty(before) && !editing) return;
  resetForm();
  flushDraft();
  const status = $('#form-status');
  status.className = 'form-status';
  fill(status, editing ? 'Bearbeitung abgebrochen. ' : 'Eingabe verworfen. ',
    el('button', {
      type: 'button', class: 'btn btn-link p-0',
      onclick: () => { setEditing(editing, editBase); writeForm(before); fill(status); onFormChange(); $('#m-from').focus(); },
    }, 'Rückgängig'));
  $('#m-from').focus();
}

function startEdit(msg) {
  setEditing(msg);
  writeForm(isComment(msg) ? commentToForm(msg) : messageToForm(msg));
  location.hash = `#/e/${state.op.id}`;
  setTimeout(() => $(isComment(msg) ? '#m-ctext' : '#m-subject').focus(), 0);
}

// A stored message or comment of the open operation by id.
function entryById(id) {
  return state.msgs.find(m => m.id === id) || state.comments.find(c => c.id === id);
}

function startReply(msg) {
  setEditing(null);
  writeForm(replyForm(msg, state.op));
  location.hash = `#/e/${state.op.id}`;
  setTimeout(() => $('#m-text').focus(), 0);
}

// Weiterleiten: the incoming message as a new outgoing one (forwardForm()),
// with An and the way on (Übermittlung) of the last forwarding, else of the
// default Leitstelle of the operation as it is now. It is offered next to
// the form (row, status line, Alt+W from a field), so it never replaces
// input: the form says what to do first.
// From the opened message the book view is shown first (route() now, not
// on the later hashchange, which finds it shown), so a refusal is placed and
// scrolled in the visible view (#328).
async function startForward(msg) {
  const book = `#/e/${state.op.id}`;
  if (location.hash !== book) { location.hash = book; await route(); }
  if (!formIsEmpty(readForm()) || state.editing) {
    showForwardRefused(msg);
    return;
  }
  setEditing(null);
  writeForm(forwardForm(msg, state.op, lastForwarding(state.msgs)));
  setTimeout(() => $('#m-to').focus(), 0);
}

// A forwarding refused because the form holds input (#201, #328): in the
// form's status line and in the book's, above the list. Added to the book's
// line, not replacing it: a "Jetzt weiterleiten" offer there stays (Alt+W).
// When the form's line is out of view (a phone, tapping a card further down),
// the book's line is scrolled into view, below the sticky page header (CSS
// scroll-margin-top); the focus stays. Both go when the form is empty again
// (renderFormState).
function showForwardRefused(msg) {
  const text = `${msg.number} nicht weitergeleitet: Im Formular steht eine Eingabe. Erst speichern oder verwerfen, dann weiterleiten.`;
  const status = $('#form-status');
  status.className = 'form-status err';
  fill(status, el('span', { class: 'forward-refused' }, text));
  $('#book-status .forward-refused')?.remove();
  const shown = el('span', { class: 'forward-refused' }, text);
  $('#book-status').append(shown);
  const r = status.getBoundingClientRect();
  if (r.bottom <= ($('#site-header')?.offsetHeight || 0) || r.top >= innerHeight) shown.scrollIntoView({ block: 'nearest' });
}

function clearForwardRefused() {
  const marks = document.querySelectorAll('.forward-refused');
  if (!marks.length) return; // live regions: write only real changes
  for (const n of marks) n.remove();
  const status = $('#form-status');
  if (!status.childNodes.length) status.className = 'form-status';
}

// The status-line offer is made at the save; meanwhile another tab can pass
// the Eingang on. awaitsForwarding() decides, as for the row button.
function dropStaleOffer() {
  const offer = $('#btn-forward-now');
  if (!offer) return;
  const m = state.msgs.find(x => x.id === offer.dataset.id);
  if (!m || awaitsForwarding(m)) return;
  // say what was recorded: an Ausgang, a handover alone, or the takeover
  const done = forwardsOf(state.msgs, m.id).length ? 'weitergeleitet' : statusEntry(m, 'forwarded') ? 'übergeben' : 'übernommen';
  fill($('#book-status'), `${m.number} ist schon ${done}.`);
}

function initForm() {
  radioGroup($('#m-dir'), 'm-dir', { in: '↓ Eingang', out: '↑ Ausgang' });
  radioGroup($('#m-channel'), 'm-channel', CHANNELS);
  radioGroup($('#m-prio'), 'm-prio', PRIORITIES);
  fill($('#m-type'), Object.entries(MESSAGE_TYPES).map(([v, l]) => el('option', { value: v }, l)));
  fill($('#m-ref-kind'), Object.entries(REF_KINDS).map(([v, l]) => el('option', { value: v }, l)));
  const form = $('#msg-form');
  // Direction switch: the own post moves to the other side.
  $('#m-dir').addEventListener('change', () => {
    const f = readForm();
    const prev = f.direction === 'in' ? 'out' : 'in';
    const moved = setDirection({ ...f, direction: prev }, f.direction, state.op);
    $('#m-from').value = moved.from;
    $('#m-to').value = moved.to;
    onFormChange();
  });
  form.addEventListener('input', onFormChange);
  form.addEventListener('change', onFormChange);
  // one way to write a frequency: 145,500
  $('#m-freq').addEventListener('change', () => { $('#m-freq').value = fmtFreq($('#m-freq').value); });
  form.addEventListener('submit', ev => { ev.preventDefault(); saveMessage(); });
  form.addEventListener('keydown', ev => {
    if (isComposing(ev)) return;
    if (ev.key === 'Enter' && (ev.shiftKey || ev.ctrlKey || ev.metaKey)) {
      // ⇧⏎ / Strg+⏎ / ⌘⏎ save from any field; with the warnings shown,
      // saving again saves anyway
      ev.preventDefault();
      saveMessage({ anyway: !$('#warn-bar').hidden });
    } else if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && ev.target.type !== 'checkbox' && !ev.defaultPrevented) {
      ev.preventDefault();
      focusNext(form, ev.target);
    } else if (ev.key === 'Escape' && !ev.defaultPrevented) {
      ev.preventDefault();
      if (!$('#warn-bar').hidden) { $('#warn-bar').hidden = true; state.warned = ''; return; }
      askDiscard();
    }
  });
  $('#btn-discard').addEventListener('click', askDiscard);
  $('#btn-discard-yes').addEventListener('click', discardForm);
  $('#btn-discard-no').addEventListener('click', keepEditing);
  $('#btn-save-anyway').addEventListener('click', () => saveMessage({ anyway: true }));
  $('#btn-warn-back').addEventListener('click', () => { $('#warn-bar').hidden = true; state.warned = ''; $('#m-from').focus(); });
  new MutationObserver(() => { if ($('#warn-bar').hidden) showFieldWarnings(); }).observe($('#warn-bar'), { attributes: true, attributeFilter: ['hidden'] });
  $('#btn-form-op').addEventListener('click', () => { $('#op-panel').open = true; $('#e-operator').focus(); });

  // Typed dates and times are shown in the one format on leaving the field
  // ("1405" -> "14:05", "20261008" -> "2026-10-08"); unreadable ones stay
  // as typed for the error at the field.
  // A value typed or picked into a live field stops it running with the
  // clock (in the message form, date and time together).
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (!(t instanceof HTMLInputElement) || !isLive(t)) return;
    for (const input of t.closest('.dt-pair')?.querySelectorAll('input.live') || [t]) setLive(input, false);
  }, true);
  document.addEventListener('focusout', ev => {
    const t = ev.target;
    if (!(t instanceof HTMLInputElement) || !t.matches('input.dt-date, input.dt-time')) return;
    const norm = t.matches('.dt-date') ? normDate(t.value) : normTime(t.value);
    if (norm && norm !== t.value) { t.value = norm; t.dispatchEvent(new Event('input', { bubbles: true })); }
  });

  // A click anywhere in a row of the book opens the message (the link on
  // its number is the keyboard way); not on the row's buttons, and not
  // when text was selected.
  $('#book-body').addEventListener('click', ev => {
    const row = ev.target.closest('tr[data-id]');
    if (!row || ev.target.closest('a, button, input, select, textarea')) return;
    if (String(globalThis.getSelection?.() || '')) return;
    const link = row.querySelector('td.num a, a.entry-link');
    if (link) location.hash = link.getAttribute('href');
  });

  // Alt+W (⌥W): "Jetzt weiterleiten" while the status line offers it, also
  // from a text field. By the key's place (code), so ⌥W on a Mac (which
  // types "∑") matches; AltGr (Ctrl+Alt on Windows) does not.
  document.addEventListener('keydown', ev => {
    if (!ev.altKey || ev.ctrlKey || ev.metaKey || ev.code !== 'KeyW' || isComposing(ev)) return;
    const offer = $('#btn-forward-now');
    if (!offer || $('#view-book').hidden) return;
    ev.preventDefault();
    offer.click();
  });

  // Calendar and time grid next to the date and time fields.
  attachDatePicker($('#m-date'), $('#m-time'));
  attachTimePicker($('#m-stichzeit'));
  attachTimePicker($('#m-orig-filed'));
  attachDatePicker($('#pr-from-date'), $('#pr-from-time'));
  attachDatePicker($('#pr-to-date'), $('#pr-to-time'));

  // Completion: stations heard in this operation first, then the callbook.
  let recent = [];
  const refreshRecent = async () => { recent = (await recentStations()).filter(s => s.call).map(s => ({ call: s.call, title: s.text })); };
  for (const key of ['peer', 'orig-station']) {
    const input = $(`#m-${key}`);
    input.addEventListener('focus', refreshRecent);
    state.callSearches.set(input, attachCallSearch({
      input, pop: $(`#m-${key}-pop`),
      // No callbook guesses for the own post ("Stab" is no callsign).
      getCalls: () => (input.value.trim() === state.op?.home ? null : state.calls),
      recent: () => (input.value.trim() === state.op?.home ? [] : recent),
      onPick: onFormChange,
    }));
  }
  state.rptSearch = attachRepeaterSearch({
    input: $('#m-via'), pop: $('#m-via-pop'), info: $('#m-via-info'),
    getHeader: () => ({ myGrid: '', repeaterFreq: $('#m-freq').value }),
    onPick: r => { if (r.out) $('#m-freq').value = fmtFreq(formatMHz(r.out)); onFormChange(); },
  });
  // Location lookups: they add a resolved place next to the text typed,
  // never change the message text.
  state.locField = createLocationField({
    input: $('#m-loc'), chip: $('#m-loc-info'), results: $('#m-loc-pop'), onChange: onFormChange, places: state.places,
  });
  state.origLocField = createLocationField({
    input: $('#m-orig-place'), chip: $('#m-orig-place-info'), results: $('#m-orig-place-pop'), onChange: onFormChange, places: state.places,
  });
  attachRefSearch();
  // "!" first in Von or Funkstelle = operator comment (before onFormChange,
  // which runs on the form for the same input event)
  commentForm = commentEntry({
    form,
    buttons: [...document.querySelectorAll('#m-mode button')],
    starts: [$('#m-from'), $('#m-peer')],
    text: $('#m-ctext'),
    categories: { box: $('#m-ccat'), name: 'm-ccat' },
    texts: {
      refuseComment: 'Für einen Kommentar erst diese Meldung speichern oder verwerfen (Esc).',
      refuseCheckin: 'Erst den Kommentar speichern oder verwerfen (Esc).',
      keepKind: 'Ein gespeicherter Eintrag bleibt, was er ist (Meldung oder Kommentar).',
    },
    // input of the message other than the two start fields (their defaults don't count)
    hasOtherInput: () => !formIsEmpty({ ...readForm(), from: '', peer: '' }),
    // the own post that Ausgang puts into Von is not typed input
    isTyped: s => isTyped(readForm(), s === $('#m-from') ? 'from' : 'peer', state.op),
    isEditing: () => !!state.editing,
    refuse: showModeRefusal,
    // the fields stay; the own post that "!" was typed over comes back; a discard question goes
    onSwitch: () => {
      const f = readForm();
      writeForm({ ...f, from: f.from || setDirection(emptyForm(state.op), f.direction, state.op).from });
      scheduleDraft();
    },
    onCategory: () => onFormChange({ target: $('#m-ccat') }), // (a digit: no event; the message is begun)
  });
  initHelpDialog({ keys: ['F1'] }); // "? Hilfe" in the header, F1, ? outside text fields
}

// Bezug: the messages of this operation as a list under the field, newest
// first, filtered live by what is typed (number, Betreff, Inhalt,
// Funkstelle, as the book's search). ↓ opens it, ↓/↑ and Enter or a click
// picks a message (linked like "Antwort erfassen"); Enter alone and Tab
// keep the typed text (a number of another station is kept as text).
const REF_LIMIT = 50;

function attachRefSearch() {
  const input = $('#m-ref'), pop = $('#m-ref-pop');
  const ctl = popover(input, pop, { enterPicksFirst: false, label: 'Meldungen dieses Einsatzes' });
  const pick = m => {
    input.value = m.number;
    $('#msg-form').dataset.replyTo = m.id;
    fill(pop);
    ctl.hide();
    onFormChange();
    input.focus();
  };
  const render = () => {
    const wasHidden = pop.hidden;
    const { items, total } = refChoices(state.msgs, input.value, { excludeId: state.editing?.id || null, limit: REF_LIMIT });
    const q = input.value.trim();
    // the field already holds exactly the one message found: nothing to offer
    const done = items.length === 1 && items[0].number === normalizeRef(q);
    fill(pop, done ? null : [
      total > items.length ? el('div', { class: 'ac-head' }, `Die neuesten ${items.length} von ${total}. Weitertippen grenzt ein:`) : null,
      items.map(m => el('button', { type: 'button', class: 'ac-item ref-item', onclick: () => pick(m) },
        el('b', {}, m.number),
        el('small', { class: 'font-monospace' }, fmtVienna(m.ts)),
        // the Gegenstelle as in the book: the arrow on screen, "von"/"an" for screen readers
        el('small', {}, el('span', { 'aria-hidden': 'true' }, m.direction === 'in' ? '↓ ' : '↑ '),
          el('span', { class: 'visually-hidden' }, m.direction === 'in' ? 'von ' : 'an '), partyName(m.direction === 'in' ? m.from : m.to) || '–'),
        el('span', { class: 'alt' }, m.subject || m.text.slice(0, 50)))),
    ]);
    ctl.update();
    if (wasHidden && !pop.hidden) scrollClearOfSaveRow(pop);
  };
  // only while typing, or with ↓: an open list never covers the fields
  // under it when the field just gets the focus
  input.addEventListener('input', render);
  // a field emptied by hand drops the link too, as the ✕ does (a typed
  // number of this operation links again on saving)
  input.addEventListener('input', () => { if (!input.value.trim()) delete $('#msg-form').dataset.replyTo; });
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' && pop.hidden && !isComposing(ev)) { ev.preventDefault(); render(); pop.querySelector('button')?.focus(); }
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!pop.contains(document.activeElement) && document.activeElement !== input) fill(pop); }, 200));
}

/* ---------------------------------------------------------------- help */

/* ---------------------------------------------------------------- the book */

const FILTERS = {
  all: {}, open: { open: true }, in: { direction: 'in' }, out: { direction: 'out' }, urgent: { urgent: true }, toPass: { toPass: true },
};

// kind: ok, warn, err or '' (chipState()); hook: a look of its own (style.css)
function pill(kind, text, hook = '') {
  const node = el('span', { class: `badge rounded-pill chip pill fw-semibold ${hook}` }, text);
  chipState(node, kind);
  return node;
}

const STATUS_KINDS = { logged: 'err', forwarded: 'warn', answered: 'ok' };

function statusPill(msg) {
  const s = currentStatus(msg);
  return pill(STATUS_KINDS[s] || '', statusLabel(s, msg.direction), s === 'acknowledged' ? 'acknowledged' : '');
}

// (not for routine: that is never shown)
function prioPill(msg) {
  return msg.priority === 'emergency' ? pill('', PRIORITIES.emergency, 'emergency') : pill('warn', PRIORITIES[msg.priority]);
}

// The Meldungsart as a label.
function kindLabel(msg) {
  return el('span', { class: 'kind badge border border-primary text-primary-emphasis text-uppercase', title: 'Meldungsart' }, MESSAGE_TYPES[msg.type] || msg.type);
}

// Stores a changed message (status step, attempt) and says so.
// change(cur) gets the message as stored (it is the one the user saw, or the
// write is refused: ConflictError, shown as such) and returns the new record.
async function storeMsg(msg, change, text) {
  try {
    await updateMessage(state.store, msg, cur => ({ next: change(cur) }));
  } catch (e) {
    if (e instanceof ConflictError) await onConflict(entryLabel(msg), false);
    else showSaveError(e);
    return false;
  }
  await reloadMsgs();
  bookStatus(text);
  broadcast({ type: 'msgs', opId: state.op.id });
  return true;
}

// A status step: now, by the operator, with optional details (to whom,
// confirmed by whom, at what time).
async function advance(msg, state_, details = {}) {
  const step = { operator: state.op.operator || '', now: nowIso(), ...details };
  try {
    setStatus(msg, state_, step); // refused here: already recorded, or a step back
  } catch (e) {
    return e.message;
  }
  return await storeMsg(msg, cur => setStatus(cur, state_, step), `${msg.number}: ${statusLabel(state_, msg.direction)}`) ? '' : 'nicht gespeichert';
}

function renderSummary() {
  const s = bookSummary(state.msgs);
  const chip = (kind, ...content) => {
    const node = el('span', { class: 'badge rounded-pill chip text-wrap' }, ...content);
    chipState(node, kind);
    return node;
  };
  const count = n => el('b', { class: 'font-monospace' }, String(n));
  fill($('#book-summary'),
    s.emergencyOpen ? chip('err', count(s.emergencyOpen), ' Notfall offen') : null,
    s.unacknowledged ? chip('warn', count(s.unacknowledged), ' noch nicht bestätigt') : null,
    chip('', count(s.total), ` Meldungen${s.range.length ? ` · ${s.range.join(', ')}` : ''}${s.gaps.length ? '' : s.total ? ', lückenlos' : ''}`),
    s.gaps.length ? chip('err', `Lücke: ${s.gaps.join(', ')}`) : null);
}

// A party by its name (the callsign only when there is no name): the book
// shows who, the message itself the callsign.
function partyName(p) {
  return p?.name || p?.call || '';
}

// The own side (recipient of incoming, sender of outgoing messages) that
// most live messages have.
function usualOwnSide(msgs) {
  const count = new Map();
  for (const m of msgs) {
    if (m.deleted) continue;
    const own = partyName(m.direction === 'in' ? m.to : m.from);
    if (own) count.set(own, (count.get(own) || 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

// The rows of the book (see renderBook).
const bookRows = createRowCache();
let bookOp = null;

function renderBook() {
  if (!state.op) return;
  renderFormState();
  renderSummary();
  const f = FILTERS[state.filter];
  let list = filterMessages(state.msgs, { ...f, urgent: undefined, query: state.query });
  if (f.urgent) list = list.filter(m => m.priority !== 'routine');
  // the map and "Auf der Karte" get the messages alone
  state.bookList = [...list].reverse();
  notfunkRefreshMap(mapContext(state.bookList));
  // operator comments at their time, with "alle" only (they have no direction or status)
  const q = state.query.trim().toLowerCase();
  if (state.filter === 'all') list = withComments(list, liveComments(state.comments).filter(c => matchesComment(c, q)));
  list.reverse(); // newest first
  const body = $('#book-body');
  if (!list.length) {
    resetRows(bookRows);
    fill(body, rowRoles(el('tr', {}, el('td', { colspan: '6', class: 'empty text-body-secondary text-center p-4' }, [...state.msgs, ...state.comments].some(m => !m.deleted) ? 'Keine Meldung passt zum Filter.' : 'Noch keine Meldungen. Die erste oben eintragen.'))));
  } else {
    // Rows are kept between renders (keyed by message id, signature = the
    // message's `updated` token): a new or changed message builds one row,
    // searching/filtering only moves, adds and removes rows.
    if (bookOp !== state.op.id) { resetRows(bookRows); bookOp = state.op.id; }
    // Operations run over days: a time shows its date when that is not the
    // newest message's day (so a day change is visible without hovering).
    const today = viennaDate(list[0].ts);
    const dateOf = iso => { const d = viennaDate(iso); return d && d !== today ? d : ''; };
    // the own side most messages have (in practice the Einsatz's "Für
    // Stelle", which the form fills in); shown only where a message differs
    const home = usualOwnSide(state.msgs) || state.op.home || '';
    const numberOf = new Map(state.msgs.map(x => [x.id, x.number]));
    const sig = m => (isComment(m) ? `c|${m.updated}|${dateOf(m.ts)}|${state.op.operator || ''}`
      : `${m.updated}|${m.deleted || ''}|${m.status.length}|${dateOf(m.ts)}|${dateOf(m.status[m.status.length - 1].at)}|${home}|${numberOf.get(m.replyTo) || ''}`);
    syncRows(body, bookRows, list, { key: m => m.id, sig, build: m => {
      if (isComment(m)) return commentRow(m, dateOf);
      const step = nextStep(m);
      const last = m.status[m.status.length - 1];
      const dated = (iso, text) => {
        const d = dateOf(iso);
        return d ? [el('span', { class: 'date' }, d), ' ', text] : text;
      };
      // the other party with the direction; the own post (the Einsatz's
      // "Für Stelle") is the same in every row and shown only where it differs
      const inbound = m.direction === 'in';
      const peer = partyName(inbound ? m.from : m.to);
      const own = partyName(inbound ? m.to : m.from);
      const refTo = m.replyTo ? numberOf.get(m.replyTo) : m.refNumber;
      return rowRoles(el('tr', { 'data-id': m.id, class: m.priority === 'emergency' ? 'urgent' : null },
        // Nr., the time, the reference (Meldesammelstelle's, the message it answers)
        el('td', { class: 'num' }, el('a', { class: 'font-monospace fw-semibold text-decoration-none', href: `#/e/${state.op.id}/m/${m.id}` }, m.number),
          el('div', { class: 'when font-monospace fw-semibold', title: fmtVienna(m.ts) }, ...[dated(m.ts, viennaTime(m.ts))].flat()),
          m.staffRef ? el('div', { class: 'ref sub font-monospace', title: 'Referenz der Meldesammelstelle' }, m.staffRef) : null,
          refTo ? el('div', { class: 'ref sub font-monospace', title: `Bezug: ${REF_KINDS[m.refKind] || REF_KINDS.antwort} ${refTo}` }, `↪ ${refTo}`) : null),
        el('td', { class: 'peer' },
          el('div', { class: 'd-flex gap-1 fw-semibold', title: inbound ? 'Eingang: von' : 'Ausgang: an' },
            // the arrow alone on screen; screen readers hear "von" / "an"
            el('span', { class: 'fw-normal text-body-secondary', 'aria-hidden': 'true' }, inbound ? '↓' : '↑'), el('span', {}, el('span', { class: 'visually-hidden' }, inbound ? 'von ' : 'an '), peer)),
          own && own !== home ? el('div', { class: 'sub' }, inbound ? `an ${own}` : `von ${own}`) : null),
        // the type always, as a label; the priority when not routine
        el('td', { class: 'content' },
          el('div', { class: 'd-flex flex-wrap align-items-baseline column-gap-2 row-gap-1 mb-2' }, kindLabel(m),
            m.priority === 'routine' ? null : prioPill(m), el('b', {}, m.subject || '')),
          el('div', { class: 'sub clamp' }, m.text)),
        el('td', { class: 'st' }, statusPill(m)),
        el('td', { class: 'st-when font-monospace', title: fmtVienna(last.at) }, el('span', {}, ...[dated(last.at, viennaTime(last.at))].flat()), el('br'), el('span', { class: 'by' }, last.by || '')),
        el('td', { class: 'act' }, el('div', { class: 'act-stack d-grid gap-1' },
          step ? el('button', { type: 'button', class: 'next btn btn-sm btn-outline-secondary border-primary text-primary-emphasis text-nowrap', 'aria-haspopup': 'dialog', onclick: () => openStepDialog(m, step), 'aria-label': `${m.number} ${step.label} …` }, step.label) : null,
          awaitsForwarding(m) ? el('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary text-nowrap', onclick: () => startForward(m), 'aria-label': `${m.number} weiterleiten`, title: 'Als neue Ausgangsmeldung weitergeben: Inhalt wörtlich, Bezug gesetzt' }, 'Weiterleiten') : null,
          el('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', onclick: () => printForm(m), 'aria-label': `PDF ${m.number} (Meldeaufnahmeformular)`, title: 'Die Meldung als Meldeaufnahmeformular (PDF)' }, 'PDF')))));
    } });
  }
  markEditing();
  renderTrash();
}

// An operator comment in the book: one cell over the whole row (a band),
// "Kommentar" in text, the category, the text; the operator where it is not
// the one of the header. The time is the link that opens it.
function commentRow(c, dateOf) {
  const d = dateOf(c.ts);
  return rowRoles(el('tr', { 'data-id': c.id, class: 'comment-row' },
    el('td', { colspan: '6' },
      el('div', { class: 'd-flex flex-wrap align-items-baseline column-gap-2 row-gap-1' },
        el('a', { class: 'entry-link font-monospace fw-semibold text-decoration-none', href: `#/e/${state.op.id}/m/${c.id}`, title: fmtVienna(c.ts) },
          el('span', { class: 'visually-hidden' }, 'Kommentar '), d ? `${d} ` : '', viennaTime(c.ts)),
        el('span', { class: 'kind badge border text-body-secondary text-uppercase', 'aria-hidden': 'true' }, 'Kommentar'),
        c.category ? el('b', {}, c.category) : null,
        el('span', { class: 'ctext' }, c.text),
        c.operator && c.operator !== state.op.operator ? el('span', { class: 'sub' }, c.operator) : null))));
}

function renderTrash() {
  const gone = state.msgs.filter(m => m.deleted).sort((a, b) => a.seq - b.seq);
  const goneComments = state.comments.filter(c => c.deleted).sort((a, b) => (a.deleted < b.deleted ? -1 : 1));
  $('#trash-panel').hidden = !gone.length && !goneComments.length;
  const item = (x, what) => el('li', { class: 'my-1' },
    el('span', { class: 'font-monospace' }, isComment(x) ? `Kommentar ${viennaTime(x.ts)}` : x.number), ` ${what.slice(0, 40)} – gelöscht ${fmtVienna(x.deleted)}${x.deletedBy ? ` von ${x.deletedBy}` : ''} `,
    el('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', onclick: () => restoreMsg(x) }, 'Wiederherstellen'));
  fill($('#trash-list'), gone.map(m => item(m, m.subject || m.text)), goneComments.map(c => item(c, [c.category, c.text].filter(Boolean).join(': '))));
}

function flashRow(id) {
  const tr = $('#book-body')?.querySelector(`tr[data-id="${id}"]`);
  if (!tr) return;
  tr.classList.add('fresh');
  setTimeout(() => tr.classList.remove('fresh'), 2500);
}

async function deleteMsg(m) {
  const comment = isComment(m);
  if (!confirm(comment ? `${entryLabel(m)} löschen? Er kommt in „Gelöschte Meldungen“ und lässt sich dort wiederherstellen.`
    : `${m.number} löschen? Die Nummer bleibt vergeben. Die Meldung kommt in „Gelöschte Meldungen“ und lässt sich dort wiederherstellen.`)) return;
  const operator = state.op.operator || '';
  const now = nowIso();
  await storeMsg(m, cur => softDelete(cur, { operator, now }), comment ? `${entryLabel(m)} gelöscht` : `${m.number} gelöscht (Nummer bleibt vergeben)`);
}

async function restoreMsg(m) {
  const now = nowIso();
  await storeMsg(m, cur => restoreDeleted(cur, { now }), `${entryLabel(m)} wiederhergestellt`);
}

/* ---------------------------------------------------------------- one message */

// A small inline form in the detail view (a status step, the staff
// reference, an announcement): labelled inputs, a button, an error line.
// fields: [{ key, label, value, placeholder, mono, check, time }] (time: a
// time-of-day input, empty = now); onSubmit(values)
// returns an error text or ''.
let inlineSeq = 0;
function inlineForm(fields, button, onSubmit) {
  const err = el('div', { class: 'ferr', role: 'status' });
  const inputs = {};
  const rows = fields.map(f => {
    const id = `if-${++inlineSeq}`;
    if (f.check) {
      inputs[f.key] = el('input', { type: 'checkbox', id });
      return el('label', { class: 'check', for: id }, inputs[f.key], ` ${f.label}`);
    }
    inputs[f.key] = el('input', { id, class: `form-control${f.time ? ' font-monospace dt-time' : f.mono ? ' font-monospace' : ''}`, inputmode: f.time ? 'numeric' : null, maxlength: f.time ? '5' : null, placeholder: f.time ? 'HH:MM' : f.placeholder || null, value: f.value || '', autocomplete: 'off' });
    // names used before in this Einsatz: the app's own suggestion list (the
    // same in every browser; a native datalist swallows Enter in Safari).
    // Enter records, ↓ then Enter or a click takes a name.
    const control = f.suggest?.length ? suggestNames(inputs[f.key], f.suggest) : inputs[f.key];
    const row = el('label', { class: 'field', for: id }, el('span', {}, f.label, f.time ? el('span', { class: 'text-body-secondary' }, ' (leer = jetzt)') : null), control);
    if (f.time) { attachTimePicker(inputs[f.key]); setLive(inputs[f.key], true); }
    return row;
  });
  const form = el('form', { class: 'd-flex flex-column gap-2 my-2', autocomplete: 'off', novalidate: '' },
    el('div', { class: 'inline-fields row row-cols-1 row-cols-sm-2 row-cols-lg-1 g-2' }, ...rows.filter(r => r.classList.contains('field'))),
    ...rows.filter(r => !r.classList.contains('field')),
    el('div', { class: 'inline-foot d-flex flex-wrap align-items-center gap-2' }, el('button', { type: 'submit', class: 'btn btn-outline-secondary' }, button), err));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    // a live time field (still running with the clock) means "now"
    const values = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.type === 'checkbox' ? i.checked : isLive(i) ? '' : i.value.trim()]));
    err.textContent = await onSubmit(values) || '';
  });
  return form;
}

// A name field with suggestions (names used in this Einsatz): the field in
// an .ac-wrap with its list, filtered by what is typed.
function suggestNames(input, names) {
  const pop = el('div', { class: 'ac-pop' });
  const wrap = el('div', { class: 'ac-wrap' }, input, pop);
  const ctl = popover(input, pop, { enterPicksFirst: false, label: 'Namen aus diesem Einsatz' });
  const render = () => {
    const q = input.value.trim().toLowerCase();
    const hits = names.filter(n => n.toLowerCase() !== q && (!q || n.toLowerCase().includes(q))).slice(0, 8);
    fill(pop, hits.map(n => el('button', { type: 'button', class: 'ac-item', onclick: () => { input.value = n; fill(pop); ctl.hide(); input.focus(); } }, n)));
    ctl.update();
  };
  // only while typing, or with ↓: an open list never covers the buttons
  // under the field when it gets the focus
  input.addEventListener('input', render);
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' && pop.hidden) { ev.preventDefault(); render(); pop.querySelector('button')?.focus(); }
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) fill(pop); }, 200));
  return wrap;
}

// A time of day (the last one before now, so after midnight the day
// before; empty = now) or an error.
function stepTime(text) {
  if (!text) return { at: null };
  const at = readClock(text, nowIso());
  return at ? { at } : { error: 'Zeitpunkt als Uhrzeit (HH:MM)' };
}

// The caption of a block in the detail view.
const CAPTION = 'small text-uppercase text-body-secondary mb-1';

// The handling of a message as steps: taken down, read back, saved, then
// handed over / transmitted and confirmed, each with who and when. Steps
// not done yet get a small form (a step can be skipped, never undone).
function flowCard(m) {
  const out = m.direction === 'out';
  const editable = !m.deleted;
  const when = (iso, by) => [fmtVienna(iso), by].filter(Boolean).join(' · ');
  const item = (done, label, ...detail) => el('li', { class: done ? 'done' : '' },
    el('span', { class: 'dot', 'aria-hidden': 'true' }),
    el('div', {}, el('div', { class: 'step-label' }, label, done ? el('span', { class: 'visually-hidden' }, ' (erledigt)') : null), ...detail));
  const fwd = statusEntry(m, 'forwarded');
  const ack = statusEntry(m, 'acknowledged');
  const ans = statusEntry(m, 'answered');
  const items = [];
  if (out) {
    items.push(item(true, 'Liegt zur Übertragung vor', el('div', { class: 'sub font-monospace' }, `${m.number} · ${when(m.created, m.operator)}`)));
  } else {
    items.push(item(true, 'Wortlaut aufgenommen', el('div', { class: 'sub font-monospace' }, when(m.ts, m.operator))));
    items.push(item(m.readBack, 'Rücklesen bestätigt', el('div', { class: 'sub' }, m.readBack ? 'vom Absender als richtig bestätigt' : 'nicht vermerkt')));
    items.push(item(true, `Gesichert als ${m.number}`, el('div', { class: 'sub font-monospace' }, fmtVienna(m.created))));
  }
  for (const a of m.attempts || []) {
    items.push(el('li', { class: 'attempt' }, el('span', { class: 'dot', 'aria-hidden': 'true' }),
      el('div', {}, el('div', { class: 'step-label' }, 'Fehlversuch / Rückfrage'), el('div', { class: 'sub font-monospace' }, [when(a.at, a.by), a.note].filter(Boolean).join(' · ')))));
  }
  const stepForm = (state_) => {
    // only the next step gets a form (one at a time, in order)
    if (!editable || nextStep(m)?.state !== state_) return null;
    const { fields, button, submit } = stepInputs(m, state_);
    return inlineForm(fields, button, submit);
  };
  items.push(item(!!fwd, out ? 'Übertragen' : 'Übergeben',
    fwd ? el('div', { class: 'sub font-monospace' }, [fwd.to && `an ${fwd.to}`, when(fwd.at, fwd.by), fwd.readBack ? 'rückgelesen ✓' : '', fwd.note].filter(Boolean).join(' · ')) : stepForm('forwarded')));
  items.push(item(!!ack, out ? 'Empfang bestätigt' : 'Übernahme bestätigt',
    ack ? el('div', { class: 'sub font-monospace' }, [ack.who && `durch ${ack.who}`, when(ack.at, ack.by)].filter(Boolean).join(' · ')) : stepForm('acknowledged')));
  items.push(item(!!ans, 'Beantwortet', el('div', { class: 'sub' }, ans ? `${when(ans.at, ans.by)}${ans.note ? ` · ${ans.note}` : ''}` : 'mit „Antwort erfassen“')));
  return el('section', { 'aria-label': 'Ablauf' },
    el('h3', { class: CAPTION }, out ? 'Ablauf (Ausgang)' : 'Ablauf (Eingang)'),
    el('ol', { class: 'steps' }, items),
    out && editable && !ack ? el('details', { class: 'my-1' }, el('summary', { class: 'text-body-secondary' }, 'Fehlversuch / Rückfrage eintragen'),
      inlineForm([{ key: 'note', label: 'Was war', placeholder: 'zum Beispiel keine Antwort' }, { key: 'at', label: 'Zeitpunkt', time: true }],
        'Eintragen', async v => {
          const t = stepTime(v.at);
          if (t.error) return t.error;
          const attempt = { operator: state.op.operator || '', now: nowIso(), at: t.at, note: v.note };
          return await storeMsg(m, cur => addAttempt(cur, attempt), `${m.number}: Fehlversuch / Rückfrage vermerkt`) ? '' : 'nicht gespeichert';
        })) : null,
    el('p', { class: 'hint mb-0' }, out
      ? '„Übertragen“ heißt: gesendet. Erst „Empfang bestätigt“ heißt, die Funkstelle hat sie.'
      : '„Übergeben“ heißt: die Meldung liegt bei der Meldesammelstelle. Es heißt nicht, dass ein Auftrag im Inhalt erledigt ist.'));
}

// A status step's inputs, the same in the detail view's Ablauf and in the
// dialog from the book's step button: to whom (handed over / sent) or by
// whom (taken over / receipt confirmed) and when; the Meldesammelstelle's
// reference with the takeover of an incoming message (it usually comes
// then). The name fields suggest the names used in this Einsatz.
function stepInputs(m, state_) {
  const out = m.direction === 'out';
  const names = usedNames();
  const fields = state_ === 'forwarded'
    ? [{ key: 'to', label: out ? 'Übertragen an' : 'Übergeben an', value: out ? m.peer : lastUsed('forwarded', 'to', m.direction), placeholder: out ? 'Funkstation' : 'Meldesammelstelle', suggest: names },
      { key: 'at', label: out ? 'Übertragungszeitpunkt' : 'Übergabezeitpunkt', time: true },
      ...(out ? [{ key: 'readBack', label: readBackLabel('out'), check: true }] : [])]
    : [{ key: 'who', label: out ? 'Empfang bestätigt durch' : 'Übernommen durch', value: out ? m.peer : '', placeholder: out ? 'Funkstation' : 'Name / Funktion', suggest: names },
      { key: 'at', label: 'Zeitpunkt', time: true },
      ...(!out ? [{ key: 'ref', label: 'Referenz der Meldesammelstelle (optional)', value: m.staffRef || '', mono: true }] : [])];
  const button = state_ === 'forwarded' ? (out ? 'Übertragung eintragen' : 'Übergabe eintragen') : (out ? 'Empfang eintragen' : 'Übernahme eintragen');
  const submit = async v => {
    const t = stepTime(v.at);
    if (t.error) return t.error;
    const err = await advance(m, state_, { at: t.at, to: v.to || '', who: v.who || '', readBack: !!v.readBack });
    if (err) return err;
    const fresh = state.msgs.find(x => x.id === m.id) || m;
    if (v.ref !== undefined && v.ref !== (fresh.staffRef || '')) return saveStaffRef(fresh, v.ref);
    return '';
  };
  return { fields, button, submit };
}

// Names used in this Einsatz for whom a message went to or came from:
// earlier handovers and takeovers, the own post, Verteiler, the parties;
// the most used first.
function usedNames() {
  const count = new Map();
  const add = v => { if (v && v.trim()) count.set(v.trim(), (count.get(v.trim()) || 0) + 1); };
  add(state.op?.home);
  for (const m of state.msgs) {
    if (m.deleted) continue;
    for (const s of m.status) { add(s.to); add(s.who); }
    for (const d of m.distribution || []) add(d);
    add(m.from?.name); add(m.to?.name);
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([v]) => v).slice(0, 30);
}

// The value given at this step last time (for incoming handovers: usually
// the same Meldesammelstelle every time).
function lastUsed(state_, key, direction) {
  let best = null;
  for (const m of state.msgs) {
    if (m.deleted || m.direction !== direction) continue;
    const s = statusEntry(m, state_);
    if (s?.[key] && (!best || s.at > best.at)) best = s;
  }
  return best?.[key] || '';
}

// The book's step button: the step's inputs in a small dialog (the book
// stays as it is behind it). Enter records, Esc closes.
function openStepDialog(m, step) {
  let dlg = $('#step-dlg');
  if (!dlg) {
    dlg = el('dialog', { id: 'step-dlg', class: 'modal', 'aria-labelledby': 'step-dlg-title' });
    document.body.append(dlg);
  }
  const { fields, button, submit } = stepInputs(m, step.state);
  const form = inlineForm(fields, button, async v => {
    const err = await submit(v);
    if (!err) dlg.close();
    return err;
  });
  form.querySelector('button[type=submit]').classList.replace('btn-outline-secondary', 'btn-primary');
  form.querySelector('.inline-fields').classList.remove('row-cols-sm-2'); // one field per line
  form.querySelector('.inline-foot').classList.add('over-suggestions');
  form.querySelector('.inline-foot').append(el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => dlg.close() }, 'Abbrechen'));
  // the shared modal frame (bootstrap-theme.css); not .modal-dialog-scrollable,
  // which would clip the names suggested under a field
  fill(dlg, el('div', { class: 'modal-dialog' }, el('div', { class: 'modal-content' },
    el('div', { class: 'modal-header' }, el('h2', { id: 'step-dlg-title', class: 'modal-title fs-5' }, `${m.number}: ${step.label}`)),
    el('div', { class: 'modal-body' }, el('p', { class: 'sub mb-2' }, m.subject || ''), form))));
  const opener = document.activeElement;
  dlg.onclose = () => {
    // back to the row (it may have been rebuilt meanwhile)
    const row = $('#book-body')?.querySelector(`tr[data-id="${m.id}"]`);
    (row?.querySelector('.act-stack button') || row?.querySelector('a') || opener)?.focus?.();
  };
  dlg.showModal();
  form.querySelector('input:not([type=checkbox])')?.select();
}

// The Meldesammelstelle's reference (detail view and step dialog).
async function saveStaffRef(m, ref) {
  const meta = { revisionId: newId(), operator: state.op.operator || '', now: nowIso() };
  try {
    await updateMessage(state.store, m, cur => editMessage(cur, { staffRef: ref }, meta));
  } catch (e) {
    if (e instanceof ConflictError) await onConflict(m.number, false);
    else showSaveError(e);
    return 'nicht gespeichert';
  }
  await reloadMsgs();
  bookStatus(`${m.number}: Referenz der Meldesammelstelle ${ref || 'entfernt'}`);
  broadcast({ type: 'msgs', opId: state.op.id });
  return '';
}

// The Meldesammelstelle's own number, to match the two lists. Changing it
// keeps the previous version, like any edit.
function staffRefCard(m) {
  return el('section', { class: 'card card-body', 'aria-label': 'Referenz der Meldesammelstelle' },
    el('h3', { class: CAPTION }, 'Referenz der Meldesammelstelle'),
    m.deleted ? el('p', {}, m.staffRef || '–') : inlineForm([{ key: 'ref', label: 'Referenz / Geschäftsbuch-Nr.', value: m.staffRef || '', mono: true }],
      m.staffRef ? 'Referenz ändern' : 'Referenz eintragen', async v => (v.ref === (m.staffRef || '') ? '' : saveStaffRef(m, v.ref))),
    el('p', { class: 'hint mb-0' }, `Nur zum Zuordnen: die Nummer, unter der die Meldesammelstelle die Meldung führt. Nicht die Notfunk-Nr. ${m.number}.`));
}

// The view of one operator comment: time, category, text, who took it, its
// versions, and Bearbeiten / Löschen / Wiederherstellen (no reply, forwarding,
// handover or printout: it is no message).
function renderCommentDetail(c) {
  $('#msg-title').textContent = 'Kommentar';
  const revs = state.revisions.filter(r => r.messageId === c.id).sort((a, b) => (a.at < b.at ? 1 : -1));
  fill($('#msg-detail'), el('article', { class: 'd-flex flex-column gap-3 comment-detail' },
    el('div', { class: 'detail-tags d-flex flex-wrap align-items-center gap-2' },
      c.deleted ? pill('', 'gelöscht') : null,
      el('span', { class: 'kind badge border text-body-secondary text-uppercase' }, 'Kommentar'),
      el('span', { class: 'font-monospace text-body-secondary' }, fmtVienna(c.ts)),
      el('span', { class: 'text-body-secondary' }, '· ohne Nummer')),
    c.category ? el('h3', { class: 'fs-5 mb-0' }, c.category) : null,
    c.text ? el('p', { class: 'mb-0 ctext' }, c.text) : null,
    el('div', { class: 'd-flex flex-wrap gap-2' },
      c.deleted ? null : el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => startEdit(c) }, 'Bearbeiten'),
      c.deleted
        ? el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => restoreMsg(c) }, 'Wiederherstellen')
        : el('button', { type: 'button', class: 'btn btn-outline-secondary danger', onclick: () => deleteMsg(c) }, 'Löschen')),
    el('section', { class: 'border-top pt-3', 'aria-label': 'Fassungen' },
      el('h3', { class: CAPTION }, 'Fassungen'),
      revs.length ? el('ul', { class: 'list-unstyled mb-1' }, revs.map(r => el('li', {},
        el('details', {},
          el('summary', {}, el('span', { class: 'font-monospace' }, `${fmtVienna(r.at)} ${r.by || ''}`), ' geändert, vorher:'),
          el('div', { class: 'sub' }, el('span', { class: 'font-monospace' }, fmtVienna(r.old.ts)), ' ', r.old.category ? el('b', {}, r.old.category) : null, ' ', r.old.text))))) : null,
      el('p', { class: 'sub mb-1' }, el('span', { class: 'font-monospace' }, `${fmtVienna(c.created)} ${c.operator || ''}`), ' erfasst'),
      c.editedBy ? el('p', { class: 'sub mb-1' }, `zuletzt geändert von ${c.editedBy}`) : null,
      el('p', { class: 'hint mb-0' }, 'Jede Änderung behält die vorige Fassung. Ein Kommentar bekommt keine Nummer.'))));
}

function renderDetail(id) {
  const m = state.msgs.find(x => x.id === id);
  const box = $('#msg-detail');
  const comment = !m && state.comments.find(x => x.id === id);
  if (comment) { renderCommentDetail(comment); return; }
  if (!m) {
    $('#msg-title').textContent = 'Meldung';
    fill(box, el('p', { class: 'text-body-secondary text-center p-4' }, 'Diese Meldung gibt es in diesem Einsatz nicht.'));
    return;
  }
  $('#msg-title').textContent = m.number;
  const byId = new Map(state.msgs.map(x => [x.id, x]));
  const revs = state.revisions.filter(r => r.messageId === m.id).sort((a, b) => (a.at < b.at ? 1 : -1));
  // a small block under the text: caption and value (left out when empty)
  const fact = (cap, ...v) => (v.some(x => x != null && x !== '') ? el('div', { class: 'col text-break' }, el('div', { class: CAPTION }, cap), ...v) : null);
  // a party: name, the callsign grey after it
  const party = p => [p?.name || p?.call || '–', p?.name && p?.call && p.call !== p.name ? el('span', { class: 'sub font-monospace fw-normal' }, ` ${p.call}`) : null];
  const link = x => el('a', { href: `#/e/${state.op.id}/m/${x.id}`, class: 'font-monospace' }, x.number);
  const replies = repliesTo(state.msgs, m.id);
  const forwards = forwardsOf(state.msgs, m.id);
  const ref = m.replyTo && byId.get(m.replyTo);
  const refKind = REF_KINDS[m.refKind] || REF_KINDS.antwort;
  fill(box, el('div', { class: 'row gx-3 gy-4 align-items-start' },
    el('article', { class: 'col-lg-8 d-flex flex-column gap-3' },
      el('div', { class: 'detail-tags d-flex flex-wrap align-items-center gap-2' },
        m.deleted ? pill('', 'gelöscht') : null,
        statusPill(m),
        m.priority !== 'routine' ? prioPill(m) : null,
        kindLabel(m),
        el('span', { class: 'text-body-secondary', title: timeLabel(m.direction) }, `${m.direction === 'in' ? '↓' : '↑'} ${DIRECTIONS[m.direction]} · `, el('span', { class: 'font-monospace' }, fmtVienna(m.ts))),
        m.staffRef ? el('span', { class: 'badge rounded-pill chip text-wrap', title: 'Referenz der Meldesammelstelle' }, `Ref. ${m.staffRef}`) : null),
      el('h3', { class: 'fs-5 mb-0' }, m.subject || '(ohne Betreff)'),
      // what the message refers to, right under its subject
      ref ? el('div', { class: 'detail-bezug sub' }, `↪ ${refKind} `, link(ref), ` ${ref.subject || ''}`)
        : m.refNumber ? el('div', { class: 'detail-bezug sub' }, `↪ ${refKind} `, el('span', { class: 'font-monospace' }, m.refNumber)) : null,
      // who to whom, as on the paper form; the Verteiler below
      el('div', { class: 'route', role: 'group', 'aria-label': 'Von, an' },
        el('div', {}, el('div', { class: CAPTION }, 'Von (Absender)'), el('div', { class: 'fw-semibold text-break' }, ...party(m.from))),
        el('div', { class: 'arrow', 'aria-hidden': 'true' }, '→'),
        el('div', {}, el('div', { class: CAPTION }, 'An (Adressat)'), el('div', { class: 'fw-semibold text-break' }, ...party(m.to))),
        m.distribution.length ? el('div', { class: 'verteiler sub border-top pt-1' }, `Verteiler: ${m.distribution.join(', ')}`) : null),
      el('section', { class: 'verbatim card card-body', 'aria-label': 'Inhalt, wörtlich' },
        el('div', { class: CAPTION }, 'Inhalt – wörtlich'),
        el('p', {}, m.text || '–'),
        el('div', { class: m.readBack ? 'sub ok' : 'sub' }, m.readBack ? `✓ ${readBackLabel(m.direction)}` : 'Rücklesen nicht vermerkt')),
      // the rest in small blocks ("Erfasst" is the Ablauf's first step)
      el('div', { class: 'row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-3' },
        fact('Übermittlung', [CHANNELS[m.channel], m.channel === 'funk' && m.radio.freq && `${fmtFreq(m.radio.freq)} MHz`,
          m.channel === 'funk' ? (m.radio.via ? `via ${m.radio.via}` : 'direkt') : null].filter(Boolean).join(' · '),
          m.peer ? el('div', {}, el('span', { class: 'text-body-secondary', title: m.direction === 'out' ? 'die empfangende Funkstation' : 'die übermittelnde Funkstation' }, 'Funkstelle '), el('span', { class: 'font-monospace' }, m.peer)) : null),
        m.location ? fact('Ort', describeLocation(m.location), el('div', { class: 'small' },
          el('a', { href: `#/e/${state.op.id}`, onclick: () => { state.mapFocus = m.id; }, title: 'Die Karte des Meldebuchs, mit den anderen Meldungen' }, 'Im Meldebuch zeigen'), ' ', mapLinks(m.location)))
          : m.locationText ? fact('Ort', m.locationText, el('span', { class: 'text-body-secondary' }, ' (nicht zugeordnet)')) : null,
        m.stichzeit ? fact('Stichzeit', el('span', { class: 'font-monospace' }, fmtVienna(m.stichzeit))) : null,
        m.origin.station || m.origin.place || m.origin.filed ? fact('Ursprung',
          [m.origin.station, m.origin.placeLoc ? describeLocation(m.origin.placeLoc) : m.origin.place].filter(Boolean).join(' · '),
          m.origin.filed ? el('div', {}, el('span', { class: 'text-body-secondary' }, 'aufgegeben '), el('span', { class: 'font-monospace' }, fmtVienna(m.origin.filed))) : null) : null,
        m.remarks ? el('div', { class: 'w-100 text-break' }, el('div', { class: CAPTION }, 'Anmerkungen'), m.remarks) : null),
      // the Ort on a small map (notfunkMiniMap() fills it)
      m.location ? el('div', { id: 'msg-map-slot', class: 'msg-map-slot' }) : null,
      el('div', { class: 'd-flex flex-wrap gap-2' },
        m.deleted ? null : el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => startReply(m) }, 'Antwort erfassen'),
        m.deleted || m.direction !== 'in' ? null : el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => startForward(m), title: 'Als neue Ausgangsmeldung weitergeben: Inhalt wörtlich, Bezug gesetzt' }, 'Weiterleiten'),
        m.deleted ? null : el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => startEdit(m) }, 'Bearbeiten'),
        el('button', { type: 'button', class: 'btn btn-primary', onclick: () => printForm(m) }, 'Ausdruck / PDF'),
        m.deleted
          ? el('button', { type: 'button', class: 'btn btn-outline-secondary', onclick: () => restoreMsg(m) }, 'Wiederherstellen')
          : el('button', { type: 'button', class: 'btn btn-outline-secondary danger', onclick: () => deleteMsg(m) }, 'Löschen'))),
    el('aside', { class: 'col-lg-4 d-flex flex-column gap-3' },
      flowCard(m),
      staffRefCard(m),
      el('section', { class: 'border-top pt-3', 'aria-label': 'Antworten' },
        el('h3', { class: CAPTION }, 'Antworten'),
        el('p', { class: 'mb-0' }, replies.length ? replies.flatMap((r, i) => [i ? ', ' : '', link(r)]) : el('span', { class: 'text-body-secondary' }, 'noch keine'))),
      forwards.length ? el('section', { class: 'border-top pt-3', 'aria-label': 'Weitergeleitet als' },
        el('h3', { class: CAPTION }, 'Weitergeleitet als'),
        el('p', { class: 'mb-0' }, forwards.flatMap((r, i) => [i ? ', ' : '', link(r), ` ${channelText(r)}`]))) : null,
      el('section', { class: 'border-top pt-3', 'aria-label': 'Fassungen' },
        el('h3', { class: CAPTION }, 'Fassungen'),
        revs.length ? el('ul', { class: 'list-unstyled mb-1' }, revs.map(r => el('li', {},
          el('details', {},
            el('summary', {}, el('span', { class: 'font-monospace' }, `${fmtVienna(r.at)} ${r.by || ''}`), ' geändert, vorher:'),
            el('div', { class: 'sub' }, el('b', {}, r.old.subject || ''), ' ', r.old.text, r.old.staffRef !== undefined && r.old.staffRef !== m.staffRef ? ` · Referenz: ${r.old.staffRef || '–'}` : ''))))) : null,
        el('p', { class: 'sub mb-1' }, el('span', { class: 'font-monospace' }, `${fmtVienna(m.created)} ${m.operator || ''}`), ' erfasst'),
        el('p', { class: 'hint mb-0' }, 'Jede Änderung behält die vorige Fassung. Die Nummer bleibt immer gleich.')))));
  if (m.location) notfunkMiniMap($('#msg-map-slot'), m.location, m.priority);
}

/* ---------------------------------------------------------------- print, exports, backup */

// One message as a PDF (paperpdf.js): the filled Meldeaufnahmeformular on an
// A4 page (more for a very long text), opened in a new tab to print at its
// own size. The same in every browser: no print dialog settings to get right.
function printForm(m) {
  const revisions = state.revisions.filter(r => r.messageId === m.id).length;
  const byId = new Map(state.msgs.map(x => [x.id, x]));
  pdfOpen(formPdf(m, state.op, { now: nowIso(), revisions, byId }), `${fileStem()}_${m.number}.pdf`);
}

// An empty form (for a stack of paper forms) as a PDF (paperpdf.js), opened
// in a new tab to print at its own size: with the operation's name when one
// is open. It prints the same in every browser; the number of copies is
// chosen in the print dialog of the PDF viewer.
function printBlankForm() {
  pdfOpen(blankFormPdf(state.op, { now: nowIso() }), state.op ? `${fileStem()}_Vordruck.pdf` : 'Notfunk_Vordruck.pdf');
}

// The book of a time range as a PDF (bookpdf.js), A4 landscape.
function printBook() {
  const status = $('#pr-status');
  const now = nowIso();
  const v = id => $(id).value;
  const fromIso = readBound(v('#pr-from-date'), v('#pr-from-time'), now);
  const toIso = readBound(v('#pr-to-date'), v('#pr-to-time'), now, true);
  if ((!fromIso && (v('#pr-from-date') || v('#pr-from-time'))) || (!toIso && (v('#pr-to-date') || v('#pr-to-time')))) {
    status.textContent = 'Diese Zeit gibt es nicht (Zeitumstellung?).';
    return;
  }
  status.textContent = '';
  pdfOpen(bookPdf(state.msgs, state.op, { now, fromIso, toIso, comments: state.comments }), `${fileStem()}_Meldebuch.pdf`);
}

async function exportBackup() {
  // What is committed in the storage, not this tab's memory (after a failed
  // save or a change in another tab it may be stale); the memory only when
  // the storage can't be read.
  const id = state.op.id;
  let data;
  let fromMemory = false;
  try {
    const [operation, messages, revisions, counters] = await Promise.all([
      state.store.get('operations', id), state.store.getByEvent('messages', id),
      state.store.getByEvent('revisions', id), state.store.getByEvent('counters', id),
    ]);
    data = { operation: operation || state.op, messages, revisions, counters };
  } catch (e) {
    console.warn('Sicherung aus dem Speicher des Tabs', e);
    fromMemory = true;
    data = { operation: state.op, messages: [...state.msgs, ...state.comments], revisions: state.revisions, counters: state.counter ? [state.counter] : [] };
  }
  const now = nowIso();
  // one file, or - beyond what an import accepts (50 MB, 200000 records) -
  // several parts, imported together; nothing is left out
  let texts;
  try {
    texts = toBackupTexts(data, now, newId(), globalThis.NOTFUNK_PART_LIMITS); // (test hook)
  } catch (e) {
    if (!e.tooLarge) throw e;
    showNotice(el('strong', {}, 'Nicht gesichert. '), e.message); // refused before anything is downloaded
    return;
  }
  for (const [i, text] of texts.entries()) {
    if (i) await new Promise(r => setTimeout(r, 400)); // browsers ask before many downloads at once
    download(text, texts.length === 1 ? `${fileStem()}-sicherung.json` : partFileName(`${fileStem()}-sicherung`, i + 1, texts.length), 'application/json');
  }
  const lead = texts.length > 1
    ? `Sicherung (JSON): Download von ${texts.length} Dateien gestartet (große Sicherung, geteilt). Prüfen Sie, dass alle ${texts.length} angekommen sind. Der Browser fragt vielleicht, ob er mehrere Downloads erlauben soll. Beim Import alle Teile gemeinsam auswählen`
    : 'Download der Sicherung (JSON) gestartet';
  const text = fromMemory ? `${lead} – der Speicher war nicht lesbar, sie enthält den Stand dieses Tabs` : lead;
  if (texts.length > 1) fill($('#book-status'), text); // neutral, no check mark: not known to have all arrived
  else bookStatus(text);
  // in parts: not known to have all arrived, so no "Sicherung gestartet" time
  if (texts.length === 1) await updateOp(state.op, { backupAt: now });
  renderBackupChip();
}

// How current the last backup (JSON) of the open operation is: messages
// and comments saved or changed since then. A click downloads a new one.
function renderBackupChip() {
  const chip = $('#st-backup');
  if (!state.op || $('#view-ops').hidden === false) { chip.hidden = true; return; }
  const at = state.op.backupAt;
  const newer = list => list.filter(m => !at || m.updated > at).length;
  const since = newer(state.msgs), notes = newer(state.comments);
  chip.hidden = !at && !since && !notes;
  // no green "ok": a started download is not a verified backup
  chipState(chip, since || notes ? 'warn' : '');
  const msgCount = since && `${since} ${since === 1 ? 'Meldung' : 'Meldungen'}`;
  const noteCount = notes && `${notes} ${notes === 1 ? 'Kommentar' : 'Kommentare'}`;
  const counts = [msgCount, noteCount].filter(Boolean);
  setText(chip, at
    ? `Sicherung gestartet ${viennaTime(at)}${counts.length ? ` · ${counts.join(', ')} ungesichert` : ' · nichts ungesichert'}`
    : ['Noch keine Sicherung', ...counts].join(' · '));
}

// kind: ok, warn or err (alertState())
function showImportMsg(kind, ...content) {
  const box = $('#import-msg');
  alertState(box, kind);
  fill(box, ...content, alertButton('ausblenden', () => { box.hidden = true; }));
  box.hidden = false;
}

// One or more selected files: single backups as before, the parts of a backup
// written in parts only all together, each set in ONE atomic write (a file or
// set with a problem writes nothing).
async function importFiles(files) {
  const loaded = [];
  const results = [];
  const bad = (...msg) => results.push({ cls: 'err', content: [el('strong', {}, 'Nicht importiert: '), ...msg] });
  const tooBig = partsTooLarge(files.reduce((n, f) => n + f.size, 0));
  if (tooBig) { showImportMsg('err', el('strong', {}, 'Nicht importiert: '), tooBig); return; }
  for (const file of files) {
    if (file.size > BACKUP_MAX_BYTES) {
      bad(`„${file.name}“ ist ${Math.round(file.size / 1048576)} MB groß. Das Meldebuch importiert höchstens ${BACKUP_MAX_BYTES / 1048576} MB (mehr ist zu groß für diesen Browser) und hat nichts geändert.`);
      continue;
    }
    try {
      loaded.push({ name: file.name, data: JSON.parse(await file.text()) });
    } catch {
      bad(`„${file.name}“: Keine gültige JSON-Datei.`);
    }
  }
  const { singles, sets, errors } = groupParts(loaded);
  for (const m of errors) bad(m);
  for (const f of singles) {
    let backup;
    try {
      backup = checkBackup(f.data);
    } catch (e) {
      bad(`„${f.name}“: ${e.message}.`);
      continue;
    }
    results.push(await restore(backup));
  }
  for (const set of sets) {
    let backup;
    try {
      backup = combineBackupParts(set.files.map(f => f.data));
    } catch (e) {
      bad(`${set.files.length} Teile (${set.files[0].name} …): ${e.message}.`);
      continue;
    }
    results.push(await restore(backup));
  }
  if (results.length === 1) showImportMsg(results[0].cls, ...results[0].content);
  else if (results.length) showImportMsg(results.some(r => r.cls === 'err') ? 'err' : results.some(r => r.cls === 'warn') ? 'warn' : 'ok', el('ul', {}, results.map(r => el('li', {}, ...r.content))));
  renderOps();
}

async function restore(backup) {
  let r;
  try {
    // the merge decision and its writes in one transaction, on what is stored now
    r = await applyBackup(state.store, backup);
  } catch (e) {
    showSaveError(e);
    return { cls: 'err', content: [el('strong', {}, 'Nicht importiert: '), 'Beim Speichern ist ein Fehler aufgetreten – das Meldebuch hat nichts verändert.'] };
  }
  broadcast({ type: 'ops' });
  broadcast({ type: 'msgs', opId: backup.operation.id });
  const left = backup.dropped || [];
  return {
    cls: r.conflicts.length || r.unlinked.length || left.length ? 'warn' : 'ok',
    content: [`„${backup.operation.name}“: ${r.added} Meldungen neu, ${r.updated} aktualisiert${r.commentsAdded || r.commentsUpdated ? ` · ${r.commentsAdded} Kommentare neu, ${r.commentsUpdated} aktualisiert` : ''}. `,
      r.forwardDefault ? 'Standard-Leitstelle aus der Sicherung übernommen. ' : null,
      r.conflicts.length ? el('strong', {}, `Nicht übernommen (Nummer oder ID schon mit anderer Meldung belegt): ${r.conflicts.join(', ')}. `) : null,
      r.unlinked.length ? el('strong', {}, `Nicht übernommen (Bezug auf eine Meldung, die fehlt oder nicht übernommen wurde): ${r.unlinked.join(', ')}. `) : null,
      left.length ? el('strong', {}, `Aus der Datei ausgelassen (${left.length}): ${left.map(x => `${x.what} (${x.why})`).join(' · ')}. `) : null],
  };
}

/* ---------------------------------------------------------------- tabs, data, footer */

function broadcast(msg) {
  try { state.channel?.postMessage(msg); } catch { /* channel closed */ }
}

function initChannel() {
  if (typeof BroadcastChannel !== 'function') return;
  state.channel = new BroadcastChannel('oe1ebg-notfunk');
  state.channel.onmessage = ev => {
    const d = ev.data || {};
    if (d.type === 'ops' && !$('#view-ops').hidden) renderOps();
    else if (d.type === 'ops' && state.op) state.store.get('operations', state.op.id).then(op => op && adoptOp(op));
    if (d.type === 'msgs' && d.opId === state.op?.id) reloadMsgs();
  };
}

async function initPersistence() {
  const r = await requestPersistence();
  if (r === 'persisted') setChip('#st-storage', 'Speicher dauerhaft ✓', 'ok');
  else if (r === 'denied') setChip('#st-storage', 'Speicher nicht dauerhaft – regelmäßig sichern!', 'warn');
  else setChip('#st-storage', 'Speicher: Browser-Standard', 'warn');
}

// The callsign lists changed (loaded, switched, another tab): redraw what
// shows them. Also the first time, when the Austrian list has been read.
function onCallsigns() {
  const book = state.calls.callbook();
  fill($('#st-callbook'), book
    ? sourceItem('callsigns', `Stand ${standDate(book.stand)}, ${book.calls.length} OE-Rufzeichen`)
    : 'Rufzeichenliste nicht verfügbar');
  const sm = state.calls.summary();
  $('#lists-summary').textContent = sm.available ? `(${sm.active} von ${sm.total} eingeschaltet)` : '(eigene Listen brauchen IndexedDB)';
  // info lines that need the lists
  if (state.op) { renderOpPanel(); renderFormState(); }
  renderPartyInfo('#n-operator', '#n-operator-info');
}

async function loadCallbook() {
  const lists = createCallsignLists({ service: state.calls, getLang: () => 'de' });
  $('#btn-lists-open').addEventListener('click', ev => lists.open(ev.currentTarget));
  state.calls.watchFocus();
  await state.calls.init();
}

// The named places changed (loaded, imported, another tab): the footer,
// the station's info line and the map.
function onPlaces() {
  const sm = state.places.summary();
  $('#places-summary').textContent = !sm.available ? '(brauchen IndexedDB)'
    : sm.lists ? `(${sm.places} Orte in ${sm.lists} ${sm.lists === 1 ? 'Liste' : 'Listen'})` : '(keine)';
  for (const p of Object.keys(state.stationFields)) {
    delete $(`#${p}-station`).dataset.shown;
    syncStationField(p);
  }
  if (state.op && notfunkMapVisible()) notfunkRefreshMap(mapContext(state.bookList || []));
}

async function loadPlaces() {
  const dlg = createPlaceLists({ service: state.places });
  $('#btn-places-open').addEventListener('click', ev => dlg.open(ev.currentTarget));
  state.places.watchFocus();
  await state.places.init();
}

async function loadRepeaterFooter() {
  const idx = await loadRepeaterIndex();
  fill($('#st-repeaters'), idx
    ? sourceItem('repeaters', `Stand ${standDate(idx.retrieved)}, ${idx.list.length} Sprach-Relais${idx.corrections ? `, ${idx.corrections} lokal korrigiert` : ''}`)
    : 'Relaisliste nicht verfügbar');
}

function wire() {
  // the "Entwurf" note: hidden for this page view, back on the next load
  $('#btn-draft-banner').addEventListener('click', () => { $('#draft-banner').hidden = true; });
  onPanelOpen($('#new-op'), $('#n-name'), fillNewOpForm);
  // one way to write a frequency: 145,500
  for (const sel of ['#n-freq', '#e-freq', '#n-fwd-freq', '#e-fwd-freq']) $(sel).addEventListener('change', () => { $(sel).value = fmtFreq($(sel).value); });
  $('#btn-cancel-op').addEventListener('click', () => closeNewOp(true));
  state.newOpRpt = attachOpLookups('n', () => {});
  $('#new-op').addEventListener('submit', ev => { ev.preventDefault(); createOp(); });
  $('#new-op').addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && ev.shiftKey && !isComposing(ev)) { ev.preventDefault(); submitForm($('#new-op')); }
    else if (ev.key === 'Enter' && !isComposing(ev) && ev.target.tagName === 'INPUT') { ev.preventDefault(); if (!focusNext($('#new-op'), ev.target)) submitForm($('#new-op')); }
    else if (ev.key === 'Escape') closeNewOp(true);
  });
  for (const b of document.querySelectorAll('#view-ops [data-tab]')) {
    b.addEventListener('click', () => {
      state.tab = b.dataset.tab;
      for (const x of document.querySelectorAll('#view-ops [data-tab]')) x.setAttribute('aria-pressed', String(x === b));
      renderOps();
    });
  }
  $('#btn-import').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', ev => {
    const files = [...ev.target.files];
    ev.target.value = '';
    if (files.length) importFiles(files);
  });
  $('#btn-back').addEventListener('click', () => { location.hash = '#/'; });
  $('#btn-msg-back').addEventListener('click', () => { location.hash = `#/e/${state.op.id}`; });
  initOpPanel();
  for (const b of document.querySelectorAll('#view-book [data-filter]')) {
    b.addEventListener('click', () => {
      state.filter = b.dataset.filter;
      for (const x of document.querySelectorAll('#view-book [data-filter]')) x.setAttribute('aria-pressed', String(x === b));
      renderBook();
    });
  }
  let searchTimer = null;
  $('#book-search').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.query = $('#book-search').value; renderBook(); }, 150);
  });
  $('#btn-csv').addEventListener('click', () => {
    const csvStats = { guarded: 0 };
    // operator comments only when asked for (the box is off on every load)
    download(toGeschaeftsbuchCSV(state.msgs, ';', csvStats, state.op, { comments: $('#csv-comments').checked ? state.comments : [] }), `${fileStem()}.csv`, 'text/csv');
    // Cells that started like a formula got a leading ' (../shared/js/csv.js).
    bookStatus('Geschäftsbuch (CSV) heruntergeladen', csvStats.guarded
      ? ` · ${csvStats.guarded} ${csvStats.guarded === 1 ? 'Wert' : 'Werte'} mit vorangestelltem ' (Anfang =, +, -, @ oder Steuerzeichen: Schutz vor Formeln im Tabellenprogramm. Die JSON-Sicherung bleibt unverändert.)`
      : '');
  });
  $('#btn-backup').addEventListener('click', exportBackup);
  $('#st-backup').addEventListener('click', exportBackup);
  onPanelOpen($('#print-range'), $('#pr-from-date'));
  $('#btn-print-cancel').addEventListener('click', () => closePanel($('#print-range'), $('#btn-print-book'), true));
  $('#print-range').addEventListener('submit', ev => { ev.preventDefault(); printBook(); });
  $('#btn-blank-form').addEventListener('click', printBlankForm);
  $('#btn-blank-form-book').addEventListener('click', printBlankForm);
  globalThis.addEventListener('hashchange', route);
  globalThis.addEventListener('pagehide', flushDraft);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushDraft(); });
}

async function main() {
  globalThis.NOTFUNK_STARTED = true;
  state.store = await openStorageWithNotices(openNotfunkStorage, $('#banner'));
  if (!state.store) {
    showFatal('Dieser Browser erlaubt keine lokale Speicherung (privater Modus?). Ohne Speicher kann das Meldebuch nichts sicher aufzeichnen.');
    return;
  }
  $('#st-backend').textContent = state.store.kind === 'indexeddb' ? 'IndexedDB' : 'localStorage (Ersatzspeicher)';
  if (state.store.kind !== 'indexeddb') {
    showFatal('Achtung: IndexedDB ist nicht verfügbar, die Daten liegen im kleineren Ersatzspeicher (localStorage). Häufig sichern.');
    alertState($('#banner'), 'warn');
  } else {
    offerFallbackMigration(state.store, $('#banner'));
  }
  wire();
  trackSiteHeaderHeight();
  tableRoles($('table.book')); // cards on phones (style.css)
  $('#btn-map').addEventListener('click', toggleMap);
  initForm();
  trackOnline();
  tick();
  setInterval(tick, 1000);
  initChannel();
  initPersistence();
  initOffline({
    build: globalThis.NOTFUNK_BUILD,
    // the update flow asks for the draft; only then is a notice shown again
    beforeReload: () => {
      state.forUpdate = true;
      return flushDraft().finally(() => { state.forUpdate = false; });
    },
    fileHidden: ['#offline-file-link', '#offline-card', '#data-sources-link', '#home-link', '#manual-link', '#help-manual'],
  });
  fill($('#st-source'), ' · ', repoLink('Quellcode', 'tools/notfunk'));
  loadCallbook();
  loadPlaces();
  loadRepeaterFooter();
  // "📍 Standort": the offline location search (as in Confirm); it also
  // builds the big location index in the background, after the page is up
  initLocationPanel();
  await route();
  // Everything is wired: the tests (and nothing else) wait for this.
  globalThis.NOTFUNK_READY = true;
}

main();
