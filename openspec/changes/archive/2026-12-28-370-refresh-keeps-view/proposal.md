## Why

In SOTA Alerts, "refresh alerts" moves and zooms the map so that it shows all markers. An operator who zoomed to their own region loses that view at each refresh, often during an activation chase under time pressure. A failed refresh already keeps the view. Only the successful refresh moves the map. Part 1 of issue #367.

Fixes #370. Refs #367.

## What Changes

- "refresh alerts" / "Alerts aktualisieren" keeps the centre and the zoom of the map, also when it succeeds.
- One exception: the start frames the markers when there is no kept view or when a shared link opens the page. When the load of alerts at the start fails, the first successful refresh does this framing, unless the operator moved the map or changed the date range before.
- A change of the date range and a shared link still frame the markers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-map`: "When the map frames the summits" no longer frames after a successful refresh, and names its tests.

## Impact

- Tools: SOTA Alerts.
- Files: `tools/sota-alerts/js/app.js` (one module variable, `framingOwed`, that the start sets, and each successful load and each view the operator chooses clears), comments in `tools/sota-alerts/js/map.js`, `tests/e2e/sota-alerts.spec.mjs`.
- No stored data changes. The kept view and its key `sota-alerts-map-view` stay. No request changes.
