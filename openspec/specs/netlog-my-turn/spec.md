# netlog-my-turn Specification

## Purpose

My Turn ("Ich bin dran") is the page the operator reads when it is their turn to speak. It shows first what the operator wants to answer on air (the open responses and personal talking points of this session), then the notes of the current and the previous round, by station. The operator works under time pressure with the microphone in one hand. So the page is one scrolling list with few controls, and nothing on it changes the round or hides an open item by itself.

A review cycle (a "turn") starts when the page opens. It stays through navigation and reloads until the operator ends it with End Turn.

Scope: Netlog. The notes, the on-air flag, the prepared reply, after-net tasks, drafts, the jump to a source and Back are in [netlog-notes](../netlog-notes/spec.md). Items carried forward from an earlier session ("→ My Turn") are in [netlog-stations](../netlog-stations/spec.md). Rounds, the Next button, the hand-over and the start of a new round are in [netlog-rounds](../netlog-rounds/spec.md). My own station, which opens My Turn, is in [netlog-roster](../netlog-roster/spec.md). The keys `m`, `x`, `j`, `k`, `b` and the row focus are in [netlog-keyboard](../netlog-keyboard/spec.md). Undo is in [netlog-saving](../netlog-saving/spec.md). Times follow [date-time-format](../date-time-format/spec.md).

Open, not a rule of this spec: issue #68 asks for a selector of the current or the previous round with the key `p`. The tool shows both rounds together, and `p` pauses the selected station. Issue #68 asks to keep completed items visible but subdued until End Turn. The tool moves them at once to the list "Beantwortet" ("Answered"), and two messages of the tool still say otherwise. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: One page for my turn

The key `m`, or the selection of my own station, SHALL open My Turn and keep the place of origin for Back. My Turn SHALL be one scrolling page without tabs. The page SHALL have the title with my callsign and the round, the hand-over, the open responses and the round notes. Then SHALL come End Turn and Back to Live Notes. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: m (myTurn)", "My Turn: round 1 response above the round 4 summary, …", "my own station shows My Turn …").

#### Scenario: Open with m

- **WHEN** the session of OE0QXZ is in round 4 and the operator presses `m`
- **THEN** "Ich bin dran — OE0QXZ — Runde 4" ("My Turn — OE0QXZ — Round 4") opens, and "Offene Antworten" ("Open Responses") is above "Rundennotizen" ("Round Notes")

#### Scenario: No own callsign

- **WHEN** the session has no own callsign
- **THEN** the title says "Ich bin dran — ich — Runde 1" ("My Turn — me — Round 1")

#### Scenario: Buttons at the end

- **WHEN** My Turn is open
- **THEN** the page ends with "Durchgang beenden" ("End Turn") and "Zurück zu Live-Notizen" ("Back to Live Notes")

### Requirement: What the queue contains

The queue SHALL list every open on-air response and every open personal talking point of this session, from any round. It SHALL NOT list after-net tasks, unflagged responses, responses of deleted notes, deleted items, or items of another session. An item carried forward is of this session. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("My Turn queue: …"); `tests/netlog-ops.test.mjs` ("after-net task …", "deleting a note …"); `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response …").

#### Scenario: Round 4

- **WHEN** the session is in round 4, a note of round 1 has an open response, and a note has an after-net task
- **AND** a talking point is open, and an earlier session has an open response
- **THEN** the queue shows the round 1 response and the talking point, and not the task or the response of the earlier session

### Requirement: Order of the queue

The queue SHALL show the newest item on top. A new item and a response flagged again SHALL go to the top. "↑" and "↓" SHALL move an item one place among the open items, as one undo step, and keep the focus on the button. The first "↑" and the last "↓" SHALL be disabled. (Issue #68; WCAG 2.2 SC 2.1.1, 2.5.7.)

Tests: `tests/netlog-ops.test.mjs` ("manual queue order: move up/down among queued items only"); `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response above …").

#### Scenario: Move the response up

- **WHEN** the queue shows a talking point on top and a response of OE0QXB under it, and the operator clicks "Nach oben: OE0QXB · Jonas" ("Move up: OE0QXB · Jonas")
- **THEN** the response is on top, and the tool says "Nach oben verschoben" ("Moved up")

### Requirement: An item of the queue

A response SHALL show a link to its station with name, the round and time of its note, and the observation. It SHALL also show the field for the prepared reply and a check box. The reply SHALL be the same record as in Live Notes. A talking point SHALL show its own label and no station link. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response above the round 4 summary, …").

#### Scenario: Response of round 1

- **WHEN** OE0QXB · Jonas has the flagged note "Interference persists after antenna change." of round 1 with a reply
- **THEN** the item shows "OE0QXB · Jonas", "Runde 1 · {time}" ("round 1 · {time}"), "Notiz: Interference persists after antenna change." ("Observation: …"), and the reply in "Antwort (optional)" ("Reply (optional)")

#### Scenario: Names for a screen reader

- **WHEN** a screen reader reads the response of OE0QXB
- **THEN** the link says "Die Notiz zu OE0QXB öffnen" ("Open the note on OE0QXB") and the check box "Erledigt: OE0QXB · Jonas: …" ("Done: …")

