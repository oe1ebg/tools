# csv-export: decisions

## Context

A spreadsheet runs a cell that starts with `=`, `+`, `-` or `@` as a formula. A name or a note can come from another person or from an imported file (#12; OWASP, "CSV Injection"). A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### A `'` in front

Excel, LibreOffice and Google Sheets then show the cell as text. Alternative: remove the character. Rejected: the export would lose data, and nobody would see it (code).

### Plain numbers are an exception

`-10` is a signal report or a difference, not an attack. With a `'` a spreadsheet could not calculate with it.

### Not in files for other programs

ADI, ADX and JSON are read by programs that do not run formulas. A `'` would be a wrong character in the log of another person. The file for SOTA has no quotation marks, so it needs other changes.

## Consequences

- A program that reads the CSV sees the `'`. The import of place lists removes it again.
