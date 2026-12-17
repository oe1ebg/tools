## Why

An operator who chooses an entry in "Exportieren" or "Leerformular" with the keyboard loses the focus: the menu hides the entry that has it. After "Zusammenfassung", the closed dialog has no visible control to give the focus back to, and the next Tab leaves the bar of the log (WCAG 2.2 SC 2.4.3). Issue #260.

## What Changes

- **Visible change:** after a choice in one of the two menus, the focus is on the button of the menu.
- **Visible change:** when the summary dialog closes (Esc or "Schließen"), the focus is on "Exportieren".

Fixes #260.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `confirm-menus`: new requirement "Focus after a choice".

## Impact

- Tool: Confirm (also `confirm-offline.html`).
- Files: `tools/confirm/js/app.js` (`initExportMenu()`; `closeExportMenu()` goes away).
- No change to stored formats, drafts, backups or exported files.

Out of scope: the focus after the buttons of the ADIF warning ("Trotzdem exportieren", "OK"); a shared helper for the focus return of dialogs; the CSV options.
