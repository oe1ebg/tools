## Why

When an operation opens, the Notfunk-Meldebuch shows the form before it has read the stored draft. Text typed in between is wiped. An empty required field stops the save with a notice; an empty optional field gives no warning. The CI run of the offline file found it. Issue #335.

## What Changes

- **Form after draft:** the form of an operation shows only when its draft is in it. This also applies when the address changes again during the read, and when it goes from one operation straight to another.
- **Draft cannot be read:** the form opens without the draft and says "Entwurf nicht gelesen!" ("draft not read"). The stored draft stays; when the operator types, the page asks which of the two stays, as with two tabs.
- Help and manual (notices) explain "Entwurf nicht gelesen!".

Fixes #335.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-messages`: new "The form shows with its draft in it" (when the form shows; a draft that cannot be read).

## Impact

- Tool: Notfunk-Meldebuch (also `notfunk-offline.html`). Files: `tools/notfunk/js/app.js`, `index.html`; `docs/notfunk-anleitung/reference/notices.de.md`.
- No change to stored records, backups, CSV or printouts.

Out of scope: Confirm; a failed read of the operation or its messages; the wording of "ENTWURF NICHT GESICHERT", which names another tab also after a failed read.
