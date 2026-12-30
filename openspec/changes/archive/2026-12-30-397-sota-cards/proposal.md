## Why

The owner used the SOTA Alerts Map in a live session on 2026-12-29. The cards (the popups of the summits) were cut off at the edges of the map. On a phone, much of a card was outside the map or under its buttons, so the operator could not read an alert or use its buttons. A card showed no date for an alert, and its links broke across lines. The links in the credits of the map had only their colour to set them apart, with a contrast of 1.58:1 in the dark theme (WCAG 2.2 SC 1.4.1). On 2026-12-30 the owner also saw the "share" menu close by itself: it closed when the tool framed the alerts after they loaded.

Issue #403 is the cards part of #397. Fixes #403. Refs #397.

## What Changes

- A card is always completely in the map, and not under a control of the map. It opens above its pin, else below it, else beside it. The map does not move for a card. A card that is too high scrolls inside. The tip shows only where the card is above its pin. This applies to the cards of the markers and of the dots of "all summits".
- New order of a card: the name; the reference, height and points; the two links on one line; the buttons; the alerts.
- Each alert on a card has its date and its time in the selected zone. The other zone is below it, with its date only when that is another day.
- A button of a card does not break inside its text.
- The links in the credits of the map are underlined.
- "share" closes only on the operator's own input on the map, not when the tool moves the map.

Out of scope: the other parts of the prototype in #397 (the toolbar, "find and pin" with rings, the dots, the view), the form of the times in the list, the pinned summits and the search results, the delay before a card closes, and the popups of Notfunk.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-map`: new requirements for the place, the height and the tip, and the buttons of a popup, and for the links in the credits. Changed: the content of a popup and the popup of a dot.
- `sota-alerts`: the form of the times on the popup.
- `sota-panels`: a new requirement for when "share" closes.

## Impact

- Tool: SOTA Alerts (`tools/sota-alerts/js/card-place.js` (new), `js/map.js`, `js/view.js`, `js/format.js`, `js/app.js`, `style.css`, `README.md`).
- Tests: `tests/sota-alerts.test.mjs`, `tests/e2e/sota-alerts.spec.mjs`, `tests/e2e/sota-i18n.spec.mjs`.
- No change of a storage name, a parameter of a shared link, a request or a dependency.
