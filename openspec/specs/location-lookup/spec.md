# location-lookup Specification

## Purpose

This spec is about the search for a place from what an operator hears. This can be an address, a landmark, a postcode or a locator, often incomplete or with errors. It works without a network. In an emergency a wrong place is worse than no place, so each result says how certain it is.

Scope: Confirm and Notfunk, which share the search, its data and its settings. This spec says what a query gives. What Confirm does with the answer is in [confirm-location](../confirm-location/spec.md). The panel is in [location-search-panel](../location-search-panel/spec.md). The scores and the sources of the data are in `tools/confirm/README.md`, "Location lookup".

Open, not a rule of this spec (conflicts 12, 13, 25 and 26 of the change `242-baseline-confirm`):

- a PLZ outside Vienna with an unknown street gives the area of the PLZ only if no place around Vienna has a similar name ("2340 Hauptstraße" does not)
- an estimated place ("zwischen A und B", a coarse UTMREF) is used automatically when the setting is "wahrscheinlich" (likely)
- a Bezirk or a Gemeinde found by its name can be "hoch" (high), or "exakt" (exact) with a PLZ or a locator that fits. But the point is only the middle of an area.
- the nearest house number can be "hoch" when the number does not exist

The last two are used automatically at the default setting. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: One search for all forms of a place

The search SHALL take free text and SHALL give a list of places, the best first. It SHALL understand addresses, streets, landmarks, a PLZ (postcode), a Bezirk (district), a Gemeinde (municipality), locators, coordinates and UTMREF, also combined. It SHALL run on the device, without a network.

Tests: `tests/location-search.test.mjs` ("exact address …", "POIs, aliases, and ambiguous names", "coordinates …"); `tests/confirm-offline.test.mjs`; `tests/e2e/confirm.spec.mjs`.

#### Scenario: Examples

- **WHEN** the operator types one of these texts
- **THEN** the first result is:

| Text | First result |
| --- | --- |
| `Quellenstraße 10` | the address, 1100 Wien, JN88ee |
| `Donauturm` | the landmark, 1220 Wien |
| `2340` | 2340 Mödling, the area |
| `Bezirk Liezen` | the district in Styria |
| `JN77rb` | the square, 8010 Graz |
| `48.2085, 16.3731` | the point, 1010 Wien |
| `Donauinsel 1220 JN88ge` | the island, the part in 1220 nearest to JN88ge |

#### Scenario: Nothing found

- **WHEN** the operator types "Xyzzyweg"
- **THEN** the list is empty

### Requirement: What a result has

A result SHALL have an official name, its kind, the coordinates, a locator and the confidence, and, if known, the PLZ and the district. It SHALL say why it fits, for example "Name exakt" (exact name), and SHALL have a note if the point is an estimate.

Tests: `tests/location-search.test.mjs` ("exact address -> PLZ, coordinates, 6-char locator"); `tests/location-freetext.test.mjs` ("position words are stripped and shown; …").

#### Scenario: Address

- **WHEN** the operator types "Waehringerstr 42"
- **THEN** the first result is "Währinger Straße 40-42", 1090, JN88ef, with the confidence "exakt" (exact)

### Requirement: Usual ways to write a name

The search SHALL accept these as the same name:

- ss for ß
- ae for ä
- short forms such as "Str.", "G.", "Pl." and "St."
- different hyphens and blanks

It SHALL also find names with small typing errors, with less confidence.

Tests: `tests/location-parse.test.mjs` ("spelling variants share a search key"); `tests/location-search.test.mjs` ("misspelled street finds the canonical street"); `tests/location-goldset.test.mjs`.

#### Scenario: Short form

- **WHEN** the operator types "Waehringerstr."
- **THEN** the search finds "Währinger Straße" with an exact name

#### Scenario: Typing error

- **WHEN** the operator types "Quellenstrase 10"
- **THEN** "Quellenstraße 10" is the first result with "wahrscheinlich" (likely), not "exakt"

### Requirement: House numbers

The search SHALL find a house number also inside a range and with a letter or a door number. If the street does not have the number, the result SHALL be the nearest number and SHALL say so.

Tests: `tests/location-parse.test.mjs` ("house numbers"); `tests/location-search.test.mjs` ("house number inside a range, and nearest number when missing").

#### Scenario: Number in a range

- **WHEN** the operator types "Quellenstraße 42"
- **THEN** the result is "Quellenstraße 42-44"

