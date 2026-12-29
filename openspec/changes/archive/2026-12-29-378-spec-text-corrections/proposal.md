## Why

The wording pass on the specs (PR #374) found places where a spec disagrees with itself or with another document. This change corrects the text of the requirements among them, so that the text says what the tools do. The tools do not change.

Fixes #378.

## What Changes

- `netlog-rounds`, "My state in the round": "the scenario" becomes "the scenarios", because the requirement has three.
- `sota-map`, "When the map frames the summits": the WHEN of "No marker to frame" no longer says that the location is known, because the scenario covers both cases. The `Tests:` line says that no test covers this scenario.
- `adif-editor`, "The editor works without a network": the scenario "Load the page again without a network" says in a separate AND that the saved single file still opens from a disk.
- `sota-alerts`, "When a closed warning comes back": "status line" becomes "status bar", the term of all other SOTA specs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-rounds`: "My state in the round", text only.
- `sota-map`: one scenario, text only, and the `Tests:` line.
- `adif-editor`: one scenario, text only.
- `sota-alerts`: one scenario, one term.

## Impact

- Tools: Netlog, SOTA Alerts, ADIF editor. Specs only, no change of behaviour, code or tests.
- The same PR corrects `openspec/specs/backup-parts/design.md` and `tools/netlog/README.md`. These need no OpenSpec change.
- The same PR removes the scenario "The texts" from `netlog-rounds`, "The speaking order follows the list", directly in the main spec. It is a word-for-word copy of the scenario of "Status lines", and it does not test the speaking order. The pinned OpenSpec CLI (2.3.0) refuses a MODIFIED block that drops a scenario, and refuses REMOVED and ADDED for one requirement in one change. No SHALL and no test change.
