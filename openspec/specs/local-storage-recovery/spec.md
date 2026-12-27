# local-storage-recovery Specification

## Purpose

The log of an operator is only in the browser. What the tool calls saved must be there after a crash, after an update and with two open tabs. Nothing that was stored or exported may become unreadable.

Scope: the stored data of all tools. The names apply to all tools. The fallback to localStorage applies only to Confirm and Notfunk. What each tool stores, and its limits and texts, are in the specs of the tools, for example [confirm-persistence](../confirm-persistence/spec.md) and [notfunk-backup](../notfunk-backup/spec.md). For Netlog, they are in `tools/netlog/README.md`. Large backups are in [backup-parts](../backup-parts/spec.md). The API is in `tools/shared/README.md`, "Storage contract". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: "Saved" means written

A tool SHALL say that data is saved only after the storage wrote it completely. If the write fails, the tool SHALL say so and SHALL keep the input.

Tests: `tests/storage.test.mjs` ("a quota error in the middle of a batch leaves …"); `tests/e2e/storage.spec.mjs` ("a batch with a request that cannot be created …"). The texts and tests of the pages: [confirm-persistence](../confirm-persistence/spec.md), [notfunk-messages](../notfunk-messages/spec.md).

#### Scenario: The storage is full

- **WHEN** the operator saves an entry and the browser has no more room for it
- **THEN** the tool does not say "gespeichert" ("saved"), and the entry stays in the form

### Requirement: A change is written completely or not at all

The tool SHALL write all records of one change, for example a message and its number, together. If the tool cannot write one of them, the tool SHALL change none. This SHALL hold in IndexedDB and in localStorage, also if the tab or the browser stops during the write.

Tests: `tests/storage.test.mjs` ("a record without its key fails the whole batch …", "a quota error in the middle of a batch leaves …", "a batch a dead tab left half-written is rolled …").

#### Scenario: The browser stops during a write in localStorage

- **WHEN** the browser stops after it wrote a part of a change, and the operator opens the tool again
- **THEN** the tool has the data from before this change

### Requirement: Two tabs do not overwrite each other

Writes of two tabs SHALL run one after the other. If another tab changed a record after this tab read it, a tool that checks this SHALL write nothing. The record of the other tab SHALL stay. What the page then offers is in the spec of the tool.

Tests: `tests/storage.test.mjs` ("two instances on one storage (two tabs) never take the same number", "compare-and-set: getUnchanged() in atomic(), ConflictError, nothing written", "without Web Locks a journal of another tab is never overwritten").

#### Scenario: Two tabs save at the same time

- **WHEN** two tabs of the same operation save a new message at the same time
- **THEN** the two messages have different numbers

#### Scenario: Another tab is writing

- **WHEN** the tool uses localStorage, the browser cannot lock it, and another tab writes without a pause
- **THEN** the tool refuses the write with "Speicher wird gerade von einem anderen Tab benutzt – bitte gleich noch einmal versuchen" ("the storage is in use by another tab – please try again in a moment")

### Requirement: Known limit without locks

On a page with plain `http://` the browser has no locks between tabs. There, in localStorage only, two tabs can take the same number. The root `README.md`, "Trust, storage and backups", SHALL say so.

Tests: `tests/storage.test.mjs` ("without a shared lock the per-instance queue does not exclude other tabs (documented limit)").

#### Scenario: Two tabs over http

- **WHEN** a tool runs at a plain `http://` address, uses localStorage, and two tabs save at the same moment
- **THEN** the two entries can have the same number, and the document says so

### Requirement: When IndexedDB does not work

Confirm and Notfunk SHALL then use localStorage and SHALL say that it is smaller and that frequent exports or backups are necessary. The other tools with stored records SHALL NOT use localStorage for records. Netlog SHALL keep the session in memory and SHALL say that nothing is stored. The callsign lists and the place lists are then not available.

Tests: `tests/storage.test.mjs` ("fallback: false …"); `tests/e2e/netlog.spec.mjs` ("without …"). The texts of Confirm and Notfunk: no test.

#### Scenario: Texts

- **WHEN** IndexedDB does not work and the operator opens one of the tools
- **THEN** it says:

