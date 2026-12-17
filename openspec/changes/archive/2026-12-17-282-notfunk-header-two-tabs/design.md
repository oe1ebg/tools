# Design

## Context

Messages and drafts are protected against another tab by a compare-and-set on `updated`. The header of an operation was not: each tab kept the one it had read when it opened the operation.

## Decisions

### A new message is saved only with the header as stored

The number, the operator and the defaults of a message come from the header, and another tab can change it at any time. So the save checks in its own transaction that the operation still has the `updated` that the tab has read. If not, nothing is written, the tab takes the stored header over and saves again, without a question: the untouched fields follow, typed text stays. A broadcast only makes the display current earlier. (#282.)

Alternative: read the operation again before each save. Rejected: another tab can write between the read and the save. Alternative: only one tab can write, as in Confirm. Rejected: two tabs that both save messages are in use here, and each number is safe already.

### The panel and "Rückgängig" write only what this tab changed

A tab cannot know if the operator wants the other values that it shows, so it stores only the fields that were changed in it. "Rückgängig" puts a field back only while it still has the value that this tab stored. Alternative: a copy of all fields from the opening of the panel. Rejected: it takes back the changes of another tab. If two tabs change the same field, the later change wins, because both are deliberate.

## Consequences

- Every write of an operation gives it a later `updated`, also with the same or an earlier clock.
- Without BroadcastChannel a tab can show an old header until its next save or change of the header.
- The change of the station code is decided in the transaction that writes it, from the stored messages. The read-only field in the panel only shows it earlier.
