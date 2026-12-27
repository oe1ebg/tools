# confirm-export Specification

## Purpose

This capability covers the files and the text that leave Confirm. These are CSV for spreadsheets, ADIF 3.1.7 for log programs, KML for maps, and a summary for a report. Other people and programs work with them, so CSV and ADIF have all check-ins. Each export says where a value comes from and does not look more exact than the data is.

Scope: Confirm. The menu is in [confirm-menus](../confirm-menus/spec.md), and comments in exports are in [confirm-comments](../confirm-comments/spec.md). The JSON backup is in [confirm-persistence](../confirm-persistence/spec.md), and paper is in [confirm-print](../confirm-print/spec.md).

This point is open and is not a rule of this spec (conflict 20 of the change `242-baseline-confirm`): the German date in the origin "früheres Log". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: CSV, ADIF and summary cover all check-ins

CSV and ADIF SHALL have all check-ins that are not deleted, and the summary SHALL count them. Each export SHALL have the changes that are not written yet. A row SHALL have the operator, station, frequency, mode and repeater of the time when the line was logged. Files SHALL have names with the UTC date of creation of the log and its title. The menu is in the spec `confirm-menus`.

Tests: `tests/confirm-export.test.mjs` ("CSV has BOM, header, check-in numbers, per-line snapshots, escaping").

#### Scenario: Name of the file

- **WHEN** the operator exports the log "Probe A" from 2026-12-16 as CSV
- **THEN** the file has the name `2026-12-16_Probe-A.csv`

### Requirement: CSV format for spreadsheets

The CSV SHALL be UTF-8 with a byte order mark, with one row for each check-in in the order of time. The separator SHALL be ";" or ",", as the operator chose last. The time SHALL be UTC in the form that spreadsheets read as a time.

Tests: `tests/confirm-export.test.mjs` ("CSV has BOM, header, check-in numbers, per-line snapshots, escaping").

#### Scenario: Time in the first column

- **WHEN** a line was logged at 10:00:05 UTC on 2026-10-04
- **THEN** its first column `zeitstempel_utc` has `2026-10-04 10:00:05`

### Requirement: Cells that look like a formula

A text in a cell that a spreadsheet can run as a formula SHALL get a "'" in front. Numbers SHALL stay as they are. The tool SHALL say how many cells got one. ADIF and the JSON backup SHALL NOT have this sign. The full rule is in [csv-export](../csv-export/spec.md).

Tests: `tests/csv-export.test.mjs` ("confirmation log CSV: formula cells guarded, numbers unchanged, stats").

#### Scenario: Note with "="

- **WHEN** a note is "=1+1"
- **THEN** the CSV has "'=1+1" and the message counts 1 cell

### Requirement: Columns of the CSV

The CSV SHALL have fixed columns in a fixed order with German names. So a spreadsheet works with the file of the next net also. Cells without a value SHALL be empty.

Tests: `tests/confirm-export.test.mjs` ("CSV has BOM, header …", "location field: resolved location in CSV columns …", "UTMREF in CSV …", "per-line repeater override …"); `tests/confirm-comments.test.mjs` ("CSV leaves comments out …").

#### Scenario: Order of the columns

- **WHEN** the operator exports a log as CSV
- **THEN** the columns are, in this order:

| Group | Columns |
| --- | --- |
| Line | `zeitstempel_utc`, `nr`, `checkin_nr`, `rufzeichen` |
| Template | one column for each field, with the key of the field |
| Place, if the template has a location | `standort_aufgeloest`, `lat`, `lon`, `locator`, `utm`, `utm_zone`, `utm_easting`, `utm_northing`, `standort_konfidenz`, `standort_quelle`, `standort_eingabe`, `standort_namenstyp`, `standort_gefunden_als` |
| Repeater | `ueber_relais` (`ja` or `nein`), `relais`, `relais_ctcss`, `relais_quelle` |
| Note | `notiz` |
| Own station | `operator`, `station`, `freq_mhz`, `freq_rx_mhz`, `band`, `mode`, `signalisierung`, `my_locator`, `my_utm`, `my_utm_zone`, `my_utm_easting`, `my_utm_northing` |
| Log | `log` (the title) |

#### Scenario: Origin of the repeater

- **WHEN** a line came over the repeater of the Betrieb, another one over a repeater of its own, and a third one direct
- **THEN** `relais_quelle` is `Kopfdaten` (data of the header), `Zeile` (line) and empty

### Requirement: ADIF file

The ADIF export SHALL be an ADI file after ADIF 3.1.7 with one record for each check-in. The file SHALL have `ADIF_VER` 3.1.7, the program and the time of the export. It SHALL have only ASCII characters: ä becomes ae, and ß becomes ss. (ADIF 3.1.7 IV.A.)

