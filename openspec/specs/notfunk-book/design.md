# notfunk-book: decisions

## Context

The operator looks at the book for a moment between two messages: what is open, and where is the message about the generator? The staff needs a table in the form of its own Geschäftsbuch.

## Decisions

### The newest first on the page, the oldest first in the files

On the page the last message is the most important one. A file or a printout is read as a record from the start.

### A row for a short look

The layout is variant D of a mockup (October 2026). The other party is in the row. The own side is almost always the same, so it is there only if it differs. A priority is there only if it is not Routine, so that it is noticed. Type, priority and status are words, not only colours (SC 1.4.1).

### The next step is a button in the row

The handover is the most frequent act after the save. It opens a small dialog and not the view of the message, so the operator stays in the list.

### Weiterleiten beside the next step

An Eingang that is not handed over has "Weiterleiten" next to "übergeben" in its row. After the save of such an Eingang, the status line offers "Jetzt weiterleiten" with Alt+W (#201). "übergeben" stays the next step, because most stations hand a message over and do not forward it. Also, a station-type setting is one more thing to set before an exercise. The tool matches Alt+W by the key's place (`KeyW`), because ⌥W types "∑" on a Mac. The tool does not match Ctrl+Alt (AltGr). The row button, the offer, the filter "noch weiterzugeben" and the handover that a forwarding records use one rule: no handover and no takeover recorded. The tool clears the status line when the operator leaves an Einsatz, so the offer cannot act in another one. The tool makes the offer at the save, so the tool checks the offer again with the same rule. The tool checks when it loads a change from another tab, and against the store before it forwards (#327). Another tab can forward the Eingang meanwhile, and a stale offer would make a second Ausgang.

### Numbers and gaps in the summary

A gap looks like a lost message. So the book says itself if there is one. The summary counts the whole operation, because a filter must not hide an open emergency.

### Cards on a phone

A table with all columns needs about 1,060 px. Below 640 px the rows are cards, so that nothing has to be scrolled sideways while operating.

### The map shows only sure places

A pin at a wrong address is worse than no pin. So a place that is only text is on the map only with a sure match, and the others are named below it. The map is the offline one of the shared code.

### CSV with the columns of the Geschäftsbuch

The columns are from E-31 (GZ, Datum, Uhrzeit, Ein/Aus, eingegangen von / weitergeleitet an, Betreff, Anmerkungen), with the fields of Notfunk. `;` and a BOM are for Excel with Austrian settings. A new column goes to the end, as "Übung" did (#186), so that a sheet that uses the positions still works.

### Times with the offset in the CSV

The wall clock is ambiguous in the hour that comes twice in October. So each time in the CSV is an ISO 8601 value with its offset, for example `2026-10-05T14:07:00+02:00`. "Datum" stays `YYYY-MM-DD`.

## Consequences

- The date in the row is relative to the newest message, so the same message can show it or not.
- A KMZ export of messages with a place is planned (#27).
