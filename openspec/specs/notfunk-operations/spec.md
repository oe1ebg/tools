# notfunk-operations Specification

## Purpose

An operation ("Einsatz") of the Notfunk-Meldebuch: how it is made, what its header gives to new messages, how it is put away, and how it is marked as an exercise ("Übung"). Operators change shifts and frequencies while messages come in, so a change of the header must never change a message that is stored.

Scope: Notfunk, also as the single file `notfunk-offline.html`. How the form for a new operation opens and closes is in [notfunk-panels](../notfunk-panels/spec.md), the location search in [location-search-panel](../location-search-panel/spec.md). The message form is in [notfunk-form](../notfunk-form/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: A new operation needs a name and a station code

"Einsatz anlegen" ("create operation") SHALL store an operation only with a name and a "Stationskürzel" ("station code"). The code SHALL have 1 to 6 letters A–Z or digits; small letters become capitals, and other characters are removed. All other fields MAY be empty. If one of the two is missing, its field SHALL get the focus with a message. (SC 3.3.1; issue #31.)

Tests: `tests/notfunk-numbering.test.mjs` ("format, parse, normalize"). The messages: no test.

#### Scenario: Code is missing

- **WHEN** the operator types a name, leaves "Stationskürzel" empty and activates "Einsatz anlegen"
- **THEN** no operation is stored, "Stationskürzel" has the focus, and the browser shows its own message for a necessary field, in the language of the browser

#### Scenario: Code without a letter or digit

- **WHEN** the operator types a name and `--` as the code
- **THEN** no operation is stored, the form says "Stationskürzel: 1–6 Buchstaben oder Ziffern, z. B. W1." ("1–6 letters or digits"), and "Stationskürzel" has the focus; a name of blanks only gives "Name des Einsatzes fehlt." ("name of the operation is missing")

#### Scenario: Code in small letters

- **WHEN** the operator types `w-1` as the code
- **THEN** the operation has the code `W1`

### Requirement: The last values are offered again

The form for a new operation SHALL start with the station code, station callsign, location, operator, "Für Stelle" ("for the post"), frequency and relay of the operation that was created last in this browser. Without such a value, "Für Stelle" SHALL be "Stab" ("staff"). The name is not offered. (SC 3.3.7.)

Tests: no test.

#### Scenario: Second operation on the same device

- **WHEN** the operator created an operation with the code `W1` and the operator `OE1EBG`, and opens "+ Neuer Einsatz" again
- **THEN** the form has `W1` and `OE1EBG`

### Requirement: The header applies to new messages

The panel "Einsatz" ("operation") SHALL change the header at any time. A change SHALL be stored when the operator leaves the field, and SHALL apply to new messages. Stored messages SHALL keep their number, operator, station callsign, frequency and relay. An empty name is not stored; the old name stays. (Issue #31.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …").

#### Scenario: Change of shift

- **WHEN** message W1-001 was saved by OE1EBG, and the operator changes "Operator" to OE3XYZ and saves W1-002
- **THEN** W1-001 shows OE1EBG and W1-002 shows OE3XYZ

### Requirement: An untouched default follows the header

When the header changes, the frequency, the relay and the own post in the form of a new message SHALL follow, if they still have the old default. Values that the operator typed SHALL stay. A stored message that is open for an edit SHALL NOT change.

Tests: no test.

#### Scenario: New frequency with a message half typed

- **WHEN** the form has the default frequency `145,500`, the operator has typed a text, and changes the frequency of the operation to `438,950`
- **THEN** the form has `438,950` and the typed text

### Requirement: The station code stays once it is used

The station code SHALL change only while the operation has no message. Deleted messages count as messages. The code is the first part of each number, so one operation never has numbers that changed their code later. (Issue #31.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …"). With deleted messages only: no test.

#### Scenario: First message saved

- **WHEN** the operation gets its first message
- **THEN** the field "Stationskürzel" in the panel is read-only

### Requirement: Esc puts a field back

Esc in a text field of the panel "Einsatz" SHALL put back the value that the field had when it got the focus, and nothing SHALL be stored. An open list of suggestions takes the first Esc and closes; the text then stays.

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz panel: …").

#### Scenario: Wrong text in the location

- **WHEN** "Standort der Station (Adresse)" has `Keller`, the operator types `Dachboden`, and presses Esc with no list open
- **THEN** the field has `Keller`, and the stored operation has `Keller`

### Requirement: Rückgängig restores the opened state

"Rückgängig" ("undo") in the panel SHALL put all fields back to their values when the panel was opened or the operation was loaded. It SHALL leave the station code as it is when a message exists. It SHALL be disabled while there is nothing to put back. (SC 3.3.4.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz panel: …", "Übung: header mark and reminder; …").

#### Scenario: Two fields changed

- **WHEN** the operator opens the panel, changes "Operator" and "Für Stelle", and activates "Rückgängig"
- **THEN** both fields have their old values, the status line says "Einsatz wie beim Öffnen." ("operation as when opened"), and the button is disabled

### Requirement: Archive, trash and backup keep the header of another tab

Archive, trash, their way back, and the time of a backup SHALL write only their own value, on the operation as it is stored at that moment. "Rückgängig" SHALL write only the fields that differ from the opened state in this tab. All other fields that another tab wrote SHALL stay. A change in the panel "Einsatz" writes all its fields.

Tests: `tests/notfunk-integrity.test.mjs` ("patchOperation keeps the other fields another tab changed", the backup time). The others: no test.

#### Scenario: Two tabs, two fields

- **WHEN** tab B changes the name, and tab A then archives the same operation
- **THEN** the operation is archived and has the name from tab B

#### Scenario: The panel in two tabs

- **WHEN** an operation is open in two tabs, tab B changes the name and the frequency, and tab A then changes only the operator in its panel
- **THEN** the operation has the operator from tab A, and the name and the frequency that tab A still shows; the changes of tab B are lost, and no tab says so

#### Scenario: Header changed in another tab

- **WHEN** tab B changes the operator, and the operator saves a message in tab A without a reload
- **THEN** tab A still shows the old operator, and the message has the old one

### Requirement: Archive and trash erase nothing

The list SHALL show operations in "Aktiv" ("active"), "Archiv" ("archive") or "Papierkorb" ("trash"), the newest first. "Löschen" ("delete") SHALL ask first and move the operation to the trash. "Wiederherstellen" ("restore") brings it back. The tool SHALL have no action that erases an operation. (SC 3.3.4; issue #31.)

Tests: no test.

#### Scenario: Delete and restore

- **WHEN** the operator activates "Löschen" and confirms, then opens "Papierkorb" and activates "Wiederherstellen"
- **THEN** the operation is in "Aktiv" again with all its messages

#### Scenario: Archive

- **WHEN** the operator activates "Archivieren" ("archive")
- **THEN** the operation moves to "Archiv" without a question, and "Reaktivieren" ("make active") moves it back

### Requirement: An operation can be marked as an exercise

The box "Übung" SHALL mark the whole operation as an exercise, in the form for a new operation and later in the panel. While it is set, the page header SHALL show "ÜBUNG", and the form SHALL show a reminder below the Inhalt. The reminder is a text, is part of the description of the Inhalt, and is not announced. (SC 1.4.1, 1.3.1; issue #186.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Übung: header mark and reminder; …").

#### Scenario: Exercise is on

- **WHEN** an operation marked "Übung" is open
- **THEN** the page header shows "ÜBUNG" and the form shows "ÜBUNG: Vor und nach dem Spruch: „ACHTUNG ÜBUNG“" ("exercise: before and after the message: …")

#### Scenario: Back in the list

- **WHEN** the operator goes back to the list of operations
- **THEN** the page header does not show "ÜBUNG"

### Requirement: The exercise mark never changes a message

The mark "Übung" SHALL NOT add anything to the stored text of a message. An operation without the field, from an older version or backup, SHALL read as not marked. The marks on printouts are in [notfunk-print](../notfunk-print/spec.md), the column of the CSV in [notfunk-book](../notfunk-book/spec.md). (Issue #186.)

Tests: `tests/notfunk-form.test.mjs` ("printouts of an Einsatz flagged …"); `tests/notfunk-integrity.test.mjs` ("Übung flag: …").

#### Scenario: Text of an exercise message

- **WHEN** the operator saves `Kein Wasser im Haus.` in an operation marked "Übung"
- **THEN** the stored text is `Kein Wasser im Haus.`

### Requirement: Suggestions for the header

The operator and the station callsign SHALL be completed from earlier operations in this browser and from the callsign lists, the relay from the ÖVSV list, and the location from the offline places. A relay that is picked SHALL also set its frequency. A value that no list has SHALL stay as typed. (Issues #81, #181; stores: `tools/shared/README.md`, "Callsign store", "Named places".)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …", "callsign lists: …", "named places: …").

#### Scenario: Pick a relay

- **WHEN** the operator types `oe1x` in "Relais" and picks a suggestion
- **THEN** "Relais" has its callsign and "Frequenz MHz" has its frequency

#### Scenario: Callsign that no list has

- **WHEN** the operator types `oe3xyz` in "Operator" and presses Enter
- **THEN** the operator is `OE3XYZ`
