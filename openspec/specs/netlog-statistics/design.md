# netlog-statistics: decisions

## Context

Issue #68 kept "advanced statistics" out of the Netlog MVP and asked for a data model that can take them later. Issue #83 added them: participation per station over time, round counts and durations, check-in times and the net control rotation. All data is already on the device. Times are UTC with a quality (`exact | estimated | unknown`), and #83 says: "statistics must not invent precision". Many times are estimated or unknown. A session joined late has no start, a check-in heard afterwards is estimated, and the last turn of a net has no end.

## Decisions

### Derived, never stored

Netlog calculates the numbers each time from the records. There is no new store, field or schema version (`NETLOG_SCHEMA.version` stays 1). The alternative is to store totals. It is rejected (worked out, the README gives no reason beyond "always derived"): a stored total gets old after each correction, move or undo, and needs a migration.

### Calculated when opened, never at startup

The statistics read all sessions of a series. Netlog reads them only when the operator opens them, and again on a change while they are open. So the start of Netlog during a live net stays fast. Nothing leaves the device: the statistics work offline, like the rest of Netlog.

### Never invent precision

Each duration carries its quality and the number of items that could not be measured. An unknown value is "–" on the screen and an empty CSV cell, never 0. A 0 would say that the station was there for no time. A sum with left-out items is marked "≥" ("at least") with "(+n ohne Zeit)" ("(+n without time)"). The source is #83 and `tools/netlog/AGENTS.md` ("never invent precision").

### Speaking time is an estimate and an upper bound

Netlog records when a turn starts, not when it ends. So a turn lasts until the next turn of the round starts, and pauses count too. The value is always marked as an estimate, also when it is 0. Only turns with two exact times count. The others are left out and counted. The alternative is a fixed length for each turn. It is rejected (worked out): it would be an invented value.

### One station across sessions

Participants are one station when they share a station profile or a base callsign (`OE/DL0QXA/P` and `DL0QXA`). They are never joined after "Nicht dieselbe" ("Not the same"), or when both took part in one session: that is a callsign that two people used. Incomplete callsigns are never joined and not counted as stations, because a pattern like `OE0QX?` can be several stations. The joining is greedy in time order, so the result is the same each time.

### Series only, no filter, no manual merge

Statistics are for the sessions of one series. An ad-hoc session has no series card. A date filter, a manual merge of stations and a view across series are not part of #83 (README). The identity rules above take the place of a manual merge.

### ASCII marks in the PDF

The PDF fonts (Helvetica in WinAnsi, and the embedded subset for letters such as Ł, č and ő) have no "≈", "≥" or "✓". So the PDF writes "~", ">=" and "+", and the legend and the estimate note use the same marks, so that they agree. Letters print as on every printout of the tools (issue #283).

### One UTC stamp in the PDF

The sheet has one date stamp, "Erstellt" ("Generated") with the UTC date and 24-hour time, top right on each page. Before, the page head printed "gedruckt" in the display zone and the model added a UTC stamp: two different stamps on one sheet (commit "Show one UTC date stamp in the statistics PDF header").

### The exports are not backups

The PDF and the CSV are a view of the numbers for other people. They cannot be restored, so they do not set the backup time, and the help says "ein Export ist keine Sicherung" ("an export is not a backup").

### The PDF has callsigns and names only

The statistics sheet is for passing on. It has no notes and no personal data beyond what the roster PDF shows.

## Consequences

- A series with many sessions takes some time to calculate. The status line says so, and the export buttons wait for the result.
- Two people who use the same callsign in different sessions are one station unless the operator marks them "not the same".
- Turns and notes per round and per station are calculated but not shown. Only the CSV has turns and notes per station and session.
