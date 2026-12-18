## Why

A draft of a new message keeps the frequency, the relay and the own post that the header had when the draft was saved. When the header changes while no tab shows the draft (the tab is closed, or the browser has no `BroadcastChannel`), the restored draft brings back the old values, and a save stores them without a notice. The manual says that new messages get the current values. Issue #299.

## What Changes

- **Visible change:** when a draft of a new message is restored, a value that came from the header and that the operator did not type follows the header as it is now.
- A value that the operator typed stays. If the header changed for that field after the draft was saved, the banner "ENTWURF PRÜFEN" names the field, the typed value and the value of the header before the operator saves.
- A draft from an older version (no stored header) keeps all values; the banner names each one that differs from the header.
- The draft record gets one more optional field: the header that its defaults came from. The draft is written again when the header changes.

Fixes #299.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-operations`: new requirements "A restored draft follows the header" and "A kept value is named after a restore". They apply the rule of "An untouched default follows the header" to a restored draft; that requirement does not change.

## Impact

- Tools: Notfunk-Meldebuch (also `notfunk-offline.html`).
- Files: `tools/notfunk/js/form.js`, `tools/notfunk/js/app.js`, `tools/notfunk/js/ops.js`, `tools/notfunk/index.html` (help), the manual (`operation.de.md`, `notices.de.md`).
- Stored data: an additive optional field `header` in the `drafts` record. No store or name changes. Drafts are not in backups.

Out of scope: edit drafts and drafts of a message that is gone (they keep the values of their message); a notice for header changes while the form is open (typed values stay silently, as before); the two formats of the default frequency in `emptyForm()` and `followHeader()`; the carry-over of the frequency to the next message after a save.
