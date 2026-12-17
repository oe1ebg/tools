## Why

An operator who types a log with "+ row" / "+ Zeile" in a narrow window loses the visible "×" from row 100 on: the column of the row numbers keeps the width it had when the table was drawn, and the browser draws "…" in place of the "×". A log with columns wider than the window had the same fault when it was opened; commit e21697c7 corrected that, but no requirement and no test held it. Issue #272.

## What Changes

- **Visible change:** the column of the row numbers becomes wider when an added row needs one more digit than the column has room for.

Fixes #272.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adif-editor`: new requirement "Row number and × are shown in full".

## Impact

- Tool: ADIF editor (also `adif-editor.html`).
- Files: `tools/adif/js/app.js` (`addRow()`, `buildColgroup()`).
- No change to stored formats or exported files.

Out of scope: the "×" in the headers of the columns; the size of the "×".
