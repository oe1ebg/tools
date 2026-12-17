## Context

Issue #244 asks for a baseline of Netlog: specs that say what it does today. Until now issue #68 was the specification and the list of the MVP release gates, and `tools/netlog/README.md` mapped the gates to tests. Netlog grew after #68: statistics, exports, the report, callsign lists, station history, mentions and the run of a round. So #68 alone no longer describes the tool, and the README mixed rules with the manual and the code layout. The reasons for the behaviour itself go to the `design.md` of each capability; this file has only the decisions about the specs.

## Decisions

### Thirteen capabilities, one change

Sessions, stations, roster, rounds, notes, My Turn, search, keyboard, the app frame, saving, backup, exports and statistics change for different reasons and are tested in different places. Alternative: one capability `netlog`. Rejected: a change of one key would have to open a spec of 1,500 lines. Alternative: only the 15 gates of #68. Rejected: the rules that came after #68 would stay in the README, and the README would stay a second specification. The plan had twelve capabilities; the check-in, the identity of a station, the profiles, the history and the erasure were moved out of `netlog-sessions` into `netlog-stations`, because they are a different subject and `netlog-sessions` would have been the largest spec.

### The gates become requirements with their tests

Each row of the old table "Acceptance gates (issue #68)" maps to one or more requirements. The `Tests:` line of the requirement names the same tests. So the table in the README goes away and the mapping has one place.

### The spec follows the code, also against #68

Where #68 says something else (the key `p`, the selector between the current and the previous round, the exports that #68 deferred), the spec says what the code does and the proposal lists the conflict. Alternative: keep #68 as the authority for the gates. Rejected: a spec that the code does not follow is not a baseline. The owner changed some of these on purpose after the MVP.

### Shared contracts are linked, not repeated

Storage names, the memory mode, the offline copy, the update banner, the callsign lists, the CSV cells, the print colours, the ISO dates and the two panels of Netlog have their specs already. The Netlog specs link them. Alternative: repeat them. Rejected: two texts would drift apart.

### Short requirements, tables in scenarios

`just spec-validate` accepts at most 500 characters for a requirement with its `Tests:` line. So each requirement has one rule, and the tables (keys, columns, fields) are in a scenario below it.

### Reasons that were worked out

A reason in the README, in `tools/netlog/AGENTS.md` or in #68 moved to a design with its source. Where there was no reason, the design gives the one that follows from the code or its comments, and says so. These are not statements of the owner; a reviewer who knows another reason should correct them.

## Consequences

- A change of Netlog now needs a delta spec for one of these capabilities.
- `tools/netlog/AGENTS.md` and the root `AGENTS.md` point to the specs, not to #68. The mockup of #68 stays a guide.
- A conflict that is corrected later changes the spec in the same pull request.
