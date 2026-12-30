## 1. Rule

- [x] 1.1 Add `LIMIT_EXCEPTION`, `exception_end`, `within_limit` and `limit_text` to `scripts/data_cache.py`, and use them in `cached_fetch`
- [x] 1.2 Write the limit into the report entry, and print it in `notes`

## 2. Tests

- [x] 2.1 The copy of 2026-10-10 is used on 2027-02-07, with the age and the exception in the log, the report and the notes
- [x] 2.2 The copy of 2026-10-10 stops the build on 2027-02-08, and the message names the end date
- [x] 2.3 A copy of another day keeps the limit: 90 days pass, 91 days stop

## 3. Texts

- [x] 3.1 One sentence about the exception in `README.md`, `tools/confirm/README.md`, `Justfile`, `scripts/build_location_data.py` and `scripts/build_map_data.py`
