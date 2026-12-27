# netlog-my-turn: decisions

## Context

Issue #68 includes the approved My Turn design: one page, opened with one key, that the operator reads while speaking. Open responses come first, then a summary of the round. Two parts of #68 changed after the MVP at the request of the owner. The summary shows two rounds at once, and completed items move to a list of their own.

## Decisions

### One page, responses first

My Turn is one scrolling page, not tabs (#68: "do not place these sections on separate tabs"). What the operator wants to say on air is the reason to open the page, so it is on top. The round notes follow as a reminder of what the others said.

### The queue is of this session only, and never holds tasks

#68: the queue shows every open response and talking point of the current session, from any round, and no item of another session "implicitly". An item of an earlier session enters only through "→ My Turn" in the station history, which makes a new item of this session (see netlog-stations). After-net tasks never enter: they are for after the net, and a long queue during a turn costs time on air.

### Current and previous round together, no switch

#68 asked for a selector of the current or the previous round, with the key `p` and a disabled "Previous" in the first round. The owner asked after the MVP to show both rounds together, by station, each note tagged with its round (README, gate table: "changed after the MVP at the user's request: no switching"; commit "My Turn shows both rounds by station"). Reason given in the commit: one compact view. The tool removed the toggle and `p`. Alternative: the selector of #68. Rejected by the owner.

Consequence: `p` is now the key that pauses the selected station. An operator who knows #68 and presses `p` in My Turn pauses a station.

### Completed items move to "Answered" at once

#68 asked to keep items completed during the current turn visible but subdued, and to hide them at End Turn. Since the commit "My Turn answered list", a completed item leaves the queue at once and goes to the closed list "Beantwortet" ("Answered"), where each item can be reopened. The README gives no reason. The reason worked out here: the open items stay at the top and the list does not grow during the turn.

Consequence: End Turn no longer changes what the lists show. It only closes the review cycle. The messages "Erledigt (bleibt bis „Durchgang beenden“ sichtbar)" and "Durchgang beendet: erledigte Einträge sind weg, offene bleiben." and some code comments still describe the design of #68. This is an open point for the owner.

### The newest item on top, with a manual order

A new item, or a response flagged again, goes to the top, because it is the most recent thought (commit "My Turn answered list"). The operator can change the order with "↑" and "↓", which work with the keyboard and the pointer (#68; no drag, WCAG 2.2 SC 2.5.7).

### The review cycle is a stored record

#68 defines a speaking turn as a "persisted My Turn review cycle" with an explicit End Turn. The cycle is a record of the session, so it survives navigation and reloads, and a backup keeps it. A completion stores the cycle it happened in.

### Nothing in My Turn changes the round

#68: "Response completion and End Turn must not advance the net round automatically". Manual round boundaries are authoritative. A round starts only from its own button (see netlog-rounds).

### Replies are not repeated in the round notes

#68: "Keep full prepared replies in the response section; do not repeat them in the summary." The round notes show only the response state, so the page has one place for each reply.

### Ctrl/⌘+Enter ends the turn and hands over

At the end of a turn the operator needs one key. Ctrl/⌘+Enter in My Turn ends the open cycle and hands over, like in the note field (commit "navigation-mode live view", first with Shift+Enter, later Ctrl/⌘+Enter).

## Consequences

- A change that shows completed items in the queue again is a change of behaviour and needs an OpenSpec change. The same is true for a change that brings back the round selector.
- The tests of #68's gates "Summary" and "Complete/undo/reopen" test the changed design, not the text of #68.
- `p` must not come back as a My Turn key while it pauses a station.
