# network-policy: decisions

## Context

Logs have names, callsigns and places of persons. An operator must be able to rely on it that they stay on the device. In an emergency there is perhaps no network. The reasons come from the examples in `deploy/`. A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### The policy is a second lock

The code sends no request, and the Content Security Policy of the examples would stop one. So a mistake in the code cannot send data to a host that nobody named.

### One policy for each place

Only `sota-alerts/` can reach the hosts of SOTA and the maps, and only `wavelog-import/` can reach each https host, because the operator types the address. Alternative: one policy for all pages. Rejected: each tool could then reach all these hosts (code).

### Hashes for inline scripts

The message for a page that did not load must work when the script files do not arrive, so it is inline. A hash permits only this script. In a single file all scripts are inline, so there the policy permits them all; the file still loads nothing from another host.

### Style attributes are permitted

The pages have none. But WebKit reports the inner parts of its own lists as blocked inline styles.

### The ADIF editor can be in a frame

A page of the same site can show `adif-editor.html` (`tools/adif/README.md`, "Zensical integration"). All other pages refuse a frame.

### The slides use a font of the device

The HTML slides are an export with links to Google Fonts. These links are removed, and the slides show a font of the device, as every served copy already did (change `305-shared-spec-conflicts`, issue #161). Alternative: bundle the font into the file. Rejected: a much larger committed file and a licence notice, for a look that the PDF keeps. A new export can bring the links back, so `tests/slides-downloads.test.mjs` refuses any remote request in the file.

## Consequences

- Who uses another server must copy the headers; without them only the code protects the data.
- The headers do not protect the stored data from other pages of the same origin, see [local-storage-recovery](../local-storage-recovery/spec.md).
