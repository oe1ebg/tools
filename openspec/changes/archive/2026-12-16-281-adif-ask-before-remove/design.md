## Context

"×" in the table deletes log data at once. `AGENTS.md` permits a question or an undo for an irreversible action and prefers undo. The editor has no history of changes.

## Decisions

### Ask, no undo

The owner decided on 2026-12-16: the editor asks before each removal, with the dialog that it has. Alternative: remove at once and offer an undo. Not in this change: the undo must restore the place, the source file, the declarations and the origin of APP_ fields, and needs rules for a sort, an import or an edit after the removal.

The editor always asks, also for an empty row or column. One rule is easier to know than an exception.

### The focus goes to "×", not to a cell

On a phone a cell with the focus opens the keyboard. With "×" the next removal is one key away, and Enter on it only opens the next question, where "Cancel" has the focus.

The focus goes to "×" before the question also. Safari does not focus a button on a click: a cell with a change would keep the focus, and its row can have another number after the removal. When the question closes, the "×" is looked up again, because a check or an import can have drawn the table again.

## Consequences

- Each removal needs one more step.
- A removal after a yes is final.
