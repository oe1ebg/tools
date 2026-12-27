# sota-alerts: decisions

## Context

An operator plans an activation: which summits have an alert in the next days, which alerts are the own ones, and which other summit would give the most contacts with the activators that are out already.

## Decisions

### No archive

The public feed has only a moving window of the next days and no parameter for dates. On 2026-09-12 it had the alerts from 2026-09-12 to 2026-09-17. So the date range filters inside what the feed has. An archive needs a job that runs regularly and a permanent storage, which is a project with a server and not a static page. For a range in the past the tool says this and leads to the pages of the summit, instead of an empty map without a reason.

The spots of other operators and contacts from summit to summit are not in the tool for a similar reason: when this was checked, no public SOTA endpoint without a login had usable data.

### 14 days at the start

Most alerts are for the next days, but a few are far in the future. In one feed of about 350 alerts, one was two years ahead. With the last date of the feed as the default, the first view would be much too wide. The calendar still offers all dates of the feed.

### Old alerts are better than an empty map

A failed refresh does not remove what the operator works with. The alerts are marked as old in the status bar, where they cannot be confused with new ones (#13).

### One wrong alert does not hide the others

Single damaged alerts are left out and counted. But if none is valid, the format of the feed has probably changed, and an empty map would look like "no alerts".

### Bands and modes: best effort, never hide an alert silently

SOTA has the frequency as free text: "145-fm, 14-ssb, 7-ssb", but also "7-14-28 SSB 144.200 SSB 144 FM", "146,52-FM" or "Hf, cw, vhf". No rules read all of it. The tool accepts some wrong results, and what it does not know is "other" and can be selected. In about 350 real alerts, about 6 % had the band "other" and about 3 % the mode "other". A bare "2" for 2m cannot be told from 2 MHz. Alternative: strict rules. Rejected: they would leave out alerts.

### Offer only what is there

The panel has the bands and modes of the alerts in the range, so no choice leads to an empty map by itself.

### Longest part of a callsign

`OE1ABC/P` and `W4/OE1ABC` need the same result, without a list of all additions. The longest part between the slashes is nearly always the callsign. An unusual callsign can be read in the wrong way.

### Nearest first with a reference

With a reference, the question of the operator is "who is near to this summit?". So the list changes its order from time to distance, and a line says why.

### UTC first

Amateur radio and SOTA use UTC. The local time is one press away, and the popup shows both. The date range stays in UTC, because the dates of the feed are UTC dates. The form of dates and times is in `date-time-format`.

### A closed warning comes back when it applies anew

The operator can close each warning above the map (#366). The tool keeps this in memory only, so a reload shows all warnings again. A closed warning comes back when it says something new: a position warning when it names another summit, a date-range warning when the range changes, a warning about a failed action when the action fails again. A render that does not show the warning does not reopen it, so a filter that hides a placeholder summit for a while does not bring its warning back. Alternative: reopen on each render or keep closed until the reload. Rejected: the first brings back a warning that the operator knows already, the second hides a new problem.
