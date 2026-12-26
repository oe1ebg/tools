# Netlog: notes for amateur radio nets

A standalone browser app for nets on a repeater or frequency. A participant
takes selective notes about the other stations and prepares what to say when
it is their turn; the net control station (NCS) keeps check-ins, speaking
order, rounds and handovers straight. Offline-first after the first load,
keyboard-first, single user, German and English.

What Netlog does is in the `netlog-*` specs, with the reasons in the
`design.md` beside each one. Issue [#68](https://github.com/oe1ebg/tools/issues/68)
was the first specification; the UI mockup attached there is a guide, not a
contract. Each requirement names the tests that cover it.

| Spec | What |
| --- | --- |
| [`netlog-sessions`](../../openspec/specs/netlog-sessions/spec.md), [design](../../openspec/specs/netlog-sessions/design.md) | sessions and series, series cards, the radio facts of a net |
| [`netlog-stations`](../../openspec/specs/netlog-stations/spec.md), [design](../../openspec/specs/netlog-stations/design.md) | check-in, partial callsigns, profiles, station history, removal and erasure, look-up links |
| [`netlog-roster`](../../openspec/specs/netlog-roster/spec.md), [design](../../openspec/specs/netlog-roster/design.md) | the participant list, status and presence, the order, the selected station, my own station, Net Control's list, closing the net |
| [`netlog-rounds`](../../openspec/specs/netlog-rounds/spec.md), [design](../../openspec/specs/netlog-rounds/design.md) | speaking order, running the round, rounds, turns, net control and handovers |
| [`netlog-notes`](../../openspec/specs/netlog-notes/spec.md), [design](../../openspec/specs/netlog-notes/design.md) | Live Notes, the composer, drafts, @CALLSIGN mentions, responses and tasks, Continuous Log, moving notes, Back |
| [`netlog-my-turn`](../../openspec/specs/netlog-my-turn/spec.md), [design](../../openspec/specs/netlog-my-turn/design.md) | My Turn: the queue, the round notes, the review cycle |
| [`netlog-search`](../../openspec/specs/netlog-search/spec.md), [design](../../openspec/specs/netlog-search/design.md) | the offline search |
| [`netlog-keyboard`](../../openspec/specs/netlog-keyboard/spec.md), [design](../../openspec/specs/netlog-keyboard/design.md) | keys, modes, editing commands, focus model |
| [`netlog-app`](../../openspec/specs/netlog-app/spec.md), [design](../../openspec/specs/netlog-app/design.md) | languages, terms, the time display, the parts of the page, the header, narrow screens |
| [`netlog-saving`](../../openspec/specs/netlog-saving/spec.md), [design](../../openspec/specs/netlog-saving/design.md) | IndexedDB, transactions, the save chip, failed writes, one writing tab, undo and redo |
| [`netlog-backup`](../../openspec/specs/netlog-backup/spec.md), [design](../../openspec/specs/netlog-backup/design.md) | JSON backup and restore, limits, the backup chip |
| [`netlog-export`](../../openspec/specs/netlog-export/spec.md), [design](../../openspec/specs/netlog-export/design.md) | CSV, ADIF, the PDFs and the printed report of a session |
| [`netlog-statistics`](../../openspec/specs/netlog-statistics/spec.md), [design](../../openspec/specs/netlog-statistics/design.md) | the statistics of a series and their exports |
| [`netlog-panels`](../../openspec/specs/netlog-panels/spec.md) | the forms for a new session and series, the status panel |

Rules that are the same for all tools: [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md), [`local-storage-recovery`](../../openspec/specs/local-storage-recovery/spec.md), [`csv-export`](../../openspec/specs/csv-export/spec.md), [`callsign-store`](../../openspec/specs/callsign-store/spec.md), [`wavelog-import`](../../openspec/specs/wavelog-import/spec.md), [`print-colours`](../../openspec/specs/print-colours/spec.md), [`date-time-format`](../../openspec/specs/date-time-format/spec.md), [`accessible-ui`](../../openspec/specs/accessible-ui/spec.md), [`network-policy`](../../openspec/specs/network-policy/spec.md).

The MVP of #68 was delivered in four stacked pull requests:

1. **Foundation**: the app shell, both languages and the help, storage
   with versioned schema, one writing tab per session, sessions and
   series, participants with partial callsigns, status, flags, presence and
   roster order.
2. **Live logging**: rounds, contributions, the note editor and drafts,
   on-air response reminders, personal talking points, after-net tasks,
   My Turn.
3. **NCS and navigation**: handovers, Continuous Log, search, merging and
   moving notes, undo/redo in the UI, return navigation across sessions.
4. **Release readiness**: JSON backup/restore, privacy and deletion,
   station lookup links, offline and recovery checks, the acceptance suite.

## Using it

Open `tools/netlog/` from a server (HTTPS or `localhost`; the service worker
needs a secure context). After the first complete load it works offline,
including reloads (the chip says "offline bereit ✓" / "offline ready ✓"
only when every file is cached).

**Offline file.** `netlog-offline.html` (download card at the end of
Sessions & series, link in the footer) is the whole app in one HTML file
with the callsign and repeater lists inlined, about 1 MB, for a USB stick
or a laptop without a server: open it via `file://`. It has no service
worker, no update flow and no "← All tools" link; the chip says "Offline-
Datei" / "offline file". The browser keeps its data per file location,
apart from the installed version: move sessions between the two with a
backup (JSON export, import). Where a browser offers no IndexedDB for
local files, Netlog says that nothing is saved durably (memory mode) and
offers the export, as on any other page without IndexedDB.

- **Sessions & series.** "+ New session" starts at once: no series, number
  or reconstruction of earlier activity needed. Joining a running net:
  give the round it is in (say 4) and tick "joining a net that is already
  running"; no earlier rounds and no start time are invented. A series
  holds the name, description, usual schedule, default repeater and a
  default net control (only a suggestion). A new session of a series gets
  the next number suggested (one above the highest number given so far;
  missed dates are never counted), editable. The series' defaults are
  copied into the session, so later series edits never rewrite history.
  An ad-hoc session can be put into a series later (the select next to it
  in the list); its identity, notes and history stay, and it gets its
  number by the same rule as a new session of that series (none in a
  series with "no numbers"; `seriesSessionNumber()` in `js/model.js`).
- **Series cards** (Sessions & series) are collapsible, the state kept per
  device (`oe1ebg-netlog-series-open`; by default the series of the open
  session and the ad-hoc sessions are open). A summary line is always
  shown: sessions, date range, ⌀ stations per session, different stations
  (by station profile, else complete base callsign; partial calls not
  counted separately), notes and open follow-ups (`seriesStats()` in
  `js/history.js`; a simpler rule than the statistics', see "Statistics").
  "Statistics" opens the series statistics below the card. "Back up (JSON)" saves the series with all its sessions
  (deleted ones too) and the profiles they use as one JSON backup (scope
  `series`); "Restore…" on its card accepts only a backup of that series
  and imports it like any backup (checked first, one transaction,
  identical sessions skipped, differing ones as copies). Messages appear
  on the card.
- **Session rows** in a series card: the date and the title (with "›")
  are the link that opens the session; the station count follows; backup,
  series assignment and delete (last) sit quietly on the right.
- **Check-in** in the sidebar: callsign (also partial: `OE0QX?`, `?QXB`,
  or just `?`) and an optional name. Known identities from station
  profiles, earlier sessions and the shared Austrian callsign list
  (`../shared/data/callsigns-oe.json`, offline) are suggested, also by
  name or place; profiles and earlier sessions also by the beginning of
  a callsign (`OE0QX` → `OE0QXB`). Nothing is merged by itself. A
  complete, known callsign is listed first and fills the name field at
  once: from a station profile, else the newest earlier session, else the
  callsign list. The name follows later callsign edits until the operator
  types one; a typed name is never replaced, also not by picking a
  suggestion. A filled-in name is selected when the name field gets the
  focus, so typing replaces it. The name stored is the one the field
  shows: a name the operator deleted stays empty. A callsign the list knows shows its name
  and place under the field and fills the QTH when it was left empty;
  resolving a partial callsign later (the correction panel) does the
  same. Enter in the callsign field goes to the name, Enter there checks
  in; the fields empty at once, so the next station can be typed while the
  first one saves.
- **Layout.** The participant list is one left column in every view. On
  top of the main view are its tabs: *Notes* (Live Notes and My Turn in one
  tab: the station you selected shows its notes, my own station shows My
  Turn), *Continuous Log* and *Net Control*, then the round and, in the same
  row, who is on air or next for me ("▶ You are next"). "← Sessions" (top of
  the participant list) leaves for the sessions screen, which has no tabs;
  its session rows open a session again. The header is one row: the
  Navigation/Editing and save chips, and one status chip (below).
  The look is Bootstrap's (cards, list groups, pills, tables, collapses,
  modal frames) with the shared theme; `style.css` holds only what Bootstrap
  lacks, each rule with its reason. The classes that scripts and tests
  select (`person`, `note`, `st-*`, `on-air` …) stand beside Bootstrap's.
  "+ New session" and "+ New series" open their form in place
  (`../shared/js/panels.js`), one at a time.
- **Status chip.** "✓ OK", or "⚠" and a word (offline, storage, backup;
  "⚠ n notices" for several) for what needs a look; its panel has the
  details (offline readiness, whether the browser keeps the data, the
  backup chip that downloads a backup) and closes with Esc. Mode and saving
  stay visible: they change what the keys do and whether work is safe.
- **The selected station** (Live Notes): status (active, paused/away,
  monitoring ("im Hintergrund"), unconfirmed, checked out) and the
  "reception problems" flag in the head. ✎ next to the callsign opens one
  edit panel right under the heading: callsign and name, then the details
  (QTH, locator, RST, member number, EchoLink, presence intervals); it belongs to that station and closes when another one is
  selected. Checking out closes the presence interval; coming back opens
  a new one (a reentry). A status changed again within 10 seconds counts
  as a slip: the new change replaces the last one (active, paused, active
  leaves no event; active, paused, listening becomes active, listening),
  the replaced event is kept as a revision and ⌘Z brings it back. Checking
  out and in are always recorded. Correcting a callsign keeps the station's id, so
  everything recorded for it stays with it.
- **Order.** "↑ Nach oben" / "↓ Nach unten" (two equal buttons right
  under the participant list, above the check-in form) move the selected
  station one place in the list, which is also the speaking order and
  Net Control's order; the NCS stays on top. It never changes the actual
  speaking history or starts a round.
- **Notes** (Live Notes, below the station): one item per observation, in
  the round sections of the station (newest round first; the current and
  the previous one expanded; a collapsed
  heading shows its notes and open responses). The composer sits at the end
  of the current round, with its key symbols on its buttons: Enter saves and
  keeps the composer ready for the next note (the field empties at once),
  Shift+Enter is a line break, Ctrl/⌘+Enter saves and moves on (hands over
  to the next station, like the Next button), Ctrl/⌘+Shift+Enter saves the
  note as a question (an on-air response is expected), an empty Enter saves
  nothing, an Enter that confirms an IME composition is no save. Opening a
  station leaves the keyboard in navigation mode (the roster row has the
  focus); `i` or a click enters the field, `n` opens a station's field
  directly. Typing a note puts its station on air (one recorded turn; not
  for my own station or a station that is skipped). The field of a paused,
  monitoring or checked-out station is disabled until it is active again. A saved note is edited in place; Enter or leaving the field
  saves the correction, which never moves the note (its position is a
  sequence number, its time stays). An emptied note is not saved (× deletes
  it). Unfinished text is a draft: kept per station and editor, restored
  with its caret after a switch or a reload.
- **@CALLSIGN mentions** (`mentionRuns()`, `mentionTarget()` in
  `js/model.js`): in a note, `@` and a callsign (`@OE0QXB`, `@oe0qxb/p`;
  not inside a word or an address like `a@b.c`, and only with a letter and
  a digit) mentions a station; a plain callsign does not. In Live Notes and
  the Continuous Log the mention shows bold in a pill and is a button: a
  click or Enter opens that station's notes (my own station: My Turn), Back
  returns. The station is looked up when the note is shown, by its base
  callsign (`@OE0QXB/P` finds OE0QXB; the exact spelling first): a mention
  of a station that is not checked in, removed or still unresolved stays
  plain text and links once the station is there. While the field has the
  focus it shows the plain text for editing. During the mentioned station's
  turn (on air, as in the turn strip) its mentions show `●` in red with a
  thicker border, and its Live Notes list "Mentioned in other notes": every
  note of another station that mentions it, with the time in UTC, the round
  and the author station, whose link opens the note where it is. These are
  references to the notes, not copies: nothing is stored for a mention, and
  exports, the PDF and search keep the text as typed.
- **Speaking order / Sprechfolge** (per session, the usual one stored
  with the series; stored as `style`):

  | Shown (en / de) | `style` | Behaviour |
  | --- | --- | --- |
  | Central control / Sternverkehr | `star` | every station gives back to the net control, which calls the next one (typical for local nets where not everyone hears everyone) |
  | Round-robin / Reihum | `circle` | each station passes directly to the next in the sequence |
  | Free-form / Freie Runde | `free` | stations speak spontaneously: no fixed order, no prediction, no net control needed |

  The ids stay as they were, so sessions and backups from before keep
  working; "Kreisverkehr" is deliberately not used (it is broader than a
  fixed sequence). The NCS, if there is one, is listed first.
- **Running the round** (above the roster): the speaking order as a small
  picture (hub with spokes, ring, loose links), the station speaking now
  (● a red tally bar on the left of its row; the status dot keeps the
  status, the viewed station is tinted) and the next one (▶ a dashed
  outline), the same marks in the roster and in Net Control; a click on a
  chip opens the station. "▶ Next" (or `.`) records the next speaker's
  turn and opens that station (My Turn when it is me). On the on-air
  station `.` hands over; on any other it only moves the selection one
  station forward in the list (`,` back), recording nothing. Selecting a
  station (j/k, a click) only opens it: it never records a turn, hands over
  or starts a round.
  - Central control: the NCS opens every round (it has the turn before
    anyone is recorded, the first station is next); the turn goes back to
    the NCS after every station (NCS → A → NCS → B …, the NCS's turns
    recorded too); the round is complete when every station has spoken and
    the NCS has the turn again; the roster draws the NCS as the hub with a
    spoke to every station. Without a net control nothing is predicted and
    the panel asks for one ("▶ assign a net control first").
  - Round-robin: the stations pass on in turn, the NCS included; the roster
    draws a chain with ↺ back to the first.
  - Free-form: no next speaker, no "everyone has spoken", no NCS lines;
    the button reads "🎙 <selected station> speaks" and records that turn
    if wanted (optional, repeats allowed). Rounds stay manual.

  Stations that are paused, monitoring ("im Hintergrund") or checked out
  are skipped; checked-out ones are struck through in both lists and
  skipped by `.` and `,` (j/k still visit them). Skipped stations are set
  back visually (italic, dim, hatched; the symbol ⏸ / 🎧 / ✕ stands in front
  of the call instead of the dot) and have a "Return" button that makes them
  active again (also `a`; `p` / `l` pause or monitor, again = active). The
  top strip shows only "call → call": red for the station on air, yellow
  for the next, a box "NCS" / "me" next to a call that is one. The NCS is
  set apart by a double rule under it. A station on air has a red bullet.
  When everyone has spoken (central control, round-robin), the button on
  the **net control's** page offers "▶ Start round N+1 · next: CALL": a
  suggestion, it starts only when pressed, and the first station of the new
  round is on air at once. In a round-robin net the last station's My Turn
  says that handing over starts the new round. Nets without a net control
  show the button on every page.
- **Rounds** start only by that button ("▶ Start round N+1 …", `.` on the
  last station; one click: the next number; undo takes it back), never by a
  note, a reorder or a return to the NCS. There is no round list in Net
  Control any more: a round's number and topic are not edited in the UI and
  an earlier round cannot be made current from it. Topics already stored stay
  in the data and are still shown (round headings, search, the log PDF); the
  data model is unchanged. Speaking turns (contributions) are
  recorded by "▶ Next"; they are optional and may repeat. A new note belongs to its station's latest contribution in the round, if
  there is one.
- **On-air responses.** "○ response" (or `r` on a focused note, or
  Ctrl+Shift+Enter while typing it) flags a note for an answer on air; the
  observation stays as it is and an optional prepared reply goes in its own
  field. Unflagging only takes it out of the queue; flagging again brings
  back the same item with its reply (never a duplicate), also after it was
  completed. **After-net tasks** ("☐ after net", and a list with free
  tasks in Net Control) are separate: completing one never completes the
  response, and they never show in My Turn.
- **My Turn** (`m`): one page, responses first. *Open Responses*: every
  open response of this session (from any round) and the personal talking
  points, in your order (↑/↓), each with its station, observation, reply
  and a checkbox (or `x`). *Round Notes*: the current and the previous
  round together, compact, grouped by station (stations of the current
  round first, in speaking order, then those only in the previous one);
  each note is tagged with its round (R4 highlighted = current, R3 muted =
  previous; the full wording in its tooltip and for screen readers),
  responses marked, replies not repeated. The heading names both rounds
  and their topics ("Runde 4 (aktuell) · Runde 3 (vorige)"); in the first
  round "noch keine vorige Runde". There is nothing to switch (the former
  `p` toggle is gone). Opening My Turn starts a review
  cycle (a "turn") that survives navigation and reloads. The open
  responses and talking points come first, the newest on top (↑ / ↓ reorder
  them); ticked-off ones move to the collapsed "Answered" list below, where
  each can be reopened. The round notes follow underneath. **End Turn**
  closes the cycle and keeps the open items. Neither changes the round.
- **Going to a station and back.** A station or note link in My Turn (or
  Enter on a focused item) opens Live Notes at the source: the station, its
  round expanded, the note focused and highlighted. `b` (or "Back to Live
  Notes" / Back) returns to exactly where you were: workspace, summary
  round, scroll and focus; edits made meanwhile stay.
- **Net control.** "Make net control" in the station head, or ☆ NCS in
  Net Control, designates the current NCS (at most one; marked "NCS" in the
  roster). Every change is an event with the old and the new station (the
  first one has none; nothing earlier is invented). Net Control lists the
  handovers with their time (UTC `HH:MM`, "estimated" if heard late), which
  can be corrected (a revision, undoable). A series' usual net control is
  shown as a suggestion with a button; when that station checks in (added,
  or back from "checked out") and the session has no net control yet, it
  becomes net control by itself, as an ordinary handover (undone together
  with the check-in). An existing net control is never replaced.
- **Continuous Log**: all notes of the session in recorded order, by round
  (older rounds collapsed), each with its station. They are the same notes
  as in Live Notes: edit, flag, task, move, delete work the same, and the
  station link opens the note in Live Notes (Back returns). "Select notes"
  adds checkboxes for moving several at once; "Expand all rounds" /
  "Collapse all rounds" opens or closes every round; the general line "net
  closed" (see Net Control) appears here. "PDF" writes the log as an A4
  PDF (`js/netpdf.js`, the shared writer; times in the page's time mode):
  per round, consecutive notes of one station as one block with the call
  once and the speaking time (the first note's time, or from – to when it ran
  2 minutes or more), flagged notes in bold with "Response (open / done)" and
  the reply, after-net tasks as a grey line, events in grey, operator
  comments as rows of their own marked "Comment", "Page n of N".
- **Operator comments** (issue #351): a line for the net itself, not a
  note of a station ("Relais ausgefallen", "Netz pausiert"). In the
  check-in box and the add line of Net Control, "!" as the first character
  of the callsign, or the switch "Check-in | Kommentar", makes the form a
  comment form (the shared `commententry.js`, wired by `js/commentform.js`);
  other typed input is never hidden (the switch is refused, the line under
  it says why), Backspace in an empty comment goes back, and after a save the
  form is a check-in again. In a station's new-note field a text that starts
  with "!" is saved as a comment: a status line under the field says so,
  "Save as question" is off, and the station is not put on air; a "!"
  added to a saved note changes nothing. The "!" is never stored, an empty
  comment is not saved, and unsaved comment text is a draft. A comment shows
  in the Continuous Log (and its PDF) at its time with the text mark
  "Comment" and no response or task buttons; edit, move (to another round
  only), delete, restore, undo and search work as for a note. It never
  counts as a station, a turn or a note: My Turn, mentions, the station's
  notes, the series card and the statistics leave it out, the log counts it
  apart ("2 notes · 3 comments"). The backup chip counts changed comments
  too (a backup saves them).
- **Moving notes** ("Move…" on a note, or several from the log): to another
  station and/or round. Ids, times, the recorded order and the on-air
  responses and tasks stay with the notes (their station and round follow
  the note); counters and summaries follow at once. One undo step. A
  comment moves to another round only and never gets a station.
- **Correcting an identity into a station that is already checked in**
  (an `OE0QX?` that turned out to be OE0QXB) asks first, with a preview of
  what would move: merge (notes, speaking turns, events, presence intervals
  move over; the unresolved one is soft-deleted, `mergedInto`; undoable), or
  keep both separate. Nothing is ever merged without that confirmation.
- **Station profiles**: "Save as station profile" in the details keeps the
  identity and details for later sessions (suggested at check-in). A
  session keeps its own copy; editing a profile never changes a session.
- **Station history** ("History" / "Verlauf", under the station's heading
  in Live Notes; collapsed, the heading counts earlier sessions, open
  follow-ups and possible matches): the station's earlier sessions on this
  device, newest first, across series and ad-hoc nets, each with date, net,
  the identity as recorded then (if it differs), and its notes with round
  and topic, reply and task state. Every entry opens its exact source in
  that session (drafts are saved first; `b` / Back returns with focus,
  selection and drafts).
  - The same station automatically: the same station profile, or the same
    complete base callsign (`OE1ABC` = `OE1ABC/P` = `HB9/OE1ABC`). Never
    automatic: partial callsigns (`OE1AB?`) and different callsigns; those
    are offered as "possibly the same station" (a partial call that fits,
    or the same name) with "Same station" (both participants then share a
    station profile: the current one's, else the other's, else a new one;
    the recorded snapshots are not changed) or "Not the same" (not offered
    again, `notSame` on the participant). Both are undoable.
  - **Open follow-ups** from earlier sessions (on-air replies and
    after-net tasks still open) are listed first, oldest first, with:
    "✓ done" (closed in place; that session's My Turn cycle is not
    touched), "→ after-net task" or "→ My Turn" (carry forward: a new item
    in this session, a task or a talking point, with its source in `from`
    as recorded, date, net, station, shown as "↪ from …" and opening the
    original; the original is closed with `carriedTo`; one undo step takes
    both back). Done ones can be reopened from their entry. Nothing from
    another session enters My Turn without that click; tasks and replies
    stay distinct.
  - Deleted sessions and notes are left out until restored. Nothing is
    looked up or sent; history is read from the local database.
  Code: `js/history.js` (pure), `js/historyui.js`; tests:
  `tests/netlog-history.test.mjs`, e2e "station history: …".
- **Search** (`/`): offline, this session or all sessions, in everything or
  one field (callsigns also partial, names, QTH/locator, notes, prepared
  replies, talking points, after-net tasks, round topics), limited to a
  series or to sessions without one ("Series"), and to the selected
  station if wanted ("only OE1ABC": its records in all sessions, matched
  like the station history, so a partial call linked by "Same station"
  counts; points and topics have no station). A round topic opens that
  round, expanded, in the Continuous Log. Each result names session,
  date, round and station. Enter (or a click) opens the exact match ready
  to edit (a collapsed round is expanded, the match highlighted); `b` goes
  back, also to the other session, with the unfinished input as it was.
- **Undo / Redo** (↺ ↻ at the very top of the page, or Ctrl/⌘+Z and Ctrl/⌘+Shift+Z /
  Ctrl+Y outside text fields; inside a field the browser's own text undo
  applies): every change of the session, including note edits and moves,
  merges, round and status changes, flags and completions. The buttons name
  the step. Its limits: [`netlog-saving`](../../openspec/specs/netlog-saving/spec.md).
- **Backup and restore** (Sessions & series, "Backup and data"): "Export
  everything (JSON)", or "Export" next to one session. "Import a
  backup…" checks the whole file first and imports it in one go (details in
  [`netlog-backup`](../../openspec/specs/netlog-backup/spec.md)). A started download is not proof the file was kept:
  check it arrived.
- **Net Control** lists the stations like the participant list (call, name,
  [NCS] / [me] boxes, status select, Return for skipped ones, me / NCS
  buttons, ↑ ↓); below the list an add line takes a callsign and name with
  status, "me" and "NCS" (for the net control opening the net), and
  **Close the net** ("Runde beenden") checks every station that is still in
  out (each with its own status event and time) and adds one general line
  "net closed" with the time to the log; it is one undo step.
- **Roster and presence over time** (Net Control, a collapsed card of its own,
  separate from the station list): the roster table of the roster PDF (call
  with [NCS] / [me] tags, name, status, in, out, duration, notes) and the
  presence timeline: a row per station, solid green active, hatched blue
  monitoring, hatched amber paused, hatched lilac unconfirmed, a gap while
  checked out, a magenta strip while net control, a tick per note, the start
  and end of the net on the axis. The PDF and the card are made from the
  same data (`js/rosterdata.js`). A former net control gets a grey [NCS] tag.
- **Export this session** (Net Control card):
  - *Stations (CSV)*: one row per station, the NCS first: callsign, name,
    QTH, locator, status, role (NCS, me), first check-in and last check-out
    (UTC date and time, "estimated" marked), turns and notes counted.
  - *Notes (CSV)*: one row per note or operator comment in recorded order:
    UTC date/time, round, station (empty for a comment), the text (line
    breaks kept), its response state with the prepared reply, its
    after-net task, and the kind ("note" / "comment").
  - *Check-ins (ADIF)*: ADIF 3.1.7 `.adi`, one QSO per checked-in station
    at its first check-in time: `STATION_CALLSIGN`/`OPERATOR` (my
    callsign), `FREQ`/`BAND` (and `FREQ_RX`/`BAND_RX` via a repeater: the
    offline repeater list gives its input and output; a band alone, e.g.
    "2m" for a direct SSB net, gives `BAND` without `FREQ`), `MODE`/`SUBMODE`,
    `PROP_MODE RPT`, `NAME`, `QTH`, `GRIDSQUARE(_EXT)`, `COMMENT` (net,
    NCS, "check-in time estimated") and `APP_OE1EBG_NET` /
    `APP_OE1EBG_REPEATER`. Left out: my own station, partial callsigns and
    stations without a check-in time; notes never go into ADIF. The card
    lists what is left out or missing (no mode, no frequency, no own
    callsign) before the export. The mode is set under "This session"
    (FM, SSB, AM, CW, DMR, D-STAR, C4FM, M17, FreeDV); without one, a
    repeater whose list entry has exactly one of these modes gives it
    (and the card says so).
  - *Roster and facts (PDF)*: A4 PDF: the net in one block (name, series
    with its schedule, date, start and end as times, the end with its date
    when the net crossed midnight, duration hh:mm, number of rounds and
    notes, net control, my callsign, speaking order, repeater, frequency,
    mode as used in this net, the series' sessions and description), the roster in list order with
    [NCS] / [me] tags, status, in, out and duration (first check-in to last
    check-out, hh:mm; one still in runs to the net closed, else to the last
    thing recorded for it; "-" over 24 h), notes per station, a timeline of
    presence (a row per station; solid green active, hatched blue monitoring,
    hatched amber paused, hatched lilac unconfirmed, a gap while checked out,
    a magenta strip while net control, a tick per
    note; built from the status changes), and the net control handovers.
  - *Print report…*: session, date, NCS, repeater, mode; the stations; the
    rounds with their notes by station (times UTC, "~" estimated) only
    when "with notes and replies" is ticked (unticked by default: notes are
    private until you choose to include them); only the report is printed.

  CSV cells are spreadsheet-safe (`tools/shared/js/csv.js`). The CSVs and
  the report contain notes: plaintext, like a backup. Code:
  `js/export.js` (pure), `js/exportui.js`; tests:
  `tests/netlog-export.test.mjs`, the cross-checks
  (`tests/adif-crosscheck.test.mjs`) and the e2e "export: …" test.
- **Privacy and deletion.** Removing a station ("Remove from this session"
  in its details), deleting a note (×) or a session is reversible: removed
  stations are listed in Net Control (Restore), deleted notes in the
  Continuous Log, deleted sessions in the session list; undo works too.
  Erasing is explicit and permanent, with a confirmation that says what
  goes: a removed station with everything recorded about it (its notes,
  their responses and tasks, its speaking turns and events, the revisions
  and drafts of all of these; the session's undo history is cleared, as its
  steps may hold copies), a deleted session with everything it owns, a
  station profile, or all Netlog data on the device. Erasing a session or a
  station profile also clears the undo history of every other session (and
  of the series edits) with a step that holds a copy of it, for example a
  follow-up carried forward from the erased session, or an earlier name of
  the profile (`clearUndoHolding` in `js/ops.js`). The whole history goes,
  not single steps: undo checks the stamps of the steps before a removed
  one, so a pruned history would refuse. "Erase all" also removes Netlog's
  settings on the device (own callsign, language, time display, keyboard
  shortcuts, workspace state, open series cards, expanded notes); the
  Wavelog address stays, as the Wavelog import page uses it too, and so do
  the shared callsign lists. A backup is plaintext, and erasing here never
  touches files exported before.
- **Callsign lists** ("Backup and data" → "Manage callsign lists…"): your
  own lists, a text file in the Ham2K PoLo format or a CSV (callsign, name,
  QTH), next to the Austrian list. The lists are **shared by all tools** on
  this device (Confirm, Notfunk, Netlog use the same store), which the
  dialog says first. Each list is a source of its own and stays unchanged;
  at check-in and in the callsign info line the first list in the shown
  order that has a name or QTH decides, and the notes of all lists are
  shown (PoLo markdown such as links appears as plain text); a value from
  a list other than the Austrian one is named in the info line ("aus „X“").
  A change made in another tab or tool shows when the window is looked at
  again. Reorder with
  ↑/↓, switch lists off (the Austrian one too), replace one with a new file
  (undoable), delete (reversible) or erase for good. The lists are not part
  of any backup; keep the original files. Rules:
  [`callsign-store`](../../openspec/specs/callsign-store/spec.md).
- **Station lookup links** (online only, hidden offline): QRZ.com, HamQTH,
  QRZCQ and APRS.fi for a resolved callsign (never for `OE0QX?`), and the
  address of your own Wavelog if you set one (on the Wavelog import page,
  `tools/wavelog-import/`, under the same stored key; the
  instance only, no deep link, no credentials). They open in a new tab; Netlog
  never fetches from them and never overwrites a station with what they
  show.
- **Status lines**: check-ins, status changes and net-control changes
  appear as timed lines among a station's notes and in the Continuous Log.
- **My own station.** Selecting it (click, Enter, j/k, "Next") shows My
  Turn instead of notes about myself; selecting any other station shows its
  notes again. The session's own callsign ("My callsign" when it is
  created, later in Net Control, "This session") marks that station "me"
  in the roster and the Net Control list; "+ Check me in" adds it.
- **Net Control's station list** switches each station's status (active,
  paused/away, listening, unconfirmed, checked out) like the station head.
- **Fields with completion**: the repeater fields (series, session) search
  the offline ÖVSV repeater list (`repeaters-at.json`); my callsign and
  the usual net control complete from the callsign sources above.
- **Time display**: the switch next to the clock shows UTC (the default)
  or the device's local time, named with its zone and the zone's short
  name in the interface language ("Europe/Vienna (MESZ)", English "CEST";
  "UTC+3" where a zone has no name); every time carries it, per instant, so
  a time from before the clocks changed keeps its own name. Stored is always UTC; a
  handover time is typed in the shown zone.
- **Backup chip** (header, like Notfunk's): when the last backup download
  of the session started and how many notes changed since; a click
  downloads a new one. Not proof the file arrived.
- **Second tab.** Only one tab or window edits a session; another one shows
  it read-only with "Edit here" (which takes over; the first one turns
  read-only).

## Statistics

The statistics of a series, their definitions, the marks of quality, the
screen and the PDF and CSV exports: [`netlog-statistics`](../../openspec/specs/netlog-statistics/spec.md). The numbers
are always derived and never stored, so the data model has no field for
them (`NETLOG_SCHEMA.version` stays 1). The modules are in `precache.js`
and `netlog-offline.html` like every other module.

Code: `js/stats.js` (pure numbers; the definitions are in its header),
`js/statsmodel.js` (texts and rows), `js/statsview.js` (the panel),
`js/statsexport.js` (CSV), `js/statspdfmodel.js` and `js/statspdf.js`
(PDF), `js/ncsruns.js`. Tests: `tests/netlog-stats.test.mjs`,
`tests/netlog-statsmodel.test.mjs`, `tests/netlog-statsexport.test.mjs`,
`tests/netlog-statspdf.test.mjs`, `tests/e2e/netlog-statistics.spec.mjs`
(panel, 320 px, keyboard, axe-core, exports).

## Keyboard

Navigation and editing mode, the keys, the editing commands that can be
changed and the focus model: [`netlog-keyboard`](../../openspec/specs/netlog-keyboard/spec.md). Code: `js/keys.js`
(`NAV_KEYS` is the key table that the help shows, `EDIT_COMMANDS` the
commands that can be changed); the bindings are stored in the pref
`oe1ebg-netlog-keys`.

## Languages

Languages, the switch, the terms and the time display:
[`netlog-app`](../../openspec/specs/netlog-app/spec.md). All text is in `js/lang-de.js` / `js/lang-en.js` with the
same keys (`tests/netlog-i18n.test.mjs`); the choice is the pref
`oe1ebg-netlog-lang`. The shared update/offline texts follow through
`initOffline({ strings })` and `setOfflineText()` in
`../shared/js/offline.js`.

## Data model

IndexedDB database `oe1ebg-netlog` (version 1, `js/db.js`) on the shared
`../shared/js/storage.js`. Every record has a stable `id` (`newId()`),
`created`, `updated` (`laterIso()`, strictly increasing per record) and,
where it can be deleted, `deleted` (ISO time or null: soft delete).
Records refer to each other by id only, never by callsign, text or list
position. Session-owned records carry `eventId` = the session's id (the
shared `eventId` index).

| Store | Record |
| --- | --- |
| `series` | `name`, `description`, `schedule`, `defaults { repeater, freq, mode, ncs }`, `numbering` (`sequential` / `none`) |
| `sessions` | `seriesId` or null, `number` or null, `name`, `date` (UTC), `own { call, base }`, `radio { repeater, freq, mode }` (repeater optional; picking a listed repeater fills its call and output frequency and sets the mode: its only usable mode, or with several the current one if the repeater has it, otherwise cleared with a hint naming the choices (also for none usable, e.g. TETRA); `freq` MHz or an ADIF band name such as `2m`; sessions from before v0.5 may have the frequency in `repeater`, still read; each saved on its own, merged in the transaction; `mode` a key of `NET_MODES` in `js/export.js` or empty), `suggestedNcs` (copied), `start` / `end` (times, below), `joinedLate`, `currentRoundId`, `ncsId` |
| `profiles` | reusable station identity (`call`, `name`, `qth`, `locator`, `echolink`, `member`); a session never changes through a profile edit |
| `participants` | session-specific snapshot: `call` (as typed), `base` (matching identity), `unresolved`, `profileId`, `name`, `qth`, `locator`, `rst`, `echolink`, `member`, `status`, `flags { reception }` (records from before v0.5 may also carry `speak`, `short`, `priority`; kept, no longer shown), `notSame` (optional: ids of other sessions' participants this is not, remapped on import), `presence [{ from, to }]`, `rosterOrder`, `plannedOrder`, `checkinRoundId` |
| `rounds` | `number`, `order`, `topic`, `start` |
| `contributions` | a speaking turn: `participantId`, `roundId`, `seq`, `time` |
| `notes` | one observation: `participantId`, `roundId`, `contributionId` or null, `text`, `seq`, `time`. `participantId: null` is an operator comment on the net (`model.js` `isCommentNote()`): no contribution, no items, never counted as a note |
| `items` | `kind`: `response` (a note's on-air reminder, `noteId`, prepared reply in `text`), `point` (personal talking point, no note) or `task` (after-net follow-up); `state` `open`/`done`, `active` (flagged), `order` (My Turn order), `history [{ state, at, turnId }]`, `doneTurnId`, `from` (a carried-forward copy: `{ sessionId, itemId, noteId, roundId, participantId, kind, date, label, call }`), `carriedTo` (the original: `{ sessionId, itemId }`; both remapped on import) |
| `turns` | My Turn review cycles: `started`, `ended` |
| `events` | timestamped facts: check-ins (`type: 'presence'`), status changes (`'status'`, `from`/`to`), later NCS handovers and round changes |
| `revisions` | every replaced version of a record (`store`, `recordId`, `record`, `at`) |
| `undo` | the undo history (below) |
| `drafts` | unfinished editor text: `id` = `<session>|<editor key>`, `text`, selection; keys `new:<participant>`, `note:<id>`, `item:<id>`, `point:new`, `comment:checkin` / `comment:control` (the comment forms) |
| `meta` | `lease:<session id>`: the writing tab of a session (`tab`, `at`); `backup:<session id>`: when its last backup download started (`at`); records of their own, so they never change the session or its undo history |

**Times** are `{ iso, quality }`: `exact`, `estimated`, or `unknown` (then
`iso` is null). Nothing invents precision: a session joined late has an
unknown start.

**Callsigns.** `call` keeps what was typed (upper case, suffixes like `/P`
kept); `base` is the callsign part used for matching (`OE/DL0QXA/P` →
`DL0QXA`). A call with `?` or `*` (or empty) is unresolved and marked as
such; each run of placeholders stands for one or more unknown characters
when suggesting candidates (`model.js`, `callPattern()`).

**Orders** are separate fields: roster order, planned order, the My Turn
order of items, and the actual history, `seq`: one sequence per session
for notes and contributions (the next number is one above the highest,
deleted ones included). It is the chronological tie-breaker and never
changes with an edit. Changing a display order never touches it, the
timestamps or round assignments.

**Round summary** (`roundSummary()`, `turnSummary()` in `js/model.js`):
the order of stations and notes is in [`netlog-my-turn`](../../openspec/specs/netlog-my-turn/spec.md).

Schema changes bump `NETLOG_SCHEMA.version` and extend `upgrade()`; older
stores and migration branches stay (data-preserving migrations).

## Storage, saving and recovery

Rules: [`netlog-saving`](../../openspec/specs/netlog-saving/spec.md) (IndexedDB only, one transaction per change,
the save chip, failed writes, flush and the update hook, one writing tab per
session, undo and redo), with the shared
[`local-storage-recovery`](../../openspec/specs/local-storage-recovery/spec.md) and [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md). Code:

- `js/ops.js`: `runOp()` over `store.atomic()` for every write, with the
  revisions and the undo step; `undo()` / `redo()` (at most `UNDO_MAX`
  steps per session); the lease check in the same transaction
  (`LeaseError`), of the declared session before the op and of each
  session the op wrote to before the commit.
- `js/memstore.js`: the in-memory store when there is no IndexedDB.
- `js/status.js`: the state of the save chip; `app.act()` →
  `saveState.track()`.
- `app.flush()` and the update hook `beforeReload` (`../shared/README.md`,
  "Save hook"); flushes also run on `visibilitychange` and `pagehide`.
- `js/lock.js`: the Web Lock `oe1ebg-netlog-session-<id>`, else a
  BroadcastChannel claim (`oe1ebg-netlog`); the lease record
  `lease:<session id>` in `meta`. `borrow()`: a write to a session that is
  not open here (the list, the station history) claims it for that one
  write when no live tab edits it; `app.act()` calls it after a
  `LeaseError` for that session and runs the op again.
- `js/settings.js`: the names of Netlog's settings in localStorage (through
  `../shared/js/prefs.js`) and the list that "erase all" removes after the
  records (`eraseAll()` in `js/ops.js`), all of them except the Wavelog
  address. A tab that is open drops the keyboard bindings it holds
  (BroadcastChannel message `erased`); language and time display change at
  the next start.

## Backup

`js/backup.js` (format, checks, import plan; pure) and `importBackup()` /
`readAll()` in `js/ops.js`:

```
{ format: 'oe1ebg-netlog-backup', version: 1, schema: 1, exported: <ISO UTC>,
  scope: 'all' | 'series' | 'session', seriesId?, sessionId?, stores: { series, sessions, profiles,
  participants, rounds, contributions, notes, items, events, turns,
  revisions, undo, drafts } }
```

Rules: [`netlog-backup`](../../openspec/specs/netlog-backup/spec.md) (what a backup holds, limits, the checks
before any write, copies on a clash, the backup chip). `REFS` in
`js/backup.js` lists every reference field that a copy remaps.

A series edit has no session: its undo steps and the revisions of the
series carry `eventId` `''` (`isSeriesHistory()` in `js/backup.js`, the one
place that knows this rule). The check lets a series revision through only
when it names a series of the file; every other session record needs a
session of the file. The import brings a series' revisions with it (with a
copy, onto the copy with new ids) and its undo steps only when the series
came over unchanged.

## App identity

Rules: [`offline-bundle`](../../openspec/specs/offline-bundle/spec.md). `manifest.webmanifest`: `start_url` and `scope` `./`, no `id` (the identity
is the start URL, distinct per tool and deployment prefix,
`tests/e2e/pwa-identity.spec.mjs`). Service worker `sw.js` on the shared
`../shared/js/sw-core.js`, caches `tools-netlog-<version>`; `precache.js`
and `build-info.js` are generated by `scripts/build_netlog.py`
(`just build-netlog`).

## Stable identifiers

Never rename ([`local-storage-recovery`](../../openspec/specs/local-storage-recovery/spec.md), "Names that never
change"):

| What | Name |
| --- | --- |
| IndexedDB database | `oe1ebg-netlog` |
| prefs (localStorage, `js/settings.js`) | `oe1ebg-netlog-lang`, `oe1ebg-netlog-own-call`, `oe1ebg-netlog-ui`, `oe1ebg-netlog-keys`, `oe1ebg-netlog-time`, `oe1ebg-netlog-expanded`, `oe1ebg-netlog-series-open`; `oe1ebg-netlog-wavelog` (shared with the Wavelog import page, kept by "erase all") |
| BroadcastChannel | `oe1ebg-netlog` |
| Web Locks | `oe1ebg-netlog-session-<session id>` |
| service worker | `self.OE1EBG_SW = { prefix: 'tools-netlog', precache: 'NETLOG_PRECACHE' }` |
| globals | `NETLOG_BUILD`, `NETLOG_PRECACHE`, `NETLOG_STARTED`, `NETLOG_READY` |

`NETLOG_APP` exposes the page state to the browser tests; it is not an API.

## Code

| File | What |
| --- | --- |
| `js/app.js` | page controller: loading, routing (`#/`, `#/s/<session>/<view>`), rendering, `act()` (runs an op, the chip follows the commit), read-only, flush/update hook |
| `js/model.js` | pure model: callsigns, numbering, orders, presence (node-tested) |
| `js/ops.js` | every write, one transaction each, revisions, undo/redo, lease |
| `js/db.js` | the schema |
| `js/memstore.js` | in-memory backend (no IndexedDB; node tests) |
| `js/lock.js` | one writing tab per session |
| `js/status.js` | the save chip's state |
| `js/i18n.js`, `js/lang-de.js`, `js/lang-en.js` | languages |
| `js/keys.js` | keyboard model, editing commands |
| `js/keyed.js` | keyed list rendering that patches rows in place (focus, caret and scroll survive re-renders); the row parts every view shares: `rowButton()`, `linkButton()`, `pill()`, `emptyRow()` |
| `js/roster.js` | sidebar roster, check-in, station head and details |
| `js/control.js` | Net Control |
| `js/sessions.js` | sessions & series |
| `js/help.js` | help dialog |
| `js/notes.js` | Live Notes: round sections, note rows, the composer ("!" comments) |
| `js/commentform.js` | operator comments from the check-in box and the add line (shared `commententry.js`) |
| `js/drafts.js` | drafts of every editor: debounced writes, restore, commit chain |
| `js/myturn.js` | My Turn |
| `js/nav.js` | return navigation (origin stack, focus restore) |
| `js/clog.js` | Continuous Log |
| `js/backup.js` | backup format, checks, import plan (pure, node-tested) |
| `js/dataui.js` | backup and data: export, import, profiles, erasure |
| `js/links.js` | station lookup links (the only module with external URLs) |
| `js/clock.js` | time display mode (UTC/local), formatting with the zone |
| `js/fieldsearch.js` | repeater and callsign completion for single fields |
| `js/speak.js` | running the round: on air, next, "Next", the next round |
| `js/search.js` | offline search (pure, node-tested) |
| `js/searchui.js` | the search dialog and opening a result |
| `js/ncsruns.js` | who held net control when (pure; roster PDF and statistics) |
| `js/stats.js` | series statistics: pure numbers and their definitions |
| `js/statsmodel.js` | statistics as texts and rows (≈ ≥ – marks) |
| `js/statsview.js` | the statistics panel of a series card and its export buttons |
| `js/statsexport.js` | statistics CSV (21 columns) |
| `js/statspdfmodel.js`, `js/statspdf.js` | statistics PDF: content model, layout |

Plain ES modules following the bundler rules of `scripts/single_file.py`
(named imports, no `as`, no default exports, unique top-level names):
`scripts/build_netlog.py` concatenates them into `netlog-offline.html`.
`model.js`'s `callBase()` (partial callsigns with `?`) differs from the
shared `callbook.js` `baseCall()` on purpose; the names must stay apart.

## Tests

- `tests/netlog-model.test.mjs`, `tests/netlog-ops.test.mjs`,
  `tests/netlog-i18n.test.mjs`, `tests/netlog-offline.test.mjs` (`just test`).
- `tests/e2e/netlog.spec.mjs`: languages, a session joined mid-net with a
  partial callsign resolved later and a series assigned afterwards,
  keyboard-only check-in and roster, the read-only second tab, the note
  editor (Enter, Shift+Enter, empty and IME Enter, order through
  corrections, switches, collapse and reload), drafts, My Turn (queue
  contents and order, summary rounds, the first round,
  source navigation and Back, completion through a reload, End Turn), net
  control handovers with time correction and undo/redo, presence and
  reorders that keep the speaking history, the Continuous Log with a bulk
  move and undo, @CALLSIGN mentions (link, keyboard, the turn's emphasis
  and references, axe-core in both themes and forced colours), search across sessions and back, the merge with preview
  and undo.
- `tests/netlog-search.test.mjs`: the search.
- `tests/netlog-backup.test.mjs`: lossless round trip (relationships,
  history, response state and order, the open turn, drafts), copies with
  remapped references on clashes, rejected files, size limits (below and
  above, multi-byte text), a failing import changes nothing, the history of
  series edits in a full backup, erasure.
- `tests/netlog-stats.test.mjs`, `tests/netlog-statsmodel.test.mjs`,
  `tests/netlog-statsexport.test.mjs`, `tests/netlog-statspdf.test.mjs`:
  the statistics (definitions, identity, quality marks, CSV, PDF).
  `tests/e2e/netlog-statistics.spec.mjs`: the panel, exports, keyboard,
  320 px, axe-core.
- `tests/netlog-links.test.mjs`: lookup links and how a Wavelog address is read.
- In `tests/e2e/netlog.spec.mjs` also: backup export, erase all, import,
  re-import and bad files; a failed save (storage full) that keeps the text
  and never says "saved"; no IndexedDB (memory mode with export); a
  database of a newer version left alone; offline after the install
  (reload, notes, search, My Turn, net control, backup); removal, restore
  and erasure of a station; lookup links only for resolved callsigns.

- All examples and fixtures use synthetic callsigns (`OE0QX…`) and
  fictitious names.

The tests that cover each rule are named in the `Tests:` line of its
requirement in the specs above; they replace the table of the release gates
of issue #68.
