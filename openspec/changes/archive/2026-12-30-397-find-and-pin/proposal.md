## Why

The owner used the SOTA Alerts Map in a live session on 2026-12-29. The summit search failed for references: the SOTA search API answers HTTP 400 for each text with "/", such as `OE/NO-001`. The results also showed summits far from the field of the map. The operator could not find the alert of an activator by the callsign. "find in view" asked Overpass, a third host, and found only the summits that have a SOTA tag in OpenStreetMap (about 5 % in Austria).

During a net, an operator hears a reference or a callsign and must find it on the map at once. The tool already has the full summit list (`summit-lookup.json`), so the search can work without a request.

Issue #401 is the search part of #397. Fixes #401. Refs #397.

## What Changes

- The field "find and pin" / "Suchen und anheften" searches the bundled summit list from 2 characters and sends no request. Accents and capital letters do not matter. A reference can have the association or not, and can be incomplete.
- Better matches come first, then the nearest to the centre of the map. The list says how many matches there are.
- The field also finds alerts by the callsign of the activator, also with a prefix or a suffix. Alerts come before summits.
- The results are a list under the field (the shared completion list of Confirm, Notfunk and Netlog). The "search" / "suchen" button and the results panel go away, with the buttons "+ pin" and "set as reference" of a result.
- Each row says where the result is. While the list is open, a ring marks each match in the view. A choice opens the card of the summit and pins a summit that is not on the map.
- "find in view" / "im Ausschnitt suchen" lists the summits of the bundled list in the view, nearest first. It works at each zoom level.
- Without the bundled list, the search asks the SOTA API as before (3 characters, 350 ms), but never with "/".
- Overpass goes away: its request, texts, limits and the host `overpass-api.de` in the policy of `sota-alerts/`.
- Shared: the look of the completion lists moves from `custom.css` to the new `tools/shared/css/popover.css`, which Confirm, Notfunk, Netlog and SOTA Alerts load. `foldText()` in `tools/shared/js/location/normalize.js` is the character step of `foldName()`. `popover()` in `tools/shared/js/dom.js` gets an optional `onToggle`, and Esc in its list now closes it.

Out of scope: the other parts of #397 (the toolbar, the dots and the view, the cards), the Overpass use of the data build (`scripts/build_location_data.py`, `scripts/build_map_data.py`), the longitude beyond ±180° for "find in view", and the other completion lists apart from their CSS file.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-summits`: the search, the number of results, "find in view", the state of a search, damaged data, the reference; new requirements for alerts by callsign, the list, the rings and a choice; two requirements removed.
- `sota-requests`: the list of requests, the summit search only without the bundled list and never with "/", the newest search; the Overpass requirements removed.
- `network-policy`: `overpass-api.de` leaves the policy of `sota-alerts/`.

## Impact

- Tools: SOTA Alerts (`js/find.js` (new), `js/app.js`, `js/map.js`, `js/view.js`, `js/api.js`, `js/summits.js`, `index.html`, `style.css`, README, AGENTS.md). Shared code for Confirm, Notfunk, Netlog and their single-file bundles: `css/popover.css` (new), `css/custom.css`, `js/dom.js`, `js/location/normalize.js`, and their `index.html` files.
- Deployment: `deploy/nginx.conf.example` and `deploy/htaccess.example` lose `https://overpass-api.de` (protected files, for the owner's review).
- Docs: `docs/data-sources.md`, `tools/shared/README.md`.
- No change of a storage name, a parameter of a shared link or a dependency. No new request: the list of hosts gets shorter.
