## Why

In SOTA Alerts, "filters" (phone), "bands/modes", "summit filter" and "list" open panels, but a sighted user cannot see if a panel is open. Only `aria-expanded` changes. Three buttons get a "▾" or "▴" that a script writes into the label: the sign is small, a screen reader reads it as part of the name, and three places decide it. "list ▾" never turns. (WCAG 2.2 SC 1.4.1, 1.4.11; WAI-ARIA APG disclosure pattern.) Part 2 of issue #367: the toolbar groups and the fold-in button of #367 and the ADIF editor (#369) need one shared look and one shared Esc rule.

Fixes #371. Refs #367.

## What Changes

- A shared, opt-in disclosure look in `tools/shared/css/bootstrap-theme.css`: a button with the class `disclosure` shows a 12 px chevron that the CSS draws from `aria-expanded` (down when closed, up when open). An open button is also filled and bold, the same look as a pressed switch. The chevron is not part of the accessible name, has the system colours in forced colours, and does not move.
- A shared Esc rule in `tools/shared/js/panels.js` (`closeOnEscape`): Esc in an open panel closes it and gives the focus back to its button. Typed input stays.
- SOTA Alerts: the four panel buttons use both. No script writes "▾" or "▴" into a label. The counts stay in the labels. The help says that Esc closes a panel and no longer shows "▾".
- Netlog: the session and series forms use the shared Esc rule instead of their own copy. Their behaviour does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-panels`: new requirements "A panel button shows if its panel is open", "Esc closes a panel" and "Esc while the filters of the phone are closed".
- `accessible-ui`: new requirement "The look of a button that opens a panel" (the shared part).
- `sota-alerts` ("Filter stays visible and kept") and `sota-map` ("State of the filters for the dots"): the labels of the buttons without "▾".

## Impact

- Tools: SOTA Alerts (visible change). Netlog (no visible change: the Esc rule of its forms moves to the shared module). Confirm, Notfunk, Netlog, Wavelog import and the ADIF editor load the shared theme; the look is opt-in by the class `disclosure`, which they do not use, so they do not change. `panels.js` is in the single-file bundles of Confirm, Notfunk and Netlog; it now imports `isComposing` from `dom.js`.
- Files: `tools/shared/css/bootstrap-theme.css`, `tools/shared/js/panels.js`, `tools/shared/README.md`, `tools/sota-alerts/index.html`, `tools/sota-alerts/js/app.js`, `tools/netlog/js/sessions.js`, tests.
- No stored data changes.

Out of scope: the "▾" of the ADIF editor's tools and issues buttons (#369); Netlog's "▾ History"; Confirm's "Exportieren ▾" and "Leerformular ▾" menus (menus, not disclosures); the status panel of Netlog (its own Esc and click-outside rule); the toolbar groups and the fold-in button of #367; Esc while the focus is on the panel button itself.
