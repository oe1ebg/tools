## Context

Issue #252 asks to replace Confirm's own menu and panel widgets with Bootstrap 5.3 components, and to choose per panel between collapse and offcanvas. The operator uses these panels while a net runs: the log and the entry form must stay in view.

## Decisions

### Both panels are a collapse, not an offcanvas

Bootstrap's offcanvas is a dialog: it traps the focus and covers the page. The operator looks up a place or prepares a new log while the log stays visible and usable. A collapse follows the APG disclosure pattern, which is what the panels were before. Focus: when a panel opens, the first field (the title, the search field) gets the focus as soon as the panel starts to open, not after the animation, so the keys an operator types at once are not lost; when the panel closes from inside, the focus goes back to the button that opens it.

Rejected: offcanvas (modal, hides the log, a focus trap during a live net).

### The menus are dropdowns without `role="menu"`

The "Exportieren" list holds a select and a check box (the CSV options). With `role="menu"` this is invalid ARIA (axe `aria-required-children`). The dropdowns keep plain buttons in a list. The keys follow the APG menu button: Enter, Space or ↓ open the menu with the first entry focused, ↑/↓ move, Esc closes and returns the focus to the button. Bootstrap's dropdown takes ↑/↓ from a `<select>` in a menu; the CSV separator stops that so it keeps its own keys.

Rejected: `role="menu"` (invalid with form controls inside); a radio group for the separator (more change for the same result).

### The phone layout stays a table with a custom card block

Bootstrap has no responsive table-to-card component. Its breakpoints are 576 and 768 px, not the 640 px Confirm uses, and its `.table-<variant>` colours are fixed and do not follow the theme. A second rendering of the rows as `.card` elements would break the keyed row reuse (`syncRows`) or the table semantics for screen readers. The card block in `style.css` stays, marked `custom:`; the cell content moves to utilities where a utility says the same.

### One owner of the open state

The Bootstrap instance owns open, closed and `aria-expanded` of each menu and panel. Our code only listens to its events (`show`/`shown`) and calls `hide()`. Notfunk loads the JS bundle too, so the shared location panel has one mechanism in both tools.

## Consequences

- Confirm and Notfunk load `bootstrap.bundle.min.js` (about 80 kB); the precache and the single-file bundles include it.
- A panel ignores a toggle while it animates (0.35 s, none with reduced motion). This is Bootstrap's behaviour.
- Dropdown menus use the tools' layer 20 (`bootstrap-theme.css`), below the suggestion lists and the update bar.
