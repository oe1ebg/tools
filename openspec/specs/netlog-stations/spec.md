# netlog-stations Specification

## Purpose

This capability covers the stations of a Netlog session. It covers how a station checks in, also with a callsign that the operator heard only partly. It also covers how the operator corrects the identity of a station later, and what Netlog knows about the station from earlier sessions. During a live net the operator types fast and hears callsigns badly. So Netlog accepts an uncertain callsign, suggests what it knows, and never joins two stations by itself.

A session keeps its own copy of each station (a snapshot). A station profile is a reusable identity for later sessions. The history of a station shows its earlier sessions on this device. This spec also has the privacy rules: removing a station, and erasing a station, a session, a profile or all data for good.

Scope: Netlog. The rules of the callsign lists and their lookup are in [callsign-store](../callsign-store/spec.md). The look-up links follow [network-policy](../network-policy/spec.md). The Wavelog address is saved on the page of [wavelog-import](../wavelog-import/spec.md). The roster, the status and the details of the selected station are in [netlog-roster](../netlog-roster/spec.md). The usual net control that takes over at its check-in is in [netlog-rounds](../netlog-rounds/spec.md). Backups are in [netlog-backup](../netlog-backup/spec.md), undo in [netlog-saving](../netlog-saving/spec.md), the soft delete in [local-storage-recovery](../local-storage-recovery/spec.md). The suggestion lists follow [accessible-ui](../accessible-ui/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Check-in with a complete or partial callsign

The check-in form SHALL take a callsign and an optional name. It SHALL accept a partial callsign such as `OE0QX?`, `?QXB` or `?`. An empty callsign SHALL check in as `?`. A check-in SHALL open a presence interval now, record a check-in event and join the current round, with no guess about earlier rounds. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("check-in with a partial callsign, …"); `tests/e2e/netlog.spec.mjs` ("keyboard only: check in, …").

#### Scenario: A callsign heard only partly

- **WHEN** the operator types "OE0QX?" and presses Enter twice
- **THEN** OE0QX? is in the roster, active, with a presence interval from now
- **AND** a screen reader hears "OE0QX? aufgenommen" ("OE0QX? checked in")

### Requirement: Enter moves on and the fields empty at once

Enter in the callsign field SHALL move to the name field when the callsign is not empty. Enter in the name field SHALL check in. Both fields SHALL empty at once, with the focus in the callsign field. A failed save SHALL bring the input back, unless new text was typed. An Enter that ends an IME composition SHALL NOT check in. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard only: check in, …"). Failed save, IME Enter: no test.

#### Scenario: Two stations quickly

- **WHEN** the operator types "OE0QXB", Enter, "Jonas", Enter, and at once "OE0QXC"
- **THEN** OE0QXB Jonas is checked in, and "OE0QXC" is in the empty callsign field

### Requirement: The callsign as typed and its base

Netlog SHALL store the callsign as typed, in upper case and without blanks, with its suffixes. For matching it SHALL use the base callsign: the longest part between `/` that has a letter and a digit. When the two differ, the station head SHALL show "Grundrufzeichen {base}" ("base call {base}"). (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("callsigns: entered spelling kept, base identity for matching").

#### Scenario: Portable abroad

- **WHEN** the operator checks in " oe/dl0qxa/p "
- **THEN** the callsign is "OE/DL0QXA/P" and its base is "DL0QXA"

### Requirement: An unresolved callsign is marked

A callsign that is empty or has `?` or `*` SHALL be unresolved. In the roster its callsign SHALL have a dotted underline and the screen-reader text "Rufzeichen unbestätigt" ("callsign not confirmed"). The station head SHALL show the hint of the scenario. (WCAG 2.2 SC 1.4.1; issue #68.)

Tests: `tests/netlog-model.test.mjs` ("partial and unknown callsigns …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Two stations

- **WHEN** OE0QXB and OE0QX? are checked in
- **THEN** only OE0QX? is underlined and has the text "callsign not confirmed"

#### Scenario: The hint in the station head

- **WHEN** the operator selects OE0QX?
- **THEN** the head says "Rufzeichen noch unbestätigt: korrigieren, sobald bekannt. Die Notizen bleiben bei der Station" ("Callsign not confirmed yet: correct it once known. The notes stay with the station")

### Requirement: Suggestions at check-in

Netlog SHALL suggest stations for a typed callsign from profiles, earlier sessions and callsign lists, with the source. Profiles and earlier sessions SHALL match by the start of a callsign from two characters on, the lists also by name or place. The typed callsign SHALL be first, a local one before the list's. Only a pick SHALL fill the fields. (Issues #68, #202.)

Tests: `tests/netlog-model.test.mjs` ("check-in candidates: …"); `tests/e2e/netlog.spec.mjs` ("check-in: a complete known …").

#### Scenario: A prefix

- **WHEN** a profile has OE0QXBC and an earlier session has OE0QXB/P, and the operator types "OE0QXB"
- **THEN** the list starts with OE0QXB/P "frühere Sitzung" ("earlier session"), then OE0QXBC "Stationsprofil" ("station profile")

#### Scenario: Enter does not pick

- **WHEN** suggestions are open and the operator presses Enter in the callsign field
- **THEN** the typed callsign stays, and the focus moves to the name field

### Requirement: A partial callsign suggests what fits

For a partial callsign, each run of `?` or `*` SHALL stand for one or more unknown characters. Netlog SHALL suggest the complete callsigns that fit. A complete callsign SHALL fit only itself. Netlog SHALL never join a station with a suggestion by itself. (Issue #68.)

Tests: `tests/netlog-model.test.mjs` ("partial and unknown callsigns are unresolved and match candidates").

#### Scenario: Patterns

- **WHEN** the known stations are OE0QXB and OE0QXC/P
- **THEN** "OE0QX?" suggests both, "?QXB" only OE0QXB, and "OE0QX?" does not fit "OE0QX"

### Requirement: The known name fills the name field

For a complete callsign the name field SHALL show the known name: from a profile, else the newest earlier session, else the callsign lists. It SHALL follow callsign edits until the operator types a name. Netlog SHALL never replace a typed name, also not by a pick. The stored name SHALL be the one the field shows. A deleted name SHALL stay empty. (Issue #202.)

Tests: `tests/netlog-model.test.mjs` ("check-in candidates: …"); `tests/e2e/netlog.spec.mjs` ("check-in: a complete known …").

#### Scenario: A typed name

- **WHEN** the callsign list has OE0QXC "Lea Probe", and the operator types "OE0QXC", then "Lea" in the name field
- **THEN** OE0QXC is checked in with the name "Lea"

### Requirement: Typing replaces a filled-in name

When the name field gets the focus, Netlog SHALL select a name that Netlog filled in, so typing replaces it. This SHALL apply to a focus by Enter, Tab, a click or a tap, and also in the correction panel. A new check-in and a new correction SHALL NOT show the suggestions of an earlier station. (Issue #202.)

Tests: `tests/e2e/netlog.spec.mjs` ("check-in and correction: typing replaces a filled-in name; …").

#### Scenario: Replace a list name

- **WHEN** the callsign list fills "Erika Muster", and the operator presses Enter in the callsign field and types "Max"
- **THEN** the name is "Max", not "Erika MusterMax"

### Requirement: The callsign list fills the QTH

For a complete callsign in a callsign list, a line under the field SHALL show "Rufzeichenliste: {name}" ("Callsign list: {name}") with name, place and note. The line SHALL also show "aus „X“" ("from “X”") for a list other than the Austrian one. At check-in without a picked profile, and at a correction, the list SHALL fill an empty QTH. (Commit 652027a8.)

Tests: `tests/e2e/netlog.spec.mjs` ("the callsign list fills name and QTH …").

#### Scenario: Check-in from the list

- **WHEN** the list has OE0QXB "Jonas Test", Musterdorf, and the operator checks in "OE0QXB" with two Enter
- **THEN** the line said "Callsign list: Jonas Test · Musterdorf", and the station has the name "Jonas Test" and the QTH Musterdorf

### Requirement: A correction keeps the station

"✎" in the station head SHALL open the correction panel with callsign and name. A saved correction SHALL keep the participant's id, so its notes, responses, presence intervals and events stay with it. The replaced version SHALL be a revision, and undo SHALL bring it back. Esc and "Abbrechen" ("Cancel") SHALL close the panel unchanged. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("check-in with a partial callsign, …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Resolve a partial callsign

- **WHEN** OE0QX? has a note, and the operator corrects it to "OE0QXC" with the name "Lea"
- **THEN** the same station is now OE0QXC Lea, with its note, and a screen reader hears "Korrigiert: OE0QXC" ("Corrected: OE0QXC")

### Requirement: Correcting into a station that is already checked in

When a corrected complete callsign has the base of another live station here, Netlog SHALL ask "Dieselbe Station?" ("Same station?") with a preview of what would move. "Zusammenführen" ("Merge") SHALL move it and soft-delete the first station, in one undo step. "Getrennt lassen" ("Keep separate") SHALL only correct the callsign. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("merge: …"); `tests/e2e/netlog.spec.mjs` ("a partial callsign resolved …").

#### Scenario: Merge and undo

- **WHEN** OE0QXB and OE0QX? are checked in, OE0QX? has one note, and the operator corrects OE0QX? to "OE0QXB"
- **THEN** the dialog shows "Notizen, die wechseln: 1" ("notes moving over: 1")
- **AND** after "Merge" the roster has only OE0QXB, with the note, and a screen reader hears "Merged into OE0QXB"
- **AND** after undo the roster has OE0QXB and OE0QX? again

#### Scenario: Keep separate or cancel

- **WHEN** the dialog asks, and the operator selects "Getrennt lassen (nur das Rufzeichen korrigieren)" ("Keep separate (only correct the callsign)")
- **THEN** both stations stay, and the corrected one has the callsign OE0QXB
- **AND** with "Abbrechen" ("Cancel") nothing changes, and the callsign field has the focus again

#### Scenario: What a merge keeps

- **WHEN** a station is merged into another one
- **THEN** the notes, turns and events keep their ids, times and order
- **AND** the presence intervals of both are joined in time order
- **AND** an empty detail of the other station is filled from the merged one
- **AND** a merged net control is the other station

### Requirement: A station profile is explicit

"Als Stationsprofil speichern" ("Save as station profile") SHALL save the station's identity and details as a profile, or update its linked profile, and link the station. Netlog SHALL never make or merge a profile by itself. A check-in from a picked profile SHALL link it and copy its locator, EchoLink and member number. A profile edit SHALL NOT change a session. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("a station profile is explicit …").

#### Scenario: The profile changes later

- **WHEN** session 1 has OE0QXB "Mira" saved as a profile, session 2 checks in from that profile, and the profile is saved there as "Mira K."
- **THEN** session 1 still has the name "Mira"
- **AND** a screen reader heard "OE0QXB: Stationsprofil gespeichert (andere Sitzungen bleiben, wie sie sind)" ("OE0QXB: station profile saved (other sessions stay as they are)")

### Requirement: The history of a station

"Verlauf" ("History") under the station's heading SHALL list its earlier sessions on this device, newest first, across series and ad-hoc nets. Each SHALL have date, net, the identity as recorded then if it differs, and its notes with time, round, topic, reply and task state. It SHALL be closed by default and disabled when empty. Deleted sessions and notes SHALL be left out. (Issue #90.)

Tests: `tests/netlog-history.test.mjs` ("history: …"); `tests/e2e/netlog.spec.mjs` ("station history: …").

#### Scenario: The heading

- **WHEN** the station has 2 earlier sessions with 1 open follow-up and 1 possible match
- **THEN** the button says "▸ Verlauf: 2 frühere Sitzungen · 1 offen · 1 möglich" ("▸ History: 2 earlier sessions · 1 open · 1 possible")

#### Scenario: Nothing to show

- **WHEN** the station is OE0QX? and there are no possible matches
- **THEN** the disabled button says "▸ Verlauf: unvollständiges Rufzeichen, keine automatische Zuordnung" ("▸ History: partial callsign, no automatic match")

### Requirement: A history entry opens its source

Each entry of the history SHALL open its exact source in that session: the station, or the note with its round open. Netlog SHALL save the drafts before it moves. `b` and Back SHALL return with the focus, the selection and the drafts. Netlog SHALL read the history from this device only. Netlog SHALL NOT look up or send anything. (Issue #90.)

Tests: `tests/e2e/netlog.spec.mjs` ("station history: earlier sessions with notes and open follow-ups, the exact source and back, …").

#### Scenario: Open and back

- **WHEN** the operator opens a note of an earlier session from the history and presses `b`
- **THEN** the current session is open again at the same station, with the draft as it was

### Requirement: The same station across sessions

Netlog SHALL take two participants of different sessions as the same station only with the same station profile or the same complete base callsign. A partial callsign or another callsign SHALL NOT match by itself. A session's snapshot SHALL never change through this. (Issue #90.)

Tests: `tests/netlog-history.test.mjs` ("the same station: profile or the same complete base call; never partial ones").

#### Scenario: Suffixes

- **WHEN** session 1 has OE0QXA and session 2 has OE0QXA/P and OE0QX?
- **THEN** OE0QXA/P is the same station as OE0QXA, and OE0QX? is not

### Requirement: Possibly the same station

The history SHALL offer as possibly the same station another session's participant whose partial callsign fits, or with the same name and another callsign. "Dieselbe Station" ("Same station") SHALL give both one profile: the current one's, else the other's, else a new one. "Nicht dieselbe" ("Not the same") SHALL stop the offer. Both SHALL be undoable. Snapshots stay. (Issue #90.)

Tests: `tests/netlog-history.test.mjs` ("possible matches: …", ""same station" …", ""not the same" …").

#### Scenario: Same station

- **WHEN** the current OE0QXB is offered OE0QX? of an earlier session ("Rufzeichen passt" / "callsign fits"), and the operator selects "Same station"
- **THEN** OE0QX? is in the history of OE0QXB from now on, and OE0QX? stays "OE0QX?" in its session

#### Scenario: The list of possible matches

- **WHEN** the history has possible matches
- **THEN** they are under "Möglicherweise dieselbe Station (du entscheidest, nichts wird von selbst verknüpft):" ("Possibly the same station (you decide, nothing is linked by itself):"), each with its reason, "Same station", "Not the same" and "↗" to open it in its session

#### Scenario: Not the same

- **WHEN** the operator selects "Not the same" for a possible match
- **THEN** a screen reader hears "Wird nicht mehr vorgeschlagen" ("Not offered again"), and the match is not offered again for this station, also after a reload

### Requirement: Open follow-ups from earlier sessions

The history SHALL list first, oldest first, the open on-air replies and after-net tasks of earlier sessions. "✓ erledigt" ("✓ done") SHALL close one in place, without a change to that session's My Turn cycle. "wieder öffnen" ("reopen") at its entry SHALL open it again. Nothing of another session SHALL enter My Turn by itself. (Issue #90.)

Tests: `tests/netlog-history.test.mjs` ("follow-ups: …"); `tests/e2e/netlog.spec.mjs` ("open follow-ups …").

#### Scenario: Done in place

- **WHEN** a reply of 2026-06-03 is open, and the operator selects "✓ done" in today's session
- **THEN** the reply is done in the session of 2026-06-03, and today's My Turn does not show it

### Requirement: A follow-up is carried forward with its source

"→ Aufgabe nach der Runde" ("→ after-net task") and "→ Ich bin dran" ("→ My Turn") SHALL make a new task or talking point in this session with its source as recorded (date, net, station). The source SHALL show as "↪ aus …" ("↪ from …") and SHALL open the original. The original SHALL close with a link to the copy. One undo step SHALL take both back. (Issue #90.)

Tests: `tests/netlog-history.test.mjs` ("carry forward: …"); `tests/e2e/netlog.spec.mjs` ("open follow-ups …").

#### Scenario: Into My Turn

- **WHEN** the operator carries an open reply of "Evening net #1" for OE0QXB into My Turn
- **THEN** My Turn has a talking point "↪ from 2026-06-03 · Evening net #1 · OE0QXB", and the earlier reply shows "→ carried forward"

#### Scenario: Source gone

- **WHEN** the source session was deleted, and the operator opens "↪ from …"
- **THEN** a screen reader hears "Die Quelle ist nicht mehr auf diesem Gerät (gelöscht oder nicht importiert)." ("The source is no longer on this device (deleted or not imported).")

### Requirement: Removing a station is reversible

"Aus dieser Sitzung entfernen" ("Remove from this session") SHALL ask first and SHALL then only mark the station as deleted. Its notes stay. Net Control SHALL list it under "Entfernte Stationen" ("Removed stations") with "Wiederherstellen" ("Restore"). Undo SHALL also restore it. A merged station SHALL NOT be listed. (WCAG 2.2 SC 3.3.4; issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("deleting a participant is a soft delete, …"); `tests/e2e/netlog.spec.mjs` ("privacy: …").

#### Scenario: Remove and restore

- **WHEN** the operator removes OE0QXB and confirms "OE0QXB aus dieser Sitzung entfernen? Die Notizen bleiben, und unter Rundenleitung lässt sich die Station wiederherstellen." ("Remove OE0QXB from this session? Its notes stay and it can be restored in Net Control.")
- **THEN** OE0QXB is not in the roster, and "Restore" in Net Control brings it back with its notes

### Requirement: Erasing a station

"Endgültig löschen" ("Erase") of a removed station SHALL ask first and SHALL then remove the station for good. It SHALL also remove its notes with their responses and tasks, its speaking turns and events (also net-control changes), and the revisions and drafts of all of these. It SHALL also remove the whole undo history of the session. The other stations SHALL stay. (Issue #68.)

Tests: `tests/netlog-backup.test.mjs` ("erasure: a station …"); `tests/e2e/netlog.spec.mjs` ("privacy: …").

#### Scenario: The question

- **WHEN** the operator selects "Erase" for the removed OE0QXB
- **THEN** Netlog asks "OE0QXB endgültig löschen, mit Notizen, Antworten, Durchgängen, Ereignissen, deren Verlauf und Entwürfen? Auch der Rückgängig-Verlauf dieser Sitzung wird geleert. Das lässt sich nicht rückgängig machen." ("Erase OE0QXB permanently, with its notes, responses, speaking turns, events, their history and drafts? The undo history of this session is cleared too. This cannot be undone.")
- **AND** after the confirmation no note of OE0QXB is stored

### Requirement: Erasing a session

"Endgültig löschen" ("Erase") of a deleted session SHALL ask first and SHALL then remove the session and all it owns. This SHALL include its revisions, drafts, undo history and writing-tab record. It SHALL also clear each undo history with a copy of its records. Its series and the station profiles SHALL stay. (Issues #68, #317.)

Tests: `tests/netlog-backup.test.mjs` ("erasure: a session …").

#### Scenario: The question

- **WHEN** the operator selects "Erase" for the deleted session "Evening net #2"
- **THEN** Netlog asks "Sitzung „Evening net #2“ endgültig löschen, mit allen Notizen, Verläufen und Entwürfen? Rückgängig-Verläufe anderer Sitzungen mit einer Kopie davon werden geleert. Das lässt sich nicht rückgängig machen." ("Erase the session "Evening net #2" permanently, with all its notes, history and drafts? Undo histories of other sessions that hold a copy of it are cleared. This cannot be undone.")

#### Scenario: Erase a deleted session

- **WHEN** the operator erases a deleted session of "Evening net" and confirms
- **THEN** "Sitzung endgültig gelöscht." ("Session erased.") shows, and the series "Evening net" is still there

### Requirement: Erasing a station profile

"Stationsprofile" ("Station profiles") in "Backup and data" SHALL list the profiles with callsign, name, QTH and locator. "Endgültig löschen" ("Erase") SHALL ask first and SHALL then remove the profile and its revisions. The stations in the sessions SHALL keep their own copy, without the link. Which undo histories it clears is in netlog-saving, "Erasure ends the history". (Issues #68, #317.)

Tests: `tests/netlog-backup.test.mjs` ("erasure: a station …", the profile part; "erasure: … profile …").

#### Scenario: The question

- **WHEN** the operator selects "Erase" for the profile OE0QXB
- **THEN** Netlog asks "Stationsprofil OE0QXB löschen? Sitzungen behalten ihre eigene Kopie der Station. Rückgängig-Verläufe mit einer Kopie des Profils werden geleert." ("Erase the station profile OE0QXB? Sessions keep their own copy of the station. Undo histories that hold a copy of the profile are cleared.")

#### Scenario: A linked station

- **WHEN** OE0QXB of a session is linked to a profile, and the operator erases the profile
- **THEN** OE0QXB stays in the session with its name and details, without a link to a profile

### Requirement: Erasing all Netlog data

"Alle Netlog-Daten endgültig löschen…" ("Erase all Netlog data…") SHALL ask twice, then SHALL remove every Netlog record on this device, then Netlog's settings with the own callsign. A failed erase SHALL remove nothing. The Wavelog address and the callsign lists SHALL stay, because other tools use them. An open Netlog tab SHALL NOT write an erased setting back. (Issues #68, #320; SC 3.3.4.)

Tests: `tests/netlog-erase.test.mjs`; `tests/netlog-backup.test.mjs`; `tests/e2e/netlog.spec.mjs`.

#### Scenario: The two questions

- **WHEN** the operator selects "Erase all Netlog data…"
- **THEN** Netlog asks "ALLE Netlog-Sitzungen, Serien, Stationen, Profile, Notizen, Verläufe und Entwürfe auf diesem Gerät löschen, dazu die Netlog-Einstellungen und das eigene Rufzeichen? Die Wavelog-Adresse bleibt. Das lässt sich nicht rückgängig machen. Exportierte Sicherungen sind nicht betroffen." ("Erase ALL Netlog sessions, series, stations, profiles, notes, history and drafts on this device, and also the Netlog settings and your own callsign? The Wavelog address stays. This cannot be undone. Exported backups are not affected.") and then "Wirklich alles löschen? Bitte vorher sichern, falls du etwas davon noch brauchst." ("Really erase everything? Make sure you have a backup if you may need any of it.")
- **AND** only after both confirmations it says "Alle Netlog-Daten auf diesem Gerät wurden gelöscht." ("All Netlog data on this device was erased.")

#### Scenario: Settings and the own callsign

- **WHEN** the own callsign OE0QXZ, the language, the time display and a keyboard shortcut are set
- **AND** the workspace state, the open series cards and the expanded notes are set
- **AND** the Wavelog address is https://wavelog.example/
- **AND** the operator erases all Netlog data
- **THEN** every Netlog record is gone: series, sessions, stations, profiles, notes, history, drafts, undo and leases
- **AND** all these settings are gone, and the Wavelog address is still https://wavelog.example/
- **AND** the callsign lists and the data of the other tools are not changed
- **AND** at the next start, Netlog uses the default settings, and the form for a new session has no own callsign

#### Scenario: A failed erase

- **WHEN** the erase of the records fails
- **THEN** no record and no setting is removed

#### Scenario: Another open tab

- **WHEN** a second Netlog tab is open with a changed keyboard shortcut, and the operator erases all Netlog data in the first tab
- **THEN** the second tab uses the default shortcuts again, and keeps its language and time display until the next start
- **AND** a later change of a shortcut in the second tab does not store the old shortcut again

### Requirement: The plaintext warning

"Backup and data" SHALL say that a backup is plaintext and that erasing here does not erase copies already exported: "Eine Sicherung ist eine einfache JSON-Datei: wer die Datei hat, kann sie lesen. Was hier gelöscht wird, verschwindet nicht aus schon exportierten Kopien." ("A backup is a plain JSON file: anyone with the file can read it. Deleting something here does not delete copies already exported."). (Issue #68.)

Tests: no test.

#### Scenario: Before an erasure

- **WHEN** the operator opens "Backup and data" to erase data
- **THEN** the text about plaintext backups is shown in the backup section

### Requirement: Look-up links

For a resolved callsign the station head SHALL show "Nachschlagen (online):" ("Look up (online):"). It SHALL link to QRZ.com, HamQTH, QRZCQ and APRS.fi for the URL-encoded base callsign, and to the Wavelog address if set. An unresolved one SHALL get only the Wavelog link. The links SHALL open a new tab and hide while offline. (Issue #68.)

Tests: `tests/netlog-links.test.mjs` ("lookup links for …", "no lookup of …"); `tests/e2e/netlog.spec.mjs` ("privacy: …", "offline after the install: …").

#### Scenario: OE0QXB/P

- **WHEN** the station OE0QXB/P is selected and the browser is online
- **THEN** the first link is `https://www.qrz.com/db/OE0QXB`, with `rel="noopener noreferrer"` and the name "Look up OE0QXB/P on QRZ.com (opens a new tab, needs internet)"

#### Scenario: A guess

- **WHEN** the station OE0QX? is selected and no Wavelog address is set
- **THEN** there are no look-up links

### Requirement: The Wavelog address

The Wavelog link SHALL open only the instance address saved on the Wavelog import page. Netlog SHALL have no form for it. Only an `http` or `https` address without user name or password SHALL count. Netlog SHALL remove the query and fragment, and the address SHALL end with `/`. Netlog SHALL never fetch from it. (Issue #68.)

Tests: `tests/netlog-links.test.mjs` ("Wavelog address: …"); `tests/e2e/wavelog-import.spec.mjs` ("the address is saved on this page …").

#### Scenario: Address with credentials

- **WHEN** the saved address is `https://user:pw@log.example.org/`
- **THEN** Netlog shows no Wavelog link

#### Scenario: Address with a query

- **WHEN** the saved address is `https://log.example.org/wavelog?x=1#y`
- **THEN** the link is `https://log.example.org/wavelog/`
