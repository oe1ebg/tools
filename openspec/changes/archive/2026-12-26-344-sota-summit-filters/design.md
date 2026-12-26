## Context

The owner decided on 2026-12-26 (#344): filters like those of sotl.as, only for the dots, kept and shared; "this year" is by anyone; "activated by me" comes later (#346).

The CSV of SOTA has `ActivationCount` and `ActivationDate`, the last activation by anyone. In the list of 2026-10-30, 127,407 of 172,130 valid summits were never activated. In Austria it was 346 of 2,171, and 998 were activated in 2026.

## Decisions

### The data comes from the bundled list

No request to the SOTA API is necessary. The count and the date are as old as the last build of the data, so the page shows the newest activation date in the list. Alternative: a request for each summit. Rejected: the traffic that `sota-requests` avoids.

The newest date comes from the records. Alternative: the date in the first line of the CSV. Rejected: it needs another file or another format of the list.

### Only activated summits have the two fields

Most summits have no activation, so a missing count means 0 and the file stays smaller. But a list from an older build has no counts at all. Then each summit would look like "never". So if no record has a count, the two filters on activations are disabled.

### The filter runs before the limit of 800

The limit protects the browser from too many dots. A summit that the filter removes costs nothing, so it does not count. A strict filter then shows dots where today only the note is.

### A change of a filter switches the dots on, a kept filter does not

A filter without dots has no visible effect, so a change of it switches "all summits" on. A kept filter does not do this at the start, because the file has more than 17 MB and "all summits" itself is not kept. A shared link with a filter does, because its sender wants to show these dots.

### Filters only on the dots

An alert is an activation that somebody announced. A filter for planning must not hide it. Alternative: filter alerts too. Rejected by the owner.

## Consequences

- "This year" has few summits in January, until the data is built again.
- #345 also changes "Complete list of requests" of `sota-requests`. The change that lands second must take the text of the first into its delta before it is archived.
