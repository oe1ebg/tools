## Why

In the ADIF editor, the link to the source code is a text link between other links at the left of the header. In SOTA Alerts it is an icon directly before the help (#382). The two tools must have the same order (WCAG 2.2 SC 3.2.3). "tools" shows the same "▾" when its panel is open and when it is closed. "show issues" writes "▾" or "▴" into its label with its own code. Esc does not close the tools panel. The toolbar is one series of similar buttons.

Fixes #369. Refs #367, #371, #382.

## What Changes

- Header: the GitHub link is the icon of SOTA Alerts, with the same markup and name, directly before the help. Below 768 px it is hidden, because the help links the project on GitHub. "single file ↓" and "targets ADIF 3.1.8 ↗" stay.
- "tools" and "show issues" / "hide issues" use the shared disclosure look (`.btn.disclosure`, #371). No script writes "▾" or "▴" into a label.
- Esc in the open tools panel closes it and gives the focus back to "tools" (shared `closeOnEscape`). Input stays.
- Toolbar: two labelled groups (log, export), more room between them, and icons from 768 px. "tools" stays last, in no group. The owner accepted one extra row at 1728 px, 768 px, 1024 px (de) and 390 px (en) (`design.md`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adif-panels`: the tools button has the disclosure look; Esc closes the panel.
- `adif-validation`: the issues button has the disclosure look and no chevron in its name.
- `adif-editor`: new requirement "The toolbar in two groups".
- `accessible-ui`: "The header is the same" says where the GitHub link goes; the shared disclosure look and Esc rule are used by the ADIF editor.

## Impact

- Tools: ADIF editor, also the single file `adif-editor.html` (`panels.js` is inlined by `scripts/build_adif.py`). SOTA Alerts does not change: the tests compare its link with the editor's copy.
- Files: `tools/adif/index.html`, `tools/adif/style.css`, `tools/adif/js/app.js`, tests.
- No stored data changes.
