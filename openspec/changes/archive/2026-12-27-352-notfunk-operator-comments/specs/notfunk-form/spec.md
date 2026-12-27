## ADDED Requirements

### Requirement: The form changes to a comment

"!" as the first character in "Von" ("from") or "Funkstelle" ("radio station") of a new message SHALL change the form to an operator comment and SHALL keep the text after the "!" as the comment text. The switch "Meldung | Kommentar" above the form SHALL do the same and show which one is on. The focus SHALL go to the comment text. After a save the form SHALL be a message again. (Issue #352; SC 4.1.2.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …", "comment: on an Ausgang …").

#### Scenario: "!" in Von

- **WHEN** the form is empty and the operator types `!Notstrom läuft` in "Von"
- **THEN** the form is "Neuer Kommentar" ("new comment") with the text "Notstrom läuft", and the focus is in the text

#### Scenario: "!" in Funkstelle

- **WHEN** the form is empty and the operator types `!` in "Funkstelle"
- **THEN** the form is a comment with an empty text

#### Scenario: Ausgang with the own post

- **WHEN** the form is a new Ausgang with only the own post "Stab" in "Von", and the operator activates "Kommentar", types `!x` in "Funkstelle", or types `!` over "Stab"
- **THEN** the form is a comment each time, and "Stab" is not in the comment text

### Requirement: A comment keeps the choices for the next message

The choices made for the message before the comment (direction, transmission, type, priority, read-back, kind of reference) and the own post SHALL stay for the next message, after the comment is saved and after a change back. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: the priority and the other choices …").

#### Scenario: Priority chosen before a comment

- **WHEN** the operator selects "Notfall" ("emergency"), types `!Strom` in "Von" and saves the comment, or goes back without a save
- **THEN** the form is a message with "Notfall" selected; after the next message is saved, the priority is "Routine"

### Requirement: The fields of a comment form

A comment form SHALL show the time, the comment text and the categories, and SHALL hide the fields of a message. Its border SHALL be dashed. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …").

#### Scenario: Comment form

- **WHEN** the form is a comment
- **THEN** "Von", "An", "Betreff" and "Inhalt" are not shown, and "Zeit", "Kommentar" and "Kategorie" are shown

### Requirement: A change of the form never hides input

A change between message and comment SHALL be refused while the form has input of the other kind. The refusal SHALL say why next to the field where "!" was typed, or next to the switch, and SHALL be brought into view; the focus SHALL stay. A refused "!" SHALL be removed and the text after it SHALL stay. (Issue #352; SC 3.3.1, 4.1.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …").

#### Scenario: A subject is typed

- **WHEN** the subject is "Diesel" and the operator types `!` in "Von"
- **THEN** the form stays a message, "Von" is empty, the subject is "Diesel", the refusal is under "Von" and in view, and the focus is in "Von"

#### Scenario: Funkstelle with its list of stations

- **WHEN** a station was used before, the subject is "Diesel", and the operator types `!` in "Funkstelle"
- **THEN** the list of stations used before closes, and the refusal under "Funkstelle" is not covered

#### Scenario: Field at the edge of the screen

- **WHEN** the subject is "Diesel", the field is just above the save row that stays at the bottom of a phone screen, or partly under the page header, and the operator types `!` in the field
- **THEN** the page scrolls until the save row and the page header do not cover the refusal, and the focus stays in the field

#### Scenario: Texts of the refusal

- **WHEN** a change is refused
- **THEN** the text is one of these:

| Case | German | English |
| --- | --- | --- |
| message input, "!" or "Kommentar" | "Für einen Kommentar erst diese Meldung speichern oder verwerfen (Esc)." | "For a comment, first save or discard this message (Esc)." |
| comment input, "Meldung" | "Erst den Kommentar speichern oder verwerfen (Esc)." | "First save or discard the comment (Esc)." |

### Requirement: Back from an empty comment

Backspace in the empty comment text with no category, and Esc in an empty comment, SHALL change the form back to a message with the focus in "Von". Esc SHALL NOT ask then, also when the message has a direction, a priority or an own post. A comment with input SHALL be discarded as a message is: Esc asks first. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …", "comment: Esc in an empty comment …").

#### Scenario: Backspace back

- **WHEN** the operator typed `!` in "Funkstelle" and then presses Backspace
- **THEN** the form is a message again, and the focus is in "Von"

#### Scenario: Esc back on an Ausgang

- **WHEN** the form is a new Ausgang with the own post "Stab" in "Von", and the operator activates "Kommentar" and presses Esc
- **THEN** the form is a message again without a question, still an Ausgang with "Stab" in "Von"

### Requirement: Category of a comment

A comment SHALL have one of these categories or none: "Frequenzwechsel", "Schichtwechsel / Übergabe", "Unterbrechung", "Technik", "Sonstiges", the same as in Confirm. In the category group the digits 1 to 5 SHALL select a category, and Backspace or Delete SHALL clear it. (Issue #352; SC 2.1.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …").

#### Scenario: Category by its digit

- **WHEN** the focus is in the category group and the operator presses `4`
- **THEN** "Technik" is selected

### Requirement: A comment needs a text or a category

A comment without a text and without a category SHALL NOT be saved; the form SHALL say "Kommentartext oder Kategorie fehlt" ("comment text or category is missing") at the comment text. A time that cannot be read SHALL be refused as for a message. The text SHALL be kept verbatim, as the Inhalt of a message, with the same length limit. (Issue #352; SC 3.3.1.)

Tests: `tests/notfunk-comments.test.mjs` ("a comment: …", "the comment form: …").

#### Scenario: Only a category

- **WHEN** the operator selects "Unterbrechung" and types no text
- **THEN** the comment is saved
