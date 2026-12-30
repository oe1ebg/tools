## Context

`scripts/data_cache.py` owns the rules of the saved Vienna downloads (issue #365). `cached_fetch` is the only place that compares the age of a saved copy with `LIMIT_DAYS`. The report file `DATA_FALLBACK_REPORT` carries each fallback from the build to `data_cache.py notes`, which writes the release notes.

## Decisions

- **One constant.** `LIMIT_EXCEPTION = ("2026-10-10", "2027-02-07")` in `scripts/data_cache.py` is the only place that writes the dates. There is no setting and no environment variable, and the exception is not a general rule for longer limits.
- **Match on the UTC day of the download.** The copies on `data-latest` were downloaded on 2026-10-10 between 15:32 and 15:33 UTC. A copy with a download time on that UTC day gets the exception. A file with another day keeps the limit of 90 days.
- **The end date is the whole rule for that copy.** The copy is usable while the clock is before 2027-02-08T00:00:00Z. The end is later than day 90, so no separate check of 90 days applies to it.
- **One place for the wording.** `limit_text` returns "limit 90 days" or the exception with its end date. The failure message and the log use it. `report_fallback` writes it into the report as the field `limit`, and `notes` prints that field. `notes` does not decide again which rule applies. A report without `limit` (written before this change) prints as before.
- **The text of a normal copy does not change.** The log line and the failure message of a copy with the limit of 90 days stay as they were.

## Rejected

- Run `data.yml` with the scripts of `main`. It changes the rule that a data rebuild runs at a fixed code version, and `.github/workflows/data.yml` is a protected path.
- Change the download time in the manifest of the saved asset. The download time of a copy never changes (requirement "A saved Vienna download keeps its age").
- A longer limit for every copy. The limit of 90 days stays the rule.

## Risks

- After 2027-02-07 the exception is dead code. It ends by itself. A later clean-up can remove it.
- The exception does nothing in the weekly rebuild until the owner's patch release becomes the latest release.

## Spec shape

The exception is its own requirement, "The saved Vienna copy of 2026-10-10 has a fixed end date". The text of "Release and weekly builds survive an outage of the Vienna data" points to it in one sentence. The strict validation allows at most 500 characters of requirement text, so the list of the four sources moved from that text into the scenario "All sources are available".
