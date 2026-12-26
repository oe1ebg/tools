## ADDED Requirements

### Requirement: The comment switch of the check-in forms

The check-in box and the add line of Net Control SHALL each have the switch "Check-in | Kommentar" ("Check-in | Comment"), with the state of each button (`aria-pressed`, WCAG 2.2 SC 4.1.2). "!" as the first character of the callsign SHALL change the form to a comment, keep the text after the "!" in the comment field and put the focus there. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …", "operator comment from the add line of Net Control; …").

#### Scenario: "!" in the check-in box

- **WHEN** the operator types "!Repeater" in the empty callsign of the check-in box
- **THEN** the form is a comment with the text "Repeater", "Kommentar" is pressed, and the focus is in the comment field

### Requirement: The switch never hides input

With other input (a name; in the add line also "me", "NCS", a status not active), the form SHALL stay and say "Für einen Kommentar erst diese Station eintragen oder die Felder leeren." ("For a comment, first add this station or clear the fields."). From a comment with text: "Erst den Kommentar speichern oder seinen Text löschen." ("First save the comment or delete its text."). (#351, SC 3.3.3.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box …", "… add line …").

#### Scenario: A name is typed

- **WHEN** the name field has "Jonas" and the operator types "!" in the callsign
- **THEN** the form stays a check-in, the name stays, and the line under the switch says "Für einen Kommentar erst diese Station eintragen oder die Felder leeren."

#### Scenario: NCS ticked, then "!"

- **WHEN** "NCS" is ticked in the add line and the operator types "!" in the callsign
- **THEN** the line stays a check-in and says the same

### Requirement: Backspace in an empty comment

Backspace in the empty comment field SHALL change the form back to the check-in and put the focus in the callsign. A change of form by the operator SHALL remove an earlier refusal. (Issue #351; WCAG 2.2 SC 3.3.1.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …").

#### Scenario: Backspace back

- **WHEN** the comment field is empty and the operator presses Backspace
- **THEN** the form is a check-in and the focus is in the callsign

### Requirement: Saving a comment from a check-in form

Enter or "Kommentar speichern" ("Save comment") SHALL save the comment in the current round; then the form SHALL be a check-in with the focus in the callsign. An empty comment SHALL NOT be saved: "Ein leerer Kommentar wird nicht gespeichert: zuerst den Text eingeben." ("An empty comment is not saved: type the text first."). (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …").

#### Scenario: Save

- **WHEN** the comment field has "Repeater is down" and the operator presses Enter
- **THEN** the Continuous Log has the comment, no station is added, and the focus is in the callsign of the check-in

### Requirement: A comment draft of a check-in form

The text of a comment form SHALL be a draft until it is saved. When the session opens with such a draft, the form SHALL be a comment with the text. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the add line of Net Control; a draft of it comes back after a reload").

#### Scenario: Draft after a reload

- **WHEN** the add line of Net Control has the comment "Netz pausiert" and the page reloads
- **THEN** the add line is a comment with "Netz pausiert"
