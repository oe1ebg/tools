# adif-validation Specification

## Purpose

This spec says how the ADIF editor checks a log against ADIF 3.1.8. It also says what each issue code means, and how the page shows the result. Operators use the check before an upload to a log service or an award program. Thus the result must say what is wrong, where it is, and if the file is still valid.

Scope: ADIF editor, also as the single file `adif-editor.html`. The codes are stable: the tests and the help refer to them. The reasons for the design are in `design.md` of this capability.

Open: the table and the check read two kinds of ADI files differently. The first kind is a file that starts with a field tag and also has `<EOH>`. The second kind is an `<EOR>` without fields before it. This spec does not settle them. See the [proposal of change 245](../../changes/archive/2026-12-16-245-baseline-adif/proposal.md), conflicts 1 and 2.

## Requirements

### Requirement: Every log is checked against ADIF 3.1.8

The editor SHALL check each loaded file, and the log after each change, against ADIF 3.1.8. The editor SHALL check files that declare another version by the same rules. The check SHALL run in the browser, without network requests. (ADIF 3.1.8 III, IV.)

Tests: `tests/adif-validate.test.mjs`, `tests/adif-official.test.mjs`, `tests/adif-validate-snapshot.test.mjs`; `tests/adif-crosscheck.test.mjs` (two other tools; skips without them); `tests/e2e/adif.spec.mjs`.

#### Scenario: The official test QSOs

- **WHEN** the operator loads the official test QSOs of ADIF 3.1.8
- **THEN** the check finds no issue

### Requirement: Three severities decide the verdict

Each issue SHALL have one severity:

- error / Fehler: the log breaks the syntax or a rule of ADIF
- warning / Warnung: the log is valid, but a value is inconsistent, suspicious or not recommended
- info / Hinweis: a fact that other programs can handle differently

