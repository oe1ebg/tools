## Why

The owner used the SOTA Alerts Map in a live session on 2026-12-29. "all summits" showed nothing at the zoom levels where the density of summits matters: it needed level 9 and at most 800 dots. It also left out summits that had no marker any more, for example after "remove pin". "today" and the date fields zoomed out to all alerts in the world, so an operator who looked at one region lost it at each date change. Issue #402 is the dots and view part of #397.

Fixes #402. Refs #397.

## What Changes

- "all summits" has no minimum zoom level. It shows up to 10,000 dots. The dots are smaller when zoomed out or when many are shown. Above the limit, the note stays as it is.
- "all summits" leaves out only a summit that has a marker on the map now. After "remove pin", or when a filter hides the alert of a summit, the dot of that summit is there.
- "today" and a change of a date field keep the view, as "refresh alerts" does. A start without a kept view, and a shared link, still frame the alerts.
- The help in English and German describes the limit, the size of the dots and the kept view.

Out of scope: the other parts of the prototype in #397 (cards in the map, rings of "find and pin", the toolbar, "find in view" from the bundled list, the API fallback), a canvas layer of our own, and the text of the note above the limit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-map`: the limits of "all summits" and the size of the dots, which summits have no dot, and when the map frames the markers.

`sota-alerts` has no delta. Its requirements on "today" and the date range say nothing about the view. The rule about the view has one owner, "When the map frames the summits" in `sota-map`.

## Impact

- Tool: SOTA Alerts (`tools/sota-alerts/index.html`, `js/app.js`, `js/map.js`, `js/summits.js`, `README.md`).
- Tests: `tests/sota-alerts.test.mjs`, `tests/e2e/sota-alerts.spec.mjs`.
- No change of a storage name, a parameter of a shared link, a request or a dependency.
