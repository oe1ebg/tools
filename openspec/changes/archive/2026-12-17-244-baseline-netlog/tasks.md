## 1. Specs (Netlog)

- [x] 1.1 `netlog-sessions` and `netlog-stations`: read `sessions.js`, `roster.js`, `history.js`, `dataui.js`, `links.js`, `model.js`, `ops.js` and their tests; try numbers, profiles and erasure with the modules
- [x] 1.2 `netlog-roster` and `netlog-rounds`: read `roster.js`, `control.js`, `speak.js`, `rosterdata.js`; try the slip rule, the start of a round and "close the net" with the modules
- [x] 1.3 `netlog-notes` and `netlog-my-turn`: read `notes.js`, `drafts.js`, `clog.js`, `nav.js`, `myturn.js`, `model.js`; try the "Answered" list with the modules
- [x] 1.4 `netlog-search`, `netlog-keyboard` and `netlog-app`: read `search*.js`, `keys.js`, `help.js`, `i18n.js`, `clock.js`, `app.js`; try key combinations
- [x] 1.5 `netlog-saving` and `netlog-backup`: read `ops.js`, `db.js`, `status.js`, `lock.js`, `backup.js`; try a backup after a series edit and the erasure of a session
- [x] 1.6 `netlog-export` and `netlog-statistics`: read `export*.js`, `netpdf.js`, `stats*.js`, `ncsruns.js`; try letters outside Latin-1 and file names
- [x] 1.7 Map each row of the README table "Acceptance gates (issue #68)" to requirements whose `Tests:` line names the same tests (below)
- [x] 1.8 Each rule in one capability only; link the shared specs and `netlog-panels`

Gates of #68 and their requirements:

| Gate | Requirements |
| --- | --- |
| Ad-hoc session mid-round, partial identity resolved later, series assigned later | netlog-sessions "A session starts at once", "Joining a net that is already running", "An ad-hoc session joins a series later"; netlog-stations "Check-in with a complete or partial callsign", "A correction keeps the station", "Correcting into a station that is already checked in" |
| Keyboard only; typing never runs commands | netlog-keyboard "Navigation mode and editing mode", "Single keys never act while typing", "Enter on a row"; netlog-roster "Presence intervals"; netlog-rounds "At most one net control"; netlog-notes "Enter saves a new note", "Flag a note for an on-air response"; netlog-my-turn "Complete and reopen an item" |
| Notes adjacent and stable; IME Enter | netlog-notes "Enter saves a new note", "An Enter that ends a composition saves nothing", "Editing a saved note in place", "Recorded order of notes" |
| Round 4 queue | netlog-my-turn "What the queue contains", "Order of the queue" |
| Summary of the current and the previous round | netlog-my-turn "Round notes of two rounds", "Round notes grouped by station", "Round tags and response marks" |
| Station navigation from every view and Back | netlog-notes "Jump to the source of a note", "Back"; netlog-my-turn "From My Turn to the source"; netlog-search "A result opens the exact match", "Back from a result" |
| Complete, undo, reopen; the cycle survives reloads; End Turn | netlog-my-turn "Complete and reopen an item", "The review cycle", "End Turn", "My Turn never changes the round" |
| Late check-in, pause, checkout, reentry, handover; no rounds from reorders | netlog-roster "Presence intervals", "Up and down in the list"; netlog-rounds "Rounds start only by the operator", "Handovers are events" |
| Single and bulk move, round correction | netlog-notes "Moving notes keeps them whole", "The move dialog", "Select notes in the log" |
| Offline search; Enter focuses the match; Back restores | netlog-search "This session or all sessions", "A result opens the exact match", "Back from a result" |
| Reload recovery, failed writes, second tab, upgrade failures | netlog-saving "Pending input is saved before the page changes", "A failed save changes nothing and keeps the input", "One tab edits a session", "Records only in IndexedDB" |
| JSON round trip, copies, invalid and oversized imports, export limits | netlog-backup "The format of a backup", "A different session comes in as a copy", "The file is checked before any write", "Limits of an import", "Limits of an export" |
| Offline after install; not ready when incomplete; pending saves block updates | netlog-saving "An update waits for typed input"; the rest in `offline-bundle` |
| Both languages, identical shortcuts, ISO dates and times; narrow layouts | netlog-app "Two languages with the same content", "The first language", "The language switch keeps the work", "Every workflow on a narrow screen"; netlog-keyboard "The same keys in both languages"; ISO in `date-time-format` |
| No console, page or CSP errors or foreign requests | the shared browser fixture; `network-policy`, `offline-bundle` |

## 2. Documents

- [x] 2.1 Move the decisions and reasons to `openspec/specs/netlog-*/design.md`
- [x] 2.2 Replace the rules in `tools/netlog/README.md` with links (intro, Statistics, Keyboard, Languages, Round summary, Storage, Backup, App identity, the gate table); keep "Using it", the data model, the backup format, the code layout and the tests
- [x] 2.3 Point `tools/netlog/AGENTS.md` and the root `AGENTS.md` to the specs; keep the rules for the code
- [x] 2.4 List the conflicts in the proposal

## 3. Checks

- [x] 3.1 Each requirement has a `Tests:` line; each named test file and quoted title exists
- [x] 3.2 Relative links of the specs, the designs, the README and `AGENTS.md`
- [x] 3.3 `just test`; no change outside `openspec/`, the README and the two `AGENTS.md`
- [x] 3.4 `just spec-validate`, then archive the change
