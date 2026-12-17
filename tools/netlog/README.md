# Netlog: notes for amateur radio nets

A standalone browser app for nets on a repeater or frequency. A participant
takes selective notes about the other stations and prepares what to say when
it is their turn; the net control station (NCS) keeps check-ins, speaking
order, rounds and handovers straight. Offline-first after the first load,
keyboard-first, single user, German and English.

The specification and acceptance criteria are issue
[#68](https://github.com/oe1ebg/tools/issues/68); a UI mockup is attached
there (a guide, not a contract). The MVP is delivered in four stacked pull
requests:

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
  in the list); its identity, notes and history stay.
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
  the reply, after-net tasks as a grey line, events in grey, "Page n of N".
- **Moving notes** ("Move…" on a note, or several from the log): to another
  station and/or round. Ids, times, the recorded order and the on-air
  responses and tasks stay with the notes (their station and round follow
  the note); counters and summaries follow at once. One undo step.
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
  the step. See "Undo" below for its limits.
- **Backup and restore** (Sessions & series, "Backup and data"): "Export
  everything (JSON)", or "Export" next to one session. "Import a
  backup…" checks the whole file first and imports it in one go (details in
  "Backup" below). A started download is not proof the file was kept:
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
  - *Notes (CSV)*: one row per note in recorded order: UTC date/time,
    round, station, the text (line breaks kept), its response state with
    the prepared reply, and its after-net task.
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
  station profile, or all Netlog data on the device. A backup is plaintext,
  and erasing here never touches files exported before.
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

The **"Statistik" / "Statistics"** button on a series card (Sessions &
series; `aria-expanded`, the card keeps focus) opens the statistics of that
series below the card. They are calculated when the card is opened, from
the records on this device (never at startup), and again when the data
changes while it is open; nothing is sent anywhere. Series only: ad-hoc
sessions have no series card, so no statistics. A date-range filter, a
manual merge of stations and a statistics view across series are not part
of it. The data model is unchanged (no schema change, no new store or
field; `NETLOG_SCHEMA.version` stays 1): the numbers are always derived,
never stored, and live records only (soft-deleted sessions, participants,
rounds, contributions, notes and events are ignored).

