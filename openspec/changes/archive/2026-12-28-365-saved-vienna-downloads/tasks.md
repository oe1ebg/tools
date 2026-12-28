## 1. Build scripts

- [x] 1.1 `scripts/data_cache.py`: download with retry, completeness check, manifest with download time and SHA-256, limits, report, `pack`, `restore`, `notes`
- [x] 1.2 `scripts/build_location_data.py`: use the module, delete its own cache, retry and check code
- [x] 1.3 `scripts/build_map_data.py`: use the module for the district borders (adds the retry), delete its own cache code

## 2. Workflows (protected, the owner reviews them)

- [x] 2.1 `data.yml`: restore the asset, forced refresh, pack after the tests, upload in the publish job with the `.next` swap, keep the asset in the cleanup, notes with attribution
- [x] 2.2 `release.yml`: restore the asset, forced refresh, the saved copies in the release notes
- [x] 2.3 The gates `DATA_TESTS`, `ADIF_CROSSCHECK`, `validate` and `needs:` stay unchanged (scenario "Checks before publication", manual check of the diff)

## 3. Tests

- [x] 3.1 "All sources are available": "forced refresh with all sources good …"
- [x] 3.2 "A source fails, and its copy is within the limit": "a failed download with a saved copy 89/90 days old", "notes name each saved copy …"
- [x] 3.3 "A source fails, and its copy is too old": "a failed download with a saved copy 91 days old"
- [x] 3.4 "A source fails, and there is no copy": "a failed download without a saved copy …"
- [x] 3.5 "Incomplete answer": "incomplete answers never replace …", and `tests/location-data-build.test.mjs`
- [x] 3.6 "Download time through save and restore": "the download time stays through fallback, pack, restore …"
- [x] 3.7 "Missing or damaged asset": "a missing or damaged asset …", "restore skips a member …", "a saved copy whose SHA-256 differs …"
- [x] 3.8 "First saved copy": "a cached file from before the manifest …"
- [x] 3.9 "The district borders fail once": "district borders: a failed request is retried …"
- [x] 3.10 "Weekly rebuild passes": "notes name each saved copy …" for the attribution; the upload in `data.yml` is a manual check of the diff

## 4. Docs

- [x] 4.1 `README.md` "Releases and data refresh": restore, fallback, limit, notes, asset, licence, first-copy procedure
- [x] 4.2 `tools/confirm/README.md`, `Justfile` comments
- [x] 4.3 `openspec/specs/offline-bundle/design.md`: the decisions that outlive the change

## 5. Checks

- [x] 5.1 `just test`
- [x] 5.2 `just spec-validate`, then archive the change
