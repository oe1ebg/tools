// The #warnings box (a live region), the one place that decides what it
// shows. Two kinds of warnings share it:
// - render warnings, about what renderAll() shows (date range outside
//   the feed, alerts that couldn't be placed): render(key, items, msg)
//   between begin() and flush(), built again on every render; `items` is
//   what the warning covers (the summits, the date range);
// - event warnings, from things that happened (loading alerts failed,
//   storage full, a shared link's summit missing): add(msg, key); they
//   stay until drop(key) says the problem is gone.
//
// Each warning has a ✕ (#366). A closed warning stays closed, in memory
// only (a reload shows all again), until it applies anew:
// - an event warning when add() gives it again (the action failed again)
//   or drop() clears it;
// - a render warning when it covers an item it did not cover when it was
//   closed (a summit was added, the range changed). A render without it
//   does not reopen it, so a filter that hides its summits for a while
//   does not bring it back.
//
// The box is only rewritten when the list changed, so a screen reader
// doesn't re-announce the same warnings on every click. A close removes
// only its row: the others stay the same nodes and are not announced
// again (SC 4.1.3).

import { el, fill } from '../../shared/js/dom.js';
import { i18nApply } from '../../shared/js/i18n.js';

// afterLast: where the focus goes when the last warning is closed.
export function createWarnings(box, { afterLast }){
  const eventWarnings = new Map(); // key -> text
  let renderWarnings = [];         // [{ key, items, text }]
  let pending = null;              // collecting during a render
  const closed = new Map();        // key -> null (event) or Set of the items it covered (render)

  function visible(){
    return [
      ...[...eventWarnings].map(([key, text]) => ({ key, text })),
      ...renderWarnings,
    ].filter(w => !closed.has(w.key));
  }

  // A text button, not Bootstrap's .btn-close: forced colours do not
  // recolour that one's image (as Notfunk's #btn-draft-banner).
  function row({ key, text }){
    return el('div', { class: 'd-flex align-items-start gap-2', 'data-key': key },
      el('span', { class: 'flex-grow-1' }, text),
      el('button', {
        type: 'button', class: 'btn btn-sm btn-outline-secondary border-0 px-2 py-1 flex-shrink-0 warning-close',
        'aria-label': 'dismiss warning', 'data-de-aria-label': 'Hinweis schließen',
        title: 'dismiss warning', 'data-de-title': 'Hinweis schließen',
      }, '✕'));
  }

  function show(){
    const next = visible();
    const current = [...box.children].map(r => r.firstChild.textContent);
    if (current.length === next.length && current.every((t, i) => t === next[i].text)) return;
    box.hidden = !next.length; // shown first: a live region must be there when its text changes
    fill(box, next.map(row));
    i18nApply(box);
  }

  // The focus goes to the next ✕, else the previous one, else afterLast
  // (SC 2.4.3).
  function close(r){
    const near = r.nextElementSibling || r.previousElementSibling;
    const target = near ? near.querySelector('.warning-close') : afterLast;
    const key = r.dataset.key;
    const rendered = renderWarnings.find(w => w.key === key);
    closed.set(key, rendered ? new Set(rendered.items) : null);
    r.remove();
    if (!box.children.length) box.hidden = true;
    target.focus();
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('.warning-close');
    if (b) close(b.parentElement);
  });

  return {
    add(msg, key){
      closed.delete(key);
      eventWarnings.set(key, '⚠ ' + msg);
      if (!pending) show();
    },
    drop(key){
      closed.delete(key);
      if (eventWarnings.delete(key) && !pending) show();
    },
    render(key, items, msg){
      pending.push({ key, items, text: '⚠ ' + msg });
    },
    begin(){ pending = []; },
    flush(){
      renderWarnings = pending || [];
      pending = null;
      for (const w of renderWarnings){
        const was = closed.get(w.key);
        if (was && !w.items.every(i => was.has(i))) closed.delete(w.key);
      }
      show();
    },
  };
}
