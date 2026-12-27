# adif-export: decisions

## Context

ADI has only ASCII characters and no international fields. ADX has both, but no unknown fields without a declaration and no import-only values. So an export can change or lose data that the table shows.

## Decisions

### A decision for each loss, nothing preselected (#24)

The export stops before the download and asks for each field. Alternatives: convert silently and say afterwards how many values changed (the earlier behaviour), or preselect the usual option. Both rejected: the operator sees the loss only after the upload, or confirms it without reading. The cost is one more step for a log with umlauts.

### The decisions change a copy

The log in the table stays. So the operator can export ADI for one service and ADX for another one from the same data, and a cancel needs no undo.

### A log with errors can be exported

The dialog lists the errors and asks. Alternative: refuse. Rejected: an operator must be able to save the work on a log that is not finished.

### A new header, with the declarations only

Other header fields and the free text of the source describe the program that wrote it. After a change they would be wrong. The declarations of user-defined fields are part of the data and stay.

### The order of the file, not of the table

The table shows the core fields first. The file keeps the order of the source. Thus a comparison with the source shows only real changes, and the file does not depend on a setting of the view.

### No quotes and no `'` in the SOTA CSV

The importer of the SOTA database splits at each comma and knows no quotes. A comma becomes `;`, and a line break becomes a blank. The `'` against formulas is for spreadsheets and would be a wrong character in the comment at SOTA. The CSV for spreadsheets has both.

## Consequences

- An export that needs no decision starts at once. The dialog is only a short check.
- The SOTA CSV does not count as an export of the log, because it has only a part of it.
