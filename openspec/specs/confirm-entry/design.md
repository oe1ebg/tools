# confirm-entry: decisions

## Context

Local nets go by local time, log programs by UTC. Operators type fast, hear badly and look at the station and not at the screen. Each help of the tool is wrong some of the time.

## Decisions

### The line has UTC, the screen has local time

Each line stores an instant in UTC, and the switch changes only the display and how a typed time is read. Local time is the default, because local nets go by it. Alternative: store what the screen shows. Rejected: a change of the switch, a journey or the change to winter time would give other times for the same line. (The alternative is worked out from the code.)

### A half-typed time is converted, not read again

When the switch changes, "21:30" in local time becomes the same instant in UTC. If the digits stayed, the same input would mean another time. (This is worked out from the code.)

### Enter never takes a guessed callsign

In the location and the repeater field the first suggestion is nearly always the wanted one, so Enter takes it. A callsign that no list has can be correct (a new licence, a guest, a special callsign). If Enter replaced it, the log would have a wrong station and nobody would see it. So ↓ is necessary there.

### The warning is about the official list only

The question is "does this Austrian callsign exist?", and only the official list can answer it. An own list says who a station is and not if the licence exists. Without the official list the tool makes no conclusion. Holders who do not publish their data are in the official list as a callsign without details, so "not in the list" is a real statement.

### An edited line starts with its own repeater

The repeater field has a default, and a save without a choice means "the default". For a new line the default is the repeater of the Betrieb, and for an edited line it is the route that the line has. Until issue #285 the form used the Betrieb of now for both, so a correction of a note changed the repeater of an old line. An edit does not follow the Betrieb, because the station came in over the repeater of that time. Alternative: store the complete route in the form and in the draft. Rejected: the draft of a new line then does not follow a change of the Betrieb, and old drafts need a conversion.

A choice is compared by callsign and output frequency. One callsign can have repeaters on several bands (OE3XSA: 2 m, 70 cm, 23 cm), so the callsign alone does not show a correction from one band to another.

### Discard and delete have an undo and no question

A question interrupts a net, and operators confirm it without reading. An undo costs nothing when the key was correct. The tool asks first when the operator deletes a whole log. The README gives the reason for the undo ("an accidental Esc costs nothing"). The rest is worked out from the code.

### Messages have a fixed place

The lines under the fields are always there, also when they are empty. If they appeared and went away, the next field would move while the operator aims at it.

## Consequences

- Each line keeps its exact time also after an edit without a change of the time, so lines of one second keep their order.
- A new help in the form needs a place that is always there.
