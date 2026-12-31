# sota-alerts Specification

## Purpose

The tool shows planned activations of summits ("alerts") from the feed of Summits On The Air (SOTA), on a map and in a list. An operator sees who is on a summit in the next days, on which band and in which mode, and finds the own alerts.

Scope: SOTA Alerts, which needs a network and has no offline file. The requests and their limits are in [sota-requests](../sota-requests/spec.md). One summit and the comparison of two are in [sota-summits](../sota-summits/spec.md). The map is in [sota-map](../sota-map/spec.md), the panels are in [sota-panels](../sota-panels/spec.md), and typed dates are in [date-time-format](../date-time-format/spec.md). The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 8 and 9 of the change `246-baseline-sota-wavelog`):

- An empty or incomplete first date also gives the note about dates outside of the feed.
- The tool reads a date of the feed without a time zone as local time and not as UTC.

## Requirements

### Requirement: Valid answer of the feed

An answer of the alerts feed SHALL count as loaded only if it is a list. A list with entries of which none is valid SHALL count as a failed load. An empty list SHALL be valid.

Tests: `tests/sota-alerts.test.mjs` ("parseAlerts: the feed must be a list; malformed items skipped, all malformed = broken"); `tests/e2e/sota-alerts.spec.mjs` ("malformed alert responses are failed refreshes; the next valid one recovers").

#### Scenario: Error page in place of data

- **WHEN** the server answers with an HTML page or with `{}`
- **THEN** the load failed, and the warning gives the reason

#### Scenario: No alerts

- **WHEN** the server answers with an empty list
- **THEN** the page shows "0 alerts · 0 summits on map · 0 yours" / "0 Alerts · 0 Gipfel auf der Karte · 0 eigene" without a warning

### Requirement: Damaged single alerts

An alert SHALL be valid if it has an association, a summit code and a readable date and time in the form `YYYY-MM-DDT…`. The tool SHALL leave out the other alerts and SHALL say how many.

Tests: `tests/sota-alerts.test.mjs` ("parseAlerts: the feed must be a list; malformed items skipped, all malformed = broken"); `tests/e2e/sota-alerts.spec.mjs` ("malformed alert responses are failed refreshes; the next valid one recovers").

#### Scenario: Two damaged entries

- **WHEN** the feed has two valid and two damaged alerts
- **THEN** the valid ones are shown, and the warning is "the page skipped 2 malformed alerts in SOTA's feed." / "die Seite hat 2 fehlerhafte Alerts im SOTA-Feed übersprungen."

### Requirement: Failed refresh keeps the alerts

When a refresh fails, the tool SHALL keep the alerts and the visible area of the map. It SHALL mark the alerts as old in text and SHALL warn with the reason (WCAG 2.2 SC 1.4.1, 3.3.1; issue #13). The next good refresh SHALL remove the mark and the warning.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a failed refresh keeps the last-known alerts, marked as such"). The visible area: no test.

#### Scenario: Server is busy

- **WHEN** alerts are on the screen and "refresh alerts" / "Alerts aktualisieren" fails
- **THEN** the status bar says "⚠ alerts as of 2026-12-17 14:05Z (refresh failed)" / "⚠ Alerts von 2026-12-17 14:05Z (Aktualisieren fehlgeschlagen)", and the alerts stay

### Requirement: First load fails

When no alerts were loaded before, a failed load SHALL leave the map without alerts. In this case the tool SHALL give a warning with the reason and the advice to press "refresh alerts". The tool SHALL show the pinned summits.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a hung alerts request runs into the deadline; refresh works afterwards"). Pinned summits: no test.

#### Scenario: HTTP 503 at the start

- **WHEN** the page opens and the SOTA API answers with 503
- **THEN** the warning starts with "could not load SOTA alerts (alerts request failed: HTTP 503)" / "die Seite konnte die SOTA-Alerts nicht laden (Abfrage der Alerts fehlgeschlagen: HTTP 503)"

### Requirement: Time of the alerts

The status bar SHALL say when the alerts on the screen were loaded, with the date and the time.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a failed refresh keeps the last-known alerts, marked as such"); `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; …").

#### Scenario: Alerts loaded

- **WHEN** the alerts were loaded on 2026-12-17 at 14:05 UTC
- **THEN** the status bar has "alerts as of 2026-12-17 14:05Z" / "Alerts von 2026-12-17 14:05Z"

### Requirement: Date range

The map and the list SHALL show the alerts from the first to the last date of the range, both included. The dates SHALL be UTC dates. A field that is empty or has no complete date SHALL NOT limit its side. How a date is typed is in `date-time-format`.