- **Per session** (`sessionStatistics()` in `js/stats.js`):
  - *Attended*: a participant with a resolved callsign who has a presence
    interval, a check-in event or a status event. Someone merely on the
    roster does not count.
  - *Time present*: the sum of the presence intervals. An interval still
    open runs to the end of the session. An interval whose start or end
    is unknown cannot be measured: it is not in the sum and counted as
    left out. Someone who attended but has no interval at all has an
    unknown time present.
  - *Check-in offset*: the first check-in (else the start of the first
    interval) minus the session start. Unknown when the session start is
    unknown (a session joined late) or when the result would be negative.
  - *Session length*: start to end. The end is the session's end, else the
    time of the last "net closed" event, else unknown.
  - *Rounds*: a round lasts until the next round starts; the last one until
    the session end. Each round also counts its turns (contributions) and
    notes.
  - *Net control (NCS)*: a station that held net control at any time (or is
    the session's current NCS); *NCS time* is the sum of its runs. The
    **rotation** lists the runs in time order with period (the page's
    time mode and zone) and duration, also for stations with an
    incomplete callsign. The runs are the ones of the roster PDF
    (`js/ncsruns.js`): before the first handover the holder is the station
    it was taken from; handovers are clamped to the session; a handover
    without a time is ignored.
  - *Turns* and *notes*: live contributions and notes of the station;
    *totals* per session.
  - *Speaking time* is an **estimate and an upper bound**, not a
    measurement: a turn counts from its own time until the next turn in the
    same round starts, the last turn of a round until the next round
    starts. Pauses between turns are therefore included. A turn counts
    only when both times are exact; the others (also the last turn of the
    last round, which has no bounding time, and any turn bounded by an
    estimated time) are left out and counted. No turns: 0, still marked
    as an estimate. Turns without any measurable time: unknown.
  - Participants whose callsign is incomplete (`?`, `*`, empty) are not
    counted as stations; they are counted as *excluded* (the page and the
    PDF say how many, the CSV does not contain them).
- **Per series** (`seriesStatistics()`): the sessions oldest first (date,
  number, creation time), and per station over all sessions:
  - *Identity across sessions.* Participants are joined greedily in
    chronological order into one station when they share a station profile
    or the same base callsign (`OE/DL0QXA/P` and `DL0QXA` are one).
    They are never joined when one is marked "not the same" (`notSame`)
    against the other, or when both took part in the same session (a
    callsign reused by two people). Unresolved callsigns are never joined
    and never counted as stations. The displayed callsign is the one of
    the latest attended session, the name the latest given.
  - *Leaderboard* ("Stammgäste" / "Regulars"): rank, station, sessions
    attended as "n/total (percent)", time present (sum), speaking time
    (sum, estimate), times net control, last seen (ISO date of the latest
    attended session). Order: sessions attended (more first), then time
    present (longer first, unknown last), then callsign.
  - *Attendance matrix*: stations by sessions; a cell shows "✓" with the
    time present when the station attended, "–" when not, "NCS" when it
    held net control in that session.
  - *Sessions table*: date, number and name, start to end (time mode and
    zone) and length, the rounds with their durations, stations present,
    net control.
- **Quality of every duration** (`exact | estimated | unknown`): nothing is
  invented. *exact* is built from exact times only; "≈" marks *estimated*
  (built from an estimated time, or the speaking time, which is always one);
  "≥" ("at least") marks a sum in which items could not be measured (the
  number follows as "(+n ohne Zeit)" / "(+n without time)"): the true
  value is that or more. An unknown value is "–" and never 0; its left-out
  count, where there is one, is shown. Hours are not limited, minutes
  are floored.
- **Screen**: summary line (sessions counted, stations, sessions without
  known times, excluded participants), the estimate note, then the blocks
  above. Tables sit in scrolling regions of their own that take focus, so the
  page itself does not scroll sideways at 320 px. A series without sessions
  says so; one without stations with a callsign says that.
- **Exports** (group "Exportieren" / "Export" in the panel with the buttons
  "Statistik (PDF)" and "Statistik (CSV)" / "Statistics (PDF)" and
  "Statistics (CSV)"; disabled with the reason beside them for a series
  without sessions or while it is calculating). Each is one download of what is on screen, named
  `<date UTC>_<series>_statistik.pdf|csv` (`statistics` in English). An
  export is not a backup: it is no restore source, and no backup time is
  recorded.
  - *PDF*, A4: one date stamp top right of every page ("Erstellt" /
    "Generated", ISO date, 24 h time, UTC), the series name, the estimate
    note, the summary (also the sessions without a known start or end and
    the number of presence intervals and turns left out), then the
    leaderboard, the attendance matrix (in blocks of sessions that fit
    the width), the sessions and the net control rotation. Tables continue
    on further pages with their head repeated. The marks are ASCII ("~",
    ">=", "+") because the PDF font is WinAnsi. Callsigns and names only,
    no notes.
  - *CSV*: ';' separated, quoted cells, BOM, CR LF, spreadsheet-safe like
    the other Netlog CSVs, titles and the words yes/no and
    exact/estimated/unknown in the interface language. One row per
    station and session (sessions oldest first, stations in roster
    order), also for a station that did not attend (`attended` = no);
    stations with an incomplete callsign are not in it. 21 columns in
    this order: series; session date (ISO); session number; session
    start (UTC, ISO 8601 with Z); callsign; name; attended; time present
    (hh:mm:ss); time present quality; presence intervals without time;
    check-in (UTC, ISO 8601 with Z); check-in offset to the session start
    (hh:mm:ss); its quality; net control (yes/no); net control time
    (hh:mm:ss); its quality; turns; notes; speaking time ESTIMATE, an
    upper bound (hh:mm:ss); its quality; turns without time. Durations
    are hh:mm:ss. **An unknown value is an empty cell, never 0**; the
    quality cell says `unknown` then. A "without time" column is
    empty only when the value is unknown and nothing was left out; else it
    holds the count (0 or more).
- **Help.** The help dialog (`?`) has a short section "Statistik einer
  Serie" / "Statistics of a series" (`help.stats*` in both language files)
  that says the same in brief.
- **Bundle.** The modules are plain ES modules in `tools/netlog/js/`: they
  are in `precache.js` (offline after the install) and in
  `netlog-offline.html`. The panel makes no network request.

Code: `js/stats.js` (pure numbers; the definitions are in its header),
`js/statsmodel.js` (texts and rows), `js/statsview.js` (the panel),
`js/statsexport.js` (CSV), `js/statspdfmodel.js` and `js/statspdf.js`
(PDF), `js/ncsruns.js`. Tests: `tests/netlog-stats.test.mjs`,
`tests/netlog-statsmodel.test.mjs`, `tests/netlog-statsexport.test.mjs`,
`tests/netlog-statspdf.test.mjs`, `tests/e2e/netlog-statistics.spec.mjs`
(panel, 320 px, keyboard, axe-core, exports).

## Keyboard

Navigation mode (focus outside text fields) takes single keys without
modifiers; they never fire while typing, during an IME composition or with
Ctrl/⌘/Alt. Tab, Shift+Tab and the buttons can do everything as well. The
mode is shown in the header ("Navigation" / "Editing").

| Key | Action |
| --- | --- |
| `j` / `k`, ↓ / ↑ | next / previous station; in the notes and in My Turn: next / previous item (past the last one: the first again) |
| `Enter` | open the focused station, edit the focused note, open the source of a My Turn item |
| `i` | into the note field of the selected station (vim "insert") |
| `n` | new note for the selected station (opens it and enters the field) |
| `a` / `p` / `l` | selected station: active / pause / monitoring (`p`, `l` again = active) |
| `r` | flag / unflag the focused note for an on-air response |
| `m` | My Turn |
| `.` / `,` | one station forward / back in the list (skipping stations that are paused, monitoring or out); `.` on the station on air hands over (like the ▶ button) |
| Ctrl/⌘+`Enter` | hand over to the next station (the Next button), also on My Turn: end the turn and hand over |
| `x` | My Turn: complete / reopen the focused item |
| `b` | back to where you came from |
| `/` | search |
| `?` | help |
| `Esc` | close a popup first; in a field: leave editing, the text stays |

Outside text fields Ctrl/⌘+Z undoes and Ctrl/⌘+Shift+Z (Ctrl+Y) redoes
(the header buttons do the same). While typing: Enter saves a note or reply
and goes on, Shift+Enter is a line break, Ctrl/⌘+Enter saves and moves on,
Ctrl/⌘+Shift+Enter saves a question; in a saved note Ctrl+Shift+Enter
(configurable) flags it. Editing-mode commands are configurable in the
help dialog (`js/keys.js`, pref `oe1ebg-netlog-keys`); a binding needs Ctrl
or ⌘, and Option/Alt combinations (they type characters on macOS), function
keys and the browser's own Ctrl/⌘ shortcuts are refused.

Row focus model: each roster row is one button, the station's navigation
surface (click or Enter opens it, `aria-current` marks the selected one,
only it is in the Tab order); `j`/`k` move between rows (and select, while
a pointer selects on its click). A note row, a My Turn item and a summary
note are `li` rows with `tabindex="-1"` that `j`/`k` focus; their text
fields, checkboxes and buttons act on their own and never navigate.

## Languages

German and English, everything in `js/lang-de.js` / `js/lang-en.js` (same
keys, `tests/netlog-i18n.test.mjs`). First use: German when the browser's
first language is German, otherwise English; the header switch changes it
at once (pref `oe1ebg-netlog-lang`) and keeps all input, focus and data. The
shared update/offline texts follow (`initOffline({ strings })`,
`setOfflineText()` in `../shared/js/offline.js`). Users' text (notes,
callsigns, names) is never translated. Shortcuts are the same in both.
Dates are ISO `YYYY-MM-DD`, times 24-hour `HH:MM` in UTC, labelled.

