## Context

The toolbar of SOTA Alerts had two mechanisms: a phone-only "filters" button that opened the whole toolbar (a Bootstrap collapse), and three panels ("bands/modes", "summit filter", the list) below the status line. Issue #372 asks for four groups that open in place, one row from 1024 px, and the controls of today in the same places by function. The shared parts of #371 already carry a disclosure: `tools/shared/js/panels.js` (`closeOnEscape`, `closePanel`), the `.btn.disclosure` look and `trackExpanded()` for the list.

## Decisions

### The groups are the existing panels in a new place

"filters", "summits" and "share" are Bootstrap collapses with `data-bs-toggle` buttons, as "bands/modes" was. Bootstrap keeps `aria-expanded`, and the shared look reads it. The list keeps its `hidden` panel beside the map and `trackExpanded()`. Each collapse is in the DOM directly after its button, so its content follows the button in the Tab order. Bootstrap's `.order-last.col-12` shows it as a full line below the row, so an open group does not cover the row or the focused control (SC 2.4.11).

Alternative: dropdowns that lie over the map. Rejected: they can cover the next focused control, and Bootstrap's dropdown script brings menu keys, which the issue forbids (no `role="menu"`).

### The date range is part of "filters" at every width

The date range is in the DOM between the "filters" button and its collapse. Below 768 px a CSS rule shows it only while the button has `aria-expanded="true"`, so the open state has one source. Esc in the date range closes an open "filters" at every width. So the script has no breakpoint branch.

### Counts

"filters (n)" counts the selected bands and modes. Own callsigns do not count, because they filter nothing. "summits (n)" counts the filters of the dots, the same number as "summit filter (n)" before. One function writes the label of a group button. It changes only the text, so the icon and the chevron stay.

### The second line of "summits" is labelled by "all summits"

The line of the dots is a `role="group"` with `aria-labelledby` on the "all summits" button. The text is then not on the screen two times.

### "locate me" is a Leaflet control

The map owns its controls (`js/map.js`). The button is a native `<button>` in a Leaflet bar, added after the zoom control, so it follows the zoom buttons in the Tab order. Its behaviour stays in `js/app.js` through a callback.

### One row from 1024 px

The German row is the widest. To fit it, the toolbar has 4 px gaps and 8 px side padding, the date fields are 7em with a narrow padding, and "refresh alerts" shows its icon only below 768 px. No visible label is hidden.

### The bands offered

`OFFERED_BANDS` and `bandsOffered()` in `js/alerts.js` hold the rule, next to the band table and its order. A band can be selected before an alert on it is posted.

## Consequences

- The phone's "filters" button and the `fallback` uses of `closeOnEscape()` go. The option itself stays in shared code without a caller, because this change touches only SOTA Alerts.
- About 20 Tab stops are before the map on a desktop, not 28.
- The map starts higher: about 113 px below the top at 1024 px, not 146 px or more.
