// The "History" panel in the station view (Live Notes): the selected
// station's earlier sessions on this device with what was recorded there,
// and possible matches to decide on. Collapsed by default; the heading
// counts sessions and open follow-ups. Every entry opens its exact source
// (b / Back returns, drafts kept). Read-only except the explicit identity
// decisions. Records come from history.js; nothing leaves the device.

import { $, el, fill } from '../../shared/js/dom.js';
import { t } from './i18n.js';
import { setText, setAttr, rowButton, linkButton, pill } from './keyed.js';
import { hm } from './clock.js';
import { callText } from './roster.js';
import { openSource } from './searchui.js';
import { stationHistory, possibleMatches, historySummary, openFollowUps, HISTORY_STORES } from './history.js';
import { linkSameStation, markNotSame, resolveFollowUp, carryForward } from './ops.js';
import { isUnresolved } from './model.js';

// All sessions' records, read once per change (app.reload marks it stale).
let historyRecords = null;
let historyLoading = null;

export function historyStale() {
  historyRecords = null;
}

// All sessions' records (cached until the next change), also for the series
// summaries in Sessions & series.
export async function historyData(app) {
  if (historyRecords) return historyRecords;
  if (!historyLoading) {
    historyLoading = Promise.all(HISTORY_STORES.map(s => app.store.getAll(s))).then(lists => {
      historyRecords = Object.fromEntries(HISTORY_STORES.map((s, i) => [s, lists[i]]));
      historyLoading = null;
      return historyRecords;
    }, e => { historyLoading = null; throw e; });
  }
  return historyLoading;
}

// A carried-forward item's source, as a link (or null): "↪ from <date> ·
// <net> · <station>"; it opens the original in its session, Back returns.
export function provenanceButton(item) {
  if (!item.from) return null;
  return linkButton({ class: 'hint item-from', 'data-act': 'from' });
}

export function renderProvenance(btn, item) {
  if (!btn || !item.from) return;
  const f = item.from;
  const vars = { date: f.date || '?', label: f.label || t('history.adhoc'), call: f.call || '?' };
  setText(btn, t('history.from', vars));
  setAttr(btn, 'aria-label', t('history.fromLabel', vars));
}

export async function openProvenance(app, item) {
  const f = item && item.from;
  if (!f) return;
  const s = app.data.sessions.find(x => x.id === f.sessionId && !x.deleted);
  if (!s) { app.announce(t('history.sourceGone')); return; }
  await app.flush();
  app.nav.push();
  app.navigate(() => openSource(app, {
    kind: f.noteId ? 'note' : 'participant', field: 'note',
    sessionId: f.sessionId, participantId: f.participantId, noteId: f.noteId, roundId: f.roundId,
  }));
}

export function initHistory(app) {
  $('#btn-history').addEventListener('click', () => {
    app.ui.historyOpen = !app.ui.historyOpen;
    renderHistory(app);
  });
  $('#station-history').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    const p = app.participant(app.ui.selected);
    if (b.dataset.act === 'open') {
      // the exact source, Back returns here; drafts are kept before anything moves
      await app.flush();
      app.nav.push();
      app.navigate(() => openSource(app, {
        kind: b.dataset.note ? 'note' : 'participant', field: 'note',
        sessionId: b.dataset.session, participantId: b.dataset.pid, noteId: b.dataset.note || null, roundId: b.dataset.round || null,
      }));
      return;
    }
    if (!p || app.readOnly) return;
    if (b.dataset.act === 'same') {
      const r = await app.act(store => linkSameStation(store, app.ctx(), p.id, b.dataset.pid));
      if (r) app.announce(t('history.linked', { call: callText(p) }));
    }
    if (b.dataset.act === 'notSame') {
      const r = await app.act(store => markNotSame(store, app.ctx(), p.id, b.dataset.pid));
      if (r) app.announce(t('history.notSameDone'));
    }
    if (b.dataset.act === 'done' || b.dataset.act === 'reopen') {
      const r = await app.act(store => resolveFollowUp(store, app.ctx(), b.dataset.item, b.dataset.act === 'done'));
      if (r) app.announce(t(b.dataset.act === 'done' ? 'history.doneDone' : 'history.reopened'));
    }
    if (b.dataset.act === 'carry-task' || b.dataset.act === 'carry-point') {
      const as = b.dataset.act === 'carry-task' ? 'task' : 'point';
      const source = { date: b.dataset.date || '', label: b.dataset.label || '', call: b.dataset.call || '' };
      const r = await app.act(store => carryForward(store, app.ctx(), b.dataset.item, as, source));
      if (r) app.announce(t(as === 'task' ? 'history.carriedTask' : 'history.carriedPoint'));
    }
  });
}