A log with one or more errors is invalid. Warnings and infos SHALL NOT make a log invalid. (Issue #56.)

Tests: `tests/adif-validate.test.mjs`; `tests/i18n.test.mjs` (German).

#### Scenario: Only warnings

- **WHEN** a log has a QSO with BAND `20m` and FREQ `7.1`, and no other issue
- **THEN** the log is valid, and the check reports `BAND_FREQUENCY_MISMATCH` as a warning

### Requirement: Issue codes are stable

The check SHALL report each issue with the code and the severity of the tables in the next four requirements. A code SHALL be the same in German and in English. Only the message is translated. The check SHALL report `UNKNOWN_FIELD`, `APP_FIELD_WITHOUT_TYPE` and `IMPORT_ONLY_FIELD` once for each field name, with the number of QSOs.

Tests: `tests/adif-validate.test.mjs`; `tests/i18n.test.mjs`. `IMPORT_ONLY_FIELD`: no test.

#### Scenario: Unknown field in many QSOs

- **WHEN** 200 QSOs have the field `MY_RADIO_CLUB`, which no USERDEF declares
- **THEN** the list has one `UNKNOWN_FIELD` for `MY_RADIO_CLUB`, with the number of QSOs

### Requirement: Structure of an ADI file

The check SHALL report errors in the structure of an ADI file: lengths, tags, header and the ends of QSOs. (ADIF 3.1.8 IV.A.) The codes for a refused ADX file are in [adif-adx](../adif-adx/spec.md).

Tests: `tests/adif-validate.test.mjs`, `tests/adif-crosscheck.test.mjs`. `NO_RECORDS`: no test.

#### Scenario: Codes for the structure

- **WHEN** a file has a case of this table
- **THEN** the check reports the code with this severity:

| Code | Severity | Meaning |
| --- | --- | --- |
| `UNRECOVERABLE_PARSE_ERROR` | error | the file is empty or has no field tag |
| `MALFORMED_FIELD` | error | `<` without `>`, a tag without a length, or a bad length or type |
| `TRUNCATED_FIELD` | error | the declared length goes past the end of the file |
| `FIELD_LENGTH_MISMATCH` | error | the length goes past the end of the file over a tag (the value is cut there), or it counts the line break after a one-line field |
| `FIELD_LENGTH_MISMATCH` | warning | text follows the value before the next tag, or the length ends in a tag. The value is read as declared |
| `MISSING_EOH` | error | header text without `<EOH>` |
| `DUPLICATE_EOH` | error | a second `<EOH>` |
| `MISSING_EOR` | error | fields after the last `<EOR>`. They are read as a QSO |
| `MALFORMED_RECORD` | error | `<EOR>` in the header |
| `HEADER_STARTS_WITH_TAG` | warning | the file starts with `<` and has an `<EOH>` |
| `LENGTHS_IN_BYTES` | warning | the lengths count UTF-8 bytes, not characters. Once for each file |
| `TAG_IN_VALUE` | warning | text in a value looks like a tag. It is a part of the value |
| `RECORD_END_IN_VALUE` | warning | the same with `<EOR>`: the usual sign of a length that is too long and hides the end of a QSO |
| `EMPTY_RECORD` | warning | `<EOR>` without fields |
| `NO_HEADER` | info | the file has no header |
| `NO_RECORDS` | info | the file has no QSO |

#### Scenario: File that is cut off

- **WHEN** a file ends in the middle of a value
- **THEN** the check reports `TRUNCATED_FIELD` or `FIELD_LENGTH_MISMATCH` as an error, and the QSOs before it are checked

### Requirement: Header, names and types of fields

The check SHALL report header fields, field names and data types that ADIF 3.1.8 does not define or does not permit at that place. (ADIF 3.1.8 III.C, IV.A.3 to IV.A.5, IV.B.2, IV.B.3.)

Tests: `tests/adif-validate.test.mjs`, `tests/adif-userdef.test.mjs`. `FIELD_NOT_IN_HEADER`, `INVALID_USERDEF`, `IMPORT_ONLY_FIELD`, the ADX severity of `APP_FIELD_TYPE_INCONSISTENT`: no test.

#### Scenario: Codes for the header and the fields

- **WHEN** a file has a case of this table
- **THEN** the check reports the code with this severity:

| Code | Severity | Meaning |
| --- | --- | --- |
| `DUPLICATE_FIELD` | error | a field two times in one QSO or in the header |
| `INVALID_ADIF_VERSION` | error | `ADIF_VER` is not three numbers with points, the second and third with one digit (`3.1.8`) |
| `UNSUPPORTED_ADIF_VERSION` | warning | the file declares a newer ADIF version than 3.1.8 |
| `MISSING_ADIF_VERSION` | info | the header has no `ADIF_VER` |
| `INVALID_USERDEF` | error | a USERDEF without a type, with bad syntax, or with the name of an ADIF field. In ADX also a missing declaration or a `FIELDID` that is not unique |
| `INVALID_APPLICATION_FIELD` | error | an `APP_` name that is not `APP_{PROGRAMID}_{FIELDNAME}` |
| `INVALID_DATATYPE_INDICATOR` | error | an unknown type letter |
| `TYPE_INDICATOR_MISMATCH` | warning | a type letter that is not the type of the field |
| `APP_FIELD_TYPE_INCONSISTENT` | warning in ADI, error in ADX | an `APP_` field with another type than at its first occurrence in the file. No indicator is M |
| `UNKNOWN_FIELD` | warning | not a field of ADIF 3.1.8, not `APP_` and not declared with USERDEF |
| `FIELD_NOT_IN_HEADER` | warning | a QSO field in the header |
| `HEADER_FIELD_IN_RECORD` | warning | a header field in a QSO |
| `APP_FIELD_WITHOUT_TYPE` | info | an `APP_` field without a type letter. Its value is checked as MultilineString |
| `IMPORT_ONLY_FIELD` | info | `GUEST_OP`, `VE_PROV` |

#### Scenario: Declared ADIF version

- **WHEN** one file declares `ADIF_VER` `3.2.0` and another one `3.1.10`
- **THEN** the first file has the warning `UNSUPPORTED_ADIF_VERSION`, and the second one the error `INVALID_ADIF_VERSION`

### Requirement: Values

The check SHALL report a value that does not have the form of its data type. It SHALL also report a value that is out of the range of its field or is not in its enumeration. (ADIF 3.1.8 III.A, III.B.)

Tests: `tests/adif-validate.test.mjs`, `tests/adif-official.test.mjs`, `tests/adif-crosscheck.test.mjs`. `LINE_BREAK_NOT_CRLF`: no test.

#### Scenario: Codes for values

- **WHEN** a QSO has a case of this table
- **THEN** the check reports the code with this severity:

| Code | Severity | Meaning |
| --- | --- | --- |
| `INVALID_DATATYPE` | error | `CREATED_TIMESTAMP`, an IOTA, POTA, SOTA or WWFF reference, or a Character value with the wrong form |
| `INVALID_CHARACTER` | error | a character that is not ASCII, or a line break in a one-line type |
| `INTL_FIELD_IN_ADI` | error | a field of an international type (`…_INTL`) in ADI |
| `INVALID_BOOLEAN`, `INVALID_NUMBER`, `INVALID_DATE`, `INVALID_TIME` | error | not the form of the data type. A date must be a real day from 1930 on |
| `NUMBER_OUT_OF_RANGE` | error, but info for `ANT_AZ` and `ANT_EL`, where ADIF makes such values import-only | below the minimum or above the maximum of the field |
| `INVALID_ENUM` | error | not in the enumeration. STATE, CNTY and their MY_ fields only where ADIF lists codes for the DXCC entity |
| `INVALID_GRIDSQUARE` | error | not a locator of 2, 4, 6 or 8 characters |
| `INVALID_LOCATION` | error | not `XDDD MM.MMM`, a wrong direction letter, or out of range |
| `IMPORT_ONLY_VALUE` | warning | a value that ADIF only lets programs import, such as MODE `C4FM` |
| `NONSTANDARD_ENUM_VALUE` | warning | a CONTEST_ID or SUBMODE outside the recommended list |
| `LINE_BREAK_NOT_CRLF` | info | a single CR or LF in a multiline value |

#### Scenario: State of the USA

- **WHEN** a QSO has DXCC `291` and STATE `XX`
- **THEN** the check reports the error `INVALID_ENUM` for STATE

### Requirement: Fields that depend on each other

The check SHALL report missing fields of a QSO, fields that do not agree with each other, and suspicious values.

Tests: `tests/adif-validate.test.mjs`, `tests/adif-validate-snapshot.test.mjs`.

#### Scenario: Codes for a QSO as a whole

- **WHEN** a QSO has a case of this table
- **THEN** the check reports the code with this severity:

| Code | Severity | Meaning |
| --- | --- | --- |
| `MISSING_QSO_FIELD` | warning | no CALL, QSO_DATE, TIME_ON, MODE, or neither BAND nor FREQ |
| `BAND_FREQUENCY_MISMATCH` | warning | FREQ is not in BAND, or FREQ_RX not in BAND_RX |
| `FREQUENCY_OUTSIDE_BANDS` | info | FREQ is in no ADIF band, and there is no BAND |
| `MODE_SUBMODE_MISMATCH` | warning | a SUBMODE of another MODE, or a SUBMODE without a MODE |
| `GRIDSQUARE_EXT_MISMATCH` | warning | GRIDSQUARE_EXT without a GRIDSQUARE of 8 characters, or the same for the MY_ fields |
| `INCOMPLETE_LOCATION` | warning | LAT without LON or the reverse, or the same for the MY_ fields |
| `DATE_IN_FUTURE` | warning | a date after today in UTC |
| `SUSPICIOUS_CITY_VALUE` | warning | a locator in QTH or MY_CITY, or in their `_INTL` fields |

#### Scenario: Locator in a city field

- **WHEN** a QSO has MY_CITY `JN88ee`
- **THEN** the check reports the warning `SUSPICIOUS_CITY_VALUE`, and the message asks if MY_GRIDSQUARE was meant

### Requirement: What the check does not cover

The check SHALL NOT report a wrong value in the cases of this requirement, so a log without issues can still have one. The editor SHALL NOT check an empty value in an ADI file. The editor SHALL check an empty value in ADX against the data type of its field.

Tests: `tests/adif-enum-options.test.mjs` (no list of counties for DXCC 291); the other cases: no test.

#### Scenario: Cases that are not checked

- **WHEN** a QSO has one of these:
  - a wrong CNTY for an entity without codes in the ADIF data (such as the USA)
  - a wrong USACA_COUNTIES
  - a wrong number of locators in VUCC_GRIDS
  - a CQ zone, an ITU zone or a continent that does not agree with DXCC
- **THEN** the check reports no issue for it

### Requirement: A broken QSO does not stop the check

The check SHALL give a result for every input. After a broken field or QSO it SHALL go on with the next one. The table and the check SHALL agree on where fields and QSOs end, so that an issue is at the correct row. The two open cases in the Purpose are exceptions.

Tests: `tests/adif-validate.test.mjs` ("validation continues …", "unrecoverable input …", "garbage never throws …"); `tests/adif-userdef.test.mjs` ("validator and parseADIFAuto agree …").

#### Scenario: Malformed second QSO

- **WHEN** the second of three QSOs has a malformed field
- **THEN** the check reports the error at QSO 2, and QSO 1 and QSO 3 are checked

### Requirement: Suspicious lengths are reported but not changed

When a declared length is possible but suspicious, the check SHALL read the value as declared and SHALL report a warning: `TAG_IN_VALUE`, `RECORD_END_IN_VALUE` or `FIELD_LENGTH_MISMATCH`. (ADIF 3.1.8 IV.A.1, IV.A.6; issue #12.)

Tests: `tests/adif-validate.test.mjs` ("tag-shaped text inside a value …"); `tests/adif-crosscheck.test.mjs`.

#### Scenario: Text after the value

- **WHEN** a file has `<CALL:5>OE1ABC`
- **THEN** CALL is `OE1AB`, and the check reports `FIELD_LENGTH_MISMATCH` as a warning

#### Scenario: End of record in a value

- **WHEN** a file has `<NOTES:20>literal <EOR> inside` and then the `<EOR>` of the QSO
- **THEN** the log has one QSO, is valid, and has the warning `RECORD_END_IN_VALUE`

### Requirement: The page shows a verdict

With a QSO in the log, the page SHALL show a verdict with a symbol and text, the number of errors, warnings and infos, the name of the file or "N files" / "N Dateien", and "checked against ADIF 3.1.8" / "geprüft gegen ADIF 3.1.8". It SHALL be a status message for screen readers. (WCAG 1.4.1, 4.1.3.)

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-i18n.spec.mjs`. More than one file, a log without a QSO: no test.

#### Scenario: The three verdicts

- **WHEN** the check is finished
- **THEN** the page shows the verdict of this table:

| State | English | German |
| --- | --- | --- |
| no error, no warning | ✓ ADIF valid | ✓ ADIF gültig |
| warnings, no error | ⚠ ADIF valid with warnings | ⚠ ADIF gültig, mit Warnungen |
| one or more errors | ✕ Invalid ADIF | ✕ Ungültiges ADIF |

#### Scenario: Two files

- **WHEN** the operator loads a file without issues and one with an error
- **THEN** the verdict is "✕ Invalid ADIF" / "✕ Ungültiges ADIF", and the line has a symbol for each file

### Requirement: After a change the current log is checked

Until the first change, the verdict SHALL be about the loaded files as they are. After a change the editor SHALL check the current log again. The editor SHALL check a log of ADI files as the ADI export writes it. The editor SHALL NOT check rows without a value. Sorting SHALL NOT change the issues of a QSO.

Tests: `tests/e2e/adif.spec.mjs` ("a large log loads fast, …", "adding a file while an edit …"). Rows without a value: no test.

#### Scenario: A change corrects the only error

- **WHEN** the only error of a log of ADI files is QSO_DATE `20260230`, and the operator changes it to a valid date
- **THEN** the verdict is "ADIF valid" / "ADIF gültig", and the line says "current log, as it would be exported" / "aktuelles Log, wie es exportiert würde"

#### Scenario: Umlaut in a log of ADI files

- **WHEN** the operator types `Grüße` in COMMENT of a log of ADI files
- **THEN** the check has no `INVALID_CHARACTER`, because it checks `Gruesse`
- **AND** the export still asks for a decision (see [adif-export](../adif-export/spec.md))

### Requirement: A changed log with an ADX file is checked by source

After a change of a log with an ADX file, the editor SHALL check each QSO with the format and field definitions of its file. The editor SHALL NOT convert the QSO for this check. The editor SHALL use the rules of ADX to check a row that the operator adds.

Tests: `tests/e2e/adif-adx.spec.mjs` ("ADX preserves Unicode, …", "colliding APP identities …"). Added rows: no test.

#### Scenario: Umlaut in an international field

- **WHEN** the operator types `Jürgen` in NAME_INTL of a QSO from an ADX file
- **THEN** the check reports no issue, and the line says "current log, ADI/ADX record semantics" / "aktuelles Log, ADI/ADX-Bedeutung der QSOs"

### Requirement: The result is always that of the current log

During a check the page SHALL accept input and SHALL show its progress with `aria-busy`. A newer change SHALL replace a check that runs. Adding a file to a changed log SHALL check the combined log. (Issue #15; WCAG 4.1.3.)

Tests: `tests/e2e/adif.spec.mjs` ("an edit during a re-check supersedes it …", "adding a file while an edit …"); `tests/adif-chunked.test.mjs` ("ChunkedSlot: …").

#### Scenario: Change during a check

- **WHEN** "checking… n %" / "prüfe… n %" shows and the operator changes another cell
- **THEN** the verdict that follows is about the log with both changes

### Requirement: The list of issues

"show issues" / "Befunde zeigen" SHALL open a list with a group for each file and QSO with issues. "hide issues" / "Befunde ausblenden" SHALL close it. The button SHALL have `aria-expanded` and the disclosure look of `accessible-ui`. Without issues the button SHALL be hidden. Each entry SHALL show the severity, the field, the message and the code. (WCAG 1.4.1, 3.3.1, 4.1.2; #369.)

Tests: `tests/e2e/adif.spec.mjs`, `tests/e2e/adif-i18n.spec.mjs`; `tests/adif-validate.test.mjs` (line and column).

#### Scenario: Issue of a loaded file

- **WHEN** QSO 2 of a loaded file has an invalid date and the operator opens the list
- **THEN** the group of QSO 2 has its callsign and its row, and the entry has the line and the column in the file

#### Scenario: The look follows the state

- **WHEN** the operator opens and closes the list, also after a change of language
- **THEN** the chevron points up while the list is open and down while it is closed, and the name is only "show issues" / "Befunde zeigen" or "hide issues" / "Befunde ausblenden"

### Requirement: Long list of issues

The list SHALL show at most 500 entries and SHALL then say how many more there are.

Tests: no test.

#### Scenario: 620 issues

- **WHEN** a log has 620 issues
- **THEN** the list ends with "… and 120 more (the list shows the first 500)." / "… und 120 weitere (die Liste zeigt die ersten 500)."

### Requirement: From an issue to its row

"row N" / "Zeile N" in the list SHALL remove only the filters that hide this QSO and SHALL move the focus to its row. The check after the deletion of a QSO SHALL remove the QSO from the list. (Until then an open list can have a button without effect. See the proposal of change 245, conflict 25.)

Tests: `tests/e2e/adif.spec.mjs` ("status and file filters; the issue list reveals a hidden QSO"); `tests/adif-filter.test.mjs` ("revealRecordFilter …"). A deleted QSO: no test.

#### Scenario: Hidden QSO

- **WHEN** a filter hides QSO 3 and the operator presses "row 3" / "Zeile 3"
- **THEN** the editor removes that filter, and the focus is in row 3 of the table

#### Scenario: Deleted QSO

- **WHEN** the operator deletes a QSO that is in the open list
- **THEN** its "row N" / "Zeile N" stays until the next check ends and does nothing, and then the QSO is not in the list
- **AND** when the operator opens the list between the deletion and the end of this check, it has "removed from the table" / "aus der Tabelle entfernt" for the QSO

### Requirement: Cells with issues are marked

A cell with an issue SHALL be marked in the colour of the worst severity. Its tooltip SHALL have the symbol, the message and the code. The row number SHALL show the worst error or warning of the row. With forced colours the cell SHALL have an outline. (The cell has no symbol or text for the severity, which WCAG 1.4.1 asks for. See the proposal of change 245, conflict 11.)

Tests: `tests/e2e/adif.spec.mjs` (an error cell). Tooltip, row number, outline: no test.

#### Scenario: Frequency and band do not agree

- **WHEN** a QSO has `BAND_FREQUENCY_MISMATCH`
- **THEN** the BAND cell and the FREQ cell are marked as a warning, and their tooltip has the message and the code

#### Scenario: Wrong value in a selection list

- **WHEN** a selection list has a value with the error `INVALID_ENUM`
- **THEN** the list has `aria-invalid`

### Requirement: The page says what the check is worth

"About ADIF compliance & validation" / "Über ADIF-Konformität und Prüfung" SHALL say what the check covers, what the severities mean, how the editor is tested (the official test QSOs, two other tools with their versions, the known differences), and from which commit this copy comes.

Tests: `tests/adif-compliance.test.mjs`; `tests/e2e/adif.spec.mjs` ("compliance panel …").

#### Scenario: Copy that CI built

- **WHEN** the operator opens the panel in a released copy
- **THEN** it shows the tag and links the commit, the checks of the commit and the run that built the copy

#### Scenario: Other copy

- **WHEN** the copy was built on a computer
- **THEN** the panel says "Local build (not built by CI)" / "Lokal gebaut (nicht von der CI)"
