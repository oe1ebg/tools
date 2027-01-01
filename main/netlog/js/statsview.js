// The statistics card of a series (#83) in "Sessions & series": opened with the "Statistics"
// button on the series heading, built only while it is open and read lazily then (the records of
// the series' sessions from the stores; never at startup, nothing leaves the device). The numbers
// come from stats.js, their texts from statsmodel.js; this module only draws them.

import { el, fill } from '../../shared/js/dom.js';
import { t, lang } from './i18n.js';
import { setText, rowButton } from './keyed.js';
import { sessionsOf } from './model.js';
import { zone, timeMode } from './clock.js';
import { seriesStatistics } from './stats.js';
import { smSummary, smLeaderboard, smMatrix, smSessions, smRotation } from './statsmodel.js';
import { download } from './dataui.js';
import { NETLOG_CSV_MIME } from './export.js';
import { seriesStatsCsv, seriesStatsBase } from './statsexport.js';
import { statsPdfModel } from './statspdfmodel.js';
import { statsPdf } from './statspdf.js';

// the stores whose records statistics read (eventId = the session's id)
const SV_STORES = ['participants', 'rounds', 'contributions', 'notes', 'events'];

// Per series card: { open, busy, again, shown, app, series, stats } (in memory only; the card is
// closed after a reload). stats: the result on screen, what the export buttons write.
const svState = new Map();
const svOf = key => {
  if (!svState.has(key)) svState.set(key, { open: false, busy: false, again: false, shown: '', app: null, series: null, stats: null });
  return svState.get(key);
};

async function svLoad(app, seriesId) {
  const sessions = sessionsOf(app.data.sessions, seriesId);
  return Promise.all(sessions.map(async session => {
    const lists = await Promise.all(SV_STORES.map(s => app.store.getByEvent(s, session.id)));
    return { session, ...Object.fromEntries(SV_STORES.map((s, i) => [s, lists[i]])) };
  }));
}

// ---------- drawing ----------

const svQty = q => [q.text, q.note ? el('small', { class: 'text-body-secondary' }, ' ', q.note) : null];

