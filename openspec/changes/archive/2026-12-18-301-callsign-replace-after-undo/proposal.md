## Why

After an undo of a replacement, a second replacement of a callsign list with a shorter file keeps entries of the undone file active. The dialog shows the number of the new file, but the lookup gives names that are in none of the current files. The baseline recorded this as conflict 1 (change `241-baseline-shared`). The place lists have the same rule without the fault. Issue #301.

## What Changes

- **Visible change:** after a replacement, only the entries of the new file are active for that list, also after any sequence of "Rückgängig" and "Ersetzen…". The dialog count is the number of these entries.
- "Rückgängig" still gives back the list as it was before the replacement.
- The rule (the number of the first and of the next version, which versions a replacement erases, and the undo swap) has one owner for callsign lists and place lists. This is the decision of the owner of 2026-12-18. The place lists do not change their behaviour.

Fixes #301.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `callsign-store`: "A replacement can be undone"; new scenario "A replacement after an undo".

## Impact

- Tools: Confirm, Notfunk and Netlog through the shared callsign store and place lists (also `confirm-offline.html`, `notfunk-offline.html`, `netlog-offline.html`); the Wavelog import page, which writes its list through the same import.
- Files: new `tools/shared/js/generations.js`; `tools/shared/js/callsign-store.js`; `tools/shared/js/places-store.js`.
- No change to stored formats or names. Lists that the fault mixed already are not repaired: the next replacement leaves only the new file.

Out of scope: a repair of lists that are mixed already; a backup of the lists; "Rückgängig" for the list from Wavelog; any change to the place lists or the `named-places` spec.
