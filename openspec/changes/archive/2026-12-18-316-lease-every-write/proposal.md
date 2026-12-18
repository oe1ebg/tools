## Why

Netlog lets only one tab write a session: the editing tab holds the lease of the session. Some writes did not check the lease: delete, restore and series assignment from the list of sessions (they gave no tab), the erasure of a session, and the writes from the station history that change records of an earlier session (close or carry a follow-up, "same station"), with their undo. So a second tab, for example the list on another screen, could delete or change a session that another tab logs. The spec recorded this gap as the scenario "Changes from the list of sessions". Issue #316, part of #304 (spec baseline, conflict 50).

A stored lease does not show that its tab is still open: the record stays after the tab closes, and each page load has a new tab id. So a check alone would refuse the list writes for almost every session.

## What Changes

- Each write checks the lease of each session whose records it changes, in the same transaction: the session that it belongs to, and each other session that it wrote to. A refused write changes nothing.
- A write to a session that is not open in the tab first claims that session, as opening it does, when no live tab edits it (Web Locks, or the question on the BroadcastChannel). It holds the Web Lock only while this write runs.
- **Visible change:** when another tab edits that session, the tab shows "Nicht gespeichert: die Sitzung „{name}“ wird in einem anderen Tab oder Fenster bearbeitet. Nichts wurde geändert. Dort mit „← Sitzungen“ die Sitzung verlassen, dann hier noch einmal versuchen." ("Not saved: the session "{name}" is open for editing in another tab or window. Nothing was changed. In that tab, use "← Sessions" to leave the session. Then try again here."; `{name}`: the date and the name of the session). The tab does not become read-only.
- Series edits, the import and the backup time check no lease (decision in `design.md`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-saving`: the requirement "Each write of a session checks the lease" covers every write that changes records of a session. The scenario "Changes from the list of sessions" is replaced.

## Impact

- Tools: Netlog (also `netlog-offline.html`).
- Files: `tools/netlog/js/ops.js` (`runOp`, `undo`, `eraseSession`, `eraseParticipant`), `tools/netlog/js/lock.js` (`borrow`), `tools/netlog/js/app.js` (`app.act`, the banner), `tools/netlog/js/sessions.js`, `tools/netlog/js/dataui.js`, `lang-de.js`, `lang-en.js`, `tools/netlog/README.md`.
- Stored data: none changes. The lease stays a `meta` record of its own; the names of the stores, the BroadcastChannel and the Web Locks stay.

Out of scope: removing lease records when a tab closes; the numbering in a series and the copies that an erasure leaves (other members of #304); `eraseProfile` and `eraseAll` (they change no session of their own); a close button for the banner (no Netlog banner has one).

Fixes #316. Refs #304.
