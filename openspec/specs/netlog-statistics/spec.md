# netlog-statistics Specification

## Purpose

This capability covers the statistics of a series of nets. The statistics show who comes regularly, how long the stations stay, how long the sessions and rounds last, and who held net control. The organiser of a regular net reads them after the net and passes them on as a PDF or a CSV.

Many times in a net are estimated or not known (a session joined late, a check-in heard afterwards). So the statistics never invent precision. An estimated value stays marked. A value that cannot be measured is shown as unknown and never as 0. Each sum says how many items it could not count.

Scope: Netlog, series only. The series card that has the button is in [netlog-sessions](../netlog-sessions/spec.md). Presence, status and the roster are in [netlog-roster](../netlog-roster/spec.md). Turns and net control handovers are in [netlog-rounds](../netlog-rounds/spec.md). Station profiles and "not the same" are in [netlog-stations](../netlog-stations/spec.md). The CSV cell rules are in [csv-export](../csv-export/spec.md), the date and time format in [date-time-format](../date-time-format/spec.md), reflow and focus in [accessible-ui](../accessible-ui/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: The statistics button of a series

Each series card SHALL have the button "Statistik" ("Statistics"), named "Statistik der Serie {name} anzeigen" ("Show statistics of series {name}"), with `aria-expanded` and `aria-controls`. It SHALL open and close the statistics below the card. The focus SHALL stay on it. After a reload they SHALL be closed. (Issue #83; WCAG 2.2 SC 4.1.2.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: leaderboard order, …", "statistics card: keyboard only, …").

#### Scenario: Open with the keyboard

- **WHEN** the operator moves the focus to "Statistics" of the series "Evening net" and pushes Enter
- **THEN** the statistics show below the card, the button has `aria-expanded="true"` and keeps the focus

#### Scenario: Close

- **WHEN** the operator activates "Statistics" again
- **THEN** the statistics are hidden and the button has `aria-expanded="false"`

### Requirement: Calculated when opened, on this device

Netlog SHALL calculate the statistics from the records on this device when the operator opens them, never at startup. Netlog SHALL calculate them again when the data changes while they are open. Nothing SHALL be sent. The status line SHALL say "Statistik wird berechnet …" ("Calculating statistics …"), then "Statistik berechnet." ("Statistics calculated."). (Issue #83.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: leaderboard order, …"). A change while open: no test.

#### Scenario: Not read before it is opened

- **WHEN** Netlog starts with a series of four sessions
- **THEN** the statistics are hidden and nothing is calculated
- **AND** opening them shows "Statistics calculated."

#### Scenario: A read fails

- **WHEN** the records cannot be read
- **THEN** the status says "Die Statistik konnte nicht gelesen werden. Gespeicherte Daten sind unverändert. Bitte erneut öffnen." ("The statistics could not be read. Stored data is unchanged. Please open it again.")

### Requirement: Derived from live records, never stored

The statistics SHALL be derived each time and SHALL NOT be stored. They add no store, field or schema version. They SHALL use only live records: deleted sessions, participants, rounds, turns, notes and events SHALL NOT count. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("session: deleted records are ignored …", "series: deleted sessions and deleted participants are ignored").

#### Scenario: Deleted session

- **WHEN** one of four sessions of a series is deleted
- **THEN** the statistics count three sessions

### Requirement: Series only

Statistics SHALL be only for a series. An ad-hoc session SHALL have none. There SHALL be no date filter, no manual merge of stations and no view across series. (Issue #83.)

Tests: no test.

#### Scenario: Ad-hoc session

- **WHEN** the operator looks at an ad-hoc session in "Sessions & series"
- **THEN** there is no "Statistics" button for it

### Requirement: Who attended a session

A participant with a complete callsign SHALL count as attended when it has a presence interval, a check-in event or a status event. A participant only on the roster SHALL NOT count as attended. A participant with an incomplete callsign (`?`, `*`, empty) SHALL NOT be a station. It SHALL be counted as excluded. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("session: a station without any presence record did not attend", "session: unresolved callsigns are excluded and counted, not rows").

#### Scenario: Partial callsign

- **WHEN** `OE0QX?` checked in to a session
- **THEN** it is in no table and the summary says "1 participant with an incomplete callsign not counted"

### Requirement: Time present and check-in offset

The time present SHALL be the sum of the presence intervals. An open interval SHALL run to the session end. An interval with an unknown start or end SHALL be left out and counted. The check-in offset SHALL be the first check-in (else first interval start) minus the session start, unknown without a start or when negative. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("session: an open interval …", "session: joined late …", "session: a negative …", "session: presence intervals …").

#### Scenario: Session joined late

- **WHEN** the operator joined the session late and its start is unknown
- **THEN** each check-in offset is unknown, and times present that end at a known time are still known

### Requirement: Session length and rounds

The session length SHALL be from the start to the end. The end SHALL be the session end, else the last "net closed" event, else unknown. A round SHALL last until the next round starts, the last round until the session end. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("session: length, rounds with durations, …", "session: session.end wins over the closed event; …", "session: zero turns, zero rounds, empty session").

#### Scenario: Two rounds

- **WHEN** a session runs 18:00–19:00 UTC and round 2 starts at 18:30
- **THEN** the sessions table shows "18:00–19:00 UTC", "Round 1: 00:30" and "Round 2: 00:30"

### Requirement: Net control and its rotation

A station SHALL count as net control when it held net control at any time or is the current NCS. The rotation SHALL list the runs in time order with period and duration, also for incomplete callsigns. Before the first handover the holder is the station it was taken from. Handovers are clamped to the session. A handover without a time is ignored. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("ncs: …", 4 tests).

#### Scenario: Handover in the middle

- **WHEN** OE0QXA hands net control to OE0QXB at 18:30 in a session 18:00–19:00
- **THEN** the rotation shows OE0QXA 18:00–18:30 and OE0QXB 18:30–19:00, each 00:30

### Requirement: Speaking time is an estimate

The speaking time SHALL be an estimate and an upper bound. A turn lasts until the next turn of the round starts, the last turn until the next round starts, pauses included. Only a turn with both times exact SHALL count. Others SHALL be left out and counted. No turns gives 0, marked as estimated. No measurable turn gives unknown. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("speaking: …", 4 tests).

#### Scenario: Last turn of the last round

- **WHEN** OE0QXA has the last turn of the last round
- **THEN** that turn is not in its speaking time and is counted as "(+1 without time)"

### Requirement: One station in the statistics of a series

Participants SHALL be one station when they share a station profile or a base callsign, joined in time order. They SHALL NOT be joined when one is marked "not the same" against the other, when both took part in one session, or with an incomplete callsign. The latest attended callsign and latest given name SHALL show. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("series: profile identity …", "series: the same base callsign …", "series: notSame holds …", "series: two participants …").

#### Scenario: Portable callsign

- **WHEN** `OE/DL0QXA/P` took part in one session and `DL0QXA` in another
- **THEN** the statistics show one station with 2 sessions

#### Scenario: Two people with one callsign in a session

- **WHEN** two participants with the callsign OE0QXA are in the same session
- **THEN** the statistics show two stations

### Requirement: The regulars table

"Stammgäste" ("Regulars") SHALL show per station: rank, station, sessions attended as "n/total (percent %)", time present, speaking time, times net control, last seen (ISO date). The order SHALL be sessions attended (more first), then time present (longer first, unknown last), then callsign. (Issue #83.)

Tests: `tests/netlog-stats.test.mjs` ("series: leaderboard sorted …", "series: ties …", "series: unknown time …"); `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: leaderboard …").

#### Scenario: Equal attendance

- **WHEN** DL0XYZ and OE0QXA both attended 2 of 4 sessions, and DL0XYZ was present longer
- **THEN** DL0XYZ comes before OE0QXA, both with "2/4 (50 %)"

### Requirement: The attendance matrix

"Anwesenheit je Sitzung" ("Attendance per session") SHALL have a row for each station and a column for each session. A cell SHALL show "✓" with the time present (only "✓" when unknown), "–" with the hidden text "nicht anwesend" ("not present") when absent, and "NCS" for net control. (Issue #83; WCAG 2.2 SC 1.4.1.)

Tests: `tests/netlog-stats.test.mjs` ("series: attendance matrix …"); `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: leaderboard …", "statistics card: German texts, …").

#### Scenario: Net control in the first session

- **WHEN** OE0QXA was present 01:00 and net control in the first session, and absent in the third
- **THEN** its first cell has "✓ 01:00" and "NCS", and its third cell has "–"

### Requirement: The sessions table

"Sitzungen" ("Sessions") SHALL have a row for each session, oldest first (date, number, creation time). A row SHALL have date, number and name, and start to end in the time mode of the page with the zone. It SHALL also have the length, each round with its duration, the stations present, and the net control. (Issue #83.)

Tests: `tests/netlog-statsmodel.test.mjs` ("summary, leaderboard, matrix and session rows …"); `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: leaderboard order, …").

#### Scenario: Session without known times

- **WHEN** a session of the series has no known start and no known end
- **THEN** its length is "–", and the summary counts it in "sessions without known times"

### Requirement: Marks of quality

A duration SHALL be `hh:mm`, hours not limited, minutes rounded down. It SHALL be plain when exact, "≈" when estimated, "≥" with "(+n ohne Zeit)" ("(+n without time)") when items were left out, "–" when unknown. An unknown value SHALL NEVER be 0. (Issue #83; `tools/netlog/AGENTS.md`.)

Tests: `tests/netlog-statsmodel.test.mjs` ("smDuration: …", "smQty: …"); `tests/netlog-stats.test.mjs` ("series: a station whose time is unknown in every session is unknown, not zero").

#### Scenario: One interval without a time

- **WHEN** OE0QXA was present 03:15 in measured intervals and one interval has no time
- **THEN** its time present is "≥ 03:15 (+1 without time)"

### Requirement: The statistics on the screen

The statistics SHALL show a summary (sessions, stations, sessions without known times, excluded participants), the estimate note, the regulars, the matrix, the sessions and the rotation. Each table SHALL be in a named scrolling region that takes the focus, so the page does not scroll sideways at 320 px. (Issue #83; WCAG 2.2 SC 1.4.10, 2.1.1.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: 320 px, …", "statistics card: keyboard only, …", "statistics card: axe-core …").

#### Scenario: Phone width

- **WHEN** the screen is 320 px wide and the statistics are open
- **THEN** the page does not scroll sideways, and each table scrolls in its region

### Requirement: Empty series

A series without sessions SHALL say "Diese Serie hat noch keine Sitzungen, daher gibt es keine Statistik." ("This series has no sessions yet, so there are no statistics."). A series without stations with a callsign SHALL say so. The scenario gives the text. (Issue #83.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics card: empty state …"). No stations: no test.

#### Scenario: Only partial callsigns

- **WHEN** the sessions of a series have only stations like `OE0QX?`
- **THEN** the panel says "In den Sitzungen dieser Serie sind noch keine Stationen mit Rufzeichen erfasst." ("No stations with a callsign have been recorded in this series' sessions yet.")

#### Scenario: New series

- **WHEN** the operator opens the statistics of a series without sessions
- **THEN** the panel says "This series has no sessions yet, so there are no statistics."

### Requirement: Statistics exports

The group "Exportieren" ("Export") SHALL have "Statistik (PDF)" and "Statistik (CSV)" ("Statistics (PDF)", "Statistics (CSV)"). Each SHALL download one file of the shown result, named `<export date UTC>_<series>_statistik.pdf|csv` (English `statistics`). It SHALL NOT record a backup time. The focus SHALL stay. (Issue #83.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics export: …", 3 tests); `tests/netlog-statsexport.test.mjs` ("file name base: …").

#### Scenario: CSV in German

- **WHEN** the operator exports the CSV of "Abendrunde" on 2026-10-31 (UTC) in German
- **THEN** the file is `2026-10-31_abendrunde_statistik.csv` and the page says "Export gestartet (Downloads prüfen)"

### Requirement: Export buttons disabled with a reason

The export buttons SHALL be disabled until the statistics are calculated, and for a series without sessions. The text next to them SHALL say why. The scenarios give the texts. (Issue #83; WCAG 2.2 SC 3.3.1.)

Tests: `tests/e2e/netlog-statistics.spec.mjs` ("statistics export: disabled with a reason …"). Before the first result: no test.

#### Scenario: Series without sessions

- **WHEN** the operator opens the statistics of a series without sessions
- **THEN** both export buttons are disabled and the text says "Nichts zu exportieren: Diese Serie hat noch keine Sitzungen." ("Nothing to export: this series has no sessions yet.")

#### Scenario: Still calculating

- **WHEN** the statistics are opened and not yet calculated
- **THEN** the buttons are disabled and the text says "Der Export ist möglich, sobald die Statistik berechnet ist." ("Export is possible as soon as the statistics are calculated.")

### Requirement: Content of the statistics PDF

The PDF SHALL be A4 with "Erstellt" ("Generated") and the UTC date and time top right on each page. It SHALL have the series name, the estimate note, a summary and the regulars. It SHALL also have the matrix in blocks of sessions that fit the width, the sessions and the rotation. A continued table SHALL repeat its head. It SHALL have callsigns and names, no notes. (Issue #83.)

Tests: `tests/netlog-statspdf.test.mjs` ("model: German, …", "PDF: valid structure, …", "PDF: many stations …").

#### Scenario: Summary of the PDF

- **WHEN** one session has no known end and two presence intervals have no time
- **THEN** the summary also says "1 Sitzung ohne bekanntes Ende" and "2 Anwesenheitsabschnitte ohne Zeit nicht gezählt"

#### Scenario: Twelve sessions

- **WHEN** a series has more sessions than fit the page width
- **THEN** the matrix has blocks titled "Sitzungen 1 bis n von 12" ("Sessions 1 to n of 12")

### Requirement: Marks in the statistics PDF

The PDF SHALL write the marks as ASCII, which its fonts have: "≈" as "~", "≥" as ">=", "✓" as "+", "–" as a dash. The legend and the estimate note SHALL use the same marks. Letters print as in [notfunk-print](../notfunk-print/spec.md). (Issues #83, #283.)

Tests: `tests/netlog-statspdf.test.mjs` ("model: German, …", "model: matrix cells …", "ASCII marks …", "PDF: names with letters …").

#### Scenario: Estimated time present

- **WHEN** a time present is "≈ 01:23" on the screen
- **THEN** the PDF has "~ 01:23"

### Requirement: Rows of the statistics CSV

The CSV SHALL have a row for each station and session, sessions oldest first, stations in roster order, also when the station did not attend. Incomplete callsigns SHALL NOT be in it. It SHALL use `;`, quoted cells, a byte order mark and CR LF, follow [csv-export](../csv-export/spec.md), and use the interface language. (Issue #83.)

Tests: `tests/netlog-statsexport.test.mjs` ("one row per station and session, …", "escaping: …", "many sessions …").

#### Scenario: Station absent from one session

- **WHEN** OE0QXA took part in session 1 and not in session 2 of the series
- **THEN** the CSV has a row for OE0QXA in each session, the second with "nein" / "no" in the attended column

### Requirement: Columns of the statistics CSV

The CSV SHALL have 21 columns in the order of the scenario. Instants SHALL be UTC, ISO 8601 with Z. Durations SHALL be `hh:mm:ss`, seconds rounded down. The speaking time column SHALL say that it is an estimate and an upper bound. (Issue #83.)

Tests: `tests/netlog-statsexport.test.mjs` ("header: …", "values: …", "speaking time is marked as an estimate …").

#### Scenario: Column order

- **WHEN** the operator exports the CSV
- **THEN** the columns start with: series, session date, session number, session start, callsign, name, attended
- **AND** the next columns are: time present, its quality, intervals without time, check-in, check-in offset to the session start, its quality, net control
- **AND** the last columns are: net control time, its quality, turns, notes, speaking time ESTIMATE, its quality, turns without time

#### Scenario: English titles

- **WHEN** the interface is English
- **THEN** the 19th title is "Speaking time ESTIMATE, upper bound (hh:mm:ss)" and the 20th "Speaking time: accuracy"

### Requirement: Unknown values in the CSV

An unknown value SHALL be an empty cell, never 0, and its quality cell SHALL say "unbekannt" / "unknown". A "without time" cell SHALL be empty only when the value is unknown and nothing was left out. Else it SHALL have the count, 0 or more. (Issue #83.)

Tests: `tests/netlog-statsexport.test.mjs` ("values: ISO UTC instants, hh:mm:ss, qualities, empty cells for unknown, never 0 for unknown").

#### Scenario: Session joined late

- **WHEN** the session start is unknown
- **THEN** the session start cell and the check-in offset cell are empty, and the offset quality is "unknown"

### Requirement: Help on statistics

The help (`?`) SHALL have the section "Statistik einer Serie" ("Statistics of a series"). It SHALL say what the statistics show, the rule for the same station, and that the speaking time is an estimate and an upper bound. It SHALL also say the marks ≈, ≥ and –, and that an export is not a backup. (Issue #83; WCAG 2.2 SC 3.2.6.)

Tests: `tests/netlog-i18n.test.mjs` ("German and English have the same keys and placeholders"). The content: no test.

#### Scenario: German help

- **WHEN** the operator opens the help in German
- **THEN** it has "Statistik einer Serie" with "Die Sprechzeit ist eine Schätzung und eine obere Grenze"
