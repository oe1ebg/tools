## Why

When the form has input or an edit is open, "Weiterleiten" does nothing and says why in the form status line (#201). On a phone the operator taps "Weiterleiten" on a card of the book, and the form, with its status line, is scrolled away: on an iPhone 13 (390x844) the line was 209 px above the screen. The operator sees nothing and may tap again. The input stays, so no data is lost. Also, the message stayed after the operator cleared the form. Issue #328, a follow-up of #325.

## What Changes

- The status line above the list of messages shows the same refusal in addition to the form status line. It is added to the line, not written over it: an offer "Jetzt weiterleiten" that is there stays, and Alt+W still applies to it ("Pass on after saving" in `notfunk-book` stays as it is).
- When the form status line is out of the screen, the status line above the list is scrolled into view. The focus does not move.
- Both texts go when the form is empty and no edit is open: after a save, a discard, or when the operator clears the fields.
- The text and when a forwarding is refused do not change.

Fixes #328.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-messages`: new "A refused forwarding is shown above the list"; "A forwarding does not replace typed input" stays as it is.

## Impact

- Tool: Notfunk-Meldebuch (also `notfunk-offline.html`). Files: `tools/notfunk/js/app.js`, `tools/notfunk/style.css`; manual page `docs/notfunk-anleitung/manual/logbook.de.md`.
- No change to stored records, backups, CSV or printouts.

Out of scope: the status line with the offer "Jetzt weiterleiten" is below the screen after a save on a phone (#325); the same guard for "Antwort erfassen" and "Bearbeiten"; a stored default Leitstelle (#326).
