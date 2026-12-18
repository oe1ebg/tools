## 1. Netlog

- [x] 1.1 `ops.js`: the writer records the sessions that it writes; `runOp()` and `undo()` check their leases before the commit
- [x] 1.2 `ops.js`: `eraseSession(store, ctx, id)` and `eraseParticipant()` run through `runOp()`; the inline check goes
- [x] 1.3 `lock.js`: `borrow()`, with `askBusy()` shared with `acquire()`
- [x] 1.4 `app.js`: `app.act()` borrows a session that is not open after a `LeaseError` and runs the op again; the banner `lock.otherSessionBusy` (de, en) without read-only
- [x] 1.5 `sessions.js`, `dataui.js`: the list and the erasure give the tab id
- [x] 1.6 `tools/netlog/README.md`; `openspec/specs/netlog-saving/design.md`

## 2. Tests

- [x] 2.1 "Delete from the list while another tab edits the session": `tests/netlog-ops.test.mjs` ("lease: delete from the list — refused …", also restore, series assignment, erasure); `tests/e2e/netlog.spec.mjs` ("the list cannot change a session another tab edits …": delete, series assignment, restore and erase)
- [x] 2.2 "Delete from the list when no tab edits the session": `tests/netlog-ops.test.mjs` ("lease: … — works with this tab's lease, and with no lease at all"); `tests/netlog-lock.test.mjs` ("borrow: a stale lease …"); `tests/e2e/netlog.spec.mjs` ("after a reload the list deletes and restores …")
- [x] 2.3 "Close a follow-up of an earlier session that another tab edits": `tests/netlog-ops.test.mjs` ("lease: close a follow-up …", "lease: carry a follow-up …", "lease: "same station" …", "lease: undo of a carried follow-up …"); each failed on the code before the change
- [x] 2.4 "Series edits, the import and the backup time": `tests/netlog-ops.test.mjs` ("lease: series edits check no lease …, also of a session in that series"); import and backup time unchanged, existing tests
- [x] 2.5 "Try again after the other tab left the session": `tests/e2e/netlog.spec.mjs` ("the list cannot change a session another tab edits …": restore and assignment after the other tab leaves, the message goes away)

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just stage`; Playwright `netlog.spec.mjs` in all five projects (Firefox in the pinned image)
- [x] 3.3 `just spec-validate`, then archive the change
