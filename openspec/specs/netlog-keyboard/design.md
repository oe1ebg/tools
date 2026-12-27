# netlog-keyboard: decisions

## Context

Issue #68 makes Netlog keyboard-first: during a live net the operator writes notes and moves between stations with one hand, often with headphones on. Issue #68 gives a table of default keys. It requires that ordinary text never runs a command, and that Tab and the controls are a complete alternative. Later work during the use of the tool added keys for running the net.

## Decisions

### Two modes, decided by the focus

Single keys are commands only when the focus is not in a text field (navigation mode). In a field every key types (editing mode). The mode follows the focus, so there is no extra mode key to learn, and Esc is the way out of a field. A chip in the header shows the mode, because the same key does different things in the two modes (README: "Mode and saving stay visible: they change what the keys do"). Alternative: keys with a modifier only. Rejected in issue #68: single keys are faster during a net. The rule of the root `AGENTS.md` meets WCAG 2.2 SC 2.1.4: single keys only outside text fields, documented in the help.

### No Option/Alt combinations and no function keys

On macOS, Option with a letter types a character, and many laptops need Fn for function keys. Issue #68 forbids both, and `js/keys.js` refuses them also for the commands that can be changed.

### The keys beyond the table of issue #68

`i`, `.`, `,`, `a`, `p` and `l` came with "navigation-mode live view" (commit 187eccea). Opening a station leaves the keyboard in navigation mode. So the operator can move the net on with `.`, go back with `,` and set the status with `a` / `p` / `l` without the mouse. `i` enters the note field (vim "insert"). `tools/netlog/AGENTS.md` said "no new global character shortcuts beyond issue #68's table". It now points to the table of this capability (conflict 1 of the change `244-baseline-netlog`).

### `p` is pause, not the summary toggle

Issue #68 had `p` to switch the round summary of My Turn between the current and the previous round. At the user's request My Turn now shows both rounds together (README, acceptance gates: "changed after the MVP at the user's request: no switching"; commit aff6419b). So the toggle and its key are gone, and `p` sets the selected station to pause. The header comment of `js/myturn.js` still names `p` (conflict 11).

### Up and down wrap around

`j` / `k` and the arrows go from the last row to the first and back (commit 652027a8). The README gives no reason. The reason worked out here is that in a net the order is a circle, and one key reaches the first station from the last.

### Undo keys only outside fields

In a field, Ctrl/⌘+Z is the text undo of the browser, which the operator expects while typing. Outside a field it undoes the last step of the session, like ↺. Ctrl+Y is the Windows redo, and ⌘+Y is not used.

### Ctrl/⌘+Enter hands over also outside a field

In the new-note field Ctrl/⌘+Enter saves and hands over. Commit 291947c5 made the same keys hand over from the notes and from My Turn outside a field. So the operator does not have to enter a field first. It has a modifier, so it is no single-key command.

### Editing commands can be changed, with a check

Issue #68 asks for configurable editing commands "checking browser/OS conflicts, particularly macOS". A binding needs Ctrl or ⌘ so that typing is not affected. Without Shift, the check refuses Ctrl/⌘ with a short list of letters that browsers use. The list is narrow: it does not cover Ctrl+Shift combinations of the browser or the fixed editing keys (conflicts 18 and 19).

### One Tab stop for the list of participants

The list has one Tab stop, the selected station, and `j` / `k` move inside it (the "roving tabindex" of the WAI-ARIA Authoring Practices). With 20 stations, Tab reaches the next area at once. Keyboard focus selects at once. A pointer selects on its click, because a render on pointer-down changes the page under the pointer and the release lands elsewhere (comment in `js/roster.js`).

### Rows that are not buttons

A note row, an item of My Turn and a round note are list items with `tabindex="-1"`. `j` / `k` reach them and Tab does not, so Tab goes through their fields and buttons. Their fields, check boxes and buttons act on their own and never navigate (issue #68: "Nested completion checkboxes, reorder controls and text selection must perform their own actions without also navigating").

### Global keys wait while a dialog is open

A dialog has its own keys, and Esc closes it first. So the keys of the page do nothing while a dialog is open.

## Consequences

- With Caps Lock on, `j` and `k` arrive as capital letters and do nothing. This is worked out from the code and is not documented.
- The search and Back outside My Turn have no visible control (conflicts 3 and 4), so they need a hardware keyboard.
- Netlog accepts a binding that a browser uses with Shift (for example Ctrl+Shift+T), and the binding can be lost to the browser.
