# adif-import Specification

## Purpose

This spec says how the ADIF editor loads log files. It gives the formats and character encodings that the editor reads, and what the editor does with files that break the ADIF rules. It also gives the resource limits, and how a load shows its progress and stops. Operators load logs from many programs. A load must not lose data silently, and it must not change the log that is already in the editor when it fails.

Scope: ADIF editor, also as the single file `adif-editor.html`. The rules for ADX content are in [adif-adx](../adif-adx/spec.md), the check of a loaded file in [adif-validation](../adif-validation/spec.md).

Open: the table and the check read two kinds of ADI files differently. The first kind is a file that starts with a field tag and also has `<EOH>`. The second kind is an `<EOR>` without fields before it. This spec does not settle them. See the proposal of change 245, conflicts 1 and 2.

## Requirements

### Requirement: Files come from the picker or by drag and drop

The editor SHALL load one or more files from "add file(s)…" / "Datei(en) hinzufügen…" and files that the operator drops on the table area. The picker SHALL offer `.adi`, `.adif`, `.adx` and `.txt`. No file content SHALL leave the browser. (WCAG 2.5.7: the button is the alternative to the drag.)

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs`. Drag and drop: no test.

#### Scenario: An empty editor says what to do

- **WHEN** the editor has no log
- **THEN** the table area shows "drag & drop .adi / .adx file(s) here" / ".adi- / .adx-Datei(en) hierher ziehen" and "or click "add file(s)…". The editor adds the files to the current log. Nothing leaves the browser." / "oder „Datei(en) hinzufügen…“ klicken. Der Editor fügt die Dateien zum aktuellen Log hinzu. Nichts verlässt den Browser."

### Requirement: A load adds to the log

The editor SHALL add the QSOs of each loaded file after the QSOs of the log. A load SHALL NOT replace the log. When one file is loaded, the file name for the export SHALL become its name with the extension `.adi`. When more than one file is loaded at a time, the file name SHALL stay as it is.

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs`. The file name after a load of more than one file: no test.

#### Scenario: A second file is added

- **WHEN** the log has QSOs and the operator adds another file
- **THEN** the QSOs of the new file are after the QSOs of the log
- **AND** the fields that only the new file has are new columns

### Requirement: The content selects the format

