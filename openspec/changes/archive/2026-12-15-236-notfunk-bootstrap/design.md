## Context

Issue #236 moves Notfunk to Bootstrap 5.3. Confirm did this before (#235, change 252). This change uses the same patterns, so the two offline tools have one mechanism each for panels, dialogs and banners.

## Decisions

### The two panels are a collapse, not an offcanvas

As in change 252: the operator opens them while the list of operations or the message book stays in view. An offcanvas is a dialog that covers the page and traps the focus. The Bootstrap instance owns the open state and `aria-expanded`. The first field gets the focus when the panel starts to open, not after the animation, so no typed key is lost.

Bootstrap ignores `hide()` while a panel still opens (0.35 s). Esc directly after "+ Neuer Einsatz" must close the panel, so `closePanel()` in `js/app.js` hides such a panel when it is open (`shown.bs.collapse`). Each way to close a panel from inside goes through this function.

### The step dialog uses the shared modal frame

`<dialog class="modal">` with Bootstrap's modal markup, opened by `showModal()`, as the help dialog. It has no `.modal-dialog-scrollable`: that clips the list of suggested names, which can be longer than the dialog.

### The phone cards stay a restyled table

As in change 252: Bootstrap has no table-to-card layout. A second rendering as `.card` elements breaks the row reuse (`syncRows`) or the table semantics for screen readers.

### The radio chips stay shared custom CSS

`.btn-check` can replace `.radio-group`, but Confirm uses the same chips with its graded tints. One change for both tools comes with the removal of `forms.css` (#239).

## Consequences

- The look rules of clickable cards, of the text beside card buttons (`.grow-text`) and of the offline icon are in `bootstrap-theme.css`, because two tools use them.
- A panel ignores a toggle of its button while it animates. This is Bootstrap's behaviour.
