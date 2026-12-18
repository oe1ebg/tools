## MODIFIED Requirements

### Requirement: Erasing a session

"Endgültig löschen" ("Erase") of a deleted session SHALL ask first and SHALL then remove the session and all it owns, with its revisions, drafts, undo history and writing-tab record. It SHALL also clear each undo history with a copy of its records. Its series and the station profiles SHALL stay. (Issues #68, #317.)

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
