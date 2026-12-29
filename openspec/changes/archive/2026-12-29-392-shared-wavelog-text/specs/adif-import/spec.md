## MODIFIED Requirements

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
