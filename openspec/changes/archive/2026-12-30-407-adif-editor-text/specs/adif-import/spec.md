## MODIFIED Requirements

### Requirement: Files come from the picker or by drag and drop

The editor SHALL load one or more files from "add file(s)…" / "Datei(en) hinzufügen…" and files that the operator drops on the table area. The picker SHALL offer `.adi`, `.adif`, `.adx` and `.txt`. No file content SHALL leave the browser. (WCAG 2.5.7: the button is the alternative to the drag.)

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs`. Drag and drop: no test.

#### Scenario: An empty editor says what to do

- **WHEN** the editor has no log
- **THEN** the table area shows "drag & drop .adi / .adx file(s) here" / ".adi- / .adx-Datei(en) hierher ziehen" and "or click "add file(s)…". The editor adds the files to the current log. Nothing leaves the browser." / "oder „Datei(en) hinzufügen…“ klicken. Der Editor fügt die Dateien zum aktuellen Log hinzu. Nichts verlässt den Browser."

### Requirement: Resource limits

The editor SHALL refuse a file that goes past one of the limits in this requirement, in ADI and in ADX. It SHALL NOT cut a value or leave out QSOs to stay below a limit. The message SHALL name the file and the limit and SHALL say that the log is unchanged. The other files of the same load SHALL still load. (Issue #15; WCAG 3.3.3.)

Tests: `tests/adif-chunked.test.mjs` ("limits: …"); `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs` ("ADX limits …").

#### Scenario: The limits

- **WHEN** a file goes past a value in this table
- **THEN** the editor refuses it:

| Limit | Value |
| --- | ---: |
| size of one file | 50 MiB, checked before the file is read |
| QSOs in the log, with those that are there | 500,000 |
| field values in the log (QSOs times fields), with those that are there | 5,000,000 |
| one value | 100,000 characters after decoding |
| fields in one QSO | 5,000 |
| different field names, with those of the log | 1,000 |

#### Scenario: A value at the limit and one above it

- **WHEN** a file has a value of 100,000 characters, and another file has one of 100,001 characters
- **THEN** the first file loads, and the message for the second one names the field and the QSO

#### Scenario: One of two files is too large

- **WHEN** the operator adds a file of more than 50 MiB together with a small log
- **THEN** the small log loads
- **AND** the message for the large file gives its size and the limit and ends with "The log is unchanged. Split the file or remove what is not needed, and add it again." / "Das Log ist unverändert. Die Datei teilen oder Unnötiges entfernen und erneut hinzufügen."

### Requirement: A load changes the log in one step

The editor SHALL add the QSOs of all files in one step after the last file. After a cancel or an unexpected error, the log, the filters and the sort order SHALL be as before, also when some files were finished.

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs` ("cancelling a large ADX import …"), `tests/adif-chunked.test.mjs`.

#### Scenario: Cancel keeps the log

- **WHEN** the log has QSOs, the operator adds a large file and presses "Cancel"
- **THEN** the log has the same QSOs as before, and a message says "Import cancelled. The log is unchanged." / "Import abgebrochen. Das Log ist unverändert."