#### Scenario: Number that does not exist

- **WHEN** the operator types "Quellenstraße 9999"
- **THEN** the result is the nearest number with the note "Nr. 9999 nicht gefunden – nächste Nr. 219" (not found, nearest number)

### Requirement: Additional data selects the place

A PLZ, a district or a locator in the text SHALL move the places that fit it to the front. Such data SHALL move the places that contradict it to the back. The result SHALL say if it fits. The weights are in `tools/confirm/README.md`, "Location lookup".

Tests: `tests/location-search.test.mjs` ("PLZ evidence outranks other sections; contradictory PLZ is penalized", "district name narrows the search", "locator evidence re-ranks; …").

#### Scenario: Name that is there several times

- **WHEN** the operator types "Kahlenberg" and then "Kahlenberg 1190"
- **THEN** the first text gives "wahrscheinlich" and the second one "exakt"

### Requirement: Five levels of confidence

Each result SHALL have one of five levels. The list SHALL show the level in words, not by colour only (WCAG 2.2 SC 1.4.1).

Tests: `tests/location-search.test.mjs` ("weak fuzzy matches are never auto-selected", "POIs, aliases, and ambiguous names"); `tests/location-goldset.test.mjs`.

#### Scenario: Levels

- **WHEN** the search finds a place
- **THEN** the level has this meaning:

| Level | Meaning |
| --- | --- |
| "exakt" (exact) | the name fits and a house number, a PLZ, a district or a locator confirms it. An exact point also has this level. |
| "hoch" (high) | the name fits and no other place has it |
| "wahrscheinlich" (likely) | good match with an open point, or only a PLZ, the number of a district or a locator |
| "mehrdeutig" (ambiguous) | two good matches more than 500 m apart |
| "unsicher" (uncertain) | weak match or an estimate |

### Requirement: The level for automatic use

The search SHALL name one result for automatic use if its level is at or above the setting of the operator. The setting is "exakt", "hoch" (the default), "wahrscheinlich" or "nie" (never). Results with "mehrdeutig" or "unsicher" SHALL NOT be used automatically.

Tests: `tests/location-search.test.mjs` ("autoSelect levels: unknown level never auto-selects", "weak fuzzy matches are never auto-selected"); `tests/location-goldset.test.mjs`.

#### Scenario: Area only

- **WHEN** the setting is "hoch" and the text is "2340"
- **THEN** no result is used automatically
- **AND** with the setting "wahrscheinlich" the result for automatic use is 2340 Mödling

### Requirement: An estimate does not look exact

A result that the search had to estimate SHALL have a limit for its level, as in the scenario.

Tests: `tests/location-freetext.test.mjs` ("street corners: …", "a family name lists its members, none auto-selected", "generic street names …"); `tests/location-names.test.mjs` ("former and colloquial names: …").

#### Scenario: Limits

- **WHEN** a place is found in one of these ways
- **THEN** its level is at most:

| Found by | At most |
| --- | --- |
| former, colloquial, short or other name | "hoch" |
| name with another word for its kind ("Spital Floridsdorf") | "hoch" |
| PLZ, number of a district or locator alone, or UTMREF with 6 digits or less | "wahrscheinlich" |
| street corner up to 150 m, "zwischen A und B" | "wahrscheinlich" |
| kind of place near an area, or all words inside a longer name | "wahrscheinlich" |
| street name that many municipalities have, without PLZ, district or locator | "wahrscheinlich" |
| street corner up to 500 m, begin of a PLZ | "unsicher" |

### Requirement: Other names of a place

The search SHALL find places by former, colloquial and short names. The search SHALL show the official name together with the name that was found and its kind.

Tests: `tests/location-names.test.mjs` ("former and colloquial names: shown as such, capped at "high"", "curated aliases carry their type").

#### Scenario: Former name

- **WHEN** the operator types "Rudolfstiftung"
- **THEN** the result is "Klinik Landstraße", and it says that "Rudolfstiftung" is a "früherer Name" (former name)

### Requirement: Words for a position

The search SHALL ignore words such as "beim", "Nähe", "vor dem" or "gegenüber" (at, near, in front of, opposite) if the rest is a place. The search SHALL then say that the point is the place itself. Names that start with such a word SHALL stay complete.

Tests: `tests/location-freetext.test.mjs` ("position words are stripped and shown; the place keeps its confidence", "known names starting with a position word are kept").

#### Scenario: Near a station

