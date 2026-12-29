# notfunk-operations Specification

## Purpose

This capability covers an operation ("Einsatz") of the Notfunk-Meldebuch. It covers how an operation is made and what its header gives to new messages. It also covers how an operation is put away and how it is marked as an exercise ("Übung"). Operators change shifts and frequencies while messages come in, so a change of the header must never change a message that is stored.

Scope: Notfunk, also as the single file `notfunk-offline.html`. How the form for a new operation opens and closes is in [notfunk-panels](../notfunk-panels/spec.md), the location search in [location-search-panel](../location-search-panel/spec.md). The message form is in [notfunk-form](../notfunk-form/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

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

### Requirement: The last values are offered again

The form for a new operation SHALL start with values of the operation that was created last in this browser. These values are the station code, station callsign, location, operator, "Für Stelle" ("for the post"), frequency, relay and default Leitstelle. Without such a value, "Für Stelle" SHALL be "Stab" ("staff"). The name is not offered. (SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …") for the default Leitstelle; no test for the other fields.

#### Scenario: Second operation on the same device

- **WHEN** the operator created an operation with the code `W1` and the operator `OE1EBG`, and opens "+ Neuer Einsatz" again
- **THEN** the form has `W1` and `OE1EBG`

#### Scenario: Default Leitstelle again

- **WHEN** the operator created an operation with the default Leitstelle `Leitstelle` on `438,950`, and opens "+ Neuer Einsatz" again
- **THEN** the form has `Leitstelle` and `438,950` in the group of the default Leitstelle

### Requirement: The header applies to new messages

The panel "Einsatz" ("operation") SHALL change the header at any time. A change SHALL be stored when the operator leaves the field, and SHALL apply to new messages. Stored messages SHALL keep their number, operator, station callsign, frequency and relay. An empty name is not stored, and the old name stays. (Issue #31.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …").

#### Scenario: Change of shift

- **WHEN** message W1-001 was saved by OE1EBG, and the operator changes "Operator" to OE3XYZ and saves W1-002
- **THEN** W1-001 shows OE1EBG and W1-002 shows OE3XYZ

### Requirement: An untouched default follows the header

When the header changes, a value in the form of a new message SHALL follow if it still has the old default. These values are the frequency, the relay and the own post. This SHALL also hold for a change that another tab made. Values that the operator typed SHALL stay. A stored message that is open for an edit SHALL NOT change.

Tests: `tests/notfunk-form.test.mjs` ("the header changed: …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: typed text …", "two tabs: defaults …").

#### Scenario: New frequency with a message half typed

- **WHEN** the form has the default frequency `145,500`, the operator has typed a text, and changes the frequency of the operation to `438,950`
- **THEN** the form has `438,950` and the typed text

#### Scenario: Another tab changes the header while a message is typed

- **WHEN** the operator has typed the frequency `433,500` and a text in tab A, and tab B changes the frequency and "Für Stelle" ("for the post") of the operation
- **THEN** the form in tab A keeps `433,500` and the text, and "An" ("to") has the new post

#### Scenario: Another tab changes the header during an edit

- **WHEN** a stored message with the frequency `145,500` is open for an edit in tab A
- **AND** tab B changes the frequency of the operation, and the operator saves the edit
- **THEN** the form did not change, and the message still has `145.500`

#### Scenario: Reload after the form followed

- **WHEN** a message is half typed, its untouched frequency followed the header to `438,950`, and the operator reloads the page a second later
- **THEN** the form has the typed text and `438,950`

### Requirement: The station code stays once it is used

The station code SHALL change only while the operation has no message. Deleted messages and messages of another tab count. The first message SHALL use the code stored at the moment of the save. The code is the first part of each number and SHALL NOT change later. (Issues #31, #282.)

Tests: `tests/notfunk-integrity.test.mjs` ("patchOperation: the station code …"); `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …", "two tabs: a new message …", "two tabs: the station code …").

#### Scenario: First message saved

- **WHEN** the operation gets its first message
- **THEN** the field "Stationskürzel" in the panel is read-only

#### Scenario: Another tab changes the code before the first message

- **WHEN** the operation has no message, and tab B changes the code from `W1` to `W2`
- **AND** then tab A saves a message and tab B saves one
- **THEN** the messages are W2-001 and W2-002, also if tab A was not told of the change

#### Scenario: Another tab has saved the first message

- **WHEN** tab B saved W1-001, tab A does not know it yet, and the operator changes the code in tab A to `W2`
- **THEN** the code stays `W1`, the field becomes read-only, and the panel says "Das Stationskürzel ist schon in Meldungsnummern verwendet und bleibt." ("the station code is already used in message numbers and stays")

### Requirement: Esc puts a field back

Esc in a text field of the panel "Einsatz" SHALL put back the value that the field had when it got the focus. Nothing SHALL be stored then. An open list of suggestions takes the first Esc and closes. The text then stays.

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz panel: …").

#### Scenario: Wrong text in the location

- **WHEN** "Standort der Station (Adresse)" has `Keller`, the operator types `Dachboden`, and presses Esc with no list open
- **THEN** the field has `Keller`, and the stored operation has `Keller`

### Requirement: Rückgängig restores the opened state

"Rückgängig" ("undo") in the panel SHALL put back the fields changed in this tab since the panel was opened or the operation was loaded. It SHALL name them. What another tab changed SHALL stay, also a later change of the same field. The station code SHALL stay when a message exists. "Rückgängig" SHALL be disabled while there is nothing to put back. (SC 3.3.4; issue #282.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz panel: …", "Übung: header mark and reminder; …", "two tabs: Rückgängig …").

#### Scenario: Two fields changed

- **WHEN** the operator opens the panel, changes "Operator" and "Für Stelle", and activates "Rückgängig"
- **THEN** both fields have their old values, the status line says "Einsatz zurückgesetzt: Operator, Für Stelle" ("operation put back: …"), and the button is disabled

#### Scenario: Another tab changed another field

- **WHEN** tab A changes "Für Stelle", tab B changes the frequency to `438,950`, and the operator activates "Rückgängig" in tab A and saves a message there
- **THEN** "Für Stelle" has its old value, the operation, the panel and the form have `438,950`, and the message has `438.950`

#### Scenario: Another tab changed the same field later

- **WHEN** tab A changes "Operator" and "Für Stelle", tab B then changes "Operator", and the operator activates "Rückgängig" in tab A
- **THEN** "Für Stelle" has its old value, and "Operator" keeps the value from tab B, also if tab A was not told of it

### Requirement: Archive, trash and backup keep the header of another tab

Archive, trash, their way back, and the time of a backup SHALL write only their own value. The panel "Einsatz" SHALL write only the fields changed in this tab. All other fields that another tab wrote SHALL stay. A new message SHALL get the header stored at the moment of the save. (Issue #282.)

Tests: `tests/notfunk-integrity.test.mjs` ("patchOperation …", "a new message is saved only …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: a change …", "two tabs: a new message …"). Archive, trash: no test.

#### Scenario: Two tabs, two fields

- **WHEN** tab B changes the name, and tab A then archives the same operation
- **THEN** the operation is archived and has the name from tab B

#### Scenario: The panel in two tabs

- **WHEN** an operation is open in two tabs
- **AND** tab B changes the name and the frequency, and tab A then changes only the operator in its panel
- **THEN** the operation has the operator from tab A and the name and the frequency from tab B, and tab A shows all three

#### Scenario: Header changed in another tab

- **WHEN** tab B changes the operator and the frequency, and the operator saves a message with untouched defaults in tab A without a reload
- **THEN** the message has the new operator and the new frequency, also if tab A was not told of the change
- **AND** with BroadcastChannel, tab A shows them already before the save

#### Scenario: Two tabs change the same field

- **WHEN** tab B changes the operator, and tab A then changes the operator too
- **THEN** the operation has the operator from tab A, the later change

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

The operator and the station callsign SHALL be completed from earlier operations in this browser and from the callsign lists. The relay SHALL come from the ÖVSV list, and the location from the offline places. A relay that is picked SHALL also set its frequency. A value that no list has SHALL stay as typed. ([callsign-store](../callsign-store/spec.md), [named-places](../named-places/spec.md).)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …", "callsign lists: …", "named places: …").

#### Scenario: Pick a relay

- **WHEN** the operator types `oe1x` in "Relais" and picks a suggestion
- **THEN** "Relais" has its callsign and "Frequenz MHz" has its frequency

#### Scenario: Callsign that no list has

- **WHEN** the operator types `oe3xyz` in "Operator" and presses Enter
- **THEN** the operator is `OE3XYZ`

### Requirement: An open operation shows the header of another tab

When another tab changes the header, an open operation SHALL show the change without a reload, if the browser has BroadcastChannel. Text that the operator is typing in a field of the panel SHALL stay. (Issue #282.)

Tests: `tests/e2e/notfunk.spec.mjs` ("two tabs: a change in the panel …", "two tabs: a field being typed …").

#### Scenario: A field is typed while another tab changes one

- **WHEN** the operator types in "Operator" in tab A, tab B changes the frequency, and the operator then leaves the field in tab A
- **THEN** the typed text stayed, and the operation has the operator from tab A and the frequency from tab B

#### Scenario: A field has the focus but nothing was typed

- **WHEN** "Für Stelle" has the focus in tab A, tab B changes it, and the operator leaves the field in tab A
- **THEN** the field shows the value from tab B, and nothing is stored

### Requirement: A restored draft follows the header

When a draft of a new message is restored, the frequency, the relay and the own post SHALL follow the current header under one condition. The condition is that the value still has the default of the header that the draft was saved with. Typed values SHALL stay. A draft of an older version has no saved header: then no value SHALL follow. (Issue #299.)

Tests: `tests/notfunk-form.test.mjs` ("restored draft …"); `tests/e2e/notfunk.spec.mjs` ("restored draft: defaults follow …").

#### Scenario: Restore after another tab changed the header

- **WHEN** tab A has a draft with the default frequency `145,500`, the default post and a text
- **AND** tab A is closed, and tab B changes the frequency to `438,950` and "Für Stelle" to `S3`
- **AND** the operation is opened again in tab A
- **THEN** the form has `438,950`, "An" has `S3`, the text stays, no banner shows, and the saved message has `438.950`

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
