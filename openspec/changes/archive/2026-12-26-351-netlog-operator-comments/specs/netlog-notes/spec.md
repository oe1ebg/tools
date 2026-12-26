## ADDED Requirements

### Requirement: Operator comment on the net

An operator comment SHALL be a line for the net itself, for example "Relais ausgefallen" (repeater is down). It SHALL be stored with the notes of the session, in the current round, with no station, no speaking turn, no response, no task and no category. A backup SHALL keep it unchanged; the backup format SHALL NOT change. (Issue #351.)

Tests: `tests/netlog-ops.test.mjs` ("an operator comment: no station, …"); `tests/netlog-backup.test.mjs` ("operator comments (issue #351): …").

#### Scenario: A comment while a station is on air

- **WHEN** OE0QXA is on air and the operator saves the comment "Relais ausgefallen"
- **THEN** the comment has no station and no speaking turn, and OE0QXA has no new turn and no new note

#### Scenario: Backup and restore

- **WHEN** a session with a comment is backed up and restored as a copy
- **THEN** the copy has the comment with its text, still without a station

### Requirement: A comment is never a station, a turn or a note

My Turn, the mentions and notes of a station, the series card, the statistics and the stations CSV SHALL NOT count or show an operator comment. The backup chip SHALL count changed comments, because a backup saves them. (Issue #351.)

Tests: `tests/netlog-stats.test.mjs`, `tests/netlog-history.test.mjs`, `tests/netlog-export.test.mjs`, `tests/netlog-ops.test.mjs` (each "… operator comment …").

#### Scenario: Statistics

- **WHEN** OE0QXA has one note and the round has two comments
- **THEN** the statistics count one note for OE0QXA, one note for the round and one note in total

### Requirement: "!" in the new-note field

In the new-note field of a station, a text that starts with "!" (after spaces) SHALL be an operator comment. While the "!" is there, a status line under the field SHALL say "Operator-Kommentar zur Runde, keine Notiz für {call}" ("Operator comment on the net, not a note for {call}"), and "Als Frage speichern" ("Save as question") SHALL be disabled. (Issue #351; WCAG 2.2 SC 4.1.3.)

Tests: `tests/e2e/netlog.spec.mjs` (""!" in the new-note field of a station: …").

#### Scenario: A comment typed for OE0QXB

- **WHEN** the station OE0QXB is open and the operator types "!Relais"
- **THEN** the line says "Operator-Kommentar zur Runde, keine Notiz für OE0QXB", "Als Frage speichern" is disabled, and OE0QXB is not on air

### Requirement: Saving a comment from the new-note field

Enter SHALL save the text after the "!" as a comment, not as a note of the station; the "!" SHALL NOT be stored. An empty comment SHALL NOT be saved. Without the "!" the text SHALL be a note again. A "!" added to a saved note SHALL change nothing. The text SHALL be a draft until it is saved. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` (""!" in the new-note field of a station: …").

#### Scenario: The "!" removed

- **WHEN** the operator removes the "!" of "!Relais"
- **THEN** the line is empty, "Als Frage speichern" is enabled, OE0QXB is on air, and Enter saves the note "Relais" of OE0QXB

#### Scenario: Saved after a reload

- **WHEN** the field has "! Relais ausgefallen", the page reloads and the operator presses Enter
- **THEN** the field shows the text and the line again after the reload, and Enter saves the comment "Relais ausgefallen" and no note

### Requirement: A comment in the Continuous Log

The Continuous Log SHALL show a comment at its time with the text mark "Kommentar" ("Comment") in place of the station (WCAG 2.2 SC 1.4.1), named "Operator-Kommentar, Runde {n}" ("Operator comment, round {n}"), without response and task buttons. Edit, delete, restore, undo and select SHALL work as for a note. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …", "… the search …"); `tests/netlog-ops.test.mjs` ("… edited, …").

#### Scenario: Delete and restore a comment

- **WHEN** the operator deletes the comment "Relais ausgefallen" in the log
- **THEN** the deleted list shows "Kommentar: Relais ausgefallen", and "Wiederherstellen" ("Restore") brings it back to its place

### Requirement: Counts of the Continuous Log

The head of a round in the Continuous Log, the bar of its PDF and the deleted list SHALL count notes and comments apart, for example "2 Notizen · 3 Kommentare" ("2 notes · 3 comments"). Without comments they SHALL show the notes only, as before. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment from the check-in box: …", ""!" in the new-note field …", "operator comment: the search finds it …"); `tests/netlog-netpdf.test.mjs` ("logPdf: …").

#### Scenario: A note and a comment

- **WHEN** round 1 has one note of OE0QXB and the comment "Relais ausgefallen"
- **THEN** the head of round 1 says "1 Notiz · 1 Kommentar" ("1 note · 1 comment")

#### Scenario: A deleted comment

- **WHEN** the only comment of the session is deleted
- **THEN** the deleted list says "Gelöscht: 0 Notizen · 1 Kommentar" ("Deleted: 0 notes · 1 comment")

### Requirement: Moving a comment

A comment SHALL move to another round only, never get a station, and a note SHALL NOT lose its station. For comments only, the move dialog SHALL show the round only; with comments selected it SHALL say "Operator-Kommentare gehören zu keiner Station: sie wechseln nur die Runde." ("Operator comments have no station: they move to the round only."). (Issue #351.)

Tests: `tests/netlog-ops.test.mjs` ("moving: a comment …"); `tests/e2e/netlog.spec.mjs` ("operator comment: the search finds it …").

#### Scenario: One comment

- **WHEN** the operator moves the comment "Relais ausgefallen"
- **THEN** the dialog shows "Kommentar: Relais ausgefallen" ("Comment: Relais ausgefallen"), no "Zur Station", and "Zur Runde" ("To round") has the focus

#### Scenario: A comment and a note move together

- **WHEN** the operator moves a comment and a note of OE0QXA to OE0QXB in round 2
- **THEN** both are in round 2, the note is of OE0QXB, and the comment still has no station

### Requirement: Jump to a comment

A link to a comment (a search result, a My Turn item) SHALL open the Continuous Log with the round of the comment expanded, and SHALL focus and highlight the row of the comment. It SHALL NOT change anything. (Issue #351.)

Tests: `tests/e2e/netlog.spec.mjs` ("operator comment: the search finds it …").

#### Scenario: Source of a comment

- **WHEN** the operator opens a search result of the comment "Relais ausgefallen"
- **THEN** the Continuous Log opens, and the row of the comment has the focus

## MODIFIED Requirements

### Requirement: Typing a note puts its station on air

The first character that is not a space in the new-note field SHALL record one speaking turn of its station and tell a screen reader "{call} auf Sendung" ("{call} on air"), also in free-form. Not for my own station, the station on air, a station that is not active or unconfirmed, or a text that starts with "!" (#351). (Issues #68, #91.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Ctrl+Enter outside a text field hands over, …", "free-form: …", ""!" in the new-note field …").

#### Scenario: Note for a station that is not on air

- **WHEN** OE0QXA is on air and the operator types a note for OE0QXB
- **THEN** OE0QXB is on air with one recorded turn

#### Scenario: A comment does not put the station on air

- **WHEN** nobody is on air and the operator types "!Relais" in the new-note field of OE0QXB
- **THEN** nobody is on air and no turn is recorded
