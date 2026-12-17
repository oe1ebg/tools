## MODIFIED Requirements

### Requirement: The next message keeps the way

After a save or a discard the form SHALL keep the direction, the channel, the frequency and the relay for the next message. After an edit the frequency and the relay SHALL be those of the operation. All other fields SHALL go back to their defaults. After a save, "Von" SHALL have the focus. (SC 3.3.7; issue #282.)

Tests: `tests/e2e/notfunk.spec.mjs` ("two tabs: typed text …", "after an edit, …"). The others: no test.

#### Scenario: Two messages by telephone

- **WHEN** the operator saves an outgoing message with the channel Telefon
- **THEN** the form has Ausgang and Telefon, and the subject and the text are empty

#### Scenario: Next message after an edit

- **WHEN** the operation has the frequency `438,950`, and the operator edits W1-001, which has `145,500`, and saves or discards the edit
- **THEN** the form for the next message has `438,950`, and W1-001 still has `145.500`
