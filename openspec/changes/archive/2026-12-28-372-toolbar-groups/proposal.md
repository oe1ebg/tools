## Why

The SOTA Alerts toolbar is one series of similar buttons. Filters, actions, links and switches look the same and have no groups. The header, the toolbar and the status line take 146–254 px above the map, and the map starts at 39 % of the height at 320 × 640 px. On a desktop there are 28 Tab stops before the map. This is part 3 of issue #367. The shared disclosure look and Esc rule of part 2 (#371) give the group buttons their look, and the fold-in of part 4 builds on this header.

Fixes #372. Refs #367.

## What Changes

- The toolbar holds four groups that open in place: "filters" / "Filter", "summits" / "Gipfel", "list" / "Liste" and "share" / "Teilen". The date range with "today" and "refresh alerts" stay in the row. "refresh alerts" is the one primary button, last in the row.
- From 1024 px the closed toolbar is one row in English and German. Below 768 px the date range is part of "filters", and "refresh alerts" shows only its icon.
- The group buttons have an icon from 768 px, hidden from assistive technology. Their labels keep their counts: "filters (n)" counts the selected bands and modes, and "summits (n)" counts the filters of the dots.
- "filters" always offers 80m, 40m, 30m, 20m, 17m, 15m, 12m, 10m, 6m, 2m, 70cm and 23cm, and each other band of the alerts in the date range.
- "locate me" moves onto the map, below the zoom buttons.
- The header has a GitHub icon link directly before the help. The line "unofficial · uses SOTA's public API …" moves to the start of the help.
- Renamed: "refresh summit data" → "reload summit data" / "Gipfeldaten neu laden", "share" → "copy link to this view" / "Link zu dieser Ansicht kopieren", "view on sotl.as ↗" → "open this area on sotl.as ↗" / "diesen Ausschnitt auf sotl.as öffnen ↗", "alle Gipfel" → "Alle Gipfel".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-panels`: new requirements "Groups of the toolbar" and "A group opens in place". "A panel button shows if its panel is open" and "Esc closes a panel" name the groups. The four requirements about the phone's filters, bands and modes, and the summit filter are removed.
- `sota-alerts`: "Bands and modes offered" (the 12 bands) and "Filter stays visible and kept" ("filters (n)", own callsigns do not count).
- `sota-map`: "State of the filters for the dots" ("summits (n)"), "Locate me" (on the map), "Same area on sotl.as", "Use of the location" and "All summits" (the new names).
- `sota-summits`: "Content of a shared link" (the new name of the button).
- `sota-requests`: "Complete list of requests", "One refresh at a time", "Refresh of the summit data", "Bundled list not available" and "Data of all summits" (the new names). No request, trigger or limit changes.

## Impact

- Tools: SOTA Alerts only. The shared code does not change.
- Files: `tools/sota-alerts/index.html`, `style.css`, `js/app.js`, `js/map.js`, `js/alerts.js`, `README.md`, the specs, and the tests.
- Stored filter keys and the parameters of a shared link keep their meaning. No stored data changes.
- No new dependency. The network and CSP rules do not change.

Out of scope: the fold-in of #367 part 4; the `fallback` option of `closeOnEscape()` in `tools/shared/js/panels.js`, which has no caller after this change; the search results and the status line below the toolbar; the headers of the other tools.
