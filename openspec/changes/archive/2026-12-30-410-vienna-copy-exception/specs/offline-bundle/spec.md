## MODIFIED Requirements

### Requirement: Release and weekly builds survive an outage of the Vienna data

The release build and the weekly rebuild SHALL download each Vienna source again. When a download fails or is incomplete, the build SHALL use the saved copy of that source if its download was at most 90 days before. The copy of 2026-10-10 has its own end date (issue #410). The log and the release notes SHALL name each such source and its age. Past the limit the build SHALL stop and name the source, the age and the limit (issue #365).

Tests: `tests/data-cache.test.mjs`. Workflows: no test.

#### Scenario: All sources are available

- **WHEN** a release build or a weekly rebuild runs and every Vienna source (addresses, GIP names, stops, district borders) answers completely
- **THEN** the build uses only fresh downloads, also when a younger saved copy is there

#### Scenario: A source fails, and its copy is within the limit

- **WHEN** the download of district 22 fails, and its saved copy is 89 or 90 days old
- **THEN** the build passes with that copy, and the other sources are fresh
- **AND** the log and the release notes ("Data from saved copies") name district 22 and the age

#### Scenario: A source fails, and its copy is too old

- **WHEN** the download of a source fails, and its saved copy is 91 days old
- **THEN** the build stops, and the message names the source, "91 days old" and "limit 90 days"

#### Scenario: A source fails, and there is no copy

- **WHEN** the download of a source fails, and there is no saved copy
- **THEN** the build stops, as before this change

#### Scenario: The district borders fail once

- **WHEN** the first request for the district borders fails, and the second one succeeds
- **THEN** the build uses the second answer
- **AND** an answer with 22 districts is refused

#### Scenario: Checks before publication

- **WHEN** a build uses a saved copy
- **THEN** the data checks, the ADIF cross-checks and `validate-dist.yml` still run and must pass before the tarball is published

## ADDED Requirements

### Requirement: The saved Vienna copy of 2026-10-10 has a fixed end date

When a download fails, a saved copy of a Vienna source downloaded on 2026-10-10 (UTC) SHALL be usable until the end of 2027-02-07 UTC. After that date the build SHALL stop. The log, the failure message and the release notes SHALL name the age and this exception with its end date. Every other saved copy SHALL keep the limit of 90 days (issue #410).

Tests: `tests/data-cache.test.mjs`.

#### Scenario: The saved copy of 2026-10-10

- **WHEN** the download of a source fails on 2027-02-07, and its saved copy was downloaded on 2026-10-10
- **THEN** the build passes with that copy
- **AND** the log and the release notes name the source, the age and the exception with the end date 2027-02-07

#### Scenario: The exception ends

- **WHEN** the download of a source fails on 2027-02-08, and its saved copy was downloaded on 2026-10-10
- **THEN** the build stops, and the message names the source, the age and the end date 2027-02-07

#### Scenario: Copies of other days keep the limit

- **WHEN** the download of a source fails on 2027-01-10, and its saved copy was downloaded on 2026-10-11
- **THEN** the build stops, and the message names "91 days old" and "limit 90 days"
