# AGENTS.md — Wavelog import

Apply the root `AGENTS.md`. What the page does is in the spec
[`wavelog-import`](../../openspec/specs/wavelog-import/spec.md), the reasons in its
[design](../../openspec/specs/wavelog-import/design.md). Read `tools/wavelog-import/README.md`
for the API and, for the store, [`callsign-store`](../../openspec/specs/callsign-store/spec.md)
and `tools/shared/README.md` ("Callsign store").
Paths are relative to the repository root. This is an online-only page.

## API call inventory

Every request, its trigger and its limits:
[`wavelog-import`](../../openspec/specs/wavelog-import/spec.md). **A new or changed request,
trigger or limit needs a change of that spec**, in the same PR.

- Requests only in `tools/wavelog-import/js/wavelog.js` (the deploy test
  fails on any other file with `fetch`), only from a click, never on page
  load, and only to read.
- Never store the token: not in IndexedDB, localStorage, prefs, URLs, logs,
  error messages or a backup.
- The CSP for this page is the only one with `connect-src https:`; keep it
  in both deploy examples and the header test.

## Data

- The store schema lives in `tools/shared/js/callsign-store.js`; a change is
  a version bump with a data-preserving `upgrade()`.
- Tests stub every request (the e2e fixture fails on foreign requests);
  synthetic callsigns (`OE0QX…`) and fictitious names only.
