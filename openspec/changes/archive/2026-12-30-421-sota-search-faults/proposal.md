## Why

A review of PR #420 found four faults in "find and pin" of SOTA Alerts. The worst one pins a summit that the operator did not search for. During a net, the operator types a reference or a name and presses Enter at once, so a wrong pin costs time and trust.

1. The rows of the last text stay active until the new search has run (120 ms and the search time). Enter in that time chooses a row of the old text.
2. Without the bundled list, the tool checks the 3-character minimum on the whole text, but it sends only the part after "/". `OE1ABC/P` sends `P`, and the answer has 25 MB. When the SOTA API is down too, a search shows only "search failed" and hides the loaded alerts.
3. `foldText()` does not fold ø, ł, æ and ð. `galdhopiggen` does not find Galdhøpiggen. About 1,900 summits have such letters.
4. After ✕ of a card or "set as reference", the focus goes back to the field, and the list opens again over the map.

Fixes #421.

## What Changes

- Enter in the field chooses a row only when the list shows the matches of the current text. Before that, Enter does nothing.
- The 3-character minimum applies to the part of the text that the tool sends. The text is not sent when that part is shorter.
- A failed search keeps the alerts that match the text, with the note about the failure.
- The search folds ø, ł, æ and ð to o, l, ae and d, in small and capital letters.
- When the card of a chosen summit closes, the focus goes to the field and the list stays closed until the next input or focus by the operator.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-summits`: "State of a search" (its tests); new requirements for a failed search, letters without an accent mark, Enter on the current matches, and the list after the popup.
- `sota-requests`: a new requirement for the minimum of the part that is sent.

## Impact

- Tools: SOTA Alerts (`js/app.js`, `js/api.js`, `js/map.js`, README).
- Shared: `foldText()` in `tools/shared/js/location/normalize.js` also gives the location search of Confirm and Notfunk the new folds. It only adds folds: the location index builds its keys at run time with the same function, so no stored key changes.
- No change of a storage name, a request host or a dependency. One request less: a text with a short part after "/" is not sent.
