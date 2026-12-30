## Why

The release build and the weekly rebuild use a saved copy of a Vienna source only up to 90 days after its download. The only saved copy on `data-latest` was downloaded on 2026-10-10. On 2026-12-28, `data.wien.gv.at` answered HTTP 500. If the server is still down on 2027-01-11, the weekly rebuild finds a copy 93 days old and stops. `publish` then does not run, and the callsign, repeater, summit and location data on `data-latest` stay at the state of the week before.

The owner decided on 2026-12-30: the weekly updates use the older copy for a while, with a fixed end date, so that the other data stays up to date.

Fixes #410.

## What Changes

- `scripts/data_cache.py` gets one dated exception: a saved copy downloaded on 2026-10-10 (UTC) stays usable until the end of 2027-02-07 UTC. That is 120 days, the limit of 90 days plus one reuse period of 30 days. Every other copy keeps the limit of 90 days.
- The log, the failure message and the release notes ("Data from saved copies") name the limit that applies: "limit 90 days", or the exception with its end date.
- The texts that explain the limit get one sentence about the exception.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `offline-bundle`: "Release and weekly builds survive an outage of the Vienna data" points to the exception. A new requirement, "The saved Vienna copy of 2026-10-10 has a fixed end date", holds it.

## Impact

- Tools: Confirm and Notfunk (the Vienna location data and the basemap). The data in the bundle does not change.
- Files: `scripts/data_cache.py`, `tests/data-cache.test.mjs`, `README.md`, `tools/confirm/README.md`, `Justfile`, `scripts/build_location_data.py`, `scripts/build_map_data.py`.
- `data.yml` builds the newest release tag with the scripts of that tag. The exception reaches the weekly rebuild only after the owner tags a patch release that contains it, before 2027-01-11. The release itself is not part of this change.
- The saved asset `vienna-downloads.tar.gz` and the download times in its manifests do not change.
- Out of scope: the other sources (SOTA summits, callsign list, ÖVSV repeaters), the retry times, and any decision for the time after 2027-02-07.
