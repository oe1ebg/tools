// The help of a tool (#108 C1): a <dialog id="help-dlg">, opened by the
// header button "? Hilfe" (#btn-help, the last control of the header in
// every tool) or the ? key outside text fields. `keys` adds keys that open
// it from anywhere, also from a text field (Notfunk: F1); `enabled()` can
// limit the keys to a view. Esc or #help-close closes it and puts the focus
// back where it was; the input is untouched. Section links (.help-nav a)
// scroll inside the dialog without changing the page's address; with a
// help in two languages (data-lang-only blocks, i18n.js) a link goes to
// the shown one (its section id, or that id + "-de").
//
// The frame is Bootstrap's modal markup in a native <dialog class="modal">
// (bootstrap-theme.css, "Dialogs"), not Bootstrap's Modal JS: every other
// dialog of the tools is a native <dialog> too (one mechanism); showModal()
// puts it in the top layer (above the sticky header and the update bar),
// makes the page inert and closes it on Esc, while Bootstrap's Modal only
// traps the focus and gives it back only when opened through its data
// attributes (not for ? or F1); and no page has to load the JS bundle.

import { $, isComposing } from './dom.js';

export function initHelpDialog({ keys = [], enabled = () => true } = {}) {
  const dlg = $('#help-dlg');
  const btn = $('#btn-help');
  if (!dlg || !btn) return;
  let back = null;
  const open = () => {
    if (dlg.open) return;
    back = document.activeElement;
    dlg.showModal();
    $('#help-close')?.focus();
  };
  dlg.addEventListener('close', () => { if (back?.isConnected) back.focus(); back = null; });
  $('#help-close')?.addEventListener('click', () => dlg.close());
  btn.addEventListener('click', open);
  for (const a of dlg.querySelectorAll('.help-nav a')) {
    a.addEventListener('click', ev => {
      ev.preventDefault();
      const id = a.getAttribute('href');
      const target = [...dlg.querySelectorAll(`${id}, ${id}-de`)].find(n => !n.closest('[hidden]'));
      target?.scrollIntoView({ block: 'start' });
    });
  }
  document.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || isComposing(ev) || dlg.open || !enabled()) return;
    const typing = ev.target.closest?.('input, textarea, select, [contenteditable]');
    if (keys.includes(ev.key) || (ev.key === '?' && !typing)) {
      ev.preventDefault();
      open();
    }
  });
}