Terms: Live Notes / Live-Notizen, My Turn / Ich bin dran, Open Responses /
Offene Antworten, Round Notes / Rundennotizen, Net Control / Rundenleitung,
session / Sitzung (one net on one day), series / Serie, round / Runde.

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
| `notes` | one observation: `participantId`, `roundId`, `contributionId` or null, `text`, `seq`, `time` |
| `items` | `kind`: `response` (a note's on-air reminder, `noteId`, prepared reply in `text`), `point` (personal talking point, no note) or `task` (after-net follow-up); `state` `open`/`done`, `active` (flagged), `order` (My Turn order), `history [{ state, at, turnId }]`, `doneTurnId`, `from` (a carried-forward copy: `{ sessionId, itemId, noteId, roundId, participantId, kind, date, label, call }`), `carriedTo` (the original: `{ sessionId, itemId }`; both remapped on import) |
| `turns` | My Turn review cycles: `started`, `ended` |
| `events` | timestamped facts: check-ins (`type: 'presence'`), status changes (`'status'`, `from`/`to`), later NCS handovers and round changes |
| `revisions` | every replaced version of a record (`store`, `recordId`, `record`, `at`) |
| `undo` | the undo history (below) |
| `drafts` | unfinished editor text: `id` = `<session>|<editor key>`, `text`, selection |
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

**Round summary** (`roundSummary()`): stations in the order of their first
contribution in the round (a station without one at its first note's
position), each once; notes by their contribution's position, then `seq`.

Schema changes bump `NETLOG_SCHEMA.version` and extend `upgrade()`; older
stores and migration branches stay (data-preserving migrations).

## Storage, saving and recovery

- **IndexedDB only.** Without it (private mode, blocked storage) Netlog runs
  on an in-memory store (`js/memstore.js`), says in the banner and the save
  chip that nothing is stored, and the update banner names what an update
  would lose. There is no localStorage fallback: without Web Locks it could
  not keep two writing tabs apart.
- **Every change is one transaction** (`js/ops.js`, `runOp()` over
  `store.atomic()`): read, change, revisions of the replaced versions and
  the undo step commit together or not at all. A failed write (quota, a
  blocked or closed database) changes nothing; the input stays where it was
  typed and the banner says so (quota: what to do).
- **The save chip** (`js/status.js`): "saving…", "saved HH:MM:SS UTC" only
  after the commit, "NOT SAVED" after a failure, "draft kept" / "DRAFT NOT
  KEPT" for unfinished text, "read-only", "NOT STORED (memory only)". A
  change is announced to screen readers only where it matters, not on every
  autosave.
- **Before leaving or updating**, pending input is committed
  (`app.flush()`: station details typed but not yet saved are kept per
  station until they are). The update hook resolves `true` only when
  nothing typed is at risk; otherwise the shared update banner holds the
  update back ([`offline-bundle`](../../openspec/specs/offline-bundle/spec.md); the hook: `../shared/README.md`,
  "Save hook"). Flushes also run on
  `visibilitychange` (hidden) and `pagehide`, not only on unload.
- **One writing tab per session.** With Web Locks the tab that opens a
  session holds `oe1ebg-netlog-session-<id>`; others are read-only until
  "Edit here" (steal). Without Web Locks a BroadcastChannel claim
  (`oe1ebg-netlog`) does the same between tabs that can hear each other.
  In both cases the writing tab stores its id in the lease record
  (`meta`, `lease:<session id>`), and every
  write of the session checks it in the same transaction: a tab that
  missed the handover gets a `LeaseError` and turns read-only instead of
  overwriting (`js/lock.js`).
- **Undo** (`undo()` in `js/ops.js`): each step stores the before-images of
  the records it changed and their new `updated` stamps. Undo restores them
  only when every one is still as the step left it, otherwise it refuses
  and changes nothing; redo works the same way back. Restoring writes new
  versions (with revisions), so the undone state stays in the history; a
  record the step created is soft-deleted. A new change ends the redo
  history. The history is stored per session (at most 200 steps,
  `UNDO_MAX`), so it survives reloads; series edits have their own
  history. Drafts, the lease and the creation of a session are not undo
  steps. Boundaries: the history belongs to the session (series edits to
  the series list), survives reloads and is shared by whichever tab writes
  the session; a step that touched a record changed since (in another
  way) is refused with a message; text being typed is not a step until it
  is saved (the field's own undo applies until then); a later permanent
  erasure of a station clears the session's history, the erasure of a
  session or of everything removes it.

## Backup

`js/backup.js` (format, checks, import plan; pure) and `importBackup()` /
`readAll()` in `js/ops.js`:

```
{ format: 'oe1ebg-netlog-backup', version: 1, schema: 1, exported: <ISO UTC>,
  scope: 'all' | 'series' | 'session', seriesId?, sessionId?, stores: { series, sessions, profiles,
  participants, rounds, contributions, notes, items, events, turns,
  revisions, undo, drafts } }
```

- Everything, one series with all its sessions, or one session; a series
  or session backup carries its series and the profiles its stations
  link to. Deleted (soft-deleted) records are included; the leases (`meta`)
  are not. Read in one transaction: the committed state.
- **Limits**: 50 MB (UTF-8 bytes of the JSON) and 200,000 records. Beyond
  them the export is refused before any download, with the advice to export
  single sessions; an import beyond them is refused before parsing (size)
  or before writing (records). Within them a backup restores in one
  transaction in every supported browser.
- **Checked before any write**: format and version, a schema not newer
  than this Netlog's, known stores, ids (one per store, plain characters),
  every session-owned record belonging to a session of the file, every
  reference (series, rounds, participants, profiles, contributions, notes)
  pointing inside the file. Anything else rejects the whole file with a
  message and no change.
- **Applied in one transaction, nothing stored is ever overwritten**: a
  session not stored yet is imported as it is; the same session in the
  same state is skipped (records missing here are added); a session whose
  id exists with any difference is imported as a **copy** ("(import)") with
  new ids for it and everything it owns, every internal reference remapped
  (notes, items, contributions, events, revisions, drafts, the current
  round, the NCS); its undo history is not copied (it describes the old
  ids' states). Series and profiles: new imported, identical skipped,
  different ones copied with a new id (the imported sessions point to the
  copy). The report says how many sessions, copies, series, profiles.
- Confirm and Notfunk backups are other formats and are refused.

## App identity

`manifest.webmanifest`: `start_url` and `scope` `./`, no `id` (the identity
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
| prefs (localStorage) | `oe1ebg-netlog-lang`, `oe1ebg-netlog-own-call`, `oe1ebg-netlog-ui`, `oe1ebg-netlog-keys`, `oe1ebg-netlog-time`, `oe1ebg-netlog-expanded`, `oe1ebg-netlog-wavelog` |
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
| `js/notes.js` | Live Notes: round sections, note rows, the composer |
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
  contents and order, summary rounds, the first round, an empty round,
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
  above, multi-byte text), a failing import changes nothing, erasure.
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

### Acceptance gates (issue #68) and where they are checked

| Gate | Checks |
| --- | --- |
| Ad-hoc session mid-round, partial identity resolved later, series assigned later | e2e "ad-hoc session mid-net…", "a partial callsign resolved…", ops tests |
| Keyboard only: roster, status, NCS, notes, flags, My Turn, completion, back to editing; typing never runs commands | e2e "keyboard only…", "notes: Enter saves…", "net control: keyboard handover…", "My Turn: Enter opens the source…" |
| Notes adjacent and stable through autosave, switches, collapse, reload, correction; IME Enter | e2e "notes: Enter saves…" |
| Round 4 queue: round 1 response, points; no tasks, no other sessions; the summary leaves the queue as it is | e2e "My Turn: round 1 response above…", model tests |
| Summary: current and previous round together (changed after the MVP at the user's request: no switching), grouped by station, round tags, no duplicated replies, no previous in the first | same e2e test, `turnSummary()` / `roundSummary()` tests |
| Station navigation from every view and Back | e2e My Turn, Continuous Log, search tests |
| Complete/undo/reopen consistent; the cycle survives reloads; End Turn | e2e "My Turn: … x completes, End Turn clears", ops tests |
| Late check-in, pause, checkout, reentry, handover keep history; no rounds from reorders | e2e "presence…", "net control…" |
| Single/bulk move and round correction keep timestamps, ids, links; undo | e2e "Continuous Log…", ops tests |
| Offline search across history and collapsed rounds; Enter focuses the match; Back restores | e2e "search: …" |
| Reload recovery, failed writes, second tab, upgrade failures | e2e drafts, "a failed save…", "a second tab…", "a database of a newer version…" |
| JSON round trip, collision copies, invalid/oversized imports, export limits | `tests/netlog-backup.test.mjs`, e2e "backup: …" |
| Offline after install; not "ready" when incomplete; pending saves block updates | e2e "offline after the install…", `offline-update.spec.mjs` (netlog) |
| Both languages, identical shortcuts, ISO dates/times; narrow layouts | `tests/netlog-i18n.test.mjs`, e2e language test, every test in the phone projects |
| No console/page/CSP errors or foreign requests; other tools unaffected | the shared e2e fixture in every test; the full suite for all tools | Also in the
  shared specs: `offline-update.spec.mjs` (a failed save holds the update
  back), `pwa-identity.spec.mjs`, `header.spec.mjs`, `deploy.spec.mjs`.
- All examples and fixtures use synthetic callsigns (`OE0QX…`) and
  fictitious names.