- **WHEN** the operator types "beim Schottentor"
- **THEN** the result is "Schottentor" with the reason "Lage „beim“" (position "at")

### Requirement: Street corners

For two streets with "Ecke", "/", "und" or "Kreuzung" (corner, and, crossing) the result SHALL be the middle of their nearest points. Points up to 150 m apart SHALL give a corner, and points up to 500 m apart an approximate corner. Farther apart, each street SHALL be a result of its own with the level "unsicher".

Tests: `tests/location-freetext.test.mjs` ("street corners: …"); `tests/location-names.test.mjs` ("a corner with a one-point side: vague, "low"; nothing near: each side alone").

#### Scenario: Corner at the Gürtel

- **WHEN** the operator types "Gürtel Ecke Thaliastraße"
- **THEN** the first result is "Lerchenfelder Gürtel / Thaliastraße" with "wahrscheinlich", and it says "„Gürtel“ = Lerchenfelder Gürtel"

### Requirement: Between two places

"zwischen A und B" (between A and B) SHALL give the middle of the two places if they are not more than 5 km apart, and then A and B with the level "unsicher".

Tests: `tests/location-names.test.mjs` (""zwischen A und B": the midpoint, then A and B").

#### Scenario: Two places near each other

- **WHEN** the operator types "zwischen Praterstern und Riesenrad"
- **THEN** the first result is the middle, with the distance of the two places in its note

### Requirement: Streets with one common name

A name that stands for a group of streets in Vienna ("Gürtel", "Ring", "Kai", "Lände") SHALL list the streets of the group. None of these streets SHALL be used automatically.

Tests: `tests/location-freetext.test.mjs` ("a family name lists its members, none auto-selected").

#### Scenario: Gürtel

- **WHEN** the operator types "Gürtel"
- **THEN** the list has "Döblinger Gürtel", "Währinger Gürtel" and others, the first with "mehrdeutig"

### Requirement: Kind of place and a name or an area

A word for a kind of place (church, hospital, station, fire service, school and others) together with a name or an area SHALL find the place with that name first. Then the search SHALL find places of that kind near the area, with the distance.

Tests: `tests/location-freetext.test.mjs` ("category word + area, + name, + district", "all query words inside a longer name").

#### Scenario: Underground station

- **WHEN** the operator types "U6 Josefstädter Straße"
- **THEN** the first result is the station, not the street

#### Scenario: Church in an area

- **WHEN** the operator types "Kirche Mauer" (church Mauer)
- **THEN** the results are churches near Mauer, each with its distance

### Requirement: Coverage of the data

Streets, addresses and landmarks SHALL cover Vienna, and landmarks also the area around it. PLZ, Gemeinden and Bezirke SHALL cover all of Austria. The search SHALL mark a place outside Vienna "außerhalb Wiens" (outside Vienna) and SHALL put it after a place in Vienna with the same name. The PLZ of a place outside Vienna is an estimate.

Tests: `tests/location-names.test.mjs` ("places around Vienna: …", "places around Vienna get an estimated PLZ/Gemeinde; …"); `tests/location-areas.test.mjs`.

#### Scenario: Same name two times

- **WHEN** the operator types "Mauer"
- **THEN** Mauer in the 23rd district of Vienna comes before places with this name outside Vienna

#### Scenario: Only the data for Vienna is there

- **WHEN** the file with the areas of Austria is missing
- **THEN** the search works for Vienna

### Requirement: PLZ, Gemeinde and Bezirk as an area

A PLZ, a Gemeinde or a Bezirk SHALL give an area. The area has the middle of its addresses, and the locators that have 95 % of its addresses, at most 12, the largest first. The begin of a PLZ SHALL give the PLZ that start with it.

Tests: `tests/location-areas.test.mjs` ("PLZ alone -> area with centre locator and covered squares", "Gemeinde name -> its PLZ first, its Bezirk next (not ambiguous)", "partial PLZ completes").

#### Scenario: PLZ over two squares

- **WHEN** the operator types "2340"
- **THEN** the result has the locators JN88db and JN88dc, and the short list shows "JN88db +1"

### Requirement: Locators

A locator with an even number of characters from 4 to 20 SHALL give its square with the middle as the point. It SHALL also give the PLZ in this square. A locator is an area and not a point, as a UTMREF is.

Tests: `tests/location-maidenhead.test.mjs` ("full length up to 20 characters …", "validation"); `tests/location-search.test.mjs` ("locator evidence re-ranks; …"); `tests/location-areas.test.mjs` ("locator -> Austrian PLZ in that square").

