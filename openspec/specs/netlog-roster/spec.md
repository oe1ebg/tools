# netlog-roster Specification

## Purpose

This capability covers the participant list of a Netlog session and what the operator does with it. It covers the status of each station, its presence over time and the order of the list. It also covers the head and the details of the selected station, and the own station. It also covers the station list of Net Control, "Close the net", and the card "Roster and presence over time". During a live net the operator must see at a glance who is in, who is away and who is out. The operator must change this with one action, also by error and back.

Scope: Netlog. Check-in, partial callsigns, identity correction and merge, profiles, removal and lookup links are in [netlog-stations](../netlog-stations/spec.md). The speaking order, the round panel, net control and the status lines are in [netlog-rounds](../netlog-rounds/spec.md). The keys (`j`/`k`, `a`, `p`, `l`) are in [netlog-keyboard](../netlog-keyboard/spec.md). The column layout and narrow screens are in [netlog-app](../netlog-app/spec.md). Undo is in [netlog-saving](../netlog-saving/spec.md). The roster PDF is in [netlog-export](../netlog-export/spec.md). Times follow [date-time-format](../date-time-format/spec.md). Touch sizes and reflow follow [accessible-ui](../accessible-ui/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: The participant list

A session SHALL show its stations in one list: the net control first, then the roster order. Each row SHALL be one button that opens the station. The row SHALL have the callsign, the name and the marks "NCS", "ich" / "me", "● spricht" / "● ON AIR", "↩ n" (open responses) and "?" (unresolved). Its heading SHALL be the name of the session and "{n} Stationen · {active} aktiv". (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …", "roster: the badges of a paused …").

#### Scenario: The net control is first

- **WHEN** OE0QXA, OE0QXB and OE0QXC are checked in and the operator makes OE0QXC net control
- **THEN** the list shows OE0QXC, OE0QXA, OE0QXB, and the row of OE0QXC has the mark "NCS"

#### Scenario: Open responses on a row

- **WHEN** a note of OE0QXB has an open on-air response
- **THEN** the row of OE0QXB shows "↩ 1"

### Requirement: Statuses and the flag of a station

A station SHALL have one of the five statuses in the scenario, and a check-in SHALL set "active". The only flag SHALL be "Empfangsprobleme" / "reception problems" (📶). The flags speak, short and priority of older records SHALL stay stored and SHALL NOT be shown or set. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("flags from earlier versions …"); `tests/e2e/netlog.spec.mjs` ("Net Control: check stations out and in, …").

#### Scenario: A record of an older version

- **WHEN** a station has the stored flags speak and priority, and the operator sets "reception problems"
- **THEN** the record keeps speak and priority, and the page shows only "reception problems"

#### Scenario: A new station

- **WHEN** the operator checks in OE0QXA
- **THEN** its status is "active" and "reception problems" is off

#### Scenario: The names of the statuses

- **WHEN** the operator opens the status select of a station
- **THEN** it has "aktiv (angemeldet)" / "active (checked in)", "Pause / kurz weg" / "paused / away", "im Hintergrund" / "monitoring (listening only)", "unbestätigt" / "unconfirmed" and "abgemeldet" / "checked out"

### Requirement: Status is not shown by colour alone

Both lists SHALL show a paused, monitoring or checked-out station with a symbol in front of the callsign (⏸, 🎧, ✕), in italics, dim and hatched. A checked-out callsign SHALL be struck through. An unconfirmed station SHALL have an empty ring. The name of the status SHALL be in the text for a screen reader. (WCAG 2.2 SC 1.4.1; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("status looks the same in both lists; …").

#### Scenario: Monitoring and checked out

- **WHEN** OE0QXB is checked out and OE0QXC is set to "monitoring"
- **THEN** in the participant list and in Net Control, OE0QXB is struck through, and 🎧 stands in front of OE0QXC

### Requirement: Presence intervals

A check-in SHALL open a presence interval, and "checked out" SHALL close it. A change from "checked out" to another status SHALL open a new interval (a reentry). Other changes SHALL keep the interval open. A check-in SHALL record the current round. Each change SHALL be an event with its time. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("status changes: checkout closes …"); `tests/e2e/netlog.spec.mjs` ("presence: late check-in, …", "keyboard only: check in, …").

#### Scenario: Reentry

- **WHEN** OE0QXB checks in at 19:00 UTC, is checked out at 19:10 UTC and becomes active at 19:20 UTC
- **THEN** OE0QXB has two intervals: 19:00 to 19:10 and 19:20 to now

#### Scenario: Pause

- **WHEN** OE0QXB is set to "paused / away" and back to "active"
- **THEN** OE0QXB still has one open interval

### Requirement: A quick second status change replaces the first

When a station gets a new status less than 10 seconds after its last status event, Netlog SHALL replace that event. A-B-A SHALL leave no event, and A-B-C SHALL leave one event A-C. The replaced event SHALL stay as a revision, and undo SHALL bring it back. A change to or from "checked out" SHALL always be recorded. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("status: a change repeated within seconds …", "status: not merged when older than 10 s …").

#### Scenario: A slip of the finger

- **WHEN** the operator sets OE0QXA to "paused" and then "monitoring" within 10 seconds
- **THEN** the log has one event, "active" to "monitoring", and undo gives "paused" with its event

#### Scenario: Checked out and back

- **WHEN** the operator checks OE0QXA out and in again within 10 seconds
- **THEN** both events are recorded and OE0QXA has two intervals

### Requirement: Return for a skipped station

In both lists, a row of a paused, monitoring or checked-out station SHALL have the button "Retour" / "Return", named "Retour: CALL" / "Return: CALL". It SHALL make the station active. The head of the station SHALL have one button "Pause", or "Wieder aktiv" / "Active again" when the station is not active. It SHALL also have a select with all statuses. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("roster: the badges of a paused …", "keyboard: a (stActive)"). The click on "Return": no test.

#### Scenario: A paused station comes back

- **WHEN** OE0QXB is paused and the operator clicks "Return" in its row
- **THEN** OE0QXB is active, and the button is not shown

### Requirement: Up and down in the list

"↑ Nach oben" / "↑ Up" and "↓ Nach unten" / "↓ Down" under the list, and ↑ ↓ in Net Control, SHALL move a station one place in the roster order. The net control SHALL NOT move, and no station SHALL move above it. A move SHALL change only the roster order, and SHALL NOT start a round. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("roster and planned order …"); `tests/e2e/netlog.spec.mjs` ("presence: late check-in, …", "running a round: NCS first, …").

#### Scenario: Move up

- **WHEN** the list is OE0QXA, OE0QXB and the operator selects OE0QXB and clicks "↑ Up"
- **THEN** the list is OE0QXB, OE0QXA
- **AND** the planned order, the turns, the notes, their times and the round are the same

#### Scenario: Below the net control

- **WHEN** OE0QXN is net control and OE0QXA is second
- **THEN** "Move OE0QXA up" is disabled

### Requirement: The head of the selected station

Live Notes SHALL show the selected station with its callsign, name and marks. The same line SHALL have the status button, the status select, "📶 reception problems" with `aria-pressed`, and "Zur Rundenleitung machen" / "Make net control". The line below SHALL show "aufgenommen HH:MM UTC" / "checked in HH:MM UTC", the base callsign when it is different, and a hint for an unresolved callsign. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("the station heading stays compact: …").

#### Scenario: A portable station

- **WHEN** the operator selects OE0QXB/P, checked in at 19:02 UTC
- **THEN** the line below the callsign shows "checked in 19:02 UTC · base call OE0QXB"

### Requirement: The edit panel of a station

✎ next to the callsign SHALL open one panel under the heading (`aria-expanded`) with the fields and the list in the scenario. A detail SHALL be saved when the field is left or with Enter. Esc SHALL save it and close. Esc in callsign or name SHALL close without a save. The panel SHALL close when another station is selected. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard only: check in, …", "check-in and correction: typing replaces …"). Closing on another selection: no test.

#### Scenario: The content of the panel

- **WHEN** the operator clicks ✎ of OE0QXB, which was checked out at 19:10 UTC and is back since 19:20 UTC
- **THEN** the panel has callsign, name, QTH, locator, RST, member number, EchoLink and the presence "19:00–19:10 UTC" and "19:20–jetzt UTC" ("now")

#### Scenario: A detail survives a reload

- **WHEN** the operator types "jk" as the QTH of OE0QXB, presses Enter and reloads
- **THEN** the QTH of OE0QXB is "jk"

#### Scenario: Another station

- **WHEN** the panel of OE0QXA is open and the operator selects OE0QXB
- **THEN** the panel is closed

### Requirement: My own station

The station with the base callsign of the own callsign SHALL have the mark "ich" / "me" in both lists and the round panel. To select it (click, Enter, `j`/`k`, "Next") SHALL show My Turn. "+ Mich aufnehmen (CALL)" / "+ Check me in (CALL)" in Net Control SHALL check it in. It SHALL be shown only while the own callsign is set and not checked in. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("my own station shows My Turn …", "my own callsign: changed in Net Control, …").

#### Scenario: Select myself

- **WHEN** the own callsign is OE0QXA and the operator selects OE0QXA in the list
- **THEN** My Turn opens

#### Scenario: Check me in

- **WHEN** the own callsign is OE0QXA and OE0QXA is not checked in
- **THEN** Net Control shows "+ Check me in (OE0QXA)", and a click adds OE0QXA with the mark "me"

### Requirement: The station list of Net Control

Net Control SHALL list the stations in the order of the participant list, each row with the controls in the scenario. The status select SHALL change the status as the head of the station does. "☆ ich" / "☆ me" SHALL be disabled for an unresolved callsign. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("Net Control: check stations out and in, …", "status looks the same in both lists; …").

#### Scenario: A row

- **WHEN** OE0QXB is paused
- **THEN** its row has ⏸, the button "OE0QXB" with the name that opens the station, and the marks "NCS" and "me" when they apply
- **AND** its row has the select "Status von OE0QXB" / "Status of OE0QXB", "Return", "☆ me" and "☆ NCS" with `aria-pressed`, and ↑ ↓

#### Scenario: Check out from the list

- **WHEN** the operator selects "paused / away", "checked out" and then "active" in "Status of OE0QXB"
- **THEN** OE0QXB has two presence intervals and the status events paused, out, active

#### Scenario: Me from the list

- **WHEN** the operator clicks "This is me: OE0QXA"
- **THEN** the own callsign of the session is OE0QXA and its row shows "me"

### Requirement: The add line of Net Control

Under the station list, a line SHALL add a station with callsign, name, status, "ich" / "me" and "NCS". The fields SHALL be empty at once. If the save fails, the typed callsign and name SHALL come back when nothing new was typed. A name from the callsign list SHALL fill an empty name. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: the Tab order of Live Notes, Net Control …"). The add itself: no test.

#### Scenario: The net control opens the net

- **WHEN** the operator types OE0QXN, ticks "me" and "NCS" and clicks "+ Add participant"
- **THEN** OE0QXN is checked in, is net control and is marked "me"

### Requirement: Close the net

"Runde beenden" / "Close the net" in Net Control SHALL check out each station that is not checked out, each with its own status event and time. It SHALL add one line "Runde beendet" / "net closed" with the time to the Continuous Log. One undo SHALL take all of it back. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("Close the net: every station is checked out, …").

#### Scenario: Close and undo

- **WHEN** OE0QXA and OE0QXB are active and the operator clicks "Close the net"
- **THEN** both are checked out and the log has one line "net closed"
- **AND** Ctrl+Z makes both active and removes the line

### Requirement: Roster and presence over time

Net Control SHALL have a collapsed card "Teilnehmer und Anwesenheit im Verlauf" / "Roster and presence over time", made only while open, from the roster PDF data. It SHALL have the table and timeline in the scenarios. The time of a station still in SHALL end at the last "net closed", else at its last record. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("Net Control: the roster report is collapsed, …"); `tests/netlog-rosterdata.test.mjs` ("rosterData: span …", "rosterData: the timeline …").

#### Scenario: Open the card

- **WHEN** three stations are checked in and the operator opens the card
- **THEN** the table has three rows with callsign ("NCS", "me"), name, status, in, out, duration hh:mm and notes
- **AND** the timeline is an image with a text description
- **AND** the timeline has a row per station
- **AND** each row has a bar by status, a gap while out, a strip while net control and a tick per note
- **AND** the timeline has a legend of six entries

#### Scenario: Duration of a station still in

- **WHEN** the interval of OE0QXA starts at 18:00 UTC and has no end, and the line "net closed" has the time 19:00 UTC
- **THEN** its duration is 01:00 and its column "out" shows "-"

#### Scenario: No "net closed" line

- **WHEN** the interval of OE0QXA starts at 18:00 UTC and has no end, and there is no line "net closed"
- **AND** the last note of OE0QXA is at 18:30 UTC
- **THEN** its duration is 00:30

#### Scenario: A former net control

- **WHEN** OE0QXA was net control and gave it to OE0QXB
- **THEN** the row of OE0QXA has a grey "NCS" tag

### Requirement: The comment switch of the check-in forms

The check-in box and the add line of Net Control SHALL each have the switch "Check-in | Kommentar" ("Check-in | Comment"), with the state of each button (`aria-pressed`, WCAG 2.2 SC 4.1.2). "!" as the first character of the callsign SHALL change the form to a comment. It SHALL keep the text after "!" in the comment field and put the focus there. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …", "operator comment from the add line of Net Control; …").

#### Scenario: "!" in the check-in box

- **WHEN** the operator types "!Repeater" in the empty callsign of the check-in box
- **THEN** the form is a comment with the text "Repeater", "Kommentar" is pressed, and the focus is in the comment field

### Requirement: The switch never hides input

With other input (a name; in the add line also "me", "NCS", a status not active), the form SHALL stay and say "Für einen Kommentar erst diese Station eintragen oder die Felder leeren." ("For a comment, first add this station or clear the fields."). From a comment with text: "Erst den Kommentar speichern oder seinen Text löschen." ("First save the comment or delete its text."). (#351, SC 3.3.3.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box …", "… add line …").

#### Scenario: A name is typed

- **WHEN** the name field has "Jonas" and the operator types "!" in the callsign
- **THEN** the form stays a check-in, the name stays, and the line under the switch says "Für einen Kommentar erst diese Station eintragen oder die Felder leeren."

#### Scenario: NCS ticked, then "!"

- **WHEN** "NCS" is ticked in the add line and the operator types "!" in the callsign
- **THEN** the line stays a check-in and says the same

### Requirement: Backspace in an empty comment

Backspace in the empty comment field SHALL change the form back to the check-in and put the focus in the callsign. A change of form by the operator SHALL remove an earlier refusal. (Issue #351; WCAG 2.2 SC 3.3.1.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …").

#### Scenario: Backspace back

- **WHEN** the comment field is empty and the operator presses Backspace
- **THEN** the form is a check-in and the focus is in the callsign

### Requirement: Saving a comment from a check-in form

Enter or "Kommentar speichern" ("Save comment") SHALL save the comment in the current round. Then the form SHALL be a check-in with the focus in the callsign. An empty comment SHALL NOT be saved: "Ein leerer Kommentar wird nicht gespeichert: zuerst den Text eingeben." ("An empty comment is not saved: type the text first."). (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …").

#### Scenario: Save

- **WHEN** the comment field has "Repeater is down" and the operator presses Enter
- **THEN** the Continuous Log has the comment, no station is added, and the focus is in the callsign of the check-in

### Requirement: A comment draft of a check-in form

The text of a comment form SHALL be a draft until it is saved. When the session opens with such a draft, the form SHALL be a comment with the text. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the add line of Net Control; a draft of it comes back after a reload").

#### Scenario: Draft after a reload

- **WHEN** the add line of Net Control has the comment "Netz pausiert" and the page reloads
- **THEN** the add line is a comment with "Netz pausiert"
