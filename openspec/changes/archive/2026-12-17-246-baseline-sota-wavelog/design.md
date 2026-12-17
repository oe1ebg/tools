## Context

Issue #246 asks for a baseline of the two online tools: specs that say what they do today. The issue wants the rules for requests in a spec, so that a wider use of the network needs a spec change. The reasons for the behaviour itself go to the `design.md` of each capability; this file has only the decisions about the specs.

## Decisions

### Requests have their own capability

`sota-requests` has every request of SOTA Alerts with its trigger and its limits, and the order of the sources for a position. The other SOTA specs link it and do not repeat a number. Alternative: one capability `sota-alerts` for everything. Rejected: the rules that the issue wants to make visible would be between popups and colours, and each later change would edit the same file.

### Borders of the other capabilities

| Fact | Owner |
| --- | --- |
| what a request is, when it is sent, its limits | `sota-requests` |
| the alerts: feed, dates, times, filters, the list, warnings, languages, storage | `sota-alerts` |
| one summit or two: search, pins, reference, distance, links, shared links | `sota-summits` |
| what is on the map and when the map moves | `sota-map` |
| how a panel opens, focus and Tab order | `sota-panels`, as before |
| how a date is typed | `date-time-format`, as before |

### One capability for the Wavelog import

The page has one function. Its requests, the token and the stored data belong to the same sequence, so a division would only add links.

### The shared rules stay where they are

The callsign store, its dialog, the network policy and the security headers are also for other tools. They stay in `tools/shared/README.md` and the root `AGENTS.md` until #241. Alternative: specs for them here. Rejected: they would be written from the view of two tools.

### The decision on the terms of the SOTA API is moved, not made again

The owner made it and wrote down when to look at it again. Its basis has changed; this is conflict 1 for the owner.

### A case that is probably wrong is not a requirement

The Purpose of a spec names it as open. Alternative: write it as a SHALL. Rejected: a later correction would then look like a change of a rule that somebody wanted.

### The headings in `AGENTS.md` stay

Comments in the code name "API call inventory" and "Static-first summit coordinate resolution". The code does not change here, so the headings stay and lead to the spec.

## Consequences

- A new host, trigger or higher limit needs a delta spec for `sota-requests` or `wavelog-import`.
- A conflict that is corrected later changes the spec in the same pull request.
