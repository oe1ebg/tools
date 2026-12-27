## Why

A warning such as "⚠ 1 alert couldn't be placed on the map (summit lookup failed for: W6/ND-XXX)." stays above the map and takes space from it. The operator cannot close it. `W6/ND-XXX` is a placeholder for a summit that is not decided yet, so the lookup cannot succeed, and the warning stays for the whole visit. Issue #366.

## What Changes

- Each warning in the box above the map gets a close button ✕, named "dismiss warning" / "Hinweis schließen". The alert stays in the list.
- A closed warning goes away and the map gets its space. The focus goes to the next ✕, else to the map (WCAG 2.2 SC 2.4.3). The other warnings are not announced again (SC 4.1.3).
- A closed warning comes back only when it applies anew: a position warning when another summit has no position, a date-range warning when the range changes, a warning about a failed action when the action fails again.
- Closed warnings are kept in memory only. A reload shows all warnings that apply.
- The help ("Data and privacy" / "Daten und Datenschutz") says this in one sentence.

Fixes #366.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-alerts`: the requirement "Warnings" is modified (a warning about a failed action stays until the action succeeds or the operator closes it). New requirements "Close a warning", "The focus after a close" and "When a closed warning comes back". The requirement "Alerts without a position" gets its test.

## Impact

- Tool: SOTA Alerts. Files: `tools/sota-alerts/js/warnings.js`, `js/app.js`, `style.css`, `index.html` (help), `README.md`, `tests/e2e/sota-alerts.spec.mjs`.
- No stored data changes. Closed warnings are not saved.

Out of scope: a new warning added to the box still rebuilds the box and announces the existing warnings again (existing behaviour); the dismissible banners of Confirm and Notfunk; not warning about placeholder summits at all.
