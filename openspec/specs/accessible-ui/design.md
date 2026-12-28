# accessible-ui: decisions

## Context

People of all ages use the tools, in sunlight, with gloves, with one hand, and under pressure. The target is WCAG 2.2 level AA. The root `AGENTS.md`, "UX and accessibility", has the complete list of targets. The spec has only what the tools are known to do. A reason with the mark (code) is in no document and was worked out from the code.

## Decisions

### The spec is not the target

A requirement says what was found in the code or in a test. Alternative: write each target as a requirement. Rejected: then the spec would say that the tools conform, and nobody has checked this (#124, #271).

### Native dialogs and not the modal of Bootstrap

A native `<dialog>` is above all other parts, makes the page behind it inactive, and closes with Esc. With a small addition the focus goes back for each way to open it. The frame and the look come from Bootstrap.

### Cards on a phone stay a table

Below 640 px the rows look like cards. In WebKit a row with another `display` value loses its role, so the roles of the table are written in the markup.

### Not all controls have 44 px

The switches in the header and the links in a text have 24 px, because a higher header covers the page on a phone. In the ADIF editor the table needs the room, so only the frequent actions have 44 px. An @-mention in Netlog is part of the text of a note, so it has about the height of a line (code). The update bar, the status chips, the map controls and the help of SOTA Alerts have buttons of 24 to 35 px. No document gives a reason, see conflict 25 of the change `241-baseline-shared`.

### A fixed place for the help

Help is the last control in the first line of the header, so an operator finds it without a search in each tool (code).

### A panel button shows its state from aria-expanded

A button that opens a panel in place gets the class `disclosure`. The CSS draws a 12 px chevron from `aria-expanded` and gives an open button the fill of a pressed switch; no script writes "▾" or "▴" into a label, so the look cannot disagree with the state and the chevron is not in the name. Esc in the panel goes through one shared handler (`closeOnEscape`). Bootstrap's `.dropdown-toggle` caret was rejected: about 5 px, it does not turn, and it means a menu. The class is opt-in, so a tool changes only when it uses it. Decisions in detail: change `2026-12-27-371-disclosure-look`, issue #371.

## Consequences

- A check that finds a fault makes an issue with the success criterion, and the correction adds a requirement or a scenario here.
