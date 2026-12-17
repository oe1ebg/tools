## Context

A list keeps two versions: the current one (`gen`) and the one before (`prevGen`) for "Rückgängig". The records of a version have the number of the version in their id. After an undo, `prevGen` holds the newer number. The callsign store gave the next replacement the number `gen + 1`, which is the number of the undone version, and erased only versions older than `gen`. The new records overwrote the first records of the undone version, and its other records stayed active. The place lists had the correct rule in a second copy.

## Decisions

### 1. A new version gets a number above both kept versions

A replacement gets the number `max(gen, prevGen) + 1`, keeps the current version as the one before, and erases every other version, also the version that was undone. So a new version never mixes with an old one.

### 2. One owner for the rule

`tools/shared/js/generations.js` holds the rule: the first version, the next version, which stored versions a replacement erases, and the undo swap. The callsign store and the place lists both use it. This is the decision of the owner of 2026-12-18. Alternative: correct only the callsign store. Rejected, because the fault came from two copies of one rule that went apart.

## Consequences

- The place lists keep their behaviour; their test "A replacement after an undo" stays the check.
- A list that the fault mixed already is not repaired. The next replacement erases all versions but the current one and writes only the new file. An undo before that gives back the version as it was before.
