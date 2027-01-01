// Keyed list rendering that patches rows in place: a row is created once
// per key and then only updated (update() changes what differs), so a
// focused field, its caret and the scroll position survive re-renders and
// autosaves. Rows move only when the order changed. DOM only through the
// node methods used here. At the end: the parts of a row every view shares.

import { el } from '../../shared/js/dom.js';

// parent: the list element. items: in display order. key(item) -> string.
// create(item) -> node. update(node, item): bring the node up to date.
export function keyedList(parent, items, { key, create, update }) {
  const old = new Map();
  for (const n of [...parent.children]) {
    if (n.dataset && n.dataset.key) old.set(n.dataset.key, n);
    else n.remove(); // placeholders (an empty-list note)
  }
  const nodes = [];
  for (const item of items) {
    const k = key(item);
    let n = old.get(k);
    if (n) old.delete(k);
    else {
      n = create(item);
      n.dataset.key = k;
    }
    update(n, item);
    nodes.push(n);
  }
  for (const n of old.values()) n.remove();
  // move only what is out of place; keep focus on a moved row
  const active = document.activeElement;
  let cur = parent.firstElementChild;
  for (const n of nodes) {
    if (cur === n) { cur = cur.nextElementSibling; continue; }
    const hadFocus = n.contains(active);
    const sel = hadFocus && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
    parent.insertBefore(n, cur);
    if (hadFocus && document.activeElement !== active) {
      active.focus({ preventScroll: true });
      if (sel) try { active.setSelectionRange(sel[0], sel[1]); } catch { /* not a text field */ }
    }
  }
  return nodes;
}

// Set a text only when it differs (no needless mutation, no repeated
// screen-reader announcement).
export function setText(node, text) {
  const s = String(text ?? '');
  if (node.textContent !== s) node.textContent = s;
}

export function setAttr(node, name, value) {
  if (value === null || value === undefined || value === false) {
    if (node.hasAttribute(name)) node.removeAttribute(name);
  } else {
    const s = value === true ? '' : String(value);
    if (node.getAttribute(name) !== s) node.setAttribute(name, s);
  }
}

// A field's value, but not while the user is typing in it.
export function setValue(field, value) {
  const s = String(value ?? '');
  if (document.activeElement !== field && field.value !== s) field.value = s;
}

// An accessible name that starts with what the control shows (WCAG 2.5.3,
// label in name), then the detail: "☐ danach – Aufgabe nach der Runde zu
// dieser Notiz". Call after setting the visible text.
export function setNamed(node, detail) {
  const shown = node.textContent.replace(/\s+/g, ' ').trim();
  setAttr(node, 'aria-label', detail ? `${shown} – ${detail}` : null);
}

// A button in a row (notes, stations, sessions, …): quiet and compact.
// attrs.class adds hooks (danger, flag, …).
export function rowButton(attrs, ...kids) {
  const { class: cls, ...rest } = attrs;
  return el('button', { type: 'button', ...rest, class: `btn btn-sm btn-outline-secondary${cls ? ` ${cls}` : ''}` }, ...kids);
}

// A button that reads as a link: in a row's text (a station, a source).
export function linkButton(attrs, ...kids) {
  const { class: cls, ...rest } = attrs;
  return el('button', { type: 'button', ...rest, class: `btn btn-link p-0${cls ? ` ${cls}` : ''}` }, ...kids);
}

// "Nothing here yet" in a list.
export function emptyRow(text) {
  return el('li', { class: 'list-group-item empty text-body-secondary fst-italic', 'data-key': '' }, text);
}

// A badge. kind: ok, warn (the theme's chips), own, ncs (filled), on-air (for
// screen readers only: the row shows it by its bar and its marker).
const PILL_LOOK = { own: ' text-bg-primary fw-semibold', ncs: ' text-bg-primary fw-semibold', 'on-air': ' visually-hidden' };
export function pill(text, kind = '', title = null) {
  return el('span', { class: `badge rounded-pill chip pill${kind ? ` ${kind}` : ''}${PILL_LOOK[kind] || ''}`, title }, text);
}