#### Scenario: Square outside Vienna

- **WHEN** the operator types "JN77rb"
- **THEN** the result has the PLZ 8010 Graz

### Requirement: Coordinates

Coordinates in degrees, with a point or a comma for the decimals, SHALL give the point with the nearest address and its PLZ. If no address in Vienna is near, the result SHALL say so and SHALL have "wahrscheinlich".

Tests: `tests/location-search.test.mjs` ("coordinates -> nearest PLZ"); `tests/location-parse.test.mjs` ("postcode, locator, coordinates, district evidence").

#### Scenario: Point in Graz

- **WHEN** the operator types "47.07, 15.43"
- **THEN** the note says "Weit entfernt von jeder Wiener Adresse (außerhalb Wiens?)" (far from each address in Vienna)

### Requirement: UTMREF

The search SHALL read a UTMREF with and without blanks. Without a zone it SHALL use the zone of the own position, or else 33U, and SHALL say so. A UTMREF is an area: 10 digits are 1 m, 8 are 10 m, 6 are 100 m, 4 are 1 km. Text without a zone SHALL be a UTMREF only if it is all of the input.

Tests: `tests/location-search.test.mjs` ("UTMREF input: an area result, zone from the reference or 33U"); `tests/utm.test.mjs` ("parse: rejects what is not a UTMREF").

#### Scenario: Without zone

- **WHEN** the operator types "XP 0201 4038" and no own position is known
- **THEN** the result is "33U XP 0201 4038 (10 m)" with the note "ohne Zone eingegeben – 33U angenommen" (no zone given, 33U assumed)

### Requirement: Copy and open a result

A result card in the panel "📍 Standort" SHALL have buttons that copy the address, coordinates, PLZ, locator and UTMREF, and all locators of an area. Links to Google Maps and OpenStreetMap SHALL be visible only with a network, and SHALL open only when the operator selects one. The panel itself is in the spec `location-search-panel`.

Tests: `tests/confirm-map.test.mjs` ("map links: …"); `tests/confirm-offline.test.mjs` ("the link-only module really only provides links"). Copy: no test.

#### Scenario: Network is lost

- **WHEN** the browser goes offline
- **THEN** the links to the maps disappear and the copy buttons stay

### Requirement: Settings of the search

The operator SHALL be able to set these settings:

- the length of the locator (4, 6, 8 or 10 characters, 6 at first)
- the precision of the UTMREF (1, 10 or 100 m, 1 m at first)
- if the log shows the UTMREF (no at first)
- the level for automatic use

Confirm and Notfunk SHALL share and keep the settings.

Tests: `tests/confirm-locfield.test.mjs` ("UTMREF in the info line only when asked, typed UTMREF kept"). The settings: no test.

#### Scenario: Shorter locator

- **WHEN** the operator chooses 4 characters
- **THEN** the cards show JN88 in place of JN88ee

### Requirement: Complete data for Vienna

The addresses, names and stops of a release SHALL NOT come from an answer of the server of the city that is only a part. A part has fewer entries than the answer states, or fewer than the minimum for that district or list. For a short answer the build SHALL use the last complete copy or SHALL stop, and SHALL name the district or list and the counts (issue #284). The minimums are in `scripts/build_location_data.py`.

Tests: `tests/location-data-build.test.mjs`.

#### Scenario: Part of a district, with an older complete copy

- **WHEN** the answer for the 22nd district has 100 entries fewer than it states, and an older complete copy is there
- **THEN** the build uses the older copy and does not change it, and the message names district 22 and both counts

#### Scenario: Part of a district, without a copy

- **WHEN** the answer for the 22nd district has 100 entries fewer than it states, and no copy is there
- **THEN** the build stops with a message that names district 22 and both counts, and keeps no copy of the answer

#### Scenario: Answer that states a count that is too small

- **WHEN** the answer for the 22nd district has half of the minimum and states that count
- **THEN** the build refuses it in the same way, and the message names the count and the minimum

#### Scenario: Short copy in the cache

- **WHEN** the copy of the 22nd district from the day before is short
- **THEN** the build does not use it and gets the district again
- **AND** if this fails, the build stops

#### Scenario: Normal change in the data of the city

- **WHEN** an answer has all the entries that it states and not fewer than the minimum, also if the count is different from the last one
- **THEN** the build uses the new data
