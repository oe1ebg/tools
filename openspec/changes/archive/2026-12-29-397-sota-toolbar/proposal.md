## Why

The owner used the SOTA Alerts Map in a live session on 2026-12-29. The toolbar was slow to scan: labels were beside or above their fields, buttons were lower than the fields, "all summits" looked like a disabled button and lost the focus while it loaded, "share" took a full row for one short action, and "my callsign(s)" was in "filters" but filtered nothing. Issue #400 is the toolbar part of #397.

Fixes #400. Refs #397.

## What Changes

- In "filters" and "summits", the label of each field or group is above its control. The controls of a row have one height and one centre line. The buttons of the toolbar row, "today" included, are as high as the date fields.
- "all summits" is a switch (Bootstrap `.form-switch`, `role="switch"`). It stays enabled and keeps the focus while its data loads.
- "share" is a Bootstrap dropdown over the map. A choice, Esc or a click outside closes it, and the focus goes back to "share". "link copied ✓" shows before the menu closes, and a live region announces it.
- "my callsign(s)" moves from "filters" to the top of the list panel, as "highlight my callsign(s)" / "eigene Rufzeichen hervorheben". Its function and its stored value do not change.
- The help in English and German describes the switch, the menu "share" and the new place of the callsign field.

Decisions made in this change:

- The "from" and "to" labels inside "points" and "activations" stay beside their fields, as in the approved prototype. "Each label above its control" applies to the labels of the fields and groups.
- "share" keeps the shared disclosure chevron, so the four group buttons have one look.
- The height rule is local to the tool. The shared `.btn-sm` of the theme does not change, because the other tools use it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-panels`: the content of the groups, how "share" opens and closes, and the rows of the toolbar and its groups.
- `sota-map`: "all summits" is a switch that keeps the focus while it loads.

## Impact

- Tool: SOTA Alerts (`tools/sota-alerts/index.html`, `js/app.js`, `style.css`).
- Tests: `tests/e2e/sota-alerts.spec.mjs`, `tests/e2e/sota-i18n.spec.mjs`.
- No change of a storage name, a parameter of a shared link, a request or a dependency.
