## ADDED Requirements

### Requirement: The first forwarding starts from the default Leitstelle

Without a last forwarding, an empty An and the Übermittlung SHALL come from the default Leitstelle of the operation. Its frequency and relay SHALL go together: if neither is set, both SHALL be those of a new message. (Issue #326; SC 3.3.7.)

Tests: `tests/notfunk-form.test.mjs` ("default Leitstelle: …"); `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …").

#### Scenario: First forwarding with a default Leitstelle

- **WHEN** the operation has the default Leitstelle `Leitstelle`, Funkstelle `OE1ELS`, `438,950` and no forwarding, and the operator forwards an Eingang for the own post
- **THEN** the form has An `Leitstelle`, Funk, `438,950` and `OE1ELS`

#### Scenario: Other addressee on the first forwarding

- **WHEN** the operation has a default Leitstelle and no forwarding, and the operator forwards an Eingang for `K-Vorsorge Floridsdorf`
- **THEN** An is `K-Vorsorge Floridsdorf`, and the Übermittlung is that of the default Leitstelle

#### Scenario: Default frequency without a relay

- **WHEN** the own station uses the relay `OE1XUU`, and the default Leitstelle has the frequency `145,500` and no relay
- **THEN** the first forwarding has `145,500` and no relay

## MODIFIED Requirements

### Requirement: A forwarding starts from the last one

When the An of a forwarding is empty, it SHALL be the An of the last forwarding of the operation. The Übermittlung (channel, frequency, relay, Funkstelle) SHALL be that of the last forwarding, else of the default Leitstelle, else of a new message. All values stay editable. (Issue #201; SC 3.3.7.)

Tests: `tests/notfunk-form.test.mjs` ("forward: An and the way on …", "default Leitstelle: …"); `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Second forwarding is prefilled

- **WHEN** the operator forwarded V1-001 to `Leitstelle` by Funk on `438,950` to the Funkstelle `OE1ELS`, and now forwards V1-003, which is for the own post
- **THEN** the form has An `Leitstelle`, Funk, `438,950` and `OE1ELS`

#### Scenario: Addressee of the Eingang

- **WHEN** the last forwarding went to `Leitstelle`, and the operator forwards an Eingang for `K-Vorsorge Floridsdorf`
- **THEN** An is `K-Vorsorge Floridsdorf`, and the Übermittlung is that of the last forwarding

#### Scenario: The last forwarding ranks above the default

- **WHEN** the operation has the default Leitstelle `Leitstelle`, and its last forwarding went to `Meldesammelstelle` by Melder
- **THEN** the next forwarding has An `Meldesammelstelle` and Melder, and no Funkstelle
