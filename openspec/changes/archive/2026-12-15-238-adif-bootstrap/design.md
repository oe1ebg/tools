## Context

Issue #238 moves the ADIF editor to Bootstrap 5.3. The editor shows logs of 50,000 QSOs × 180 fields in a virtual table: some thousand cells exist at a time, all rows have the same height, and the column widths come from a measured font. `adif-editor.html` also runs from `file://` and in an `<iframe>`.

## Decisions

### Collapse only for the tools panel

Only the panel itself knows if "Werkzeuge" / "tools" is open, so the Bootstrap instance owns the state and `aria-expanded`. The list of issues keeps `hidden` and `trackExpanded()`: the validation also closes it, and a collapse ignores `hide()` while it moves. This is the rule of #237. The statistics and "About ADIF compliance" stay native `<details>`, the progress bar a native `<progress>`.

### The table is a `.table` with its own rules on top

`.table` gives the colours, the padding and the lines. The rules under `.log-table` add what Bootstrap lacks: the sticky head and row numbers, one row height, fixed column widths, flagged cells and selects without a frame. Bootstrap paints row states with an inset shadow on each cell; the table switches it off. Alternative: no `.table`, all rules our own. Rejected: the same padding and lines twice.

### The font size of the table is on its scroll container

`measureFont()` measures a probe in `#drop`. With the 14 px on the table, the probe would have another size than the cells, and the columns would be too narrow. A test checks that a long value fits its column.

### `forms.css` is not loaded

It is a legacy sheet that #239 removes. Its rules for all buttons and selects would also hit the buttons and selects in the rows of the table. Bootstrap's `-sm` controls fit the dense bars.

### 44 px on touch only for the frequent actions

"add file(s)…", "export .adi" and the buttons of the dialogs are 44 px high on touch. The other controls have 24 px or more (WCAG 2.5.8): the toolbar takes some lines on a phone, and the table needs the room.

## Consequences

- The tools panel ignores its button while it moves (0.35 s). This is Bootstrap's behaviour.
- `adif-editor.html` is 80 KB larger: Bootstrap's JS bundle.
