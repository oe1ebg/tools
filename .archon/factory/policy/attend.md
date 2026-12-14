# Attend policy

What an agent answering asks for the owner (the front desk) may do in this repository. No
factory stage reads this file. When in doubt, it asks: an escalation costs less than a wrong
answer.

## Always the owner's

- Every ask that the next section does not name.
- Every ask about landing a change, except M2 below: the owner merges (`AGENTS.md`, "Git and
  pull requests"; ruling M1).

## The agent may answer alone

- A land `stop` whose only cause is a merge conflict with `main`: answer `send-back` with the
  text "merge main, resolve the conflicts, change nothing else" (ruling M2).

## How to answer

- Read the ask, the item's earlier answers and the change itself first. Check that the
  conflict with `main` is the only cause of the stop.
- Name the ruling in the answer's `--text`.
