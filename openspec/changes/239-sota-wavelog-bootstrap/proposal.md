## Why

The SOTA Alerts map and the Wavelog import page still draw their pages with their own CSS over Bootstrap. The shared sheets `tools.css` and `forms.css` stay only because of them and because some controls of Confirm, Notfunk and Netlog still use their rules for plain buttons and fields. Bootstrap 5.3 is the UI base of all tools (AGENTS.md, "Bootstrap first"). Issue #239, the last part of #108.

## What Changes

- SOTA Alerts: the toolbar, the panels, the messages, the lists, the fields and the buttons use Bootstrap. This changes the look only.
- **Visible change:** the filters close behind "filters" / "Filter" below 768 px (before: below 600 px). The filters and "bands/modes" / "Bänder/Modes" open with Bootstrap's animation (none with reduced motion).
- **Visible change:** the text and the controls of SOTA Alerts are larger. "refresh alerts" / "Alerts aktualisieren" is the primary button.
- **Visible change:** the reference in the status line and the names of the pins have colours with sufficient contrast (WCAG 1.4.3).
- Wavelog import: cards, fields, buttons and a list group of Bootstrap. This changes the look only.
- Confirm, Notfunk, Netlog: the last controls without a Bootstrap class get one. The option chips (a school grade, "Dringlichkeit", "Betriebsart" …) are Bootstrap's toggle buttons. Their keys do not change.
- `tools.css` and `forms.css` end. `tokens.css` has the colours and fonts. `custom.css` has only what Bootstrap lacks.

Fixes #239.

## Capabilities

### New Capabilities

- `sota-panels`: the filters, "bands/modes" and the list of the SOTA Alerts map.

### Modified Capabilities

None.

## Impact

- Tools: SOTA Alerts, Wavelog import, Confirm, Notfunk, Netlog. ADIF editor and the manuals: only the name of the sheet.
- Files: `tools/*/index.html`, `style.css` and scripts; `tools/shared/css/`; some modules of `tools/shared/js/`; `scripts/build_site.py`.
- No change to the requests of the two online tools, the CSP, stored data, exports or file names.

Out of scope: a service worker or a single file for the two online tools; full specifications (#246); the page header on phones (#232).
