## Why

In the Notfunk exercise of 2026-11-24 the owner was the Verbindungsstation: take messages from the Lichtinseln and pass them on to the Leitstelle. Forwarding exists since #185, but in operation it took too many steps. After the save of an Eingang the form is empty, and the only way back is to find the message in the book, open it and select "Weiterleiten". The row offers "übergeben", which records the handover but makes no Ausgang. And An and the way on (Übermittlung) are typed again for each message, although a Verbindungsstation nearly always passes on to the same Leitstelle. Issue #201.

## What Changes

- **Row:** each Eingang that is not handed over yet has a "Weiterleiten" button in its row of the book, and on its card on a phone, next to the next step. "übergeben" stays.
- **Status line:** after the save of a new Eingang, the status line offers "Jetzt weiterleiten" ("forward now"), also with Alt+W (⌥W on a Mac), also from a text field. The offer goes with the next status message. The focus does not move.
- **Filter:** a sixth filter "noch weiterzugeben" ("still to pass on") shows the Eingänge without a handover and without a takeover.
- **Prefill:** the form of a forwarding takes An (when the Eingang was for the own post) and the Übermittlung (channel, frequency, relay, Funkstelle) from the last forwarding of the operation. From the second forwarding on, one click or one key gives a prefilled Ausgang to the Leitstelle.
- **Typed input stays:** when the form has input, a forwarding does nothing and says to save or discard first.
- **Back to the receiving side:** after a forwarding is saved, the next form is an Eingang with the way of the forwarded Eingang.
- The status line, with the offer, is cleared when the operator leaves the Einsatz.
- Help, manual (Meldebuch, Tutorial) and key reference describe the three ways and Alt+W.

Fixes #201.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-messages`: "An incoming message can be forwarded" (where it is offered); new "A forwarding starts from the last one" and "A forwarding does not replace typed input".
- `notfunk-book`: "Filter and search" (six filters); new "Weiterleiten in the row" and "Pass on after saving".
- `notfunk-form`: "The form works with the keyboard" (Alt+W); new "After a forwarding, the receiving side".

## Impact

- Tool: Notfunk-Meldebuch (also `notfunk-offline.html`). Files: `tools/notfunk/js/model.js`, `form.js`, `app.js`, `index.html`; manual pages in `docs/notfunk-anleitung/`.
- No change to stored records, backups, CSV or printouts.

Out of scope: a stored default Leitstelle per operation (issue #201, the optional item: it changes the operation record and the backup format, and its relation to "Für Stelle" is open); so the first forwarding of an operation is not prefilled. Also out of scope: "Weiterleiten" in place of "übergeben" as the next step, or a station-type setting; a count in the summary; the same guard for "Antwort erfassen" and "Bearbeiten"; an English UI.
