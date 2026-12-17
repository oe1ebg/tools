## 1. Data build (Confirm and Notfunk)

- [x] 1.1 `require_complete()` and `MIN_ADDRESSES` in `scripts/build_location_data.py`
- [x] 1.2 `cached_fetch()` checks the new answer and the copy in the cache; a short answer is asked for again
- [x] 1.3 `tools/confirm/README.md`, "Data"

## 2. Tests (`tests/location-data-build.test.mjs`)

- [x] 2.1 "Part of a district, with an older complete copy" and "Answer that states a count that is too small" ("…: the older complete copy is used and stays as it was")
- [x] 2.2 "Part of a district, without a copy" ("…: without a copy the build stops and caches nothing")
- [x] 2.3 "Short copy in the cache" ("a young short copy in the cache is not used")
- [x] 2.4 "Normal change in the data of the city" ("complete answers for all districts are accepted and cached")

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `VIENNA_LOCATION_FORCE_REFRESH=1 just build-location` with real downloads, then `just build` and `just test-data`
- [x] 3.3 `just spec-validate`, then archive the change
