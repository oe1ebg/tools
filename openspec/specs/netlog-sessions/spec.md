# netlog-sessions Specification

## Purpose

This capability covers the sessions and series of Netlog. A session is one net on one day. A series is a net that comes again, for example every Wednesday, with its usual repeater, frequency, mode and net control. The operator must be able to start logging at once, also when the net is already running. The operator must never lose or rewrite earlier sessions when a series changes later.

The screen "Sitzungen & Serien" ("Sessions & series") shows the series as cards with their sessions. The fields of the open session are in "Diese Sitzung" ("This session") in Net Control.

Scope: Netlog. The forms "+ Neue Sitzung" and "+ Neue Serie" open in place by [netlog-panels](../netlog-panels/spec.md). The buttons "Sichern (JSON)" and "Wiederherstellen…" of a series card and of a session row are in [netlog-backup](../netlog-backup/spec.md). The speaking order of a session and the usual net control that takes over at its check-in are in [netlog-rounds](../netlog-rounds/spec.md). The statistics of a series are in [netlog-statistics](../netlog-statistics/spec.md). The erasure of a session is in [netlog-stations](../netlog-stations/spec.md). Dates and times follow [date-time-format](../date-time-format/spec.md). A soft delete follows [local-storage-recovery](../local-storage-recovery/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: A session starts at once

"+ Neue Sitzung" ("+ New session") SHALL start a session without a series, a number, a name or earlier activity. The form SHALL need only a date (`YYYY-MM-DD`, UTC, today by default) and a starting round (1 by default). "Sitzung beginnen" ("Start session") SHALL open the new session in Live Notes. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("a session joined in round 4 …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Ad-hoc session

- **WHEN** the operator opens "+ New session", leaves the series at "(no series, ad hoc)" and selects "Start session"
- **THEN** the session opens in Live Notes in round 1, with today's date in UTC

### Requirement: Joining a net that is already running

A session SHALL be able to start in a given round. With "Einstieg in eine laufende Runde (Beginnzeit unbekannt)" ("Joining a net that is already running (start time unknown)") ticked, the start of the session and of its first round SHALL be unknown. Netlog SHALL NOT make earlier rounds. Else both starts are the time of the creation. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("a session joined in round 4 …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Join in round 4

- **WHEN** the operator types 4 in "Beginn bei Runde" ("Starting round"), ticks the box and starts the session
- **THEN** the session has one round, round 4, and it is the current round
- **AND** the start of the session is unknown, not the time of the click

### Requirement: The new-session form checks its fields

Before it makes a session, the form SHALL check the date, the starting round (a whole number from 1 to 999) and the number (empty, or 1 to 6 digits). On an error it SHALL show the text below the fields and SHALL make no session. (Issue #68.)

Tests: no test.

#### Scenario: Errors and their texts

- **WHEN** a field is wrong and the operator selects "Start session"
- **THEN** no session is made, and the form shows one of these texts:

| Field | German | English |
| --- | --- | --- |
| date | "Bitte das Datum als JJJJ-MM-TT eingeben." | "Please enter the date as YYYY-MM-DD." |
| starting round | "Die Anfangsrunde muss eine Zahl von 1 bis 999 sein." | "The starting round must be a number from 1 to 999." |
| number | "Die Nummer muss eine ganze Zahl sein (oder leer)." | "The number must be a whole number (or empty)." |

### Requirement: My callsign at the creation of a session

The form SHALL have the field "Mein Rufzeichen" ("My callsign"), filled with the own callsign used last on this device. The session SHALL keep it as typed, in upper case, with its base callsign for matching. The field SHALL suggest callsigns like the other callsign fields. A session SHALL also start without it. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("my own callsign: changed in Net Control …", "series and session fields: …").

#### Scenario: The next session

- **WHEN** the operator started a session with "oe0qxa/p" and opens "+ New session" again
- **THEN** "My callsign" shows "OE0QXA/P"
- **AND** the first session stored the callsign "OE0QXA/P" with the base "OE0QXA"

### Requirement: A series keeps the facts of a recurring net

"+ Neue Serie" ("+ New series") and "Bearbeiten" ("Edit") on a series card SHALL keep: name, description, usual schedule, repeater, frequency, mode, usual net control (only a suggestion), speaking order and "Sitzungsnummern" ("Session numbers": "Nummer vorschlagen" / "suggest the next number", or "keine Nummern" / "no numbers"). Only the name SHALL be necessary. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("series and session fields: …", "panels: a series card …").

#### Scenario: No name

- **WHEN** the operator saves the series form with an empty name
- **THEN** no series is saved, and the form says "Bitte einen Namen eingeben." ("Please enter a name.")

#### Scenario: Saved series

- **WHEN** the operator saves the series "Evening net"
- **THEN** a screen reader hears "Series "Evening net" saved", and its card shows the description, schedule, repeater, frequency and mode in one line, separated by " · "

### Requirement: The next session number is a suggestion

For a series with "suggest the next number", the form SHALL suggest one above the highest number of the live sessions of that series. For the first session it SHALL suggest 1. Missed dates and deleted sessions SHALL NOT count. The number SHALL stay editable, and an empty number SHALL give a session without a number. A series with "no numbers" SHALL suggest none. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("session numbers: …"); `tests/netlog-ops.test.mjs` ("series: number suggested …").

#### Scenario: A skipped number

- **WHEN** the series has the sessions #435 and #437, and the operator selects this series in the form
- **THEN** the field "Nummer" ("Number") shows 438, and the operator can change it

#### Scenario: Label of a session

- **WHEN** a session of "Evening net" has the number 437 and no name of its own
- **THEN** it is shown as "Evening net #437"

### Requirement: Defaults are copied into the session

A new session of a series SHALL get a copy of the series' repeater, frequency, mode, usual net control and speaking order. The operator SHALL be able to change them in the form. A later edit of the series SHALL NOT change a session that exists. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("series defaults are copied values"); `tests/netlog-ops.test.mjs` ("series: number suggested, defaults copied …").

#### Scenario: The repeater of a series changes

- **WHEN** a session of a series was made with the repeater OE0XRA, and later the series gets the repeater OE0XRB
- **THEN** the earlier session still has OE0XRA

### Requirement: An ad-hoc session joins a series later

The series select of a session row SHALL move a session into a series. The session SHALL keep its identity, rounds, participants, notes and history. A screen reader SHALL hear "{name}: Serie geändert" ("{name}: series changed"). It SHALL be one undo step of the session. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("series: number suggested, …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Ad-hoc session into a new series

- **WHEN** an ad-hoc session with the stations OE0QXB and OE0QXC is moved into the new series "Fictional evening net"
- **THEN** it is "Fictional evening net #1", and it opens with the same two stations and notes

### Requirement: A session out of its series keeps a title

A session without its own name that the operator moves out of its series ("(keine Serie, spontan)" / "(no series, ad hoc)") SHALL get the name of the series as its title. A session with its own name SHALL keep it. The number SHALL stay. (Issue #68 follow-up, commit 652027a8.)

Tests: `tests/netlog-ops.test.mjs` ("a session moved out of its series into ad hoc keeps the series name as its title").

#### Scenario: Out of "Evening net"

- **WHEN** the unnamed session "Evening net #1" is moved to "(no series, ad hoc)"
- **THEN** it is shown as "Evening net #1" under "Sitzungen ohne Serie" ("Sessions without a series")

### Requirement: The session list

"Sessions & series" SHALL show one card for each live series in the order of the names, then "Sitzungen ohne Serie" ("Sessions without a series"), then, if there are any, "Gelöschte Sitzungen" ("Deleted sessions"). In a card the sessions SHALL be newest first: by date, number, creation. An empty card SHALL say "Noch keine Sitzungen." ("No sessions yet."). (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("session numbers: …", the order); `tests/e2e/netlog.spec.mjs` ("series cards: …").

#### Scenario: Two series

- **WHEN** the series "Workshop net" and "Evening net" each have sessions, and there is one ad-hoc session
- **THEN** the cards are "Evening net", "Workshop net" and "Sessions without a series", in this order

### Requirement: A series card remembers if it is open

Each card SHALL open and close with its title, a button with `aria-expanded`, and with a click anywhere on its heading band outside its buttons. This device SHALL keep the state of each card. With no stored state, the card of the open session's series and the ad-hoc card SHALL be open, and the other cards closed. (WAI-ARIA APG disclosure; WCAG 2.2 SC 4.1.2.)

Tests: `tests/e2e/netlog.spec.mjs` ("series cards: collapsed with a summary, remembered …").

#### Scenario: After a reload

- **WHEN** the operator opens the closed card "Evening net" and reloads the page
- **THEN** the card is open, and its title has `aria-expanded="true"`

### Requirement: A series card shows a summary line

Each card SHALL always show a summary of its live sessions. It SHALL have the number of sessions, the date range and the average number of stations per session. It SHALL have the number of different stations, the notes and the open follow-ups. A station SHALL count once: by its station profile, else by its complete base callsign. A partial callsign SHALL NOT count as a station. (Netlog README, "Series cards".)

Tests: `tests/e2e/netlog.spec.mjs` ("series cards: collapsed with a summary, …").

#### Scenario: Two sessions

- **WHEN** "Evening net" has two sessions with OE0QXA, OE0QXB and OE0QXA, OE0QXC, one note each, each note with an open after-net task
- **THEN** the line is "2 sessions · 2026-06-03 – 2026-06-10 · ⌀ 2 stations · 3 different stations · 2 notes · 2 open"
- **AND** in German "2 Sitzungen · 2026-06-03 – 2026-06-10 · ⌀ 2 Stationen · 3 verschiedene Stationen · 2 Notizen · 2 offen"

#### Scenario: The deleted sessions

- **WHEN** two sessions are deleted
- **THEN** the card "Deleted sessions" says "2 deleted sessions (restorable)" ("2 gelöschte Sitzungen (wiederherstellbar)")

### Requirement: A session row opens its session

In a session row the date and the title, with "›", SHALL be the link that opens the session. The number of stations SHALL follow, then the quieter actions: "Sichern (JSON)" ("Back up (JSON)"), the series select, and "Löschen" ("Delete") last. A session without a title SHALL be "Sitzung" ("Session"). (Nielsen heuristic 8; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …", "keyboard: the Tab order of …").

#### Scenario: A row

- **WHEN** the session "Evening net #437" of 2026-10-15 has 3 stations
- **THEN** its row shows "2026-10-15 Evening net #437 ›", "3 stations" and the three actions, "Delete" last

### Requirement: Deleting a session is reversible

"Löschen" ("Delete") in a session row SHALL ask first (text below) and SHALL then only mark the session as deleted. The card "Deleted sessions" SHALL list it with "Wiederherstellen" ("Restore") and "Endgültig löschen" ("Erase"). (WCAG 2.2 SC 3.3.4; issue #68.)

Tests: `tests/netlog-history.test.mjs` ("history: earlier sessions newest first, …", deleted sessions); the buttons: no test.

#### Scenario: The question

- **WHEN** the operator selects "Delete" in the row of "Evening net #437"
- **THEN** Netlog asks "Sitzung „Evening net #437“ löschen? Sie lässt sich unter „Gelöschte Sitzungen“ wiederherstellen." ("Delete session "Evening net #437"? It can be restored from "Deleted sessions".")

#### Scenario: Restore

- **WHEN** the operator deletes a session and then selects "Restore" in "Deleted sessions"
- **THEN** the session is back in its card with all its stations and notes

### Requirement: The repeater field searches the repeater list

The repeater fields of the series form, the new-session form and "This session" SHALL search the offline Austrian repeater list from two characters on. A pick SHALL put the repeater's callsign in the field, its output frequency in the frequency field, and set the mode as below. Enter SHALL pick only a suggestion reached with ↓. (Issue #68 follow-up, commits 955dadcb, 0d246543.)

Tests: `tests/e2e/netlog.spec.mjs` ("series and session fields: …").

#### Scenario: The mode after a pick

- **WHEN** the operator picks a repeater
- **THEN** the mode is set like this:

| Usable modes in the list | Mode after the pick | Text under the mode |
| --- | --- | --- |
| exactly one, for example FM | that mode | none |
| several, one of them the current mode | the current mode stays | none |
| several, without the current mode | empty | "OE0XRB arbeitet in DMR, C4FM: Betriebsart wählen" ("OE0XRB works in DMR, C4FM: choose the mode") |
| none, for example TETRA | empty | "OE0XRT (TETRA): keine Betriebsart fürs Log, Betriebsart geleert" ("OE0XRT (TETRA): no mode for the log, mode cleared") |

- **AND** the text goes away when the operator selects a mode

### Requirement: The frequency and the mode of a net

"Frequenz (MHz oder Band)" ("Frequency (MHz or band)") SHALL accept MHz or an ADIF band name such as `2m`, kept as typed. The repeater SHALL be optional. The mode SHALL be empty or one of FM, SSB, AM, CW, DMR, D-STAR, C4FM, M17, FreeDV. A session of an earlier version with the frequency in the repeater field SHALL still be read. (Commit 27eae3f0.)

Tests: `tests/netlog-export.test.mjs` ("repeater/frequency text: …", "frequency field: …").

#### Scenario: A direct net

- **WHEN** a session has no repeater, the frequency "2m" and the mode SSB
- **THEN** the session keeps "2m" as the frequency, and its band is 2m

### Requirement: The fields of "This session"

"Diese Sitzung" ("This session") in Net Control SHALL show and save "My callsign", the name, repeater, frequency, mode and speaking order. Each field SHALL save on its own when it changes or with Enter. A save SHALL NOT bring back an older value of another field. A read-only tab SHALL disable the fields. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("session radio fields merge: …"); `tests/e2e/netlog.spec.mjs` ("my own callsign: …", "series and session fields: …").

#### Scenario: My callsign changes

- **WHEN** the operator types "OE0QXY" in "My callsign" and presses Enter
- **THEN** the session stores OE0QXY, a screen reader hears "Mein Rufzeichen: OE0QXY" ("My callsign: OE0QXY"), and OE0QXY is suggested for the next new session

#### Scenario: Repeater, then mode

- **WHEN** the operator saves the repeater OE0XRA and then the mode FM
- **THEN** the session has both, the repeater OE0XRA and the mode FM

### Requirement: The callsign fields suggest stations

The fields "Mein Rufzeichen" ("My callsign") and "Übliche Rundenleitung (nur Vorschlag)" ("Usual net control (only a suggestion)") SHALL suggest callsigns from the station profiles, the earlier sessions and the callsign lists, like the check-in. Only a pick SHALL fill the field. Enter SHALL keep the typed text. (Issue #68 follow-up, commit 652027a8.)

Tests: `tests/e2e/netlog.spec.mjs` ("series and session fields: repeater search and callsign completion").

#### Scenario: Usual net control

- **WHEN** the operator types "OE0QX" in "Usual net control" and selects the suggestion OE0QXC
- **THEN** the field has "OE0QXC"

### Requirement: A session moved into a series gets the number of a new session

A session moved into another series SHALL get the number that a new session of that series gets, also when it had a number before. This number SHALL be the next number, or none for a series with "no numbers". A number given in the same step SHALL be kept. (Issue #315.)

Tests: `tests/netlog-ops.test.mjs` ("series: a session moved into a series with no numbers gets none; …"); `tests/netlog-model.test.mjs` ("session numbers in a series: …").

#### Scenario: Into a series with no numbers

- **WHEN** an ad-hoc session is moved into the series "Irregular net" with "no numbers"
- **THEN** it has no number, and it is shown as "Irregular net" without "#"