Tests: `tests/confirm-adif-spec.test.mjs` ("every template exports spec-conformant ADIF"); `tests/confirm-export.test.mjs` ("ADIF: valid lengths …"); `tests/adif-crosscheck.test.mjs`.

#### Scenario: Umlaut

- **WHEN** the name is "Jörg"
- **THEN** the record has `<NAME:5>Joerg`

### Requirement: Station, time and mode in ADIF

A record SHALL have the callsign, the UTC date and time, the operator and the station. It SHALL also have the frequency with its band, the mode, the own locator and the own place. Without a station, `STATION_CALLSIGN` SHALL be the operator. (ADIF 3.1.7 II.B, III.B.)

Tests: `tests/confirm-export.test.mjs` ("ADIF: valid lengths, operator/station, repeater marking, APP fields"); `tests/confirm-adif-spec.test.mjs` ("every header mode maps to a MODE/SUBMODE pair …").

#### Scenario: Digital voice

- **WHEN** the mode is DMR, C4FM, D-STAR or M17
- **THEN** the record has `MODE` `DIGITALVOICE` and the mode in `SUBMODE`

#### Scenario: TETRA

- **WHEN** the mode is "TETRA (DMO)"
- **THEN** the record has `MODE` `DIGITALVOICE` and no `SUBMODE`, because ADIF 3.1.7 has none for TETRA

### Requirement: Contact over a repeater in ADIF

For a line over a repeater the record SHALL have `PROP_MODE` `RPT`. With a known output, the record of such a line SHALL also have the output plus the shift as `FREQ` and the output as `FREQ_RX`. The callsign of the repeater and the signalling SHALL be in application fields and in `COMMENT`. (ADIF 3.1.7 II.B, III.B.)

Tests: `tests/confirm-export.test.mjs` ("ADIF: valid lengths, operator/station, repeater marking, APP fields", "signalling goes into CSV and ADIF, for repeater and direct lines").

#### Scenario: Line over OE1XUU

- **WHEN** the repeater has the output 438.950 and the shift −7.6
- **THEN** `FREQ` is 431.35, `FREQ_RX` is 438.95, and `APP_OE1EBG_REPEATER` is OE1XUU

### Requirement: Fields of the template in ADIF

A field of the template SHALL go into its standard field if ADIF has one: `RST_SENT`, `RST_RCVD`, `NAME`, `QTH`. Other fields SHALL go into `APP_OE1EBG_<FIELD>` and, so that each program shows them, into `COMMENT` as text. Each record SHALL have the number of the check-in and the title of the log in `APP_OE1EBG_CHECKIN` and `APP_OE1EBG_LOG`.

Tests: `tests/confirm-export.test.mjs` ("ADIF RST template uses standard fields", "ADIF: valid lengths …").

#### Scenario: Siren grade

- **WHEN** the grade for closed windows is 2
- **THEN** the record has `APP_OE1EBG_SIREN_CLOSED` with 2, and `COMMENT` has "Sirene innen, Fenster zu: 2"

### Requirement: Place in ADIF

A found place SHALL give `GRIDSQUARE`, `LAT`, `LON`, the UTMREF and the name of the place. `GRIDSQUARE` SHALL have up to 8 characters and `GRIDSQUARE_EXT` the next 4. The origin, the typed text and the kind of name SHALL go into `APP_OE1EBG_LOC_…` fields. (ADIF 3.1.7 II.B, III.B.)

Tests: `tests/confirm-export.test.mjs` ("location field: …", "location origin …"); `tests/confirm-adif-spec.test.mjs` ("locators longer than 8 …").

#### Scenario: Address

- **WHEN** the place has the latitude 48.221
- **THEN** `LAT` is `N048 13.260`

### Requirement: Values that do not fit an ADIF field

An operator or station that is not a callsign, and a locator that is not valid, SHALL go into `COMMENT` and not into the field. Log programs refuse a record that has such a value in the field.

Tests: `tests/confirm-adif-spec.test.mjs` ("header values that are no callsign/locator go into COMMENT, not into the callsign fields").

#### Scenario: Name in place of a callsign

- **WHEN** the operator is "Team Nord"
- **THEN** `COMMENT` has the name and the record has no `OPERATOR`

### Requirement: Warning before an incomplete ADIF

If lines have no frequency, or values that log programs refuse, the tool SHALL say which ones before the download. The tool SHALL then offer "Trotzdem exportieren" (export anyway) and "Betrieb bearbeiten" (edit the operation data).

Tests: `tests/confirm-adif-spec.test.mjs` ("adifIssues lists what logbook programs would reject"); `tests/e2e/confirm.spec.mjs` ("ADIF export names a line …", "logs a check-in and exports CSV and ADIF"). "Betrieb bearbeiten": no test.