// a table in a scrolling region of its own (reflow at 320 px: the page itself never scrolls
// sideways), named by its caption
function svTable(id, title, head, rows) {
  return el('div', { class: 'st-scroll table-responsive position-relative', role: 'region', tabindex: '0', 'aria-labelledby': `${id}-cap` },
    el('table', { class: 'table st-table' },
      el('caption', { class: 'visually-hidden', id: `${id}-cap` }, title),
      el('thead', {}, el('tr', {}, head.map(h => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, rows)));
}

const svStation = r => [el('b', { class: 'call font-monospace' }, r.call), r.name ? el('span', { class: 'text-body-secondary' }, ' ', r.name) : null];

function svBlock(id, title, ...kids) {
  return el('section', { class: 'mt-3', 'aria-labelledby': `${id}-h` }, el('h5', { class: 'fs-6 fw-bold', id: `${id}-h` }, title), kids);
}

function svSummary(stats) {
  const s = smSummary(stats);
  const items = [
    t('stats.sessions', { n: s.sessions }),
    t('stats.stations', { n: s.stations }),
    t('stats.unknownTimes', { n: s.unknownTimes }),
    t('stats.excluded', { n: s.excluded }),
  ];
  return el('ul', { class: 'st-summary list-unstyled d-flex flex-wrap column-gap-3 row-gap-1 my-1' }, items.map(x => el('li', {}, x)));
}

function svLeaderboard(id, stats) {
  const rows = smLeaderboard(stats);
  return svBlock(id, t('stats.lbTitle'),
    svTable(`${id}-t`, t('stats.lbCaption'),
      [t('stats.rank'), t('stats.station'), t('stats.attended'), t('stats.timePresent'), t('stats.speaking'), t('stats.ncsSessions'), t('stats.lastSeen')],
      rows.map(r => el('tr', {},
        el('td', { class: 'text-end' }, String(r.rank)),
        el('th', { scope: 'row' }, svStation(r)),
        el('td', {}, r.attendedText),
        el('td', { class: 'font-monospace' }, svQty(r.timePresent)),
        el('td', { class: 'font-monospace' }, svQty(r.speaking)),
        el('td', { class: 'text-end' }, String(r.ncsSessions)),
        el('td', { class: 'font-monospace' }, r.lastSeen)))));
}

function svMatrix(id, stats) {
  const m = smMatrix(stats);
  return svBlock(id, t('stats.matrixTitle'),
    el('p', { class: 'hint' }, t('stats.matrixLegend')),
    svTable(`${id}-t`, t('stats.matrixCaption'),
      [t('stats.station'), ...m.sessions.map(s => [el('span', { class: 'font-monospace' }, s.date), s.number ? el('br') : null, s.number])],
      m.rows.map(r => el('tr', {},
        el('th', { scope: 'row' }, svStation(r)),
        r.cells.map(c => el('td', { class: `st-cell${c.attended ? ' here' : ''}` },
          c.attended ? null : el('span', { class: 'visually-hidden' }, t('stats.absent')),
          el('span', { class: 'font-monospace', 'aria-hidden': c.attended ? null : 'true' }, c.text),
          c.note ? el('small', { class: 'text-body-secondary' }, ' ', c.note) : null,
          c.ncs ? el('span', { class: 'rr-tag ncs ms-1' }, 'NCS') : null))))));
}

function svSessions(id, stats) {
  const rows = smSessions(stats);
  return svBlock(id, t('stats.sessionsTitle'),
    el('p', { class: 'hint' }, t('pdf.times', { zone: zone() })),
    svTable(`${id}-t`, t('stats.sessionsCaption'),
      [t('stats.date'), t('stats.session'), t('stats.length'), t('stats.rounds'), t('stats.present'), t('stats.ncs')],
      rows.map(r => el('tr', {},
        el('th', { scope: 'row', class: 'font-monospace' }, r.date),
        el('td', {}, [r.number, r.name].filter(Boolean).join(' ')),
        el('td', { class: 'font-monospace' }, r.span ? [r.span, el('br')] : null, svQty(r.length)),
        el('td', {}, r.rounds.length
          ? r.rounds.map(x => el('div', {}, t('stats.roundN', { n: x.number ?? '?' }), ': ', el('span', { class: 'font-monospace' }, svQty(x.duration))))
          : t('stats.noRounds')),
        el('td', { class: 'text-end' }, String(r.present)),
        el('td', {}, r.ncs.length ? r.ncs.map(c => el('div', { class: 'call font-monospace' }, c)) : '–')))));
}

function svRotation(id, stats) {
  const rows = smRotation(stats);
  return svBlock(id, t('stats.rotationTitle'),
    el('p', { class: 'hint' }, t('pdf.times', { zone: zone() })),
    svTable(`${id}-t`, t('stats.rotationCaption'),
      [t('stats.date'), t('stats.session'), t('stats.ncs')],
      rows.map(r => el('tr', {},
        el('th', { scope: 'row', class: 'font-monospace' }, r.date),
        el('td', {}, r.number),
        el('td', {}, r.holders.length
          ? r.holders.map(h => el('div', {},
            el('b', { class: 'call font-monospace' }, h.call), ' ',
            el('span', { class: 'font-monospace' }, h.from || h.to ? `${h.from || '?'}–${h.to || '?'} ${h.zone} · ` : '', svQty(h.duration))))
          : '–')))));
}

// the whole card body for one result
function svDraw(id, stats) {
  if (!stats.sessionCount) return [el('p', { class: 'empty text-body-secondary fst-italic' }, t('stats.empty'))];
  return [
    svSummary(stats),
    el('p', { class: 'hint st-estimate' }, el('b', {}, t('stats.estimateTitle')), ' ', t('stats.estimateNote')),
    stats.leaderboard.length ? svLeaderboard(id, stats) : el('p', { class: 'empty text-body-secondary fst-italic' }, t('stats.noStations')),
    stats.leaderboard.length ? svMatrix(id, stats) : null,
    svSessions(id, stats),
    svRotation(id, stats),
  ];
}

// ---------- export ----------

// One file per button: the PDF sheet or the CSV of what is on screen. An export is no backup (no
// backup time is recorded). The message goes through the page's live region; focus stays put.
function svExport(key, kind) {
  const st = svOf(key);
  if (!st.stats || !st.stats.sessionCount || !st.app) return;
  try {
    const now = new Date().toISOString();
    const name = st.series ? st.series.name : '';
    const base = seriesStatsBase(name, now.slice(0, 10));
    if (kind === 'csv') download(seriesStatsCsv(st.stats, name, t), `${base}_${t('stats.file.csv')}`, NETLOG_CSV_MIME);
    else download(statsPdf(statsPdfModel(st.stats, { seriesName: name, generatedIso: now })), `${base}_${t('stats.file.pdf')}`, 'application/pdf');
    st.app.announce(t('export.done'));
  } catch {
    st.app.announce(t('stats.exportFailed'));
  }
}

// The buttons are usable once the shown result has sessions; else they are disabled and the text
// beside them says why (no sessions yet, or still calculating).
function svSyncExport(panel, st) {
  const ready = Boolean(st.stats && st.stats.sessionCount);
  const note = panel.querySelector('.st-export-note');
  setText(panel.querySelector('.st-export-label'), t('stats.export'));
  setText(panel.querySelector('.st-export-pdf'), t('stats.exportPdf'));
  setText(panel.querySelector('.st-export-csv'), t('stats.exportCsv'));
  for (const b of panel.querySelectorAll('.st-export button')) b.disabled = !ready;
  setText(note, ready ? '' : t(st.stats ? 'stats.exportNone' : 'stats.exportWait'));
}

// ---------- the card ----------

// The statistics panel of the series card `key`: (re)read and draw while it is open. The status
// line is a live region; focus never moves. A result identical to what is shown is not redrawn
// (focus and scroll positions in the tables survive other re-renders).
async function svRefresh(app, key, seriesId, panel) {
  const st = svOf(key);
  if (st.busy) { st.again = true; return; }
  st.busy = true;
  const status = panel.querySelector('.st-status');
  const body = panel.querySelector('.st-body');
  try {
    if (!st.shown) setText(status, t('stats.loading'));
    const stats = seriesStatistics(await svLoad(app, seriesId));
    if (st.open) { st.stats = stats; svSyncExport(panel, st); }
    const sig = `${lang()}|${timeMode()}|${JSON.stringify(stats)}`;
    if (st.open && sig !== st.shown) {
      st.shown = sig;
      fill(body, svDraw(`st-${key}`, stats));
    }
    setText(status, st.open ? t('stats.ready', { n: stats.sessionCount }) : '');
  } catch {
    st.shown = '';
    st.stats = null;
    fill(body);
    svSyncExport(panel, st);
    setText(status, t('stats.error'));
  } finally {
    st.busy = false;
    if (st.again) { st.again = false; if (st.open) svRefresh(app, key, seriesId, panel); }
  }
}

export function statsPanel(key) {
  const id = `series-stats-${key}`;
  return el('div', { class: 'stats-panel px-3 py-2 border-top', id, hidden: true },
    el('h4', { class: 'st-title fs-6 fw-bold mb-1' }),
    el('p', { class: 'st-status hint mb-0', role: 'status' }),
    el('div', { class: 'st-export d-flex flex-wrap align-items-center gap-2 my-2', role: 'group', 'aria-labelledby': `${id}-xl` },
      el('span', { class: 'st-export-label fw-semibold', id: `${id}-xl` }),
      rowButton({ class: 'st-export-pdf', 'data-act': 'stats-pdf', 'aria-describedby': `${id}-xn`, onclick: () => svExport(key, 'pdf') }),
      rowButton({ class: 'st-export-csv', 'data-act': 'stats-csv', 'aria-describedby': `${id}-xn`, onclick: () => svExport(key, 'csv') }),
      el('span', { class: 'st-export-note hint', id: `${id}-xn` })),
    el('div', { class: 'st-body' }));
}

// Bring a card's panel and its button up to date (called by every render of the list).
export function syncStats(app, g, panel, btn) {
  const st = svOf(g.key);
  st.app = app;
  st.series = g.series;
  panel.hidden = !st.open;
  if (btn) btn.setAttribute('aria-expanded', String(st.open));
  if (!st.open) return;
  setText(panel.querySelector('.st-title'), t('stats.title'));
  svSyncExport(panel, st);
  svRefresh(app, g.key, g.series.id, panel);
}

// The "Statistics" button of a card: opens or closes the panel; focus stays on the button.
export function toggleStats(app, g, panel, btn) {
  const st = svOf(g.key);
  st.open = !st.open;
  if (!st.open) { st.shown = ''; st.stats = null; fill(panel.querySelector('.st-body')); setText(panel.querySelector('.st-status'), ''); }
  syncStats(app, g, panel, btn);
}
