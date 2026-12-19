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

### Requirement: A forwarding does not replace typed input

When the form has input or an edit is open, a forwarding SHALL NOT change the form. The form status line SHALL say "<number> nicht weitergeleitet: Im Formular steht eine Eingabe. Erst speichern oder verwerfen, dann weiterleiten." ("<number> not forwarded: the form has input. Save or discard it first, then forward."). This applies to the row, the status line, Alt+W and the view of the message. (Issue #201; SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Typed input stays

- **WHEN** the form has the subject `halb getippt`, and the operator activates "Weiterleiten" in the row of V1-003 or presses Alt+W
- **THEN** the subject is still `halb getippt`, the form is no forwarding, and the form status line says "V1-003 nicht weitergeleitet: …"