Tests: `tests/sota-alerts.test.mjs` ("date window: bounds, inclusive filter, 14-day default capped at the data"); `tests/e2e/sota-alerts.spec.mjs` ("the date range is typed as ISO dates, and local times are ISO and 24-hour").

#### Scenario: Last minute of a day

- **WHEN** the range is 2026-10-07 to 2026-10-09 and an alert is at 2026-10-07 23:59 UTC
- **THEN** the alert is shown

#### Scenario: Last date is empty

- **WHEN** the range has only a first date
- **THEN** all alerts from this date on are shown

### Requirement: Range at the start

When a field of the range is empty after a load, the tool SHALL fill it. An empty first date SHALL get the first date of the feed. An empty last date SHALL get the 14th day from there, but not later than the last date of the feed. A refresh SHALL NOT change a field that has a text.

Tests: `tests/sota-alerts.test.mjs` ("date window: bounds, inclusive filter, 14-day default capped at the data"); `tests/e2e/sota-alerts.spec.mjs` ("the date range is typed as ISO dates, …"). The refresh: no test.

#### Scenario: One alert far in the future

- **WHEN** the alerts are from 2026-10-07 to 2026-10-12, and one is on 2026-12-01
- **THEN** the range is 2026-10-07 to 2026-10-20

### Requirement: Today

"today" / "heute" SHALL set both dates to the current UTC date.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("the date range is typed as ISO dates, and local times are ISO and 24-hour").

#### Scenario: After midnight in Vienna

- **WHEN** it is 00:30 on 2 July 2026 in Vienna and the operator presses "heute"
- **THEN** both dates are 2026-07-01, the UTC date

### Requirement: Range without data

If the range starts before the first or ends after the last date of the feed, a note SHALL name the dates of the feed. If the range ends before today (UTC), a note SHALL say that the feed has only planned activations. This note SHALL also say that the links of a summit lead to its history.

Tests: no test.

#### Scenario: Range in the past

- **WHEN** the range is 2026-12-01 to 2026-12-02, today is 2026-12-17 and the feed starts today
- **THEN** both notes are there: "The date range is fully in the past…" / "Der Zeitraum liegt ganz in der Vergangenheit…" and "SOTA's public alerts feed currently only covers…" / "Der öffentliche Alert-Feed von SOTA umfasst derzeit nur…"

### Requirement: UTC or local time

A switch in the header SHALL select UTC or the local time zone for all times of alerts. UTC SHALL be the default, and the tool SHALL keep the choice. The local choice SHALL name the zone and its offset. The date range SHALL stay in UTC.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("the local time choice names the zone and its offset", "the date range is typed as ISO dates, …"); `tests/sota-alerts.test.mjs` ("time display: UTC primary by default, local as the other zone"). The kept choice: no test.

#### Scenario: Local time in Vienna

- **WHEN** the operator selects "Europe/Vienna (UTC+1)"
- **THEN** an alert at 2026-12-17 14:05 UTC is in the list as `2026-12-17 15:05`, and the two dates of the range do not change

### Requirement: Form of the times

