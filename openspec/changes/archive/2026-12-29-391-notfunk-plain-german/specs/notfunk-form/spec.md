## MODIFIED Requirements

### Requirement: Typed dates and times

A date SHALL be read as `YYYY-MM-DD` or `YYYYMMDD`, a time as `HH:MM`, `HHMM` or `HH.MM`, with one or two digits for the hour. When the operator leaves the field, the field SHALL show `YYYY-MM-DD` or `HH:MM`. Other text SHALL stay as typed and SHALL block the save with an example of the correct form.

Tests: `tests/notfunk-form.test.mjs` ("dates and times are typed in one fixed format: …"); `tests/e2e/notfunk.spec.mjs` ("draft restore keeps a Stichzeit typed as 1405").

#### Scenario: Short forms

- **WHEN** the operator types `20261008` as the date and `1405` or `14.05` as the time
- **THEN** the fields show `2026-10-08` and `14:05`

#### Scenario: Date without zeros

- **WHEN** the operator types `2026-9-1` and saves
- **THEN** nothing is saved, and the field says "Datum als JJJJ-MM-TT, zum Beispiel 2026-10-08" ("date as …, for example …")

#### Scenario: Parts left empty

- **WHEN** the operator saves with an empty date and the time 14:05
- **THEN** the date is today
- **AND** with both fields empty the time is the time of the save
- **AND** with a date but no time the save is refused with "Uhrzeit fehlt" ("time is missing")
