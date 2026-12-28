# netlog-app: decisions

## Context

Issue #68 requires Netlog "fully available in German and English". It also requires the browser language on first use, a switch that keeps the work, the same terms everywhere and ISO dates with the zone. Radio data is in UTC, but operators in Austria run their nets in local time. The desktop is the main layout, but narrower screens must keep every workflow.

## Decisions

### Two dictionaries with the same keys

Every text goes through a translation key in `js/lang-de.js` and `js/lang-en.js`. A node test checks that both files have the same keys and placeholders and that every key in the code and the page exists. A missing key shows the English text, then the key, never an empty place. Users' text is never translated (issue #68).

### The first language of the browser decides

Netlog starts in German only when the first language of the browser is German, else in English (issue #68). A saved choice always wins. Alternative: German when German is anywhere in the list. Rejected: a person who put English first wants English.

### The switch works in place

The switch changes every text without a reload, so typed input, drafts, focus and scroll stay (issue #68: "Switching language preserves drafts, focus and data"). The shared offline and update texts are in the old language at that moment. The switch replaces them with the same message in the new language.

### UTC by default, local time on request

Radio data is in UTC (root `AGENTS.md`), so UTC is the default. Commit 652027a8 added local time on request, because a net is announced and run in local time. Stored times stay UTC. Only the display and the reading of a typed handover time follow the switch, so a backup or an export never depends on the setting.

### Zone names as people say them, per instant

Commit b2d89d96: local time names the zone as people say it, in the interface language ("MESZ" / "CEST"), like Confirm since #130. Local time shows "UTC+3" where a zone has no name. Each time has the name of its own instant, so a time from before a change of the clocks keeps its name.

### No zone name on note lines in local time

The time at the start of a note shows "UTC" in UTC mode, and no zone name in local time. The header switch says which zone it is (comment in `js/notes.js`). The README gives no reason beyond this. The reason worked out here is that the note lines are dense, and the zone name would repeat on every line. The README says "every time carries it" (conflict 2 of the change `244-baseline-netlog`).

### Notes and My Turn in one tab

Commit 291947c5: the list of participants is one left column in every view, and the tabs are on top of the view. Live Notes and My Turn are one tab "Notes": my own station shows My Turn, and any other station shows its notes. Notes about myself are of no use, and one tab less fits a narrow screen.

### The sessions screen is not a workspace

Commit 187eccea: the sessions screen has no tabs, no round and no list of participants. "← Sessions" leaves a session, and a session row enters it again. It is a place to choose and to back up, not to work during a net.

### One header row with mode and saving

The header has one status chip that says "✓ OK" or what needs a look, and its panel has the details (see netlog-panels). Mode and saving stay as chips of their own: they change what the keys do and whether the work is safe (README, "Status chip"). On a phone the header scrolls away with the page, because it would cover a third of the screen (comment in `style.css`). Thus on a phone the mode and the save state are out of view while the operator scrolls. This is a known exception to the rule "live state at a fixed place" of the root `AGENTS.md`.

### Bootstrap look

The views, forms and dialogs use the vendored Bootstrap with the shared theme (commit 332de170, issue #237). `style.css` holds only what Bootstrap lacks, each rule with its reason (root `AGENTS.md`, "Bootstrap first").

## Consequences

- A new text needs a key in both dictionaries, or the node test fails.
- A person who changes the zone of the device sees the times in the new zone, and the stored data does not change.
- In local time a note line alone does not say its zone, so the operator must look at the header.
