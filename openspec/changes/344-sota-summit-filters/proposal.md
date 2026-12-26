## Why

"All summits" shows every SOTA summit as a dot. An operator who plans an activation looks for certain ones: many points, never activated, not activated this year. Today this needs sotl.as, or a click on each dot. Issue #344.

## What Changes

- **Filters for "all summits":** points (minimum, maximum), number of activations (minimum, maximum, "never" / "nie") and activated this year by anyone (any, yes, no).
- They act only on the dots. Alerts, pins and the reference always stay.
- The popup of a dot also shows the number of activations and the date of the last one.
- The filters are kept for the next visit and are part of the shared link.
- The bundled list gets the number of activations and the date of the last one, from the CSV of SOTA that the build loads already.

Fixes #344.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-map`: new requirements for the three filters, their scope, their state and the age of the data; "All summits", "Limits of "all summits"", "Popup of a dot".
- `sota-summits`: new "Open a link: filter of all summits"; "Content of a shared link".
- `sota-alerts`: "What stays in this browser".
- `sota-panels`: new "The summit filter opens in place".
- `sota-requests`: "Complete list of requests" and "Data of all summits", because a filter also starts the load of the bundled file. No new request to another host.

## Impact

- Tool: SOTA Alerts. No shared code changes.
- `scripts/fetch_summits.py` and `data/summits.json` (generated; new data needs a full rebuild). `data/summit-lookup.json` stays as it is.
- One new name in the storage, `sota-alerts-summit-filter`.

Out of scope: "activated by me" (#346), height, callsigns of other operators, filters on alerts.
