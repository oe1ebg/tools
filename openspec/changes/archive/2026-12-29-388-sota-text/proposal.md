## Why

AGENTS.md, section "Writing", sets plain-language rules for English and German text. The UI text of SOTA Alerts broke some of them: contractions, "via", semicolons, passives that hide the actor, long sentences and "(s)" plurals in German. Operators read these strings under time pressure. Issue #388 is part of #376.

Fixes #388.

## What Changes

- The tool rewrites the warnings, Overpass errors, tooltips and help paragraphs that break a rule, in English and in German. Each pair keeps the same meaning.
- A warning that hides the actor names it: "the page skipped …", "die Seite konnte … nicht …". A short "could not …" status in English stays.
- German count plurals use the count, like the English side: "1 Alert", "2 Alerts".
- The credits say "alert & summit data from SOTA (unofficial)" / "Alert- und Gipfeldaten von SOTA (inoffiziell)".
- Control names, stored values, URL parameters and file names do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-alerts`: the quoted text of four warnings.
- `sota-requests`: the quoted text of two warnings.
- `sota-summits`: the quoted text of two warnings about a shared link.
- `sota-map`: the quoted credits and two warnings.

## Impact

- Tool: SOTA Alerts (`tools/sota-alerts/index.html`, `js/app.js`, `js/api.js`, `js/map.js`, `js/summits.js`).
- Tests that quote a changed string: `tests/e2e/sota-alerts.spec.mjs`.
- Docs: `docs/data-sources.md` quotes the credits.
- No behaviour other than the text changes.
