# date-time-format Specification

## Purpose

All tools show and accept dates and times in one format that does not change with the browser's language or region. Operators read times aloud on the air and compare them between stations and logs, so a time must be the same text on every device, with its time zone where it matters.

Scope: every tool (Confirm, Notfunk, Netlog, ADIF editor, SOTA Alerts, Wavelog import). Stored and exported formats are outside this spec; each tool's spec owns them.

## Requirements

### Requirement: ISO 8601 dates

Every tool SHALL show dates as ISO 8601 `YYYY-MM-DD` and SHALL accept typed dates in that format.

Tests: `tests/isodate.test.mjs` (typed input); `tests/netlog-i18n.test.mjs` (Netlog source has no locale formatting).

#### Scenario: Date shown in a German browser

- **WHEN** the browser language is de-AT and a tool shows the date 1 September 2026
- **THEN** the tool shows `2026-09-01`

#### Scenario: Typed short date is completed

- **WHEN** the operator types `2026-9-1`, `2026.9.1`, `2026/9/1` or `20260901` in a date field
- **THEN** the field value becomes `2026-09-01`

#### Scenario: Typed date that does not exist

- **WHEN** the operator types `2026-02-30` in a date field
- **THEN** the tool does not accept it as a date

### Requirement: 24-hour times with their zone

Every tool SHALL show and accept times in 24-hour format, `HH:MM` or `HH:MM:SS`. Where the zone matters, the tool SHALL state it next to the time. Radio data (QSO times, message times) SHALL be in UTC.

Tests: `tests/netlog-i18n.test.mjs` (Netlog only); `tests/sota-alerts.test.mjs` (SOTA Alerts local time). Other tools: no test.

#### Scenario: QSO time in the afternoon

- **WHEN** a QSO is logged at 14:05 UTC
- **THEN** the tool shows `14:05` and marks it as UTC, never `2:05 PM`

### Requirement: No locale-dependent formatting

A tool SHALL NOT format a visible date or time with the browser's locale (`toLocaleString`, `toLocaleDateString`, `toLocaleTimeString`, or `Intl.DateTimeFormat` output as is). A tool SHALL NOT show a visible `<input type="date">`, `<input type="time">` or `<input type="datetime-local">`, because its display follows the browser locale. A hidden native picker MAY supply a value through `tools/shared/js/isodate.js`.

Tests: `tests/netlog-i18n.test.mjs` (Netlog only). Other tools: no test.

#### Scenario: Calendar picker supplies a date

- **WHEN** the operator opens the calendar of a date cell in the ADIF editor (calendar button or Alt+↓) and picks a day
- **THEN** the cell shows the picked day as `YYYY-MM-DD`
- **AND** the native date input stays hidden

#### Scenario: Browser without a picker

- **WHEN** the browser has no `showPicker()` (Safari before 16)
- **THEN** the ADIF editor shows no calendar button, and typing a date still works

### Requirement: Stored and exported formats stay unchanged

The display rules SHALL NOT change stored or exported formats: ADIF keeps `YYYYMMDD` and `HHMM`/`HHMMSS`, and backups keep their own formats.

Tests: `tests/adif-datetime.test.mjs` (ADIF fields).

#### Scenario: ADIF export of a QSO

- **WHEN** a QSO on 2026-09-01 at 14:05 UTC is exported as ADIF
- **THEN** the record has `QSO_DATE` `20260901` and `TIME_ON` `1405` or `140500`
