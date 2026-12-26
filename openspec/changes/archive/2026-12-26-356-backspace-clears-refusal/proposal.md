## Why

In Confirm, a refused change to "Check-in" leaves the text "Erst den Kommentar speichern oder verwerfen (Esc)." in the status line. When the operator then empties the comment and goes back to a check-in with Backspace, the text stays. It tells the operator to save or discard a comment that no longer exists. The switch buttons and "!" remove the text; Backspace did not. Issue #356.

## What Changes

- Every change of the form by the operator (switch button, "!" in the callsign, Backspace in an empty comment) removes a refusal text that the tool showed before. Other messages in the status line stay.
- `commentEntry()` (`tools/shared/js/commententry.js`) has one function for a change of mode by the user. The three paths use it, so a path cannot skip the removal of the refusal.

Fixes #356.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `confirm-comments`: "The change of form hides no input" gets the rule for an earlier refusal and the scenario "Backspace after a refusal".

## Impact

- Tool: Confirm (also `confirm-offline.html`), the only consumer of `tools/shared/js/commententry.js`. Files: `tools/shared/js/commententry.js`, `tests/e2e/confirm.spec.mjs`.
- No change to stored records, drafts, backups or exports.

Out of scope: other status messages, the short "!" refusal under the callsign (#354), and changes of mode by the program (save, Esc, edit, draft restore).
