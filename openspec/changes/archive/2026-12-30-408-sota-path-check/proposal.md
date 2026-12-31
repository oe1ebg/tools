## Why

A chaser or an activator sees the distance and the height difference between a summit and the reference. The tool does not say if terrain blocks the path, or if a contact is likely on a band and in a mode. Issue #408.

## What Changes

- **Button "path check" / "Funkstrecke prüfen"** in the popup of a summit and of a dot, when a reference is set.
- **A sheet** beside the map (below it on a phone) with the result table, the terrain profile, the facts, the station values and the sources.
- **Two propagation models side by side:** ITU-R P.1812 first, and ITM (NTIA, Longley-Rice) as the second opinion. Both run in the browser as WebAssembly. A row where their verdicts differ, or their margins are more than 10 dB apart, has a mark and a text line.
- **Estimate for five modes** (SSB, FM, CW, DV, FT8) on 2 m, 70 cm and 23 cm. The result has a lamp, a word and a margin in dB for each model, and one scale from −30 to +30 dB.
- **Terrain from Mapterhorn** tiles. The browser loads them only after the operator opens a path check, with limits.
- **Station values** (power, antenna gain, antenna height of both ends) stay in this browser under `sota-alerts-path-station`.
- **The policy for `sota-alerts/`** permits WebAssembly from the own address (`'wasm-unsafe-eval'`). No page permits `'unsafe-eval'`.
- On a browser without WebAssembly (Safari 15), the sheet says so. The rest of the tool does not change.

Refs #408.

## Capabilities

### New Capabilities

- `sota-path-check`: the sheet, the estimate, the terrain, the limits and the errors.

### Modified Capabilities

- `sota-requests`: "Complete list of requests" (new row for Mapterhorn terrain tiles), "Map tiles".
- `sota-alerts`: "What stays in this browser" (the station values, and what is not kept).
- `sota-map`: new requirement "Button for the path check in a popup".
- `network-policy`: new requirement "WebAssembly only for SOTA Alerts".

## Impact

- Tool: SOTA Alerts. New modules in `tools/sota-alerts/js/`, new files in `tools/sota-alerts/vendor/propagation/`, new sources under `third_party/`.
- Size: about 106 kB for both modules with their glue, about 60 kB with gzip. The browser loads them only when a path check opens.
- Network: each path check loads 15 to 22 terrain tiles of about 2 to 3 MB in total, at most 80 tiles.
- `deploy/**` changes (`'wasm-unsafe-eval'`). A factory run needs the owner for it, and this issue is not for the factory.
- A site that uses its own Content Security Policy must add `'wasm-unsafe-eval'` for `sota-alerts/`, and its server must send `application/wasm` for `.wasm`. Without it, the sheet says that the models do not run. The release notes say this.
- New licences in the bundle: NTIA ITM (public domain in the USA, with acknowledgement) and crc-covlib (MIT).
- Test fixtures: the P.1812 validation files of `eeveetza/p1812` stay with their licence text if the owner agrees (open).

Out of scope: "my station" as an end that is not a summit, a coverage map around a summit, HF, 6 m and 4 m, antenna patterns and headings, ΔN and N0 from the digital maps of ITU, clutter (trees and buildings) in P.1812, the path check in a shared link.
