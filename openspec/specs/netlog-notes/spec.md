# netlog-notes Specification

## Purpose

The notes of Netlog. In Live Notes ("Live-Notizen") the operator writes one item for each observation about the selected station. The Continuous Log ("Fortlaufendes Log") shows the same notes of all stations in recorded order. A note can carry an on-air response (a reminder to answer on air, with an optional prepared reply) and a separate after-net task. The operator writes notes while listening to the net, often with one hand. So a note must save with one key, never move after a correction, and never get lost through a switch, a collapse or a reload.

The notes are one set of records. Live Notes, the Continuous Log, My Turn and the search show these records and never keep copies. The operator can move a note to another station or round. The operator can also jump from a link to the source of a note and come back with Back.

Scope: Netlog. My Turn and its queue of open responses are in [netlog-my-turn](../netlog-my-turn/spec.md). The key table, the navigation and editing modes, the configurable editing commands and the row focus are in [netlog-keyboard](../netlog-keyboard/spec.md). Rounds, speaking turns (contributions), the Next button, Close the net and the status lines are in [netlog-rounds](../netlog-rounds/spec.md) and [netlog-roster](../netlog-roster/spec.md). The search is in [netlog-search](../netlog-search/spec.md). The PDF of the Continuous Log and the notes CSV are in [netlog-export](../netlog-export/spec.md). The save chip, failed writes, undo and redo are in [netlog-saving](../netlog-saving/spec.md). Open follow-ups of earlier sessions, the station history and the permanent erasure are in [netlog-stations](../netlog-stations/spec.md). Times follow [date-time-format](../date-time-format/spec.md), and soft deletes follow [local-storage-recovery](../local-storage-recovery/spec.md).

Open, not a rule of this spec: issue #68 asks that the number of open rounds is configurable. The tool reads a stored preference but has no control for it. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Round sections of a station

