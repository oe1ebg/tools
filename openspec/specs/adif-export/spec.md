# adif-export Specification

## Purpose

This spec says how the ADIF editor writes the log to a file. The formats are ADI, ADX, CSV for spreadsheets, and the CSV that the SOTA database imports. Operators upload these files to log services. Thus an export must have the whole log and must not change a value without a decision of the operator.

Scope: ADIF editor, also as the single file `adif-editor.html`. The rules that only ADX has are in [adif-adx](../adif-adx/spec.md). The exports of Confirm and Netlog have their own specs. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: An export has the whole log

Each export SHALL write all QSOs of the log, also when a filter hides some of them. It SHALL use the value of a cell that the operator is still editing. The SOTA CSV has its own selection of QSOs.

Tests: `tests/e2e/adif.spec.mjs` ("field condition: …", "filters the large official log …", "a select changed and exported …").

#### Scenario: Export with an active filter

- **WHEN** a filter shows 3 of 50 QSOs and the operator presses "export .adi" / ".adi exportieren"
- **THEN** the file has 50 QSOs

#### Scenario: Export from a cell

- **WHEN** the operator changes a value and exports with the focus still in that cell
- **THEN** the file has the new value

### Requirement: Order of the fields and the QSOs

The fields SHALL be in the order of their first appearance in the loaded files, with added fields last. The order of the columns in the table SHALL NOT change the file. The QSOs SHALL be in the order of the log. Sorting the table changes this order.

Tests: `tests/e2e/adif.spec.mjs` ("core fields first in the table …"). The order after sorting: no test.

#### Scenario: Sorted log

- **WHEN** the operator sorts the table by CALL and exports ADI
- **THEN** the QSOs in the file are in the order of CALL

### Requirement: The header of an ADI file

An ADI export SHALL have a new header with these parts:

- a line of text
- `PROGRAMID`
- `ADIF_VER` `3.1.8`
- the time of the export in UTC
- the declarations of the user-defined fields
- `<EOH>`

The declarations SHALL keep their order and SHALL get new numbers from `USERDEF1`, also those that no QSO uses. The export SHALL NOT write other content of the loaded headers. (ADIF 3.1.8 IV.A.3, IV.A.5.)

Tests: `tests/adif.test.mjs`, `tests/adif-userdef.test.mjs`; `tests/e2e/adif-adx.spec.mjs`.

#### Scenario: Two files with user-defined fields

- **WHEN** the log has one file with `USERDEF1` ANTENNA and one with `USERDEF1` RIGNAME
- **THEN** the header of the export has ANTENNA as `USERDEF1` and RIGNAME as `USERDEF2`

### Requirement: The fields of an ADI file

The export SHALL write each value with its length in characters, and each QSO SHALL end with `<EOR>`. The export SHALL write a data type indicator only for fields that ADIF does not define and no USERDEF declares. The export SHALL NOT write a field without a value, except an empty field of an ADX file. (ADIF 3.1.8 IV.A.1, IV.A.4, IV.A.6.)

Tests: `tests/adif.test.mjs`, `tests/adif-userdef.test.mjs`, `tests/adif-official.test.mjs`, `tests/adif-crosscheck.test.mjs`; `tests/e2e/adif-adx.spec.mjs`.

#### Scenario: Round trip of the official test QSOs

- **WHEN** the operator loads the official test QSOs and exports them as ADI
- **THEN** the check finds no issue in the new file, and each value is the same as before

#### Scenario: Application-defined number

- **WHEN** a file had `<APP_X_RATING:1:N>5`
- **THEN** the export has `<APP_X_RATING:1:N>5`

#### Scenario: Empty field of an ADX file

- **WHEN** a QSO of an ADX file has an empty NAME
- **THEN** the ADI export has `<NAME:0>`

### Requirement: The characters of an ADI file

An ADI file SHALL have ASCII characters only. A line break SHALL be CR LF in fields of a multiline type and SHALL become a blank in other fields. The export SHALL remove blanks at the start and the end of a value. Each of these changes needs the decision of the operator (see the next requirements). (ADIF 3.1.8 III.A, IV.A.1.)

Tests: `tests/adif.test.mjs` ("editor ADI export …"), `tests/adif-userdef.test.mjs`, `tests/adif-validate-snapshot.test.mjs`.

#### Scenario: Characters outside ASCII

- **WHEN** the operator approves the conversion of `Grüße, José 😀`
- **THEN** the file has `Gruesse, Jose ??`

### Requirement: A change of the data needs a decision

