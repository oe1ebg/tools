## Context

Issue #237 moves Netlog to Bootstrap 5.3, as #235 did for Confirm and #236 for Notfunk. Netlog draws its views again after each write (`render()` in `js/app.js`, `keyedList()` in `js/keyed.js`), and the operator works with the keyboard during a live net.

## Decisions

### Collapse only for panels whose state lives in the page

The two forms and the status panel are Bootstrap collapses: nothing but the panel itself knows if it is open, so the Bootstrap instance can own the state and `aria-expanded`.

The details of a station, the history, the rounds, the series cards and the statistics stay as they are: `render()` sets `hidden` and `aria-expanded` from the state of the tool, some of it stored. A collapse there has two owners of one state. Bootstrap ignores `show()` and `hide()` for the 0.35 s of its animation, so a redraw in that time leaves the panel and the state different.

### One module for the panels

`onPanelOpen()` and `closePanel()` were in Notfunk. Netlog needs them too, and Confirm and the location search had `hide()` calls without the guard for a panel that still opens. `tools/shared/js/panels.js` is the one place now. Alternative: a copy for each tool. Rejected: the guard was missing in two of three places already.

### One form closes the other from its own show event

Bootstrap's `data-bs-parent` closes the other panel with `hide()`, which does nothing while that panel still opens. Thus both forms could be open. Each form closes the other one with `closePanel()` when it starts to open.

### The status panel is a collapse, not a Dropdown

Bootstrap's Dropdown takes the arrow keys on its button, also when the menu is closed. In Netlog the arrow keys move in the list of participants. The panel also holds status text and one button, not a menu. The collapse needs two things of our own, which Bootstrap does not have: Esc from anywhere, and a click outside.

### The view tabs are links, not Bootstrap tabs

They are addresses (`#/s/…`), so they stay links in a `<nav>` with `aria-current`. Only the look is Bootstrap's `.nav-pills`.

### The printed report keeps its own CSS

`.print-report` is a page for paper: fixed sizes, black on white in both themes. Bootstrap's print rules do not know it. This change does not touch it.

## Consequences

- A panel ignores a toggle of its own button while it animates. This is Bootstrap's behaviour.
- `aria-expanded` of "+ Neue Serie" / "+ New series" is also `true` while a series is edited: it is the same form.
