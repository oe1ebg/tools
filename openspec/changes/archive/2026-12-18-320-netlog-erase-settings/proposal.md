## Why

In Netlog, "Alle Netlog-Daten löschen…" ("Erase all Netlog data…") removes every Netlog record, but it keeps all of Netlog's settings in localStorage, also the own callsign. The README says that the button removes "all Netlog data on the device". Operators use the button to clear a shared or borrowed device after an exercise, and the own callsign is personal data. The Netlog baseline recorded this as conflict 28 (change 244, PR #302). The owner ruled on 2026-12-18: the erase also removes Netlog's own settings and the own callsign, and it keeps the Wavelog address, because the Wavelog import page reads and writes the same key. Issue #320, the member "erase-all scope" of issue #304.

## What Changes

- **Visible change:** after both confirmations, the erase also removes Netlog's settings on this device: own callsign, language, time display, keyboard shortcuts, workspace state, open series cards and expanded notes. At the next start, Netlog uses the defaults and has no own callsign.
- The Wavelog address (`oe1ebg-netlog-wavelog`) and the shared callsign lists stay.
- The settings are removed only after the records are erased. If the erase of the records fails, no setting is removed.
- An open Netlog tab does not write an erased setting back: this tab and the other tabs reset their keyboard shortcuts to the defaults.
- The first question says that the settings and the own callsign are also erased and that the Wavelog address stays.

Fixes #320. Refs #304.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-stations`: "Erasing all Netlog data" removes the settings too, with the new first question and the scenarios "Settings and the own callsign", "A failed erase" and "Another open tab".

## Impact

- Tools: Netlog (also `netlog-offline.html`). `tools/shared/js/prefs.js` gets `prefRemove()`; it is additive, and Confirm and Notfunk do not use it.
- Files: `tools/netlog/js/settings.js` (new: the names of the settings and the erase list), `ops.js`, `keys.js`, `app.js`, `dataui.js`, `lang-de.js`, `lang-en.js`, and the modules that had their own key names.
- No change to stored formats or names. Exported backups are not affected.

Out of scope: the other members of issue #304; the per-session entry in `oe1ebg-netlog-ui` when a single session is erased; switching the language and time display of a tab that is open at once (they change at the next start); the Wavelog import page keeps its own copy of the key name.
