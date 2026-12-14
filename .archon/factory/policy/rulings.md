# Rulings

Questions the owner has already answered for this repository. A stage or an agent that meets
one of these does not ask again: it cites the ruling by its ID and goes on. A ruling about one
work item is not written here; record it on the item (`archon workflow rule --item <key>`).

One entry per ruling: the question, the answer, the date, and the document it rests on.
Change or remove a ruling only on the owner's direct word, in a PR.

## Ordering work

- **O1. May the next issue be labelled `factory` without a fresh go from the owner?** Yes, for
  #234–#239 and #241–#246 only, one item at a time: label the next issue only after the
  previous one is merged. Every other issue needs the owner's go. (owner, 2026-12-14)

## Merging

- **M1. How does a change land on `main`?** As a merge commit through the merge queue. The
  owner merges. A branch is brought up to date by merging `main` into it, not by a rebase.
  (owner, 2026-12-14; ruleset "protect main": merge method `merge` only, queue method MERGE)
- **M2. A land stop whose only cause is a merge conflict with `main`: ask the owner?** No.
  Send it back to the builder (`send-back`) with the text "merge main, resolve the conflicts,
  change nothing else". (owner, 2026-12-14T23:15Z)
