## Why

After the save of an Eingang, the status line offers "Jetzt weiterleiten" (also Alt+W). The offer is made at the save and is not checked again. When the same Einsatz is open in two tabs or windows, tab B can forward the Eingang while tab A still shows the offer. A click or Alt+W in tab A then makes a second Ausgang for the same Eingang. The row button does not have this problem, because the book is drawn again with `awaitsForwarding()`. Issue #327, a follow-up of #201.

## What Changes

- Before the offer opens a forwarding, it reads the messages of the Einsatz again from the store and checks the Eingang with `awaitsForwarding()`. When a handover or a takeover is recorded meanwhile, it opens nothing, the status line says what is recorded ("V1-001 ist schon weitergeleitet.", "… übergeben." for a handover alone, "… übernommen."), and the offer goes.
- When the tool loads a change from another tab (broadcast), the same check removes a stale offer without a click.
- The forwarding from the row and from the opened message stays as it is.

Fixes #327.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-book`: new "The offer follows the stored message" (next to "Pass on after saving", which stays as it is).

## Impact

- Tool: Notfunk-Meldebuch (also `notfunk-offline.html`). File: `tools/notfunk/js/app.js`.
- No change to stored records, backups, CSV or printouts.

Out of scope: two tabs that save a forwarding of the same Eingang at the same moment; "Antworten" and "Bearbeiten" over typed input; a stored default Leitstelle (#326).
