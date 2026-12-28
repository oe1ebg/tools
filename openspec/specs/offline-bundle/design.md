# offline-bundle: decisions

## Context

An operator uses Confirm, Notfunk and Netlog in the field, often without a network. A page that is ready only in part is worse than a page that says it is not ready. The reasons come from `tools/shared/README.md`. A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### A damaged list of files stops the install

If the list of files is missing or wrong, the install fails, and the installed version stays. Alternative: continue without an offline copy. Rejected: the page would look as if it were ready, or a working copy would be deleted. Development without a build has its own sign in the list, so a missing list is never read as development.

### The operator starts an update

A new version waits. Alternative: use it immediately. Rejected: a reload during a net can take the input away (code).

### A failed save holds the update back

The tool must report exactly "saved" before the page reloads. Each other answer counts as a failure, because a forgotten answer must not lose an entry. "Trotzdem aktualisieren" is the way out, so that a storage that always fails cannot stop updates forever.

### Reload after 5 s without an answer

Chromium can leave the new version waiting when a request of a page starts the old one again at the moment of the change (#97). The page then reloads after 5 s. If the new version still waits, the reloaded page offers it again.

### The repair takes only files of the same version

The missing files come first into a separate place. The list on the server is compared before and after the download, and only then the files go into the copy. Alternative: take each missing file directly. Rejected: during a release on the server the copy could have files of two versions.

Residual risk: the list has no checksum for each file. If one file is replaced between the second comparison and the copy, nobody sees it.

### The single file is not in the offline copy

It is several times larger than the tool, and an installed tool does not need it (code). A download goes to the server. In Firefox a download looks like the opening of a page, so the offline copy must not answer it with the start page.

### Saved Vienna downloads (issue #365)

The release and weekly builds use a saved copy of a Vienna source only when its download fails, up to 90 days after the download. Only the four Vienna datasets are saved, because their licence (CC BY 4.0, checked in the data.gv.at catalogue on 2026-12-28) allows publication of the unchanged data with attribution. The download time is in a `manifest.json`, not in the file time, because a copy or a restore changes the file time. `scripts/data_cache.py` owns these rules. The full record, with the catalogue ids, is in `openspec/changes/archive/2026-12-28-365-saved-vienna-downloads/design.md`.

## Consequences

- A release must be complete on the server before the list of files changes.
- A file that a tool loads in an unusual way must be added to the list by hand.
- A correction of data alone makes a new version, and each operator gets an update.
