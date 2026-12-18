## MODIFIED Requirements

### Requirement: Erasing all Netlog data

"Alle Netlog-Daten endgültig löschen…" ("Erase all Netlog data…") SHALL ask twice, then SHALL remove every Netlog record on this device, then Netlog's settings with the own callsign. A failed erase SHALL remove nothing. The Wavelog address and the callsign lists SHALL stay; other tools use them. An open Netlog tab SHALL NOT write an erased setting back. (Issues #68, #320; SC 3.3.4.)

Tests: `tests/netlog-erase.test.mjs`; `tests/netlog-backup.test.mjs`; `tests/e2e/netlog.spec.mjs`.

#### Scenario: The two questions

- **WHEN** the operator selects "Erase all Netlog data…"
- **THEN** Netlog asks "ALLE Netlog-Sitzungen, Serien, Stationen, Profile, Notizen, Verläufe und Entwürfe auf diesem Gerät löschen, dazu die Netlog-Einstellungen und das eigene Rufzeichen? Die Wavelog-Adresse bleibt. Das lässt sich nicht rückgängig machen; exportierte Sicherungen sind nicht betroffen." ("Erase ALL Netlog sessions, series, stations, profiles, notes, history and drafts on this device, and also the Netlog settings and your own callsign? The Wavelog address stays. This cannot be undone; exported backups are not affected.") and then "Wirklich alles löschen? Bitte vorher sichern, falls du etwas davon noch brauchst." ("Really erase everything? Make sure you have a backup if you may need any of it.")
- **AND** only after both confirmations it says "Alle Netlog-Daten auf diesem Gerät wurden gelöscht." ("All Netlog data on this device was erased.")

#### Scenario: Settings and the own callsign

- **WHEN** the own callsign OE0QXZ, the language, the time display, a keyboard shortcut, the workspace state, the open series cards and the expanded notes are set, and the Wavelog address is https://wavelog.example/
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
