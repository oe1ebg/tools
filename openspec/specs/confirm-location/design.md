# confirm-location: decisions

## Context

The tool knows places from three sources: what the station says now, where it was last time, and the address of the licence. Only the first one is a report.

## Decisions

### The place of the licence is never written by itself

It is not necessarily where the station is now. The list of the field offers it, and the origin goes into the log and the exports.

### The last place is a suggestion that the operator sees

The tool puts the last place into the field, so that the operator does not type it at each net. The tool marks it and selects its text, and typing replaces it. It comes when the operator leaves the callsign field, not while the operator types the callsign, because half a callsign can be another station. (This is worked out from the code.)

### An automatic match does not change the text

The operator typed what the station said. The official name is beside it. Only a place that the operator chose, on purpose, replaces the text, and the tool stores the typed text also then.

### Information is not a warning

"früher „Rudolfstiftung“" or "außerhalb Wiens" explains a correct result. Warnings are for real doubt, so that operators still read them.

### A typed UTMREF stays as it is

8 digits are 10 m. A UTMREF calculated from the middle of the square would have 10 digits and claim 1 m.

## Consequences

- A new source of places needs a value for the origin and a text for the exports.
