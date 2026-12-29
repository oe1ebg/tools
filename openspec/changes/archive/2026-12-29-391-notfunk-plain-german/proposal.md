## Why

AGENTS.md, section "Writing", sets plain-language rules for German text. Nobody had checked the user interface text of Notfunk-Meldebuch against these rules. Notfunk is used in emergency exercises, where a wrong entry has consequences, and the German manuals (#377) will quote the final names of the controls.

Fixes #391. Part of #376.

## What Changes

- Notfunk strings that broke a German rule get new wording with the same meaning: no semicolons, no "z. B.", "bzw." or "u. a.", no "man", the active voice with the real actor, conditions that start with "Wenn", and shorter sentences. The strings are in `tools/notfunk/index.html` (help, hints, `title` texts, placeholders), `tools/notfunk/js/app.js` (notices, dialogs, status lines), `form.js`, `model.js` and `export.js` (messages).
- The specs that quote a changed string get the new German text and its English translation.
- English text: not applicable. Notfunk is in German only (`accessible-ui`, "Languages").

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-backup`: "Limits of one file" and "A restore is one step", quoted messages only.
- `notfunk-operations`: "A new operation needs a name and a station code" and "A kept value is named after a restore", quoted messages only.
- `notfunk-form`: "Typed dates and times", one quoted message.
- `notfunk-messages`: "An edit keeps the version before it", one quoted label.

## Impact

- Tool: Notfunk-Meldebuch, including `notfunk-offline.html`. No change of behaviour, stored data, backup format, CSV export or identifier.
- Out of scope: the form format (field labels, value labels, print and PDF texts, the hint "Wer · Wann · Was · Wo · Wie"), the fixed keywords `NICHT GESPEICHERT`, `ENTWURF NICHT GESICHERT` and `ENTWURF PRÜFEN`, strings from `tools/shared/js`, code comments, the address form, and the text of the manuals in `docs/notfunk-anleitung/` (#377).
- The inline loader script in `index.html` stays unchanged, because its hash is in the deployment headers.
