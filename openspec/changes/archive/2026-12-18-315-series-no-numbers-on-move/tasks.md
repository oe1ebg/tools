## 1. Netlog

- [x] 1.1 `model.js`: `seriesSessionNumber()`, the one rule for the number in a series
- [x] 1.2 `ops.js`: `createSession` and `assignSeries` use it
- [x] 1.3 `sessions.js`: the suggestion of the form uses it
- [x] 1.4 `tools/netlog/README.md`, `openspec/specs/netlog-sessions/design.md` (Consequences)

## 2. Tests

- [x] 2.1 "Into a series with no numbers" (`tests/netlog-ops.test.mjs`, "series: a session moved into a series with no numbers gets none; …"); fails on the code before the change
- [x] 2.2 `tests/netlog-model.test.mjs`, "session numbers in a series: …"
- [x] 2.3 "Ad-hoc session into a new series" stays (`tests/netlog-ops.test.mjs`, "series: number suggested, …")

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just spec-validate`, then archive the change