The list, the pinned summits and the search results SHALL show the date and the time of an alert. The popup SHALL show the date and the time of each alert in the selected zone. Below it, the popup SHALL show the other zone, with its date only when that is another day. A time in UTC SHALL have `Z`. (#403)

Tests: `tests/sota-alerts.test.mjs` ("time display: …"); `tests/e2e/sota-alerts.spec.mjs` ("cards in Vienna › …"); `tests/e2e/sota-i18n.spec.mjs` ("the card in German: …").

#### Scenario: The same alert in the two places

- **WHEN** the device is in Vienna, UTC is selected and an alert is at 2026-12-17 14:05 UTC
- **THEN** the list has `2026-12-17 14:05Z`, and the popup has `2026-12-17 14:05Z` with "local 15:05" / "lokal 15:05" below it

#### Scenario: Another day in the other zone

- **WHEN** the device is in Vienna, UTC is selected and an alert is at 2026-12-17 23:30 UTC
- **THEN** the popup has `2026-12-17 23:30Z` with "local 2026-12-18 00:30" / "lokal 2026-12-18 00:30" below it

#### Scenario: Local time selected

- **WHEN** the device is in Vienna, local time is selected and an alert is at 2026-12-17 14:05 UTC
- **THEN** the popup has `2026-12-17 15:05` with "UTC 14:05Z" below it

### Requirement: Bands and modes from the text of the alert

The frequency of an alert is free text. The tool SHALL find bands and modes in it as in the table, and SHALL NOT change the text. An alert without a known band or mode SHALL have the band or the mode "other".

Tests: `tests/sota-alerts.test.mjs` ("band/mode facets from free-text frequencies").

#### Scenario: What counts

- **WHEN** the text has one of these parts
- **THEN** the alert has this band or mode:

| Part | Result |
| --- | --- |
| a number with `m` or `cm` | that band |
| `HF`, `VHF`, `UHF` as a word | HF, VHF, UHF |
| a number in MHz inside an amateur band, with a point or a comma | that band |
| CW, SSB, FM, AM, DV, DMR, DSTAR, C4FM, DATA, FT8, FT4, RTTY or PSK, not inside a word | that mode |

#### Scenario: Examples

- **WHEN** the text is one of these
- **THEN** the result is:

| Text | Bands | Modes |
| --- | --- | --- |
| `145-fm, 14-ssb, 7-ssb` | 2m, 20m, 40m | FM, SSB |
| `146,52-FM` | 2m | FM |
| `Hf, cw, vhf` | HF, VHF | CW |
| `tba` | other | other |

#### Scenario: Known misreadings

- **WHEN** the text is one of these
- **THEN** the result is not what the operator meant:

| Text | Result | Reason |
| --- | --- | --- |
| `2-fm` | 160m, FM | 2 is read as 2 MHz |
| `70cm fm` | 70cm and 4m, FM | 70 is also read as 70 MHz |
| `145.5 c4fm` | 2m and 80m, C4FM and FM | 4 is also read as 4 MHz, and `fm` after a digit counts |

### Requirement: Bands and modes offered

"filters" / "Filter" SHALL offer 80m, 40m, 30m, 20m, 17m, 15m, 12m, 10m, 6m, 2m, 70cm, 23cm and each other band of the alerts in the date range, and the modes of these alerts. A selection SHALL NOT remove other choices. The bands SHALL be in the order of their frequency from 2200m to 13cm, then HF, VHF, UHF, "other" and any other band, such as 3cm.

Tests: `tests/sota-alerts.test.mjs` ("bands offered: …"); `tests/e2e/sota-alerts.spec.mjs` ("\"filters\" offers the 12 usual bands …").

#### Scenario: One band selected

- **WHEN** the alerts are on 40m and 2m and the operator selects 40m
- **THEN** 2m is still in the group

#### Scenario: Band above 13cm

- **WHEN** the alerts have `3cm ssb`, `tba`, `40m` and `145-fm`
- **THEN** the group has the 12 bands from 80m to 23cm, then "other" and 3cm, in this order

#### Scenario: No alerts

- **WHEN** the date range has no alerts
- **THEN** the group offers the 12 bands from 80m to 23cm and no mode

#### Scenario: A band outside the 12

- **WHEN** an alert in the date range has `5.355-ssb`
- **THEN** the group also offers 60m, between 80m and 40m

### Requirement: Filter by band and mode

Without a selection the tool SHALL show all alerts. With bands selected it SHALL show the alerts that have one of them. With modes selected it SHALL show the alerts that have one of the modes. With both, both SHALL match. Pinned summits SHALL stay on the map.

Tests: `tests/sota-alerts.test.mjs` ("band/mode filter: empty sets show all, otherwise both must match"); `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"). Pinned summits: no test.

#### Scenario: Band and mode

- **WHEN** 40m and SSB are selected and an alert has `7.032-cw`
- **THEN** the alert is not shown

### Requirement: Filter stays visible and kept

The tool SHALL keep the filter for the next visit. The button "filters" / "Filter" SHALL show the number of selected bands and modes, also when the date range does not offer them. Own callsigns SHALL NOT count. (Issue #372.) "clear filter" / "Filter löschen" SHALL remove all of them.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, …", "\"filters\" offers the 12 usual bands …"). The next visit: no test.

#### Scenario: Kept band without alerts

- **WHEN** 23cm is kept from the visit before and no alert of today is on 23cm
- **THEN** no alert is shown, the button says "filters (1)" / "Filter (1)", and "clear filter" shows the alerts again

#### Scenario: Own callsigns

- **WHEN** no band or mode is selected and the operator enters `OE1ABC` as an own callsign
- **THEN** the button says "filters" / "Filter" without a number

### Requirement: Own callsigns

The operator SHALL be able to enter own callsigns, with commas between them. The tool SHALL compare only the longest part between the slashes, without a difference between capital and small letters. The tool SHALL keep the field for the next visit.

Tests: `tests/sota-alerts.test.mjs` ("own callsigns: base call, portable prefixes and suffixes"); `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link").

#### Scenario: Portable and abroad

- **WHEN** the field has `oe1abc/p` and an alert is from `HB9/OE1ABC/P`
- **THEN** the alert is an own alert

#### Scenario: Another callsign

- **WHEN** the field has `OE1ABC` and an alert is from `OE1ABD`
- **THEN** it is not an own alert

### Requirement: Order of the list

The list SHALL have the own alerts first. Inside the own and inside the other alerts it SHALL have the nearest to the reference first, if there is a reference with a position. Without such a reference it SHALL have the earliest first. With a reference, a line above SHALL name the order.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the line). The order: no test.

