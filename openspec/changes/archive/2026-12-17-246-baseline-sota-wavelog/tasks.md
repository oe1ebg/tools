## 1. SOTA Alerts

- [x] 1.1 `sota-requests`: compare each request, trigger and limit with `api.js`, `request.js`, `lookup.js`, `share.js`, `app.js` and `map.js`; write the requirements
- [x] 1.2 `sota-alerts`: feed, range, times, bands and modes, callsigns, list, warnings, languages, storage
- [x] 1.3 `sota-summits`: search, pins, reference, links, shared links
- [x] 1.4 `sota-map`: layers, markers, popups, "all summits", view, location
- [x] 1.5 Try the cases in which the README and the code differ in a browser, with stubbed servers

## 2. Wavelog import

- [x] 2.1 `wavelog-import`: requests, address, token, scopes, limits, stored data, erase, errors
- [x] 2.2 Try cancel, HTTP 429, an empty token and a browser without IndexedDB

## 3. Documents

- [x] 3.1 Move the reasons to `openspec/specs/<capability>/design.md`, the decision on the terms of the SOTA API completely
- [x] 3.2 Replace the rules in the README and the `AGENTS.md` of both tools with links; keep the headings that comments in the code name
- [x] 3.3 Change the Purpose of `sota-panels`
- [x] 3.4 List the conflicts in the proposal

## 4. Checks

- [x] 4.1 Each requirement has one `Tests:` line; each named test file and title exists
- [x] 4.2 Relative links of the specs, the README and the `AGENTS.md` files
- [x] 4.3 `just test`; no change outside Markdown
- [x] 4.4 `just spec-validate`, then archive the change
