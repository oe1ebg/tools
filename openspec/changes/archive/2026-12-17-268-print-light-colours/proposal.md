## Why

In the dark theme, the printed report of Netlog has the session line, the times of the notes and the hints in light grey on white paper (about 1.1:1; WCAG 2.2 SC 1.4.3 asks for 4.5:1). The report is the paper record of a net, and the operator sees the fault only after printing. The cause is shared: the dark colour set also applies to print, in each tool. Issue #268.

## What Changes

- **Visible change:** each page prints with the light colour set, whichever theme is on. This includes the report of Netlog with its table lines and hints.
- The screen does not change, also not after printing.

Fixes #268.

## Capabilities

### New Capabilities

- `print-colours`: the colours of a page that the browser prints.

### Modified Capabilities

None.

## Impact

- Tools: Confirm, Notfunk, Netlog, ADIF editor, SOTA Alerts, Wavelog import, and the manuals. Also the single files.
- Files: `tools/shared/css/tokens.css`, `tools/sota-alerts/style.css`, `tools/netlog/style.css`, `tools/notfunk/style.css`, `tools/shared/README.md` ("Theme and CSS").
- No change to stored data or exports.

Out of scope: the content and layout of the report; the PDFs that the tools write; Bootstrap's own dark rules for controls (select arrow, switches, close button) in a print of a whole page; map pins and tiles that a script painted in the dark theme.
