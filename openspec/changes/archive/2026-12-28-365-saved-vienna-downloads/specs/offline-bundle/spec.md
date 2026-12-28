## ADDED Requirements

### Requirement: Release and weekly builds survive an outage of the Vienna data

The release build and the weekly rebuild SHALL download each Vienna source again (addresses, GIP names, stops, district borders). When a download fails or is incomplete, the build SHALL use the saved copy of that source if its download was at most 90 days before. The log and the release notes SHALL name each such source and its age. With an older copy the build SHALL stop and name the source, the age and the limit (issue #365).

Tests: `tests/data-cache.test.mjs`. Workflows: no test.

#### Scenario: All sources are available

- **WHEN** a release build or a weekly rebuild runs and every Vienna source answers completely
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

### Requirement: A saved Vienna download keeps its age

An incomplete answer SHALL NOT replace a saved copy. A saved copy SHALL keep its download time through save, restore and repeated use. The build SHALL NOT use a missing or damaged saved copy (issue #365).

Tests: `tests/data-cache.test.mjs`; `tests/location-data-build.test.mjs`.

#### Scenario: Incomplete answer

- **WHEN** the server sends answers with only a part of the features, and then fails
- **THEN** the build retries, uses the saved copy, and the file and its download time stay as they were

#### Scenario: Download time through save and restore

- **WHEN** a build uses a saved copy, saves it, and a later build restores it and uses it again
- **THEN** both builds give the same download date

#### Scenario: Missing or damaged asset

- **WHEN** the asset or its checksum is missing, the checksum is wrong, or a file in it has a wrong SHA-256 or a path outside the cache
- **THEN** the build does not use that data, gives a warning and continues with fresh downloads

#### Scenario: First saved copy

- **WHEN** a maintainer packs an existing `.cache/` from before this change
- **THEN** each file keeps its original download time, and the age limit applies to it

### Requirement: The saved Vienna downloads are published with attribution

After a weekly rebuild that passed all checks, the build SHALL save the raw Vienna downloads as `vienna-downloads.tar.gz` on the release `data-latest`, with a SHA-256 checksum and the CC BY 4.0 attribution. The SOTA summits, the callsign list and the repeaters SHALL NOT be in this asset (issue #365).

Tests: `tests/data-cache.test.mjs` ("notes name each saved copy …"). The save step in `data.yml`: no test.

#### Scenario: Weekly rebuild passes

- **WHEN** the weekly rebuild and its checks pass
- **THEN** `data-latest` has `vienna-downloads.tar.gz`, its `.sha256`, and notes with "Datenquelle: Stadt Wien – data.wien.gv.at" and the licence
