# confirm-logs Specification

## Purpose

This capability covers the logs of Confirm and the data about the station that keeps a log, the Betrieb (operation data). An operator prepares a log before a net, often from the last one, and changes operator, frequency or repeater in the middle of it. The lines that are there already must not change by that.

Scope: Confirm. The panel for a new log is in [confirm-panels](../confirm-panels/spec.md), and the entry of lines is in [confirm-entry](../confirm-entry/spec.md). The markers for changes of the Betrieb are in [confirm-comments](../confirm-comments/spec.md). The page is in German only. The specs give the English meaning.

## Requirements

### Requirement: The list of logs

The start page SHALL show the logs as cards, the newest created log first, in three views: "Aktiv" (active), "Archiv" (archive) and "Papierkorb" (bin). The button of the open view SHALL have `aria-pressed` (WCAG 2.2 SC 4.1.2). A card SHALL show the title, the date of creation, the template, the number of stations and check-ins, and the Betrieb (operation data).

Tests: `tests/e2e/confirm.spec.mjs` ("a restore shows an alert, the logs as cards, the tabs as a switch"). The order: no test.

#### Scenario: A log with repeated check-ins

- **WHEN** a log has 3 check-ins of 2 stations
- **THEN** its card says "2 Stationen / 3 Check-ins" (2 stations / 3 check-ins)

#### Scenario: No log yet

- **WHEN** the view "Aktiv" has no log
- **THEN** the page says "Noch keine Logs. „+ Neues Log“ legt eines an." (no logs yet, "+ new log" makes one)

### Requirement: Archive, bin and restore

"Archivieren" (archive) SHALL move a log to the archive and "Reaktivieren" (make active) SHALL move it back. "Löschen" (delete) SHALL ask first and SHALL then move the log to the bin with all its lines. In the bin the only action SHALL be "Wiederherstellen" (restore). The tool SHALL NOT offer to erase a log permanently.

Tests: no test.

#### Scenario: Delete and restore

- **WHEN** the operator deletes a log, says yes to the question, and then presses "Wiederherstellen" in the bin
- **THEN** the log is in its list again with all its lines

### Requirement: Create a log

A new log SHALL have a title and a template. While the operator prepares it, Enter SHALL go to the next field and SHALL NOT create the log. Shift+Enter or the button SHALL create the log, and Esc SHALL cancel. The new log SHALL open at once, with no lines. How the panel opens and closes is in the spec `confirm-panels`.

Tests: `tests/e2e/confirm.spec.mjs` ("+ Neues Log: opens with the title focused …").

#### Scenario: Title missing

- **WHEN** the operator presses "Log anlegen" (create log) with an empty title
- **THEN** the tool creates no log and the field for the title asks for a value

#### Scenario: Enter in the title

- **WHEN** the operator types a title and presses Enter
- **THEN** the focus is on the next field and no log exists yet

### Requirement: A new log starts with the last Betrieb

The Betrieb of a new log SHALL have the values that the operator changed last in this session. If there are none, it SHALL have the values of the log created last that is not in the bin. So the operator does not enter them again (WCAG 2.2 SC 3.3.7).

Tests: no test.

#### Scenario: Next net with the same station

- **WHEN** the last log has the operator OE1ABC on the repeater OE1XUU and the operator opens "+ Neues Log"
- **THEN** the new Betrieb has OE1ABC and OE1XUU already

### Requirement: Duplicate a log

"Duplizieren" (duplicate) SHALL open the panel for a new log with the title, the template and the Betrieb of that log. It SHALL NOT copy lines, and it SHALL NOT create a log before the operator confirms.

Tests: no test.

#### Scenario: Duplicate and cancel

- **WHEN** the operator presses "Duplizieren" and then Esc
- **THEN** the list of logs is as before

### Requirement: The templates

A log SHALL have one of three templates, which fixes the fields of each line. The panel for a new log SHALL show a sample line of the chosen template. The template of a log cannot change later.

Tests: `tests/confirm-export.test.mjs` ("template preview: every field has an example and an ADIF target"), `tests/confirm-model.test.mjs` ("templates: transitive visibility and platform-dependent version options").

#### Scenario: Bestätigungsverkehr (confirmation traffic)

- **WHEN** the template is "Bestätigungsverkehr"
- **THEN** a line has one field of its own, the location "QTH"

#### Scenario: Rufzeichen + RST (callsign and report)

- **WHEN** the template is "Rufzeichen + RST"
- **THEN** a line has the name, the RST given, the RST received and the location "QTH"

#### Scenario: Zivilschutz-Probealarm (civil protection test alarm)

- **WHEN** the template is "Zivilschutz-Probealarm"
- **THEN** a line has the location "Standort" and the PLZ (postcode)
- **AND** it has the siren as a school grade from 1 (very good) to 5 (not audible): inside with closed windows, inside with open windows, outside
- **AND** it has the AT-Alert (received or not), and for an alert that did not arrive the platform of the phone and its version

### Requirement: The Betrieb of a log

A log SHALL have one set of data about the station that keeps it, the Betrieb. The Betrieb SHALL have these fields: operator, station (if the operator works for another one), own QTH, own locator, mode, connection and signalling. All of it is optional. The panel SHALL open by itself for a log without an operator. When it is closed, one line SHALL show a summary.

Tests: no test.

#### Scenario: Summary

- **WHEN** OE1ABC works FM over the repeater OE1XUU and closes the panel
- **THEN** the line says "Op OE1ABC · FM via OE1XUU 438.950 MHz −7.6 CTCSS 162.2"

