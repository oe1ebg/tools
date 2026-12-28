# sota-panels: decisions

## Context

The toolbar of SOTA Alerts holds controls for filters, summits, the list and sharing. Operators use it during an activation or a chase, often on a phone, so the map must keep most of the screen. The shared disclosure parts of #371 carry the open state: `tools/shared/js/panels.js` and the `.btn.disclosure` look.

## Decisions

### Groups are disclosures that open below the row

Issue #372 (change `2026-12-28-372-toolbar-groups`). "filters", "summits" and "share" are Bootstrap collapses, and the list is a panel beside the map with the `hidden` attribute. Each collapse is in the DOM directly after its button, so its content follows the button in the Tab order. Bootstrap's `.order-last.col-12` shows it as a line of its own below the row. So an open group does not cover the row or the focused control (WCAG 2.2 SC 2.4.11).

Alternative: dropdowns over the map. Rejected: a dropdown can cover the next focused control, and Bootstrap's dropdown script brings the keys of a menu, which is not the pattern of a disclosure.

### The date range is part of "filters"

The date range is in the DOM between "filters" and its collapse. Below 768 px a CSS rule shows it only while "filters" has `aria-expanded="true"`. Esc in the date range closes an open "filters" at every width. So the open state has one source, and the script has no breakpoint branch.

## Consequences

- A new control goes into one of the groups, and the closed toolbar must stay one row from 1024 px in German (`tests/e2e/sota-alerts.spec.mjs`, "toolbar: from 1024 px …").
