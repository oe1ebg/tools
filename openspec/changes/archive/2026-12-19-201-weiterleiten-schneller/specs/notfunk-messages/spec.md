## MODIFIED Requirements

### Requirement: An incoming message can be forwarded

"Weiterleiten" ("forward") SHALL be offered for incoming messages only, in their view, book row and the status line. It SHALL fill the form with a new Ausgang that has the same Von, Betreff, verbatim Inhalt, type, priority, Ort and Verteiler, and the reference "Weiterleitung von". An SHALL be the old addressee, unless that was the own post. (Issues #185, #201.)

Tests: `tests/notfunk-form.test.mjs` ("forward: …"); `tests/e2e/notfunk.spec.mjs` ("forward: …", "forward from the status line …").

#### Scenario: Origin of a forwarded message

- **WHEN** the operator forwards a message without an origin, heard from OE1ABC at 14:07
- **THEN** the form has Ursprungsstation `OE1ABC` and Aufgabezeit `14:07`; a message with an origin keeps it

## ADDED Requirements

### Requirement: A forwarding starts from the last one

When the An of a forwarding is empty, it SHALL be the An of the last forwarding of the operation. The Übermittlung (channel, frequency, relay, Funkstelle) SHALL be that of the last forwarding, else that of a new message. All values stay editable. (Issue #201; SC 3.3.7.)

Tests: `tests/notfunk-form.test.mjs` ("forward: An and the way on …"); `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Second forwarding is prefilled

- **WHEN** the operator forwarded V1-001 to `Leitstelle` by Funk on `438,950` to the Funkstelle `OE1ELS`, and now forwards V1-003, which is for the own post
- **THEN** the form has An `Leitstelle`, Funk, `438,950` and `OE1ELS`

#### Scenario: Addressee of the Eingang

- **WHEN** the last forwarding went to `Leitstelle`, and the operator forwards an Eingang for `K-Vorsorge Floridsdorf`
- **THEN** An is `K-Vorsorge Floridsdorf`, and the Übermittlung is that of the last forwarding

### Requirement: A forwarding keeps typed input

When the form has input, a forwarding SHALL replace it, and "Rückgängig" ("undo") in the form status line SHALL bring the input back, and an edit with it. (Issue #201; SC 3.3.4, 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …"). With an edit: no test.

#### Scenario: Form with input is replaced, Rückgängig brings it back

- **WHEN** the form has the subject `halb getippt`, and the operator forwards V1-003 from its row
- **THEN** the form is the forwarding of V1-003, and the form status line says "Eingabe ersetzt." ("input replaced") with "Rückgängig"
- **AND** "Rückgängig" brings back the subject `halb getippt`
