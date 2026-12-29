# callsign-store Specification

## Purpose

An operator sees name and place of a station from its callsign, without a network. The data comes from the Austrian list in the bundle and from own lists. The lists are for all tools on the device, and the operator always sees which list an answer comes from.

Scope: the lists, their dialog "Rufzeichenlisten" and the lookup in Confirm, Notfunk and Netlog. What a tool does with the answer is in its specs, for example [confirm-entry](../confirm-entry/spec.md) and [notfunk-form](../notfunk-form/spec.md). What the list from Wavelog has is in [wavelog-import](../wavelog-import/spec.md). The code is in `tools/shared/README.md`, "Callsign store". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: The lists are for all tools

Confirm, Notfunk and Netlog SHALL use the same callsign lists on one device. A change in one tool SHALL be there in the other tools when the operator returns to them. A single file SHALL have its own lists. The dialog "Rufzeichenlisten" ("Callsign lists") SHALL say first which of the two is true. (Issue #81.)

Tests: `tests/callsign-lookups.test.mjs` ("every tool that …"); `tests/callsign-service.test.mjs` ("version and …"); `tests/e2e/netlog.spec.mjs` ("callsign lists: a change …").

#### Scenario: List added in Confirm

- **WHEN** the operator adds a list in Confirm and returns to the tab with Netlog
- **THEN** Netlog uses the list without a reload

#### Scenario: Text of the dialog

- **WHEN** the operator opens the dialog
- **THEN** it starts with "Gemeinsam für alle Tools." ("Shared by all tools."), and in a single file with "Nur in dieser Datei." ("Only in this file.")

### Requirement: Lists stay separate

Each imported file SHALL be one list. The same callsign can be in more than one list, and more than once in one list. An import SHALL NOT change the entries of another list.

Tests: `tests/callsign-store.test.mjs` ("the same callsign from several sources stays separate; the first source wins per field").

#### Scenario: One callsign in two lists

- **WHEN** two lists have the callsign OE0QXA with different names
- **THEN** both entries stay, and the search in the dialog shows both, each with its list

### Requirement: The order of the lists decides

For each field (name, QTH, locator), the first list from the top that is on and has a value SHALL give the answer. A list that is off SHALL NOT have an effect. If the value is not from the Austrian list, the tool SHALL name the list.

Tests: `tests/callsign-store.test.mjs` ("switching a source off …", "the list order is the lookup …"); `tests/callsign-service.test.mjs` ("entry: merged over the lists, with …"); `tests/e2e/netlog.spec.mjs` ("callsign lists: shared …").

#### Scenario: Name from the own list, QTH from the Austrian list

- **WHEN** the own list "Meine Liste" is at the top and has only the name of OE0QXA
- **AND** the Austrian list has the name and the QTH
- **THEN** the answer has the name of "Meine Liste" and the QTH of the Austrian list
- **AND** the tool names "Meine Liste" as the origin of the name

### Requirement: Place of a new list

A new list SHALL go directly before the Austrian list if that one is last, and to the end if not. The operator SHALL be able to move each list up and down with buttons.

Tests: `tests/callsign-store.test.mjs` ("new lists go before a last built-in list, else at the end; ranks never tie, also after move/delete/restore", "order: moving a source changes which value wins; the built-in list is last by default").

#### Scenario: First own list

- **WHEN** only the Austrian list is there, and the operator adds a list
- **THEN** the own list is above the Austrian list

### Requirement: Notes of all lists

The tool SHALL give the notes of a callsign from all lists that are on. It SHALL show them without the Markdown characters of PoLo, and SHALL store them as they are in the file.

Tests: `tests/callsign-store.test.mjs` ("notes show without PoLo markdown; stored notes stay verbatim").

#### Scenario: Note with a link

- **WHEN** a note in the file is `**Elmer**, [QRZ](https://example.org)`
- **THEN** the tool shows "Elmer, QRZ", and the stored note has all characters

### Requirement: The Austrian list

The list of the Austrian callsigns in the bundle SHALL be one of the lists. The operator can switch it off, but cannot delete, replace or erase it. Without IndexedDB it SHALL be the only list, and the dialog SHALL say so.

Tests: `tests/callsign-store.test.mjs` ("soft delete hides, restore brings back, erase …"); `tests/callsign-service.test.mjs` ("before init and without the store the lookup …"). The text: no test.

#### Scenario: Browser without IndexedDB

- **WHEN** IndexedDB does not work and the operator opens the dialog
- **THEN** it says "Eigene Listen brauchen IndexedDB, das dieser Browser nicht bietet. Die eingebaute Liste funktioniert weiter." ("Your own lists need IndexedDB, which this browser does not offer. The built-in list keeps working.")

### Requirement: The typing warning uses only the Austrian list

Only the Austrian list SHALL decide if an Austrian callsign is unknown. An own list SHALL NOT make a callsign official. If the Austrian list is off, there SHALL be no warning.

Tests: `tests/callsign-service.test.mjs` ("official(): the Austrian list alone, whatever other lists say"); `tests/e2e/confirm.spec.mjs` ("callsign lists: own lists answer in the info line; the typo warning stays about the official list").

#### Scenario: Unknown callsign in an own list

- **WHEN** an own list has OE0QXZ and the Austrian list does not
- **THEN** the tool shows the name of the own list, and the warning of the tool for unknown callsigns stays

### Requirement: Files that can be imported

The dialog SHALL accept a text file with "callsign notes" of Ham2K PoLo and a CSV file. The name `.csv`, or a `;` or tab in the first line with data, SHALL mean CSV. A list from Wavelog comes from its own page, see [wavelog-import](../wavelog-import/spec.md).

Tests: `tests/callsign-import.test.mjs` ("PoLo notes: title, comments, blank lines, note …", "PoLo notes: expansion shorthand and …", "CSV: header in any column order; unknown …", "parseCallsignFile: .csv or ; / tab means CSV …").

#### Scenario: Text file

- **WHEN** a text file has `# TITLE: Hams`, an empty line, `OE0QXA Anna from Linz` and the short form `..QXA 1 2`
- **THEN** the list has the name "Hams" and one entry with the note "Anna from Linz", and the message counts the short form as skipped

#### Scenario: CSV file

- **WHEN** a CSV file has the header `qth;name;rufzeichen;other`
- **THEN** the tool reads the columns by their names and ignores "other"
- **AND** the tool reads a file without a header as callsign, name, QTH

### Requirement: A wrong file changes nothing

The tool SHALL refuse a file above 8 MiB, with more than 200,000 entries, or without a callsign before the tool writes anything. The message SHALL say why, and "Die Daten bleiben unverändert." ("Nothing changed.") (WCAG 2.2 SC 3.3.1).

Tests: `tests/callsign-import.test.mjs` ("limits: too large and too many rows are …"); `tests/callsign-store.test.mjs` ("a failing import writes nothing"); `tests/e2e/netlog.spec.mjs` ("callsign lists: a file without callsigns …").

#### Scenario: Wrong file

- **WHEN** the operator selects a text file without a callsign
- **THEN** the dialog names the file and the two formats, and the lists stay as they were

### Requirement: A replacement can be undone

"Ersetzen…" ("Replace…") SHALL put a new file in place of the entries of a list and keep the version before. Then only the new entries SHALL be active (#301). "Rückgängig" ("Undo") SHALL change between the two versions. The tool erases older versions. The list from Wavelog has no "Ersetzen…".

Tests: `tests/callsign-store.test.mjs` ("re-import …", "a replacement after an undo …"); `tests/generations.test.mjs`; `tests/e2e/netlog.spec.mjs` ("callsign lists: shared dialog …").

#### Scenario: Wrong file as replacement

- **WHEN** the operator replaces a list with a wrong file and presses "Rückgängig"
- **THEN** the list has its entries from before

#### Scenario: A replacement after an undo

- **WHEN** the operator replaces a list, presses "Rückgängig", and replaces it again with a shorter file
- **THEN** the list has only the entries of the last file, and the dialog shows their number

### Requirement: Delete, restore and erase a list

"Löschen" ("Delete") SHALL hide a list, and "Wiederherstellen" ("Restore") SHALL bring it back at its place. "Endgültig löschen" ("Erase permanently") SHALL be there only for a deleted list, SHALL ask first, and SHALL remove the list and its entries (WCAG 2.2 SC 3.3.4).

Tests: `tests/callsign-store.test.mjs` ("soft delete hides, restore brings back, erase removes records and source; built-in cannot be erased", "the list order is the lookup order: the top list wins, moving changes it").

#### Scenario: List deleted by mistake

- **WHEN** the operator deletes a list and presses "Wiederherstellen"
- **THEN** the list has the same entries and the same place in the order

### Requirement: Search for a callsign

From 2 characters, the search SHALL give in this order:

- the same callsign
- callsigns that start with the text
- short forms
- callsigns with one different character
- from 3 letters names, places and notes

`?` or `*` stands for one or more characters. Each tool and the test search of the dialog SHALL use the same search in the lists that are on.

Tests: `tests/callsign-store.test.mjs` ("partial callsigns …", "search also finds …"); `tests/e2e/netlog.spec.mjs` ("callsign lists: the test …").

#### Scenario: Ways to search

- **WHEN** the lists have OE1ABC with the name Anna
- **THEN** `OE1ABC`, `OE1A`, `ABC`, `1ABC`, `OE1?BC`, `OE1ABD` and `Anna` find it

### Requirement: View of one list

"Ansehen" ("View") SHALL show the entries of a list with a search. It SHALL show at most 200 entries and SHALL say how many more there are.

Tests: `tests/e2e/netlog.spec.mjs` ("callsign lists: quick view of a list with search; columns are aligned").

#### Scenario: Large list

- **WHEN** the operator opens the view of a list with 5,000 entries
- **THEN** 200 entries are in the table, and the text says that 200 of 5,000 are shown

### Requirement: The lists are in no backup

A backup of a tool SHALL NOT have the callsign lists. The dialog SHALL say this and SHALL ask the operator to keep the original files.

Tests: no test.

#### Scenario: New device

- **WHEN** the operator restores a backup of Netlog on a new device
- **THEN** the own lists are not there
- **AND** the operator imports the files again
