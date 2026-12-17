## Why

When one operation is open in two tabs, a tab reads its header only once. A change in the panel "Einsatz" then takes back what the other tab changed, new messages get the old operator and frequency, and one operation can get two station codes. The page does not say so, and stored messages cannot be corrected by a later change of the header. The baseline recorded this as conflict 34 (change 243). Issue #282.

## What Changes

- **Visible change:** the panel stores only the fields that the operator changed in this tab.
- **Visible change:** a change of the header in one tab shows in the other tab at once (line, panel, untouched defaults of the form). Text being typed stays.
- **Visible change:** a new message is saved with the header and the station code that are stored at the moment of the save, also without BroadcastChannel.
- **Visible change:** "Rückgängig" (undo) takes back the changes of this tab only. The status line says "Einsatz zurückgesetzt: …" with the fields, in place of "Einsatz wie beim Öffnen.", which would not be true any more.
- **Visible change:** after an edit, the form for the next message has the frequency and the relay of the header, not those of the edited message.
- A form that followed the header stores its draft again, so a reload keeps the new values. Two tabs with the same draft do not cause the message about two drafts.
- The station code is refused if another tab has saved a message.

Fixes #282.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-form`: "The next message keeps the way".
- `notfunk-messages`: "Two drafts of one operation".
- `notfunk-operations`: "An untouched default follows the header", "The station code stays once it is used", "Rückgängig restores the opened state", "Archive, trash and backup keep the header of another tab"; new: "An open operation shows the header of another tab".

## Impact

- Tool: Notfunk (also `notfunk-offline.html`).
- Files: `tools/notfunk/js/app.js`, `ops.js`, `form.js`, `numbering.js`, the title of the button in `index.html`, the README, the manual.
- No change to stored formats, drafts, backups or exports.

Out of scope: a draft that was stored before the header changed and is restored later keeps its frequency and its relay; the operator of edits and status steps in a browser without BroadcastChannel; a notice that another tab changed the header; text typed in the message view when another tab saves a message.
