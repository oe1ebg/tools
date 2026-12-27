# confirm-entry Specification

## Purpose

This capability covers how the operator enters, corrects and reads the lines of a log. This happens during a live net, with one hand at the microphone and while stations call. So the form works with the keyboard, asks for the callsign only, and never changes what the operator typed.

Scope: Confirm. The location field is in [confirm-location](../confirm-location/spec.md), and comments are in [confirm-comments](../confirm-comments/spec.md). Drafts and storage are in [confirm-persistence](../confirm-persistence/spec.md). The cards on a phone are in [confirm-log-cards](../confirm-log-cards/spec.md), and the format of times is in [date-time-format](../date-time-format/spec.md).

These points are open and are not rules of this spec (conflicts 20 and 27 of the change `242-baseline-confirm`). In the repeater field, Esc does nothing while the field has the repeater that it started with. In the empty repeater field, Esc discards the whole line. The date of the callsign list is not in the ISO format. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: A line needs only a callsign

The tool SHALL save a check-in if it has a callsign. All other fields are optional. It SHALL write the callsign in capital letters and SHALL remove all characters except A to Z, 0 to 9 and "/". A callsign with an unusual form SHALL get a hint only and SHALL NOT stop the save.

Tests: `tests/confirm-model.test.mjs` ("normalizeCall uppercases and strips junk", "isPlausibleCall"); `tests/e2e/confirm.spec.mjs` ("an odd callsign says …").

#### Scenario: Callsign only

- **WHEN** the operator types "oe1abc" and presses Shift+Enter
- **THEN** the log has a new line with OE1ABC

#### Scenario: No callsign

- **WHEN** the operator saves with an empty callsign field
- **THEN** nothing is saved and the form says "Rufzeichen fehlt." (callsign is missing)

#### Scenario: Unusual form

- **WHEN** the operator types "ABCDEF"
- **THEN** the form says "Unbekanntes Rufzeichen" (unknown callsign), and Shift+Enter saves the line

### Requirement: Order of the fields

The form SHALL have the fields in this order: time, callsign, the fields of the template, repeater, note. For a new line the cursor SHALL start in the callsign field, also after a save.

Tests: no test.

#### Scenario: Save and go on

- **WHEN** the operator saves a line
- **THEN** the form is empty and the cursor is in the callsign field

### Requirement: Entry with the keyboard only

The operator SHALL be able to fill and save a line with the keyboard only, because one hand is at the microphone (WCAG 2.2 SC 2.1.1). Entries of lists and small links beside a field SHALL NOT be stops of the Tab key.

Tests: `tests/e2e/confirm.spec.mjs` ("callsign lists: the call field uses the shared search; Enter saves what was typed …"). The other keys: no test.

#### Scenario: Keys that move and save

- **WHEN** the focus is in a field of the form
- **THEN** Enter and Tab go to the next field, and after the last field Enter goes to the button "Speichern" (save)
- **AND** Shift+Enter saves the line from each field

#### Scenario: Keys in a group of options

- **WHEN** the focus is in a group, for example the siren grades
- **THEN** the digits 1 to 9 choose the visible option with that number, and Backspace or Delete clears the choice

#### Scenario: Keys in a list of suggestions

- **WHEN** a list is open under a field
- **THEN** ↓ goes into the list, Enter takes the marked entry, and Esc closes the list only

### Requirement: Enter never swaps the callsign

In the callsign field Enter SHALL keep what the operator typed, also when a list of suggestions is open. Only ↓ followed by Enter SHALL take a suggestion. In the location field and the repeater field Enter SHALL take the first suggestion of an open list.

Tests: `tests/e2e/confirm.spec.mjs` ("callsign lists: the call field uses the shared search; Enter saves what was typed …"). Location and repeater: no test.

#### Scenario: Callsign that no list has

- **WHEN** the operator types OE1QQQ, the list offers OE1QQA, and the operator presses Enter
- **THEN** the field has OE1QQQ

### Requirement: Fields that depend on another field

A field that depends on an answer SHALL be visible only if that answer is set, also over more than one step. A hidden field SHALL NOT go into the log view or an export. The tool SHALL clear a version that does not fit the chosen platform.

Tests: `tests/confirm-model.test.mjs` ("templates: transitive visibility …"); `tests/confirm-export.test.mjs` ("CSV has BOM, header, check-in numbers …"); `tests/e2e/confirm.spec.mjs` ("the fields an AT-Alert answer shows go under it …").

#### Scenario: AT-Alert not received

- **WHEN** the operator chooses "fehlt" (missing) for AT-Alert
- **THEN** the platform appears, and after Android or iOS its versions appear

#### Scenario: Answer corrected

- **WHEN** the operator had chosen "fehlt", Android and Android 14, and then changes AT-Alert to "ok"
- **THEN** platform and version are not visible, and the CSV has empty cells for them

### Requirement: Time of a line

