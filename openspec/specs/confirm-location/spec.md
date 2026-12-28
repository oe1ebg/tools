# confirm-location Specification

## Purpose

This capability covers the place of a check-in. The operator types what the station says, and the tool adds the official name, the postcode, the coordinates and the locator. The log says where each place came from, because a place that nobody confirmed must not look like a report.

Scope: the location fields of Confirm ("QTH", "Standort"). What a query gives is in [location-lookup](../location-lookup/spec.md). The place field of Notfunk has its own spec (issue #243).

These points are open and are not rules of this spec (conflicts 20 and 28 of the change `242-baseline-confirm`). The days in "zuletzt …" and "früheres Log …" are not in the ISO format. The last place of a station, when the tool suggests it, overwrites a PLZ that the operator typed. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: The place is found while typing

The location field of a line SHALL search while the operator types and SHALL show up to 6 places under the field. What the search finds is in the spec `location-lookup`. The tool SHALL use a place at or above the level "Im Log automatisch übernehmen ab" (use in the log from) without a key press.

Tests: `tests/confirm-locfield.test.mjs` ("location origin: search result keeps the typed text"). The field: no test.

#### Scenario: Address

- **WHEN** the operator types "Quellenstraße 10" and the setting is "hoch" (high)
- **THEN** the line under the field says "✓ Quellenstraße 10, 1100 · JN88ee (automatisch, exakt)" (automatic, exact) with a link "ändern" (change)

#### Scenario: Not certain

- **WHEN** the operator types "Mauer"
- **THEN** the tool uses no place by itself, and the operator can choose one with ↓ and Enter

### Requirement: Typed text and chosen text

A place that the tool uses by itself SHALL leave the typed text as it is. A place that the operator chooses SHALL replace the text with the official name. In both cases the line SHALL keep what the operator typed.

Tests: `tests/confirm-locfield.test.mjs` ("location origin: search result keeps the typed text"); `tests/confirm-export.test.mjs` ("location origin and typed text go into CSV, ADIF and KML"). The text in the field: no test.

#### Scenario: Operator chooses

- **WHEN** the operator types "beim Schottentor" and presses Enter in the list
- **THEN** the field has "Schottentor", and the export gives "beim Schottentor" as the typed text

### Requirement: A place never stops a save

The tool SHALL save a line also if it did not find the place, or if the search is not finished. The log SHALL then show the text with "nicht zugeordnet" (not assigned).

Tests: `tests/confirm-export.test.mjs` ("location field: resolved location in CSV columns …"). The log view: no test.

#### Scenario: Unknown place

- **WHEN** the operator types "im Wald" (in the wood) and saves
- **THEN** the line has the text "im Wald", and the cells for coordinates and locator are empty in the CSV

### Requirement: PLZ of the line

These places SHALL fill the PLZ field of a template only if it is empty or still has a value that the tool filled:

- a place found from the typed text
- the offered place from a callsign list

These places SHALL set the PLZ if the place has one:

- a place chosen from the search results
- the last place of the station chosen from the list

When the tool only suggests the last place, it sets the PLZ too. This is open (see Purpose).

Tests: no test.

#### Scenario: PLZ typed by the operator

- **WHEN** the operator typed the PLZ 1180 and then the tool uses a place in 1100 from the typed text by itself
- **THEN** the field still has 1180

### Requirement: Check of the PLZ

When the PLZ has 4 characters or more, the tool SHALL check it and SHALL show a hint in text beside it. A shorter one gets no hint. A hint SHALL NOT stop the save (WCAG 2.2 SC 3.3.1).

Tests: `tests/e2e/confirm.spec.mjs` ("the entry form does not move while its info lines appear") for the unknown PLZ. The other hints: no test.

#### Scenario: Hints

- **WHEN** the PLZ is "12a0", or does not exist, or is not the PLZ of the place
- **THEN** the hint is "⚠ PLZ: 4 Ziffern" (4 digits), "⚠ PLZ 9999 unbekannt" (unknown), or "⚠ PLZ ≠ Standort" with the PLZ of the place

### Requirement: The last place of a station is suggested

The tool SHALL remember the last place of each callsign over all logs. When the operator leaves the callsign field, it SHALL put this place into an empty location field, with the mark "↺ vorgeschlagen" (suggested). Typed text SHALL replace it. It SHALL NOT overwrite text in the location field and SHALL NOT come while the operator edits a saved line.

Tests: `tests/confirm-locfield.test.mjs` ("location origin: taking over an earlier location clears the old typed text"). The suggestion: no test.

#### Scenario: Station from last week

- **WHEN** OE1ABC gave "Quellenstraße 10" in an earlier log and the operator types OE1ABC and goes on
- **THEN** the field has "Quellenstraße 10" with the mark and the day

#### Scenario: Callsign corrected

- **WHEN** the operator changes the callsign to a station without an earlier place
- **THEN** the suggestion goes away and the field is empty

### Requirement: The place of the licence is an offer only

The place from a callsign list SHALL NOT go into the location field by itself. The tool SHALL offer it in the list of the field with its origin, after the last place of the station.

Tests: `tests/confirm-locfield.test.mjs` ("locationOptions: last location first, then the callsign-list city", "locationOptions: city equal to …"); `tests/e2e/confirm.spec.mjs` ("callsign lists: the name from the lists shows …").

#### Scenario: New station

- **WHEN** the operator types a new callsign that the official list has with 1030 Wien
- **THEN** the location field stays empty, and its list offers "laut Rufzeichenliste: 1030 Wien" (from the callsign list)

### Requirement: The origin of a place

A line SHALL have the origin of its place, so that a reader knows if the station said it. The log SHALL show it as a short word in the small line under the place. CSV, ADIF and KML SHALL have it.

Tests: `tests/confirm-locfield.test.mjs` ("location origin: keys, labels and text", "location origin: suggestions carry …"); `tests/confirm-export.test.mjs` ("location origin and typed text go into CSV, ADIF and KML").

#### Scenario: Origins

- **WHEN** a line has a place
- **THEN** the origin is one of these:

| Origin | In the log | In CSV, `COMMENT` of ADIF and KML |
| --- | --- | --- |
| typed and found | "Suche" | "Suche" (search) |
| place of the licence, official list | "Call" | "Rufzeichenliste, Lizenzadresse" (callsign list, licence address) |
| place from another list | "Liste" | "eigene Rufzeichenliste" (own callsign list) |
| last place of the station | "früher" | "früheres Log" (earlier log) with the day |
| text without a found place | "Text" | "Freitext" (free text) |

### Requirement: How the place was found

If the tool found a place by another name, the log SHALL say so beside the place. The log SHALL also say so if the place is a corner, an area between two places, or a place outside Vienna. This is information and not a warning.

Tests: `tests/confirm-locfield.test.mjs` ("name type, matched name and Umland are stored and shown"); `tests/confirm-export.test.mjs` ("how a location was named goes into CSV, ADIF and KML").

#### Scenario: Former name of a hospital

- **WHEN** the operator typed "Rudolfstiftung" and the place is "Klinik Landstraße"
- **THEN** the line says "früher „Rudolfstiftung“" (formerly)

### Requirement: UTMREF of a place

The UTMREF of a found place SHALL come from its coordinates, with 1 m in exports. A UTMREF that the operator typed SHALL stay as typed, also in exports, so it does not look more exact than it was. The log SHALL show the UTMREF only if the operator sets it.

Tests: `tests/confirm-locfield.test.mjs` ("UTMREF in the info line only when asked, typed UTMREF kept"); `tests/confirm-export.test.mjs` ("UTMREF in CSV …").

#### Scenario: Typed with 8 digits

- **WHEN** the operator types "33U XP 0076 4175"
- **THEN** the CSV has `33U XP 0076 4175`, not 10 digits
