## MODIFIED Requirements

### Requirement: Filter and search

The book SHALL have the six filters below. The search SHALL find its text in the number, reference, Funkstelle, subject, text, Von and An, in capital or small letters. Filter and search SHALL apply together. (Issue #201 for "noch weiterzugeben".)

Tests: `tests/notfunk-model.test.mjs` ("filters, replies, deleted messages hidden", "still to be passed on: …"); `tests/e2e/notfunk.spec.mjs` ("search, filter and a status step …", "forward from the status line and the row: …", "320 px: …").

#### Scenario: Filters

- **WHEN** the operator selects a filter
- **THEN** the book shows: "alle" ("all") all messages; "offen" ("open") those without a confirmed takeover or receipt, also if they are answered; "↓ Eingang" and "↑ Ausgang" one direction; "Notfall + Dringend" ("emergency and urgent") both priorities; "noch weiterzugeben" ("still to pass on") the incoming messages with no handover and no takeover recorded

#### Scenario: Search

- **WHEN** the operator types `strom` and one message has the subject `Strom`
- **THEN** the book shows only this message

#### Scenario: No match

- **WHEN** no message matches
- **THEN** the book says "Keine Meldung passt zum Filter." ("no message matches the filter")

## ADDED Requirements

### Requirement: Weiterleiten in the row

The row of each incoming message with no handover and no takeover recorded SHALL have a button "Weiterleiten" ("forward") next to its next step, also on the card on a phone. It SHALL open the forwarding of the message in the form, with the focus on An (see notfunk-messages). The button SHALL go when the handover is recorded. (Issue #201; SC 2.4.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line and the row: …"); `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: …").

#### Scenario: Forward from the row

- **WHEN** V1-003 is an Eingang that is not handed over, and the operator activates "Weiterleiten" in its row
- **THEN** the form is an Ausgang with "Weiterleitung von V1-003", and An has the focus
- **AND** a screen reader names the button "V1-003 weiterleiten"

#### Scenario: Handed over

- **WHEN** the forwarding of V1-001 is saved
- **THEN** the row of V1-001 has no "Weiterleiten" button

#### Scenario: Phone card

- **WHEN** the operator opens the book on a phone, and an Eingang is not handed over
- **THEN** its card shows "Weiterleiten", the next step and "PDF" inside the screen

### Requirement: Pass on after saving

After the save of a new incoming message with no handover recorded, the status line SHALL offer "Jetzt weiterleiten" ("forward now"), also with Alt+W (⌥W on a Mac) from any field. It SHALL open the forwarding of this message, with the focus on An. The offer SHALL go with the next message of the status line or when the operator leaves the Einsatz, and SHALL NOT move the focus. (Issue #201; SC 2.1.4, 4.1.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Save, then Alt+W

- **WHEN** the operator saves the Eingang V1-001 and presses Alt+W in "Von"
- **THEN** the form is an Ausgang with "Weiterleitung von V1-001", and An has the focus

#### Scenario: No offer for an Ausgang

- **WHEN** the operator saves an Ausgang
- **THEN** the status line has no "Jetzt weiterleiten"

#### Scenario: Another Einsatz

- **WHEN** the operator saves an Eingang, goes to "Einsätze" and opens another Einsatz
- **THEN** the status line has no "Jetzt weiterleiten", and Alt+W does nothing
