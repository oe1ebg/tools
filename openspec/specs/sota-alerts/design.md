# sota-alerts: decisions

## Context

An operator plans an activation and has these questions:

- Which summits have an alert in the next days?
- Which alerts are the own ones?
- Which other summit would give the most contacts with the activators that are out already?

## Decisions

### No archive

The public feed has only a moving window of the next days and no parameter for dates. On 2026-09-12 it had the alerts from 2026-09-12 to 2026-09-17. So the date range filters inside what the feed has. An archive needs a job that runs regularly and a permanent storage, which is a project with a server and not a static page. For a range in the past the tool says this and leads to the pages of the summit. The tool does not show an empty map without a reason.

The spots of other operators and contacts from summit to summit are not in the tool for a similar reason. When this was checked, no public SOTA endpoint without a login had usable data.

### 14 days at the start

Most alerts are for the next days, but a few are far in the future. In one feed of about 350 alerts, one was two years ahead. With the last date of the feed as the default, the first view would be much too wide. The calendar still offers all dates of the feed.

### Old alerts are better than an empty map

A failed refresh does not remove what the operator works with. The tool marks the alerts as old in the status bar, where the operator cannot confuse them with new ones (#13).

### One wrong alert does not hide the others

The tool leaves out single damaged alerts and counts them. But if none is valid, the format of the feed has probably changed, and an empty map would look like "no alerts".

### Bands and modes: best effort, never hide an alert silently

SOTA has the frequency as free text: "145-fm, 14-ssb, 7-ssb", but also "7-14-28 SSB 144.200 SSB 144 FM", "146,52-FM" or "Hf, cw, vhf". No rules read all of it. The tool accepts some wrong results, and what it does not know is "other" and can be selected. In about 350 real alerts, about 6 % had the band "other" and about 3 % the mode "other". A bare "2" for 2m cannot be told from 2 MHz. Alternative: strict rules. Rejected: they would leave out alerts.

### Offer only what is there

The panel has the bands and modes of the alerts in the range, so no choice leads to an empty map by itself.

### Longest part of a callsign

`OE1ABC/P` and `W4/OE1ABC` need the same result, without a list of all additions. The longest part between the slashes is nearly always the callsign. The tool can read an unusual callsign in the wrong way.

### Nearest first with a reference

With a reference, the question of the operator is "who is near to this summit?". So the list changes its order from time to distance, and a line says why.

### UTC first

Amateur radio and SOTA use UTC. The local time is one press away, and the popup shows both. The date range stays in UTC, because the dates of the feed are UTC dates. The form of dates and times is in `date-time-format`.

### A closed warning comes back when it applies anew

The operator can close each warning above the map (#366). The tool keeps this in memory only, so a reload shows all warnings again. A closed warning comes back when it says something new. A position warning comes back when it names another summit. A date-range warning comes back when the range changes. A warning about a failed action comes back when the action fails again. A render that does not show the warning does not reopen it. So a filter that hides a placeholder summit for a while does not bring its warning back. Alternative: reopen on each render or keep closed until the reload. Rejected: the first brings back a warning that the operator knows already, and the second hides a new problem.
