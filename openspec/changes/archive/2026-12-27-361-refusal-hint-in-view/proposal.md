## Why

In Confirm, a refused "!" writes the short text "Erst speichern/verwerfen" under the callsign field (`#call-warn`, issue #354). The hint slot is placed in the row gap under the field, so a scroll that brings the field into view does not include it. When the callsign field ends at the bottom edge of the window, the hint is drawn below the visible area. The full text goes to the status line above the log, which is then also out of view. The operator gets no visible message (WCAG 2.2 SC 3.3.1).

The cause was found from a flaky browser test (`"!" with other input typed is refused and keeps the input`, about 50 % failures in WebKit in the pinned image). A new log has no operator, so the "Betrieb" panel is open and the entry form starts below the fold. WebKit then scrolls the field either to the centre (hint in view) or flush with the bottom edge (hint at y 729–747 in a 720 px window, out of view). The second case is real for users too: a short window, a phone, or the Betrieb panel open. Issue #361.

## What Changes

- When Confirm shows a refused "!" under the callsign, it brings the hint slot into view with the smallest scroll (`block: 'nearest'`). The focus stays in the callsign field. Other hints in the slot ("Unbekanntes Rufzeichen", callbook info) do not scroll the page, because they change while the operator types.
- The browser test puts the callsign field flush with the bottom edge before "!", so every browser checks the case that WebKit hit only sometimes.

No `design.md`: the change is one call in the function that already writes the hint (`updateCallFeedback()`), in the same pattern as Notfunk's refused forwarding.

Fixes #361.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `confirm-comments`: the new requirement "A refused "!" is in view" with the scenario "Refusal in view at the bottom edge".

## Impact

- Tool: Confirm (also `confirm-offline.html`). Files: `tools/confirm/js/app.js`, `tests/e2e/confirm.spec.mjs`.
- No change to stored records, drafts, backups or exports.

Out of scope: the other hints under the callsign, the hint slots of Notfunk and Netlog, and the scroll position when a log opens.
