## Why

The build of the location data accepts an address list that the server of the city delivered only in part. It puts the list in the cache in place of the complete one, and the weekly data build can publish it. Confirm and Notfunk then find a different street, and nothing says that the data is incomplete. This happened one time: 88,390 of 181,425 addresses. The tests of the data do not find a district that is half empty in 15 of 23 cases. Issue #284.

## What Changes

- The build refuses an answer that has fewer entries than it states, or fewer than the minimum for that district or list.
- The build asks again for a short answer, as it does after a broken connection. Then it uses the last complete copy, or it stops.
- A short answer does not go into the cache. A short copy that is in the cache already is not used.
- The message names the district or list and the counts.

Fixes #284.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `location-lookup`: new: "Complete data for Vienna".

## Impact

- Tools: Confirm and Notfunk, which use the data.
- Files: `scripts/build_location_data.py`, `tests/location-data-build.test.mjs`, `tools/confirm/README.md`.
- No change to the format of `vienna-locations.json`.
- The weekly data build uses the newest release, so it gets the fix with the next release.

Out of scope: the caches of the other data scripts; the limits of the file-size tests and the gold set; the values of the minimums for GIP names and stops; the workflow files.
