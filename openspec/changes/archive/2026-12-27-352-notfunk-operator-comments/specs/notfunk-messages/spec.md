## ADDED Requirements

### Requirement: Operator comment

An operator comment SHALL be a line about the operation itself, for example "Pause" or "Notstrom läuft" ("emergency power runs"). It SHALL have a time, a text, a category or both, and the operator of the header when it was saved. It SHALL NOT have a number, a direction, a status or a Bezug. It SHALL NOT be in the summary, on the map, in the Bezug list or in a forwarding. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …").

#### Scenario: A comment during an exercise

- **WHEN** the operator saves the comment "Notstrom läuft" with the category "Technik" at 14:30
- **THEN** the comment has the time 14:30, the category, the text and the operator, and no number

### Requirement: A comment save is safe to retry

A new comment SHALL be saved in one step. A retry after a save whose result was lost SHALL NOT save it twice. A comment SHALL NOT be saved with a header that another tab has changed; the page SHALL take the stored header and save again. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs` ("a retried comment save stores one record; …").

#### Scenario: Header changed in another tab

- **WHEN** another tab changed the operator of the header, and this tab saves a comment
- **THEN** the comment is not saved with the old operator

### Requirement: Edit, delete and restore a comment

A comment SHALL be edited, deleted and restored as a message: an edit SHALL keep the version before it as a Fassung, a delete SHALL put it in "Gelöschte Meldungen" ("deleted messages"), from where it can be restored, and a change that another tab made since the comment was opened SHALL NOT be overwritten ("NICHT GESPEICHERT"). (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: edit …", "two tabs: a comment …").

#### Scenario: Correct a comment

- **WHEN** the operator changes the comment "Pause" to "Pause bis 15:00"
- **THEN** the book shows "Pause bis 15:00", and the view of the comment has the Fassung with "Pause"

#### Scenario: Comment changed in another tab

- **WHEN** the operator edits a comment in this tab, and another tab saves a change of the same comment first
- **THEN** this tab says "NICHT GESPEICHERT", the text of the operator stays in the form, and the comment keeps the change of the other tab

### Requirement: A saved entry keeps its kind

A saved comment SHALL stay a comment, and a saved message SHALL stay a message. While a saved entry is edited, the form SHALL refuse the change with "Ein gespeicherter Eintrag bleibt, was er ist (Meldung oder Kommentar)." ("a saved entry stays what it is, message or comment"). (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: edit keeps a version, …").

#### Scenario: A comment cannot become a message

- **WHEN** the operator edits a saved comment and activates "Meldung"
- **THEN** the form stays a comment and shows the refusal next to the switch

### Requirement: View of a comment

A comment SHALL open from its row in a view of its own, with the time, the category, the text, who saved it and when, its Fassungen, and the buttons "Bearbeiten" ("edit"), "Löschen" ("delete") or "Wiederherstellen" ("restore"). The view SHALL NOT offer a reply, a forwarding, a handover or a printout. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: edit keeps a version, …").

#### Scenario: Open a comment

- **WHEN** the operator activates the time of a comment in the book
- **THEN** the view "Kommentar" opens with "ohne Nummer" ("without a number") and without "Antwort erfassen" ("enter a reply")

### Requirement: A comment draft

A comment that is typed and not saved SHALL be kept as the draft of the operation, as a message is, and SHALL come back as a comment after a reload. A draft from an older version SHALL come back as a message. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: edit keeps a version, …"); `tests/notfunk-comments.test.mjs` ("the comment form: …").

#### Scenario: Reload during a comment

- **WHEN** the operator types the comment "Funkstille" and the page reloads
- **THEN** the form is a comment again with "Funkstille" and "ohne Nummer"
