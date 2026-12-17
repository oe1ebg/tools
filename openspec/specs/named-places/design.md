# named-places: decisions

## Context

In an exercise, a message names a Lichtinsel or another point of the emergency plan, not an address (#181). The lists of these points are often not public. A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### No list in the bundle or the repository

The operator imports the list, and it stays on the device. Tests use invented places. Alternative: a list in the bundle. Rejected: each download of the tool would publish it.

### A file from a spreadsheet

The people who have such lists work with spreadsheets. So the import accepts `;` and a decimal comma, and also the old Windows encoding that Excel writes for "CSV" (code).

### Skip a line, name it

One wrong line must not stop a list with hundreds of places in an exercise. But the operator must know which place is missing, so the dialog names the line and the reason (code).

### A message keeps its place

The message is a record. A change of the list later must not change where a message came from (code).

## Consequences

- The lists are in no backup; the operator keeps the file or exports the list.
- Confirm does not use the lists yet.
