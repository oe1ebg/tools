## Why

A line over a repeater that the list does not have, with no output entered, gets the direct frequency of the Betrieb in the CSV and ADIF files. Nobody entered that frequency for the repeater, so the files say something wrong, and the warning "keine Frequenz" (no frequency) before the ADIF export does not come. The baseline recorded this as conflict 2 (change 242). Issue #286.

## What Changes

- **Visible change:** a line over a repeater without a known output has no frequency and no band in CSV and ADIF. The ADIF record keeps `PROP_MODE` `RPT` and the callsign of the repeater.
- **Visible change:** the warning before the ADIF export names these lines. The operator can export anyway. This is the decision of the owner of 2026-12-16: leave the frequency out and name the lines, do not block the export.
- A new export of an old log leaves out the invented frequency also. The stored lines do not change.

Fixes #286.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `confirm-export`: "Contact over a repeater in ADIF"; new: "Repeater without a known output".

## Impact

- Tool: Confirm (also `confirm-offline.html`).
- Files: `tools/confirm/js/model.js` (`lineFrequencies()`), a comment in `js/linerepeater.js`.
- No change to stored formats, drafts or backups.

Out of scope: a way to add an output or a shift to a line that is logged already; the text and the buttons of the warning; a message for the CSV export; a repeater with an output and no shift, which still gives the output as `FREQ`; the German date (conflict 20) and Esc in the repeater field (conflict 27).
