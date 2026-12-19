## MODIFIED Requirements

### Requirement: Characters on a printout

A printout SHALL print WinAnsi (German letters, `Š`, `œ`, "„", "–", "€") in Helvetica, and Latin Extended-A, -B and Additional (`č`, `Ł`, `ő`) in a font in the PDF. Text SHALL wrap at the printed widths. A decomposed letter prints composed; several blanks become one; the stored text does not change. (Issue #283.)

Tests: `tests/pdf.test.mjs` ("pdfRuns: …", "pdfWrap: …"); `tests/notfunk-paperpdf.test.mjs` ("formPdf and bookPdf: names …"); manual check: rendered PDFs (PR of #283).

#### Scenario: Name with other letters

- **WHEN** a message has `Frau Kovačić, Škodagasse 3, vermisst Herrn Łukasz Őry.` in the Inhalt and the operator prints the form and the book
- **THEN** the form and the book have `Frau Kovačić, Škodagasse 3, vermisst Herrn Łukasz Őry.`, with no "?"

#### Scenario: Long text with such names

- **WHEN** a long Inhalt with names such as `Kovačić` and `Đorđević` is printed
- **THEN** each line stays within its column, and no word is missing

## ADDED Requirements

### Requirement: A character without a glyph on a printout

A character that has no glyph in the fonts of a printout SHALL print as its code in brackets, for example `[U+65E5]` for `日`. It SHALL NOT print as "?" and SHALL NOT be left out. The stored text does not change. (Issue #283.)

Tests: `tests/pdf.test.mjs` ("pdfRuns: a character with no glyph prints as its code …"); `tests/notfunk-paperpdf.test.mjs` ("formPdf: a character with no glyph …").

#### Scenario: Character without a glyph

- **WHEN** a message has `Treffpunkt 日本 Haus` in the Inhalt and the operator prints the form
- **THEN** the form has `Treffpunkt [U+65E5][U+672C] Haus`, and the message on the page still has `Treffpunkt 日本 Haus`
