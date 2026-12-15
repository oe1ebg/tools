## Why

Netlog still draws its views with its own CSS (`tools/netlog/style.css`, 857 lines) and opens its forms with `hidden` attributes. Bootstrap 5.3 is vendored and is the UI base of all tools (AGENTS.md, "Bootstrap first"). Confirm (#235) and Notfunk (#236) use it already. Netlog is keyboard-first and must work without a network. Issue #237.

## What Changes

- The views use Bootstrap: alerts, buttons, button groups, badges, cards, the grid, list groups, nav pills, form controls, `.table` and the modal frame for the dialogs. This changes the look only. No shortcut and no Tab stop changes.
- "+ Neue Sitzung" / "+ New session", "+ Neue Serie" / "+ New series" and the status panel of the header become Bootstrap collapses, as "+ Neues Log" in Confirm. **Visible change:** they open and close with Bootstrap's animation (none with reduced motion).
- **Visible change:** "Back" (`b`) returns the focus to the button of the row with the same action, not to the first button of that row.
- The functions that open and close such a panel move from Notfunk to `tools/shared/js/panels.js`. **Visible change in Confirm and Notfunk:** a close while the panel still opens works now for "+ Neues Log" and "📍 Standort". Before, Bootstrap ignored it. A click on the button of such a panel while it still closes opens it again.

Fixes #237.

## Capabilities

### New Capabilities

- `netlog-panels`: the forms for a new session and a new series, and the status panel of the header.

### Modified Capabilities

- `confirm-panels`: "Cancel returns the focus" also holds while the form still opens.
- `location-search-panel`: "schließen returns the focus" also holds while the panel still opens.

## Impact

- Tools: Netlog. Confirm and Notfunk: the panel functions come from the shared module. All tools load the changed theme layer.
- Files: `tools/netlog/index.html`, `style.css`, `js/`; `tools/shared/js/panels.js`, `locationui.js`; `tools/shared/css/`; `tools/confirm/js/app.js`; `tools/notfunk/js/app.js`.
- No change to stored data, backups, exports, the printed report, file names or the CSP.

Out of scope: Esc in the location search (#258); the tab bar on phones (#232); a full specification of Netlog (#244); the removal of `forms.css` and `tools.css` (#239); the ADIF editor (#238).
