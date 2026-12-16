## Why

When the operator edits an old line in Confirm, the repeater field shows the repeater of the Betrieb of now, not the repeater of the line. If the Betrieb is direct now, a correction of a note stores the line as "direkt" (direct), and the log, the CSV and the ADIF file are wrong. The baseline recorded this as conflict 1 (change 242). Issue #285.

## What Changes

- **Visible change:** the repeater field of an edited line starts with the repeater of that line, also after a reload and after "Rückgängig" (undo). A save without a change of the field keeps the repeater, and the line is not marked as a line with its own repeater.
- **Visible change:** while a line is edited, Esc in the field puts back the repeater of the line.
- A chosen repeater is stored, also when it is the one of the Betrieb of now. Before, that choice had no effect on an old line.
- Repeaters with the same callsign on different bands (OE3XSA: 2 m, 70 cm, 23 cm) are different repeaters. Before, the choice of another band had no effect if the Betrieb had the same callsign. This is also true for a new line.

Fixes #285.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `confirm-entry`: "Repeater of a line" and "Discard with undo"; new: "Repeater of an edited line".

## Impact

- Tool: Confirm (also `confirm-offline.html`).
- Files: `tools/confirm/js/linerepeater.js`, `js/model.js`, `js/app.js`, the help in `index.html`, the manual.
- No change to stored formats, drafts, backups or exports.

Out of scope: the export frequency of a repeater that the list does not have (conflict 2, issue #286); that Esc does nothing in a field with its start value and discards the line from an empty field (conflict 27); the repair of lines that were stored as direct by this error (their old versions are in the backup).
