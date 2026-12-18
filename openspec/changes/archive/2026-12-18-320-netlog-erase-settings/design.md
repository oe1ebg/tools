## Context

"Erase all Netlog data" removed every record but kept every setting in localStorage, also the own callsign (conflict 28 of change 244). The owner ruled on 2026-12-18: the erase also removes Netlog's settings and keeps the Wavelog address, which the Wavelog import page shares (issue #320). The key names were declared one by one in seven modules, so no place knew which settings Netlog has.

## Decisions

### One module names the settings

`tools/netlog/js/settings.js` declares every `oe1ebg-netlog-*` setting key and the list that the erase removes: all of them except the Wavelog address. The other modules import the names from it. A Node test fails when a module declares a new setting name elsewhere, so a new setting cannot be forgotten in the erase. Alternative: a list in `ops.js` beside the old declarations. Rejected: two places would know the same names.

### Records first, settings after

`eraseAll()` removes the records in one transaction, and only after it has committed it removes the settings. A failed erase changes nothing, and the operator can try again. Settings are not in IndexedDB, so they cannot be in the same transaction; the other order could leave the records without the settings after a failure.

### Open tabs: reset what would be written back, no reload

Only the keyboard shortcuts are written as a whole map from the state in memory, so an open tab would write the old bindings back with the next change. The erasing tab resets them, and a BroadcastChannel message `erased` makes the other tabs reset them too. The language, the time display, the open series cards, the expanded notes and the own callsign are written only on a new choice of the operator, or are read from storage first; the workspace state is written only for an open session, which the erase removes. So these need no reset.

An open tab keeps its language and time display until the next start. Alternatives: relabel every tab at once, or reload every tab. Rejected: the first can switch the language under the operator right after they confirmed in the other language; the second loses the success message in the live region and makes the other tabs flush drafts during the reload.

## Consequences

- Right after the erase, an open tab still shows the language and time display it had. The defaults apply at the next start.
- The Wavelog import page keeps its own copy of the key name `oe1ebg-netlog-wavelog`; a module of one tool cannot be imported by another tool's bundle.
