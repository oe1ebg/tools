## Why

Netlog had no specification of its own, except for its panels (`netlog-panels`). Issue #68 was the specification and the list of the MVP release gates, and `tools/netlog/README.md` mapped the gates to tests. Netlog grew after #68 (station history, mentions, the run of a round, callsign lists, exports, statistics), so #68 no longer describes it, and the README mixed rules with the manual and the code layout. A change of Netlog needs one reliable text to build on and to review against. Issue #244.

## What Changes

- Thirteen new capabilities say what Netlog does today. Each requirement was written from the code and compared with the tests, the README and #68. **No behaviour changes**, and no file with code or tests changes.
- Each release gate of #68 is now one or more requirements. Their `Tests:` lines name the tests that the README table named; the table goes.
- The decisions with their reasons move from the README, `tools/netlog/AGENTS.md` and #68 to a `design.md` for each capability.
- `tools/netlog/README.md` keeps "Using it" (the manual), the data model, the backup format, the code layout and the list of tests. The sections Statistics, Keyboard, Languages, Storage, Backup (its rules) and the gate table become links to the specs.
- `tools/netlog/AGENTS.md` and the root `AGENTS.md` point to the specs, not to #68. The rule "no new global character shortcuts beyond issue #68's table" now names the table of `netlog-keyboard`.

Fixes #244. Refs #240, #68.

## Capabilities

### New Capabilities

- `netlog-sessions`: sessions and series, the next number, copied defaults, series cards, the radio facts of a net.
- `netlog-stations`: check-in, partial callsigns, suggestions, identity correction and merge, profiles, station history and follow-ups, removal and erasure, look-up links.
- `netlog-roster`: the participant list, status and presence, the list order, the selected station, my own station, Net Control's list, closing the net, the presence card.
- `netlog-rounds`: speaking order, running the round, the start of a round, turns, net control and handovers, status lines.
- `netlog-notes`: Live Notes, the composer, drafts, @CALLSIGN mentions, on-air responses and after-net tasks, the Continuous Log, moving notes, Back.
- `netlog-my-turn`: the queue, the round notes, the review cycle, End Turn.
- `netlog-search`: the offline search and its return.
- `netlog-keyboard`: navigation and editing mode, the keys, the editing commands, the focus model.
- `netlog-app`: languages, terms, the time display, the parts of the page, the header, narrow screens.
- `netlog-saving`: IndexedDB, transactions, the save chip, failed writes, flush, one writing tab, undo and redo, the schema.
- `netlog-backup`: JSON backup and restore, limits, checks, copies, the backup chip.
- `netlog-export`: stations and notes CSV, the ADIF of the check-ins, the PDFs and the printed report.
- `netlog-statistics`: the statistics of a series, their definitions and exports.

### Modified Capabilities

None. `netlog-panels` and the shared specs (`local-storage-recovery`, `offline-bundle`, `callsign-store`, `wavelog-import`, `csv-export`, `print-colours`, `date-time-format`, `accessible-ui`, `network-policy`) keep their rules; the new specs link them.

## Impact

- Tools: Netlog (the page and `netlog-offline.html`).
- Files: `openspec/`, `AGENTS.md` (one table cell), `tools/netlog/AGENTS.md`, `tools/netlog/README.md`.

Out of scope: corrections of the conflicts below; new tests for requirements with `no test`; the manual part "Using it" of the README (it keeps a few statements that the conflicts name); the user manual #88 and the usability test #89; the features #78 to #80, #85 and #86; `releases/`.

## Conflicts (not fixed here)

The specs say what the code does. In these places a document, a rule, an issue or another part of the code says something else. "(ran)" means that the case was tried with the modules (the in-memory store and the ops, as the node tests do). Conflicts marked **open** need an issue or a decision of the owner. "README passage replaced" means: this change puts a link to the spec in place of the wrong passage.

### Against a rule for all tools or for Netlog