When an ADI or ADX export cannot keep something as it is, a dialog SHALL ask for a decision for each field. No download of the log SHALL start before that. No option SHALL be preselected. The export button of the dialog SHALL be disabled until each field has a decision. An ADI export writes import-only fields and values without a question. (Issue #24.)

Tests: `tests/adif-adx.test.mjs`; `tests/e2e/adif-adx.spec.mjs`.

#### Scenario: What needs a decision

- **WHEN** the log has a case of this table
- **THEN** the dialog offers the options:

| What the export cannot keep | Format | Options |
| --- | --- | --- |
| files declare a field with different types | both | use the first, use the last, declare as multiline text, omit the field |
| a declaration has no usable type | both | declare as multiline text, omit the field |
| a declaration changes when it is written in ASCII | ADI | approve the conversion, omit the field |
| a value changes: characters outside ASCII, blanks at the ends, line breaks | ADI | approve the conversion, omit the field |
| a field of an international type that has an ordinary field (NAME_INTL and NAME) | ADI | map and keep the existing values, map and replace them, omit the field |
| another value of an international type | ADI | approve the conversion, omit the field |
| an application-defined field whose name ADI cannot keep | ADI | write it under the ADI name, omit it. Only omit when there is no ADI name |
| a QSO without fields, from an ADX file | ADI | omit it |
| a field that ADIF does not define and no file declares | ADX | declare as text, omit the field |
| an import-only field or value | ADX | omit it |
| a header field in a QSO | ADX | omit it |
| characters outside ASCII or control characters in an ordinary type | ADX | approve the conversion, omit the field |

#### Scenario: Umlaut in a comment

- **WHEN** COMMENT of one QSO is `Grüße` and the operator exports ADI
- **THEN** no download starts, the dialog "Export ADI" / "ADI exportieren" shows `Grüße` → `Gruesse` with the two options, and "Export with these choices" / "Mit dieser Wahl exportieren" is disabled

#### Scenario: Nothing to decide

- **WHEN** the export keeps all data and the check finds no error
- **THEN** the download starts without a question

### Requirement: The dialog shows what a decision is about

For each field the dialog SHALL show the number of cases, the reason and up to three examples with the value before and after. "Download complete affected list" / "Vollständige Liste der Betroffenen herunterladen" SHALL save all cases.

Tests: `tests/e2e/adif-adx.spec.mjs` (reasons). The examples and the list: no test.

#### Scenario: Many cases

- **WHEN** 40 QSOs have an umlaut in NAME
- **THEN** the dialog shows "NAME: 40 affected item(s)" / "NAME: 40 betroffene(r) Eintrag/Einträge" with three examples, and the file `adif-export-effects.json` has all 40

### Requirement: New effects of a decision

After the decisions the editor SHALL check the copy of the log again, and SHALL ask again when a decision has a new effect. In an ADI export, "Export ADX instead" / "Stattdessen ADX exportieren" SHALL start again with the original log.

Tests: `tests/adif-adx.test.mjs` ("… type decisions are re-preflighted"); `tests/e2e/adif-adx.spec.mjs` ("switching to ADX …").

#### Scenario: Keep the characters

- **WHEN** the dialog of an ADI export asks about NAME_INTL and the operator presses "Export ADX instead"
- **THEN** the ADX file has the value of NAME_INTL with all characters

### Requirement: Decisions change only the exported copy

The decisions SHALL change only the file that is written. The log in the editor SHALL stay as it is.

Tests: `tests/adif-adx.test.mjs` ("… preserves the original …"); `tests/e2e/adif-adx.spec.mjs`.

#### Scenario: The table after a conversion

- **WHEN** the operator approves the conversion of `Grüße` and the download starts
- **THEN** the cell still shows `Grüße`

### Requirement: A log with errors can be exported after a question

The editor SHALL check the copy that it is about to write. When the check finds errors, the dialog SHALL give their number and a list of at most 20. The export SHALL then start only after the operator approves it. Warnings SHALL NOT stop an export. After the download starts, a message SHALL give the errors, the warnings and the conversions, when there are any.

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs`. The limit of 20: no test.

#### Scenario: Wrong date

- **WHEN** a QSO has an invalid date and the operator exports ADI
- **THEN** the dialog lists the error, and the file is saved only after "Export with reported validation errors" / "Mit den gemeldeten Prüffehlern exportieren"
- **AND** a message starts with "Exported ADI: 1 error(s)" / "ADI exportiert: 1 Fehler"

### Requirement: The export dialog can be cancelled

The dialog SHALL be modal. "Cancel" / "Abbrechen" SHALL have the focus when it opens, and Esc SHALL cancel. After a cancel or an error no log file SHALL be saved, and the log and its state "not exported" SHALL be as before. The focus SHALL then be on the export button. (WCAG 2.1.2, 2.4.3.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("cancelling loss decisions …").

#### Scenario: Cancel with Esc

- **WHEN** the dialog asks for a decision and the operator presses Esc
- **THEN** the dialog closes, no file is saved, the focus is on the export button, and the browser still asks before the page closes

#### Scenario: Error during an export

- **WHEN** the export stops with an error
- **THEN** the dialog says "Export stopped: …. No log download started. The editor data is unchanged." / "Export abgebrochen: …. Kein Download des Logs gestartet. Die Daten im Editor sind unverändert."

### Requirement: CSV for spreadsheets

"export .csv" / ".csv exportieren" SHALL write a header row with all columns of the log and a row for each QSO, with empty cells. The format SHALL be UTF-8 with a byte order mark, commas, CR LF, and quotes as in RFC 4180. It SHALL write the stored values, so a date is `20260901`.

Tests: `tests/adif.test.mjs` ("serializeCSV: …"); `tests/e2e/adif.spec.mjs`.

#### Scenario: Comment with a comma

- **WHEN** COMMENT is `tnx, 73`
- **THEN** the cell in the file is `"tnx, 73"`

### Requirement: CSV values do not run as formulas

A value or a field name that a spreadsheet can run as a formula SHALL get a leading `'` in the CSV file. A message SHALL say how many. Numbers such as `-10` SHALL stay as they are.

Tests: `tests/csv-export.test.mjs`. The message: no test.

#### Scenario: Value that looks like a formula

- **WHEN** COMMENT is `=1+1`
- **THEN** the CSV file has `'=1+1`, and the ADI file has `=1+1`

### Requirement: CSV for the SOTA database

"export SOTA csv" / "SOTA-CSV exportieren" SHALL write the V2 format of the SOTA database, one line for each QSO in the order of date and time. With "activator" / "Aktivierer" it SHALL write the QSOs that have MY_SOTA_REF, with "chaser" / "Jäger (Chaser)" those that have SOTA_REF. The order of the log SHALL NOT change.

Tests: `tests/adif.test.mjs` ("serializeSotaCsv: …"). OPERATOR and NOTES: no test.

#### Scenario: Activation log

- **WHEN** 4 of 10 QSOs have MY_SOTA_REF and the operator exports with "activator" / "Aktivierer"
- **THEN** the file has 4 lines with these columns: `V2`, STATION_CALLSIGN (else OPERATOR), MY_SOTA_REF, the date as `DD/MM/YYYY`, the time as `HHMM`, BAND, MODE, CALL, SOTA_REF, COMMENT (else NOTES)

### Requirement: SOTA values have no commas and line breaks

The importer of SOTA knows no quotes. Thus a comma in a value SHALL become `;`, and line breaks and other control characters SHALL become one blank. A message SHALL say how many values changed. Values SHALL NOT get a leading `'`.

Tests: `tests/csv-export.test.mjs` ("SOTA CSV: …"). The message: no test.

#### Scenario: Comma in a comment

- **WHEN** the comment of a QSO is `tnx, 73`
- **THEN** the line ends with `tnx; 73`

### Requirement: Names of the files

ADI, ADX and CSV files SHALL have the name in the field "export filename" / "Dateiname für den Export", with the extension of the format. The SOTA files SHALL have the names `sota-activator.csv` and `sota-chaser.csv`.

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-adx.spec.mjs` (ADI, ADX). CSV and SOTA: no test.

#### Scenario: ADX from an ADI file

- **WHEN** the field has `contest.adi` and the operator exports ADX
- **THEN** the file is `contest.adx`

### Requirement: The state "not exported"

After an ADI, ADX or CSV export the log SHALL count as exported, so the page closes without a question. A SOTA export has only a part of the log and SHALL NOT change this.

Tests: no test.

#### Scenario: Only a SOTA file was saved

- **WHEN** the operator changes a cell, exports the SOTA CSV and then closes the page
- **THEN** the browser asks before it closes the page

### Requirement: When the export buttons are active

The ADI and ADX buttons SHALL be active when a file is loaded, also without a QSO. The CSV and SOTA buttons SHALL need a QSO.

Tests: `tests/e2e/adif-adx.spec.mjs` ("header-only ADX files …"). CSV and SOTA: no test.

#### Scenario: File with only a header

- **WHEN** the operator loads an ADX file with USERDEF declarations and no RECORD
- **THEN** the ADX export has these declarations and no QSO
