# netlog-rounds: decisions

## Context

A net runs in rounds. In each round the stations speak in an order that depends on the kind of net. In a local net with a net control station (NCS), each station gives back to the NCS. In other nets the stations pass on in turn. In an informal net anyone speaks. Issue #68 asks for manual round boundaries, optional speaking turns, and at most one NCS with recorded handovers. It also asks for no invented history when the operator joins late. Issue #91 adds the free-form net and the names of the three orders.

## Decisions

### Three speaking orders with stored ids that do not change

The orders are "Sternverkehr" / "Central control" (`star`), "Reihum" / "Round-robin" (`circle`) and "Freie Runde" / "Free-form" (`free`) (#91, commit eb513504). The stored ids stay as before, so sessions and backups from before keep working. "Kreisverkehr" is deliberately not used: it is broader than a fixed sequence (#91; README, "Speaking order").

### The tool suggests, the operator decides

The panel shows who is on air and who is next, and when everyone has spoken it offers the next round. A round starts only by the operator's press (#68: "manual boundaries are authoritative"; #86 keeps automatic detection as a suggestion for later). A note, a reorder, a status change, a change of NCS or a return to the NCS never starts a round. Reason: a wrong round boundary moves notes to the wrong round, and the operator knows best when the net control announces a new round.

### Central control: the NCS opens each round and gets the turn back

Before anyone has spoken the NCS has the turn, and after each station the turn goes back to it. The tool records the turns of the NCS too (commits a10b03a3, 82fa2d76). Reason: so `.` goes NCS → first station, not "next" first and "speaking" one press later. Without an NCS, central control predicts nothing and asks for one. It does not fall back to a quiet round-robin (#91, commit eb513504), because a wrong prediction is worse than none.

### Free-form predicts nothing

Free-form has no next speaker and no "everyone has spoken", and it needs no NCS. The button records that the selected station speaks, optionally and as often as needed (#91). Reason: in an informal net a prediction is wrong most of the time.

### Selecting is only navigation

To select a station (click, `j`/`k`) never records a turn, hands over or starts a round (#91: "Switching the selected station is only navigation"). Only "Next", its keys, and typing a note record a turn.

### Typing a note records a turn

When the operator types a note for a station, the tool records one turn of it (commit 87f79360 and later). The README gives no explicit reason. The reason worked out here is that in most nets the operator writes about the station that speaks. So the tally follows the work without an extra press. The tool does not record a turn for the own station or a skipped one.

### The next-round button belongs to the net control's page

When the round is complete, the green "▶ Start round N+1 · next: CALL" shows only on the page of the net control. When there is no net control, it shows on every page (commit cf2fc1ea). Reason (README, "Running the round"): the net control decides on a new round. On the page of another station the button would invite a round boundary by mistake. A press starts the round and records the first station's turn at once, so the net moves on with one press.

### No round editing in the page

The rounds block of Net Control was removed (commit 291947c5). The operator cannot edit the number and topic of a round and cannot make an earlier round current from the page. The data model is unchanged, and stored topics are still shown. The README states the removal but gives no reason.

### Turns are optional and can repeat

A note never needs a recorded turn, and a station can speak several times in one round (#68: "Taking a note must not require recording every speaking turn"). A new note joins the latest turn of its station in the round, so the round summary keeps the order of speaking.

### At most one NCS; handovers are events; nothing is invented

Each change of the NCS is an event with the old and the new station. The first one has none, and the tool invents no earlier handover when the operator joins late (#68). The operator can correct a handover time (a handover heard late is "estimated") with a revision and undo. Times are `{ iso, quality }` and an empty time is unknown, never a guess (`tools/netlog/AGENTS.md`: "never invent precision").

### The series' usual NCS is only a suggestion

The tool copies the series' default NCS into the session as a suggestion, not as a historical assignment (#68). When that station checks in and the session has no NCS, it becomes NCS by an ordinary handover. An undo of the check-in undoes the handover (commit 396179e8). The tool never replaces an existing NCS. Reason: the usual net control is the NCS in most sessions, so this saves a step, but the tool must not overrule the operator.

## Consequences

- A free-form session has no control in the page to start a new round (see the conflicts of change 244).
- The button "Start round" makes two undo steps: the first undo takes back the first turn of the new round, the second the round.
- Rounds with a wrong number or topic from older data cannot be corrected in the page.
