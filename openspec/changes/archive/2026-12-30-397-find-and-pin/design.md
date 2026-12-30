## Context

The search of SOTA Alerts asked the SOTA search API, and "find in view" asked Overpass. The SOTA API answers HTTP 400 for a text with "/", so a reference like `OE/NO-001` found nothing. Overpass knows only the summits with a SOTA tag in OpenStreetMap (191 of 3,881 in Austria). The page already loads the full summit list (`data/summit-lookup.json`, about 172,000 summits) for the positions of the alerts.

## Decisions

### Search and "find in view" use the bundled list

The search and "find in view" read the same load of `summit-lookup.json` as the positions (`loadSummitLookup`, with its remembered failure). One pure module, `tools/sota-alerts/js/find.js`, decides the matches, their order and the summits in the view. On a desktop the first search indexes the list in about 0.4 s, and each search then takes about 15 ms; "find in view" of the whole world takes about 10 ms.

Alternatives:

- Keep the SOTA API for the search and only send the part after the association. Rejected as the default: each keystroke costs a request to a volunteer-run API, and the API decides the order. It stays as the fallback when the list cannot load. Its answer goes through the same rules of `find.js`.
- Keep Overpass for "find in view". Rejected (owner decision on #401): it finds about 5 % of the summits and is a third host.
- Search `data/summits.json`. Rejected: 17.7 MB more on the first search, and the lookup has all that the search needs.

### foldText() is the character step of foldName()

`foldName()` writes out street abbreviations (`st` → `sankt`, `pr` → `promenade`, `pl` → `platz`). Then `pr` cannot find "Preber". Its handling of `ß` and umlauts is right. So its character step is now `foldText()`, and `foldName()` calls it. The output of `foldName()` does not change.

### One shared file for the completion lists

The look of `popover()` was in `custom.css`, which SOTA Alerts does not load: its 44 px touch rule and its map rules are for other tools. The rules move to `tools/shared/css/popover.css`. Confirm, Notfunk, Netlog and SOTA Alerts load it, and the single-file bundles inline it through their VENDOR blocks. Rules in `bootstrap-theme.css` were rejected: the ADIF editor and the Wavelog import would load rules that they do not use.

### The fallback keeps its old limits

Without the bundled list the search asks the SOTA API from 3 characters, 350 ms after the last change, as before. `searchSummits()` sends the part after the last "/" and nothing for an empty part, so no caller can send "/".

## Consequences

- No request while the operator types, when the bundled list is loaded. The list of hosts of `sota-alerts/` gets shorter.
- A pin from "find in view" has the position of the bundled list, the same as the alerts.
- The first search after a start without alerts loads the list (about 10 MB), as the first alert did before.
