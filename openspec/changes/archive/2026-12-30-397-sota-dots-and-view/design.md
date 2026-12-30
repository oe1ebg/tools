## Context

"all summits" (#344) started at zoom level 9 and stopped at 800 dots. Around Innsbruck, a window of 1400 x 750 px has 1838 summits at level 9, so the operator often saw only the note. The overlay left out every summit that the tool had resolved or pinned in this visit, also when the summit had no marker any more. A change of the dates framed all alerts, which are spread over the world. The owner tried a prototype (#397) and approved its look and its speed.

## Decisions

### No minimum zoom level, a limit of 10,000, smaller dots

The dots show at each zoom level, up to 10,000 in the view. The prototype measured the longest blocking task while the map moves at about 0.33 s at level 7 on a desktop, and at about 0.38 s at level 6 on a phone with a CPU slowed four times. Above 10,000 the map gets too slow, so the note asks the operator to zoom in.

The dots have a radius of 9 px from level 9, 6 px from level 9 when more than 800 are shown, 4.5 px at level 8 and 3 px below. Small dots let thousands of summits show their density without one large patch of colour.

### A dot for each summit without a marker

The overlay leaves out a summit only when the map has a marker for it now. The markers are made in one place, and the overlay asks that place. A summit whose alert a filter hides, or whose pin the operator removed, is a summit like any other, and the operator expects its dot.

### The dates keep the view

A change of a date field and "today" keep the view, as "refresh alerts" does since #370. An operator who watches one region lost it at each date change. The map frames the markers only for the framing that the start owes: a start without a kept view, or a shared link.

A date change is not a choice of a view, because it does not move the map. So after a failed start, a date change does not cancel the owed framing, and the first successful load still frames the markers.

## Alternatives

- A canvas layer of our own with its own hit test for clicks: faster, but a second renderer beside Leaflet's, with new code for popups. The owner approved the speed of Leaflet's canvas renderer.
- A lower limit, for example 2,000: the density around the operator would still be hidden at level 7 and 8 in the Alps.
- A date change still counts as a choice of a view: after a failed start without a kept view, the operator would never get the framing that the start owes.

## Consequences

- The map draws up to 10,000 circle markers. A slower device than the measured phone can feel the delay while the map moves.
- The text of the note above the limit does not change, also not its number without a thousands separator.
