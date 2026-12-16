## MODIFIED Requirements

### Requirement: Contact over a repeater in ADIF

For a line over a repeater the record SHALL have `PROP_MODE` `RPT` and, with a known output, the output plus the shift as `FREQ` and the output as `FREQ_RX`. The callsign of the repeater and the signalling SHALL be in application fields and in `COMMENT`. (ADIF 3.1.7 II.B, III.B.)

Tests: `tests/confirm-export.test.mjs` ("ADIF: valid lengths, operator/station, repeater marking, APP fields", "signalling goes into CSV and ADIF, for repeater and direct lines").

#### Scenario: Line over OE1XUU

- **WHEN** the repeater has the output 438.950 and the shift −7.6
- **THEN** `FREQ` is 431.35, `FREQ_RX` is 438.95, and `APP_OE1EBG_REPEATER` is OE1XUU

## ADDED Requirements

### Requirement: Repeater without a known output

A line over a repeater without an output SHALL have no frequency and no band in CSV and ADIF, and SHALL NOT get the direct frequency. The ADIF record SHALL still have `PROP_MODE` `RPT` and the callsign of the repeater. The warning before the ADIF export SHALL name the line (issue #286).

Tests: `tests/confirm-export.test.mjs` ("repeater without an output: …"); `tests/confirm-adif-spec.test.mjs` ("adifIssues lists …"); `tests/e2e/confirm.spec.mjs` ("ADIF export names a line …").

#### Scenario: Repeater that the list does not have

- **WHEN** the Betrieb has the typed repeater OE9ZZZ and the direct frequency 145.500, output and shift are empty, and the operator logs a line
- **THEN** the CSV cells `freq_mhz`, `freq_rx_mhz` and `band` are empty, and the ADIF record has no `FREQ`, `BAND`, `FREQ_RX` or `BAND_RX`

#### Scenario: Warning names the line

- **WHEN** this line is number 1 with the callsign OE1ABC and the operator chooses the ADIF export
- **THEN** the message has "Nr. 1 OE1ABC: keine Frequenz" (no frequency), and no file is written before the operator chooses
