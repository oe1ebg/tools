# sota-requests: decisions

## Context

The tool is a page without a server of its own. The alerts and the summits belong to Summits On The Air (SOTA). Volunteers run its API, without a promise that it is available. So each change is judged by the number of live requests that it costs. Data of summits comes from a static, built or stored source where this is possible.

## Decisions

### Continue to use the SOTA API, with its terms known

`api-db2.sota.org.uk/docs` has the terms of the SOTA API. The tool was looking for more endpoints when they were found, through a redirect of a deprecation notice. No obvious page links them. The key points, in other words:

- **"No AI or 'Vibe-coding'":** no software made by AI may connect to the SOTA API without prior approval from the SOTA Management Team.
- Developers of apps must be a member of the SOTA Reflector and its group "API-consumers".
- No commercial use. Avoid a copy of an existing SOTA app or dashboard.
- No SLA, and changes without notice.

(The page also has a paragraph to AI crawlers. It is not one of the terms.)

This tool was built with AI assistance and talks to `api2.sota.org.uk` directly, which is exactly what the first point is about. **Decision (made knowingly, not by omission): continue, on the basis that this is low-key personal use.** The tool is a planning tool for a single user on a personal docs site with little traffic, not a promoted public app.

**Condition to revisit:** the usage or the distribution of this tool changes materially. Then, before the tool is expanded further, reach out to the SOTA management through `https://www.sota.org.uk/Contact` and/or join the group "API-consumers" of the SOTA Reflector.

The tool respects the request not to load the API heavily. It stores positions, has no polling, and loads alerts only at the start and after a click. Read this decision before a change of the spec that adds or widens a request to the SOTA API. The area search uses only OpenStreetMap and Overpass, so these terms do not apply to it.

### Direct requests from the browser, no proxy

The site is static, so there is no server code that could be a proxy. What the browser may read was checked with `curl` and an arbitrary `Origin`. The browser enforces CORS, but the server sends the headers in each case.

| Address | `Access-Control-Allow-Origin` | Result |
| --- | --- | --- |
| `https://api2.sota.org.uk/api/alerts` | `*` | direct request from the browser |
| `https://api2.sota.org.uk/api/summits/{association}/{code}` | `*`, also for a 404 | direct request from the browser |
| `https://storage.sota.org.uk/summitslist.csv` (the complete list, about 24 MB and 179,500 rows) | none, for each origin that was tried, also for SOTA's own pages | the browser cannot read it |

This determined the architecture. Alternative: load the complete list in the browser and store it there. Rejected: CORS stops it, and each visitor would load 24 MB.

### The list of summits is made when the site is built

`scripts/fetch_summits.py` loads the CSV one time for a build, where CORS does not apply. The result is part of the site. Alternative: each visitor's browser loads about 180,000 summits from SOTA. Rejected: this is the traffic that the tool must avoid.

### Stored and bundled positions first, the SOTA API last

Before, an empty store meant one live request for each summit of the feed, about 470. This was the largest part of the traffic to SOTA. With the bundled list, a measurement with all alerts of one day sent one live request, for a code that does not exist (`ZL3/CB-XXX`). The live request stays for summits that are newer than the last build.

Positions change rarely, so 30 days in the store are sufficient. "refresh summit data" goes around the store and the list. Its purpose is to get the data of SOTA itself and not that of the last build.

### A broken list must not cause many requests

Without the bundled list each summit would go to the SOTA API. So there is a limit of 20 for a visit. A file that loads but has the wrong format counts as broken, not as empty. The file is about 10 MB, so the tool does not load it again for each use, only after "refresh alerts". (#13)

### A shared link has its own limits

A link is input from anyone. A link that somebody made with thousands of references must not make the page send thousands of requests. 50 pins are more than a usual list. The limit of 10 requests is seldom reached, because a link that "share" made has summits that are nearly always in the bundled list.

### Time limit for API requests, only a stall limit for large files

A server that hangs must not stop the start or a refresh (#13). The SOTA API usually answers in less than a second, so 15 and 20 s stop only a hanging request. The bundled files have 10 to 18 MB and can need minutes on a slow line. A total limit would stop a load that works, so only 30 s without data end it. `AbortSignal.timeout()` and `AbortSignal.any()` are not in all supported browsers, so the code combines the signals itself.

### Overpass for the summits of an area

The SOTA API has no request for "all summits in this area". Some peaks in OpenStreetMap have the tag `communication:amateur_radio:sota`, and Overpass can search for them in an area. Only a small part has the tag: 191 of 3,881 in Austria (5 %), about 1.5 % worldwide. So it helps to find some candidates and is not a complete list, and the page says so.

Small areas only, one search at a time, no automatic retry and a pause after HTTP 429 follow the fair use of Overpass. There is no second server as a fallback.

### Overpass gets the origin as referrer

Overpass wants a referrer from browser clients ([operator guidance](https://github.com/drolbr/Overpass-API/issues/791)). The tool sends only the origin, because the path and the query of the page can have the content of a shared link. A privacy setting of the browser can still remove the referrer. Then Overpass can refuse, and the message says so. A refusal without CORS headers looks the same as no network, so the message names both.

## Consequences

- A new request, or a higher limit, changes the spec and is visible in a review.
- The tool works only with a network.
- Positions of summits with an alert are as old as the last build, until the operator presses "refresh summit data". A pin keeps its position, so a pin from "find in view" has the one of OpenStreetMap, which can be different from the one of SOTA.
