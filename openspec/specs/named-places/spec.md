# named-places Specification

## Purpose

In an exercise, people say the name of a place, for example of a Lichtinsel, and not its address. The operator imports such a list, and the tool finds the place with its address and position. These lists are often not public, so they stay on the device.

Scope: the lists and their dialog "Ortslisten", now used only by Notfunk and only in German. The search for addresses is in [location-lookup](../location-lookup/spec.md), the fields of a message in [notfunk-form](../notfunk-form/spec.md). The code is in `tools/shared/README.md`, "Named places". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Own places, only on this device

The operator SHALL be able to import lists of places with names, for example the Lichtinseln. The tool SHALL store the lists only in this browser. The bundle and the repository SHALL NOT have such a list, and the tool SHALL NOT send one. (Issue #181.)

Tests: `tests/places.test.mjs` ("no place data in the repository: only the invented fixture"); `tests/e2e/notfunk.spec.mjs` ("named places: import, completion with address, map, delete and restore").

#### Scenario: Text of the dialog

- **WHEN** the operator opens the dialog "Ortslisten" ("place lists") in Notfunk
- **THEN** it says "Die Orte bleiben auf diesem Gerät. Das Tool enthält sie nicht und sendet sie nirgendwohin." ("The places stay on this device. The tool does not contain them and sends them nowhere.")
- **AND** it starts with "Gemeinsam für alle Tools." ("Shared by all tools."), and in a single file with "Nur in dieser Datei." ("Only in this file.")

### Requirement: Format of a place list

A list SHALL be a CSV file with a header line that names the columns in any order. `Name`, `Breite` (latitude) and `Länge` (longitude) SHALL be necessary. `Typ`, `Adresse` and `Aliase` are optional. The coordinates are degrees in WGS84 with a decimal point or a decimal comma. The separator can be `;`, a tab or `,`. The file can be UTF-8 or Windows-1252.

Tests: `tests/places.test.mjs` ("the fixture: BOM, ; and decimal comma, quotes …", "separators, header names and order, decimal …").

#### Scenario: File from a spreadsheet

- **WHEN** the file is `Name;Typ;Adresse;Breite;Länge;Aliase` and `Lichtinsel Musterpark;Lichtinsel;Mustergasse 1, 1210 Wien;48,2701;16,4012;LI Musterpark|Musterpark`
- **THEN** the list has one place with an address, a type and two aliases

#### Scenario: English column names

- **WHEN** the header is `name,lat,lon`
- **THEN** the tool reads the columns as name, latitude and longitude

### Requirement: A wrong line is skipped and named

The tool SHALL skip a line that it cannot use, and the dialog SHALL give the number of the line and the reason in German. The tool SHALL import the other lines. If no line is left, or if the header does not have the necessary columns, the tool SHALL change nothing (WCAG 2.2 SC 3.3.1).

Tests: `tests/places.test.mjs` ("the fixture: BOM, ; and decimal comma, quotes, skipped rows by line", "a file without a usable header writes nothing; limits are refused as a whole").

#### Scenario: Lines that are skipped

- **WHEN** a line has no name, no valid coordinates, a latitude and longitude that are exchanged (a place in Austria as 16 N, 48 E), a text above 300 characters, or more than 20 aliases
- **THEN** the tool skips the line, and the dialog names it with its reason

### Requirement: Limits of the place lists

The tool SHALL refuse a file above 2 MiB or with more than 10,000 places completely. All lists that are not deleted SHALL have at most 50,000 places together. The tool SHALL refuse an import or a restore of a list above this. The check SHALL be before the tool writes anything.

Tests: `tests/places.test.mjs` ("a file without a usable header writes nothing; limits are refused as a whole", "store: the total limit refuses an import or a restore before writing").

#### Scenario: Too many places together

- **WHEN** the lists have 45,000 places and the operator imports a file with 6,000
- **THEN** the tool changes nothing, and the message names 50,000 and 51,000

### Requirement: Replace, delete, restore and erase a place list

"Ersetzen…" ("replace") SHALL keep the version before, and "Rückgängig" ("undo") SHALL change between the two. "Löschen" ("delete") SHALL hide a list and "Wiederherstellen" ("restore") SHALL bring it back. "Endgültig löschen" ("erase") SHALL be there only for a deleted list and SHALL ask first (WCAG 2.2 SC 3.3.4).

Tests: `tests/places.test.mjs` ("store: stable name; lists, replace with undo …"); `tests/e2e/notfunk.spec.mjs` ("named places: import, completion with address …").

#### Scenario: A replacement after an undo

- **WHEN** the operator replaces a list, presses "Rückgängig", and replaces it again with a shorter file
- **THEN** the list has only the places of the last file

### Requirement: Export of a place list

"Exportieren" ("export") SHALL write a list in the format of the import, with `;`, a decimal comma and UTF-8 with BOM. An import of this file SHALL give the same places. The cells follow [csv-export](../csv-export/spec.md). The import SHALL remove the `'` that the export put in front.

Tests: `tests/places.test.mjs` ("export round-trips through the import (also formula-like names)").

#### Scenario: Name that looks like a formula

- **WHEN** a place has the name `=Test`, and the operator exports the list and imports the file
- **THEN** the name is `=Test` again

### Requirement: Search for a place

From 2 characters, the search SHALL find names and aliases without a difference between capital and small letters, umlauts, ß and punctuation. It SHALL give in this order:

1. the same name
2. names that start with the text
3. names with words that start with the text
4. from 3 characters, names that contain the text

Tests: `tests/places.test.mjs` ("search: exact name or alias, prefix, words, folding; resolve only exact").

#### Scenario: Alias without an umlaut

- **WHEN** a place has the alias "Grünpark" and the operator types "grunpark"
- **THEN** the place is the first result

### Requirement: Places in the field "Ort"

In the field "Ort" (place) of Notfunk, a place whose name or alias is the same as the typed text SHALL win and SHALL be used automatically, but not if the operator set the automatic use to never. Other places SHALL be after an address that is used automatically, or first. The address search is in [location-lookup](../location-lookup/spec.md).

Tests: `tests/places.test.mjs` ("merge into the address lookup: an …"); `tests/e2e/notfunk.spec.mjs` ("named places: import, completion with …").

#### Scenario: Exact name

- **WHEN** the operator types "Lichtinsel Musterpark" and leaves the field
- **THEN** the message has the place of the own list, not an address with a similar name

### Requirement: The entry keeps its own copy of the place

A message SHALL store the place with its name, address, type, position and list. A later change or removal of the list SHALL NOT change a stored message.

Tests: `tests/places.test.mjs` ("a picked place is a location snapshot: address in the info line, on the map"). The removal of a list: no test.

#### Scenario: List erased later

- **WHEN** the operator erases the list after the exercise
- **THEN** the messages still have the places and the map shows them

### Requirement: The lists are optional

Without IndexedDB, the dialog SHALL say "Ortslisten brauchen IndexedDB, das dieser Browser nicht bietet. Die Adresssuche funktioniert weiter." ("Place lists need IndexedDB, which this browser does not offer. The address search still works.") The lists are in no backup, and the dialog SHALL say that the operator must keep the file or export the list.

Tests: no test.

#### Scenario: New device

- **WHEN** the operator restores a backup of Notfunk on a new device
- **THEN** the messages have their places, but the lists are not there
- **AND** the operator imports the files again
