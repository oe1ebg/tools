# netlog-saving: decisions

## Context

The operator uses Netlog during a live net and types while listening, often on a phone, often offline. Issue #68 asks for "reliable local persistence". This means IndexedDB as the main store, versioned migrations that keep data, atomic writes and draft recovery. It also means protection against two writing tabs, "Saved" only after the transaction, and undo for ordinary and structural edits. The rules here are what the code does today (`tools/netlog/js/ops.js`, `db.js`, `status.js`, `lock.js`, `memstore.js`, `app.js`).

## Decisions

### IndexedDB only, memory mode without it

Netlog has no localStorage fallback (`fallback: false`). Without IndexedDB it works in memory and says so everywhere. The alternative is the shared localStorage fallback of Confirm and Notfunk. It is rejected: without Web Locks it cannot keep two writing tabs apart (README, "Storage, saving and recovery"; `tools/netlog/AGENTS.md`), and #68 allows the fallback only "if its transaction/recovery limitations are surfaced and tested". A memory store that says "NOT STORED" does not pretend that an ephemeral session is durable (#68).

### One transaction for each change

The records of a change, the revisions of the replaced versions and the undo step are one `store.atomic()` transaction. So a failed write (quota, a closed database) changes nothing, and the chip can say "saved" only when the promise of the commit resolves (#68: "never show a successful save before commit").

### Revisions and strictly later `updated` times

Netlog keeps each replaced version, so a correction never loses the earlier text, and the history supports undo (#68, "Draft and revision"). `updated` comes from `laterIso()` and is always later than the last one of the record, also with a clock that goes back. Undo uses it as the compare token, so it must change on each write.

### The lease is a record of its own

The writing tab stores its id in `meta`, `lease:<session id>`. Each write checks the id in its own transaction, for each session whose records the write changes (`runOp()` and `undo()` decide this from what the op wrote, not each op). A tab that missed a handover (a stolen Web Lock, or tabs without Web Locks that cannot hear each other) then gets an error and turns read-only instead of overwriting (#68: "never silently overwrite another tab's changes"). The lease is not a field of the session: so claiming it never changes the session and never breaks an undo (comment in `ops.js`).

### A lease does not show a live tab

A lease record stays after its tab closes, and each page load has a new tab id. So a write to a session that is not open in the tab (the list, the station history) first asks whether a live tab edits it (Web Lock, or the BroadcastChannel question). The write claims the session when no live tab edits it (`lock.js` `borrow()`). The tab tries the write first and borrows only after a `LeaseError` for that session. So no call site has to know which sessions an op writes. A refusal for another session shows a banner and does not make the tab read-only. The reasons and alternatives are in the change `316-lease-every-write`.

### Undo by before-images and a compare token

Each step keeps the before-images and the new `updated` stamps. Undo restores only when every record is still as the step left it. Else it refuses and changes nothing. The alternative is undo by inverse operations. The README gives no reason against it. Before-images are generic for every op and make a refusal safe. Restoring writes new versions with revisions, so the undone state stays in the history. A record that the step created is soft-deleted, not erased, so an undo loses nothing.

### The history is stored with the session

The steps are records of the session (`undo`, at most 200), so they survive a reload and are shared by the tab that writes. Drafts, the lease and the creation of a session are not steps. A draft is not a saved record, and the lease is not data. Undoing the creation of a session would remove the frame of all its steps. The README gives no reason for the creation. This is our reading. The limit of 200 has no stated reason. It keeps the history small.

### Erasure clears the history

A permanent erasure of a station clears the undo history of its session, because its steps can hold copies of the erased records (#68: an erasure "must explain and remove associated local revisions/drafts as well").

Erasing a session or a station profile empties each other undo history (also the one of series edits) that has a step with a copy of the erased data (#317, conflicts 26 and 27 of change 244). For a profile, a copy is also a station that was linked to it, or a station image with the link. A redo must not restore a link to nothing. The whole history goes, never single steps. A removed step leaves stale stamps in the steps before it, and undo, which applies the latest step first, would refuse them all. Histories without a copy stay.

### Flush on lifecycle events, not only on unload

Netlog writes pending input on navigation, before a backup, an undo and an update, and on `visibilitychange` (hidden) and `pagehide`. #68: "Flush pending work on supported navigation/lifecycle paths without depending solely on unload handlers". A mobile browser often kills a hidden page without an unload.

### Announcements only where they matter

#68: "screen-reader announcements without announcing every autosave keystroke". Netlog announces results (undo, redo, read-only, taking over) in one polite live region.

### Versioned schema

`NETLOG_SCHEMA.version` is 1. A change raises it and extends `upgrade()`. Older stores and branches stay (#68: "versioned, data-preserving migrations").

## Consequences

- In memory mode nothing survives a reload. Only the backup keeps the data.
- Without Web Locks and without a common BroadcastChannel, a second tab is not read-only at once. It learns of the other writer only when its first write fails on the lease.
- An erasure checks the lease of the erased session only. The erasure can also empty the undo history of another session that holds a copy of the erased records. It does not check the lease of that other session. The erasure is an explicit privacy action. It changes no data record of the other session, only steps that the undo of that session would refuse anyway.
- Series edits, an import and the backup time do not check the lease (change `316-lease-every-write`). A tab that writes the session sees them after the broadcast.
- The save chip is itself a polite live region, so its changes are announced too. This is more than the rule "not on every autosave" allows. See the conflict in the change `244-baseline-netlog`.
- Series edits have an undo history of their own, but no control undoes them (the buttons work only in an open session).
- There is no migration with data yet. The first schema change must add the test for it.
