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

### A forwarding replaces input with an undo

The row button is in the same view as the form. Without a guard, a click while typing the next message would lose that input (SC 3.3.7). The forwarding replaces the input and offers "Rückgängig" like a discard, instead of asking first: the operator is on the radio and wants one click. The detail view's "Weiterleiten" goes the same way.

## Consequences

- No stored format changes; older backups and records work as before.
- The first forwarding of an operation still needs An and the Übermittlung. A stored default Leitstelle stays a possible follow-up.
- A deleted or changed last forwarding changes the prefill of the next one, as expected.