#### Scenario: Reference selected

- **WHEN** Hermannskogel is the reference
- **THEN** the line says "sorted by distance to Hermannskogel" / "nach Entfernung zu Hermannskogel sortiert"
- **AND** after the own alerts the first alert is the one on Hermannskogel itself, if there is one, then the nearest summit

### Requirement: Row of an alert

A row SHALL have the callsign, the summit, the date and time, and the frequency as SOTA delivers it. With a reference it SHALL also have the distance and the height difference, and the row of the reference SHALL have "★".

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the distance).

#### Scenario: Two alerts and a reference

- **WHEN** OE/WI-001 is the reference and OE/NO-001 has an alert too
- **THEN** the row of OE/WI-001 has "★", and the row of OE/NO-001 has the distance

### Requirement: Counts

The status bar SHALL show the number of alerts after all filters. It SHALL also show the number of summits on the map with the pinned ones, and the number of own alerts.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"); `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; …").

#### Scenario: Two alerts and one other pin

- **WHEN** two alerts are shown, one of them is an own one, and a third summit is pinned
- **THEN** the status bar says "2 alerts · 3 summits on map · 1 yours" / "2 Alerts · 3 Gipfel auf der Karte · 1 eigene"

### Requirement: Alerts without a position

Alerts whose summit has no position SHALL be in the list, and a warning SHALL name their summits.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: live lookups capped, a warning, retried on refresh"; the count on the map; "a closed position warning stays closed for the same summits and comes back for another one; not kept after a reload": the warning and the alert in the list).

#### Scenario: Unknown summit

- **WHEN** an alert is for ZL3/CB-XXX, which nobody knows
- **THEN** the warning has "summit lookup failed for: ZL3/CB-XXX" / "Gipfel nicht gefunden: ZL3/CB-XXX"

### Requirement: Warnings

