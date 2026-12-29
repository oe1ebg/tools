## Why

Confirm and Notfunk have a manual in `docs/` with screenshots. Netlog has only its in-app help. The owner decided on 2026-12-29 that Netlog gets a manual in German, about star and circle nets, the speaking order, My Turn and the backup. An operator in Netlog must be able to find the manual from the tool. The other two tools link their manual from the help (WCAG 2.2 SC 3.2.3, 3.2.6).

Fixes #88.

## What Changes

- New manual `docs/netlog-anleitung.md` in German, rendered by `scripts/build_site.py` as "Netlog: Anleitung", with screenshots that `tests/e2e/manual.shots.mjs` makes from `examples/backups/netlog-full.json`.
- The help dialog of Netlog gets the link "Ausführliche Anleitung mit Bildern (online)" / "Detailed manual with pictures, in German (online)" to `../netlog-anleitung/`, next to "Schließen" / "Close". The offline file `netlog-offline.html` hides the link, as it does the other links into the online site.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-app`: "The help dialog" links the manual and names its tests.

## Impact

- Tools: Netlog.
- Files: `tools/netlog/index.html`, `tools/netlog/js/app.js` (`fileHidden`), `tools/netlog/js/lang-de.js`, `tools/netlog/js/lang-en.js`, `docs/netlog-anleitung.md`, `scripts/build_site.py` (`MANUALS`), `tests/e2e/manual.shots.mjs`, `tests/manual-images.test.mjs`, `tests/e2e/netlog.spec.mjs`, `tests/e2e/offline.spec.mjs`.
- No stored data changes. No request changes: the link is one that the operator opens.
