# netlog-rounds Specification

## Purpose

This capability covers how a Netlog session runs its rounds. It covers the speaking order of the net, who is on air and who is next, and the button that moves the net on. It also covers the start of a new round and the recorded speaking turns (contributions). It also covers the net control station (NCS) with its handovers, and the status lines among the notes. The operator works with one hand on the microphone, so the tool suggests the next speaker and the next round, but the operator decides. A round never starts by itself, and the tool never invents a turn, a handover or a time.

Scope: Netlog. The participant list, statuses, presence and the list order are in [netlog-roster](../netlog-roster/spec.md). The keys `.`, `,` and Ctrl/⌘+Enter are in [netlog-keyboard](../netlog-keyboard/spec.md). Notes, the Continuous Log and the turn that a typed note records are in [netlog-notes](../netlog-notes/spec.md). My Turn and its handover are in [netlog-my-turn](../netlog-my-turn/spec.md). The speaking order of a new session or series is set in its form, see [netlog-panels](../netlog-panels/spec.md). Undo is in [netlog-saving](../netlog-saving/spec.md). Times follow [date-time-format](../date-time-format/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Three speaking orders

A session SHALL have one of the three speaking orders in the scenario, stored as `star`, `circle` or `free`. The default SHALL be `star`. A new session SHALL copy the usual one of its series. "Sprechfolge" / "Speaking order" under "This session" in Net Control SHALL change it, and the change SHALL keep notes, turns, drafts and stations. (Issue #91.)

Tests: `tests/e2e/netlog.spec.mjs` ("circle net: …", "free-form: no net control needed, …").

#### Scenario: The names

- **WHEN** the operator opens "Sprechfolge" / "Speaking order"
- **THEN** it offers "Sternverkehr" / "Central control" (`star`), "Reihum" / "Round-robin" (`circle`) and "Freie Runde" / "Free-form" (`free`), each with a short description

#### Scenario: Change the order during the net

- **WHEN** a free-form session with three recorded turns changes to central control
- **THEN** the three turns stay, and the panel asks for a net control

### Requirement: The speaking order follows the list

The speaking order SHALL be the order of the participant list, with only active and unconfirmed stations. Paused, monitoring and checked-out stations SHALL be skipped. In central control the net control SHALL NOT be in the order, as it speaks between the stations. In round-robin the net control SHALL be first. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("speaking order: star without the NCS, …"); `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …").

#### Scenario: The texts

- **WHEN** OE0QXA checks in and later gets the net control from OE0QXB
- **THEN** the lines read "aufgenommen" / "checked in" and "Rundenleitung OE0QXB → OE0QXA" / "net control OE0QXB → OE0QXA"

#### Scenario: A paused station is skipped

- **WHEN** OE0QXB is on air in central control, and the operator pauses OE0QXC, the next station in the list
- **THEN** the next speaker after the net control is the station after OE0QXC

### Requirement: The round panel

Above the participant list, the panel SHALL show a picture and the name of the speaking order, and a strip "CALL → CALL". The strip SHALL show the station on air in red and the next station in yellow, with "NCS" and "me" boxes. A click on a call SHALL open the station. A live region SHALL say "Spricht: CALL · Als Nächstes dran: CALL" / "Speaking: CALL · Next to speak: CALL". (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …", "circle net: …").

#### Scenario: Who is on air

- **WHEN** OE0QXN is net control in central control and no turn is recorded in the round
- **THEN** the strip shows "OE0QXN → OE0QXA", and the row of OE0QXN has a red bar and a red dot

### Requirement: My state in the round

The bar of the tabs SHALL always have one line about the operator. The line SHALL have the texts in the scenario, or else the progress "{done} von {all} waren dran" / "{done} of {all} have spoken". When it is my turn or I am next, the tab of the notes SHALL be marked too. The line and the panel SHALL keep their size while the net runs. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …", ""." moves the net on; …").

#### Scenario: I am next

- **WHEN** the own station OE0QXA is the next speaker
- **THEN** the line shows "▶ Du bist als Nächstes dran" / "▶ You are next"

#### Scenario: My turn

- **WHEN** OE0QXA, the own station, is on air
- **THEN** the line shows "🎙 Du bist jetzt dran" / "🎙 Your turn now"

#### Scenario: After the net control

- **WHEN** in central control OE0QXB is on air, the net control is next, and OE0QXA, the own station, comes after it
- **THEN** the line shows "Du kommst nach der Rundenleitung" / "You come after the NCS"

### Requirement: Next records the next turn

"▶ Weiter: CALL" / "▶ Next: CALL" SHALL record a turn of the next speaker in the current round, with the current time, and SHALL open that station. For the own station it SHALL open My Turn. To select a station (click, `j`/`k`) SHALL only open it: it SHALL NOT record a turn, hand over or start a round. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …", ""." moves the net on; …").

#### Scenario: Next

- **WHEN** OE0QXN is on air and OE0QXB is next, and the operator clicks "▶ Next: OE0QXB"
- **THEN** OE0QXB has a turn in the round, is on air, and its notes are open

#### Scenario: Selecting records nothing

- **WHEN** the operator presses `j` three times in the list
- **THEN** no turn is recorded and the station on air is the same

### Requirement: Central control

In central control the net control SHALL open each round. Before a turn is recorded the net control SHALL be on air, and the first station SHALL be next. After each station the net control SHALL be next. Its turns SHALL be recorded too. The round SHALL be complete when each station has spoken and the net control has the turn again. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("star net: after each station …"); `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …").

#### Scenario: Back to the net control

- **WHEN** OE0QXA has spoken after OE0QXN, the net control
- **THEN** the panel says "Speaking: OE0QXA · Next: back to OE0QXN, then OE0QXB"

### Requirement: Central control needs a net control

In central control without a net control, the tool SHALL predict no speaker, and SHALL NOT fall back to round-robin. The button SHALL be disabled with "▶ zuerst Rundenleitung bestimmen" / "▶ assign a net control first", and the hint under the list SHALL ask for a net control. (Issue #91.)

Tests: `tests/netlog-model.test.mjs` ("free-form: …; central control without an NCS predicts nothing"); `tests/e2e/netlog.spec.mjs` ("free-form: no net control needed, …").

#### Scenario: No net control

- **WHEN** a central-control session has three stations and no net control
- **THEN** no station is next, "▶ assign a net control first" is disabled, and the hint reads "Sternverkehr braucht eine Rundenleitung: eine mit „☆ NCS“ bestimmen." / "Central control needs a net control: mark one with "☆ NCS"."

### Requirement: Round-robin

In round-robin the stations SHALL pass on in the order, the net control included. After the last station the next speaker SHALL be the first one again, and the round SHALL be complete. The list SHALL show a chain with ↺ at its end. (Issue #91.)

Tests: `tests/netlog-model.test.mjs` ("speaking order: star without the NCS, circle with it first; …"); `tests/e2e/netlog.spec.mjs` ("circle net: stations pass on in turn, …").

#### Scenario: A full round

- **WHEN** OE0QXN (net control), OE0QXA and OE0QXB have spoken in this order
- **THEN** the button reads "▶ Start round 2 · next: OE0QXN"

### Requirement: Free-form

In free-form the tool SHALL predict no speaker, SHALL NOT complete a round and SHALL NOT need a net control. The button SHALL read "🎙 CALL spricht" / "🎙 CALL speaks" for the selected station and SHALL record its turn when pressed, also several times. With no selected station it SHALL read "Station wählen" / "Pick a station" and be disabled. (Issue #91.)

Tests: `tests/netlog-model.test.mjs` ("free-form: no prediction, …"); `tests/e2e/netlog.spec.mjs` ("free-form: no net control needed, …").

#### Scenario: The same station twice

- **WHEN** OE0QXB is selected and the operator presses the button two times
- **THEN** OE0QXB has two turns, no station is next, and there is no "Start round"

### Requirement: The next round is offered on the net control's page

When the round is complete (central control, round-robin), the button SHALL read "▶ Runde N beginnen · weiter: CALL" / "▶ Start round N · next: CALL" and SHALL be green. With a net control it SHALL show only while the net control is selected. Without one it SHALL show for each station. A press SHALL start round N and record the turn of CALL at once. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …", "circle net: …"). The hidden button on other pages: no test.

#### Scenario: Start the next round

- **WHEN** round 1 is complete in central control, the net control is selected and the operator presses "▶ Start round 2 · next: OE0QXA"
- **THEN** the current round is 2 and OE0QXA is on air

#### Scenario: Another station is selected

- **WHEN** round 1 is complete and OE0QXB, not the net control, is selected
- **THEN** the button is not shown

### Requirement: Rounds start only by the operator

A round SHALL start only by the next-round button or a handover key after the last station, with the next number, as the current round. A note, a reorder, a status change, a change of net control or a turn of the net control SHALL NOT start one. Undo SHALL take it back, after the turn recorded with it. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("rounds start only explicitly; …"); `tests/e2e/netlog.spec.mjs` ("presence: …", "net control: keyboard handover, …", "running a round: …").

#### Scenario: A note in a full round

- **WHEN** everyone has spoken in round 3 and the operator writes a note
- **THEN** the note is in round 3 and round 3 is still current

#### Scenario: Undo a new round

- **WHEN** the operator started round 3 with "▶ Start round 3 · next: OE0QXA"
- **THEN** the first undo takes back the turn of OE0QXA, and the second undo makes round 2 current again

### Requirement: No round editing in the page

The page SHALL NOT edit the number or the topic of a round and SHALL NOT make an earlier round current. Topics already stored SHALL still show in the round headings of Live Notes, the Continuous Log, My Turn, the search and the log PDF. (Issue #68.)

Tests: no test.

#### Scenario: A backup with a topic

- **WHEN** a restored session has round 2 with the topic "Antennas"
- **THEN** the heading of round 2 in Live Notes and in the Continuous Log shows "Antennas", and there is no control to change it

### Requirement: Turns are optional and can repeat

A turn (contribution) SHALL be optional: a note SHALL NOT need one. A station SHALL be able to have several turns in one round. A new note SHALL belong to the latest turn of its station in that round, if there is one. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("contributions are optional, repeated ones allowed; …").

#### Scenario: Two turns of one station

- **WHEN** OE0QXB speaks, the operator writes "b spoke", OE0QXB speaks again, and the operator writes "b again"
- **THEN** each note belongs to the turn before it, and the round summary lists OE0QXB once with both notes

### Requirement: At most one net control

A session SHALL have no net control or one. "Zur Rundenleitung machen" / "Make net control" in the station head and "☆ NCS" in Net Control SHALL make a station net control (`aria-pressed`). On the net control they SHALL read "★ Rundenleitung" / "★ net control" and "★ NCS", and a press SHALL clear it. The net control SHALL be first in both lists. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("net control: at most one, …"); `tests/e2e/netlog.spec.mjs` ("net control: keyboard handover, …").

#### Scenario: A second net control

- **WHEN** OE0QXA is net control and the operator presses "Net control: OE0QXB" in Net Control
- **THEN** OE0QXB is net control, and is first in both lists with the mark "NCS" and a double rule under it
- **AND** no other station has the mark

### Requirement: Handovers are events

Each change of the net control SHALL be an event with the old and the new station and a time. The first one SHALL have no old station. The tool SHALL NOT invent an earlier handover, and a handover SHALL NOT change notes or turns. Net Control SHALL list the handovers as "OE0QXA → OE0QXB", "—" for none. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("net control: at most one, handovers with old and new ids, …"); `tests/e2e/netlog.spec.mjs` ("net control: keyboard handover, …").

#### Scenario: First and second net control

- **WHEN** the operator makes OE0QXA and then OE0QXB net control
- **THEN** the list of handovers is "— → OE0QXA" and "OE0QXA → OE0QXB"

### Requirement: The time of a handover can be corrected

Each handover SHALL have a field "Zeit (ZONE)" / "Time (ZONE)" with HH:MM in the shown zone and a box "geschätzt" / "estimated". A correction SHALL be stored in UTC with a revision and SHALL be undoable. Another format SHALL change nothing. An empty field SHALL make the time unknown. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("net control: at most one, … time correctable"); `tests/e2e/netlog.spec.mjs` ("net control: keyboard handover, …", "times in UTC or local time, …").

#### Scenario: Heard late

- **WHEN** the page shows UTC, and the operator types 19:05 for the handover to OE0QXB and ticks "estimated"
- **THEN** the time is 19:05 UTC, estimated, also after a reload
- **AND** two undos give the old time

#### Scenario: A wrong format

- **WHEN** the operator types "7 pm"
- **THEN** the field gets `aria-invalid`, a screen reader hears "Bitte die Zeit als HH:MM (UTC) eingeben." / "Please enter the time as HH:MM (UTC).", and the time does not change

### Requirement: The usual net control of the series

Net Control SHALL show the usual net control of the series as a suggestion. When that station checks in (also back from "checked out") and the session has no net control, it SHALL become net control by a handover. Undo of the check-in SHALL undo the handover too. It SHALL never replace a net control. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("the series' usual net control becomes net control …"). The suggestion line: no test.

#### Scenario: The suggestion

- **WHEN** the series has OE0QXB as usual net control and OE0QXB is checked in but not net control
- **THEN** Net Control shows "Die Serie hat üblicherweise OE0QXB als Rundenleitung (nur ein Vorschlag)." / "The series usually has OE0QXB as net control (only a suggestion)." and the button "OE0QXB zur Rundenleitung machen" / "Make OE0QXB net control"
- **AND** without OE0QXB in the session it shows "(nicht aufgenommen)" / "(not checked in)"

#### Scenario: The usual one checks in

- **WHEN** the series has OE0QXB as usual net control, the session has none, and OE0QXB/P checks in
- **THEN** OE0QXB/P is net control, with a handover "— → OE0QXB/P"

#### Scenario: A net control is there

- **WHEN** OE0QXA is net control and OE0QXB, the usual one, comes back from "checked out"
- **THEN** OE0QXA stays net control

### Requirement: Status lines

Check-ins, status changes and changes of the net control SHALL show as lines with their time. The lines SHALL show among the notes of the station, in the round in which they happened. The lines SHALL also show in the Continuous Log with the callsign in front. The texts are in the scenario. "Runde beendet" / "net closed" SHALL show only in the Continuous Log. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: … status lines in the log", "Close the net: …").

#### Scenario: The texts

- **WHEN** OE0QXA checks in and later gets the net control from OE0QXB
- **THEN** the lines read "aufgenommen" / "checked in" and "Rundenleitung OE0QXB → OE0QXA" / "net control OE0QXB → OE0QXA"

#### Scenario: A paused station

- **WHEN** the operator pauses OE0QXC in round 1
- **THEN** round 1 of OE0QXC has a line "paused / away", and the Continuous Log has "OE0QXC: paused / away"
