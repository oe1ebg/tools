# adif-adx Specification

## Purpose

This spec says how the ADIF editor reads, checks and writes ADX, the XML form of ADIF. ADX keeps characters such as "ü" in the international fields, which ADI cannot. Operators load ADX logs, mix them with ADI logs and convert between the two, and nothing of the content must get lost without a question.

Scope: ADIF editor, also as the single file `adif-editor.html`. What applies to both formats (limits, progress, cancel, list of issues, decisions before an export) is in [adif-import](../adif-import/spec.md), [adif-validation](../adif-validation/spec.md) and [adif-export](../adif-export/spec.md). The reasons for the design are in `design.md` of this capability. Source: issue #24.

## Requirements

### Requirement: A wrong ADX file is refused as a whole

The editor SHALL load no QSO of an ADX file that has one of the errors in this requirement. A message SHALL give the code and the cause. Other files of the same load SHALL still load. (ADIF 3.1.8 IV.B.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("malformed/prohibited XML …"); `tests/adif-adx.test.mjs` ("content detection …"). The codes as text: no test.

#### Scenario: The codes

- **WHEN** an ADX file has a cause of this table
- **THEN** the editor refuses it with "<file>: not loaded (<code>): … Existing records are unchanged." / "<file>: nicht geladen (<code>): … Die vorhandenen QSOs sind unverändert.":

| Code | Cause | ADIF 3.1.8 |
| --- | --- | --- |
| `ADX_ENCODING` | the file is not UTF-8, or it declares another encoding | IV.B |
| `ADX_XML_SYNTAX` | the XML is malformed or cut off | IV.B |
| `ADX_PROHIBITED_XML` | a DOCTYPE or an entity declaration after the start of the root `ADX` | IV.B.1 |
| `ADX_STRUCTURE` | the root is not `ADX`; a DOCTYPE before the root (with the text "XML content is not an ADX document."; see the proposal of change 245, conflict 23); not one `HEADER` and then one `RECORDS`; something else than `RECORD` in `RECORDS`; text directly in `ADX`, `HEADER` or `RECORDS`; element or attribute names that are not in upper case; an unknown or a double attribute; `APP` in the header | IV.B |
| `ADX_FIELD_CONTENT` | an element or a CDATA section in a field | IV.B.1 |

#### Scenario: Text directly in a RECORD

- **WHEN** a RECORD has text that is not in a field
- **THEN** the file loads without this text, and no message or issue says so (see the proposal of change 245, conflict 24)

#### Scenario: Bad and good file together

- **WHEN** the operator adds `bad.adx`, which is cut off in the middle, together with `valid.adx`
- **THEN** the QSOs of `valid.adx` are in the log, and a message says that `bad.adx` is not loaded

### Requirement: Errors in fields do not refuse the file

An ADX file with a correct structure SHALL load, also when fields or declarations have errors. These errors SHALL be in the list of issues. When a field is two times in one QSO, the editor SHALL use the last value. (ADIF 3.1.8 IV.B.2, IV.B.3.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("native ADX mapping …"): `DUPLICATE_FIELD`. The other codes: no test.

#### Scenario: Callsign two times

- **WHEN** a RECORD has CALL `A` and then CALL `B`
- **THEN** the row shows `B`, and the list has the error `DUPLICATE_FIELD`

#### Scenario: Wrong declaration

- **WHEN** a file has one of these errors:
  - a USERDEF has no unique positive `FIELDID`, no unique name or no valid `TYPE`
  - a USERDEF has both `ENUM` and `RANGE`
  - a RECORD uses a name without a declaration
- **THEN** the file loads, and the list has the error `INVALID_USERDEF`

#### Scenario: Wrong application-defined field

- **WHEN** an `APP` element has no `PROGRAMID` or `FIELDNAME`, or an unknown `TYPE`
- **THEN** the file loads, and the list has the error `INVALID_APPLICATION_FIELD` or `INVALID_DATATYPE_INDICATOR`

### Requirement: XML constructs without ADIF content are ignored

The editor SHALL ignore namespace prefixes, comments and processing instructions. It SHALL decode the predefined entities and numeric character references. It SHALL NOT load a style sheet, a schema or any other resource that the file names. (ADIF 3.1.8 IV.B.1.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("native ADX mapping …", "stylesheet processing instructions are ignored without requesting resources").

#### Scenario: File with a style sheet

- **WHEN** an ADX file names a style sheet on another server
- **THEN** the file loads, and the browser sends no request

### Requirement: Characters outside ASCII only in international types

In ADX, only fields of an international type (such as `NAME_INTL`, or a user-defined or application-defined field of type `I` or `G`) SHALL accept characters outside ASCII. In another field the check SHALL report `INVALID_CHARACTER`. (ADIF 3.1.8 III.A, IV.B.)

Tests: `tests/adif-adx.test.mjs` ("format-aware semantics …"); `tests/e2e/adif-adx.spec.mjs` ("ADX preserves Unicode, …").

#### Scenario: Name with an umlaut

- **WHEN** an ADX log has NAME_INTL `Jürgen` and NAME `Jürgen`
- **THEN** only NAME has an error

### Requirement: Application-defined fields keep their identity

ADX gives the program name and the field name in two attributes. ADI joins them to one name. The editor SHALL show the field as `APP_{PROGRAMID}_{FIELDNAME}` and SHALL keep the two names and the type for each QSO. An ADX export SHALL write them as they were. Without a type the field is MultilineString. (ADIF 3.1.8 IV.A.4, IV.B.2.)

Tests: `tests/e2e/adif-adx.spec.mjs` ("APP components …", "different source APP …").

#### Scenario: Program name with an underscore

- **WHEN** a QSO has the field `Z` of the program `X_Y`
- **THEN** the column is `APP_X_Y_Z`, and the ADX export has `PROGRAMID="X_Y" FIELDNAME="Z"`

### Requirement: Two application-defined fields with the same joined name

When two fields of one file have the same joined name, each SHALL have its own column. The field whose program name has no underscore SHALL keep the joined name. Without such a field, the first one in sorted order SHALL keep the joined name. Each other field SHALL have a longer name. The longer name SHALL be in the header of a CSV export and SHALL NOT be in an ADI or ADX export.

Tests: `tests/e2e/adif-adx.spec.mjs` ("colliding APP identities …"). The sorted order and the CSV header: no test.

#### Scenario: Field Z of X_Y and field Y_Z of X

- **WHEN** a QSO has the field `Z` of program `X_Y` with `3` and the field `Y_Z` of program `X` with `text`
- **THEN** the table has the column `APP_X_Y_Z` with `text` and the column `APP_X_Y_Z [3:X_Y1:Z]` with `3`, and a CSV export has the same two names
- **AND** the ADX export has both fields with their own program name, type and value

### Requirement: The ADX file

An ADX export SHALL be UTF-8 with the root `ADX`, a new header and all QSOs. The export of a log without errors SHALL follow the official export schema. QSOs without fields and fields without a value SHALL stay. The header SHALL have `ADIF_VER` `3.1.8`, the program name, the time in UTC and the USERDEF declarations. (ADIF 3.1.8 IV.B, V.A.)

Tests: `tests/adif-adx.test.mjs` (schema; skips without lxml, CI requires it); `tests/e2e/adif-adx.spec.mjs`, `tests/e2e/offline.spec.mjs`.

#### Scenario: Official test QSOs as ADX

- **WHEN** the operator loads the official ADX test QSOs and exports them as ADX
- **THEN** each value is the same after the next import

#### Scenario: Empty QSO

- **WHEN** an ADX file has an empty RECORD and the operator exports ADX
- **THEN** the new file has the empty RECORD

### Requirement: Special characters in ADX

An ADX export SHALL escape characters that have a meaning in XML. It SHALL write a CR as `&#13;`, so that a line break is the same after the next import. When a field of an international type has a character that XML does not allow, the export SHALL stop before the download. The export SHALL say so in this case. In another field such a character needs a decision.

Tests: `tests/adif-adx.test.mjs` ("ADX escaping, …"); `tests/e2e/adif-adx.spec.mjs`. Characters that XML does not allow: no test.

#### Scenario: Control character in an international field

- **WHEN** NOTES_INTL has a control character that XML does not allow
- **THEN** no file is saved, and the dialog says "Export stopped: An exported value contains a character forbidden in XML. …" / "Export abgebrochen: Ein exportierter Wert enthält ein in XML verbotenes Zeichen. …"

#### Scenario: Control character in an ordinary field

- **WHEN** NOTES has `a`, a control character and `b`
- **THEN** the dialog asks whether to convert the value to `a?b` or to omit the field, and the export then completes

### Requirement: Conversion between ADI and ADX

Values and field definitions that both formats can hold SHALL be the same after a conversion between ADI and ADX. What the other format cannot hold needs a decision (see [adif-export](../adif-export/spec.md)).

Tests: `tests/e2e/adif-adx.spec.mjs` ("typed, representable values …", "official ADX parses …"); `tests/adif-adx.test.mjs` ("official ADI conversion …").

#### Scenario: From ADI to ADX and back

- **WHEN** the operator saves a log with typed user-defined fields as ADX, loads it, and saves it as ADI
- **THEN** the values, the types, the enumerations and the ranges are the same as at the start

#### Scenario: What is not kept

- **WHEN** the operator loads a file and exports it in one of the formats
- **THEN** the new file does not keep:
  - the layout
  - the order of attributes
  - namespace prefixes
  - comments and processing instructions
  - the free text and the program information of the header
  - the numbers of the USERDEF declarations
