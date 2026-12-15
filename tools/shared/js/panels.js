// Panels that open in place (a form below a toolbar, the location search):
// Bootstrap collapses. The Bootstrap instance owns the open state and
// aria-expanded of the button that toggles the panel (data-bs-toggle); this
// module adds what Bootstrap lacks: the focus, and show()/hide() while the
// panel still moves (Bootstrap ignores both for the 0.35 s of its
// animation). Only for a panel whose open state lives in the page, not in a
// tool's own render state. The page loads bootstrap.bundle.min.js.

// A panel fills itself and takes the focus as soon as it starts to open
// (show.bs.collapse): Bootstrap makes it displayed right after that event;
// after the animation the first keys typed would be lost.
export function onPanelOpen(panel, first, prepare = null) {
  panel.addEventListener('show.bs.collapse', () => {
    prepare?.();
    queueMicrotask(() => first.focus());
  });
  // A click on its button while the panel still closes: Bootstrap ignores
  // it, and the operator would click into nothing. On window, in the capture
  // phase: before Bootstrap's own listener (document, capture), so a click
  // that only now starts to close the panel is not taken for a second one.
  const button = document.querySelector(`[data-bs-toggle="collapse"][aria-controls="${panel.id}"]`);
  window.addEventListener('click', ev => { if (button.contains(ev.target) && isClosing(panel, button)) openPanel(panel, button); }, true);
}

const isClosing = (panel, button) => panel.classList.contains('collapsing') && !panelIsOpen(button);

// Open, or opening: Bootstrap sets aria-expanded when a move starts.
export function panelIsOpen(button) {
  return button.getAttribute('aria-expanded') === 'true';
}

// The one way to open a panel from the code (its own button toggles it
// without this). A panel that still closes opens as soon as it is closed.
// Nothing happens when it is open already: no show event, so the caller
// fills it (panelIsOpen()).
export function openPanel(panel, button) {
  const collapse = bootstrap.Collapse.getOrCreateInstance(panel, { toggle: false });
  if (isClosing(panel, button)) panel.addEventListener('hidden.bs.collapse', () => collapse.show(), { once: true });
  else collapse.show();
}

// The one way to close a panel from inside. Bootstrap ignores hide() while
// the panel still opens: then it closes as soon as it is open.
export function closePanel(panel, button, focusButton) {
  const collapse = bootstrap.Collapse.getOrCreateInstance(panel, { toggle: false });
  const opening = panel.classList.contains('collapsing') && panelIsOpen(button);
  if (opening) panel.addEventListener('shown.bs.collapse', () => collapse.hide(), { once: true });
  else collapse.hide();
  if (focusButton) button.focus();
}
