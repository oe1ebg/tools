## Context

Issue #201: at a Verbindungsstation the way from the save of an Eingang to a forwarded Ausgang took a search, the detail view and typing An and the way again. The data model of #185 (Bezug "Weiterleitung von", the handover recorded with the save) stays. Only the ways into it and the prefill change.

## Decisions

### Weiterleiten is a second button in the row, not the next step

The row keeps "übergeben" as the next step and gets "Weiterleiten" next to it. Alternative: make "Weiterleiten" the next step, or add a setting "Verbindungsstation". Rejected: most stations hand a message over and do not forward it, and a setting is one more thing to set before an exercise. The button shows while the handover is not recorded; the forwarding records it, so the button goes.

### Alt+W, by the key's place

The offer in the status line has the key Alt+W (⌥W on a Mac). It is a key with a modifier, so it can work from a text field (SC 2.1.4): the operator saves with Shift+Enter and forwards with Alt+W without the mouse. The key is matched by its place (`KeyW`), because ⌥W types "∑" on a Mac. Ctrl+Alt (AltGr on Windows) is not matched. Notfunk uses no other Alt key, and browsers do not bind Alt+W. The key acts only while the offer is shown; else the browser keeps it.

### The prefill comes from the last forwarding

An and the Übermittlung come from the last forwarding of the operation (the live Ausgang with Bezug "Weiterleitung von" and the latest time). Alternative: a stored default Leitstelle on the operation (issue #201, optional). Rejected for this change: it needs a new stored field, a backup format change and a decision how it relates to "Für Stelle". The last forwarding needs no new data, and at a Verbindungsstation it is nearly always the Leitstelle. The addressee of the Eingang still wins when it is not the own post. The first forwarding of an operation is typed once.

### "Still to pass on" is the next handover step

An Eingang is still to pass on when its next handover step is "übergeben": no handover and no takeover recorded. The same rule decides the row button, the offer, the filter and whether a forwarding records the handover, so they always agree.

### A forwarding never replaces typed input

The row button, the status-line offer and Alt+W act next to the form, also while the operator types the next message. A first version replaced the input and offered "Rückgängig", but saving the forwarding cleared that undo, so the typed message was lost (review of PR #325). Alternatives: put the replaced input back after the forwarding is saved, or ask before replacing. Rejected: the first needs state that must survive leaving, reloads and discards; the second is one more question on the radio. A forwarding with input in the form does nothing and says "Erst speichern oder verwerfen, dann weiterleiten." The operator saves the message being typed (Shift+Enter) and forwards then, from the row.

### After a forwarding, back to the receiving side

The next form normally keeps the direction and the way of the message just saved. After a forwarding that is the Ausgang to the Leitstelle, but a Verbindungsstation takes the next message from a Lichtinsel. So after a forwarding the form takes the direction and the way of the forwarded Eingang. It is derived from the stored Eingang; no state is kept.

### The offer belongs to its Einsatz

The status line is cleared when the operator leaves an Einsatz, so "Jetzt weiterleiten" and Alt+W cannot forward a message of one Einsatz into another.

## Consequences

- No stored format changes; older backups and records work as before.
- The first forwarding of an operation still needs An and the Übermittlung. A stored default Leitstelle stays a possible follow-up.
- A deleted or changed last forwarding changes the prefill of the next one, as expected.
