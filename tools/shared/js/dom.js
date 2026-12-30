// Tiny DOM helpers shared by the tools' UI modules (the one shared module
// that touches the DOM).

export const $ = sel => document.querySelector(sel);

// el('td', { class: 'x', onclick: fn }, 'text', childNode)
export function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === undefined || c === null || c === false) continue;
    node.append(c instanceof Node ? c : String(c));
  }
  return node;
}

// Replace a node's children. Unlike node.replaceChildren(), arrays are
// flattened and null/undefined/false are skipped (replaceChildren would
// render them as "[object HTMLLIElement]" / "null").
export function fill(node, ...children) {
  node.replaceChildren(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return node;
}

// The kind of a banner (a Bootstrap .alert with role=alert or status,
// bootstrap-theme.css maps the variants to the tokens): ok, warn or err.
// The one writer of the variant class: only it changes; the banner's other
// classes (storage-note, no-print, …) stay. The text states the kind, the
// colour only adds to it (WCAG 1.4.1).
const ALERT_VARIANT = { ok: 'alert-success', warn: 'alert-warning', err: 'alert-danger' };
export function alertState(node, kind) {
  node.classList.remove(...Object.values(ALERT_VARIANT));
  node.classList.add('alert', ALERT_VARIANT[kind]);
}

// A button in a banner (dismiss, retry, an action): quiet and compact, set
// off from the text. attrs.class adds hooks (update-action, …).
const ALERT_BUTTON = 'btn btn-sm btn-outline-secondary ms-2';
export function alertButton(label, onclick, attrs = {}) {
  const { class: cls, ...rest } = attrs;
  return el('button', { type: 'button', ...rest, class: cls ? `${ALERT_BUTTON} ${cls}` : ALERT_BUTTON, onclick }, label);
}

// Tables shown as cards on small screens (rows with display: grid): WebKit
// then no longer exposes them as tables, so the roles are set explicitly.
// rowRoles() for a row (header or body), tableRoles() once for the table.
export function rowRoles(tr) {
  tr.setAttribute('role', 'row');
  for (const c of tr.children) c.setAttribute('role', c.tagName === 'TH' ? 'columnheader' : 'cell');
  return tr;
}
export function tableRoles(table) {
  table.setAttribute('role', 'table');
  for (const g of table.querySelectorAll(':scope > thead, :scope > tbody')) g.setAttribute('role', 'rowgroup');
  for (const tr of table.querySelectorAll(':scope > thead > tr')) rowRoles(tr);
}

// Clipboard with a fallback for non-secure contexts (file://).
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // readonly: iOS would otherwise open the keyboard for the moment it's focused
    const ta = el('textarea', { readonly: true, class: 'visually-hidden' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

// Enter that only confirms an input-method composition (accents, CJK, …).
// Safari reports isComposing=false on that keydown, but keyCode 229.
export function isComposing(ev) {
  return ev.isComposing || ev.keyCode === 229;
}

// form.requestSubmit() (validation + submit event) where the browser has
// it (Safari only since 16), else the click on the submit button, which
// does the same.
export function submitForm(form) {
  if (typeof form.requestSubmit === 'function') form.requestSubmit();
  else form.querySelector('[type=submit]')?.click();
}

// aria-expanded of a button that shows/hides `panel` (via its hidden
// attribute), kept in sync wherever the panel is opened or closed.
export function trackExpanded(button, panel) {
  const sync = () => button.setAttribute('aria-expanded', String(!panel.hidden));
  sync();
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
}

// Completion dropdown directly under an input: shown while the input (or
// the dropdown) has focus and there is something in it. ↓ moves into the
// list, ↑/↓ within it, Enter picks, Esc closes. The items are not Tab stops
// (Tab goes on to the next field). Pointer-down on the list doesn't steal
// focus from the input, so a click always registers (also in Safari).
// enterPicksFirst: Enter in the input takes the first item; set it to false
// where the items are only guesses that must not replace valid input, or
// pass a function (first item's button -> boolean) to decide per Enter.
// onToggle(visible): called when the dropdown opens or closes.
// For screen readers it is a combobox (WAI-ARIA APG): the input says
// whether suggestions are open (aria-expanded) and where they are
// (aria-controls); the dropdown is a listbox, its buttons are options
// (aria-selected while focused), its heading lines ("Zuletzt verwendet:",
// "Kein Treffer …") options that cannot be chosen (aria-disabled), so they
// are still read.
let popoverIds = 0;

function popoverRoles(pop) {
  for (const c of pop.children) {
    if (c.tagName === 'BUTTON') {
      c.setAttribute('role', 'option');
      if (!c.hasAttribute('aria-selected')) c.setAttribute('aria-selected', 'false');
    } else if (c.querySelector('button')) {
      c.setAttribute('role', 'group');
      for (const b of c.querySelectorAll('button')) {
        b.setAttribute('role', 'option');
        if (!b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', 'false');
      }
    } else if (c.textContent.trim()) {
      c.setAttribute('role', 'option');
      c.setAttribute('aria-disabled', 'true');
    }
  }
}

export function popover(input, pop, { enterPicksFirst = true, label = 'Vorschläge', onToggle = null } = {}) {
  if (!pop.id) pop.id = `ac-pop-${++popoverIds}`;
  pop.setAttribute('role', 'listbox');
  if (!pop.hasAttribute('aria-label')) pop.setAttribute('aria-label', label);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-haspopup', 'listbox');
  input.setAttribute('aria-controls', pop.id);
  input.setAttribute('aria-autocomplete', 'list');
  pop.addEventListener('focusin', ev => { const o = ev.target.closest('[role=option]'); if (o) o.setAttribute('aria-selected', 'true'); });
  pop.addEventListener('focusout', ev => { const o = ev.target.closest('[role=option]'); if (o) o.setAttribute('aria-selected', 'false'); });
  const show = visible => {
    const changed = pop.hidden === visible;
    pop.hidden = !visible;
    input.setAttribute('aria-expanded', visible ? 'true' : 'false');
    if (changed && onToggle) onToggle(visible);
  };
  show(false);
  const focusInside = () => document.activeElement === input || pop.contains(document.activeElement);
  const api = {
    // Call after changing the dropdown's content.
    update() {
      pop.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
      popoverRoles(pop);
      show(!!pop.childElementCount && focusInside());
    },
    hide() {
      show(false);
    },
  };
  pop.addEventListener('pointerdown', ev => ev.preventDefault());
  input.addEventListener('focus', api.update);
  const later = () => setTimeout(() => { if (!focusInside()) api.hide(); }, 150);
  input.addEventListener('blur', later);
  pop.addEventListener('focusout', later);
  input.addEventListener('keydown', ev => {
    if (pop.hidden) return;
    if (ev.key === 'ArrowDown') {
      const b = pop.querySelector('button');
      if (b) { ev.preventDefault(); b.focus(); }
    } else if (ev.key === 'Enter' && !ev.shiftKey && !isComposing(ev) && enterPicksFirst) {
      const b = pop.querySelector('button');
      if (b && (typeof enterPicksFirst !== 'function' || enterPicksFirst(b))) {
        ev.preventDefault(); ev.stopPropagation(); b.click();
      }
    } else if (ev.key === 'Escape') {
      ev.stopPropagation();
      api.hide();
    }
  });
  pop.addEventListener('keydown', ev => {
    const items = [...pop.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      items[Math.min(i + 1, items.length - 1)]?.focus();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (i <= 0) input.focus(); else items[i - 1].focus();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      input.focus(); // first: the focus on the field shows the list (update())
      api.hide();
    }
  });
  return api;
}

// Move focus to the next control of a form, the way Tab would (used for
// Enter = next field). Skips hidden/disabled controls, dropdown items and
// tabindex=-1; a radio group counts once (its checked radio, else its first
// visible one).
export function focusNext(container, from) {
  const visible = n => !n.disabled && n.tabIndex >= 0 && !n.closest('[hidden], .ac-pop') && n.getClientRects().length > 0;
  const controls = [];
  const groups = new Set();
  for (const n of container.querySelectorAll('input, select, textarea, button')) {
    if (!visible(n)) continue;
    if (n.type === 'radio') {
      if (groups.has(n.name)) continue;
      const radios = [...container.querySelectorAll(`input[type=radio][name="${n.name}"]`)].filter(visible);
      groups.add(n.name);
      controls.push(radios.find(r => r.checked) || radios[0]);
    } else {
      controls.push(n);
    }
  }
  const i = controls.findIndex(n => n === from || (from.type === 'radio' && n.type === 'radio' && n.name === from.name));
  const next = controls[i + 1];
  if (next) next.focus();
  return next || null;
}

// Keyboard on a radio group (its visible radios): digits pick the n-th
// option (grades 1-5 map directly), Backspace/Delete clears the group
// (unless clearable is false).
export function radioDigitKey(ev, radios, after, clearable = true) {
  let pick;
  if (/^[1-9]$/.test(ev.key) && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
    pick = radios[Number(ev.key) - 1];
    if (!pick) return;
  } else if (!clearable || (ev.key !== 'Backspace' && ev.key !== 'Delete')) {
    return;
  }
  ev.preventDefault();
  for (const r of radios) {
    r.checked = r === pick;
    r.dataset.was = r.checked ? '1' : '';
  }
  (pick || ev.target).focus();
  after();
}

// Esc in a text input of `container` puts back the value it had when it got
// the focus, selects it and calls onRevert(input) so the caller can refresh
// what depends on it (before any finished change is saved). Nothing happens
// if the value is unchanged or the event was already handled: an open
// completion list takes Esc first (popover() stops it, a list may also
// preventDefault). `selector`: which inputs (default: plain text inputs).
export function revertOnEscape(container, { onRevert, selector = 'input:not([type])' } = {}) {
  container.addEventListener('focusin', ev => {
    if (ev.target.matches(selector)) ev.target.dataset.orig = ev.target.value;
  });
  container.addEventListener('keydown', ev => {
    const t = ev.target;
    if (ev.key !== 'Escape' || ev.defaultPrevented || !t.matches(selector) || t.dataset.orig === undefined) return;
    if (t.value === t.dataset.orig) return;
    ev.preventDefault();
    t.value = t.dataset.orig;
    onRevert?.(t);
    t.select();
  });
}
