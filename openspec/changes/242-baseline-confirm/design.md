## Context

The README of Confirm mixes rules, reasons, data sources and code layout. Other baselines (ADIF editor, #245) set the form: what a user or a file can observe is in `spec.md`, the reasons are in `design.md` of the capability, and how it is made stays in the README.

## Decisions

### Nine capabilities in place of one

A change of the CSV must not need a delta for a spec with 100 requirements. The border follows what one change touches: the log and its data, the line, comments, storage, files, paper, place, map. Alternatives: one spec for Confirm (too large to review), or one for each section of the README (the sections follow the history of the tool and not its use).

### `location-lookup` has no tool in its name

Confirm and Notfunk use the same search with the same data and settings. If Confirm owned the spec, a change for Notfunk would have to edit a spec of another tool. `location-lookup` says what a query gives; `confirm-location` says what Confirm does with the answer.

### The scores stay in the README

The spec has the order, the levels, the limits of the levels and the distances that an operator can see. The scores and weights are how the order is made. The gold set checks the result, so a change of a weight needs no new spec.

### Offline use and app identity wait for #241

These rules are the same for all tools. Until #241 has specs for them, they stay in the README, and the specs of Confirm link nothing that does not exist.

### Short requirements, tables in scenarios

The strict check allows 500 characters for a requirement, with the line `Tests:`. Lists of values are in a table in a scenario.

### Open cases are not a rule

Where the code is probably wrong, a SHALL would make the fault the rule. The Purpose of the spec names the case as open, and the proposal has the details.

## Consequences

- A conflict that is fixed later changes one capability, and its "open" sentence goes away with it.
- A change of the search names Confirm and Notfunk in its proposal.
- #241 can take rules out of `confirm-persistence` that are the same for all tools.
