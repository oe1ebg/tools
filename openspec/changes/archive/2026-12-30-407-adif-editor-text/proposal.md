## Why

AGENTS.md, section "Writing", sets plain-language rules for English and German text. Confirm, Notfunk, Netlog, the Wavelog import page and the shared modules follow them since #388 to #392. The ADIF editor and its validator still had semicolons, Latin abbreviations ("e.g.", "z. B.", "bzw."), contractions and passive sentences where a real actor exists. The banner for a page that did not load had a semicolon (Netlog), the passive and the old term "Werkzeug". The Notfunk record-limit message ended with two full stops.

Fixes #407. Part of #376.

## What Changes

- Each user-facing string of the ADIF editor (`tools/adif/index.html` with the help, `tools/adif/js/*.js`) and of the validator (`tools/shared/js/adif-validate.js`) that breaks a rule of "Writing" gets new text. A `tx()` pair or a `data-de` pair changes as a pair. The other strings stay.
- The banner of Confirm, Notfunk and Netlog names the browser as the actor and keeps its four facts: the page did not load completely, the connection can be the cause, reload the page, then the page works offline. The CSP hashes of the three changed boot scripts change in both `deploy/` examples.
- The Notfunk record-limit error has no final full stop, because `importFiles` adds one.
- Specs that quote a changed string get the new German and English text. No SHALL and no scenario changes in meaning.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adif-editor`: the German "cannot be undone" sentence of the remove questions.
- `adif-export`: the text of a stopped export.
- `adif-import`: the text of the empty editor, the tail of the limit message and the text of a cancelled import.
- `adif-validation`: the note at the end of a long list of issues.
- `offline-bundle`: the banner for a page that did not load. Its quoted texts move into a scenario, because the requirement text was too long for the strict check.

## Out of scope

- The German manuals (#377).
- Other texts of Confirm, Notfunk, Netlog, SOTA Alerts and the Wavelog import page.
- ADIF field descriptions in `tools/adif/js/fields.js`: they are the text of the ADIF specification.
- Text that goes into an exported file, control names, issue codes and severities.

## Impact

- Tools: the ADIF editor (also `adif-editor.html`), and the load banner of Confirm, Notfunk and Netlog (also the single-file bundles). Notfunk: the record-limit message.
- `deploy/nginx.conf.example` and `deploy/htaccess.example`: three new script hashes, which the owner allowed for #407.
- No validation result, severity, code or count changes. No stable identifier, stored value or exported value changes.
