# local-storage-recovery: decisions

## Context

The only copy of a log is often in one browser. The browser can stop at any time, two tabs can be open, and in some windows IndexedDB does not work. The reasons come from `tools/shared/README.md`. A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### localStorage writes a journal first

localStorage cannot write more than one key in one step. Before a change the tool stores the old values in a journal, then it writes, then it deletes the journal. After a crash the old values come back. Alternative: complete the change after a crash. Rejected: the operator never saw "saved", and to go back needs no additional room.

### The ID of the page is not in sessionStorage

The journal says which page wrote it. If this ID were in sessionStorage, a duplicated tab would have the same one. The duplicated tab would then take the journal of the other tab for its own.

### A journal of another tab is never overwritten

Without locks, another tab can be in the middle of a write. Such a write needs milliseconds. So a journal that is older than a minute, or that does not change for 1.5 s, belongs to a tab that stopped. If the journal changes again and again, the tool refuses the write with a message.

### Wait for an old tab

When an old tab has the database open, the new version waits. Alternative: use localStorage until then. Rejected: the operator would work in an empty log beside the full one (code).

### Records move from localStorage only on request, and never with a new number

Numbers of messages are on paper and in other stations, so a message with a new number would be another message. A record that cannot move stays, with the reason.

### Netlog, the callsign lists and the place lists have no fallback

Netlog has many more records for a session than localStorage can hold (code). It works in memory and says that nothing is stored. Without the lists, the tools still have the lists of the bundle.

## Consequences

- Without IndexedDB and without locks, two tabs can take the same number. This is a known limit. The documents tell the operator to use one tab.
- A name of a database, a setting or a lock can never be corrected, also if it is not pretty.
