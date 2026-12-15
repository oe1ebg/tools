## Why

Notfunk still draws its views with its own CSS (`tools/notfunk/style.css`, 454 lines) and opens two panels ("+ Neuer Einsatz", "Drucken / PDF…") with `hidden` attributes and `trackExpanded()`. Bootstrap 5.3 is vendored and is the UI base of all tools (AGENTS.md, "Bootstrap first"). Confirm uses it already (#235). Notfunk must work without a network, so each Bootstrap file comes from the bundle. Issue #236.

## What Changes

- The views use Bootstrap: alerts, buttons, button groups, badges, cards, the grid, form controls, `.table` and the modal frame for the step dialog. This changes the look only.
- "+ Neuer Einsatz" and the print range ("Drucken / PDF…") become Bootstrap collapse panels, as "+ Neues Log" in Confirm.
- **Visible change:** when one of the two panels closes from inside, the focus goes back to the button that opens it. Before, the focus was lost. The panels open and close with Bootstrap's animation (none with reduced motion).
- The label "Notfall" has a text contrast of at least 4.5:1 in the dark theme too (before: 2.99:1, WCAG 1.4.3).

Fixes #236.

## Capabilities

### New Capabilities

- `notfunk-panels`: the "+ Neuer Einsatz" panel and the print range panel of Notfunk.

### Modified Capabilities

None.

## Impact

- Tools: Notfunk. Confirm: three look rules move from its `style.css` to the shared theme layer, with no visible change. All tools load that layer.
- Files: `tools/notfunk/index.html`, `style.css`, `js/app.js`, `js/picker.js`; `tools/shared/css/bootstrap-theme.css`, `forms.css`; `tools/confirm/index.html`, `style.css`, `js/app.js`.
- No change to the message format, storage, backups, exports, printouts, file names or the CSP.

Out of scope: the message form format (provisional); the radio chips (`.radio-group`), which Confirm uses too (#239); Esc in the print range and in the location search (#258); Netlog (#237); a full specification of Notfunk (#243).
