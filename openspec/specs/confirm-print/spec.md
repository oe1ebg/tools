# confirm-print Specification

## Purpose

This capability covers the log on paper, and an empty form to write on when there is no device. A station files the printed log or gives it to an authority, so it must be complete and clear in black and white.

Scope: Confirm. The menus are in [confirm-menus](../confirm-menus/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Print the log as a PDF

"Drucken" (print) SHALL make a PDF of the whole log in A4 landscape and SHALL open it in a new tab. If the browser blocks the tab, the file SHALL be downloaded. This SHALL work without a network.

Tests: `tests/e2e/confirm.spec.mjs` ("Drucken opens the log as a PDF, oldest first"); `tests/confirm-logpdf.test.mjs` ("structure: A4 landscape …"). Blocked tab: no test.

#### Scenario: Print

- **WHEN** the operator chooses "Drucken" in the menu "Exportieren" (export)
- **THEN** a new tab shows the PDF

### Requirement: Lines of the printed log

The PDF SHALL have all check-ins and comments that are not deleted, the oldest first. It SHALL have the columns number, time, callsign, the fields of the template, repeater and note. A repeated check-in SHALL have its count. A log without lines SHALL say so.

Tests: `tests/confirm-logpdf.test.mjs` ("rows oldest first, deleted lines left out, a check-in number shows", "direct operation: …", "template ${tpl.key}: …").

#### Scenario: Deleted line

- **WHEN** the log has 3 lines and one of them is deleted
- **THEN** the PDF has 2 lines

### Requirement: Head and foot of each page

Each page SHALL have the title, the template, the Betrieb and the period of the log. It SHALL also have the zone of the times and the time of the print. At the bottom each page SHALL have "Seite x von y" (page x of y). So a single sheet stays clear.

Tests: `tests/confirm-logpdf.test.mjs` ("header on every page with all Betrieb fields, range, zone, template; …", "local time mode states the zone").

#### Scenario: Log with 60 lines

- **WHEN** the PDF has 3 pages
- **THEN** the second page has the title and the Betrieb again and "Seite 2 von 3"

### Requirement: Nothing is cut

The tool SHALL print notes and comments completely. A row that does not fit on the page SHALL continue on the next page with its number.

Tests: `tests/confirm-logpdf.test.mjs` ("a long note is wrapped and complete, and a long row continues on the next page").

#### Scenario: Long note

- **WHEN** a note is longer than a page
- **THEN** the next page goes on with the note, and all of its words are on paper

### Requirement: Clear in black and white

The paper SHALL NOT use colour only (WCAG 2.2 SC 1.4.1). A comment SHALL have a bar and its category in capital letters. The repeater of a line SHALL have a dashed frame and the word "abweichend" (different) if the line:

- has its own repeater
- came in direct while the Betrieb uses a repeater, or the opposite

A siren grade SHALL be a digit.

Tests: `tests/confirm-logpdf.test.mjs` ("a comment is a full-width row …", "a Relais that differs from the Betrieb is framed and said in words").

#### Scenario: Other repeater

- **WHEN** the Betrieb has OE1XUU and the operator chose OE3XYZ for one line
- **THEN** that line has OE3XYZ in a dashed frame with "abweichend"

### Requirement: Empty form for paper

"Leerformular" (empty form) SHALL make a PDF with one A4 landscape page for a template, for a net without a device. It SHALL have the columns of the template and 15 empty lines, and nothing from a log. The operator SHALL get it from the list of logs for each template, and from a log for its own template. The menu is in the spec `confirm-menus`.

Tests: `tests/confirm-paperpdf.test.mjs`; `tests/e2e/confirm.spec.mjs` ("the empty form (Leerformular) opens a one-page PDF").

#### Scenario: Form for the test alarm

- **WHEN** the operator chooses the form for "Zivilschutz-Probealarm"
- **THEN** each line has boxes from 1 to 5 for the three siren questions, and "ok", "fehlt" (missing) and "Handy" (phone) for the AT-Alert
