// Storage notices of the offline tools (UI): what openToolStorage()
// reports while opening (another tab blocks the upgrade, another tab took
// the database over) and the offer to move records a session without
// IndexedDB left in the localStorage fallback.
//
// They use their own box (`.storage-note`, a Bootstrap alert inserted
// after the page's banner; its kind through alertState()) and never touch
// the banner itself, so its classes stay as the page set them for save
// errors.

import { el, fill, alertState, alertButton } from './dom.js';

const storageNotes = new WeakMap();

function showStorageNote(anchor, kind, ...content) {
  let note = storageNotes.get(anchor);
  if (!note) {
    note = el('div', { class: 'storage-note no-print' });
    anchor.after(note);
    storageNotes.set(anchor, note);
  }
  alertState(note, kind);
  note.setAttribute('role', kind === 'err' ? 'alert' : 'status');
  fill(note, ...content);
  note.hidden = false;
  return note;
}

function hideStorageNote(anchor) {
  const note = storageNotes.get(anchor);
  if (note) note.hidden = true;
}

const reloadButton = (label = 'Neu laden') => alertButton(label, () => location.reload());

// The texts of the opening notices; a tool in another language passes its
// own (any subset) as `strings`.
export const STORAGE_NOTICE_DE = {
  blocked: 'Warte auf die Datenbank: Ein anderer Tab dieses Tools hat noch eine ältere Version offen. '
    + 'Bitte jenen Tab schließen oder neu laden. Dann geht es hier von selbst weiter.',
  closed: 'Ein anderer Tab mit einer neueren Version hat die Datenbank übernommen. Diese Seite kann nichts mehr speichern. '
    + 'Bitte diese Seite neu laden.',
  reload: 'Neu laden',
};

// open(hooks): the tool's openStorage(); resolves to its result. anchor:
// the page's banner, the notices go right after it. hooks: more hooks for
// open() (e.g. a tool's own onUnavailable).
export async function openStorageWithNotices(open, anchor, strings = null, hooks = {}) {
  const text = strings ? { ...STORAGE_NOTICE_DE, ...strings } : STORAGE_NOTICE_DE;
  let waited = false;
  const store = await open({
    ...hooks,
    onBlocked(info) {
      waited = true;
      showStorageNote(anchor, 'warn', text.blocked);
      hooks.onBlocked?.(info);
    },
    onClosed(info) {
      showStorageNote(anchor, 'err', text.closed, reloadButton(text.reload));
      hooks.onClosed?.(info);
    },
  });
  if (waited) hideStorageNote(anchor);
  return store;
}

// Everything in the fallback as a JSON download, entries that aren't JSON
// with their key and stored text (nothing is deleted).
async function downloadFallback(store) {
  const data = await store.exportFallback();
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }));
  const a = el('a', { href: url, download: `ersatzspeicher-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const storageErrorText = e => String(e && (e.message || e.name) || e);

// Why a fallback record was not taken over (migrateFallback() reasons).
const KEPT_REASONS = {
  duplicate: 'Nummer bereits vergeben',
  parent: 'zugehöriger Datensatz fehlt',
  conflict: 'weicht vom gespeicherten ab',
  unreadable: 'nicht lesbar',
};

// "2 × Nummer bereits vergeben, 1 × nicht lesbar"
function keptReasonsText(reasons) {
  return Object.keys(KEPT_REASONS).filter(r => reasons[r]).map(r => `${reasons[r]} × ${KEPT_REASONS[r]}`).join(', ');
}

function keptNotice(store, anchor, found) {
  const reasons = found.reasons || {};
  const n = Object.keys(KEPT_REASONS).reduce((sum, r) => sum + (reasons[r] || 0), 0);
  showStorageNote(anchor, 'warn',
    `Das Tool hat ${n} Datensätze im Ersatzspeicher (localStorage) nicht übernommen. Sie bleiben dort erhalten (${keptReasonsText(reasons)}). `,
    alertButton('Als JSON sichern', () => downloadFallback(store).catch(e => console.error(e))),
    alertButton('Ausblenden', async () => {
      try { await store.dismissConflicts(); } catch (e) { console.warn(e); }
      hideStorageNote(anchor);
    }));
}

// IndexedDB is in use, but the localStorage fallback still holds records:
// offer to copy them over (store.migrateFallback(); nothing in IndexedDB
// is overwritten, what can't be copied stays in the fallback). Records it
// can't take (conflicting, unreadable) are shown apart, with a download,
// until dismissed.
export async function offerFallbackMigration(store, anchor) {
  let found = null;
  try {
    found = await store.fallbackData();
  } catch (e) {
    console.warn(e);
  }
  if (!found) return;
  if (!found.pending) {
    if (found.conflicts + found.unreadable > 0 && !found.conflictsSeen) keptNotice(store, anchor, found);
    return;
  }
  const offer = (...before) => showStorageNote(anchor, before.length ? 'err' : 'warn', ...before,
    `Im Ersatzspeicher (localStorage) liegen noch ${found.pending} Datensätze aus einer Sitzung ohne IndexedDB. Das Tool zeigt sie hier nicht an.`,
    alertButton(before.length ? 'Nochmals versuchen' : 'In IndexedDB übernehmen', run));
  async function run(ev) {
    ev.currentTarget.disabled = true;
    try {
      const r = await store.migrateFallback();
      const moved = r.copied + r.merged;
      showStorageNote(anchor, r.kept.length ? 'warn' : 'ok',
        `${moved} Datensätze aus dem Ersatzspeicher übernommen`,
        r.identical ? `, ${r.identical} waren schon vorhanden` : '',
        r.kept.length ? `. ${r.kept.length} bleiben im Ersatzspeicher (localStorage): ${
          keptReasonsText(r.kept.reduce((acc, k) => ({ ...acc, [k.reason]: (acc[k.reason] || 0) + 1 }), {}))}.` : '.',
        ' Zum Anzeigen bitte neu laden.', reloadButton());
    } catch (e) {
      console.error(e);
      offer('Übernahme fehlgeschlagen, die Daten bleiben unverändert: ', el('small', {}, storageErrorText(e)), '. ');
    }
  }
  offer();
}