Each line SHALL have a time in UTC that does not change with the display. An empty time field SHALL give the time of the save. A typed time SHALL be read in the zone that the display uses now. A time that does not exist, or that cannot be read, SHALL stop the save with a message (WCAG 2.2 SC 3.3.1). The formats on the screen are in the spec `date-time-format`.

Tests: `tests/confirm-model.test.mjs` ("typed corrections are interpreted in the display mode", "local time across the DST change …").

#### Scenario: Typed time

- **WHEN** the display is local time in Vienna in summer and the operator types 21:30
- **THEN** the line has 19:30 UTC of the same day

#### Scenario: Hour that the clock skips

- **WHEN** the operator types "2026-03-29 02:30" in local time in Vienna
- **THEN** nothing is saved and the form says "Zeit nicht lesbar – HH:MM oder JJJJ-MM-TT HH:MM (Lokalzeit), oder leer lassen." (time not readable, or leave it empty)

#### Scenario: Hour that comes two times

- **WHEN** the clock goes back and the operator types 02:40 in the second of the two hours
- **THEN** the line has the 02:40 that is nearest to now

### Requirement: Local time or UTC

A switch in the page header SHALL choose between "Lokal" (local, the default) and "UTC". It SHALL apply to all times on the screen, in the summary and in the printed log. The button for local time SHALL name the zone. The tool SHALL remember the choice and SHALL convert a half-typed time. CSV, ADIF and KML stay in UTC.

Tests: `tests/confirm-model.test.mjs` ("time display modes; storage stays ISO UTC"); `tests/e2e/confirm.spec.mjs` ("the local time choice names the zone and its short name").

#### Scenario: Switch to UTC

- **WHEN** the time field has "2026-12-01 18:30" and the operator in Vienna changes from local time to UTC
- **THEN** the field has "2026-12-01 17:30:00"

### Requirement: Line numbers

Each check-in SHALL get the next number of its log when the tool saves it. The tool SHALL NOT give a number two times, also after a deletion, after a double press, or when two tabs save. An edit SHALL keep the number.

Tests: `tests/e2e/confirm.spec.mjs` ("two immediate submits create one line with number 1", "a header write from a tab with a stale counter never lowers nextSeq", "an out-of-range stored counter is repaired by the next save"); `tests/storage.test.mjs`.

#### Scenario: Deleted line

- **WHEN** the last line has number 5, the operator deletes it and saves a new check-in
- **THEN** the new check-in has number 6

### Requirement: A station that checks in again

The tool SHALL show when a station is in the log already. While the operator types, a box SHALL list its earlier check-ins with time and answers. The log line SHALL have the count, such as "2×". The count SHALL follow the time of the lines, not the order of entry, and SHALL skip deleted lines. A button SHALL take the answers of the last check-in into the form.

Tests: `tests/confirm-model.test.mjs` ("checkin numbers follow time order and skip deleted lines"). The box and the button: no test.

#### Scenario: Second check-in

- **WHEN** OE1ABC is in the log as number 1 and the operator types OE1ABC again
- **THEN** the box says "Weiterer Check-in von OE1ABC (Nr. 2) – zuvor erfasst:" (another check-in, recorded before) with the answers of number 1

### Requirement: Name and place from the callsign lists

