## Why

The ADIF editor still draws its page with its own CSS (`tools/adif/style.css`, 518 lines) over Bootstrap. Bootstrap 5.3 is vendored and is the UI base of all tools (AGENTS.md, "Bootstrap first"). Confirm (#235), Notfunk (#236) and Netlog (#237) use it already. Issue #238.

## What Changes

- The toolbar, the filter bar, the messages, the verdict, the list of issues, the statistics, the table and the dialogs use Bootstrap: buttons, button groups, input groups, form controls, alerts, `.table` and the modal frame. This changes the look only.
- "Werkzeuge" / "tools" becomes a Bootstrap collapse. **Visible change:** the panel opens and closes with Bootstrap's animation (none with reduced motion).
- **Visible change:** the text of the table is 14 px, not 13 px, and the controls are larger. "Datei(en) hinzufügen…" / "add file(s)…" is the primary button.
- **Visible change:** while a file loads, "Abbrechen" / "Cancel" is before the progress text. Thus it does not move when the text changes.
- The box with the messages and the open statistics are Tab stops, because they scroll. The other Tab stops and the keys do not change.

Fixes #238.

## Capabilities

### New Capabilities

- `adif-panels`: the panel "Werkzeuge" / "tools" of the ADIF editor.

### Modified Capabilities

None.

## Impact

- Tools: ADIF editor (the page, `adif-editor.html`, also in an `<iframe>`).
- Files: `tools/adif/index.html`, `style.css`, `js/app.js`, `js/filter-ui.js`, `js/export-ui.js`, `js/statistics-ui.js`, `js/compliance.js`; `tools/shared/css/tools.css` (one rule group less).
- No change to the parser, the validator, the exports, stored choices, file names or the CSP.

Out of scope: a service worker for the editor; a full specification of the editor (#245); the removal of `tools.css` and `forms.css` (#239); the page header on phones (#232).