| Tool | Text | English meaning |
| --- | --- | --- |
| Confirm | "IndexedDB nicht verfügbar – Daten liegen im kleineren localStorage. Häufig exportieren." | IndexedDB is not available, and the data is in the smaller localStorage. Export often. |
| Notfunk | "Achtung: IndexedDB ist nicht verfügbar, die Daten liegen im kleineren Ersatzspeicher (localStorage). Häufig sichern." | Caution: IndexedDB is not available, and the data is in the smaller fallback storage. Make backups often. |
| Netlog | that nothing is stored and everything is lost when the window closes, in German or English | |

#### Scenario: The browser does not answer

- **WHEN** the browser does not answer for 10 s after the tool tried to open IndexedDB
- **THEN** the tool continues as if IndexedDB does not work

### Requirement: An older tab delays a new version of the data

If another tab still uses an older version of the database, the tool SHALL wait and SHALL say so. It SHALL NOT change to localStorage. It SHALL continue by itself when the other tab is closed or loaded again.

Tests: `tests/e2e/storage.spec.mjs` ("a blocked upgrade waits for the other tab instead of switching to localStorage").

#### Scenario: An old tab is open

- **WHEN** a new version of the tool opens while a tab with the old version is open
- **THEN** it shows "Warte auf die Datenbank: ein anderer Tab dieses Werkzeugs hat noch eine ältere Version offen. Bitte jenen Tab schließen oder neu laden, dann geht es hier von selbst weiter." ("Waiting for the database: another tab of this tool still has an older version open. Close or reload that tab, then this page continues by itself.")
- **AND** Netlog has this text in German and English

### Requirement: A tab that lost the database says so

If a newer version takes the database, the old tab SHALL let it go. It SHALL say that nothing can be saved here any more and SHALL offer "Neu laden" ("reload"). An older version SHALL NOT change data that a newer version wrote.

Tests: `tests/e2e/storage.spec.mjs` ("an open connection gives way to a newer version and reports it"); `tests/e2e/netlog.spec.mjs` ("a database of a newer version is left alone: memory mode, the records stay").

#### Scenario: Newer version in another tab

- **WHEN** another tab opens a newer version of the tool
- **THEN** this tab shows "Die Datenbank wurde von einem anderen Tab (neuere Version) übernommen, hier kann nichts mehr gespeichert werden. Bitte diese Seite neu laden." ("Another tab with a newer version took the database; nothing can be saved here any more. Please reload this page.")

### Requirement: Records from localStorage can move into IndexedDB

If IndexedDB works again, Confirm and Notfunk SHALL offer to move the records that a session left in localStorage ("In IndexedDB übernehmen", "move into IndexedDB"). They SHALL move only after the press. A move SHALL NOT overwrite a record and SHALL NOT give a new number. If the move fails, the tool SHALL change nothing.

Tests: `tests/e2e/storage.spec.mjs` ("fallback records are found …", "Notfunk: fallback notices …"); `tests/storage.test.mjs` ("migration plan: a taken …").

#### Scenario: All records are free

- **WHEN** localStorage has 3 messages whose numbers are free in IndexedDB, and the operator presses the button
- **THEN** the messages are in IndexedDB and no longer in localStorage

### Requirement: A record that cannot move stays

A record that cannot move SHALL stay in localStorage. The page SHALL say how many stay and why, and SHALL offer "Als JSON sichern" ("save as JSON") and "Ausblenden" ("hide"). "Ausblenden" SHALL NOT delete anything.

Tests: `tests/e2e/storage.spec.mjs` ("Notfunk migration: a taken message number is kept, never duplicated"); `tests/storage.test.mjs` ("migration plan (confirm): a line number taken in its event stays in the fallback").

#### Scenario: Reasons

- **WHEN** a record cannot move
- **THEN** the reason is one of these: "Nummer bereits vergeben" (number in use), "zugehöriger Datensatz fehlt" (the record it belongs to is missing), "weicht vom gespeicherten ab" (it differs from the stored one), "nicht lesbar" (not readable)

### Requirement: Names that never change

The names of the stores, the settings, the channels, the locks, the backup formats and the ADIF fields SHALL stay as they are. A tool with another name cannot find the data of the operator. The version of a database can increase, but its name cannot change.