Under the callsign the tool SHALL show the name and the place from the callsign lists that are switched on (issue #81). The tool SHALL name the list if it is not the Austrian one. The tool SHALL look up a form such as OE1ABC/P by its base callsign. The tool SHALL fill a name field only if it is empty or still has a value that the tool filled.

Tests: `tests/e2e/confirm.spec.mjs` ("callsign lists: own lists answer …"); `tests/callbook.test.mjs` ("lookupCall").

#### Scenario: Entry in an own list

- **WHEN** only the list "Rundspruch" of the operator has the callsign
- **THEN** the line under the field has the name and "(aus „Rundspruch“)" (from "Rundspruch")

### Requirement: Warning for an Austrian callsign

For an Austrian callsign that the official list does not have, the tool SHALL warn that it can be a typing error. It SHALL NOT warn for other countries, and not while the official list is switched off. An own list SHALL NOT remove the warning. The warning SHALL NOT stop a save.

Tests: `tests/e2e/confirm.spec.mjs` ("callsign lists: own lists answer in the info line; the typo warning stays about the official list"); `tests/callsign-service.test.mjs` ("official(): …").

#### Scenario: Unknown Austrian callsign

- **WHEN** the operator types OE1QQQ, which is not in the official list
- **THEN** the form says "nicht in Rufzeichenliste (Stand …) – Tippfehler?" (not in the callsign list, date …, typing error?)

#### Scenario: Foreign callsign

- **WHEN** the operator types DL1QQQ
- **THEN** there is no warning

### Requirement: Repeater of a line

The repeater field of a new line SHALL start with the repeater of the Betrieb, or empty for direct operation. An empty field SHALL mean that the station came in direct, as the word "direkt" in the field says. The operator can enter another repeater by callsign, place or frequency. This repeater SHALL apply to this line only.

Tests: `tests/confirm-export.test.mjs` ("per-line repeater override: …"). The two scenarios: no test.

#### Scenario: Station over another repeater

- **WHEN** the Betrieb is OE1XUU and the operator chooses OE3XSA from the list for one line
- **THEN** the line has the callsign, output, shift and tone of OE3XSA, and the field has OE1XUU again after the save

#### Scenario: Station comes in direct

- **WHEN** the Betrieb is OE1XUU and the operator clears the field and saves
- **THEN** the line says "direkt" (direct)

### Requirement: Repeater of an edited line

When the operator edits a saved line, the repeater field SHALL start with the repeater of that line. A save without a change of the field SHALL keep it, whatever the Betrieb has by now. The tool SHALL store a chosen repeater, also the one of the Betrieb (issue #285).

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

### Requirement: Discard with undo

Esc or "Verwerfen" (discard) SHALL clear all that was typed for the line, and "Rückgängig" (undo) SHALL bring it back (WCAG 2.2 SC 3.3.4). While the operator edits a saved line, Esc or "Verwerfen" SHALL end the edit and keep the line. In the repeater field Esc SHALL put back the repeater that the field started with, if the field has another one.

Tests: `tests/e2e/confirm.spec.mjs` ("Esc in the repeater field …"). "Esc by mistake": no test.

#### Scenario: Esc by mistake

- **WHEN** the operator typed a callsign and a note, presses Esc in the note and then "Rückgängig"
- **THEN** the form has the callsign and the note again

#### Scenario: Esc in the repeater field during an edit

- **WHEN** the Betrieb has OE3XSA, the operator edits a line over OE1XUU, types another repeater and presses Esc in the field with no list open
- **THEN** the field has OE1XUU, and the edit is still open

### Requirement: Edit a saved line

"Bearbeiten" (edit) SHALL open a line in the form. The save SHALL keep the old version, the number and the Betrieb of the line. If the operator does not change the time, the line SHALL keep its exact time, so lines of the same second keep their order.

Tests: `tests/e2e/confirm.spec.mjs` ("editing a line and deleting one keep the other rows", "an edit made at an unchanged clock time still replaces the row …"). Old version and time: no test.

#### Scenario: Correct a note

- **WHEN** the operator edits the note of line 3 and presses "Nr. 3 speichern" (save no. 3)
- **THEN** line 3 has the new note and its old time, and the backup file has the old version also

### Requirement: Delete and restore a line

A press on "✕" SHALL delete a line at once, without a question, and SHALL offer "Rückgängig" (undo). Deleted lines SHALL stay in the list "Gelöschte Zeilen und automatische Sicherungen" (deleted lines and automatic backups), where the operator can restore them. Only the JSON backup SHALL have them.

Tests: `tests/e2e/confirm.spec.mjs` ("editing a line and deleting one …"); `tests/confirm-export.test.mjs` ("CSV has BOM …"). Restore: no test.

#### Scenario: Delete and undo

- **WHEN** the operator deletes line 4 and presses "Rückgängig"
- **THEN** line 4 is in the log again with the same number

### Requirement: The log under the form

The log SHALL show the lines with the newest first: number, time, callsign with the count of check-ins, the fields of the template, repeater, note. The header SHALL show the number of stations and of check-ins. While the operator types a callsign, the tool SHALL mark the lines of that station.

Tests: `tests/e2e/confirm.spec.mjs` ("typing marks the rows of the call without rebuilding the table, a save adds one row").

#### Scenario: Station in the log

- **WHEN** OE1ABC has lines 1 and 4 and the operator types OE1ABC
- **THEN** lines 1 and 4 are marked

### Requirement: Differences from the Betrieb are visible

The repeater of a line SHALL have a dashed frame if the line has its own repeater. It SHALL also have a dashed frame if the line came in direct while the Betrieb uses a repeater, or the opposite. A line SHALL name its operator and station only if they are different from the Betrieb of now.

Tests: no test. The printed log has its own rule in `confirm-print`.

#### Scenario: After a change of operator

- **WHEN** OE1ABC logged 3 lines and the Betrieb now has OE1XYZ
- **THEN** the 3 lines say "Op OE1ABC" and the new lines do not name an operator

### Requirement: The form does not move

Messages about a callsign or a place SHALL appear in space that is always there, so that no field moves while the operator types. The tool SHALL cut long messages and SHALL put the full text in the tooltip. The form SHALL keep its height when it changes between check-in and comment.

Tests: `tests/e2e/confirm.spec.mjs` ("the entry form does not move while its info lines appear", "the form switches between check-in and operator comment").

#### Scenario: Warning appears

- **WHEN** the warning for an unknown callsign appears
- **THEN** all fields stay at their place