function historyOpenButton(entry, n, children) {
  const attrs = { class: 'history-open d-inline-flex align-items-baseline gap-2 text-start', 'data-act': 'open', 'data-session': entry.session.id, 'data-pid': entry.participant.id };
  if (n) { attrs['data-note'] = n.note.id; attrs['data-round'] = n.note.roundId || ''; }
  return linkButton(attrs, children);
}

function historyItemBadge(kind, item) {
  const done = item.state === 'done';
  const label = item.carriedTo ? t('history.carried') : t(`history.${kind}.${done ? 'done' : 'open'}`);
  return pill(label, done ? '' : 'warn');
}

// done / reopen on a follow-up as shown in an entry (a carried one only
// reopens: its copy lives on in the other session)
function historyItemActs(app, item) {
  if (item.state === 'done') {
    return rowButton({ 'data-act': 'reopen', 'data-item': item.id, disabled: app.readOnly }, t('history.reopen'));
  }
  return rowButton({ 'data-act': 'done', 'data-item': item.id, disabled: app.readOnly }, t('history.done'));
}

// The open follow-ups of the history, oldest first, with what can be done
// about them here: done in place, or carried into this session.
function historyOpenRow(app, f) {
  const src = {
    'data-item': f.item.id, 'data-date': f.entry.session.date || '', 'data-label': f.entry.label || '',
    'data-call': callText(f.entry.participant), disabled: app.readOnly,
  };
  const text = String(f.item.text || '').trim() || f.note.text;
  return el('li', { class: 'history-followup d-flex flex-wrap align-items-center gap-2 py-1' },
    pill(t(`history.${f.item.kind}.open`), 'warn'),
    linkButton({ class: 'history-open d-inline-flex align-items-baseline gap-2 text-start', 'data-act': 'open', 'data-session': f.entry.session.id, 'data-pid': f.entry.participant.id, 'data-note': f.note.id, 'data-round': f.note.roundId || '' },
      `${text} — ${[f.entry.session.date, f.entry.label || t('history.adhoc')].filter(Boolean).join(' · ')}`),
    el('span', { class: 'd-inline-flex flex-wrap gap-1' },
      rowButton({ 'data-act': 'done', 'data-item': f.item.id, disabled: app.readOnly }, t('history.done')),
      rowButton({ 'data-act': 'carry-task', ...src }, t('history.carryTask')),
      rowButton({ 'data-act': 'carry-point', ...src }, t('history.carryPoint'))));
}

function historyNoteRow(app, entry, n) {
  const time = n.note.time && n.note.time.iso ? hm(n.note.time.iso) : '';
  const where = n.round ? `${t('round.indicator', { n: n.round.number })}${n.round.topic ? ` · ${n.round.topic}` : ''}` : '';
  return el('li', { class: 'history-note d-sm-flex flex-wrap align-items-baseline column-gap-2' },
    historyOpenButton(entry, n, [
      el('span', { class: 'font-monospace text-body-secondary' }, time),
      el('span', { class: 'text-body-secondary' }, where),
      el('span', { class: 'history-text' }, n.note.text),
    ]),
    n.response ? el('span', { class: 'hint d-inline-flex align-items-center gap-1' }, historyItemBadge('response', n.response), n.response.text ? ` ${n.response.text} ` : ' ', historyItemActs(app, n.response)) : null,
    n.task ? el('span', { class: 'hint d-inline-flex align-items-center gap-1' }, historyItemBadge('task', n.task), n.task.text ? ` ${n.task.text} ` : ' ', historyItemActs(app, n.task)) : null);
}

