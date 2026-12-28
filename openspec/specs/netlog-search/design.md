# netlog-search: decisions

## Context

During a net the operator remembers a word, not the station or the date: "who talked about the beam antenna?". Issue #68 asks for an offline search across the current and the earlier sessions, with session, round and station of each result. The search must open the exact match and return with the unfinished input. Issue #90 added the filters by series and by station and the round topics.

## Decisions

### Local records only, no lookup

The search reads the records of this device and nothing else. Issue #68: "Local search must not trigger external lookups." The data of the nets is private (issue #90: "No silent publishing"), and the tool must work in the field without a network. The alternative is to also ask the callsign services. It is rejected for these reasons. Lookup links stay user-opened links (see netlog-stations).

### A pure function, the dialog apart

The matching is one function without page, storage or network (`js/search.js`), so the node tests check every field, filter and order without a browser. The dialog only hands in the records and shows the results. The README gives this as the code layout. The reason that it is testable is from the test file header.

### Case and accents fold, callsigns compare in capitals

Operators type fast and without accents ("Floridsdorf", "Olforderung"). So the search compares texts after folding (Unicode NFD without combining marks, small letters), and marks the match in the original text. The search compares a callsign as a part, in capitals and without spaces, so `qxb` finds `OE0QXB` and `OE0QXB/P`. The `?` of a provisional callsign matches as a character. The README gives no reason for the different rule for callsigns. The reason worked out here is that callsigns are stored in capitals, and folding would gain nothing.

### The open session first

The current net is what matters during a net. So the results of the open session come first, then the newer sessions. Within a session an exact callsign comes before a partial one, stations before texts, and later notes first. The limit of 200 results has no reason in the README. The reason worked out here is that it keeps the dialog fast with many years of nets, and a better query finds the rest.

### "This session" is the first choice

The dialog starts with "this session" and keeps the last choice while the page is open. The README gives no reason. The reason worked out here is that during a net the operator searches the open net, and the history is one choice away. The help text "search (all sessions, offline)" does not say this (conflict 47 of the change `244-baseline-netlog`).

### The station filter uses the rule of the station history

"Only OE0QXA" finds the records that the station history would show. These are the records with the same station profile or the same full callsign, and a partial callsign only after "Same station" (issue #90). The alternative is to compare the callsign text. It is rejected: the search would lose a partial callsign that the operator linked, and would find a different station with a similar callsign.

### A round topic opens in the Continuous Log

First (commit b09e642c) a round topic opened the round list of Net Control. That list was removed when the tabs came (commit 291947c5), so a topic now opens its round, expanded, in the Continuous Log. The title of the browser test still says "open in Net Control" (conflict 46).

### The origin is taken when the dialog opens

The search takes the place to return to when it opens, because the dialog takes the focus. The search drops the place when the dialog closes without a result, so `b` does not return to a place that the operator never left. The search saves the drafts first, so a jump to another session loses nothing.

### No visible search button for now

The page has a button "/ Suche" / "/ Search", but it is hidden ("not shown for now" in `index.html`). No reason is given. This breaks the rule of `tools/netlog/AGENTS.md` that each command also has a button (conflict 3).

## Consequences

- The search finds only what this device stores. The operator must first restore a net logged on another device from a backup.
- Deleted records and inactive replies, points and tasks are never found. A restore of a deleted record makes it searchable again.
- Without a hardware keyboard (a phone), the search cannot be opened until the button is shown.