#### Scenario: Nothing entered

- **WHEN** operator and station are empty
- **THEN** the summary starts with "(Operator und Station fehlen)" (operator and station are missing)

### Requirement: The Betrieb applies to new lines only

Each saved line SHALL keep the Betrieb that was set when the operator logged the line. A later change of the Betrieb SHALL apply only to lines logged after it. The tool SHALL save a change without a button.

Tests: `tests/confirm-comments.test.mjs` ("lines before and after a marker keep their own header snapshot").

#### Scenario: New operator in the middle of a net

- **WHEN** OE1ABC logs 10 lines, then the operator changes to OE1XYZ and logs 5 lines
- **THEN** an export gives OE1ABC for the first 10 lines and OE1XYZ for the other 5

### Requirement: Mode and signalling

The mode SHALL be one of a fixed list, and FM if the operator chooses nothing. The Betrieb SHALL show only the signalling fields of the chosen mode, with a repeater and without one. Exports SHALL NOT use the values of another mode.

Tests: `tests/confirm-model.test.mjs` ("signalling text follows the mode, old snapshots still work").

#### Scenario: Fields for each mode

- **WHEN** the operator chooses a mode
- **THEN** the fields are these:

| Mode | Fields |
| --- | --- |
| FM | CTCSS and DCS |
| DMR | colour code, time slot, talkgroup |
| C4FM | DG-ID |
| D-STAR | module |
| M17 | CAN |
| SSB, AM, CW and TETRA | none |

#### Scenario: A tone left from FM

- **WHEN** the operator enters CTCSS 88.5 in FM and then changes to DMR
- **THEN** the lines logged after that have no CTCSS in their signalling

### Requirement: Direct or over a repeater

"Verbindung" (connection) SHALL be "direkt (Simplex)" (direct) or "über Relais" (over a repeater). Only the fields of the chosen way SHALL be visible: the frequency, or the repeater with its output and shift. The values of the other way SHALL stay stored. Beside the shift the tool SHALL show the input frequency of the repeater.

Tests: `tests/confirm-model.test.mjs` ("line frequencies: repeater uses output + shift"). The fields: no test.

#### Scenario: To direct and back

- **WHEN** the Betrieb is over OE1XUU and the operator chooses "direkt", then "über Relais" again
- **THEN** the repeater fields have the values of OE1XUU as before

### Requirement: Find a repeater

The field "Relais" SHALL search the list of Austrian voice repeaters by callsign or a part of it, place, frequency (output or input), band and mode, in any combination and without a network. With an own locator the nearest repeaters SHALL come first, also for an empty field. Repeaters that are not active SHALL come later. Enter SHALL take the first one.

Tests: `tests/repeaters.test.mjs` ("search by callsign (full, prefix, suffix)", "search by frequency …", "nearest first with a position …").

#### Scenario: Part of a callsign

- **WHEN** the operator types "xuu" in "Relais" and presses Enter
- **THEN** the repeater is OE1XUU

### Requirement: Take over the data of a repeater

A chosen repeater SHALL fill the callsign, the output, the shift, the CTCSS tone and the DMR colour code, and SHALL set "über Relais". It SHALL change the mode only if the repeater does not have the current one. It SHALL NOT change the direct frequency. For a callsign that is not in the list, the tool SHALL say that the operator must enter the frequencies by hand.

Tests: `tests/repeaters.test.mjs` ("headerFromRepeater fills frequencies, shift, tone, mode").

#### Scenario: Repeater for FM

- **WHEN** the mode is FM and the operator chooses OE1XUU
- **THEN** the output is 438.950, the shift −7.6, the CTCSS tone 162.2 and the mode stays FM

#### Scenario: Unknown repeater

- **WHEN** the operator types a repeater callsign that the list does not have
- **THEN** the line under the field says "nicht in der ÖVSV-Liste – Frequenzen von Hand eintragen" (not in the ÖVSV list, enter the frequencies by hand)

### Requirement: The own locator follows the own QTH

When the operator edits "Eigener QTH" (own place) and the tool finds the place, the tool SHALL fill "Eigener Locator" (own locator). The tool SHALL do this only if that field is empty or still has a value that the tool filled. An area with several 6-character squares SHALL give only 4 characters. The tool SHALL NOT fill the field when the operator opens a log. The tool SHALL say when a locator is not valid or not complete.

Tests: no test.

#### Scenario: Typed locator stays

- **WHEN** the operator typed the locator JN88ee and then enters another QTH
- **THEN** the locator stays JN88ee

### Requirement: Keys in the Betrieb

Enter SHALL go to the next field, and from the last field to the entry form. The digits 1 to 9 SHALL choose an option of a group. Esc SHALL first close an open list, and then put back the value that the field had when it got the focus.

Tests: no test.

#### Scenario: Wrong field

- **WHEN** the station is OE1XA and the operator types OE3 over it, so that a list of suggestions opens, and presses Esc two times
- **THEN** the first Esc closes the list and the second one gives OE1XA again

### Requirement: Undo in the Betrieb

"Rückgängig" (undo) SHALL put the whole Betrieb back to the values it had when the operator opened the panel or the log. It SHALL also move the markers that these changes wrote to the deleted lines, except for markers that the operator edited. The button SHALL be inactive if nothing changed or if the log is read-only.

Tests: no test.

#### Scenario: Repeater changed by mistake

- **WHEN** the operator changes the repeater, a marker appears in the log, and the operator presses "Rückgängig"
- **THEN** the old repeater is set again and the marker is not in the log any more
