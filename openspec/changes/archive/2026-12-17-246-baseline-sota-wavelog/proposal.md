## Why

The two online tools have no specification, except for the panels of SOTA Alerts (`sota-panels`). Their rules are in the README and the `AGENTS.md` of each tool, between measurements, history and code layout. The rules for requests to the SOTA API are the most important ones, because volunteers run it, and they were in two places. Issue #246.

## What Changes

- Five new capabilities say what the two tools do today. Each requirement was compared with the code and the tests, not only with the README. **No behaviour changes**, and no file with code or tests changes.
- All network requests of SOTA Alerts, with their triggers and limits, are in one spec, `sota-requests`. The requests of the Wavelog import are in `wavelog-import`. A new or wider request now needs a spec change.
- The README and the `AGENTS.md` of both tools keep the instructions, the fields of the APIs, the data files, the code layout and the measurements. Each rule that is now in a spec is a line with a link.
- The decisions with their reasons move to a `design.md` for each capability. The decision on the terms of the SOTA API moves as it is, with its condition to revisit.
- `sota-panels`: only the Purpose changes. It links the new capabilities.

Fixes #246. Refs #240.

## Capabilities

### New Capabilities

- `sota-requests`: every request of SOTA Alerts, what starts it, its limits; where the position of a summit comes from.
- `sota-alerts`: the feed, the date range, times, bands and modes, own callsigns, the list, warnings, languages, what stays in the browser.
- `sota-summits`: search, pins, the reference, distance, links, shared links.
- `sota-map`: layers, markers, popups, "all summits", the view, the location.
- `wavelog-import`: the requests to the instance, address and token, the import, what is stored, erase, errors.

### Modified Capabilities

None.

## Impact

- Tools: SOTA Alerts, Wavelog import.
- Files: `openspec/`, the README and the `AGENTS.md` of the two tools.

