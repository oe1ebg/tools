## Why

Confirm draws its two menus ("Exportieren", "Leerformular") and its two panels ("+ Neues Log", "📍 Standort") with its own widget code: `hidden` attributes, `trackExpanded()` and a hand-written menu with its own open, close and Esc handling. Bootstrap 5.3 is vendored and is the UI base of all tools (AGENTS.md, "Bootstrap first"). Its Dropdown and Collapse components do the same work, so our widget code and CSS can go. Issue #252, part of #235 (Confirm's views on Bootstrap).

## What Changes

- "Exportieren" and "Leerformular" become Bootstrap dropdowns, loaded from the vendored `bootstrap.bundle.min.js`. The keys follow the APG menu button. Focus returns to the button after Esc.
- "+ Neues Log" and the location search ("📍 Standort") become Bootstrap collapse panels (APG disclosure). They open in place; they are not dialogs.
- **Visible change:** "schließen" in the location search now gives the focus back to "📍 Standort". Before, the focus was lost.
- The comment rows of the log use Bootstrap utilities and a badge. The phone card layout of the log stays custom CSS (Bootstrap has no table-to-card layout); the rule is now written down as a requirement.
- Notfunk loads the JS bundle too, because its location search uses the same shared code (`tools/shared/js/locationui.js`).

Fixes #252.

## Capabilities

### New Capabilities

- `confirm-menus`: the "Exportieren" and "Leerformular" menus of Confirm.
- `confirm-panels`: the "+ Neues Log" panel of Confirm.
- `location-search-panel`: the "📍 Standort" location search panel of Confirm and Notfunk.
- `confirm-log-cards`: the log of Confirm as cards on a phone.

### Modified Capabilities

None.

## Impact

- Tools: Confirm; Notfunk (shared location search panel only).
- Files: `tools/confirm/index.html`, `style.css`, `js/app.js`; `tools/notfunk/index.html`, `js/app.js`; `tools/shared/js/locationui.js`, `css/bootstrap-theme.css`; the precache and the single-file bundles take the JS bundle from the VENDOR blocks.
- No change to storage, backups, exports, file names or the CSP.

Out of scope: Notfunk's other panels and Netlog's `.panel`; the events-view cards, the tabs, the entry form, the "Betrieb" details and the dialogs (other slices of #235); the Leaflet map, completion lists and PDF output; Esc in the location search.
