## ADDED Requirements

### Requirement: A comment in the book

The book SHALL show an operator comment at its time as a band over the full row, with the word "Kommentar" ("comment") in text, the category, the whole text, and the operator if not the one of the header. Its time SHALL open it. The word and dashed lines SHALL mark the band, not colour alone. Deleted comments SHALL NOT be shown. Comments SHALL NOT be in the summary or on the map. (Issue #352; SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs`; `tests/notfunk-comments.test.mjs`.

#### Scenario: Band between two messages

- **WHEN** W1-001 has 14:07, the comment "Notstrom läuft" 14:30 and W1-002 15:00
- **THEN** the book shows W1-002, the band "Kommentar … Notstrom läuft", and W1-001, in this order, and the summary says "2 Meldungen"

### Requirement: Filter and search with comments

Comments SHALL be in the book with the filter "alle" ("all") only. The search SHALL find them in the text, the category, the operator and the word "Kommentar". (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …").

#### Scenario: Another filter

- **WHEN** the operator selects "offen" ("open")
- **THEN** the band is not in the book

#### Scenario: Search

- **WHEN** the operator types `notstrom`
- **THEN** the book shows the band and no message

### Requirement: Comments in the CSV

"Geschäftsbuch (CSV)" SHALL have operator comments only when the box "mit Operator-Kommentaren" next to the button is set; the box is off after each load. Then the file SHALL have a row for each comment that is not deleted,: "Kommentar" in "Art", the category in "Betreff", the text in "Inhalt", the date and times, "Aufgenommen von", "Erfasst" and "Übung"; the other cells empty. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Comments only on request

- **WHEN** the operation has the comment "Notstrom läuft" with the category "Technik", and the operator downloads the CSV first without the box and then with it
- **THEN** the first file has no comment row; the second one has the row with "Technik", "Notstrom läuft" and "Kommentar" between the messages before and after it
