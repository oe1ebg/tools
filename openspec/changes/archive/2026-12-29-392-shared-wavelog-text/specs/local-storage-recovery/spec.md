## MODIFIED Requirements

### Requirement: Two tabs do not overwrite each other

Writes of two tabs SHALL run one after the other. If another tab changed a record after this tab read it, a tool that checks this SHALL write nothing. The record of the other tab SHALL stay. What the page then offers is in the spec of the tool.

Tests: `tests/storage.test.mjs` ("two instances on one storage (two tabs) never take the same number", "compare-and-set: getUnchanged() in atomic(), ConflictError, nothing written", "without Web Locks a journal of another tab is never overwritten").

#### Scenario: Two tabs save at the same time

- **WHEN** two tabs of the same operation save a new message at the same time
- **THEN** the two messages have different numbers

#### Scenario: Another tab is writing

- **WHEN** the tool uses localStorage, the browser cannot lock it, and another tab writes without a pause
- **THEN** the tool refuses the write with "Ein anderer Tab benutzt gerade den Speicher – bitte gleich noch einmal versuchen" ("another tab uses the storage now – please try again in a moment")

### Requirement: An older tab delays a new version of the data

If another tab still uses an older version of the database, the tool SHALL wait and SHALL say so. It SHALL NOT change to localStorage. It SHALL continue by itself when the other tab is closed or loaded again.

Tests: `tests/e2e/storage.spec.mjs` ("a blocked upgrade waits for the other tab instead of switching to localStorage").

#### Scenario: An old tab is open

- **WHEN** a new version of the tool opens while a tab with the old version is open
- **THEN** it shows "Warte auf die Datenbank: Ein anderer Tab dieses Tools hat noch eine ältere Version offen. Bitte jenen Tab schließen oder neu laden. Dann geht es hier von selbst weiter." ("Waiting for the database: another tab of this tool still has an older version open. Close or reload that tab, then this page continues by itself.")
- **AND** Netlog has this text in German and English

### Requirement: A tab that lost the database says so

If a newer version takes the database, the old tab SHALL let it go. It SHALL say that nothing can be saved here any more and SHALL offer "Neu laden" ("reload"). An older version SHALL NOT change data that a newer version wrote.

Tests: `tests/e2e/storage.spec.mjs` ("an open connection gives way to a newer version and reports it"); `tests/e2e/netlog.spec.mjs` ("a database of a newer version is left alone: memory mode, the records stay").

#### Scenario: Newer version in another tab

- **WHEN** another tab opens a newer version of the tool
- **THEN** this tab shows "Ein anderer Tab mit einer neueren Version hat die Datenbank übernommen. Diese Seite kann nichts mehr speichern. Bitte diese Seite neu laden." ("Another tab with a newer version took the database. This page cannot save anything any more. Please reload this page.")
