# netlog-export Specification

## Purpose

The files and the printout of one Netlog session:

- the stations and the notes as CSV for a spreadsheet
- the check-ins as ADIF for a log program
- the roster and the facts of the net as a PDF
- the Continuous Log as a PDF
- a printed report

Other people and programs read these files after the net. So each file says which times are estimated and never makes a time more exact than the record.

The notes are private by default. They go into a file only when the operator asks for them: the notes CSV, the log PDF, or the report with notes ticked. ADIF never has notes.

Scope: Netlog. The CSV cell rules (formula guard, quotation marks) are in [csv-export](../csv-export/spec.md). The date and time format is in [date-time-format](../date-time-format/spec.md). The print colours of the report are in [print-colours](../print-colours/spec.md). The roster card on the screen, which shows the same numbers as the roster PDF, is in [netlog-roster](../netlog-roster/spec.md). The session fields that the exports read (repeater, frequency, mode, my callsign) are in [netlog-sessions](../netlog-sessions/spec.md). The Continuous Log on the screen is in [netlog-notes](../netlog-notes/spec.md). The JSON backup is in [netlog-backup](../netlog-backup/spec.md). The statistics exports of a series are in [netlog-statistics](../netlog-statistics/spec.md). Open, not a rule of this spec: the report has no replies although its box says "with notes and replies". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: The export card of a session

