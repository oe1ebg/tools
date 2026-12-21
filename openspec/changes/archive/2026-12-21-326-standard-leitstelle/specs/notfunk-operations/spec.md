## ADDED Requirements

### Requirement: An operation can have a default Leitstelle

The form for a new operation and the panel "Einsatz" SHALL have the optional group "Standard-Leitstelle (für „Weiterleiten“)" ("default Leitstelle, for forwarding") with "Leitstelle", "Funkstelle", "Frequenz MHz" and "Relais". In the panel each field SHALL be stored when the operator leaves it. (Issue #326; SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …"; for Rückgängig "Einsatz panel: …").

#### Scenario: Set in the panel

- **WHEN** the operator types `438,95` in "Frequenz MHz" of the default Leitstelle and leaves the field
- **THEN** the field shows `438,950`, the status line says "Einsatz geändert: Leitstelle: Frequenz" ("operation changed: …"), and after a reload the field still has the value

#### Scenario: Rückgängig

- **WHEN** the operator changes the default Leitstelle in the panel and activates "Rückgängig"
- **THEN** its fields have the values from the opening of the panel

#### Scenario: Pick a relay

- **WHEN** the operator picks a relay in the default Leitstelle
- **THEN** the frequency of the default Leitstelle is that of the relay, and the frequency of the own station stays

### Requirement: The default Leitstelle changes only forwardings

The default Leitstelle SHALL be separate from "Für Stelle" and SHALL NOT fill in any message that is not a forwarding. A change of the default SHALL NOT change a forwarding that is open in the form. The default SHALL NOT be on printouts or in the CSV. (Issue #326.)

Tests: `tests/notfunk-form.test.mjs` ("default Leitstelle: …"); `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …"). Printouts and CSV: no test.

#### Scenario: "Für Stelle" stays the addressee of the Eingänge

- **WHEN** the operation has "Für Stelle" `Stab` and the default Leitstelle `Leitstelle`, and the operator starts a new Eingang
- **THEN** An is `Stab`

#### Scenario: Default changed while a forwarding is open

- **WHEN** a forwarding is in the form with An `Leitstelle`, and the operator changes the default to `Leitstelle 2`
- **THEN** An of the form is still `Leitstelle`

## MODIFIED Requirements

### Requirement: The last values are offered again

The form for a new operation SHALL start with the station code, station callsign, location, operator, "Für Stelle" ("for the post"), frequency, relay and default Leitstelle of the operation that was created last in this browser. Without such a value, "Für Stelle" SHALL be "Stab" ("staff"). The name is not offered. (SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …") for the default Leitstelle; no test for the other fields.

#### Scenario: Second operation on the same device

- **WHEN** the operator created an operation with the code `W1` and the operator `OE1EBG`, and opens "+ Neuer Einsatz" again
- **THEN** the form has `W1` and `OE1EBG`

#### Scenario: Default Leitstelle again

- **WHEN** the operator created an operation with the default Leitstelle `Leitstelle` on `438,950`, and opens "+ Neuer Einsatz" again
- **THEN** the form has `Leitstelle` and `438,950` in the group of the default Leitstelle