### Requirement: Personal talking points

A field with an Add button SHALL add a talking point without a station. Enter SHALL add it, and the field SHALL become empty at once. An empty field SHALL add nothing. A talking point SHALL have its text in a field and "×" to delete it. An emptied talking point SHALL keep its text. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response above …"); `tests/netlog-ops.test.mjs` ("My Turn cycle: …").

#### Scenario: Add a point

- **WHEN** the operator types "Mention the next portable test." into "Eigenes Thema" ("Personal talking point") and presses Enter
- **THEN** the point is on top of the queue with the label "Eigenes Thema" ("Personal talking point"), its field "Thema" ("Talking point"), and the tool says "Thema hinzugefügt" ("Talking point added")

### Requirement: Count and empty queue

The queue SHALL show the number of open items, and an empty queue SHALL say so. The tab "Notizen" ("Notes") SHALL show " · {n}" while there are open items, and nothing when there are none. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: Enter opens the source, …; x completes, End Turn clears"). The empty text: no test.

#### Scenario: Two open items

- **WHEN** two items are open
- **THEN** the queue says "2 offen" ("2 open") and the tab says "Notizen · 2" ("Notes · 2")

#### Scenario: Last item completed

- **WHEN** the only open item is completed
- **THEN** the queue says "Keine offenen Antworten oder Themen." ("No open responses or talking points.") and the tab shows no count

### Requirement: Complete and reopen an item

The check box, or `x` on the focused item, SHALL complete an open item. A completed item SHALL leave the queue at once and go to a closed list of answered items, the latest first. Each SHALL have a button to reopen it into the queue. Each change SHALL be kept in the history of the item and SHALL be one undo step. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: …; x completes, End Turn clears", "keyboard: x (complete)"); `tests/netlog-ops.test.mjs` ("My Turn cycle: …").

#### Scenario: Complete, reopen, complete with x, reload

- **WHEN** the operator ticks the response, reopens it with "Wieder öffnen" ("Reopen") under "Beantwortet (1)" ("Answered (1)"), presses `x` on it and reloads the page
- **THEN** the queue is empty and "Answered (1)" holds the response

#### Scenario: Undo of a completion

- **WHEN** the operator completes a talking point by accident and then undoes
- **THEN** the talking point is open in the queue again

### Requirement: The review cycle

Opening My Turn SHALL start a review cycle when no cycle is open, but not in a read-only tab. An open cycle SHALL stay through navigation and reloads, and the page SHALL show its start time. A completion SHALL record the open cycle in the history of the item. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("My Turn cycle: completed items stay until End Turn, …"). The cycle through a reload: no test.

#### Scenario: Back and forth

- **WHEN** the operator opens My Turn at 19:40 UTC, opens a source note, and comes back with `b`
- **THEN** the page still says "Dieser Durchgang seit 19:40 UTC" ("This turn since 19:40 UTC"), and no second cycle is stored

### Requirement: End Turn

"Durchgang beenden" ("End Turn") SHALL close the open cycle, as one undo step. Open items SHALL stay in the queue and answered items in their list. Without an open cycle the button SHALL be disabled. The next cycle SHALL start when My Turn opens again. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: …; x completes, End Turn clears"); `tests/netlog-ops.test.mjs` ("My Turn cycle: …").

#### Scenario: End Turn with open items

- **WHEN** the queue has one open item and "Answered (1)" has one, and the operator clicks "End Turn"
- **THEN** the open item stays, "Answered (1)" stays, "End Turn" is disabled, and the focus is on "Offene Antworten" ("Open Responses")

#### Scenario: Message

- **WHEN** the operator ends the turn
- **THEN** the tool says "Durchgang beendet: erledigte Einträge sind weg, offene bleiben." ("Turn ended: completed items are cleared, open ones stay.")

### Requirement: My Turn never changes the round

Opening My Turn, completing, reopening, ordering and End Turn SHALL NOT start, end or change a round. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("My Turn cycle: …, the round stays"); `tests/e2e/netlog.spec.mjs` ("My Turn: …; x completes, End Turn clears").

#### Scenario: End Turn in round 4

- **WHEN** the operator completes all items and clicks "End Turn" in round 4
- **THEN** the session is still in round 4

### Requirement: Round notes of two rounds

