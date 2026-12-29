## MODIFIED Requirements

### Requirement: A new operation needs a name and a station code

"Einsatz anlegen" ("create operation") SHALL store an operation only with a name and a "Stationskürzel" ("station code"). The code SHALL have 1 to 6 letters A–Z or digits. Small letters become capitals, and other characters are removed. All other fields MAY be empty. If one of the two is missing, its field SHALL get the focus with a message. (SC 3.3.1; issue #31.)

Tests: `tests/notfunk-numbering.test.mjs` ("format, parse, normalize"). The messages: no test.

#### Scenario: Code is missing

- **WHEN** the operator types a name, leaves "Stationskürzel" empty and activates "Einsatz anlegen"
- **THEN** no operation is stored, and "Stationskürzel" has the focus
- **AND** the browser shows its own message for a necessary field, in the language of the browser

#### Scenario: Code without a letter or digit

- **WHEN** the operator types a name and `--` as the code
- **THEN** no operation is stored, the form says "Stationskürzel: 1–6 Buchstaben oder Ziffern, zum Beispiel W1." ("station code: 1–6 letters or digits, for example W1"), and "Stationskürzel" has the focus
- **AND** a name of blanks only gives "Name des Einsatzes fehlt." ("name of the operation is missing")

#### Scenario: Code in small letters

- **WHEN** the operator types `w-1` as the code
- **THEN** the operation has the code `W1`

### Requirement: A kept value is named after a restore

The banner "ENTWURF PRÜFEN" ("CHECK DRAFT") SHALL name a typed value that a restored draft of a new message keeps. This holds if the header changed for that field since the draft was saved. The banner SHALL name the field, its value and the current header value. For an older draft, it SHALL name each value that differs from the header. (#299; SC 3.3.4.)

Tests: `tests/notfunk-form.test.mjs` ("restored draft …"); `tests/e2e/notfunk.spec.mjs` ("restored draft: a typed …", "… of an older …").

#### Scenario: Typed frequency kept after a restore

- **WHEN** the draft has the typed frequency `433,500` and a text
- **AND** the frequency of the operation changed to `438,950` while no tab showed the draft
- **THEN** after the restore the form keeps `433,500` and the text, and before any save the banner shows "ENTWURF PRÜFEN – Der Einsatz hat sich geändert, seit das Meldebuch diesen Entwurf gesichert hat. Diese selbst eingetragenen Angaben bleiben: Frequenz 433,500 (Einsatz: 438,950). Bitte vor dem Speichern prüfen." ("CHECK DRAFT – The operation changed after the Meldebuch saved this draft. These values that you typed stay: frequency 433,500 (operation: 438,950). Check them before you save.")

#### Scenario: Older draft without a stored header

- **WHEN** a draft of an older version (no stored header) has the frequency `145,500`, and the operation has `438,950`
- **THEN** the form keeps `145,500` and the text, and the banner names "Frequenz 145,500 (Einsatz: 438,950)"