Tests: `tests/callsign-store.test.mjs` ("schema: stable name, every store created"); `tests/places.test.mjs` ("store: stable name; lists, replace with undo, soft delete, erase"). The other names: no test that names the rule.

#### Scenario: Names for records

- **WHEN** a new version of a tool opens its data
- **THEN** it uses these names:

| What | Names |
| --- | --- |
| IndexedDB | `oe1ebg-confirm`, `oe1ebg-notfunk`, `oe1ebg-netlog`, `oe1ebg-callsigns`, `oe1ebg-places` |
| records in localStorage | keys that start with `oe1ebg-confirm:v1:` or `oe1ebg-notfunk:v1:` |
| channels between tabs | `oe1ebg-confirm`, `oe1ebg-notfunk`, `oe1ebg-netlog` |
| locks between tabs | `oe1ebg-confirm:v1:write`, `oe1ebg-notfunk:v1:write`, `oe1ebg-confirm-event-<id>`, `oe1ebg-netlog-session-<id>` |
| format of a backup file | `oe1ebg-confirm-backup`, `oe1ebg-notfunk-backup`, `oe1ebg-netlog-backup` |
| global names of the pages and workers | `OE1EBG_DATA`, `OE1EBG_SW` |
| fields in ADIF | `APP_OE1EBG_*` |

#### Scenario: Names for settings

- **WHEN** a new version of a tool reads the settings of the operator
- **THEN** it uses the keys that start with `oe1ebg-` and, in SOTA Alerts, with `sota-alerts-`
- **AND** it still reads the old keys of the theme: `oe1ebg-confirm-theme`, `adif-editor-theme`, `sota-alerts-theme`

### Requirement: A new version keeps the data

A new version SHALL read all records, values, earlier versions of records and backups that an earlier version wrote. A change of the database SHALL have a new version number and SHALL convert the data without a loss.

Tests: `tests/callsign-store.test.mjs` ("schema: stable name, every store created"); older backups: [confirm-persistence](../confirm-persistence/spec.md), [notfunk-backup](../notfunk-backup/spec.md).

#### Scenario: Update with an existing log

- **WHEN** the operator updates the tool after a year
- **THEN** all logs, operations and lists are there as before

### Requirement: A deletion can be undone

"Löschen" ("delete") of a record in Confirm, Notfunk or Netlog, of a callsign list or of a place list SHALL only mark it as deleted. The operator SHALL be able to restore it. "Endgültig löschen" ("erase") and "Alle Netlog-Daten endgültig löschen…" remove data for good and SHALL ask first (WCAG 2.2 SC 3.3.4).

Tests: `tests/callsign-store.test.mjs` ("soft delete hides …"); `tests/places.test.mjs` ("store: stable …"). Confirm and Notfunk: see their specs.

#### Scenario: Wrong message deleted

- **WHEN** the operator deletes a message in Notfunk by mistake
- **THEN** the message is in the "Papierkorb" ("bin") and can be restored

### Requirement: A limit does not lock data out

The tool SHALL check a limit for the size of a file, a list or a text before it writes anything. A refusal SHALL have a text that names the limit. Data that the tool already has, or that it exported, SHALL stay usable. The operator can open, edit and restore it also if a new limit is smaller. The numbers are in the specs of the tools.

Tests: `tests/resource-limits.test.mjs` ("confirm: too many records …", "notfunk: too many records are …", "notfunk: the form …", "notfunk: a restored long …").

#### Scenario: Long text from an earlier version

- **WHEN** a stored message has an Inhalt that is longer than the form accepts now, and the operator changes only its priority
- **THEN** the tool saves the change, and the Inhalt stays complete

### Requirement: The storage is not protected from others

The root `README.md`, "Trust, storage and backups", SHALL say what the storage does not protect:

- the data is plain text
- other pages of the same origin can read the data
- a person with access to the device or to a backup can change the data

A tool SHALL NOT say that its records are signed or proof against changes.

Tests: no test.

#### Scenario: Shared computer

- **WHEN** an operator wants to know if another person at the computer can read the log
- **THEN** the document says that this is possible
