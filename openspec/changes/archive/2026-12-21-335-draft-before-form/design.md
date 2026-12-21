## Context

Issue #335: opening an operation showed the form first and filled in the draft when its read answered. What the operator typed in between was wiped.

## Decisions

### The form is hidden until its draft is in it

The page changes operations with the form hidden, and shows it when the draft is read. The changes of the address run one after the other; otherwise a second change during the read shows the form too early. Alternative: show the form at once and fill in the draft only when nothing is typed yet. Rejected: when the operator types first, the stored draft does not show, and comes back later as a conflict with another tab that does not exist.

### A failed read opens the form

The operator must be able to log a message also when the draft cannot be read. The tab then does not know the stored draft, so the rule for two drafts protects it: nothing is overwritten before the operator chooses.

## Consequences

- With a slow storage the form comes a little later, but it is complete.
- The map does not hold back the next change of the address: the book is shown while the map still loads.
