## Why

`release.yml` and `data.yml` build with no download cache. When one external source is down, no release and no weekly rebuild is possible. On 2026-12-27, `data.wien.gv.at` answered HTTP 500 for all four datasets that the build uses, and the release of v0.10.0 had to wait. This data changes slowly, so a saved copy of some weeks is good enough.

Fixes #365.

## What Changes

- A new module `scripts/data_cache.py` owns the download, the retry, the check for incomplete answers, the download time (a `manifest.json` in each cache directory, with the SHA-256 of each file), the age limit of 90 days and the report of saved copies. `scripts/build_location_data.py` and `scripts/build_map_data.py` use it and lose their own copies of these rules.
- The district borders get the retry that the other Vienna downloads have.
- After a weekly rebuild that passed, `data.yml` saves the raw Vienna downloads as `vienna-downloads.tar.gz` with its `.sha256` on the release `data-latest`. The release notes of `data-latest` give the attribution (CC BY 4.0).
- `release.yml` and `data.yml` restore this asset and then download each Vienna source again. Only a source that fails uses its saved copy. The build log and the release notes name each saved copy with its age.
- `data_cache.py pack` makes the first copy from an existing `.cache/`. The owner runs it. The change publishes no data.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `offline-bundle`: a new requirement, "Release and weekly builds survive an outage of the Vienna data".

## Impact

- Tools: Confirm and Notfunk (the Vienna location data and the basemap that they ship). The data in the bundle does not change.
- Files: `scripts/data_cache.py` (new), `scripts/build_location_data.py`, `scripts/build_map_data.py`, `.github/workflows/data.yml`, `.github/workflows/release.yml` (protected: the owner reviews them), `tests/data-cache.test.mjs` (new), `tests/location-data-build.test.mjs`, `README.md`, `tools/confirm/README.md`, `Justfile`.
- `data.yml` builds the newest release tag with the scripts of that tag. The fallback thus works in the weekly rebuild only from the first release that contains this change.
- Out of scope: the SOTA summits, the callsign list and the ÖVSV repeaters (owner decision: they stay out of the asset and keep their rules, and `fetch_summits.py` gets no new limit), the download of `just refresh-areas`, the committed snapshots in `data-src/`, the Overpass downloads, and the Actions cache of `ci.yml` and `pages.yml`.
