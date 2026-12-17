# print-colours: decisions

## Context

`tokens.css` is the one owner of colours: one light set, and one dark set that overrides it. The dark set had no media condition, so it also applied to paper. The print styles of the tools set only a white page and black text. Each text with a token colour kept its dark-theme value.

## Decisions

### The dark set applies only on the screen

Each dark colour set stands in `@media screen`: the one in `tokens.css` and those of SOTA Alerts and of the roster report in Netlog. The light set has no media condition, so a print always gets it. No colour value is copied.

Alternatives:

- Print colours in the print styles of Netlog. Rejected: they copy values from `tokens.css`, and the other tools keep the fault.
- `theme.js` changes the theme on `beforeprint` and changes it back on `afterprint`. This would also cover Bootstrap's dark rules for controls. Rejected: if `afterprint` does not come, the screen keeps the wrong theme, and the maps paint again for each print.

## Consequences

- A new dark colour set of a tool must also stand in `@media screen`. If not, a print has light and dark colours together.
- Print styles choose what is printed. They set no token values.
- Bootstrap's dark rules for controls still apply when the browser prints a whole page in the dark theme. The report has no such controls.
