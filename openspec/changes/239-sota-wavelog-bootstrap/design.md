## Context

Issue #239 moves the last two pages to Bootstrap 5.3 and removes the two sheets from before Bootstrap. Both pages work only online: they have no service worker, no precache and no single file. The criteria of the issue about "offline bereit" and the bundle apply to the other tools, which load the new sheets.

## Decisions

### Collapse for the filters and the bands, `hidden` for the list

"filters" and "bands/modes" are Bootstrap collapses: only the panel knows if it is open. The list of alerts stands beside the map. It has no height to animate, and the map must get its new width at once. Thus it uses `hidden`, and `trackExpanded()` keeps `aria-expanded`.

### Two sheets: tokens and what Bootstrap lacks

`tokens.css` is for all tools and the manuals. `custom.css` is for the tools with log forms and the list dialogs. Alternative: one sheet. Rejected: the ADIF editor, SOTA Alerts and the manuals would load rules that they do not use, and the rules for the offline map would change the map of SOTA Alerts.

### No rules for plain buttons and fields

A rule for `button` also hits Bootstrap's buttons and needs rules that undo it. Now each control has a class. A test finds a button without one.

### Option chips are `.btn-check`, not a `.btn-group`

A group is one row of joined buttons. Seven options do not fit on a phone, thus the chips wrap as single buttons. The `<input>` is before its `<label>`, not in it. Thus the state needs no `:has()` and looks the same in Firefox 115. To hide an option, the code must hide both.

## Consequences

- The filters and "bands/modes" ignore their button while they move (0.35 s). This is Bootstrap's behaviour.
- Lists (`<select>`) in Netlog and Notfunk are 15 px, like the fields beside them (before: 16 px).
