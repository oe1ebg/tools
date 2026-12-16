## Context

Issue #243 asks for a baseline of the Notfunk-Meldebuch: specs that say what it does today. The message format is a draft that the Notfunkreferat Wien has not confirmed, but the numbers, the log and the backups must be reliable already. The reasons for the behaviour itself go to the `design.md` of each capability; this file has only the decisions about the specs.

## Decisions

### Seven capabilities

Operations, form, messages, numbers, book, print and backup change for different reasons and are tested in different files. Alternative: one capability `notfunk`. Rejected: a change of one filter would have to open a spec of 1,500 lines, and a MODIFIED requirement would be hard to find.

### The provisional part is separate

The fields, words and choices of a message are in `notfunk-form`, and its Purpose says that they can change. What must stay when the format changes (numbers, history, conflicts, backup) is in the other specs. Alternative: mark single requirements as provisional in each spec. Rejected: a reader could not see at once what is fixed. `notfunk-print` follows the format and says so.

### The spec follows the code against `date-time-format`

That spec says UTC with a zone and completes short dates; Notfunk does neither. #153 is a decision of the owner for local time, so the general spec is perhaps too wide. Alternative: change `date-time-format` here. Rejected: this change describes, and which of the two is right is for the owner. `notfunk-form` names the difference in its Purpose.

### Shared contracts are linked, not repeated

The parts of a backup, the storage, the lists of callsigns and places and the rule for CSV cells belong to several tools. The specs say what the operator sees in Notfunk and link the contract. Alternative: repeat them. Rejected: two texts would drift apart. The specs for the shared rules are #241.

### Behaviour that looks wrong is a requirement only where it must be known

A case such as the lost link of a reply is a scenario, so that the reader is not surprised, and a conflict in the proposal, so that it is not taken as wanted. Alternative: leave it out of the spec. Rejected: the spec would then promise more than the tool does.

### German words with their meaning

The page is only in German. The specs quote its words, because the staff and the tests use them, and give the English meaning at the first use in each place.

### Reasons from the README, and reasons that were worked out

A reason in the README moved to a design with its source (SKKM, E-31, ÖVSV, ARENA, an issue). Where the README had a rule without a reason, the design gives the one that follows from the code, its comments or the use in an operation. These are not statements of the owner; a reviewer who knows another reason should correct them.

### Short requirements, tables in scenarios

`just spec-validate` accepts at most 500 characters for a requirement, with its `Tests:` line. So each requirement has one rule, and the tables (fields, steps, keys, columns) are in a scenario below it.

## Consequences

- A change of Notfunk now needs a delta spec for one of these capabilities.
- When the Notfunkreferat Wien confirms the format, `notfunk-form` and `notfunk-print` change, and the word "provisional" goes.
- A conflict that is corrected later changes the spec in the same pull request.
