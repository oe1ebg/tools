## Context

The box above the map (`#warnings`, a live region) has two kinds of warnings. Render warnings (date range, past range, alerts without a position) are made again on each render. Event warnings (a failed load, save, location, map layer, shared link) have a key and stay until the problem is gone. Issue #366 asks for a close button on each, and says when a closed warning comes back.

## Decisions

### One owner

`createWarnings()` (`js/warnings.js`) already decides alone what the box shows. It now also holds which warnings are closed, in memory only. `app.js` gives each render warning an identity (a key and the items it covers) and decides nothing about visibility. Alternative: filter in the `check…()` functions of `app.js`. Rejected: a second place that decides visibility, and event warnings would get no button.

### Identity: a key and the items it covers

- Positions: key `missing`, items = the summit references.
- Date range and past range: key `range` / `past-range`, one item `from..to`. One item and not two: with two, the range (B, B) would count as covered by (A, B).

A closed render warning stays closed while each of its items was covered when it was closed. It comes back when it covers a new item. A render without the warning does not reopen it: a band filter that hides the placeholder alert for a while does not bring the warning back. Consequence: a range warning closed for range R stays closed after a move to another range without a warning and back to R.

The past-range note is not named in the issue. It is treated like the date-range warning.

### Event warnings come back when they are given again

An event warning that is given again (the action failed again) or dropped (the action succeeded) is no longer closed. This needs no change in `app.js`: every failure already gives its warning again. A warning about skipped alerts in the feed is given again on each refresh that skips alerts, so it comes back after such a refresh.

### A close removes only its row

A close removes the row's node and does not rebuild the box. Removals in a `role=status` region are not announced, and the other rows stay the same nodes, so a screen reader does not read them again (SC 4.1.3). Rebuilding the box when a warning is added is not changed.

### The focus

After a close, the focus goes to the ✕ of the next warning, else of the previous one, else to the map (`#map`, a Tab stop through Leaflet's keyboard support) (SC 2.4.3).

### A text button, not `.btn-close`

The ✕ is a text button with the Bootstrap `.btn` classes, as Notfunk's `#btn-draft-banner`. Bootstrap's `.btn-close` is an image that forced colours do not recolour. Target: at least 24×24 CSS px, 44 px with a coarse pointer (SC 2.5.8).