function historySessionEntry(app, p, entry) {
  const x = entry.participant;
  // the identity as recorded then, when it differs from today's
  const asThen = [x.call !== p.call ? callText(x) : '', x.name && x.name !== p.name ? x.name : ''].filter(Boolean).join(' · ');
  const head = [entry.session.date || '', entry.label || t('history.adhoc'), asThen ? t('history.asThen', { who: asThen }) : '']
    .filter(Boolean).join(' · ');
  return el('li', { class: 'history-session py-1' },
    el('div', { class: 'd-flex flex-wrap align-items-baseline column-gap-2 fw-semibold' },
      historyOpenButton(entry, null, el('span', {}, head)),
      el('span', { class: 'hint fw-normal' }, t('history.notes', { n: entry.notes.length }))),
    entry.notes.length ? el('ul', { class: 'list-unstyled ms-1 ms-sm-3 mb-0' }, entry.notes.map(n => historyNoteRow(app, entry, n))) : null);
}

function historyMatchRow(app, m) {
  const x = m.participant;
  const who = [callText(x), x.name].filter(Boolean).join(' · ');
  const where = [m.session.date, m.session.name || ''].filter(Boolean).join(' · ');
  return el('li', { class: 'd-flex flex-wrap align-items-center column-gap-3 row-gap-1 py-1' },
    el('span', {}, `${who} — ${where} (${t(`history.why.${m.why}`)})`),
    el('span', { class: 'd-inline-flex flex-wrap gap-1' },
      rowButton({ 'data-act': 'same', 'data-pid': x.id, disabled: app.readOnly }, t('history.same')),
      rowButton({ 'data-act': 'notSame', 'data-pid': x.id, disabled: app.readOnly }, t('history.notSame')),
      rowButton({ 'data-act': 'open', 'data-session': m.session.id, 'data-pid': x.id, 'aria-label': t('history.viewLabel', { who }) }, '↗')));
}

let historyRenderSeq = 0;

export async function renderHistory(app) {
  const box = $('#station-history');
  const p = app.participant(app.ui.selected);
  const btn = $('#btn-history');
  if (!app.s || !p) { box.hidden = true; btn.hidden = true; return; }
  const seq = ++historyRenderSeq;
  let records;
  try {
    records = await historyData(app);
  } catch (e) {
    console.error(String(e));
    box.hidden = true;
    btn.hidden = true;
    return;
  }
  // a newer render (another station, a change) took over meanwhile
  if (seq !== historyRenderSeq || app.participant(app.ui.selected) !== p) return;
  const history = stationHistory(records, p, app.s.id);
  const matches = possibleMatches(records, p, app.s.id);
  const sum = historySummary(history);
  btn.hidden = false;
  const empty = !sum.sessions && !matches.length;
  // shown open only when there is something to show
  const open = !!app.ui.historyOpen && !empty;
  const label = sum.sessions
    ? t('history.heading', { n: sum.sessions, open: sum.open })
    : isUnresolved(p.call) ? t('history.partial') : t('history.none');
  setText(btn, `${open ? '▾' : '▸'} ${label}${matches.length ? ` · ${t('history.maybe', { n: matches.length })}` : ''}`);
  setAttr(btn, 'aria-expanded', String(open));
  btn.disabled = empty;
  // the panel (below the meta line) only when opened
  box.hidden = !open;
  $('#history-body').hidden = !open;
  if (!open) return;
  const followUps = openFollowUps(history);
  fill($('#history-open-list'), followUps.length ? [
    el('li', { class: 'hint' }, t('history.openTitle')),
    ...followUps.map(f => historyOpenRow(app, f)),
  ] : []);
  fill($('#history-matches'), matches.length ? [
    el('li', { class: 'hint' }, t('history.matchesTitle')),
    ...matches.map(m => historyMatchRow(app, m)),
  ] : []);
  fill($('#history-list'), history.map(entry => historySessionEntry(app, p, entry)));
}
