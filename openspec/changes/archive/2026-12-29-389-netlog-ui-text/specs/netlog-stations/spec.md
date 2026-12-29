## MODIFIED Requirements

### Requirement: An unresolved callsign is marked

A callsign that is empty or has `?` or `*` SHALL be unresolved. In the roster its callsign SHALL have a dotted underline and the screen-reader text "Rufzeichen unbestätigt" ("callsign not confirmed"). The station head SHALL show the hint of the scenario. (WCAG 2.2 SC 1.4.1; issue #68.)

Tests: `tests/netlog-model.test.mjs` ("partial and unknown callsigns …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Two stations

- **WHEN** OE0QXB and OE0QX? are checked in
- **THEN** only OE0QX? is underlined and has the text "callsign not confirmed"

#### Scenario: The hint in the station head

- **WHEN** the operator selects OE0QX?
- **THEN** the head says "Rufzeichen noch unbestätigt: korrigieren, sobald bekannt. Die Notizen bleiben bei der Station" ("Callsign not confirmed yet: correct it once known. The notes stay with the station")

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
