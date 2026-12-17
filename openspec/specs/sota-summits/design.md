# sota-summits: decisions

## Context

The main question of the tool is: "With the alerts that are there, which summit gives me the most contacts?" For this, the operator needs summits without an alert too, and a comparison between two summits.

## Decisions

### Pins do not depend on alerts

A summit that nobody has announced is often the best candidate. So a pin stays without an alert and for the next visits, and the tool is useful also when the operator has no alert.

### A reference from the search is also a pin

The distance needs a position, and a line to a summit that is not on the map would be confusing. A summit from the search has no marker before, so the pin gives it one.

### The distance is in the popup, not in a second box

The popup opens with the pointer, so it is the one place for the distance and the height difference. A label on the line would show the same numbers a second time, over the popup.

### The state is in the search result

A result shows its alerts, so the operator sees if a candidate is active without its popup.

### A link is readable text

The state that a link carries is small. A query that can be read and changed by hand is worth more than some saved characters. Alternative: a compressed block. Rejected.

### What a link leaves out

Callsigns, theme, map layer, language and time zone say how the operator likes to work, not what is looked at. A link that changes the settings of the receiver would be a surprise.

### Pins of a link are added

To open the link of another operator must not remove the own pins.

### A link wins over the kept view, and then goes away

Who opens a link wants to see its content, so the map frames it. After this the query would soon be out of date, so the tool removes it. "share" makes a new link from the current state.

### Each part of a SOTA reference is encoded alone

The slash in `OE/WI-001` must stay a slash in the address. With `%2F` the pages sotadata.org.uk and sotl.as do not find the summit.

### Data is never HTML

Names, comments and frequencies come from many people, and references can come from a link. The page builds them as text.

## Consequences

- Who opens a link gets its pins into the own list and must remove those that are not wanted.
- The comparison is between one reference and each other summit, not between two free choices.
