## Context

The release and the weekly rebuild download all data again, with no cache. An outage of `data.wien.gv.at` stops both. The two Vienna scripts each had their own cache rules: only the location script retried a failed request and checked a saved copy, and both used the file time as the download time. A file time changes when a file is copied or unpacked, so it cannot carry the age of a saved copy.

## Decisions

### Only the Vienna data is saved

The owner decided this in issue #365. The licence of the four datasets was checked on 2026-12-28 in the data.gv.at catalogue API (`https://www.data.gv.at/api/hub/search/datasets/<id>`). Each distribution has the licence `https://creativecommons.org/licenses/by/4.0/deed.de` (CC BY 4.0):

| Dataset | Layer | Catalogue id |
| --- | --- | --- |
| Adressen Standorte Wien | `ogdwien:ADRESSENOGD` | `1d5c2411-9719-4c8f-b99d-57a5f4a4ae41` |
| Intermodales Verkehrsreferenzsystem (GIP.at) Namen (Punkt) Wien | `ogdwien:GEONAMENOGD` | `ee97fa6e-e96c-4f37-ae3f-26b2ed3ada0d` |
| Haltestellen Standorte Wien | `ogdwien:HALTESTELLEWLOGD` | `21fca925-12ac-4215-ba1a-a9c73cb3b082` |
| Bezirksgrenzen Wien | `ogdwien:BEZIRKSGRENZEOGD` | `2ee6b8bf-6292-413c-bb8b-bd22dbb2ad4b` |

`https://digitales.wien.gv.at/open-data/` says that Stadt Wien usually publishes under CC BY 4.0. CC BY 4.0 allows the publication of the unchanged data with attribution and a link to the licence. The asset has `ATTRIBUTION.md`, and the notes of `data-latest` give "Datenquelle: Stadt Wien – data.wien.gv.at", the datasets, "unverändert" and the licence. The SOTA summits, the callsign list and the ÖVSV repeaters are not in the asset by owner decision, so their terms were not evaluated.

### One module owns the rules

`scripts/data_cache.py` holds the download with retry, the completeness check, the manifest, the limits, the report and the pack and restore of the asset. Both Vienna scripts call it. Alternative: shell code in the workflows and the rules in each script. Rejected: the same rules would be in three places.

### A manifest holds the download time

Each cache directory has a `manifest.json` with the download time and the SHA-256 of each file. Only a new download changes the time. A file without an entry (a cache from before this change) counts from its file time, once. Alternative: the file time. Rejected: a copy, an unpack or a restore changes it, and a saved copy would look newer.

### The limit is 90 days and includes day 90

The age is counted in whole days. A copy at 90 days is used, at 91 days the build stops. The message shows the same whole days that the check compares.

### The release and weekly builds always download again

They set `VIENNA_LOCATION_FORCE_REFRESH=1` and `VIENNA_MAP_FORCE_REFRESH=1`. Without this, a restored copy younger than 30 days would be used without a download. Local builds keep the reuse of 30 days. During an outage the retries of the 25 requests take about 40 minutes before the fallback. This is accepted for now.

### The restore never fails the build

A missing asset, a missing or wrong checksum, a damaged archive or a member with a wrong SHA-256 gives a warning, and that data is not used. Only the members `vienna-location/<name>.json` and `vienna-map/<name>.json` are read, as regular files, so no other path is written. A local file that is as new or newer stays. Only `cached_fetch` stops a build: when a download fails and there is no copy, or the copy is too old.

### The asset name

`vienna-downloads.tar.gz` does not match `oe1ebg-tools-*.tar.gz.sha256`, so `scripts/pages_releases.py` still finds one checksum on `data-latest`. The cleanup in `data.yml` never deletes the two files, so a week without a new pack keeps the last copy.

### Only tags that have the module

`data.yml` builds the newest release tag with its own scripts. It restores and packs only when `scripts/data_cache.py` exists in that tag. Older tags behave as before.

### The first copy

`data_cache.py pack` packs an existing `.cache/` with the original download times. The owner runs it and uploads the asset (README). The change publishes no data.

## Consequences

- A release can use Vienna data that is up to 90 days old. The release notes say so.
- The fallback in the weekly rebuild works only from the first release with this change.
- A future source in the asset needs a licence record first.
