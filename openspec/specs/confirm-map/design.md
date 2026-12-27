# confirm-map: decisions

## Context

The map must work without a network, also from one file on a USB stick.

## Decisions

### Drawn lines in place of map tiles

Tiles from a server need a network. The tool draws the districts, the waters and the main roads from its own data (about 530 KiB). That is sufficient to see in which part of the city a report comes from. The cost is that the map has no small streets and has Vienna only.

### The card has 3 check-ins

The card explains the pin. The table has the details. A press marks the lines in the table. (This is worked out from the code.)

### The section stays when a check-in comes in

During a net a check-in comes every few seconds. If the map moved each time, nobody could look at a part of it. (This is worked out from the code.)

### Links only on the card that a press opens

The card that follows the mouse goes away before the operator can reach a link in it. (This is worked out from the code.)

## Consequences

- A place in another part of Austria has a pin outside the drawn area.
- Picture files for markers are not possible. The tool makes pins with CSS.