1. `tools/netlog/AGENTS.md` said "no new global character shortcuts beyond issue #68's table", but the keys `i`, `.`, `,`, `a`, `p` and `l` came later (commit 187eccea). (AGENTS.md passage replaced: it now names the table of `netlog-keyboard`.)
2. **open: no zone at the times of the notes in local time.** A note line shows "UTC" in UTC mode, but no zone name in local time; only the switch in the header names the zone. `date-time-format`, root `AGENTS.md` ("Times with their zone") and the README ("every time carries it") want it next to the time.
3. **open: the search has no visible control.** The button "/ Suche" is hidden in `index.html`, so a phone without a keyboard cannot search. `tools/netlog/AGENTS.md` and #68 want each command with Tab and a button, and every workflow on a narrow screen.
4. **open: no visible Back outside My Turn.** After a jump from the search, the history or the log, only `b` returns (#68: "A visible Back action and keyboard Back command"). "Zurück zu Live-Notizen" / "Back to Live Notes" in My Turn returns to the origin of the last jump, not always to Live Notes.
5. **open: a wrong handover time shows only a red border** (`aria-invalid`) and a message in the hidden live region, no text next to the field (SC 3.3.1, SC 1.4.1).
6. **open: the save chip is a polite live region**, so each autosave and each draft write is announced. #68 and the README say "without announcing every autosave" (SC 4.1.3).
7. **open: words.** Closing the net is "Runde beenden" / "Runde beendet" in German, and the description of the presence chart says "Funkleitung" and "während der Runde"; the terms are "Runde" = round and "Rundenleitung" = net control (SC 3.2.4).
8. The term "Live Notes" / "Live-Notizen" is only in a key that no page uses; the tab says "Notizen" / "Notes". The test "terminology from the specification" checks only that key.
9. On a phone the header with the mode and the save chip scrolls away (a comment in `style.css`: it would cover a third of the screen). Root `AGENTS.md` wants the live state at a fixed place. The design of `netlog-app` records this exception.
10. The callsign and name fields of the check-in show a placeholder and have a hidden label. `accessible-ui` is met; root `AGENTS.md` asks for a visible label where there is room.

### Issue #68 and the code

11. #68 has `p` for a switch between the current and the previous round in My Turn. My Turn shows both rounds together (changed after the MVP at the user's request, commit aff6419b), and `p` pauses the selected station. The comment at the top of `myturn.js` still names `p`. The browser test "My Turn: round 1 response above…" presses `p` in My Turn and so pauses OE0QXB without a check.
12. **open: the number of expanded rounds** is configurable in #68. `notes.js` reads the pref `oe1ebg-netlog-expanded` (default 2), but no control sets it.
13. **open: completed items leave the queue at once.** #68 wants them visible but subdued until End Turn. The code moves them to the collapsed list "Beantwortet" / "Answered", so End Turn changes nothing that is visible. The messages "Erledigt (bleibt bis „Durchgang beenden“ sichtbar)" / "Done (stays visible until End Turn)" and "…erledigte Einträge sind weg", comments in `myturn.js`, `model.js` and `ops.js`, and the title of an ops test still describe the #68 design.
14. #68 wants rounds and their topics to be created, selected and corrected by hand. The page has no round editing since the round list was removed (commit 291947c5); topics that are stored are still shown.
15. #68 wants a roster order and a planned speaking order apart. The code has one order (commit 87f79360); `plannedOrder` is stored but never set. The static text in `index.html` ("Roster and planned order") is older than the text at run time.
16. #68 wants a link from the roster to open the editing position of the current round, and Enter to focus the next adjacent item. The code keeps navigation mode on the row and returns to the composer after Enter. The README describes the code.
17. #68 wants a clear retry or export after a failed save. The banner has no button; the operator saves again. Only the update banner has "Erneut versuchen".
18. **open: the check of key combinations is narrow.** The README says that the browser's own Ctrl/⌘ shortcuts are refused, and #68 wants a check of browser and system conflicts. Ctrl+Shift+T/N/W/I/Tab/Delete, ⌘+Shift+Q, Ctrl+D/E/K/B and ⌘+G are accepted (ran); the list of reserved keys does not apply with Shift.
19. **open: "already taken" never fires.** It compares only the commands that can be changed, and there is one. Ctrl+Enter, the fixed key "save and hand over", is accepted for the flag (ran).
20. **open: the number and the date of a session cannot be changed** after it is created, although #68 wants the numbering editable. The ops support it; the page does not.
21. #68 deferred the callsign lists, statistics, exports and the single file `netlog-offline.html`. They exist now and have specs.

### netlog-sessions

22. **open: a series with "keine Nummern" ("no numbers") still gives a number** (1) to a session that is moved into it. A new session in that series gets none. (ran)
23. **open: the next number does not count deleted sessions.** After #2 is deleted, the next session is #2 too, and a restore gives two #2. The README said "one above the highest number given so far". (ran)
24. **open: undo does not reach some steps.** The README says that deleting a session can be undone, but ↺ ↻ are hidden on the sessions screen and the step is in the history of the deleted session; only "Wiederherstellen" works. Series edits have a history of their own that no control reaches.

### netlog-stations

25. **open: a station profile picked at check-in loses its QTH.** The page sends an empty QTH, and it wins over the profile. A comment in `roster.js` and the README say that the profile brings its details. (ran)
26. **open: erasing a station profile leaves its data in undo histories** of sessions; an earlier name was still stored after the erasure. `tools/netlog/AGENTS.md` and the README say that erasure removes the undo steps that could hold copies. (ran)
27. **open: erasing a session leaves copies in another session's undo history**, when a follow-up of it was closed or carried forward from that other session. (ran)
28. **open: "Alle Netlog-Daten löschen" keeps the settings**, my callsign (`oe1ebg-netlog-own-call`) and the Wavelog address among them. The README says "all Netlog data on the device".
29. **open: check-in suggests stations of deleted sessions** that are not erased yet. The station history leaves them out.
30. The README says that there are no look-up links for `OE0QX?`. The Wavelog link is shown also for an unresolved callsign, on purpose (it opens the instance, not the callsign). The README wording is in "Using it" and stays.
31. The README table of stable identifiers does not list `oe1ebg-netlog-series-open`. The prefix rule of `local-storage-recovery` covers it.

### netlog-roster and netlog-rounds

32. **open: a free-form session cannot start a new round.** The button for a new round is always hidden, and "Next" does not start one in free-form. Issue #91 says that manual round divisions stay; the README says "Rounds stay manual".
33. **open: the start of a round is two undo steps**, the round and the first station's turn. The first undo takes back only the turn, but the message says "Runde N begonnen (Rückgängig nimmt sie zurück)" / undo takes the round back. (ran)
34. The README says that the next station has a dashed outline in the roster and Net Control, and that the status dot stays; no such outline exists, and the station on air gets a red dot in place of ⏸ / 🎧 / ✕. The wording is in "Using it" and stays.
35. The README says that the next-round button is only on the net control's page. `.` and Ctrl/⌘+Enter check only whether the button is disabled, so `.` on the last station can start the round from another page.
36. In central control the start of a round puts the first station on air at once, so the net control does not open the new round, although "the NCS opens every round".
37. "Runde beenden" twice adds a second line "net closed", with no station checked out. The README says "one general line". (ran)
38. The add line of Net Control writes status, NCS and "me" as separate steps (up to four undo steps). A status "checked out" at the check-in gives a presence interval of zero length.
39. Comments in `speak.js` and `control.js`, and unused strings (`round.startHint`, `control.roundsHint`, `round.makeCurrent*` and others), still describe the removed round list. The test "running a round …" clicks the hidden button for a new round through a script.

### netlog-notes and netlog-my-turn

40. **open: Ctrl+Shift+Enter in a reply field flags or unflags the note** that holds the field, so the item being typed into can leave the queue. Found by reading the code.
41. ⌘+Shift+Enter does nothing in a saved note on a Mac (the default binding is Ctrl+Shift+Enter; the composer takes both). The composer's "next note flagged" switch cannot be reached with the default binding.
42. **open: "Beantwortet" / "Answered" lists done responses whose note is deleted**, and "Reopen" on one takes it out of both lists. (ran in part)
43. The README says that the stations of the current round come in speaking order in My Turn. The code and #68 use the order of the first turn in the round, else of the first note. The wording is in "Using it" and stays.
44. The README list of tests said that the browser tests cover an empty round in My Turn. No test does. (README passage replaced.)
45. `nav.js` and `myturn.js` still name a "summary round" to restore; the unused key `note.composerHint` gives wrong keys.

### netlog-search, netlog-keyboard and netlog-app

46. The title of the browser test "search across nets: … round topics open in Net Control" is out of date: the topic opens the Continuous Log, and the test checks that.
47. **open: the help says "Suche (alle Sitzungen, offline)" / "search (all sessions, offline)"**, but the dialog starts with "this session" when a session is open.
48. A callsign or name result opens the station and focuses its new-note field, not the callsign. The README says "the exact match ready to edit".
49. After a change of language the mode chip uses another test for a text field than the keys do (radio buttons count, editable text does not). Only the chip text can differ.

### netlog-saving

50. **open: some writes do not check the lease**: delete, restore and series assignment from the session list, series edits, a restore, the erasure of a session, the backup time, and a follow-up closed in an earlier session. The README said "every write of the session checks it".
51. The README said "saved HH:MM:SS UTC". The chip uses the zone of the time display. (README passage replaced.)
52. The comment at the top of `lock.js` says that the tab id is stored in the session; it is in the lease record in `meta`.

### netlog-backup

53. **open: after a series edit, "Alles sichern (JSON)" / "Back up all (JSON)" makes a file that "Wiederherstellen…" / "Restore…" refuses** as damaged ("revisions: … without its session"). Series revisions have an empty session id, the check allows that only for undo steps, and the export does not run the check. #68: "ensure the exporter never produces an unrestorable backup". (ran)
54. **open: erasing a session keeps its record of the last backup** (`backup:<session id>` in `meta`). The README says "with everything it owns". (ran)
55. **open: in an open session without notes and without a backup**, the backup chip is hidden and the panel says "Sitzung öffnen, um sie zu sichern" ("open a session to back it up").
56. The README says "Export everything (JSON)", "Export" and "Import a backup…". The page says "Alles sichern (JSON)" / "Back up all (JSON)", "Sichern (JSON)" / "Back up (JSON)" and "Wiederherstellen…" / "Restore…" (#108). The wording is in "Using it" and stays.
57. The limit "50 MB" is 50 MiB (52,428,800 bytes) in the code; the messages say MB. (README passage replaced.)
58. The README puts the backup chip in the header "like Notfunk's"; it is in the status panel. The wording is in "Using it" and stays.
59. The README did not say that a copied series gets " (Import)" / " (import)" after its name and that a copied profile keeps its name. (README passage replaced.)

### netlog-export and netlog-statistics

60. **open: the printed report has no replies.** Its box says "mit Notizen und Antworten" / "with notes and replies", but the report prints only the time and the text of each note.
61. **open: letters outside WinAnsi print as "?" in every Netlog PDF** (log, roster, statistics), for example `Łukasz` → `?ukasz`, `Šumava` → `?umava`. The writer is the shared `pdf.js` (issue #283). The ADIF file also has `?ukasz`; that is the ASCII rule of ADI, not #283. The CSV files keep the letters. (ran)
62. The README says that the roster PDF has the series with its schedule and the number of rounds and notes. It has no schedule and no total of notes in its head. The wording is in "Using it" and stays. (ran)
63. The ADIF card says what it leaves out, but my own station is left out without a line, and the reason "no callsign" is not in the README. (ran)
64. The README lists the facts of the report as session, date, NCS, repeater and mode; it also has the frequency and my callsign.
65. The README said that the statistics exports are disabled while the statistics are calculated. They are disabled only before the first result. (README passage replaced.)
66. The README said that each round counts its turns and notes in the statistics. They are calculated but not shown or exported. (README passage replaced.)
67. The names of the export files change `ß` to `-` (`gro-e-runde`), the backup files to `ss`. (ran)

### Requirements without a test

The line `Tests:` of each requirement says what has no test. The largest gaps: the PDFs of the Continuous Log and the roster as files; the replies in the report; the editing commands that can be changed and their refusals; a round editing that does not exist; the announcements for screen readers; the tabs without Web Locks; the empty round of My Turn; series only in the statistics.
