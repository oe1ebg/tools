## MODIFIED Requirements

### Requirement: The change of form hides no input

If the form has input, the tool SHALL NOT change between check-in and comment. It SHALL say what to do (WCAG 2.2 SC 3.3.3). A saved line SHALL stay what it is. A change of form by the operator SHALL remove an earlier refusal and keep other messages (SC 3.3.1).

Tests: `tests/e2e/confirm.spec.mjs` ("the form switches between check-in and operator comment", ""!" with other input typed is refused and keeps the input", "Backspace clears a refusal, not other messages").

#### Scenario: Half a check-in

- **WHEN** the note has text and the operator chooses "Kommentar"
- **THEN** the form stays a check-in and says "Für einen Kommentar erst diese Zeile speichern oder verwerfen (Esc)." (for a comment, first save or discard this line)

#### Scenario: Backspace after a refusal

- **WHEN** the comment has text, the operator chooses "Check-in" (refused), empties the text and presses Backspace
- **THEN** the form is a check-in and the status line no longer says "Erst den Kommentar speichern oder verwerfen (Esc)." (first save or discard the comment)