Warnings SHALL be text in one place above the map and SHALL be announced without a move of the focus (WCAG 2.2 SC 4.1.3). Warnings about the range and about positions SHALL follow what is shown. A warning about a failed load or save SHALL stay until the same action succeeds or the operator closes it (issue #366).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a failed refresh keeps the last-known alerts, marked as such"; alerts only). The announcement: no test.

#### Scenario: Other actions

- **WHEN** a refresh failed and the operator selects a band
- **THEN** the warning about the refresh stays

#### Scenario: Warning about a shared link

- **WHEN** a warning says that pins of a shared link were skipped
- **THEN** it stays until the page is loaded again or the operator closes it

### Requirement: German and English

The tool SHALL start in the kept language, otherwise in German for a German browser and in English for all others. DE/EN SHALL change the page, the map controls and the lists of alerts and pins, and SHALL keep the filters and pins. Texts from SOTA SHALL NOT change. (Issue #108.)

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered", "the popup and the help in German"). Warnings and search results: no test.

#### Scenario: Switch to English

- **WHEN** the page is German and the operator presses EN
- **THEN** "Alerts aktualisieren" is "refresh alerts", and the page starts in English the next time

#### Scenario: Warning on the screen

- **WHEN** a warning about a failed refresh is on the screen and the operator changes the language
- **THEN** this warning stays in the old language
- **AND** warnings about the range and positions change

#### Scenario: Search results on the screen

- **WHEN** results of a search are on the screen and the operator changes the language
- **THEN** the results, their buttons and the text with their number stay in the old language until the next search

### Requirement: What stays in this browser

The tool SHALL keep only the values below in this browser, and the colour theme that all tools share. The tool SHALL NOT keep the reference, the date range, the alerts and the search results.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; …"); `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: …", "controls: kept for the next visit, …"); `tests/e2e/sota-pathcheck.spec.mjs` ("station values stay …"). Others: no test.

#### Scenario: Kept values

- **WHEN** the operator closes the page and opens it again
- **THEN** these values are there again:

| Value | Name in the storage |
| --- | --- |
| own callsigns | `sota-alerts-callsigns` |
| pinned summits | `sota-alerts-candidates` |
| positions of summits | `sota-alerts-summit-cache` |
| selected bands, modes | `sota-alerts-band-filter`, `sota-alerts-mode-filter` |
| filters for "all summits" | `sota-alerts-summit-filter` |
| UTC or local time | `sota-alerts-time-display` |
| map layer | `sota-alerts-base-layer` |
| centre and zoom of the map | `sota-alerts-map-view` |
| area above the map folded in | `sota-alerts-controls` |
| station values of the path check | `sota-alerts-path-station` |
| language | `oe1ebg-sota-lang` |

#### Scenario: Kept filter for all summits

- **WHEN** a filter for "all summits" is kept and the operator opens the page without a shared link
- **THEN** the button shows the filter, "all summits" is off, and `data/summits.json` is not loaded

#### Scenario: Area above the map folded in

- **WHEN** the operator folds in the area above the map, copies a link with "copy link to this view", and opens the page again
- **THEN** the area is folded in, the link has no part for it, and the area is open on the first visit

#### Scenario: Path check not kept

- **WHEN** the operator closes the page after a path check and opens it again
- **THEN** the page has no open sheet, band, terrain or result, and only the station values are there

### Requirement: Storage full or blocked

If the tool cannot save the own callsigns, the pinned summits or the positions, it SHALL continue and SHALL warn. The warning SHALL say what is lost. For the other values it SHALL NOT warn.

Tests: no test.

#### Scenario: Pin with a full storage

- **WHEN** the storage is full and the operator pins a summit
- **THEN** the pin is on the map, and the warning is "could not save your pinned summits locally (storage full or blocked)." / "die Seite konnte die angehefteten Gipfel nicht lokal speichern (Speicher voll oder gesperrt)."

### Requirement: Close a warning

Each warning above the map SHALL have its own close button "dismiss warning" / "Hinweis schließen" that works with the mouse, touch and the keyboard. The button SHALL be at least 24×24 CSS px, about 44 px on touch (WCAG 2.2 SC 2.1.1, 2.5.8). A closed warning SHALL go away. The other warnings SHALL stay and SHALL NOT be announced again (SC 4.1.3). (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("closing one of two warnings …": the other row stays the same node). A screen reader: no test.

#### Scenario: Close a warning

- **WHEN** one warning is shown and the operator presses its "dismiss warning" / "Hinweis schließen"
- **THEN** the box above the map is hidden, the map gets its space, and the alert stays in the list

#### Scenario: Close one of two

- **WHEN** two warnings are shown and the operator presses Enter on the close button of the first
- **THEN** the second warning stays and is not announced again

### Requirement: The focus after a close

After the operator closes a warning, the focus SHALL go to the close button of the next warning. When no warning is left, the focus SHALL go to the map (WCAG 2.2 SC 2.4.3). (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a closed position warning …", "closing one of two warnings …", "a closed warning about a failed refresh …").

#### Scenario: The last warning

- **WHEN** the operator closes the only warning
- **THEN** the map has the focus

#### Scenario: One of two

- **WHEN** the operator closes the first of two warnings
- **THEN** the close button of the second warning has the focus

### Requirement: When a closed warning comes back

A closed warning about positions SHALL stay closed for the same summits and SHALL come back for an added summit. A closed warning about the date range SHALL stay closed until the range changes. A closed warning about a failed load, save or location SHALL come back when it fails again. A reload SHALL show all warnings that apply. (Issue #366.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a closed position warning …", "closing one of two …", "a closed warning about a failed refresh …").

#### Scenario: Position warning after other actions

- **WHEN** the operator closed the warning "summit lookup failed for: W6/ND-XXX"
- **AND** the operator then changes a band filter, changes the language, or presses "refresh alerts" and the feed has the same alerts
- **THEN** the warning stays closed

#### Scenario: A summit is added

- **WHEN** the operator closed the warning for W6/ND-XXX and a refresh brings an alert for W6/ND-XXY, which also has no position
- **THEN** the warning comes back and names W6/ND-XXX and W6/ND-XXY

#### Scenario: Range warning

- **WHEN** the operator closed the warning that the feed covers only some dates, and then changes a band filter
- **THEN** the warning stays closed
- **AND** when the operator changes the date range and the new range is also outside the feed, the warning comes back

#### Scenario: Failed refresh again

- **WHEN** the operator closed the warning about a failed refresh
- **THEN** the status bar still says "(refresh failed)" / "(Aktualisieren fehlgeschlagen)"
- **AND** when the next refresh fails, the warning comes back
- **AND** when a refresh succeeds, the warning is gone

#### Scenario: Reload

- **WHEN** the operator closed a warning and loads the page again
- **THEN** all warnings that apply are shown
