# confirm-export: decisions

## Context

The same log goes to a spreadsheet, a log program, a map and a report. Each one has fields that the others do not have, and most readers see only one of the files.

## Decisions

### The time in the CSV has a blank and no zone letter

`2026-10-04 19:42:07` was checked with Microsoft Excel, which reads it as a time. `2026-10-04T19:42:07Z` stays text there. The name of the column, `zeitstempel_utc`, says the zone.

### Nothing is lost in ADIF

What has no field in ADIF (siren, AT-Alert, signalling, UTMREF) is in an application field for programs and in `COMMENT` for people. Alternative: application fields only. Rejected: people could not read them in a log program. (This is worked out from the code.)

### Wrong values go into `COMMENT`

A name in `OPERATOR` or a wrong locator in `MY_GRIDSQUARE` makes the record wrong, and some programs refuse the file. In `COMMENT` the value stays readable, and the operator sees the problem before the download.

### No ADIF file without a contact

Log programs report a file with only a header as an error. A message with a way to the CSV is better than a file that fails later.

### KML without compression, and not counted as an export

Google Earth and My Maps read plain KML, and a log is small, so KMZ has no use. The KML has no stations without a place, so it is no backup and does not stop the reminder.

### The own position is only as exact as its source

A locator with 6 characters gives a UTMREF of 10 km. The exact centre of the square would look like a measured position.

## Consequences

- A new field of a template needs an ADIF field or a name for an application field, and a text for `COMMENT`.
- The columns of the CSV are a contract with the files of the users.
