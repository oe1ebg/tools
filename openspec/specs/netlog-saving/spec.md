# netlog-saving Specification

## Purpose

This capability covers how Netlog stores what the operator enters during a live net, and what Netlog says about it. The operator types notes with one hand on the microphone and has no time to check a result. So "saved" must be true, and a failed save must lose nothing. Two tabs must not overwrite each other, and an error must be easy to undo.

Scope: Netlog. The names of the database, the lock and the channel are in [local-storage-recovery](../local-storage-recovery/spec.md). The text when IndexedDB does not work and the wait for a newer database are in the same spec. The update banner is in [offline-bundle](../offline-bundle/spec.md). The keys for undo and redo are in [netlog-keyboard](../netlog-keyboard/spec.md), the drafts of the editors in [netlog-notes](../netlog-notes/spec.md), the permanent erasure in [netlog-stations](../netlog-stations/spec.md), the backup in [netlog-backup](../netlog-backup/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Records only in IndexedDB

Netlog SHALL store its records only in IndexedDB, never in localStorage. When IndexedDB does not work, Netlog SHALL keep the data in memory, SHALL say so as [local-storage-recovery](../local-storage-recovery/spec.md) requires, and SHALL offer "Alles sichern (JSON)" ("Back up all (JSON)") in the banner. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("without IndexedDB: works in memory…", "a database of a newer version is left alone…").

#### Scenario: Private window without IndexedDB

- **WHEN** the operator opens Netlog where IndexedDB does not work and writes a note
- **THEN** the save chip says "NOT STORED (memory only)", and the button in the banner downloads a backup that has the note

### Requirement: One change is one transaction

Each change SHALL be one transaction: the records it reads and changes, the revisions of the replaced versions and its undo step. Netlog SHALL write all of them or none. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("a failing write changes nothing and rejects with the original error").

#### Scenario: The event of a check-in cannot be written

- **WHEN** the operator checks in OE0QXB and the storage refuses the check-in event
- **THEN** there is no participant OE0QXB, no event and no undo step

### Requirement: Replaced versions are kept

When a change replaces a series, session, profile, participant, round, contribution, note, item or event, Netlog SHALL keep the replaced version as a revision. Each new `updated` time of a record SHALL be later than its last one, also when the clock of the device goes back. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("check-in with a partial callsign, corrected later: same id, history kept"). The `updated` time with a clock that goes back: no test.

#### Scenario: A callsign is corrected

- **WHEN** the operator corrects `OE0QX?` to OE0QXB
- **THEN** the participant keeps its id, and a revision holds the version with `OE0QX?`

### Requirement: A failed save changes nothing and keeps the input

When a write fails, Netlog SHALL change nothing and SHALL keep the input in the field where it was typed. Netlog SHALL show a banner that says so. When the storage is full, the banner SHALL say what to do. The operator SHALL be able to save again. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("a failed save keeps the text, never says saved, and saving again works").

#### Scenario: The storage is full

- **WHEN** the operator presses Enter in a note and the browser storage is full
- **THEN** the chip says "NICHT GESPEICHERT" ("NOT SAVED"), the text stays in the field, no note is added, and the banner says "Speichern fehlgeschlagen: der Browser-Speicher ist voll (…). Nichts wurde geändert, die Eingabe bleibt hier. Bitte Platz schaffen (alte Sitzungen oder andere Websitedaten löschen) und erneut versuchen."

#### Scenario: Save again

- **WHEN** the storage works again and the operator presses Enter in the same field
- **THEN** the note is saved, and the chip says "saved" with the time

### Requirement: The save chip

The save chip in the header SHALL show the state of the saves with the texts of the scenario. It SHALL say "gespeichert" ("saved") only after the transaction is complete. The time SHALL be `HH:MM:SS` with the zone of the time display. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("a failed save keeps the text…", "drafts: unfinished text comes back…", "without IndexedDB: works in memory…"). "speichert…" ("saving…") and "nur Ansicht" ("read-only"): no test.

#### Scenario: Texts

- **WHEN** the save state changes
- **THEN** the chip shows:

| State | German | English |
| --- | --- | --- |
| nothing saved yet | noch nichts zu speichern | nothing to save yet |
| a write runs | speichert… | saving… |
| written | gespeichert 19:42:07 UTC | saved 19:42:07 UTC |
| a write failed | NICHT GESPEICHERT | NOT SAVED |
| a draft is stored | Entwurf gesichert 19:42:07 UTC | draft kept 19:42:07 UTC |
| a draft cannot be stored | ENTWURF NICHT GESICHERT | DRAFT NOT KEPT |
| another tab edits | nur Ansicht | read-only |
| no IndexedDB | NICHT GESPEICHERT (nur im Arbeitsspeicher) | NOT STORED (memory only) |

### Requirement: The chip shows the most important state

When more than one state applies, the save chip SHALL show the first state of this order. The order is: not stored (memory only), not saved, draft not kept, read-only, saving, draft kept, saved. A failed save SHALL stay on the chip until a later save is complete. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("a database of a newer version is left alone…": memory only before all others). The other orders: no test.

#### Scenario: A failure is not hidden by a draft

- **WHEN** a note could not be saved and the operator then types a draft that is stored
- **THEN** the chip still says "NOT SAVED"

### Requirement: Announcements for screen readers

Netlog SHALL announce the result of undo and redo, a change that a read-only tab refuses, and that this tab edits again. Each announcement SHALL be in a polite live region, without a move of the focus. A failed save SHALL be in a banner with the role `alert`. The save chip SHALL be a polite status region. (WCAG 2.2 SC 4.1.3; issue #68.)

Tests: no test.

#### Scenario: Undo with a screen reader

- **WHEN** the operator undoes a new note
- **THEN** the screen reader says "Rückgängig gemacht: neue Notiz" ("Undone: new note"), and the focus stays where it was

### Requirement: Pending input is saved before the page changes

Netlog SHALL save pending input before it opens another session or view, before a backup, before undo or redo, and before an update. Netlog SHALL also save pending input when the page becomes hidden and on `pagehide`. Station details typed but not saved yet SHALL stay in this window for each station until they are saved. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("drafts: unfinished text comes back after a station switch and a reload"). The hidden page and `pagehide`: no test.

#### Scenario: The phone locks during a net

- **WHEN** the operator types a note and the screen of the phone goes off
- **THEN** the draft is written before the page is hidden

### Requirement: An update waits for typed input

Before an update reloads the page, Netlog SHALL save all pending input. Netlog SHALL let the update go on only when all of it is saved and no save failed. Else the update banner of [offline-bundle](../offline-bundle/spec.md) SHALL hold it back. In memory mode it SHALL say that all input is lost and offer the backup. (Issue #68.)

Tests: `tests/e2e/offline-update.spec.mjs` (netlog: "a failed draft save holds…", "an update from another tab…"). Memory mode: no test.

#### Scenario: Station details are not saved

- **WHEN** the operator types a QTH, the storage fails, and the operator presses "Jetzt verwenden" ("Use it now")
- **THEN** the page does not reload, and the QTH stays in its field

### Requirement: One tab edits a session

Only one tab or window SHALL edit a session. With Web Locks the tab that opens the session SHALL hold the lock `oe1ebg-netlog-session-<id>`. Another tab with the same session SHALL be read-only with the banner of the scenario and "Hier bearbeiten" ("Edit here"). "Edit here" SHALL take over, and the first tab SHALL become read-only. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("a second tab is read-only until "Edit here"").

#### Scenario: The session opens in a second tab

- **WHEN** the operator opens a session that another tab edits
- **THEN** the banner says "Diese Sitzung wird in einem anderen Tab oder Fenster bearbeitet. Hier nur Ansicht, damit nichts überschrieben wird." ("This session is open for editing in another tab or window. Here it is read-only, so nothing gets overwritten."), and the check-in field is disabled

#### Scenario: Edit here

- **WHEN** the operator presses "Edit here" in the second tab
- **THEN** the second tab edits, and the first tab says "Ein anderer Tab hat die Bearbeitung dieser Sitzung übernommen. Hier jetzt nur Ansicht." ("Another tab took over editing this session. Here it is read-only now.")

### Requirement: Without Web Locks the tabs ask each other

Without Web Locks, a tab that opens a session SHALL ask the other tabs through the channel `oe1ebg-netlog`. When a tab that edits the session answers within 0.3 s, the new tab SHALL be read-only. "Edit here" SHALL tell the other tab to stop. Only the lease protects tabs that cannot hear each other. (Issue #68.)

Tests: no test.

#### Scenario: Plain http address

- **WHEN** Netlog runs at a plain `http://` address and the operator opens the same session in a second tab
- **THEN** the second tab is read-only

### Requirement: Each write of a session checks the lease

The editing tab SHALL store its id in the lease record of the session. Each write that changes records of a session, from any view, SHALL check its lease in the same transaction. When another tab holds it, the write SHALL change nothing. For the open session, the tab SHALL become read-only and keep the input. (Issues #68, #316.)

Tests: `tests/netlog-ops.test.mjs` ("a tab without the lease…", "lease: … refused…"); `tests/e2e/netlog.spec.mjs` ("the list cannot change…"). Read-only banner: no test.

#### Scenario: A tab missed the handover

- **WHEN** a tab that lost the session saves a note
- **THEN** nothing is written, and the banner says "Nicht gespeichert: ein anderer Tab bearbeitet diese Sitzung. Dieser Tab ist jetzt nur Ansicht, und die Eingabe bleibt im Feld. Mit „Hier bearbeiten“ geht es in diesem Tab weiter."

#### Scenario: Changes from the list of sessions

- **WHEN** tab A edits a session
- **AND** the operator deletes, restores, moves into a series or erases that session from the list of sessions in tab B
- **THEN** the session does not change, and the series field of its row shows the stored series again

#### Scenario: Close a follow-up of an earlier session that another tab edits

- **WHEN** tab A edits an earlier session
- **AND** the operator works from the station history in tab B
- **AND** the operator closes or carries forward an open follow-up of that session, or links a station of it
- **THEN** no record of either session changes

### Requirement: A read-only tab follows and changes nothing

A read-only tab SHALL refuse each change of the session and SHALL announce "Nur Ansicht: diese Sitzung wird in einem anderen Tab bearbeitet." ("Read-only: this session is being edited in another tab."). It SHALL show the changes of the editing tab when that tab saves. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("a second tab is read-only until "Edit here""). Showing the other tab's changes: no test.

#### Scenario: A change in the editing tab

- **WHEN** the editing tab saves a note
- **THEN** the read-only tab shows the note

### Requirement: Undo and redo of a change

↺ and ↻ at the top SHALL undo and redo each change of the open session. The name of each button SHALL say the step, for example "Rückgängig: neue Notiz" ("Undo: new note"). Pending input SHALL be saved first. A step SHALL write the old versions back as new versions. A record that the step created SHALL become deleted (soft). (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("undo and redo restore…"); `tests/e2e/netlog.spec.mjs` ("keyboard: Ctrl+Z undoes…"). Button names: no test.

#### Scenario: Undo a check-in

- **WHEN** the operator checks in OE0QXB and presses ↺
- **THEN** OE0QXB is deleted (soft) and not erased, and ↻ brings it back

### Requirement: Undo refuses when a record changed since

Each step SHALL store the `updated` time that it gave to each record. Undo and redo SHALL go on only when each of these records still has this time. Else they SHALL change nothing and say "Rückgängig nicht möglich: der Eintrag wurde seither wieder geändert. Nichts wurde geändert." ("Cannot undo: the record was changed again since. Nothing was changed."). (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("undo and redo restore …"). The text: no test.

#### Scenario: Another change came between

- **WHEN** a step set a flag on OE0QXB, and later the name of OE0QXB was changed outside this step
- **THEN** undo of the flag changes nothing and shows the text

### Requirement: A new change ends redo

A new change SHALL remove the steps that could be redone. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("undo and redo restore the previous state; a changed record refuses").

#### Scenario: Undo, then a new note

- **WHEN** the operator undoes a step and then saves a note
- **THEN** ↻ has nothing to redo

### Requirement: The history of a session

The undo history SHALL belong to the session, SHALL be stored with it, and SHALL stay after a reload. Each tab that edits the session SHALL use it. Netlog SHALL keep at most 200 steps for each session and SHALL remove the oldest first. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("undo history is capped per session", "claiming the lease never changes the session: an undo after a reopen still works"). After a reload in the browser: no test.

#### Scenario: 205 changes

- **WHEN** the operator makes 205 changes in one session
- **THEN** the last 200 can be undone

### Requirement: What is not a step

Drafts, the lease, the creation of a session, the time of a backup download and an import SHALL NOT be undo steps. Changes of series SHALL be stored in a history of their own, not in a session. No control undoes them. Text that is typed SHALL become a step only when it is saved. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("drafts: kept with selection, removed when empty, not undoable", "claiming the lease never changes the session…"). The others: no test.

#### Scenario: A new session

- **WHEN** the operator creates a session and opens it
- **THEN** ↺ is disabled

### Requirement: Erasure ends the history

The erasure of a station SHALL remove the undo history of its session, because its steps can hold copies of the erased records. The erasure of a session or of all data SHALL remove its history. Erasing a session or a station profile SHALL also remove each whole undo history (also of series edits) with a step that holds a copy of the erased data. It SHALL remove no other history. (Issues #68, #317.)

Tests: `tests/netlog-backup.test.mjs` (the "erasure: …" tests).

#### Scenario: A station is erased

- **WHEN** the operator erases OE0QXB for good
- **THEN** ↺ has nothing to undo in this session

#### Scenario: A follow-up was carried forward

- **WHEN** a task of session A was carried forward into session B, and the operator erases session A
- **THEN** ↺ has nothing to undo in session B
- **AND** no undo step holds a record of session A
- **AND** the carried task stays in session B

#### Scenario: A profile with an earlier name

- **WHEN** the profile OE0QXB was saved with the name "Jonas" and later with "Jonas Alt", and the operator erases the profile
- **THEN** no undo step holds the profile, and ↺ has nothing to undo in the session where it was saved

#### Scenario: A link that a redo could restore

- **WHEN** the operator undid "same station" for OE0QXB, and then erases the profile of OE0QXB
- **THEN** ↻ has nothing to redo in that session
- **AND** no station links to the erased profile, and a backup of all data restores

#### Scenario: An unrelated session

- **WHEN** session C holds no copy of the erased session or profile
- **THEN** ↺ in session C still undoes its last step, and ↻ redoes it

### Requirement: Versioned schema

The database SHALL have a version number. Today it is 1. A change of the schema SHALL increase it and SHALL keep the stores and records of each older version. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("schema: stable name, every session store indexed by eventId"). A migration with data: no test (there is no version 2 yet).

#### Scenario: First start

- **WHEN** Netlog opens on a device without its database
- **THEN** it makes the database `oe1ebg-netlog` with version 1 and all its stores

### Requirement: A write to a session that is not open claims it first

Before a write to a session that is not open in the tab, the tab SHALL claim the lease of that session. It SHALL do so as opening the session does, and only when no live tab edits it. When a live tab edits it, the tab SHALL show the message below and SHALL stay writable. (Issue #316; WCAG 2.2 SC 4.1.3.)

Tests: `tests/netlog-ops.test.mjs` ("lease: … works…"); `tests/netlog-lock.test.mjs` ("borrow: …"); `tests/e2e/netlog.spec.mjs` ("the list cannot change…", "after a reload the list deletes…").

#### Scenario: Delete from the list while another tab edits the session

- **WHEN** tab A edits a session and the operator deletes that session from the list of sessions in tab B
- **THEN** the session stays, tab B shows "Nicht gespeichert: die Sitzung „{name}“ wird in einem anderen Tab oder Fenster bearbeitet. Nichts wurde geändert. Dort mit „← Sitzungen“ die Sitzung verlassen, dann hier noch einmal versuchen." ("Not saved: the session "{name}" is open for editing in another tab or window. Nothing was changed. In that tab, use "← Sessions" to leave the session. Then try again here."; `{name}`: the date and the name of the session), and tab B stays writable

#### Scenario: Delete from the list when no tab edits the session

- **WHEN** the operator opened a session, reloaded the page, and deletes and restores that session from the list of sessions
- **THEN** the session is deleted and restored, without a message

#### Scenario: Try again after the other tab left the session

- **WHEN** the change was refused, tab A goes back to the list of sessions, and the operator repeats the change in tab B
- **THEN** the change is saved, and the message goes away

### Requirement: Series edits, the import and the backup time check no lease

Series edits, the import of a backup and the time of a backup download SHALL NOT check a lease. A series edit changes no record of a session. The backup time is a record of its own. Refusing it would hide a started backup. The import never overwrites a stored record. (Issue #316; owner decision 2026-12-18 for the backup time.)

Tests: `tests/netlog-ops.test.mjs` ("lease: series edits check no lease…"). Import and backup time: no test of the lease.

#### Scenario: Series edits, the import and the backup time

- **WHEN** another tab edits a session and the operator edits its series, imports a backup, or downloads a backup of the session
- **THEN** the series is saved, the backup is imported (nothing stored is overwritten), and the backup time is recorded
