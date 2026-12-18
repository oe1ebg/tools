## Why

In Netlog a series can have "keine Nummern" ("no numbers"). A new session of such a series gets no number, but a session that the operator moves into the series from the session list gets the number 1 or the next number. The choice of the operator is lost silently, and the number shows in the list and in the exports. The Netlog baseline recorded this as conflict 22 (change 244, PR #302). Issue #315, a member of issue #304.

## What Changes

- **Visible change:** a session that is moved into a series with "no numbers" has no number. It shows as the series name without "#".
- A session that is moved into a series with "suggest the next number" still gets the next number. A session that stays in its series, or leaves it, keeps its number. A number given in the same step is kept.
- Creation, move and the suggestion of the form use one rule for the number (`seriesSessionNumber()` in `tools/netlog/js/model.js`).
- Decision: a session that had a number before (for example an ad-hoc session with a number) and is moved into another series gets the number by the rule of that series. A move already replaced the number before this change; now a series with "no numbers" replaces it with none.

Fixes #315.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-sessions`: "An ad-hoc session joins a series later" points to the new requirement "A session moved into a series gets the number of a new session", with the scenario "Into a series with no numbers".

## Impact

- Tools: Netlog (also `netlog-offline.html`).
- Files: `tools/netlog/js/model.js`, `tools/netlog/js/ops.js`, `tools/netlog/js/sessions.js`.
- No change to stored formats or names. Stored sessions are not changed: a session that got a number from an earlier move keeps it.

Out of scope: the other members of issue #304; an input for a number at the time of the move; a change of the series through `updateSession`.
