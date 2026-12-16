## Why

In the ADIF editor "×" removes a QSO or a whole column at once. There is no question and no undo, and the focus goes to the body of the page. One click on the "×" of a column deletes a field from the whole log; Shift+Tab and then Enter in the first cell of a row deletes the QSO. To load the file again does not bring back the changes of the operator. `AGENTS.md` asks that irreversible actions are confirmed or can be undone (WCAG 3.3.4). The baseline recorded this as conflict 16 (proposal of change 245). Issue #281.

## What Changes

- **Visible change:** "×" of a row and of a column asks first, by mouse and by keyboard, in the dialog that "new" and "clear…" use already.
- A double click or double tap on "×" opens the question and does not confirm it. This is also true for "new" and "clear…".
- After a no the log is as before and the focus is on the "×".
- After a yes the focus is on the "×" that is now at that place, and a status message says what was removed.
- **Visible change:** the column with the row numbers is some pixels wider. With some fonts it was too narrow on a phone: the browser drew "…" in place of the "×" of a row, and a tap did not reach it.

Fixes #281.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adif-editor`: "Rows and columns can be removed", "The questions are safe by default" and "Cells are edited in place" (its note about Enter on "×"); new: "The focus stays in the table after a removal".

## Impact

- Tools: ADIF editor (the page, `adif-editor.html`, also in an `<iframe>`).
- Files: `tools/adif/index.html`, `tools/adif/js/app.js`, `tools/adif/style.css`.
- No change to the parser, the validator, the exports, stored choices or the CSP.

Out of scope: an undo for rows, columns or cells (decision of the owner, 2026-12-16); the tests that #272 asks for (the "×" of a row in wide logs with one, two and three digits); other actions that change many QSOs.