Live Notes SHALL show the notes of the selected station in one section for each round, the newest round first. The heading SHALL give the round, current or previous, the topic, and the number of notes and of open on-air responses of this station. It SHALL give them also when closed. A click on the heading SHALL open or close the section (`aria-expanded`). (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("notes: Enter saves and goes on, …"); `tests/netlog-model.test.mjs` ("My Turn queue: …").

#### Scenario: Counts of a closed round

- **WHEN** OE0QXB has two notes in round 1, one with an open on-air response, and round 1 is closed
- **THEN** the heading says "Runde 1" and "2 Notizen · 1 offen" ("Round 1", "2 notes · 1 open")

#### Scenario: Order of the sections

- **WHEN** the session is in round 4 and the operator opens OE0QXB
- **THEN** the sections are round 4 ("Round 4 · current"), 3 ("Round 3 · previous"), 2 and 1, in this order

### Requirement: Rounds open by default

Until the operator opens or closes a section, the newest rounds up to the current one SHALL be open and the others closed. The number of open rounds SHALL be 2, or a whole number from 0 to 99 in the stored preference `oe1ebg-netlog-expanded`. The tool SHALL ignore other values. The tool has no control that sets the preference. (Issue #68.)

Tests: no test.

#### Scenario: Default

- **WHEN** the session is in round 4 and the preference is not set
- **THEN** rounds 4 and 3 are open, and rounds 2 and 1 are closed

#### Scenario: Preference 3

- **WHEN** `oe1ebg-netlog-expanded` holds "3" and the session is in round 4
- **THEN** rounds 4, 3 and 2 are open, and round 1 is closed

#### Scenario: A value that is not valid

- **WHEN** `oe1ebg-netlog-expanded` holds "abc" and the session is in round 4
- **THEN** rounds 4 and 3 are open

### Requirement: The composer

The new-note field SHALL be at the end of the current round of the selected station, and only there. Under it SHALL be a button to save, a button to save as a question and the Next button. The hints for a line break and for Esc SHALL also be under it. Each button SHALL show its keys. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: the Tab order of Live Notes, …").

#### Scenario: Texts of the composer

- **WHEN** the operator opens OE0QXB
- **THEN** the field has the label "Neue Notiz für OE0QXB" ("New note for OE0QXB"), and the buttons say "Speichern" ("Save") with ↵ and "Als Frage speichern" ("Save as question") with Ctrl or ⌘, ⇧ and ↵, and the hints say "⇧ ↵ neue Zeile · Esc Feld verlassen" ("new line", "leave the field")

### Requirement: Enter saves a new note

In the composer, Enter SHALL save the text as a new note of the station of the composer. The field SHALL become empty at once and keep the focus, so the next note can be typed during the save. The tool SHALL remove spaces at the end. An Enter in an empty field, or a field with only spaces, SHALL save nothing. If the save fails, the text SHALL come back into the empty field. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("notes: Enter saves and goes on, …"). A failed save: see netlog-saving.

#### Scenario: Two notes in a row

- **WHEN** the operator types "Antenna changed.", presses Enter, types "Interference remains." and presses Enter
- **THEN** OE0QXB has the two notes in this order, and the empty field has the focus

#### Scenario: Empty Enter

- **WHEN** the field is empty and the operator presses Enter
- **THEN** no note is saved

### Requirement: An Enter that ends a composition saves nothing

An Enter that ends an IME composition SHALL NOT save a note and SHALL NOT run a command. (Issue #68; WCAG 2.2 SC 2.1.4.)

Tests: `tests/e2e/netlog.spec.mjs` ("notes: Enter saves and goes on, empty and IME Enter save nothing; …").

#### Scenario: Composition

- **WHEN** the operator confirms an IME composition with Enter in the new-note field
- **THEN** no note is saved and the text stays in the field

### Requirement: Other keys in the composer

In the composer, Shift+Enter SHALL insert a line break. Ctrl+Enter or ⌘+Enter SHALL save the note and then hand over to the next station like the Next button. With an empty field it SHALL only hand over. Ctrl+Shift+Enter or ⌘+Shift+Enter SHALL save the note flagged for an on-air response and SHALL keep the station. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("Ctrl+Enter in the new-note field saves the note and hands over …"). Ctrl+Enter in an empty field: no test.

#### Scenario: Question, then hand over

- **WHEN** the operator types two lines with Shift+Enter between them, presses Ctrl+Shift+Enter, types "Over to you." and presses Ctrl+Enter
- **THEN** OE0QXB has a flagged note with two lines and a second note, and the next station is on air and selected

### Requirement: A retried save stores one note

Each new note SHALL get its id before the save. A save that runs again with the same id SHALL return the stored note and SHALL NOT store a second one. The save SHALL remove the draft of the composer in the same transaction. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("a retried note save with the same id does not double it; it removes its draft").

#### Scenario: Retry after a lost answer

- **WHEN** a note was stored but the page did not get the answer, and the same save runs again
- **THEN** the session has one note with this text, and no draft of the composer

### Requirement: Where a new note goes

A new note SHALL go into the current round, with the time of the save as an exact time. It SHALL belong to the latest speaking turn of its station in that round, or to no turn when there is none. A note SHALL NOT start a round. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("rounds start only explicitly; notes go into the current one, …", "contributions are optional, …").

#### Scenario: Note without a recorded turn

- **WHEN** OE0QXA has no speaking turn in round 1 and the operator saves a note for it
- **THEN** the note is in round 1, belongs to no turn, and the session still has one round

### Requirement: Recorded order of notes

Notes and speaking turns of a session SHALL share one sequence number. The next number SHALL be one above the highest, deleted records included. Live Notes and the Continuous Log SHALL show notes in this order. An edit, a move or a change of a display order SHALL NOT change the number. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("one sequence for notes and contributions, …"); `tests/e2e/netlog.spec.mjs` ("notes: Enter saves and goes on, …").

#### Scenario: A deleted note keeps its number

- **WHEN** the notes have the numbers 3 and 7, number 7 is deleted, and the highest speaking turn is 5
- **THEN** the next note gets number 8

#### Scenario: Through a switch, a collapse and a reload

- **WHEN** the operator corrects the first of three notes, opens another station, comes back, closes and opens the round, and reloads
- **THEN** the three notes are in the same order each time

### Requirement: Opening a station keeps navigation mode

Opening a station from the roster SHALL keep the focus on its roster row, in navigation mode. The key `i` or a click SHALL put the focus into the new-note field. The key `n` SHALL open the selected station from any view of the session and put the focus into the field. (Issue #68; WCAG 2.2 SC 2.1.4.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: i (insert)", "keyboard: n (newNote)").

#### Scenario: n from the log

- **WHEN** the Continuous Log is shown, OE0QXB is selected, and the operator presses `n`
- **THEN** Live Notes of OE0QXB opens and the new-note field has the focus

### Requirement: Typing a note puts its station on air

The first character that is not a space in the new-note field SHALL record one speaking turn of its station, also in free-form. It SHALL tell a screen reader "{call} auf Sendung" ("{call} on air"). This excludes my own station, the station on air, a station that is not active or unconfirmed, and a text that starts with "!" (#351). (Issues #68, #91.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Ctrl+Enter outside a text field hands over, …", "free-form: …", ""!" in the new-note field …").

#### Scenario: Note for a station that is not on air

- **WHEN** OE0QXA is on air and the operator types a note for OE0QXB
- **THEN** OE0QXB is on air with one recorded turn

#### Scenario: A comment does not put the station on air

- **WHEN** nobody is on air and the operator types "!Relais" in the new-note field of OE0QXB
- **THEN** nobody is on air and no turn is recorded

### Requirement: No new note for a skipped station

When the selected station is paused, monitoring or checked out, the new-note field and its two save buttons SHALL be disabled. The field SHALL then say how to make the station active again. (Issue #68.)

Tests: no test.

#### Scenario: A paused station

- **WHEN** OE0QXB is paused and the operator opens it
- **THEN** the field is disabled and says "OE0QXB nimmt nicht teil: a drücken (oder „Wieder aktiv“), um Notizen zu aktivieren" ("OE0QXB is not taking part: press a (or "Active again") to enable notes"), and after `a` it is enabled

### Requirement: Editing a saved note in place

A saved note SHALL be edited in its own field. There Shift+Enter SHALL insert a line break, and Enter or leaving the field SHALL save. The note SHALL keep its place, sequence number, time and creation time. After Enter the focus SHALL go to the new-note field in Live Notes, and to the note row in the Continuous Log. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("rounds start only explicitly; …"); `tests/e2e/netlog.spec.mjs` ("notes: Enter saves …", "Continuous Log: the same notes, …").

#### Scenario: Correction of the first note

- **WHEN** OE0QXB has three notes and the operator adds " (corrected)" to the first one and presses Enter
- **THEN** the first note has the new text, it is still the first, its time did not change, and the new-note field has the focus

### Requirement: An emptied note is not saved

When the operator empties a saved note and presses Enter or leaves the field, the tool SHALL NOT save the empty text. The stored text SHALL come back and the draft of the field SHALL be removed. After Enter the tool SHALL say why. (Issue #68.)

Tests: no test.

#### Scenario: Text deleted by accident

- **WHEN** the operator deletes all text of a note and presses Enter
- **THEN** the note keeps its stored text, and the tool says "Netlog speichert keine leere Notiz. Der gespeicherte Text bleibt (× löscht die Notiz)." ("Netlog does not save an empty note. The saved text stays (× deletes the note).")

### Requirement: Deleting a note

"×" ("Diese Notiz löschen" / "Delete this note") SHALL mark the note as deleted (soft delete), as one undo step, and the focus SHALL go to the next row, else to the new-note field. The Continuous Log SHALL list the deleted notes of the session with a button to restore each. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("deleting a note takes its response out of the queue; restoring brings it back"). The buttons: no test.

#### Scenario: Delete and restore

- **WHEN** the operator deletes "Antenna changed." and then clicks "Wiederherstellen" ("Restore") under "Gelöschte Notizen (1)" ("Deleted notes (1)")
- **THEN** the tool first says "Notiz gelöscht (Rückgängig stellt sie wieder her)" ("Note deleted (undo restores it)"), and then the note is back at its old place

### Requirement: Drafts of every editor

Unfinished text SHALL be a draft for each editor: the new note of each station, each saved note, each reply and the new talking point. It SHALL be stored shortly after typing stops and before a navigation, an update or a reload. After a switch, collapse or reload the editor SHALL show it again with its caret. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("drafts: unfinished text comes back …", "search: …"); `tests/netlog-ops.test.mjs` ("drafts: kept with selection, …").

#### Scenario: Draft through a switch and a reload

- **WHEN** the operator types "Half typed thought" for OE0QXB, opens OE0QXC, types "Other station", and reloads the page
- **THEN** OE0QXB shows "Half typed thought", and OE0QXC shows "Other station" with the caret at its end

#### Scenario: Draft of a saved note

- **WHEN** a saved note has unsaved changes
- **THEN** it shows "Entwurf, noch nicht gespeichert" ("draft, not saved yet")

### Requirement: Syntax of a mention

In a note, `@` and a callsign SHALL be a mention, for example `@OE0QXB` or `@oe0qxb/p`. It SHALL contain a letter and a digit. It SHALL NOT start directly after a letter, a digit, `_`, `@`, `.` or `/`. A callsign without `@` SHALL NOT be a mention. (Issue #208.)

Tests: `tests/netlog-model.test.mjs` ("mentions: only @ and a callsign, as typed, the runs cover the text").

#### Scenario: Text with mentions

- **WHEN** a note says "ask @oe0qxb, then (@OE0QXC). mail a@oe0qxb.at, @everyone, OE0QXB"
- **THEN** `@oe0qxb` and `@OE0QXC` are mentions, and the address, `@everyone` and the plain callsign are text

### Requirement: Station of a mention

A mention SHALL stand for the checked-in station with the same base callsign: the exact spelling first, else the first in roster order. A removed station or an unresolved callsign SHALL NOT be a target. The tool SHALL look up the station each time it shows the note. A mention without a target SHALL be plain text. (Issue #208.)

Tests: `tests/netlog-model.test.mjs` ("mentions: the station is found by its base callsign, …"); `tests/e2e/netlog.spec.mjs` ("@CALLSIGN mentions: a bold pill …").

#### Scenario: Portable suffix

- **WHEN** OE0QXB is checked in and a note says "@OE0QXB/P"
- **THEN** the mention opens OE0QXB

#### Scenario: Station not there yet

- **WHEN** a note mentions `@OE0QXC` and OE0QXC is not checked in
- **THEN** `@OE0QXC` is plain text, and it becomes a link after OE0QXC checks in

### Requirement: A mention is a link

In Live Notes and the Continuous Log, a mention with a target SHALL be a bold pill button. A click or Enter SHALL open the notes of that station, or My Turn for my own station, and Back SHALL return. While the field of the note has the focus, it SHALL show the plain text for editing. (Issue #208; WCAG 2.2 SC 2.1.1, 4.1.2.)

Tests: `tests/e2e/netlog.spec.mjs` ("@CALLSIGN mentions: a bold pill …", "@CALLSIGN mentions: Tab after an edit …", "@CALLSIGN mentions: axe-core …").

#### Scenario: Open by keyboard

- **WHEN** the operator tabs from the note of OE0QXA to `@oe0qxb` and presses Enter, then presses `b`
- **THEN** the button had the name "@oe0qxb: Notizen von OE0QXB öffnen" ("@oe0qxb: open the notes of OE0QXB"), the notes of OE0QXB opened, and `b` returned to OE0QXA

### Requirement: A mention during the turn of its station

While the mentioned station is on air and is not my own, its mentions SHALL show "●" in red with a thicker border. They SHALL add "spricht gerade" ("speaking now") to their name. Its Live Notes SHALL list the notes of other stations that mention it, in recorded order, with UTC time, round and a link that opens the note. (Issue #208; WCAG 2.2 SC 1.4.1.)

Tests: `tests/e2e/netlog.spec.mjs` ("@CALLSIGN mentions: a bold pill …"); `tests/netlog-model.test.mjs` ("mentions: notes of other stations …").

#### Scenario: OE0QXB on air

- **WHEN** a note of OE0QXA mentions `@oe0qxb` and OE0QXB goes on air
- **THEN** Live Notes of OE0QXB show "In anderen Notizen erwähnt" ("Mentioned in other notes") with that note, its UTC time (also when the header shows local time), "Round 1" and the link OE0QXA

#### Scenario: Turn ends

- **WHEN** OE0QXA is on air again
- **THEN** the mention has no "●" and the list is hidden

### Requirement: A mention stores nothing

The tool SHALL NOT store anything for a mention. The list of mentions SHALL refer to the notes and SHALL NOT copy them. The search, the exports and the PDF SHALL keep the text of a note as it was typed. (Issue #208.)

Tests: `tests/e2e/netlog.spec.mjs` ("@CALLSIGN mentions: a bold pill …"). Exports and PDF: no test.

#### Scenario: Reference, not a copy

- **WHEN** OE0QXB is on air and its Live Notes list one note of OE0QXA
- **THEN** the session still has two notes, and the listed note is the note of OE0QXA

### Requirement: Flag a note for an on-air response

The flag button of a note (`aria-pressed`), `r` on the focused note row, or Ctrl+Shift+Enter in its field (configurable) SHALL flag the note for an on-air response. The same controls SHALL unflag it. A flagged note SHALL show its state in text, not only by colour, and a field for the prepared reply. (Issue #68; WCAG 2.2 SC 1.4.1, 4.1.2.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: r (flag)", "Ctrl+Enter in the new-note field …"); `tests/netlog-ops.test.mjs` ("response flag: …").

#### Scenario: Flag with r

- **WHEN** the row of "Antenna changed." has the focus and the operator presses `r`
- **THEN** the button changes from "○ Antwort" to "↩ Antwort" ("○ response", "↩ response"), the note shows "↩ Antwort offen" ("↩ response open") and a bar on its left side, and the tool says "Für eine Antwort auf Sendung markiert" ("Flagged for an on-air response")

#### Scenario: Completed response

- **WHEN** the response of a note is completed
- **THEN** the note shows "✓ beantwortet" ("✓ responded")

### Requirement: Observation and prepared reply stay apart

Flagging SHALL NOT change the observation. The prepared reply SHALL be in its own field, with a check box to complete the response. An empty reply SHALL be valid. Enter or leaving the field SHALL save the reply. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response above the round 4 summary, …").

#### Scenario: Reply in Live Notes, shown in My Turn

- **WHEN** the operator types "Ask about common-mode current." into "Was ich sagen oder fragen möchte (optional)" ("What I want to say or ask (optional)") and presses Enter
- **THEN** the note text is unchanged, and My Turn shows the reply with the note

### Requirement: One response item for each note

Each note SHALL have at most one response item. Unflagging SHALL only take the item out of the queue, and the note and the reply SHALL stay. Flagging again SHALL use the same item with its reply, also after it was completed (it opens again). Flagging again SHALL put the item at the top of the My Turn order. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("response flag: one item per note, unflag keeps the note, reflag reuses the item and its reply").

#### Scenario: Unflag and flag again

- **WHEN** a flagged note with the reply "Ask about common-mode current." is unflagged and flagged again
- **THEN** the session has one response item for the note, open, with that reply

### Requirement: After-net task of a note

The task button of a note (`aria-pressed`) SHALL add or remove an after-net task. The task SHALL be separate from the response: completing one SHALL NOT complete the other, and a task SHALL NOT be in My Turn. A note with a task SHALL show its state in text and a check box to complete it. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("after-net task and response of one note are independent"); `tests/e2e/netlog.spec.mjs` ("My Turn: round 1 response …, tasks and other sessions out").

#### Scenario: Both on one note

- **WHEN** a note has an open response and a task from "☐ danach" ("☐ after net"), and the operator ticks "Aufgabe erledigt" ("after-net task done")
- **THEN** the note shows "☑ Aufgabe erledigt" ("☑ task done"), and the response is still open and in My Turn

### Requirement: List of after-net tasks in Net Control

Net Control SHALL list the after-net tasks of the session: the tasks of live notes and free tasks without a note. Each task SHALL have a check box. A form SHALL add a free task. The list SHALL say that the tasks do not appear in My Turn. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("open follow-ups from earlier sessions: …", "keyboard: the Tab order of …"). Adding a free task: no test.

#### Scenario: Free task

- **WHEN** the operator adds the task "Send the minutes" under "Aufgaben nach der Runde" ("After-net tasks")
- **THEN** it is in that list and not in My Turn, and the list says "Nacharbeiten für nach der Runde. Diese Aufgaben erscheinen nicht in „Ich bin dran“." ("Follow-ups for after the net. These tasks do not appear in My Turn.")

### Requirement: A deleted note leaves the queue

When a note is deleted, its response SHALL leave the My Turn queue and the open counts, and the item SHALL stay stored. Restoring the note SHALL bring the response back. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("deleting a note takes its response out of the queue; restoring brings it back").

#### Scenario: Delete a flagged note

- **WHEN** a note with an open response is deleted
- **THEN** My Turn does not show the response, and after the restore it shows it again

### Requirement: Continuous Log

The Continuous Log SHALL show all live notes of the session in recorded order, in one section for each round, the first round first. Each note SHALL have its time and a link to its station. Its notes SHALL be the same records as in Live Notes: edit, flag, task, move and delete SHALL work the same. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("Continuous Log: the same notes, in order; edits show in Live Notes; …").

#### Scenario: Three notes of two stations

- **WHEN** the operator saves "first" for OE0QXA, "second" for OE0QXB and "third" for OE0QXA
- **THEN** the log shows the three notes in this order with OE0QXA, OE0QXB, OE0QXA, and the section says "3 Notizen" ("3 notes")

#### Scenario: Edit in the log

- **WHEN** the operator corrects "second" in the log
- **THEN** Live Notes of OE0QXB show the corrected text

### Requirement: Open rounds of the Continuous Log

In the Continuous Log the current round SHALL be open, and the other rounds open or closed by the rule of Live Notes. Opening or closing a section of the log SHALL NOT change Live Notes. One button SHALL open all sections, and when all are open it SHALL close them. Its text SHALL say what a click does. Without rounds it SHALL be disabled. (Issue #68.)

Tests: no test.

#### Scenario: Expand all

- **WHEN** the session is in round 4 and the operator clicks "Alle Runden aufklappen" ("Expand all rounds")
- **THEN** the four sections are open and the button says "Alle Runden zuklappen" ("Collapse all rounds")

### Requirement: Lines among the notes of the log

The Continuous Log SHALL show the check-ins, status changes and net control changes of each round as timed lines among the notes. These lines SHALL have the station in front. The log SHALL also show the general line of Close the net. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: …; status lines in the log", "Close the net: …").

#### Scenario: A paused station and the end of the net

- **WHEN** OE0QXC is paused in round 1 and the operator then closes the net
- **THEN** the log has the line "OE0QXC: paused / away" with its time and the line "Runde beendet" ("net closed") with its time

### Requirement: Select notes in the log

"Notizen auswählen" ("Select notes", `aria-pressed`) SHALL add a check box to each note of the log, show how many are selected, and show "Ausgewählte verschieben…" ("Move selected…"), disabled with no selection. The button SHALL then say "Auswahl beenden" ("Done selecting"). A note that is gone SHALL leave the selection. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("Continuous Log: …; bulk move and undo").

#### Scenario: Two notes selected

- **WHEN** the operator clicks "Select notes" and ticks two notes
- **THEN** the log says "2 Notizen ausgewählt" ("2 notes selected") and "Move selected…" is enabled

### Requirement: The move dialog

"Verschieben…" ("Move…") on a note, or "Move selected…", SHALL open a dialog with a station and a round. When the notes have different stations or rounds, the first option SHALL keep each one's own. Closing the dialog SHALL return the focus to where it was. (Issue #68; WCAG 2.2 SC 2.1.1.)

Tests: `tests/e2e/netlog.spec.mjs` ("Continuous Log: …; bulk move and undo").

#### Scenario: Notes of two stations

- **WHEN** the operator moves a note of OE0QXA and a note of OE0QXB
- **THEN** "Notizen verschieben" ("Move notes") opens, and "Zur Station" ("To station") first offers "(jede behält ihre Station)" ("(each keeps its station)")

### Requirement: Moving notes keeps them whole

Moved notes SHALL keep their ids, times and sequence numbers, and their responses and tasks SHALL follow them. A note SHALL keep its speaking turn only when the turn has the new station and round. Counts and summaries SHALL follow at once. The move SHALL be one undo step, and the tool SHALL say how many notes moved. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("moving notes keeps ids, times, order and responses; …"); `tests/e2e/netlog.spec.mjs` ("Continuous Log: …; bulk move and undo").

#### Scenario: Bulk move and undo

- **WHEN** the operator moves "first" and "third" of OE0QXA to OE0QXC and then clicks undo
- **THEN** the log first shows OE0QXC, OE0QXB, OE0QXC with the texts in the same order, and after undo OE0QXA, OE0QXB, OE0QXA

#### Scenario: A flagged note moves

- **WHEN** a note with an open response moves from OE0QXA to OE0QXB
- **THEN** the open count of the round moves from OE0QXA to OE0QXB, and the response is still open

### Requirement: Jump to the source of a note

In My Turn, the Continuous Log, the mention list, the station history and the search, a station or note link SHALL first keep the place of origin. It SHALL then open Live Notes of the station. It SHALL open the round of the note, put the focus on the note and highlight it for a short time. A jump SHALL NOT complete, flag or change anything. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: Enter opens the source, …", "Continuous Log: …", "search: history and collapsed rounds, …").

#### Scenario: Source in a closed round

- **WHEN** the operator opens from My Turn the response of a note of OE0QXB in the closed round 1
- **THEN** Live Notes of OE0QXB show round 1 open, and the row of that note has the focus

### Requirement: Back

`b` or a Back button SHALL return to the place of the last jump: session, view, selected station, open rounds, scroll position and focused control with its selection. Typed text SHALL be kept first. Edits made since SHALL stay. When the focused item is gone, the focus SHALL go to the nearest row of its list, else to the heading. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: Enter opens the source, b comes back …", "search: …, b returns with the draft", "Back returns the focus …").

#### Scenario: Back to another session

- **WHEN** the operator opens a search result of an earlier session and presses `b` twice
- **THEN** the first `b` opens the session of origin with OE0QXB, and the second `b` shows the composer with its draft

#### Scenario: Back to a button

- **WHEN** the delete button of a note has the focus, and the operator presses `m` and then `b`
- **THEN** Live Notes is shown and the same delete button has the focus

### Requirement: Operator comment on the net

An operator comment SHALL be a line for the net itself, for example "Relais ausgefallen" (repeater is down). It SHALL be stored with the notes of the session, in the current round. It SHALL have no station, no speaking turn, no response, no task and no category. A backup SHALL keep it unchanged, and the backup format SHALL NOT change. (Issue #351.)

Tests: `tests/netlog-ops.test.mjs` ("an operator comment: no station, …"); `tests/netlog-backup.test.mjs` ("operator comments (issue #351): …").

#### Scenario: A comment while a station is on air

- **WHEN** OE0QXA is on air and the operator saves the comment "Relais ausgefallen"
- **THEN** the comment has no station and no speaking turn, and OE0QXA has no new turn and no new note

#### Scenario: Backup and restore

- **WHEN** a session with a comment is backed up and restored as a copy
- **THEN** the copy has the comment with its text, still without a station

### Requirement: A comment is never a station, a turn or a note

My Turn, the mentions and notes of a station, the series card, the statistics and the stations CSV SHALL NOT count or show operator comments. The backup chip SHALL count changed comments, because a backup saves them. (Issue #351.)

Tests: `tests/netlog-stats.test.mjs`, `tests/netlog-history.test.mjs`, `tests/netlog-export.test.mjs`, `tests/netlog-ops.test.mjs` (each "… operator comment …").

#### Scenario: Statistics

- **WHEN** OE0QXA has one note and the round has two comments
- **THEN** the statistics count one note for OE0QXA, one note for the round and one note in total

### Requirement: "!" in the new-note field

In the new-note field of a station, a text that starts with "!" (after spaces) SHALL be an operator comment. While the "!" is there, a status line under the field SHALL say "Operator-Kommentar zur Runde, keine Notiz für {call}" ("Operator comment on the net, not a note for {call}"), and "Als Frage speichern" ("Save as question") SHALL be disabled. (Issue #351; WCAG 2.2 SC 4.1.3.)

Tests: `tests/e2e/netlog.spec.mjs` (""!" in the new-note field of a station: …").

#### Scenario: A comment typed for OE0QXB

- **WHEN** the station OE0QXB is open and the operator types "!Relais"
- **THEN** the line says "Operator-Kommentar zur Runde, keine Notiz für OE0QXB", "Als Frage speichern" is disabled, and OE0QXB is not on air

### Requirement: Saving a comment from the new-note field

Enter SHALL save the text after the "!" as a comment, not as a note of the station. The "!" SHALL NOT be stored. An empty comment SHALL NOT be saved. Without the "!" the text SHALL be a note again. A "!" added to a saved note SHALL change nothing. The text SHALL be a draft until it is saved. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` (""!" in the new-note field of a station: …").

#### Scenario: The "!" removed

- **WHEN** the operator removes the "!" of "!Relais"
- **THEN** the line is empty, "Als Frage speichern" is enabled, OE0QXB is on air, and Enter saves the note "Relais" of OE0QXB

#### Scenario: Saved after a reload

- **WHEN** the field has "! Relais ausgefallen", the page reloads and the operator presses Enter
- **THEN** the field shows the text and the line again after the reload, and Enter saves the comment "Relais ausgefallen" and no note

### Requirement: A comment in the Continuous Log

The Continuous Log SHALL show a comment at its time with the text mark "Kommentar" ("Comment") in place of the station (WCAG 2.2 SC 1.4.1). It SHALL be named "Operator-Kommentar, Runde {n}" ("Operator comment, round {n}") and SHALL have no response and task buttons. Edit, delete, restore, undo and select SHALL work as for a note. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …", "… the search …"); `tests/netlog-ops.test.mjs` ("… edited, …").

#### Scenario: Delete and restore a comment

- **WHEN** the operator deletes the comment "Relais ausgefallen" in the log
- **THEN** the deleted list shows "Kommentar: Relais ausgefallen", and "Wiederherstellen" ("Restore") brings it back to its place

### Requirement: Counts of the Continuous Log

The head of a round in the Continuous Log, the bar of its PDF and the deleted list SHALL count notes and comments apart. An example is "2 Notizen · 3 Kommentare" ("2 notes · 3 comments"). Without comments they SHALL show the notes only, as before. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …", ""!" in the new-note field …", "operator comment: the search finds it …"); `tests/netlog-netpdf.test.mjs` ("logPdf: …").

#### Scenario: A note and a comment

- **WHEN** round 1 has one note of OE0QXB and the comment "Relais ausgefallen"
- **THEN** the head of round 1 says "1 Notiz · 1 Kommentar" ("1 note · 1 comment")

#### Scenario: A deleted comment

- **WHEN** the only comment of the session is deleted
- **THEN** the deleted list says "Gelöscht: 0 Notizen · 1 Kommentar" ("Deleted: 0 notes · 1 comment")

### Requirement: Moving a comment

A comment SHALL move to another round only, never get a station, and a note SHALL NOT lose its station. For comments only, the move dialog SHALL show the round only. With comments selected it SHALL say "Operator-Kommentare gehören zu keiner Station: sie wechseln nur die Runde." ("Operator comments have no station: they move to the round only."). (Issue #351.)

Tests: `tests/netlog-ops.test.mjs` ("moving: a comment …"); `tests/e2e/netlog.spec.mjs` ("operator comment: the search finds it …").

#### Scenario: One comment

- **WHEN** the operator moves the comment "Relais ausgefallen"
- **THEN** the dialog shows "Kommentar: Relais ausgefallen" ("Comment: Relais ausgefallen"), no "Zur Station", and "Zur Runde" ("To round") has the focus

#### Scenario: A comment and a note move together

- **WHEN** the operator moves a comment and a note of OE0QXA to OE0QXB in round 2
- **THEN** both are in round 2, the note is of OE0QXB, and the comment still has no station

### Requirement: Jump to a comment

A link to a comment (a search result, a My Turn item) SHALL open the Continuous Log with the round of the comment expanded. It SHALL focus and highlight the row of the comment. It SHALL NOT change anything. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment: the search finds it …").

#### Scenario: Source of a comment

- **WHEN** the operator opens a search result of the comment "Relais ausgefallen"
- **THEN** the Continuous Log opens, and the row of the comment has the focus
