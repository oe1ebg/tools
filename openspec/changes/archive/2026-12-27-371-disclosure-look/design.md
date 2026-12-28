## Context

`aria-expanded` on the panel button already holds the open state. Bootstrap's collapse writes it for the three `data-bs-toggle` buttons of SOTA Alerts, and `trackExpanded()` (`tools/shared/js/dom.js`) writes it for the list. The visible state was a second copy: "▾"/"▴" written into the label by `labelFilters()` and the two count labels. Netlog's session and series forms had their own Esc handler. Issue #371 asks for one shared look and one shared Esc rule that later work (#367, #369) can use.

## Decisions

### The chevron comes from aria-expanded, in CSS

`.btn.disclosure::after` draws the chevron; `[aria-expanded="true"]` turns it by 180°. The CSS reads the one attribute that holds the state, so no script decides the look and a language switch or a new count cannot make the look and the state disagree. Generated content with an empty `content` is not part of the accessible name.

The chevron is a 12 px box in `currentColor` with an inline SVG data URL as a mask. Both `mask` and `-webkit-mask` are set: Chrome before 120 knows only the prefixed property (browser floor Chrome 109). Safari 15.4 and Firefox 115 know the unprefixed one. The data URL keeps the theme free of fetches (`tests/bootstrap.test.mjs`) and the CSP allows `data:` images. Because the chevron has the text colour of the button, its contrast is that of the label (at least 4.5:1, on the fill `--accent-contrast` on `--accent`).

Alternative: Bootstrap's `.dropdown-toggle` caret. Rejected: about 5 px, it does not turn, it means a dropdown menu, and a bigger caret for `.dropdown-toggle` would change Confirm's menus.

### The open look is the pressed look

An open disclosure button uses the rule of a pressed switch (`.btn-group > .btn[aria-pressed="true"]`, filled with `--accent` and bold) through a grouped selector, in normal and in forced colours. One "on" look for the tools, not by colour alone (SC 1.4.1).

### Forced colours

Forced colours replace a background in `currentColor`. The chevron therefore has `forced-color-adjust: none` and `ButtonText`, and `HighlightText` on the open (Highlight) button.

### No motion

The chevron turns without a transition. Reduced motion is met because nothing moves.

### Opt-in by a class

Only a button with the class `disclosure` changes. The other tools load the same theme and do not use the class, so they do not change. A Node test checks that every selector of the block names `.disclosure`.

### Esc belongs to the panel

`closeOnEscape(panel, button, { close, fallback })` in `tools/shared/js/panels.js` listens on the panel. Esc closes the panel (`closePanel()` by default, which also handles a panel that still opens) and focuses the button. A field with its own Esc (a completion list, `revertOnEscape`) handles it first and calls `stopPropagation()` or `preventDefault()`; the shared handler then does nothing. A button that is not shown (the phone's "filters" in a wide window, which can still say `aria-expanded="true"`) has no panel to close: there Esc does nothing, so the always visible toolbar does not collapse. On a phone the buttons of "bands/modes", the summit filter and the list are in the filters, but their panels are not: with the filters closed, a panel can be open while its button is hidden. Then Esc closes the panel and focuses the `fallback`, the "filters" button (owner decision 2026-12-28). The SOTA panels are siblings in the DOM, so Esc closes only the innermost: Esc in "bands/modes" closes that panel, a second Esc on its button (inside the phone's filters) closes the filters.

Netlog's session and series forms had the same rule in their own handler; they use `closeOnEscape` now, so the rule has one owner. Netlog's status panel keeps its own rule (Esc from anywhere and a click outside).