The round notes SHALL show, read-only and in full, every note of the current round and of the round just before it in session order (also an empty one). They SHALL have no switch. The line under the heading SHALL name both rounds with their topics. In the first round it SHALL say that there is no previous round. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("rounds: session order, previous is …", "My Turn summary: …"); `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response above …").

#### Scenario: Round 4

- **WHEN** the session is in round 4
- **THEN** the line says "Runde 4 (aktuell) · Runde 3 (vorige)" ("Round 4 (current) · Round 3 (previous)") and the notes of rounds 4 and 3 are shown

#### Scenario: First round

- **WHEN** round 1 is the current round
- **THEN** the line says "Runde 1 (aktuell) · noch keine vorige Runde" ("Round 1 (current) · no previous round yet") and no earlier note is made up

### Requirement: Round notes grouped by station

The round notes SHALL be grouped by station, each station once. First SHALL come the stations of the current round in the order of their first speaking turn there (without one: their first note). Then SHALL come those only in the previous round. In a group the previous round SHALL come first. In a round, notes SHALL be by speaking turn, then recorded order. Stations without notes SHALL NOT be shown. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("round summary: …", "My Turn summary: …").

#### Scenario: Repeated speaking turn

- **WHEN** in round 4 OE0QXB speaks twice, OE0QXA speaks between, and OE0QXC has notes only in round 3
- **THEN** the groups are OE0QXB, OE0QXA, OE0QXC, and OE0QXB is shown once

### Requirement: Round tags and response marks

Each round note SHALL have a short tag of its round, marked for the current round and muted for the previous one. The tag SHALL have the full words in its tooltip and accessible name. A flagged note SHALL show its response state in text. The round notes SHALL NOT show the prepared reply. (Issue #68; WCAG 2.2 SC 1.3.1, 1.4.1.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response above …").

#### Scenario: Note of round 3

- **WHEN** OE0QXC has "Plans a portable test." in round 3 and the session is in round 4
- **THEN** the note has the tag "R3" with "vorige Runde 3" ("previous round 3"), and a note of round 4 has "R4" with "aktuelle Runde 4" ("current round 4")

#### Scenario: Response marks, no duplicate reply

- **WHEN** a note with an open response and the reply "Ask about common-mode current." is in the round notes
- **THEN** it shows "↩ Antwort offen" ("↩ response open"), and the round notes do not contain "common-mode"

### Requirement: No notes in the two rounds

When the current and the previous round have no notes, the round notes SHALL say so. (Issue #68.)

Tests: no test.

#### Scenario: New round

- **WHEN** round 2 just started and rounds 1 and 2 have no notes
- **THEN** the round notes say "Keine Notizen in diesen Runden." ("No notes in these rounds.")

### Requirement: From My Turn to the source

Enter on a focused response or round note SHALL jump to the source note. The station link of a response and the link "→" of a round note SHALL do the same. The heading of a group SHALL open that station. Enter on a focused talking point SHALL focus its field. The check box, "↑", "↓" and the fields SHALL act on their own and SHALL NOT navigate. (Issue #68; WCAG 2.2 SC 2.1.1.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: Enter opens the source, b comes back to the same place; …").

#### Scenario: Enter and back

- **WHEN** the response of OE0QXB has the focus and the operator presses Enter, then `b`
- **THEN** Live Notes of OE0QXB open at the note, and `b` returns to My Turn with the focus on the same item

#### Scenario: The check box

- **WHEN** the operator ticks the check box of an item
- **THEN** My Turn stays open

### Requirement: Hand over from My Turn

My Turn SHALL say to whom the operator hands over, with a button that hands over. Ctrl+Enter or ⌘+Enter anywhere in My Turn, also in a field, SHALL end the open cycle and then hand over. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Ctrl+Enter outside a text field hands over, in the notes and in My Turn", "running a round: …").

#### Scenario: Central control

- **WHEN** my station is on air in a central-control net with the net control OE0QXN
- **THEN** My Turn says "Zurück an die Rundenleitung: OE0QXN" ("Hand back to net control: OE0QXN") with "Weitergeben ▶" ("Hand over ▶"), and Ctrl+Enter ends the cycle and puts OE0QXN on air

#### Scenario: Next station

- **WHEN** OE0QXB is the next station
- **THEN** My Turn says "Übergabe an: OE0QXB" ("Hand over to: OE0QXB")

### Requirement: The last station of a round

When the round is complete, My Turn SHALL say how the next round starts. In a round-robin net, handing over SHALL start it. In a central-control net only the page of the net control SHALL offer to start it. On other pages of a central-control net, My Turn SHALL say that the net control starts it, without a button. (Issue #68.)

Tests: no test.

#### Scenario: Round-robin

- **WHEN** my station is the last one of round 3 in a round-robin net and OE0QXA is first in the order
- **THEN** My Turn says "Übergabe an: OE0QXA. Damit beginnt Runde 4." ("Hand over to: OE0QXA. That starts round 4.")

#### Scenario: Central control, I am not the net control

- **WHEN** everyone has spoken in round 3 of a central-control net with the net control OE0QXN
- **THEN** My Turn says "Alle waren dran: die Rundenleitung (OE0QXN) beginnt die nächste Runde" ("Everyone has spoken: net control (OE0QXN) starts the next round") and shows no hand-over button

### Requirement: No operator comments in My Turn

The round notes of My Turn SHALL NOT show an operator comment, and SHALL have no group without a station ("?"). (Issue #351.)

Tests: `tests/netlog-ops.test.mjs` ("My Turn and mentions: an operator comment is no station's note (no "?" group)").

#### Scenario: A comment in the round

- **WHEN** round 4 has a note of OE0QXA and the comment "Relais ausgefallen"
- **THEN** the round notes show the group OE0QXA only, and no group "?"
