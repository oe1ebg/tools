## ADDED Requirements

### Requirement: Complete data for Vienna

The addresses, names and stops of a release SHALL NOT come from an answer of the server of the city that is only a part: fewer entries than the answer states, or fewer than the minimum for that district or list. For a short answer the build SHALL use the last complete copy or SHALL stop, and SHALL name the district or list and the counts (issue #284). The minimums are in `scripts/build_location_data.py`.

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
- **THEN** the build does not use it and gets the district again; if this fails, the build stops

#### Scenario: Normal change in the data of the city

- **WHEN** an answer has all the entries that it states and not fewer than the minimum, also if the count is different from the last one
- **THEN** the build uses the new data
