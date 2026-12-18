## Context

The editing tab of a session stores its id in `meta`, `lease:<session id>`. `runOp()` checked the lease of the session that an op declares, when the op gets a tab id. The list of sessions gave no tab id, `eraseSession()` did not go through `runOp()`, and the ops of the station history (`resolveFollowUp`, `carryForward`, `linkSameStation`) declare the open session but also write records of an earlier one.

A lease record is not removed when its tab closes: `lock.js` `release()` frees only the Web Lock, and `app.tab` is new on each page load. So almost every stored session has a lease of a tab that is gone. This is why the list gave no tab id.

## Decision

- **`runOp()` and `undo()` decide which leases a write checks.** The writer records each session whose records it writes (`eventId` of a session record, the id of a `sessions` record). Before the commit, the transaction checks the lease of each of them; before the op, it checks the declared session as before. A throw aborts the transaction, so nothing is written. No op checks a lease of its own: `eraseSession()` and `eraseParticipant()` now run through `runOp()` (they delete with `w.raw`, so the check of the declared session covers them; they change only their own session).
- **The tab borrows a session that is not open in it.** `app.act()` runs the op. When the op fails with a `LeaseError` for a session that is not open in this tab, `lock.js` `borrow()` asks whether a live tab edits that session: the Web Lock of the session with `ifAvailable`, or without Web Locks the 300 ms question on the BroadcastChannel that opening uses (one helper, `askBusy()`). When no tab answers, it claims the lease (`claimSession()`) and runs the op again while it holds the Web Lock. A refused op changed nothing, so it is safe to run again. Borrowing never changes the read-only state.
- **A refused write to another session shows a banner, not the read-only state.** The open session (or the list) is still this tab's to edit. The open session keeps the behaviour of today: read-only and "Nicht gespeichert: ein anderer Tab bearbeitet diese Sitzung …".
- **Series edits check no lease.** A series edit is only possible in the list of sessions. It changes no record of a session, and its undo steps are in a history of their own (`eventId ''`). The sessions of the series copy the defaults when they are created, so an open session does not change.
- **The backup time checks no lease** (owner decision 2026-12-18). It writes only `meta`, `backup:<session id>`, not a record of the session, and refusing it would hide a backup download that was started.
- **The import checks no lease**, as before: it never overwrites a stored record.

## Alternatives

- Give the list the tab id, with no claim: rejected. Each stale lease would refuse the write, so the list could not delete or restore a session that was ever open.
- Each call site names the sessions that it touches (a `borrow` list in `app.act()`, or `runOp({ leases })`): rejected. Each op and call site must then repeat what the op writes; a missed one (for example the undo of a carried follow-up) keeps the gap without a sign. The retry after a `LeaseError` learns the session from the check itself.
- Remove the lease when a tab closes: rejected. `pagehide` is not reliable on phones, and a crash leaves the record. Web Locks and the channel already know which tabs are alive.

## Consequences

- A write to a session with a stale lease runs two transactions: the refused one and the one after the claim. Only writes outside the open session do this.
- While a borrow runs, a tab that opens the same session at that moment finds the Web Lock taken and opens it read-only ("Edit here" takes it).
- After a borrow, the lease names this tab. Opening the session elsewhere claims it again, as before.
- An erasure checks the lease of the erased session only. When it also empties the undo history of another session that holds a copy of the erased records, that session's lease is not checked: the erasure is an explicit privacy action, and it changes no data record of the other session, only steps that its undo would refuse anyway.
- The message names the session (date and name) and the next step: leave the session in the other tab, then try again. The next save in this tab takes the message away, so it never stands beside a saved change. A refused series assignment sets the field of the row back to the stored series.
