# location-lookup: decisions

## Context

The lookup began with a brief ("Offline Vienna PLZ and Maidenhead Lookup") that had SQLite in the browser. The data is 181,000 addresses in Vienna, 16,000 places, and each PLZ in Austria. It must work from one file on a USB stick.

## Decisions

### JSON in memory in place of SQLite

The kinds of queries are few and fixed, and all of them are lookups in an index. The text search of SQLite does not accept typing errors, so a second index would be necessary in each case. Also, sql.js holds the whole database in memory. Measured on an M-series Mac: 24 ms to read and 180 ms to build the index. A search takes about 60 ms with a processor that is 6 times slower. Change to sql.js if the data is above about 8 MB compressed, or if the index or a search is too slow on phones. Only the data layer would change.

### The spelling rules are in JavaScript only

They run when the index is built, so there is no second version in Python that must stay equal.

### An estimate has a limit for its level

A corner, a place of a kind near an area, or all words in a longer name can have a high score and be wrong. They are "wahrscheinlich" at most, so the default setting does not use them without the operator. The nearest house number and an area found by its name have no such limit (conflicts 25 and 26 of the change `242-baseline-confirm`). A street name such as "Bahnhofstraße" exists in many municipalities, and a caller can mean the one at home.

### The zone of a short UTMREF comes from the own position

The search reads a UTMREF without a zone in the zone of the own position, or else in 33U. The alternative is to refuse it. Rejected: the stations of a net are mostly in one zone. The result says which zone was used, so a wrong guess is visible. (Worked out from the code.)

### No BMN and no Gauß-Krüger

They need a change of the datum (MGI to WGS84). This is a feature of its own if somebody needs it.

### Links to online maps, and no online search

The links open only when the operator selects one, and they are hidden without a network. So the tool itself makes no request and works offline.

### Complete data: the stated count and a minimum for each district

The build refuses an answer of the server of the city with fewer entries than it states. The build also refuses an answer with fewer than about 80 % of the usual count of that district. The stated count alone is not sufficient: nobody looks at the weekly build, and the server can state a count that is too small. A minimum for the total does not find a district that is half empty. A comparison with the last release needs the old data in each workflow and an override for a real change. Not found: a loss of less than about 20 % of a district when the answer states the smaller count. (Change `284-location-complete-address-data`.)

## Consequences

- A change of the ranking is checked with the gold set (`tests/location-goldset.txt`): no wrong automatic result.
- Each case that the search misses in the field goes into the gold set.
