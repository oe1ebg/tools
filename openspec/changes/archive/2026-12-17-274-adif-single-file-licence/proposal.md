## Why

`adif-editor.html` contains Bootstrap, but not its licence text. The MIT licence asks for this text in all copies. Operators save the file, give it to other persons and put it on other sites, so a link is not sufficient. The single files of Confirm, Notfunk and Netlog have the text. Issue #274.

## What Changes

- `adif-editor.html` has the full licence text of Bootstrap at the end of the help. The label is "Lizenztext bootstrap" / "Licence text bootstrap".
- One build step now puts the code and its licence text into each single file, so a build cannot forget the text.
- The licence texts in all four single files are marked as English for screen readers.

Fixes #274.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adif-editor`: new requirement on the licence text in the single file.

## Impact

- Tools: ADIF editor. Also the single files of Confirm, Notfunk and Netlog: only the language mark of the text and the place of its style rule.
- Files: `scripts/single_file.py`, `scripts/offline_tool.py`, `scripts/build_adif.py`, `tools/adif/index.html`, `tools/shared/css/bootstrap-theme.css`, `tools/confirm/style.css`, `tools/notfunk/style.css`.
- No change to stored data or exports.

Out of scope: the German label of the licence text in the English Netlog; a translation of the licence text; the served pages.
