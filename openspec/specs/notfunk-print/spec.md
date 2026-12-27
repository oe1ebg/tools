# notfunk-print Specification

## Purpose

This capability covers the three printouts of the Notfunk-Meldebuch. They are the filled Meldeaufnahmeformular of one message, the same form empty ("Vordruck"), and the message book for a time range. The staff works with paper, so a printout must be the same on each device, be readable without colour, and say when something is shortened.

The layout of the form follows the message format, which is **provisional**, see [notfunk-form](../notfunk-form/spec.md).

Scope: Notfunk, also as the single file `notfunk-offline.html`. How the panel for the print range opens is in [notfunk-panels](../notfunk-panels/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Each printout is a PDF of the tool

Each printout SHALL be a PDF that the tool writes without a network, not a print of the page. The PDF SHALL open in a new tab. If the browser blocks the tab, the file SHALL be downloaded. The operator prints it and selects the number of copies in the PDF viewer.

Tests: `tests/e2e/notfunk.spec.mjs` ("print: …"); `tests/notfunk-paperpdf.test.mjs`. The download: no test.

#### Scenario: Print a message

- **WHEN** the operator activates "PDF" in a row of the book, or "Ausdruck / PDF" ("printout") in the view of the message
- **THEN** a PDF with the filled form opens in a new tab, and the page stays as it is

### Requirement: Content of the form

The form SHALL be A4 portrait with the fields of the message in the order below, after the E-31 form. The footer SHALL have the status, the print time and "Fassung n" ("version n"). (E-31; SKKM 4.10.1.)

Tests: `tests/notfunk-form.test.mjs` ("Meldeaufnahmeformular: …"); `tests/notfunk-paperpdf.test.mjs` ("formPdf: values in the cells, …").

#### Scenario: Order on the page

- **WHEN** the operator prints a message
- **THEN** the page has these parts from top to bottom:

1. direction and number
2. the header of the operation
3. the block of the Meldesammelstelle
4. time and priority
5. channel
6. type
7. Von and An with Funkstelle and Verteiler
8. Betreff, Ort and Bezug
9. the Inhalt
10. read-back, Stichzeit and origin
11. "Aufgenommen von" and remarks
12. the handover (Eingang) or the transmission (Ausgang)

#### Scenario: Message that was edited once

- **WHEN** a message has one earlier Fassung
- **THEN** its form says "Fassung 2"

#### Scenario: Header after a change of shift

- **WHEN** OE1EBG saved a message, the operator of the operation is now OE3XYZ, and the message is printed
- **THEN** the head has OE3XYZ, because it is the header of the operation at the time of the print
- **AND** "Aufgenommen von" ("taken by") has OE1EBG
- **AND** the frequency and the relay of the message itself are not on the form

#### Scenario: Channel Fax

- **WHEN** the channel of the message is Fax
- **THEN** the option "anders" is chosen and says "anders: Fax"

#### Scenario: Deleted message

- **WHEN** a deleted message is printed
- **THEN** the form says "gelöscht" ("deleted") below the number

### Requirement: Chosen options are readable without colour

The form SHALL be white with thin black lines and no filled areas except the chosen circles. A chosen option SHALL be a filled circle with a bold word. The chosen direction SHALL have a thick frame and a cross, and the other one SHALL be pale. The read-back and the confirmed takeover are squares with a cross. (SC 1.4.1.)

Tests: `tests/notfunk-paperpdf.test.mjs` ("formPdf: values in the cells, …", "formPdf: outgoing message, …").

#### Scenario: Emergency on a black-and-white printer

- **WHEN** a message with the priority Notfall is printed
- **THEN** the circle before "Notfall" is filled, the word is bold, and the other two circles are empty

### Requirement: The block of the Meldesammelstelle

The form SHALL have a dashed block "Nur von der Meldesammelstelle auszufüllen" ("only for the registry of the staff") with Referenz / Geschäftsbuch-Nr., Federführend (leading), Mitwirkend (contributing) and Zur Kenntnis (for information). The tool SHALL fill in only the reference, if it is recorded. (SKKM 4.9.)

Tests: `tests/notfunk-paperpdf.test.mjs` ("formPdf: values in the cells, …"); `tests/notfunk-form.test.mjs` ("Meldeaufnahmeformular: …").

#### Scenario: No reference yet

- **WHEN** a message without a reference is printed
- **THEN** all four lines of the block are empty

### Requirement: A long text continues on more pages

The Inhalt SHALL be set in the largest of 12, 11, 10.5 and 10 pt that fits the first page. A text that does not fit at 10 pt SHALL continue on further pages, and the first page SHALL say "Fortsetzung auf Seite 2" ("continued on page 2"). Each further page SHALL have the number, the subject and "Fortsetzung, Seite n von N".

Tests: `tests/notfunk-paperpdf.test.mjs` ("formPdf: a long text …").

#### Scenario: Text of 70 lines

- **WHEN** a message with 70 long lines is printed
- **THEN** all lines are in the PDF, in their order, and each page has the number of the message

### Requirement: Shortened values are given in full

A value of the message that does not fit its cell SHALL be set smaller, then shortened with "…". Such a value SHALL be given in full on the last page under "Vollständige Angaben (auf Seite 1 gekürzt)" ("full values"). This does not hold for the header of the operation. Its name is shortened without a repeat, and a very long location runs over the edge of the page.

Tests: `tests/notfunk-paperpdf.test.mjs` ("formPdf: single-line values …"). The header of the operation: no test.

#### Scenario: Long subject

- **WHEN** the subject is longer than its cell
- **THEN** page 1 has the start with "…" and "Gekürzte Angaben: vollständig auf Seite 2" ("shortened values: in full on page 2"), and page 2 has the whole subject

### Requirement: The empty form

"Leeres Formular (PDF)" ("empty form") SHALL give one page with the fields and words of the filled form and nothing filled in, except the name of the operation, the mark "ÜBUNG" and the print date. The lines for the Inhalt SHALL be at least 10 mm apart. Each option SHALL be a box with its word, to cross by hand.

Tests: `tests/notfunk-paperpdf.test.mjs` ("blankFormPdf: …"); `tests/notfunk-form.test.mjs` ("blank form: nothing ticked, …"); `tests/e2e/notfunk.spec.mjs` ("print: the empty form …").

#### Scenario: From the list of operations

- **WHEN** the operator activates "Leeres Formular (PDF)" with no operation open
- **THEN** the PDF has no name of an operation

### Requirement: Characters on a printout

A printout SHALL print WinAnsi (German letters, `Š`, `œ`, "„", "–", "€") in Helvetica, and Latin Extended-A, -B and Additional (`č`, `Ł`, `ő`) in a font in the PDF. Text SHALL wrap at the printed widths. A decomposed letter prints composed, and several blanks become one. The stored text does not change. (Issue #283.)

Tests: `tests/pdf.test.mjs` ("pdfRuns: …", "pdfWrap: …"); `tests/notfunk-paperpdf.test.mjs` ("formPdf and bookPdf: names …"); manual check: rendered PDFs (PR of #283).

#### Scenario: Name with other letters

- **WHEN** a message has `Frau Kovačić, Škodagasse 3, vermisst Herrn Łukasz Őry.` in the Inhalt and the operator prints the form and the book
- **THEN** the form and the book have `Frau Kovačić, Škodagasse 3, vermisst Herrn Łukasz Őry.`, with no "?"

#### Scenario: Long text with such names

- **WHEN** a long Inhalt with names such as `Kovačić` and `Đorđević` is printed
- **THEN** each line stays within its column, and no word is missing

### Requirement: The printed book

"Meldebuch als PDF" ("message book as PDF") SHALL give an A4 landscape table, the oldest message first, without deleted ones. The filter has no effect. It SHALL have the whole text of each message. Each page SHALL have the header of the operation, the range, the column names and "Seite n von N" ("page n of N").

Tests: `tests/notfunk-paperpdf.test.mjs` ("bookPdf: …"); `tests/notfunk-form.test.mjs` ("Meldebuch printout: …"); `tests/e2e/notfunk.spec.mjs` ("print: the book …").

#### Scenario: Row longer than a page

- **WHEN** a message does not fit on one page
- **THEN** it continues on the next page with its number and "Fortsetzung" ("continued"), and no word is missing

#### Scenario: No message in the range

- **WHEN** no message is in the range
- **THEN** the PDF has one page that says "Keine Meldungen in diesem Zeitraum." ("no messages in this time")

#### Scenario: Emergency in the book

- **WHEN** a message has the priority Notfall or Dringend
- **THEN** its row has the word as a coloured label and a frame, thick for Notfall and thinner for Dringend
- **AND** the row of a Notfall also has a tint
- **AND** the word and the frame say it without colour

#### Scenario: Time of the status

- **WHEN** a message was answered, and its handover was recorded later
- **THEN** the row says "beantwortet" with the time and the operator of the handover, as in the book on the page

#### Scenario: Long header of the operation

- **WHEN** a field of the header, for example the location, does not fit the line
- **THEN** this field is not on the page, and the PDF does not say so

### Requirement: The range of the printed book

The operator SHALL set the start and the end of the range with a date, a time or both. An empty bound is open. A bound that does not exist or cannot be read SHALL be refused with a text and without a PDF. The bounds are compared with the stored time, which has seconds.

Tests: `tests/notfunk-form.test.mjs` ("printed range: …", "Meldebuch printout: …"); `tests/e2e/notfunk.spec.mjs` ("print: the book opens …").

#### Scenario: Kinds of bounds

- **WHEN** the operator sets the bounds
- **THEN** a date alone means the whole day, a time alone means today, and both empty means the whole operation with "(gesamter Einsatz)" in the range

#### Scenario: End of the range with a time

- **WHEN** "Bis" ("to") is 14:07
- **AND** one message was typed with 14:07, and another one was saved at 14:07:30 with both time fields empty
- **THEN** the PDF has the first one and not the second one

#### Scenario: Time that does not exist

- **WHEN** "Von" ("from") is 2026-03-29 02:30
- **THEN** the panel says "Diese Zeit gibt es nicht (Zeitumstellung?)." ("this time does not exist, change of the clock?"), and no PDF opens

### Requirement: Times on a printout

All times on a printout SHALL be in Austrian local time. The filled form and each page of the book SHALL say "Zeiten in Ortszeit Wien" ("times in Vienna local time"). (Issue #153.)

Tests: `tests/notfunk-times.test.mjs` ("messages stored in the repeated hour …"); `tests/notfunk-model.test.mjs` ("time formats: …"). The text on the page: no test.

#### Scenario: Message from the afternoon

- **WHEN** a message with the stored time `2026-10-05T12:07:00Z` is printed
- **THEN** the form has `2026-10-05` and `14:07`

### Requirement: Exercises are marked on each page

Each page of a printout SHALL have "ÜBUNG" ("exercise") in its head and in its footer, if the operation is marked as an exercise. "ÜBUNG" SHALL be in a frame. The mark at the time of the print counts. This applies to the form, the empty form and the book. The text of the message SHALL stay as it is stored. (Issue #186.)

Tests: `tests/notfunk-paperpdf.test.mjs` ("Übung: …"); `tests/e2e/notfunk.spec.mjs` ("Übung: header mark and reminder; …").

#### Scenario: Long message in an exercise

- **WHEN** a message with three pages is printed in an operation marked "Übung"
- **THEN** all three pages have "ÜBUNG" in the head and in the footer

### Requirement: File names

The names of the downloads SHALL start with `meldebuch-`, the station code and the date of the download in UTC. If a PDF opens in a tab, the viewer can give it another name.

Tests: `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV", the CSV only). The other names: no test.

#### Scenario: Names

- **WHEN** the operator downloads files on 2026-10-05 in an operation with the code `W1`
- **THEN** they are `meldebuch-W1-2026-10-05_W1-007.pdf` (form), `…_Meldebuch.pdf` (book), `…_Vordruck.pdf` (empty form), `meldebuch-W1-2026-10-05.csv` and `…-sicherung.json` (backup)
- **AND** the empty form without an operation is `Notfunk_Vordruck.pdf`

#### Scenario: Shortly after midnight

- **WHEN** it is 00:30 on 2026-10-06 in Vienna
- **THEN** the names have `2026-10-05`

### Requirement: A character without a glyph on a printout

A character that has no glyph in the fonts of a printout SHALL print as its code in brackets, for example `[U+65E5]` for `日`. It SHALL NOT print as "?" and SHALL NOT be left out. The stored text does not change. (Issue #283.)

Tests: `tests/pdf.test.mjs` ("pdfRuns: a character with no glyph prints as its code …"); `tests/notfunk-paperpdf.test.mjs` ("formPdf: a character with no glyph …").

#### Scenario: Character without a glyph

- **WHEN** a message has `Treffpunkt 日本 Haus` in the Inhalt and the operator prints the form
- **THEN** the form has `Treffpunkt [U+65E5][U+672C] Haus`, and the message on the page still has `Treffpunkt 日本 Haus`

### Requirement: Comments in the printed book

The printed book SHALL have the operator comments of the chosen range at their time, without deleted ones. Each comment SHALL be a light grey band over the columns after the first one. The first column SHALL have "KOMMENTAR" ("comment"), the date and the time. The band SHALL have the category, the whole text and the operator. The comments SHALL NOT change the range that the page shows. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Comment in the range

- **WHEN** the range ends at 15:00, and one comment has 14:30 and another one 16:00
- **THEN** the PDF has the band of the comment of 14:30 between the messages around it, and not the one of 16:00

#### Scenario: Long comment

- **WHEN** a comment does not fit on one page
- **THEN** it continues on the next page with "KOMMENTAR" and "Fortsetzung" ("continued"), and no word is missing
