# notfunk-form: decisions

**Provisional until the Notfunkreferat Wien confirms the format.** The sources are in `tools/notfunk/README.md`, "Research", the open questions in "Open questions" there.

## Context

No public document says which format Vienna expects from Notfunk. The staff works with the SKKM-Richtlinie and its Meldeaufnahmeformular. The operator writes while a station speaks, often with one hand.

## Decisions

### The fields of the Meldeaufnahmeformular, one record for each message

The sources are SKKM 4.10.1 and ÖBFV Info E-31 for the form, and ÖVSV Notfunk-Konzept § 6.7 for the verbatim text. The source for the origin is the ARENA Radiogram. The staff can then use a message without typing it again.

Notfunk needs more than the form has:

- the radio station apart from the sender, because a Lichtinsel sends through a Verbindungsstation
- frequency and relay
- station, place and time of origin for relayed traffic
- the read-back
- the place of the event
- a reference to another message
- the distribution
- the reference of the Meldesammelstelle

### Types of message

The types are Meldung, Auftrag, Frage, Anforderung and Lagemeldung. They follow LFV Salzburg (Meldung / Befehl / Frage) and the special forms of the SKKM.

### Three priorities, provisional

The priorities are Routine, Dringend and Notfall. They follow the precedences of IARU and ARENA. No scheme of an Austrian staff exists. This is open question 3 in the README. A box "Stab herhören!" was in earlier drafts and was taken out, because it was too much. The tool keeps its fields in old records but does not show them.

### Austrian local time, also on another device

The documents of the staff are in local time (E-31). Two kinds of time on one page are a source of errors, so the page shows only `Europe/Vienna` and no zone name (#153). What is stored is an instant in UTC, so nothing depends on the display. One alternative is UTC, as ARENA uses it. It was rejected, because the staff would have to convert. Another alternative is a date-time group (DTG). No Austrian civil source uses it.

The general rule in [date-time-format](../date-time-format/spec.md) says UTC for message times. The difference is open.

### The repeated hour is resolved without a question

**To be confirmed by the maintainer.** In the hour that comes twice in October, the typed time is the occurrence nearest to now, if now is in that hour. Otherwise it is the first one. The alternative is to ask. It was rejected, because a question once a year, in the night, during an operation, is one that nobody expects. An edit that leaves date and time keeps the stored instant. The hour that does not exist in March is an error, because no answer would be right.

### Text fields and own pickers for date and time

Native fields show the format of the browser, for example MM/DD/YYYY and AM/PM. So the fields are text with one fixed format. A calendar and a time grid of the tool work in the same way in each browser. Their buttons are no Tab stops, so that Tab goes from field to field.

### The time runs until the message begins, then it stays

The time of a message is when it came in, not when it was saved. So it stops at the first key. This is right over midnight too, and a message from paper can get its own time. The time of the save is stored apart.

### Times of day for Stichzeit and Aufgabezeit

They are almost always from the last hours, so a date would be one more field to fill in. The last such time before the message is the right one, also after midnight.

### Errors block, warnings ask once

Without sender, addressee, subject, text or time the staff cannot use a message. Other values can be missing for a good reason, so the tool asks and then saves. The read-back is optional and no warning: if it should be necessary is open question 10.

### Von and An have no suggestions

They are posts and persons, not callsigns. Suggestions of callsigns would be in the way for "Stab" or "Lichtinsel 3". The radio station has a field of its own with suggestions.

### A limit only for pasted files

A message by radio has some hundred characters. The limit of 50,000 stops only a file that is pasted by accident. It applies to the text that is typed now, so that a restored longer text does not block an edit (#15).

## Consequences

- When the format is confirmed, this capability and [notfunk-print](../notfunk-print/spec.md) change. Numbers, history and backups stay.
- A time does not say its zone on the page. A reader from another country can misread it.
