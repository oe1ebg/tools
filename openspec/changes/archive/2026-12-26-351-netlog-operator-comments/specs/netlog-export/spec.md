## ADDED Requirements

### Requirement: Comments in the printed report

With notes chosen, the printed report SHALL show the operator comments of a round as one group "Operator-Kommentare" ("Operator comments") at the place of the first one, never under a station "?". (Issue #351.)

Tests: `tests/netlog-export.test.mjs` ("stations CSV and report: an operator comment is no station and no note of one").

#### Scenario: Report with a comment

- **WHEN** the box is ticked and round 2 has notes of OE0QXN and the comment "Relais ausgefallen"
- **THEN** round 2 has the group OE0QXN and the group "Operator-Kommentare" with "Relais ausgefallen"

### Requirement: Comments in the log PDF

The PDF of the Continuous Log SHALL show an operator comment as a row of its own, at its place in time, with its time and "Kommentar" ("Comment") in bold in place of the call. A comment SHALL end the block of a station and SHALL NOT join other comments. It SHALL have no response or task line. (Issue #351.)

Tests: `tests/netlog-netpdf.test.mjs` ("logPdf: an operator comment is its own row marked "Kommentar", …").

#### Scenario: Two comments between notes

- **WHEN** OE0QXA has a note at 18:01, the comments "Relais ausgefallen" and "Netz pausiert" follow, then a note of OE0QXA at 18:04
- **THEN** the bar says "2 Notizen · 2 Kommentare", and the PDF has OE0QXA, "Kommentar", "Kommentar", OE0QXA as four rows

## MODIFIED Requirements

### Requirement: Columns of the notes CSV

The notes CSV SHALL have one row for each live note and operator comment in recorded order, with 11 columns: date, time, time quality, round number, callsign, name, note text, response state ("offen" / "erledigt", "open" / "done"), prepared reply, after-net task state, and kind ("Notiz" / "note", "Kommentar" / "comment"). Empty cells: no response, no task, no station. (Issues #84, #351.)

Tests: `tests/netlog-export.test.mjs` ("notes CSV: …"); `tests/e2e/netlog.spec.mjs` ("export: …").

#### Scenario: Flagged note with a task

- **WHEN** a note of OE0QXA in round 1 is flagged with the reply "ask about the antenna" and has an open task
- **THEN** its row ends with `;1;OE0QXA;<name>;<text>;open;ask about the antenna;open;note`

#### Scenario: A comment

- **WHEN** round 2 has the comment "Relais ausgefallen"
- **THEN** its row ends with `;2;;;Relais ausgefallen;;;;Kommentar` (German) or `;2;;;Relais ausgefallen;;;;comment` (English)
