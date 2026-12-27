# csv-export Specification

## Purpose

Operators open a CSV in a spreadsheet and send it to others. A name or a note from another person must not run there as a formula, and numbers must stay numbers.

Scope: each CSV file for a spreadsheet, from Confirm, Notfunk, Netlog, the ADIF editor and the place lists. Columns, separators and encoding are in the specs of the tools, for example [confirm-export](../confirm-export/spec.md), [notfunk-book](../notfunk-book/spec.md), [adif-export](../adif-export/spec.md) and [named-places](../named-places/spec.md). The API is in `tools/shared/README.md`, "CSV exports". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: A text is not run as a formula

In a CSV file for a spreadsheet, a text that a spreadsheet can read as a formula SHALL get a `'` in front. The spreadsheet then shows it as text. This is a text that starts with `=`, `+`, `-` or `@`, also after blanks or control characters. This is also a text that starts with a tab or a CR. (Issue #12; OWASP, "CSV Injection".)

Tests: `tests/csv-export.test.mjs` ("csvIsFormula / csvGuard: formula starts guarded, plain numbers and text unchanged").

#### Scenario: Texts with and without the sign

- **WHEN** a cell has one of these texts
- **THEN** the file has the text in the second column:

| Text | In the file |
| --- | --- |
| `=HYPERLINK("x")` | `'=HYPERLINK("x")`, then in quotation marks |
| ` =1+1` (with a blank first) | `' =1+1` |
| `-2+3` | `'-2+3` |
| `@SUM(A1)` | `'@SUM(A1)` |
| `OE1ABC` | `OE1ABC` |

### Requirement: Plain numbers stay numbers

A text that is only a number SHALL stay as it is, so a spreadsheet can calculate with it. A number has an optional sign, digits, and an optional decimal point or decimal comma.

Tests: `tests/csv-export.test.mjs` ("csvIsFormula / csvGuard: formula starts guarded, plain numbers and text unchanged", "confirmation log CSV: formula cells guarded, numbers unchanged, stats").

#### Scenario: Negative numbers

- **WHEN** cells have `-10`, `+5`, `-3.5` and `-3,5`
- **THEN** the file has the same texts without a `'`

### Requirement: Column names follow the same rule

A column name SHALL get the `'` too, because the ADIF editor takes its column names from imported files.

Tests: `tests/csv-export.test.mjs` ("ADIF editor CSV: values and imported field names guarded, ADI stays raw").

#### Scenario: Field name of an imported file

- **WHEN** an imported file has a field with the name `=CMD`
- **THEN** the name of the column in the CSV is `'=CMD`

### Requirement: Quotation marks

After the `'`, the tool SHALL put a cell that has the separator, a `"`, a CR or an LF in quotation marks. The tool SHALL double each `"` in that cell. Rows SHALL end with CR LF. The separator, the character encoding and the columns are in the spec of each tool.

Tests: `tests/csv-export.test.mjs` ("csvSafeCell: guard first, then quoting; stats count the guarded cells"); `tests/netlog-statsexport.test.mjs` ("escaping: separator, quotes, line breaks and formula starts in a name or series").

#### Scenario: Formula with a separator

- **WHEN** the separator is `;` and a cell has `=A1;"x"`
- **THEN** the file has `"'=A1;""x"""`

### Requirement: Which files follow the rule

Each CSV file for a spreadsheet SHALL follow these rules:

- the log of Confirm
- the Geschäftsbuch of Notfunk
- the CSV of the ADIF editor
- the stations, the notes and the statistics of Netlog
- an exported place list

Tests: `tests/csv-export.test.mjs` ("confirmation log …", "Geschäftsbuch …", "ADIF editor CSV …"); `tests/netlog-export.test.mjs` ("stations CSV: every …", "notes CSV …"); `tests/netlog-statsexport.test.mjs` ("escaping …"); `tests/places.test.mjs` ("export …").

#### Scenario: Name of a station in Netlog

- **WHEN** a station has the name `=1+1` and the operator exports the stations as CSV
- **THEN** the file has `'=1+1`

### Requirement: The tool says how many cells changed

Confirm, Notfunk and the ADIF editor SHALL say how many cells got a `'`, at the place where they report the export.

Tests: `tests/csv-export.test.mjs` ("csvSafeCell: guard first, then quoting; stats count the guarded cells", "confirmation log CSV: formula cells guarded, numbers unchanged, stats"). The text on the page: no test.

#### Scenario: Two cells in Notfunk

- **WHEN** two cells of the Geschäftsbuch start with `=`
- **THEN** the page says "2 Werte mit vorangestelltem '" ("2 values with a leading '")

### Requirement: Exchange formats stay exact

Files for other programs SHALL NOT get a `'`: ADI, ADX, the JSON backups and the CSV for the SOTA database. What the SOTA file changes in place of this is in [adif-export](../adif-export/spec.md), "SOTA values have no commas and line breaks".

Tests: `tests/csv-export.test.mjs` ("ADIF editor CSV: values and imported field names guarded, ADI stays raw", "SOTA CSV: one QSO per line, line breaks and commas flattened and counted").

#### Scenario: The same comment in two files

- **WHEN** a QSO has the comment `=1+1`, and the operator exports CSV and ADI
- **THEN** the CSV has `'=1+1` and the ADI file has `=1+1`