The editor SHALL read a file as ADX when its root element is `ADX`, with or without a namespace prefix. The editor SHALL read a file as ADI when it has ADI fields. The name of the file SHALL NOT decide. The editor SHALL refuse a file with other XML content (code `ADX_STRUCTURE`). (ADIF 3.1.8 IV.A, IV.B; issue #24.)

Tests: `tests/adif-adx.test.mjs` ("content detection …"); `tests/e2e/adif-adx.spec.mjs`.

#### Scenario: Text before the root element

- **WHEN** an ADX file has a byte order mark, an XML declaration, comments or processing instructions before the root element
- **THEN** the editor reads it as ADX

#### Scenario: ADI content with the wrong extension

- **WHEN** the operator loads a file `wrong.adx` with the content `<CALL:3>ABC<EOR>`
- **THEN** the editor reads it as ADI, and the log gets one QSO

#### Scenario: XML that is not ADX

- **WHEN** the operator loads a file `log.adi` with the content `<root><entry>hi</entry></root>`
- **THEN** the editor does not load it and says "XML content is not an ADX document." / "Der XML-Inhalt ist kein ADX-Dokument."

### Requirement: ADI files that are not UTF-8 are read as Windows-1252

The editor SHALL read an ADI file as UTF-8. When the file is not valid UTF-8, the editor SHALL read it as Windows-1252 and SHALL say so. This does not apply to ADX.

Tests: no test.

#### Scenario: Log of an old Windows program

- **WHEN** an ADI file has the name `Jürgen` in Windows-1252
- **THEN** the cell shows `Jürgen`, and a message says "<file>: not UTF-8, read as Windows-1252." / "<file>: kein UTF-8, als Windows-1252 gelesen."

### Requirement: The declared length decides where a value ends

In ADI, a declared length that fits in the file SHALL always decide where the value ends. Text in a value that looks like a tag SHALL stay a part of the value. The editor SHALL ignore characters between a value and the next tag. (ADIF 3.1.8 IV.A.1, IV.A.6; issue #12.)

Tests: `tests/adif.test.mjs`; `tests/adif-userdef.test.mjs` ("validator and parseADIFAuto agree …", "a length ending inside …").

#### Scenario: End-of-record text in a note

- **WHEN** a QSO has the field `<NOTES:9>a <EOR> b`
- **THEN** NOTES has the value `a <EOR> b`, and the QSO does not end there

### Requirement: Only a length past the end of the file is cut

When a declared length goes past the end of the file, the editor SHALL cut the value at the first tag in that text. The editor SHALL say that it cut the value. Without a tag in that text, the value SHALL be the rest of the file.

Tests: `tests/adif-userdef.test.mjs`; `tests/adif-chunked.test.mjs` ("limits: the actual value counts …").

#### Scenario: Length past the end of the file

- **WHEN** a file has `<CALL:6>OE1ABC <NOTES:50>abc <EOR><CALL:6>OE3XYZ <EOR>` and no more text
- **THEN** the log has two QSOs, NOTES is `abc`, and a message says "… runs past the end of the file. The tool cut the value at the next tag." / "… reicht über das Dateiende hinaus. Das Tool hat den Wert am nächsten Tag abgeschnitten."

### Requirement: Lengths that count bytes are recognized

Many loggers count the length of a value in UTF-8 bytes, but ADIF counts characters. For an ADI file with characters outside ASCII, the editor SHALL find out for the whole file which of the two its lengths count. The editor SHALL read the file that way. When they count bytes, it SHALL say so. (ADIF 3.1.8 IV.A.1.)

Tests: `tests/adif.test.mjs` ("lengths counted in UTF-8 bytes …"), `tests/adif-userdef.test.mjs`, `tests/adif-chunked.test.mjs`.

#### Scenario: Name with an umlaut, counted in bytes

- **WHEN** a file has `<NAME:7>Jürgen<EOR><NAME:3>Max<EOR>`
- **THEN** the log has the names `Jürgen` and `Max`
- **AND** a message says "<file>: field lengths count UTF-8 bytes, not characters (as the program of the file writes them). The tool reads them that way." / "<file>: Die Feldlängen zählen UTF-8-Bytes, nicht Zeichen (so schreibt sie das Programm der Datei). Das Tool liest sie so."

### Requirement: ADI files with structure errors still load

The editor SHALL load the data of an ADI file that it can read, and SHALL say what it did with the rest. Field names are not case-sensitive. The editor SHALL show them in upper case. (ADIF 3.1.8 IV.A.2, IV.A.3, IV.A.6.)

Tests: `tests/adif.test.mjs` ("parseADIF: …"), `tests/adif-userdef.test.mjs`, `tests/adif-validate.test.mjs`.

#### Scenario: Errors and their messages

- **WHEN** a file has one of the errors in this table
- **THEN** the editor loads it and shows the message:

| In the file | What the editor does | Message |
| --- | --- | --- |
| header text without `<EOH>` | reads the whole file as QSOs | "no <EOH> tag found. The tool reads the entire file as records." / "kein <EOH> gefunden. Das Tool liest die ganze Datei als QSOs." |
| fields after the last `<EOR>` | reads them as the last QSO | "trailing fields after last <EOR>, appended as final record." / "Felder nach dem letzten <EOR>, als letztes QSO angefügt." |
| a header field with a length past `<EOH>` | reads it up to the next tag, keeps the other header fields | "header field … declares a length that runs past <EOH>; …" / "Das Header-Feld … gibt eine Länge an, die über <EOH> hinausreicht; …" |
| a field without a length | skips the field | "field <…> has no length, skipped." / "Das Feld <…> hat keine Länge, übersprungen." |
| a field two times in one QSO | uses the last value | none, but the check reports `DUPLICATE_FIELD` |

#### Scenario: File without a header

- **WHEN** a file starts with `<CALL:6>OE1ABC` and has no `<EOH>`
- **THEN** it loads without a message

### Requirement: Field definitions are kept

The editor SHALL keep what a file says about fields that ADIF does not define. These are the `USERDEF` declarations with their type, enumeration or range, and the data type of application-defined fields (`APP_…`). In an ADI file, the first occurrence of an `APP_` field SHALL decide its type. (ADIF 3.1.8 IV.A.4, IV.A.5; issue #12.)

Tests: `tests/adif-userdef.test.mjs`; `tests/e2e/adif-adx.spec.mjs`.

#### Scenario: Application-defined field without a type

- **WHEN** a file has `<APP_X_MEMO:4>` with the value `a`, a line break (CR LF) and `b`
- **THEN** the editor keeps the line break, because a field without a type indicator is MultilineString

### Requirement: Field definitions of more than one file are merged

When a loaded file defines a field in another way than the log, the editor SHALL keep the values of both and SHALL say so. The editor SHALL then check the combined log immediately. The choice of the definition for an export is in [adif-export](../adif-export/spec.md).

Tests: `tests/adif-userdef.test.mjs` ("mergeFieldDefs: …", "implicit APP_ types: …"); `tests/e2e/adif-adx.spec.mjs` ("mixed source …"). The immediate check: no test.

#### Scenario: Same type, other restriction

- **WHEN** one file declares `ANTENNA,{DIPOLE,YAGI}` and the next one `ANTENNA,{YAGI,LOOP}`
- **THEN** the log accepts `DIPOLE`, `YAGI` and `LOOP` for ANTENNA
- **AND** two ranges become one that covers both, and a restriction in only one of the files becomes no restriction

#### Scenario: Another type in the second file

- **WHEN** the first file declares `SWR` as a number and the second one as a string with the value `low`
- **THEN** the definition of the first file stays, the message names both types, and the list of issues has `INVALID_NUMBER` for the value `low`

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

### Requirement: A file with very many errors stays readable

For one file the editor SHALL keep at most 100,000 issues and 200 messages, and SHALL show at most 50 messages. The totals of the issues SHALL stay exact, and the editor SHALL say how many issues it does not show. The number of hidden messages SHALL be exact for up to 200 messages. (Above that it is too low. See the proposal of change 245, conflict 22.)

Tests: `tests/adif-chunked.test.mjs` ("maxIssues …", "limits: malformed input keeps few warnings …"). The limit of 50 messages: no test.

#### Scenario: 120 messages

- **WHEN** a file causes 120 messages
- **THEN** the page shows 50 of them and "70 more warning(s) not shown." / "70 weitere Warnung(en) nicht angezeigt."

#### Scenario: 1,000 messages

- **WHEN** an ADI file has 1,000 fields without a length
- **THEN** the page shows 50 messages and "151 more warning(s) not shown." / "151 weitere Warnung(en) nicht angezeigt.", although 950 are not shown

### Requirement: A file that the browser cannot read

When the browser cannot read a file, the editor SHALL say so and SHALL load the other files.

Tests: `tests/adif-chunked.test.mjs` ("limits: an unreadable file …").

#### Scenario: File removed after the choice

- **WHEN** the operator chooses two files and the first one cannot be read
- **THEN** the second file loads, and a message says "<file>: could not be read (…)" / "<file>: ließ sich nicht lesen (…)"

### Requirement: A load shows its progress

While files load, the editor SHALL show a progress bar in percent with the name of the file and the number of QSOs. Screen readers SHALL get the progress at most every 10 % and for each new file. (WCAG 4.1.2, 4.1.3.) The page SHALL accept input, and changes of cells SHALL stay.

Tests: `tests/e2e/adif.spec.mjs` ("a big import …"); `tests/adif-chunked.test.mjs`. The step of 10 %, changes during a load: no test.

#### Scenario: Large log

- **WHEN** the operator adds a log with tens of thousands of QSOs
- **THEN** "Loading file(s)" / "Lade Datei(en)" shows with the bar, and the table shows the log when the load is finished

### Requirement: A load can be cancelled

"Cancel" / "Abbrechen" SHALL have the focus when a load starts. The button and Esc SHALL cancel the load. Esc SHALL do so while the focus is in the progress box, in a cell or on no control. Esc SHALL NOT do so in another control. (WCAG 2.1.1, 2.4.3. That Esc in a cell cancels is a defect. See the proposal of change 245, conflict 21.)

Tests: `tests/e2e/adif.spec.mjs` ("cancelling a big import …", "Escape cancels …"). Esc in a cell or in another control: no test.

#### Scenario: Focus after a cancel

- **WHEN** the operator presses Esc while "Cancel" has the focus
- **THEN** the load stops, and the focus is on "add file(s)…"

#### Scenario: Esc in a cell

- **WHEN** files load and the operator presses Esc in a cell
- **THEN** the cell gets its old value, and the load is also cancelled
- **AND** when a list of suggestions is open in the cell, the first Esc only closes the list

### Requirement: A load changes the log in one step

The editor SHALL add the QSOs of all files in one step after the last file. After a cancel or an unexpected error, the log, the filters and the sort order SHALL be as before, also when some files were finished.

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs` ("cancelling a large ADX import …"), `tests/adif-chunked.test.mjs`.

#### Scenario: Cancel keeps the log

- **WHEN** the log has QSOs, the operator adds a large file and presses "Cancel"
- **THEN** the log has the same QSOs as before, and a message says "Import cancelled. The log is unchanged." / "Import abgebrochen. Das Log ist unverändert."

### Requirement: One load at a time

While files load or an export runs, the editor SHALL refuse more files and SHALL say why. While files load, "add file(s)…", "new", "clear…" and the export buttons SHALL be disabled.

Tests: `tests/e2e/adif.spec.mjs` ("new and clear wait while a file loads"). The refusals and the other buttons: no test.

#### Scenario: Second load

- **WHEN** a load runs and the operator drops another file on the table area
- **THEN** the running load continues, and a message says "An import is already running: wait for it, or cancel it, before adding more files." / "Ein Import läuft schon: abwarten oder abbrechen, dann weitere Dateien hinzufügen."

#### Scenario: Load during an export

- **WHEN** the dialog of an export is open and files come in
- **THEN** a message says "Finish or cancel the export before adding more files." / "Den Export erst abschließen oder abbrechen, dann weitere Dateien hinzufügen."

### Requirement: Each loaded file names its ADIF version

The editor SHALL show for each loaded file the ADIF version that its header declares, with "(ADX)" for an ADX file, or "version not declared" / "Version nicht angegeben". The editor SHALL load files of every declared version. (ADIF 3.1.8 II.A.)

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs`; `tests/adif-validate.test.mjs` ("… older-version imports"). "version not declared": no test.

#### Scenario: ADX file of an older version

- **WHEN** the operator loads `log.adx` with `<ADIF_VER>3.1.7</ADIF_VER>`
- **THEN** the line of files shows "log.adx: ADIF 3.1.7 (ADX)"
