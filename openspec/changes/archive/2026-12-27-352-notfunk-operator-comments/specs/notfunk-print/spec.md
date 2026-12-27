## ADDED Requirements

### Requirement: Comments in the printed book

The printed book SHALL have the operator comments of the chosen range at their time, without deleted ones. Each comment SHALL be a light grey band over the columns after the first one, with "KOMMENTAR" ("comment"), the date and the time in the first column, and the category, the whole text and the operator in the band. The comments SHALL NOT change the range that the page shows. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Comment in the range

- **WHEN** the range ends at 15:00, and one comment has 14:30 and another one 16:00
- **THEN** the PDF has the band of the comment of 14:30 between the messages around it, and not the one of 16:00

#### Scenario: Long comment

- **WHEN** a comment does not fit on one page
- **THEN** it continues on the next page with "KOMMENTAR" and "Fortsetzung" ("continued"), and no word is missing
