# adif-editor: decisions

## Context

Operators want to look at a log and correct it before an upload, on their own computer. They want a page that can be read and checked. The editor is one page of plain ES modules, and one HTML file without a server.

## Decisions

### An own editor

In September 2026 nothing else did this. Loggers (Log4OM, DXKeeper, Cloudlog, ADIF Master) are programs or servers and cannot be a part of a website. Websites that show ADIF files upload the log, which has the callsign, the locator and the times of the operator. Libraries for ADIF exist, but without a table to edit. A notebook (Jupyter) is for analysis. It would load tens of megabytes to read a simple text format, and it is not made to edit a grid.

### A cell stores its value when the focus leaves it

This is also true for selection lists: some browsers change the value of a closed list at each step with the arrow keys. To store it at each change would put values in the log that the operator only passed. Esc restores the old value.

### A stored value is always shown as it is

A list gets an additional option for a value that it does not have. Alternative: show the nearest option or an empty one. Rejected: the log would change when the operator only looks at it.

### The calendar only gives a date

A visible date field of the browser shows the date in the form of the browser's language. The editor therefore uses a text field with ISO 8601 and takes only the value from the calendar. There is no picker for times, because it shows AM and PM in some languages.

### An own dialog instead of `confirm()`

A page that shows the editor in a sandboxed frame can block `confirm()`. The questions before a new log, before clearing and before a row or a column is removed must also work there.

### Ask before a row or a column is removed

"×" deletes log data, and Enter on it is an easy mistake in a table where Enter normally goes one row down. The editor always asks first (decision of the owner, 2026-12-16, #281). Alternative: an undo, which `AGENTS.md` prefers. Not chosen: the editor has no history, and an undo needs rules for each sort, import or edit after the removal. After the question the focus goes to "×" and not to a cell, because a cell opens the keyboard of a phone.

The question can open with its button "Remove" under the pointer. The second click of a double click on "×" must not confirm it. The browser counts the clicks of a mouse, so the setting of the operator for a double click applies. WebKit (Safari on iPhones) does not count taps, and browsers move a tap beside a button onto it. Thus a tap less than half a second after the tap before does nothing, at each place of the screen. This holds until the operator makes a pause. Alternative: no answer at all for a short time. Rejected: it is too short for a slow double click, and it also stops a single click.

### Only the visible rows exist, all columns exist

A log of 50,000 QSOs with 180 fields would have nine million cells. The page has only the rows near the visible part, with one height for all. Alternative for the columns: the same. Rejected: it would change the structure of the table for the keyboard and for screen readers, and the measured times are good without it.

### Core fields first

Some logs start with fields that nobody reads, and CALL is far to the right (#108, B4). The order of the table is a setting of the view. It never goes into a file.

### No storage of the log

The editor keeps the settings of the view but not the log. The log belongs in the file of the operator. The browser asks before changes are lost.

### The licence text of the single file is at the end of the help

`adif-editor.html` is a copy of Bootstrap, so it must have the licence text (#274). The help is a dialog, so the text takes no space from the table, and it scrolls also in a low frame. Alternatives: the panel "Über ADIF-Konformität und Prüfung" / "About ADIF compliance & validation". Rejected: it hides while the operator scrolls the table, and an open text takes height from the table. A new footer. Rejected: it always takes height from the table.

## Consequences

- A row has one line, and the full value is visible only in the cell with the focus and in the export.
- After a reload the operator must load the file again.
- Each removal of a row or a column needs one more step, and is final after a yes.

### The toolbar in two groups (#369)

The log and the export are two named groups. The room between them is larger than inside a group in both directions (`column-gap-3` and `row-gap-3` on the toolbar, `gap-2` in a group), so the groups read apart also when the export group wraps below the log group. "tools" is in no group and stays last, so the next Tab after it goes into its panel. A wrapped group fills its line, so "tools" cannot share the last line of the export group. The owner accepted one extra toolbar row at some widths for this (2026-12-29). The accepted rows (de / en) are the limit of the test "toolbar: no more rows than recorded, …": 1728 px 2/2, 1440 px 2/2, 1024 px 3/2, 768 px 5/5, 390 px 7/7, 320 px 8/7. Before the groups they were 1/1, 2/2, 2/2, 4/4, 7/6 and 8/7.
