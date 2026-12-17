## Context

The build gets the addresses of Vienna in 23 downloads, one for each district, and the GIP names and the stops in one download each. An answer states how many entries match (`numberMatched`). All 25 answers of 2026-10-10 had that number of entries. It is not known if the short answer of the incident stated the correct number. The weekly build has no cache, and nobody looks at it before it publishes.

## Decision

An answer is complete if it has all the entries that it states and not fewer than a fixed minimum. The minimum is for each district, about 80 % of the count of 2026-10-10. The check is in the one place that decides which copy the build uses, for new answers and for copies in the cache.

## Alternatives

- Only the stated count. Rejected: an answer that states a count that is too small gets through, and the weekly build has no other protection.
- One minimum for the total. Rejected: half of one district is less than a normal margin of the total.
- A comparison with the last release. Rejected: each workflow must download the old data, the first build needs its own rule, and a real change needs an override.

## Consequences

- A loss of less than about 20 % of a district is not found if the answer states the smaller count.
- If a district really loses more than about 20 % of its addresses, the build stops until a maintainer changes its minimum.