#### Scenario: No frequency

- **WHEN** lines have neither a frequency nor a band
- **THEN** the message says "ADIF: N Zeile(n) unvollständig." (N lines incomplete), and the tool writes no file before the operator chooses

### Requirement: No ADIF without check-ins

A log without a check-in SHALL NOT give an ADIF file, because log programs report a file with only a header as an error. The tool SHALL say it. If the log has comments, it SHALL offer the CSV with comments.

Tests: no test.

#### Scenario: Comments only

- **WHEN** the log has 2 comments and no check-in and the operator chooses "ADIF (.adi)"
- **THEN** the message says "Kein ADIF erstellt." (no ADIF made) and offers "Als CSV mit Kommentaren exportieren" (export as CSV with comments)

### Requirement: KML file

The KML SHALL have one placemark for each station with a found place, at its last check-in that has one. These are the same stations as the map. Stations without a place SHALL NOT be in it. A placemark SHALL have the times in UTC, repeaters, place, locator, UTMREF, confidence and origin. The document SHALL have the title, date, operator, station and own position.

Tests: `tests/confirm-export.test.mjs` ("KML: same stations as the map, escaped, lon,lat, metadata on <Document>").

#### Scenario: One of three stations has no place

- **WHEN** the log has 3 stations and the tool found the place of 2
- **THEN** the file has 2 placemarks and the document says "2 von 3" (2 of 3)

### Requirement: Summary as text

"Zusammenfassung" (summary) SHALL show a text that the operator can copy:

- title
- operator and station
- the period in the zone of the display
- the number of stations and check-ins
- all callsigns
- the comments
- the places as UTMREF
- the stations for each repeater

For the test alarm it SHALL add statistics.

Tests: `tests/confirm-export.test.mjs` ("summary counts unique stations and latest answers per station"); `tests/e2e/confirm.spec.mjs` ("Zusammenfassung: …").

#### Scenario: More than one operator

- **WHEN** OE1ABC and then OE1XYZ kept the log
- **THEN** the text has a line "Operators:" with each operator and the time of the shift

#### Scenario: Station checked in two times

- **WHEN** a station gave the siren grade 2 first and 3 later
- **THEN** the statistics count the station one time, with the grade 3

### Requirement: Statistics of the test alarm

The summary of a "Zivilschutz-Probealarm" SHALL give the mean grade and the number of each grade for each of the three siren questions. It SHALL also give how many received the AT-Alert, the missing alerts for each platform and version, and a line for each PLZ.

Tests: `tests/confirm-export.test.mjs` ("summary counts unique stations and latest answers per station").

#### Scenario: Two stations

- **WHEN** the last grades for closed windows are 3 and 5
- **THEN** the line says "innen, Fenster zu: Ø 4,0 (n=2; 1× 3, 1× 5)"

### Requirement: The own position is not too exact

The own position in an export SHALL be the place of "Eigener QTH" if the tool found it with the confidence "hoch" (high) or better. If not, the own position SHALL be the centre of "Eigener Locator". From a locator the UTMREF SHALL be only as fine as the square of the locator.

Tests: `tests/confirm-export.test.mjs` ("UTMREF in CSV (station and own position), KML and summary"); `tests/confirm-map.test.mjs` ("ownPosition: …").

#### Scenario: Locator only

- **WHEN** the own locator is JN88ef and there is no QTH
- **THEN** `my_utm` is `33U XP 0 4`, a square of 10 km

### Requirement: Repeater without a known output

A line over a repeater without an output SHALL have no frequency and no band in CSV and ADIF. Such a line SHALL NOT get the direct frequency. The ADIF record SHALL still have `PROP_MODE` `RPT` and the callsign of the repeater. The warning before the ADIF export SHALL name the line (issue #286).

Tests: `tests/confirm-export.test.mjs` ("repeater without an output: …"); `tests/confirm-adif-spec.test.mjs` ("adifIssues lists …"); `tests/e2e/confirm.spec.mjs` ("ADIF export names a line …").

#### Scenario: Repeater that the list does not have

- **WHEN** the Betrieb has the typed repeater OE9ZZZ and the direct frequency 145.500, output and shift are empty, and the operator logs a line
- **THEN** the CSV cells `freq_mhz`, `freq_rx_mhz` and `band` are empty, and the ADIF record has no `FREQ`, `BAND`, `FREQ_RX` or `BAND_RX`

#### Scenario: Warning names the line

- **WHEN** this line is number 1 with the callsign OE1ABC and the operator chooses the ADIF export
- **THEN** the message has "Nr. 1 OE1ABC: keine Frequenz" (no frequency), and the tool writes no file before the operator chooses
