## ADDED Requirements

### Requirement: A comment takes no number

An operator comment SHALL NOT take a number, SHALL NOT leave a gap and SHALL NOT change the next number that the form shows. The station code SHALL stay changeable while the operation has comments and no message. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …").

#### Scenario: Comment between two messages

- **WHEN** W1-001 is saved, then a comment, then a message
- **THEN** the form shows "→ W1-002" before and after the comment, the message gets W1-002, and the summary says "2 Meldungen" with no gap

#### Scenario: The form of a comment

- **WHEN** the form is a comment
- **THEN** it shows "ohne Nummer" ("without a number") and the save button says "Kommentar speichern" ("save comment")
