// Continuous Log: every note of the session in recorded order, across
// stations, grouped by round (older rounds collapsed like in Live Notes).
// The rows are the same note objects as in Live Notes and My Turn, edited
// with the same handlers (notes.js); each names and links its station.
// "Select notes" adds a checkbox to each row for moving several at once.
// Operator comments (no station) are rows of their own here, marked
// "Kommentar"; the log is where they are shown, found and edited.

import { $, el } from '../../shared/js/dom.js';
import { t } from './i18n.js';
import { keyedList, setText, setAttr, rowButton, linkButton } from './keyed.js';
import { openLogPdf } from './netpdf.js';
import { roundsSorted, liveOf, bySeq, isCommentNote } from './model.js';
import { initNoteList, noteRow, updateNoteRow, roundOpen, openMoveDialog, timeline, stationEvents, eventRow, updateEventRow, noteCountText } from './notes.js';
import { deleteNote } from './ops.js';
import { callText } from './roster.js';

export function initLog(app) {
  const box = $('#log-rounds');
  initNoteList(app, box);
  app.ui.logSelect = false;
  app.ui.logSelected = new Set();
  // the log's sections open and close on their own (not Live Notes')
  box.addEventListener('click', ev => {
    const toggle = ev.target.closest('button.log-toggle');
    if (!toggle) return;
    const rid = toggle.closest('section.round').dataset.key;
    app.ui.logOpen[rid] = toggle.getAttribute('aria-expanded') !== 'true';
    renderLog(app);
  });
  box.addEventListener('change', ev => {
    const cb = ev.target.closest('input.note-select');
    if (!cb) return;
    const id = cb.closest('li.note').dataset.key;
    if (cb.checked) app.ui.logSelected.add(id); else app.ui.logSelected.delete(id);
    renderLogBar(app);
  });
  app.ui.logOpen = {};
  $('#btn-log-pdf').addEventListener('click', () => openLogPdf(app));
  // expand or collapse every round at once
  $('#btn-log-all').addEventListener('click', () => {
    const open = $('#btn-log-all').dataset.allOpen !== 'true';
    for (const r of app.sd.rounds) app.ui.logOpen[r.id] = open;
    renderLog(app);
  });
  $('#btn-log-select').addEventListener('click', () => {
    app.ui.logSelect = !app.ui.logSelect;
    if (!app.ui.logSelect) app.ui.logSelected.clear();
    renderLog(app);
  });
  $('#btn-log-move').addEventListener('click', () => openMoveDialog(app, [...app.ui.logSelected]));
  $('#log-deleted-list').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-act=restore]');
    if (!b) return;
    const r = await app.act(store => deleteNote(store, app.ctx(), b.closest('li').dataset.key, true));
    if (r) app.announce(t(isCommentNote(r) ? 'comment.restored' : 'note.restored'));
  });
  app.onMoved = () => { app.ui.logSelected.clear(); app.render(); };
}

function renderLogBar(app) {
  const sel = app.ui.logSelected;
  setAttr($('#btn-log-select'), 'aria-pressed', String(app.ui.logSelect));
  setText($('#btn-log-select'), t(app.ui.logSelect ? 'log.selectDone' : 'log.select'));
  $('#btn-log-move').hidden = !app.ui.logSelect;
  $('#btn-log-move').disabled = !sel.size || app.readOnly;
  $('#btn-log-select').disabled = app.readOnly;
  setText($('#log-selected'), app.ui.logSelect ? t('log.selected', { n: sel.size }) : '');
}

