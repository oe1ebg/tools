# wavelog-import: decisions

## Context

Operators with a logbook in Wavelog know many stations already. Netlog can offer their name, QTH and grid, and "already worked", if the QSOs are on the device (#82). Netlog itself must work without a network. Reasons with the mark (code) are in no document. They were worked out from the code.

## Decisions

### A page of its own

The import is the only function that needs a network, so it is not a part of Netlog. Confirm, Notfunk and Netlog stay offline, and their security policy permits no foreign host. The operator types in the address of the instance, so it cannot be in a list of permitted hosts. Only this page has the wide `connect-src https:`.

### Only v2 tokens with two read scopes

The v2 API of Wavelog does not accept the older v1 keys, so the page refuses them before it sends anything. `logbook:read` and `qso:read` are sufficient. The page writes nothing to Wavelog, so a net check-in does not become a QSO there. The page names other scopes, because a token that can do less is a smaller loss. The check of the scopes is only help: if it does not work, the import itself shows what is missing.

### The token is not stored

A token opens the logbook of the operator. It is necessary only for minutes, so it stays in the field and goes away after a complete import. After a failure it stays in the field, because the operator must start again.

### The complete logbook each time

The API has `since_id`, which would bring only new QSOs. The page does not use it yet. A complete import also brings corrections of old QSOs (code). The list of QSOs is newest first, so an import that stops has the newest ones.

### Store each page, keep a part

A large logbook needs minutes, and a line can break. QSOs that arrived are useful, and a new import replaces them, because the ID of Wavelog is part of the key. Alternative: one transaction at the end. Rejected (code): an error in the last page would lose everything.

QSOs that were deleted in Wavelog stay, because the page cannot know this from a partial list (code). To erase the logbook and import again removes them.

### The summary is an ordinary list

For each callsign there is one entry in the shared callsign store, beside the other lists. So order, on/off and erase work as for every list, and the tools need no second way to look up. The rules for the lists are in [callsign-store](../callsign-store/spec.md).

### Not in a backup

Wavelog has the data, and an import brings it again. A backup would have the logbook of a person in each copy.

### Limits

2,000 pages stop an import that would never end because of a wrong answer. 60 s is the longest wait, because the operator looks at the page (code). The API permits up to 5,000 QSOs for each page. No document says why the page asks for 1,000.

## Consequences

- An instance must permit requests from other pages (CORS) and use https.
- An instance with `http://` in the local network cannot be used, except `localhost`.
