# netlog-roster: decisions

## Context

During a live net the operator keeps the participant list with one hand, often with headphones on and under time pressure. Stations come late, go away for a moment, leave and come back. Issue #68 asks for routine roster work inline, without a modal, and for several presence intervals in one session. It also asks for a model that keeps the roster order apart from what actually happened on the air. The list must also be readable at a glance, in the field and in both themes.

## Decisions

### One list order, apart from the history

The roster order is also the speaking order, the order of `j`/`k`, of "Next" and of Net Control (commit 87f79360, "One order"). A move changes only `rosterOrder`. It never changes contributions, notes, times or rounds. The alternative is a separate planned speaking order next to the roster order, as #68 describes. The page does not use it: two orders to keep in step are one task too many during a net. The field `plannedOrder` stays in the data model and in backups, so the model can take it again.

### The net control stays on top

The net control is first in both lists, cannot move, and nobody moves above it. Reason (README, "Order"; commit 87f79360): in central control the net control is the hub of the net, and the operator finds it at the same place each time.

### Five statuses and one flag

The statuses come from #68: active, paused / away, monitoring, unconfirmed and checked out. Of the flags of #68 only "reception problems" stays. "Wants to speak", "short time" and "priority" were removed (commit cdbb2952). Their stored values stay as they are and go into backups, so no data is lost (invariant "Data preservation").

### Presence intervals follow the status

Checking out closes the open interval, and coming back opens a new one (a reentry). Pause and monitoring keep the interval open, because the station is still in the net, only away for a moment (#68: "temporarily away"). Each change is an event with its time, so the roster report and the statistics can show presence over time.

### A second status change within 10 seconds is a slip

A status changed again within 10 seconds replaces the last change: A-B-A leaves no event, A-B-C leaves A-C (commit fd77a1fb). Reason: with one hand on the microphone a wrong click is common. A correction must not leave a false state in the log and in the timeline. The replaced event is soft-deleted, so the revisions and undo keep it. Changes to or from "checked out" are never merged, because they carry the presence times. The README gives no reason for 10 seconds as the limit.

### Status is shown with symbols and shapes, not with colour alone

Skipped stations have ⏸, 🎧 or ✕ in front of the callsign, italics, a dim colour and hatching. Checked-out stations are struck through (commits a10b03a3, 5157e607). This follows WCAG 2.2 SC 1.4.1 and the rule of AGENTS.md "State never by colour alone". The two lists use the same marks, so the operator does not learn two looks.

### "Return" in the row

A skipped station has a "Return" button in its row in both lists (commit 5157e607). Reason: to bring a station back is a frequent action during a net and must be one click, without opening the station first.

### The edit panel belongs to one station

✎ opens one panel under the heading with callsign, name and the details. The panel closes when the operator selects another station (commit a10b03a3). Reason: the head stays compact (status controls on the callsign line, so the notes start high), and the details of one station never show under the name of another.

### Close the net is one step

"Close the net" checks out each station that is still in, each with its own event and time, and adds one line "net closed". One undo takes all back (commit 291947c5). Reason: at the end of a net the operator does not check out ten stations one by one. However, the presence of each station must still end at a real time.

### The roster card and the roster PDF use the same data

One function makes both the card in Net Control and the roster PDF (`rosterData()`, commit 90a9f631), so both show the same numbers. The card is collapsed, and Netlog makes it only while it is open, so it costs nothing during the net.

## Consequences

- The data model has a planned order that the page does not set. A later change can use it without a migration.
- The 10-second rule can hide a real status that lasted less than 10 seconds. The revision keeps it.
- A station that is in when the net is closed a second time gets no second check-out, but a second "net closed" line is added (each press adds one).
