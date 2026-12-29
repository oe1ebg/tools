## Why

The header, the toolbar and the status line take much of a small screen above the map. Only the filters on a phone fold in today. An operator who only watches the map cannot give it the full height. This is part 4 of issue #367. The grouped toolbar and the header of part 3 (#372) and the shared disclosure look of part 2 (#371) are in place.

Fixes #373. Refs #367.

## What Changes

- The header has a button "controls" / "Bedienung" before the GitHub link and the help. It folds the area above the map in and out, at all widths. It has the shared disclosure look, `aria-expanded` and `aria-controls`, and the same name in both states.
- Folded in, the toolbar, the status line, the search results, the three switches and the GitHub link are hidden. The header keeps one line: "← All tools", a summary, "controls" and the help. The list and the warnings stay.
- The summary shows the number of alerts, "filter" / "Filter" when a filter is set, and "⚠ old" / "⚠ alt" when a refresh failed. A screen reader reads the whole statement of each sign.
- The map gets the room at once and keeps its centre and zoom. Open groups and their input stay.
- The tool keeps the choice in `sota-alerts-controls`. It is open by default, and a shared link does not carry it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-panels`: new requirement "Fold in the area above the map".
- `sota-alerts`: "What stays in this browser" (the new key `sota-alerts-controls`).

## Impact

- Tools: SOTA Alerts only. The shared code does not change.
- Files: `tools/sota-alerts/index.html`, `style.css`, `js/app.js`, `js/store.js`, `js/view.js`, `README.md`, the specs and the tests.
- No existing key changes. No new dependency. The network and CSP rules do not change.

Out of scope: a new size for the map when the list, a group or the warnings open or close (Leaflet sees only a change of the window; nothing calls `invalidateSize()` for these today); the headers of the other tools.