export function renderLog(app) {
  const sorted = roundsSorted(app.sd.rounds);
  const parts = new Map(app.sd.participants.map(p => [p.id, p]));
  const notes = liveOf(app.sd.notes).sort(bySeq);
  // a note that is gone is no longer selected
  for (const id of [...app.ui.logSelected]) if (!notes.some(n => n.id === id)) app.ui.logSelected.delete(id);
  const isOpen = r => { const k = app.ui.logOpen[r.id]; return k !== undefined ? k : roundOpen(app, { id: r.id }, sorted) || r.id === app.s.currentRoundId; };
  const all = $('#btn-log-all');
  const allOpen = sorted.length > 0 && sorted.every(isOpen);
  all.dataset.allOpen = String(allOpen); // the label says what a click does (no pressed state)
  setText(all, t(allOpen ? 'log.collapseAll' : 'log.expandAll'));
  all.disabled = !sorted.length;
  keyedList($('#log-rounds'), sorted, {
    key: r => r.id,
    create: r => el('section', { class: 'card overflow-hidden round' },
      el('h3', { class: 'card-header d-flex align-items-center gap-2 px-2 py-1 mb-0 fs-6' },
        linkButton({ class: 'round-toggle log-toggle d-inline-flex align-items-center gap-1 text-reset fw-semibold text-start', 'aria-controls': `lb-${r.id}` }, el('span', { class: 'chev', 'aria-hidden': 'true' }), el('span', { class: 'rt' })),
        el('span', { class: 'hint fw-normal ms-auto' })),
      el('div', { class: 'round-body px-2 pb-2', id: `lb-${r.id}` }, el('ol', { class: 'notes list-group list-group-flush', id: `log-notes-${r.id}` }), el('p', { class: 'empty text-body-secondary fst-italic my-2' }))),
    update: (sec, r) => {
      const [head, body] = sec.children;
      const [toggle, counts] = head.children;
      const k = app.ui.logOpen[r.id];
      const open = k !== undefined ? k : roundOpen(app, { id: r.id }, sorted) || r.id === app.s.currentRoundId;
      setAttr(toggle, 'aria-expanded', String(open));
      setText(toggle.firstChild, open ? '▾' : '▸');
      setText(toggle.lastChild, [t('round.indicator', { n: r.number }), r.id === app.s.currentRoundId ? t('round.current') : '', r.topic].filter(Boolean).join(' · '));
      const list = notes.filter(n => n.roundId === r.id);
      setText(counts, noteCountText(list));
      sec.classList.toggle('current', r.id === app.s.currentRoundId);
      body.hidden = !open;
      const [ol, empty] = body.children;
      if (open) {
        keyedList(ol, timeline(list, stationEvents(app, r.id)), {
          key: x => (x.kind === 'note' ? x.n.id : `ev:${x.e.id}`),
          create: x => (x.kind === 'note' ? noteRow() : eventRow()),
          update: (li, x) => (x.kind === 'note'
            ? updateNoteRow(app, li, x.n, isCommentNote(x.n) ? null : parts.get(x.n.participantId) || { id: x.n.participantId, call: '?' }, r, {
              station: true, select: app.ui.logSelect, selected: app.ui.logSelected.has(x.n.id),
            })
            : updateEventRow(app, li, x.e, true)),
        });
      }
      empty.hidden = !open || list.length > 0;
      setText(empty, t('round.noNotesLog'));
    },
  });
  renderLogBar(app);
  // deleted notes of the session: restorable
  const deleted = app.sd.notes.filter(n => n.deleted).sort((a, b) => (a.deleted < b.deleted ? 1 : -1));
  $('#log-deleted').hidden = !deleted.length;
  setText($('#log-deleted-summary'), t('log.deletedOf', { what: noteCountText(deleted) }));
  keyedList($('#log-deleted-list'), deleted, {
    key: n => n.id,
    create: () => el('li', {}, el('span', {}), ' ', rowButton({ 'data-act': 'restore' })),
    update: (li, n) => {
      const p = parts.get(n.participantId);
      setText(li.firstChild, `${isCommentNote(n) ? t('comment.mark') : p ? callText(p) : '?'}: ${n.text}`);
      setText(li.lastChild, t('common.restore'));
      li.lastChild.disabled = app.readOnly;
    },
  });
}

// Open an operator comment where it is shown: its round in the Continuous
// Log, expanded, the row focused and highlighted (search, My Turn).
export function openCommentInLog(app, noteId) {
  const n = app.sd.notes.find(x => x.id === noteId);
  if (!n) return false;
  app.ui.logOpen[n.roundId] = true;
  app.ui.view = 'log';
  app.syncHash();
  app.render();
  const li = $('#log-rounds').querySelector(`li.note[data-key="${CSS.escape(noteId)}"]`);
  if (!li) return false;
  li.classList.add('highlight');
  setTimeout(() => li.classList.remove('highlight'), 2500);
  li.focus();
  li.scrollIntoView({ block: 'nearest' });
  return true;
}

// The rows j/k move through in the log.
export function logRows() {
  return [...document.querySelectorAll('#log-rounds .round-body:not([hidden]) li.note')];
}
