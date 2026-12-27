# confirm-persistence Specification

## Purpose

No work is ever lost. The operators use Confirm in an emergency exercise or a disaster, on one device and without a server. So the tool keeps the input through a reload, a failure, an update or a wrong key press. The tool also gives the operators files that they can restore.

Scope: Confirm. The rules that are the same for all tools are in [local-storage-recovery](../local-storage-recovery/spec.md), [offline-bundle](../offline-bundle/spec.md) and [backup-parts](../backup-parts/spec.md). The format of the files is in `tools/confirm/README.md`, "Persistence". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: "gespeichert" only after the save

The tool SHALL say "gespeichert" (saved) only after the browser has stored the line. If the store fails, the input SHALL stay in the form. A red banner SHALL then say it and tell the operator to export at once (WCAG 2.2 SC 3.3.1, 3.3.3). The tool SHALL NOT call a draft saved.

Tests: no test.

#### Scenario: Storage is full

- **WHEN** the browser refuses to store the line
- **THEN** the banner starts with "SPEICHERN FEHLGESCHLAGEN – die Eingabe ist noch im Formular." (save failed, the input is still in the form) and the form has the input

### Requirement: A change writes all or nothing

The tool SHALL store all that belongs to one change together or not at all. An example is the line, its old version and the counter of the log. A failure SHALL leave the stored data as it was.

Tests: `tests/storage.test.mjs` ("a quota error in the middle of a batch leaves no changes"); `tests/e2e/storage.spec.mjs` ("a batch with a request that cannot be created …").

#### Scenario: Failure in the middle

- **WHEN** the storage fails while an edited line is written
- **THEN** after a reload the line and its versions are as before the edit

### Requirement: Draft of the open line

The tool SHALL keep the input of the open form as a draft, also when the page is hidden or closed. The tool SHALL restore it when the log is opened again. It SHALL say that the restored input is not saved. Each log SHALL have its own draft. A save or an empty form SHALL remove it.

Tests: `tests/e2e/offline-update.spec.mjs` ("confirm: the update waits for a draft write in flight and the draft survives").

#### Scenario: Reload in the middle of a line

- **WHEN** the operator typed OE1ABC and the page is loaded again
- **THEN** the form has OE1ABC, and the message says "Nicht gespeicherte Eingabe von … wiederhergestellt (steht im Formular)." (input of … that was not saved is restored, it is in the form)

### Requirement: An update does not lose input

Before the page changes to a new version, the tool SHALL store the draft and the Betrieb. If that fails, it SHALL hold the update and SHALL offer to copy the text. The operator can go on with "Trotzdem aktualisieren" (update anyway), which SHALL say what is lost.

Tests: `tests/e2e/offline-update.spec.mjs` ("a failed draft save holds the update back, keeps the input, and a retry updates", "confirm: a storage failure offers to copy the text and names what is lost").

#### Scenario: Update during a net

- **WHEN** a line is half typed and the operator starts the update
- **THEN** after the reload the form has the same input

### Requirement: Automatic copies of a log

The tool SHALL store a copy of the whole log after every tenth check-in and when the operator leaves the log. It SHALL keep the 5 newest copies. The operator SHALL be able to download each one as a backup file from the list "Gelöschte Zeilen und automatische Sicherungen" (deleted lines and automatic backups).

Tests: no test.

#### Scenario: Log with 20 check-ins

- **WHEN** the operator saves the 20th check-in
- **THEN** the list has a copy with 20 check-ins

### Requirement: Only one tab writes to a log

When a log is open in one tab, each other tab SHALL show it read-only, SHALL say why, and SHALL follow its changes. "Hier bearbeiten" (edit here) SHALL move the right to write to this tab, and the other tab SHALL become read-only. A browser that cannot do this SHALL show the notice "nur ein Tab pro Log!" (only one tab for each log).

Tests: no test.

#### Scenario: Second tab

- **WHEN** a log is open in a tab and the operator opens it in a second tab
- **THEN** the second tab says "Dieses Log ist in einem anderen Tab/Fenster geöffnet – hier nur Ansicht" (open in another tab, view only here) and its form is inactive

#### Scenario: Take over

- **WHEN** the operator presses "Hier bearbeiten" in the second tab
- **THEN** the second tab can write and the first tab says that another tab has taken over

### Requirement: The state of the storage is visible

The tool SHALL ask the browser to keep the data permanently and SHALL show the answer in the page header. If it must use the smaller storage of the browser (localStorage), a banner SHALL say it and SHALL advise frequent exports. Later it SHALL offer to move these records to the normal storage, without a change of records that are there.

Tests: `tests/e2e/storage.spec.mjs` ("fallback records are found and moved into IndexedDB without overwriting anything"). The notices: no test.

#### Scenario: Not permanent

- **WHEN** the browser refuses permanent storage
- **THEN** the header says "Speicher nicht dauerhaft – regelmäßig exportieren!" (storage not permanent, export regularly)

