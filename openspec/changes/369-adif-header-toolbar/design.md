## Context

The shared parts exist: `.btn.disclosure` in `tools/shared/css/bootstrap-theme.css` and `closeOnEscape()` in `tools/shared/js/panels.js` (#371), and the `#github-link` markup in `tools/sota-alerts/index.html` (#382). The editor opts in to them.

## Decisions

### The open state has its existing owners

The Bootstrap collapse writes `aria-expanded` of "tools". `trackExpanded()` (`tools/shared/js/dom.js`) writes it for "show issues". The CSS reads the attribute for both. `updateIssuesButton()` now writes only the text.

### The GitHub link is a copy, kept equal by a test

The tools are static HTML without templates. `tests/e2e/header-layout.spec.mjs` compares the two links without their `href`.

### Toolbar rows: baseline

Rows of `#toolbar` on `main`: the number of distinct vertical centres (more than 10 px apart) of its visible buttons, fields, selects, button groups and `#stats`. Maximum over chromium, firefox and webkit for 1440 to 768 px, and over mobile-chromium and mobile-webkit for 390 and 320 px. An empty editor and one with `tests/e2e/fixtures/sample.adi` give the same numbers.

| Width | de | en |
| --- | --- | --- |
| 1440 px | 2 | 2 |
| 1024 px | 2 | 2 |
| 768 px | 4 | 4 |
| 390 px | 7 | 6 |
| 320 px | 8 | 7 |

At 1728 px (not one of the widths that the issue names) `main` has 1 row.

### Toolbar groups: open

Measured with the groups as planned ("tools" after the export group, in no group, with icons from 768 px):

| Width | de | en |
| --- | --- | --- |
| 1440 px | 2 | 2 |
| 1024 px | 3 | 2 |
| 768 px | 5 | 5 |
| 390 px | 7 | 7 |
| 320 px | 8 | 7 |

1728 px: 2 rows. The causes:

- A wrapped group fills its line, so "tools" cannot share the last line of the export group (768 px, 390 px en). Smaller gaps or padding do not change this.
- At 1024 px (de) the export group and "tools" are about 100 px wider than the line, mostly because of the icons.
- The log group is as wide as its buttons and the whole overview text, so at 1728 px the export group goes to a second line.

With "tools" as the last button of the log group and `#stats` at `flex: 1 1 18em`, every width meets the baseline. But then the seven controls of the export group are between "tools" and its panel in the Tab order. This breaks the scenario "Open with the keyboard" of `adif-panels` (the next Tab goes to the template field).

The decision is with the owner (#369). This change does not yet contain the toolbar groups.