Out of scope: corrections of the conflicts below; the shared rules for the callsign store and its dialog, the network policy, offline use and accessibility (#241); the use of the imported QSOs in Netlog (#244); new tests; a new decision on the terms of the SOTA API; the root `AGENTS.md` and `README.md`.

## Conflicts (not fixed here)

The specs say what the code does. Where the code is probably wrong, the Purpose of the spec names the case as open, and there is no requirement for it; these conflicts have the mark **open**. Each conflict needs its own issue or a decision of the owner. "Passage replaced" means: this change puts a link in place of the wrong text, so nothing is left to do there. After each one: "run" (tried in Chromium with the staged page and stubbed servers, or in Node) or "read" (only read in the code).

### sota-requests

1. **The decision on the terms of the SOTA API** is made for "low-key personal use" on "a low-traffic personal docs site". The tool is now in release bundles that others can install. The decision has its own condition to revisit, "if usage or distribution of this tool changes materially". For the owner. (read)
2. The README said that "refresh summit data" loads every summit "on-screen". The code loads every summit of the feed, also outside the date range and the filters, but not a pin without an alert. It is the only action without a limit of the number. (run; passage replaced)
3. When "refresh summit data" fails for some or all summits, the page says nothing. (run)
4. **Open:** if Overpass starts to answer and then stops, the text after 35 s is "Overpass returned an unexpected response", not "timed out". (run, with a shorter limit)
5. The inventory in `AGENTS.md` said that the search needs 3 characters. The button and Enter search with any number. (run; passage replaced)
6. The inventory in `AGENTS.md` called the alerts "uncached", and a comment in the code says "no cache". The tool keeps no copy, but the request does not switch off the HTTP cache of the browser. (read; passage replaced)
7. The message for missing data of "all summits" names `just fetch`. The recipe is `just fetch-summits`. (read)

### sota-alerts

8. **Open:** with an empty or incomplete first date, the note about dates outside of the feed appears, because an empty text is before every date. The README said that such a field does not limit the range, which is true. (run)
9. **Open:** a date of the feed without a time zone is read as local time, so "Z" is then wrong: `2026-10-07T08:05:00` becomes `06:05Z` in Vienna. The README says that the feed is in UTC. Our tests use dates without a zone. If the live feed always sends a zone, this has no effect; the live feed was not asked. (run in Node)
10. The popup has the time of an alert without the date. With a range of 14 days, an alert of next week looks like one of today. (run)
11. The warning "2 alerts couldn't be placed on the map" counts summits, not alerts. Two alerts on one unknown summit give "1 alert". (run)
12. "Known gaps" in the README said that the frequency is not read for bands and modes. The filter does this. (read; passage replaced)

### sota-summits

13. **Open:** with more than 30 results the tool says "30 summits found" and does not say that there are more. (run with 45)
14. A shared link replaces the kept band and mode filter of the receiver, also for later visits. The README gave the principle that a link must not change the settings of the receiver. If the link has only bands, the kept modes stay, so the receiver does not see what the sender sees. (run)
15. **Open:** any query counts as a shared link. `?utm=1` replaces the kept view of the map and is removed from the address. (run)
16. **"share" pressed two times in 2 s** leaves the button at "link copied ✓" until the language changes or the page is loaded again. (run)
17. The README says that in practice bonus points are only in the popups of "all summits". The bundled list has them too, so summits with an alert show "(+3 bonus)", and lose it after "refresh summit data", because the API does not send it. (run; the passage in the README stays)
18. A result of the search shows the alerts of the date range, a pinned summit only those that also pass the band and mode filter. (read)
19. The README said that the reference always has a marker. A reference from a popup or a row is not pinned, so its marker goes away with a filter. The same happens when its pin is removed. The status bar still names it. (run)

### sota-map

20. **An own alert and another alert have different colours only.** The markers have the same size, and the name for screen readers does not say the kind of a marker. `AGENTS.md` (SC 1.4.1) wants a text, a symbol or a shape. In the list, the own alerts are first and have another colour, without a word. (run)
21. **Esc does not close a popup,** neither one that the pointer opened nor one with the focus inside. A comment in the code says that it does (SC 1.4.13 and 2.1.1). "✕" works. (run)
22. **The focus is lost** after a button in a popup, for example "set as reference": the markers are drawn again, and the focus is on the page. A comment says that it goes back to the marker (SC 2.4.3). (run)
23. The README said that a click, other than the pointer, moves the map so that the popup is in view. It does not: at the top of the map the popup is cut off, with the links under the toolbar. (run; passage replaced)
24. **The dots of "all summits" cannot be reached with the keyboard** (SC 2.1.1). The search finds the same summits. (read)
25. **Open:** "all summits" leaves out each summit of the feed, also one whose alert is outside the date range or the filter, so it has no marker and no dot. A summit whose pin was removed has no dot either, until the next refresh of the alerts. (run)
26. **Open:** the README said that the own location is never stored. After "locate me" the centre of the map is the exact location, and the tool keeps the centre for the next visit, as for every view. "view on sotl.as" and a request for tiles or "find in view" then also show this area to the other server. (run)
27. The README described the markers with a glow in one place and said in another that it was removed, and it named yellow and then magenta for pinned summits. (read; passages replaced)
28. **Open:** the popup of a dot closes itself when the map must move to show it whole, for example at the top of the map. Each move of the map draws the dots again, and this removes the open popup. A second click opens it, because the dot is now lower. (run)

### wavelog-import

29. `tools/wavelog-import/README.md` and the root `README.md` say that the page sends requests only when an import starts. "Load logbooks" sends two. (run; passage in the first one replaced)
30. **Open:** "Cancel" or the limit of 30 s, while an answer arrives, gives "That answer is not from the Wavelog API." and not "Cancelled" or "did not answer in time". (run in Node)
31. **Open:** "Cancel" while the page waits after HTTP 429 works only after the wait, up to 60 s. (run)
32. **Open:** the check for `wl2_` is only at "Load logbooks". After a complete import the token field is empty, but "Import" still works: it sends a request without a token, and Wavelog refuses it. A v1 key that is entered at this point is sent too. (run)
33. The page accepts `http://[::1]`, but the security policy in `deploy/` does not permit it. The message is "No connection to Wavelog". (run)
34. Without IndexedDB, "Load logbooks" still sends the token to the instance, although an import is not possible. (run)
35. Two comments in the code name "API call inventory" in `AGENTS.md`, which had no such heading. (read; the new `AGENTS.md` has it)

### Both

36. The README of SOTA Alerts describes another repository in the parts that stay: paths with `oe1ebg/`, a Dockerfile with a cache, `just preview`, `fetch-notebooks`. Comments in `api.js`, `summits.js` and `scripts/fetch_summits.py` have the same paths. (read)

### Found in the review

37. The README of SOTA Alerts said that a change of language rebuilds the page and that only warnings keep their language. Results of a search that are on the screen, and the text with their number, also stay in the old language. (run; passage replaced)
38. **Open:** the credits of basemap.at start with "Grundkarte:" also on the English page (`sota-map`). (run)
39. **Open:** for an HTTP error of Overpass other than 406, 429, 503 and 504 the text has only the number, for example "OSM search failed (HTTP 500).", and no advice (SC 3.3.3, `sota-requests`). (run)
40. The README of SOTA Alerts says, in "Leaflet vendoring", that the layers control of Leaflet is not used and that its CSS classes are on nothing on the page. The map has this control: the operator selects the layer with it, and it shows the bundled `images/layers.png`. The README also says that the marker images of Leaflet are not in the repository. They are in `tools/shared/vendor/leaflet/images/`, but this page does not use them. (run; the passage in the README stays)
41. The README of SOTA Alerts says "no framework" and "no external code beyond Leaflet". The page also uses Bootstrap 5.3, its CSS and its JS, as the part "Files" of the same README says. (read; the passages in the README stay)
42. Smaller facts in the README of SOTA Alerts are out of date: it names two endpoints of the SOTA API, but the tool uses three, and Overpass; the fields of the alerts do not include `activatorName`, which search results and the rows of pins show; Notfunk also uses the Leaflet files. (read; the passages in the README stay)

### Requirements without a test

The line `Tests:` of each requirement says what has no test. The largest gaps: when the map moves and what it keeps, the location, the limits of "all summits", the size limit of the area search, more than 30 results, a full storage, the clipboard, an import that fails or is cancelled.
