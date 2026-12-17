## MODIFIED Requirements

### Requirement: An untouched default follows the header

When the header changes, the frequency, the relay and the own post in the form of a new message SHALL follow, if they still have the old default. This SHALL also hold for a change that another tab made. Values that the operator typed SHALL stay. A stored message that is open for an edit SHALL NOT change.

Tests: `tests/notfunk-form.test.mjs` ("the header changed: …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: typed text …", "two tabs: defaults …").

#### Scenario: New frequency with a message half typed

- **WHEN** the form has the default frequency `145,500`, the operator has typed a text, and changes the frequency of the operation to `438,950`
- **THEN** the form has `438,950` and the typed text

#### Scenario: Another tab changes the header while a message is typed

- **WHEN** the operator has typed the frequency `433,500` and a text in tab A, and tab B changes the frequency and "Für Stelle" ("for the post") of the operation
- **THEN** the form in tab A keeps `433,500` and the text, and "An" ("to") has the new post

#### Scenario: Another tab changes the header during an edit

- **WHEN** a stored message with the frequency `145,500` is open for an edit in tab A, tab B changes the frequency of the operation, and the operator saves the edit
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

- **WHEN** the operation has no message, tab B changes the code from `W1` to `W2`, then tab A saves a message and tab B saves one
- **THEN** the messages are W2-001 and W2-002, also if tab A was not told of the change

#### Scenario: Another tab has saved the first message

- **WHEN** tab B saved W1-001, tab A does not know it yet, and the operator changes the code in tab A to `W2`
- **THEN** the code stays `W1`, the field becomes read-only, and the panel says "Das Stationskürzel ist schon in Meldungsnummern verwendet und bleibt." ("the station code is already used in message numbers and stays")

### Requirement: Rückgängig restores the opened state

"Rückgängig" ("undo") in the panel SHALL put back the fields changed in this tab since the panel was opened or the operation was loaded, and name them. What another tab changed SHALL stay, also a later change of the same field. The station code SHALL stay when a message exists. "Rückgängig" SHALL be disabled while there is nothing to put back. (SC 3.3.4; issue #282.)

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

Archive, trash, their way back, and the time of a backup SHALL write only their own value, the panel "Einsatz" only the fields changed in this tab. All other fields that another tab wrote SHALL stay. A new message SHALL get the header stored at the moment of the save. (Issue #282.)

Tests: `tests/notfunk-integrity.test.mjs` ("patchOperation …", "a new message is saved only …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: a change …", "two tabs: a new message …"). Archive, trash: no test.

#### Scenario: Two tabs, two fields

- **WHEN** tab B changes the name, and tab A then archives the same operation
- **THEN** the operation is archived and has the name from tab B

#### Scenario: The panel in two tabs

- **WHEN** an operation is open in two tabs, tab B changes the name and the frequency, and tab A then changes only the operator in its panel
- **THEN** the operation has the operator from tab A and the name and the frequency from tab B, and tab A shows all three

#### Scenario: Header changed in another tab

- **WHEN** tab B changes the operator and the frequency, and the operator saves a message with untouched defaults in tab A without a reload
- **THEN** the message has the new operator and the new frequency, also if tab A was not told of the change; with BroadcastChannel, tab A shows them already before the save

#### Scenario: Two tabs change the same field

- **WHEN** tab B changes the operator, and tab A then changes the operator too
- **THEN** the operation has the operator from tab A, the later change

## ADDED Requirements

### Requirement: An open operation shows the header of another tab

When another tab changes the header, an open operation SHALL show the change without a reload, if the browser has BroadcastChannel. Text that the operator is typing in a field of the panel SHALL stay. (Issue #282.)

Tests: `tests/e2e/notfunk.spec.mjs` ("two tabs: a change in the panel …", "two tabs: a field being typed …").

#### Scenario: A field is typed while another tab changes one

- **WHEN** the operator types in "Operator" in tab A, tab B changes the frequency, and the operator then leaves the field in tab A
- **THEN** the typed text stayed, and the operation has the operator from tab A and the frequency from tab B

#### Scenario: A field has the focus but nothing was typed

- **WHEN** "Für Stelle" has the focus in tab A, tab B changes it, and the operator leaves the field in tab A
- **THEN** the field shows the value from tab B, and nothing is stored
