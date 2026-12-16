## MODIFIED Requirements

### Requirement: Repeater of a line

The repeater field of a new line SHALL start with the repeater of the Betrieb, or empty for direct operation. An empty field SHALL mean that the station came in direct, as the word "direkt" in the field says. The operator can enter another repeater by callsign, place or frequency; it SHALL apply to this line only.

Tests: `tests/confirm-export.test.mjs` ("per-line repeater override: …"). The two scenarios: no test.

#### Scenario: Station over another repeater

- **WHEN** the Betrieb is OE1XUU and the operator chooses OE3XSA from the list for one line
- **THEN** the line has the callsign, output, shift and tone of OE3XSA, and the field has OE1XUU again after the save

#### Scenario: Station comes in direct

- **WHEN** the Betrieb is OE1XUU and the operator clears the field and saves
- **THEN** the line says "direkt" (direct)

### Requirement: Discard with undo

Esc or "Verwerfen" (discard) SHALL clear all that was typed for the line, and "Rückgängig" (undo) SHALL bring it back (WCAG 2.2 SC 3.3.4). While a saved line is edited, it SHALL end the edit and keep the line. In the repeater field Esc SHALL put back the repeater that the field started with, if the field has another one.

Tests: `tests/e2e/confirm.spec.mjs` ("Esc in the repeater field …"). "Esc by mistake": no test.

#### Scenario: Esc by mistake

- **WHEN** the operator typed a callsign and a note, presses Esc in the note and then "Rückgängig"
- **THEN** the form has the callsign and the note again

#### Scenario: Esc in the repeater field during an edit

- **WHEN** the Betrieb has OE3XSA, the operator edits a line over OE1XUU, types another repeater and presses Esc in the field with no list open
- **THEN** the field has OE1XUU, and the edit is still open

## ADDED Requirements

### Requirement: Repeater of an edited line

When a saved line is edited, the repeater field SHALL start with the repeater of that line. A save without a change of the field SHALL keep it, whatever the Betrieb has by now. A chosen repeater SHALL be stored, also the one of the Betrieb (issue #285).

Tests: `tests/confirm-model.test.mjs` ("lineSnapshot: …", "sameRepeater: …"); `tests/e2e/confirm.spec.mjs` ("repeater of an edited line: …").

#### Scenario: Old line after the Betrieb changed to direct

- **WHEN** a line was logged over OE1XUU, the Betrieb is direct now, and the operator edits the note of the line and saves
- **THEN** the field had OE1XUU during the edit, the line is still over OE1XUU, and the CSV has "Kopfdaten" in `relais_quelle`

#### Scenario: Reload or undo during the edit

- **WHEN** the operator edits this line and the page loads again before the save, or the operator presses Esc in the note and then "Rückgängig"
- **THEN** the form has the typed note, and the field has OE1XUU

#### Scenario: Old line changed to the repeater of now

- **WHEN** a line was logged over OE1XUU, the Betrieb has OE3XSA now, and the operator edits the line, enters OE3XSA and saves
- **THEN** the line has the callsign, output, shift and tone of OE3XSA

#### Scenario: Same callsign on another band

- **WHEN** a line has OE3XSA on 145.700 and the operator chooses OE3XSA on 438.350 from the list
- **THEN** the line has the output 438.350

#### Scenario: The Betrieb changes during an edit

- **WHEN** the operator edits a line over OE1XUU and changes the Betrieb to direct before the save
- **THEN** the field still has OE1XUU, and the saved line also

#### Scenario: Repeater without a callsign

- **WHEN** an old line is over a repeater that has no callsign, and the operator edits its note and saves
- **THEN** the empty field says "Relais" (repeater) and not "direkt", and the line is still over a repeater