Net Control SHALL have the card "Diese Sitzung exportieren" ("Export this session") with five buttons: stations CSV, notes CSV, ADIF, report and roster PDF. The scenario gives their texts. After a download it SHALL say "Export gestartet (Downloads prüfen)" ("Export started (check your downloads)") in the live region. (Issue #84.)

Tests: `tests/e2e/netlog.spec.mjs` ("export: stations and notes as CSV, …"). The message: no test.

#### Scenario: Stations as CSV

- **WHEN** the operator opens the card in German
- **THEN** the buttons are "Stationen (CSV)", "Notizen (CSV)", "Check-ins (ADIF)", "Bericht drucken…" and "Teilnehmer und Eckdaten (PDF)" (English: "Stations (CSV)", "Notes (CSV)", "Check-ins (ADIF)", "Print report…", "Roster and facts (PDF)")

#### Scenario: Download message

- **WHEN** the operator activates "Stations (CSV)"
- **THEN** the browser downloads one CSV file
- **AND** the page says "Export started (check your downloads)" and the focus stays on the button

### Requirement: File names of the session exports

A CSV or ADIF file SHALL be named `<session date>_<net>_<part>`. `<net>` is the session or series name with the number, in ASCII lower case with `-`, at most 60 characters, else `netlog`. `<part>` is `stationen.csv` / `stations.csv`, `notizen.csv` / `notes.csv` or `log.adi`. A downloaded PDF SHALL be `netlog-roster-<date>.pdf` or `netlog-log-<date>.pdf`.

Tests: `tests/netlog-export.test.mjs` ("report data: …; file names"); `tests/e2e/netlog.spec.mjs` ("export: …"). PDF names: no test.

#### Scenario: Session of a series

- **WHEN** the operator exports session 12 of the series "Wiener Runde" on 2026-10-16 as ADIF
- **THEN** the file is `2026-10-16_wiener-runde-12_log.adi`

#### Scenario: Ad-hoc session without a name

- **WHEN** the operator exports an ad-hoc session without a name or number as stations CSV in English
- **THEN** the file is `<date>_netlog_stations.csv`

### Requirement: CSV files of a session

The stations CSV and the notes CSV SHALL use `;` as separator, start with a byte order mark and end each line with CR LF. They SHALL keep line breaks in a cell and follow [csv-export](../csv-export/spec.md). Column titles and words in cells SHALL be in the interface language. Dates and times SHALL be UTC, `YYYY-MM-DD` and `HH:MM:SS`. (Issue #84.)

Tests: `tests/netlog-export.test.mjs` ("stations CSV: every live station, …", "notes CSV: recorded order, …").

#### Scenario: German interface

- **WHEN** the interface is German and the operator exports the stations CSV
- **THEN** the file starts with the byte order mark and `Rufzeichen;Name;QTH;`

### Requirement: Columns of the stations CSV

The stations CSV SHALL have one row for each live station of the session, also me and partial callsigns. The net control SHALL be first, then the roster order. It SHALL have 13 columns in the order of the scenario. Check-in is the start of the first presence interval, and check-out is the end of the last one. (Issue #84.)

Tests: `tests/netlog-export.test.mjs` ("stations CSV: every live station, …"); `tests/e2e/netlog.spec.mjs` ("export: …").

#### Scenario: Column titles in English

- **WHEN** the interface is English
- **THEN** the titles are: Callsign; Name; QTH; Locator; Status; Role; Check-in date (UTC); Check-in time (UTC); Check-in time; Check-out date (UTC); Check-out time (UTC); Turns; Notes

#### Scenario: Net control first

- **WHEN** OE0QXA checked in before OE0QXB and OE0QXB is net control
- **THEN** the first row after the titles is OE0QXB with the role "NCS" ("Rundenleitung")

#### Scenario: Removed station

- **WHEN** OE0QXC was removed from the session
- **THEN** the stations CSV has no row for OE0QXC

### Requirement: Columns of the notes CSV

The notes CSV SHALL have one row for each live note and operator comment in recorded order. It SHALL have 11 columns: date, time, time quality, round number, callsign, name, note text, response state ("offen" / "erledigt", "open" / "done"), prepared reply, after-net task state, and kind ("Notiz" / "note", "Kommentar" / "comment"). Empty cells: no response, no task, no station. (Issues #84, #351.)

Tests: `tests/netlog-export.test.mjs` ("notes CSV: …"); `tests/e2e/netlog.spec.mjs` ("export: …").

#### Scenario: Flagged note with a task

- **WHEN** a note of OE0QXA in round 1 is flagged with the reply "ask about the antenna" and has an open task
- **THEN** its row ends with `;1;OE0QXA;<name>;<text>;open;ask about the antenna;open;note`

#### Scenario: A comment

- **WHEN** round 2 has the comment "Relais ausgefallen"
- **THEN** its row ends with `;2;;;Relais ausgefallen;;;;Kommentar` (German) or `;2;;;Relais ausgefallen;;;;comment` (English)

### Requirement: Estimated times stay marked

An export SHALL NOT make an estimated time more exact. The CSV files SHALL write "geschätzt" / "estimated" or "genau" / "exact" in the quality column. ADIF SHALL add "check-in time estimated" to `COMMENT`. The report and the log PDF SHALL show `~` with the time. (Issue #84; `tools/netlog/AGENTS.md`.)

Tests: `tests/netlog-export.test.mjs` ("stations CSV: …", "ADIF: one valid QSO per checked-in station; …"). Report and log PDF: no test.

#### Scenario: Late check-in heard after the fact

- **WHEN** OE0QXA has the estimated check-in time 18:05 UTC
- **THEN** the stations CSV has `18:05:00;estimated` and its ADIF record has `TIME_ON` 180500 and "check-in time estimated" in `COMMENT`

### Requirement: ADIF file of the check-ins

"Check-ins (ADIF)" SHALL give an ADI file after ADIF 3.1.7: the line "Netlog: <net> <date>", then `ADIF_VER` 3.1.7, `PROGRAMID` OE1EBG, `PROGRAMVERSION` (the build) and `CREATED_TIMESTAMP`. Values SHALL be ASCII: ä becomes ae, ß becomes ss, accents drop, and other letters become `?`. (ADIF 3.1.7, "ADI File Format", "Data Types: String".)

Tests: `tests/netlog-export.test.mjs` ("ADIF: one valid QSO …"); `tests/adif-crosscheck.test.mjs` ("cross-check Netlog check-in exports").

#### Scenario: Name with an umlaut

- **WHEN** OE0QXA has the name `Änne`
- **THEN** its record has `NAME` `Aenne`

#### Scenario: Letter without an ASCII form

- **WHEN** OE0QXA has the name `Łukasz`
- **THEN** its record has `NAME` `?ukasz`

### Requirement: One ADIF record for each checked-in station

ADIF SHALL have one record for each live station with a complete callsign and a check-in time, at its first check-in (`QSO_DATE`, `TIME_ON`, UTC), the net control first. It SHALL leave out me, partial callsigns, a text that is no callsign, stations without a check-in time and removed stations. Notes SHALL NEVER be in it. (ADIF 3.1.7, "QSO Fields"; issue #84.)

Tests: `tests/netlog-export.test.mjs` ("ADIF: one valid QSO …"); `tests/e2e/netlog.spec.mjs` ("export: …").

#### Scenario: Partial callsign and a note

- **WHEN** OE0QXA has a note "asks about the antenna", and `OE0QX?` checked in
- **THEN** the file has a record for OE0QXA, no record for `OE0QX?`, and no text of the note

### Requirement: Fields of an ADIF record

A record SHALL have `CALL`, `QSO_DATE`, `TIME_ON`, `STATION_CALLSIGN` and `OPERATOR` (my callsign, if valid), `NAME`, `QTH`, `GRIDSQUARE` and `GRIDSQUARE_EXT` (a valid locator, else "locator <text>" in `COMMENT`), `COMMENT` (net, "NCS", "check-in time estimated") and `APP_OE1EBG_NET`. The export leaves out an empty value. (ADIF 3.1.7, "QSO Fields", "Application-defined Fields".)

Tests: `tests/netlog-export.test.mjs` ("ADIF: one valid QSO …"); `tests/adif-crosscheck.test.mjs`.

#### Scenario: Net control with a 10-character locator

- **WHEN** the net control OE0QXN has the locator `jn88ee12ab`
- **THEN** its record has `GRIDSQUARE` `JN88ee12`, `GRIDSQUARE_EXT` `ab` and `NCS` in `COMMENT`

### Requirement: Frequency and band in ADIF

A frequency in MHz SHALL give `FREQ` and `BAND`. A band name alone, for example "2m", SHALL give `BAND` without `FREQ`. For a repeater that the offline list finds (by call, and by output if typed), `FREQ` and `BAND` SHALL be its input, and `FREQ_RX` and `BAND_RX` SHALL be its output. (ADIF 3.1.7, "QSO Fields", "Enumerations: Band".)

Tests: `tests/netlog-export.test.mjs` ("frequency field: …", "ADIF of a direct 2m SSB net: …", "radio facts: …"); `tests/adif-crosscheck.test.mjs`.

#### Scenario: Repeater from the list

- **WHEN** the session has the repeater OE0XQR with the output 438.950 and the input 431.350 in the list
- **THEN** each record has `FREQ` 431.35, `BAND` 70cm, `FREQ_RX` 438.95 and `BAND_RX` 70cm

#### Scenario: Direct net on a band

- **WHEN** the session has no repeater and the frequency "2m"
- **THEN** each record has `BAND` 2m and no `FREQ`

### Requirement: Repeater in ADIF

When the repeater field has a callsign, each record SHALL have `PROP_MODE` `RPT` and `APP_OE1EBG_REPEATER` with that callsign. This SHALL apply also when the list does not know the callsign. Without a repeater callsign, a record SHALL have no `PROP_MODE`. (ADIF 3.1.7, "Enumerations: Propagation Mode", "Application-defined Fields".)

Tests: `tests/netlog-export.test.mjs` ("ADIF of a direct 2m SSB net: …", "ADIF: one valid QSO …"); `tests/adif-crosscheck.test.mjs`.

#### Scenario: Repeater not in the list

- **WHEN** the session has the repeater OE0XQX and the frequency 145.600, and the list has no OE0XQX
- **THEN** each record has `FREQ` 145.6, no `FREQ_RX`, `PROP_MODE` `RPT` and `APP_OE1EBG_REPEATER` `OE0XQX`

### Requirement: Mode in ADIF

The session mode SHALL give `MODE` and `SUBMODE` as in the scenarios. Without a session mode, a listed repeater with exactly one of these modes SHALL give it, and the card SHALL say "Betriebsart {mode} aus der Relaisliste" ("Mode {mode} from the repeater list"). (ADIF 3.1.7, "Enumerations: Mode, Submode".)

Tests: `tests/netlog-export.test.mjs` ("radio facts: …"); `tests/adif-crosscheck.test.mjs`. The card text: no test.

#### Scenario: Analogue modes

- **WHEN** the session mode is FM, SSB, AM or CW
- **THEN** each record has that `MODE` and no `SUBMODE`

#### Scenario: Digital voice

- **WHEN** the session mode is DMR, D-STAR, C4FM, M17 or FreeDV
- **THEN** each record has `MODE` `DIGITALVOICE` and `SUBMODE` `DMR`, `DSTAR`, `C4FM`, `M17` or `FREEDV`

#### Scenario: Repeater with two modes

- **WHEN** the session has no mode and the listed repeater has DMR and FM
- **THEN** the records have no `MODE`, and the card says that the mode is missing

### Requirement: The card lists what ADIF leaves out or lacks

The card SHALL list, below the buttons, what ADIF lacks: a missing mode, a missing frequency and band, and a missing or wrong own callsign. It SHALL also list each station that ADIF leaves out, with the reason. The list SHALL be there before the export and after each change. It SHALL NOT list me or removed stations. The export SHALL still be possible. (Issue #84.)

Tests: `tests/netlog-export.test.mjs` ("ADIF issues: …"); `tests/e2e/netlog.spec.mjs` ("export: …").

#### Scenario: New session without radio facts

- **WHEN** a session has no mode and no frequency, and `OE0QX?` checked in
- **THEN** the card lists "No mode: set it under "This session" (logbooks need it).", "No frequency or band: …" and "OE0QX?: partial callsign, left out"

#### Scenario: The operator adds the facts

- **WHEN** the operator sets the frequency 438.950 and the mode FM
- **THEN** the two lines about the mode and the frequency go away

### Requirement: The printed report

"Bericht drucken…" ("Print report…") SHALL print only the report: the net and its facts, "Zeiten UTC (~ geschätzt)" ("times UTC (~ estimated)"), and the live stations with call, name, QTH, status and check-in time. The rounds with their notes SHALL be in it only when "mit Notizen und Antworten" ("with notes and replies") is ticked. This box is unticked by default. (Issue #84.)

Tests: `tests/e2e/netlog.spec.mjs` ("export: …", "report: prints the same readable colours …").

#### Scenario: Default report

- **WHEN** the operator activates "Print report…" without ticking the box
- **THEN** the report has the stations and "Without notes and replies (not chosen for this report).", and no note text

#### Scenario: Report with notes

- **WHEN** the box is ticked and the operator prints
- **THEN** the report has each round, oldest first, with its notes grouped by station and their UTC times

### Requirement: The report shows no replies

The printed report SHALL show the text and time of each note only. It SHALL NOT show the response state, the prepared reply or the task of a note, also when "with notes and replies" is ticked.

Tests: no test.

#### Scenario: Flagged note in the report

- **WHEN** a note of OE0QXA has the prepared reply "QSL via bureau" and the operator prints with notes
- **THEN** the report has the note text and no "QSL via bureau"

### Requirement: PDFs of a session

The roster PDF and the log PDF SHALL be A4 portrait. Each page SHALL have the title, "gedruckt" / "printed" with date, time and zone, the net, "Seite n von N" ("Page n of N"), and the tool address when served over http(s). Times SHALL be in the time mode of the page with the zone. The PDF SHALL open in a new tab, else download.

Tests: `tests/netlog-rosterdata.test.mjs` (the numbers only). The PDF files: no test.

#### Scenario: Local time mode

- **WHEN** the page shows local time and the operator makes the log PDF
- **THEN** the head says the zone of the local time and the times of the notes are local

### Requirement: The roster and facts PDF

"Teilnehmer und Eckdaten (PDF)" ("Roster and facts (PDF)") SHALL have a block of the net, the roster in list order, the presence timeline, and the net control handovers with their times. The block SHALL have the facts of the scenario that have a value.

Tests: `tests/netlog-rosterdata.test.mjs` ("rosterData: span to the net closed, …", "rosterData: no stations, no chart"). The PDF: no test.

#### Scenario: Facts of the net

- **WHEN** a session of a series has all facts
- **THEN** the block has these facts:
  - the series (when the net's name does not say it)
  - date
  - start
  - end
  - duration `hh:mm`
  - number of rounds
  - net control
  - my callsign
  - speaking order
  - the repeater with frequency and mode (else frequency and mode)
  - the number of sessions of the series and its description

#### Scenario: Net not closed

- **WHEN** the net is not closed and the last note is at 18:07 UTC
- **THEN** the end of the session is "18:07 UTC (last activity)" ("letzte Aktivität")

#### Scenario: Net past midnight

- **WHEN** the net starts on 2026-10-16 at 23:30 and ends at 00:40
- **THEN** the end shows its date, `2026-10-17 00:40`

### Requirement: Roster rows in the PDF

Each roster row SHALL have the number, callsign with [NCS] (a former net control in grey) and [me] tags, name, status, in (first check-in), out (last check-out, else `-`), duration `hh:mm` and notes. A station still in SHALL run to the closing of the net, else to its last record. A duration over 24 hours SHALL be `-`.

Tests: `tests/netlog-rosterdata.test.mjs` ("rosterDur: hh:mm, …", "rosterData: span to the net closed, rows with in / out / duration, NCS and me tags").

#### Scenario: Station still in

- **WHEN** OE0QXA checked in at 18:01, did not check out, its last note is at 18:06, and the net is not closed
- **THEN** its row has in 18:01, out `-` and duration 00:05

### Requirement: Presence timeline in the PDF

The timeline SHALL have a row for each station. The row SHALL show active as solid, and monitoring, paused and unconfirmed each with its own hatching and an outline. The row SHALL have a gap while checked out, a strip while net control, and a tick for each note. The axis SHALL show the start and end of the net, and a key SHALL name each look. (WCAG 2.2 SC 1.4.1.)

Tests: `tests/netlog-rosterdata.test.mjs` ("rosterData: the timeline has stretches …"). The drawing: no test.

#### Scenario: Printed in black and white

- **WHEN** the roster PDF is printed without colour
- **THEN** each status is still different by its hatching or outline, and the key names it

### Requirement: The Continuous Log as PDF

"PDF" in the Continuous Log SHALL give each round, oldest first, with its live notes and events in recorded order. Notes of one station one after the other SHALL be one block with the call once. The block SHALL have the time of the first note, or from–to when it ran 2 minutes or more. A flagged note SHALL be bold with "Antwort (offen / erledigt)" ("Response (open / done)") and the reply. A task SHALL be a grey line, and an event SHALL be a grey row. (Issue #68.)

Tests: no test.

#### Scenario: Station speaks for three minutes

- **WHEN** OE0QXA has notes at 18:03 and 18:06 UTC and no other row is between them
- **THEN** the PDF has one block "18:03–18:06" with OE0QXA once and both notes

#### Scenario: Round without notes

- **WHEN** a round has no notes and no events
- **THEN** the PDF shows the round with "Keine Notizen in dieser Runde. Ein Durchgang braucht keine Notiz." ("No notes in this round. A speaking turn needs no note.")

### Requirement: Characters in the PDFs

The PDFs SHALL write the symbols of the screen as words or ASCII (`→` as `->`, check marks and arrows left out). Letters SHALL print as on the printouts of [notfunk-print](../notfunk-print/spec.md) (the same writer). The stored text does not change. (Issue #283.)

Tests: `tests/netlog-netpdf.test.mjs` ("rosterPdf: …"); manual check: the roster PDF rendered (PR of #283).

#### Scenario: Polish name in the roster PDF

- **WHEN** OE0QXA has the name `Łukasz` and the operator makes the roster PDF
- **THEN** the PDF has `Łukasz`, and the station on the page still has `Łukasz`

### Requirement: Exported notes are plaintext

The card SHALL say that the notes CSV has the notes and replies as plaintext, like a backup. The card SHALL also say that the report has them only when "with notes and replies" is ticked. An export of a session SHALL NOT record a backup time. (Issue #84.)

Tests: `tests/e2e/netlog.spec.mjs` ("export: stations and notes as CSV, …"). The hint text: no test.

#### Scenario: The hint on the card

- **WHEN** the operator opens Net Control
- **THEN** the card says "The notes CSV contains your notes and replies (plaintext, like a backup). The report contains them only when "with notes and replies" is ticked."

### Requirement: Comments in the printed report

With notes chosen, the printed report SHALL show the operator comments of a round as one group "Operator-Kommentare" ("Operator comments") at the place of the first one. It SHALL NOT show them under a station "?". (Issue #351.)

Tests: `tests/netlog-export.test.mjs` ("stations CSV and report: an operator comment is no station and no note of one").

#### Scenario: Report with a comment

- **WHEN** the box is ticked and round 2 has notes of OE0QXN and the comment "Relais ausgefallen"
- **THEN** round 2 has the group OE0QXN and the group "Operator-Kommentare" with "Relais ausgefallen"

### Requirement: Comments in the log PDF

The PDF of the Continuous Log SHALL show an operator comment as a row of its own, at its place in time. The row SHALL have the time of the comment and "Kommentar" ("Comment") in bold in place of the call. A comment SHALL end the block of a station and SHALL NOT join other comments. It SHALL have no response or task line. (Issue #351.)

Tests: `tests/netlog-netpdf.test.mjs` ("logPdf: an operator comment is its own row marked "Kommentar", …").

#### Scenario: Two comments between notes

- **WHEN** OE0QXA has a note at 18:01, the comments "Relais ausgefallen" and "Netz pausiert" follow, then a note of OE0QXA at 18:04
- **THEN** the bar says "2 Notizen · 2 Kommentare", and the PDF has OE0QXA, "Kommentar", "Kommentar", OE0QXA as four rows