### Requirement: Old data stays usable

A new version of the tool SHALL open the logs of each older version with all lines and versions. Records with fields that did not exist then SHALL work without them.

Tests: `tests/confirm-backup.test.mjs` ("a well-formed backup, also an old one without optional fields, validates"); `tests/confirm-comments.test.mjs` ("old entries without `kind` are check-ins"). An upgrade of the stored database: no test.

#### Scenario: Log from the first version

- **WHEN** a line has no origin for its place and no type
- **THEN** the line is a check-in, and its place has no label for the origin

### Requirement: What a backup has

"Sichern (JSON)" SHALL write one log. "Alles sichern (JSON)" SHALL write all logs, also from the archive and the bin. Both SHALL write all lines, deleted lines and old versions. A backup SHALL NOT have drafts, automatic copies, the last places of the stations, or the callsign lists.

Tests: `tests/e2e/examples.spec.mjs` ("${name}: imports ${logs} logs; …"); `tests/confirm-comments.test.mjs` ("JSON backup round-trip …").

#### Scenario: Move to another computer

- **WHEN** the operator presses "Alles sichern (JSON)" and restores the file in an empty browser
- **THEN** all logs are there with their lines, numbers, deleted lines and versions

### Requirement: Restore never overwrites

"Wiederherstellen…" (restore) SHALL add the logs of a file. If a log, a line or a version with the same id exists already, the log SHALL come in as a copy. The copy SHALL have "(Import)" in its title. Stored logs SHALL NOT change. A file SHALL come in completely or not at all, and a message SHALL give the result.

Tests: `tests/confirm-backup.test.mjs` ("import: a line id that exists in another log makes a copy; …"); `tests/e2e/confirm.spec.mjs` ("importing a backup that reuses a line id …").

#### Scenario: Same file two times

- **WHEN** the operator restores the same backup two times
- **THEN** the first log is as it was, and there is a second one with "(Import)" in the title

### Requirement: A wrong file changes nothing

The tool SHALL check a file before it writes. It SHALL refuse a file that is not a backup, has an unknown version, or has wrong or double ids. It SHALL list what is wrong, up to 20 points (WCAG 2.2 SC 3.3.1). Old data with small faults SHALL come in with warnings.

Tests: `tests/confirm-backup.test.mjs` ("records that break identity or ownership are rejected", "old data that is odd but restorable validates with warnings"); `tests/e2e/confirm.spec.mjs` ("a malformed backup …").

#### Scenario: Faulty file

- **WHEN** a line in the file belongs to a log that the file does not have
- **THEN** the message names the line and says that nothing was changed, and the list of logs is as before

#### Scenario: Line without a time

- **WHEN** an old line has no time
- **THEN** it comes in with the time of its creation, and "Hinweise zur Sicherung" (notes about the backup) names it

### Requirement: Limits of a restore

The tool SHALL refuse a file above 50 MB, or with more than 200,000 lines and versions, before it writes, with a message (issue #15). A text of a line SHALL have no limit of its own.

Tests: `tests/resource-limits.test.mjs` ("confirm: too many records refuse the whole file, long texts import").

#### Scenario: File too large

- **WHEN** the operator chooses a file of 60 MB
- **THEN** the message names the file and the limit, and the tool writes nothing

### Requirement: A large backup has parts

A backup above the limits of one file SHALL be written as several files with "teil-N-von-M" (part N of M) in the name. A restore SHALL need all parts together, and SHALL write nothing if a part is missing, is there two times, or belongs to another backup. A backup above the limits of a set SHALL be refused before any download. Limits: [backup-parts](../backup-parts/spec.md).

Tests: `tests/backup-parts.test.mjs`; `tests/e2e/confirm.spec.mjs` ("a split export is …", "a split export beyond …").

#### Scenario: One part only

- **WHEN** the operator chooses 1 of 3 parts
- **THEN** the tool restores nothing and the message says that parts are missing

#### Scenario: Parts are downloaded

- **WHEN** the tool starts the download of 3 parts
- **THEN** it says how many downloads it started and asks the operator to check that all files arrived

### Requirement: Reminder to export

After 25 check-ins without an export the tool SHALL show a reminder in the log. CSV, ADIF and the JSON backup of the log in one file SHALL count as an export. KML, the summary, the printed log, a backup in parts and "Alles sichern (JSON)" SHALL NOT count.

Tests: no test.

#### Scenario: Reminder

- **WHEN** the log has 25 check-ins since the last CSV export
- **THEN** the header says "25 Zeilen seit letztem Export – jetzt sichern" (25 lines since the last export, save now)

### Requirement: The page says when it did not load

If the program of the page does not start, a banner SHALL say so and SHALL ask the operator to load the page again.

Tests: no test.

#### Scenario: Connection breaks at the first visit

- **WHEN** a script file does not arrive
- **THEN** the operator sees the banner, not a page that does not react
