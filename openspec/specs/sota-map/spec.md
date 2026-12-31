# sota-map Specification

## Purpose

This spec describes the map with the summits that have an alert and the pinned ones. The operator sees where activity is, opens the details of a summit and looks at the summits around it.

Scope: SOTA Alerts. The requests for tiles and data are in [sota-requests](../sota-requests/spec.md), the filters are in [sota-alerts](../sota-alerts/spec.md), and pins, reference and shared links are in [sota-summits](../sota-summits/spec.md). The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 26 and 38 of the change `246-baseline-sota-wavelog`):

- After "locate me" the kept view has the exact location as its centre.
- The credits of basemap.at start with the German word "Grundkarte:" also on the English page.

## Requirements

### Requirement: Four map layers

The map SHALL offer four layers: OpenTopoMap, Maptoolkit, OpenStreetMap and basemap.at. OpenTopoMap SHALL be the default. The tool SHALL keep the choice for the next visit, also after a change of the language.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered"); `tests/e2e/sota-alerts.spec.mjs` ("hiking map: not loaded until chosen; …", "hiking map: chosen, drawn by the worker …").

#### Scenario: Names of the layers

- **WHEN** the operator opens the control for the layers
- **THEN** it has these names, in this order:

| English | German |
| --- | --- |
| Outdoor (OpenTopoMap) | Gelände (OpenTopoMap) |
| Hiking (Maptoolkit) | Wandern (Maptoolkit) |
| Streets (OpenStreetMap) | Straßen (OpenStreetMap) |
| Austria (basemap.at) | Österreich (basemap.at) |

#### Scenario: Choice in German, next visit in English

- **WHEN** the operator selects "Straßen (OpenStreetMap)", changes to English and loads the page again
- **THEN** "Streets (OpenStreetMap)" is selected

#### Scenario: Hiking map

- **WHEN** the operator selects "Hiking (Maptoolkit)"
- **THEN** the hiking map is the background, and the markers, dots, popups and the line to the reference are above it and work as before

### Requirement: Credits of the map

The map SHALL always show the credits of the selected layer and of SOTA. The credits of SOTA, OpenTopoMap and OpenStreetMap SHALL be in the language of the page.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("German for a German browser; the switch changes texts, layer names and lists, and is remembered"; OpenTopoMap and OpenStreetMap). Maptoolkit: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: chosen, drawn by the worker …"). basemap.at: no test.

#### Scenario: OpenTopoMap

- **WHEN** the layer is OpenTopoMap
- **THEN** the map names OpenStreetMap, SRTM, OpenTopoMap with CC-BY-SA, and "alert & summit data from SOTA (unofficial)" / "Alert- und Gipfeldaten von SOTA (inoffiziell)"

#### Scenario: Maptoolkit

- **WHEN** the layer is the hiking map
- **THEN** the map has "© Maptoolkit" with a link to `https://www.maptoolkit.com/copyright/`, "© OpenStreetMap" with a link to `https://www.openstreetmap.org/copyright`, and the credits of SOTA

### Requirement: One marker for each summit

The map SHALL have one marker for each summit that has a position and an alert that passes all filters, and for each pinned summit.

Tests: `tests/sota-alerts.test.mjs` ("groupAlertsBySummit: one group per ASSOC/CODE"); `tests/e2e/sota-alerts.spec.mjs` ("renders stubbed alerts on the map").

#### Scenario: Two alerts on a summit

- **WHEN** two operators have an alert for the same summit
- **THEN** it has one marker, and its popup has both alerts

### Requirement: Kinds of markers

A marker SHALL show the kind of the summit as in the table. If more than one kind applies, the first one in the table SHALL win.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the markers, not their look). The look: no test.

#### Scenario: Colour and size

- **WHEN** a summit is of one of these kinds
- **THEN** its marker has this look:

| Kind | Colour | Size |
| --- | --- | --- |
| reference | yellow | 32 × 42 px |
| pinned | magenta | 28 × 37 px |
| alert of an own callsign | green | 26 × 34 px |
| other alert | blue | 26 × 34 px |

#### Scenario: Pinned reference with an own alert

- **WHEN** a summit is the reference, is pinned and has an own alert
- **THEN** its marker is yellow and large

### Requirement: Name of a marker

Each marker of an alert or a pin SHALL be a button that the Tab key reaches. The name of the button SHALL have the reference and the number of alerts (WCAG 2.2 SC 2.1.1, 4.1.2).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; the name).

#### Scenario: Screen reader on a marker

- **WHEN** the focus is on the marker of OE/WI-001 with one alert
- **THEN** its name is "OE/WI-001: 1 alert — Enter shows details" / "OE/WI-001: 1 Alert — Enter zeigt Einzelheiten"

### Requirement: Content of a popup

The popup of a summit SHALL have, in this order: its name; its reference, height, points and locator as far as they are known; the two links on one line; the buttons for the reference and the pin; its alerts that pass all filters, the earliest first. Each alert SHALL have its callsign, date and time, frequency and comment. (#403)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups …", "cards in Vienna › …"); `tests/sota-alerts.test.mjs` ("meta line, …").

#### Scenario: Pinned summit without an alert

- **WHEN** a pinned summit has no alert that passes the filters
- **THEN** the popup says "no alerts in the current date range" / "keine Alerts im gewählten Zeitraum"

#### Scenario: Order

- **WHEN** the popup of ZZ/TE-001 "Test Peak" with two alerts is open
- **THEN** it has "Test Peak", then "ZZ/TE-001 · 1000m · 4 pts · JN77SM", then "sotadata ↗" and "sotl.as ↗" on one line, then the buttons, then the two alerts

### Requirement: Popup with the mouse

The pointer on a marker SHALL open its popup. The popup SHALL stay while the pointer is on the marker or on the popup, and SHALL close 0.2 s after the pointer leaves (WCAG 2.2 SC 1.4.13, hoverable). To open it in this way SHALL NOT move the map. After a click on the marker it SHALL stay open.

Tests: `tests/e2e/sota-i18n.spec.mjs` ("the popup and the help in German"; the click). The pointer: no test.

#### Scenario: Press a button in the popup

- **WHEN** the pointer goes from the marker into the popup
- **THEN** the popup stays open, and the operator can press its buttons

#### Scenario: Compare after a click

- **WHEN** the operator clicks a marker and moves the pointer away
- **THEN** the popup stays until the operator closes it, clicks the map, opens another popup or changes what is shown

### Requirement: Popup with the keyboard

Enter on a marker SHALL open its popup and SHALL move the focus to its first link. When the operator closes it with "✕", the focus SHALL go back to the marker (WCAG 2.2 SC 2.1.1, 2.4.3).

Tests: `tests/e2e/sota-alerts.spec.mjs` ("reference, filters, search, pins, popups and a shared link"; to open). To close: no test.

#### Scenario: Open and close

- **WHEN** the focus is on a marker and the operator presses Enter, goes to "✕" with Tab and presses Enter
- **THEN** the popup opens with the focus inside, then closes, and the focus is on the marker

### Requirement: Line to the reference

With a reference, the map SHALL show a dashed line from the reference to the summit whose marker or row is under the pointer. Without one, the line SHALL go to the marker with the open popup.

Tests: no test.

#### Scenario: Pointer on a row

- **WHEN** a reference is set and the pointer is on the row of another summit
- **THEN** the line connects the two summits on the map, and it goes away with the pointer

### Requirement: All summits

"all summits" / "Alle Gipfel" SHALL show the summits of the bundled SOTA list in the visible area that pass its filters, as small dots, until the operator switches it off. It SHALL be a switch (`role="switch"`, `.form-switch`) that stays enabled while its data loads. If the data cannot be loaded, it SHALL go off with a warning. (#400)

Tests: `tests/sota-alerts.test.mjs` ("summit shapes: …"); `tests/e2e/sota-alerts.spec.mjs` ("all summits: a switch …", "all summits: a failed load …").

#### Scenario: Move the map

- **WHEN** the function is on and the operator moves the map
- **THEN** the dots of the new area are shown

#### Scenario: Dots off with a filter

- **WHEN** a filter is set and the operator switches "all summits" off
- **THEN** there are no dots, and the filter keeps its value

#### Scenario: First load keeps the focus

- **WHEN** the focus is on "all summits", its data is not loaded yet, and the operator presses Space
- **THEN** the switch is on and enabled and keeps the focus while the data loads, and then the dots show

#### Scenario: Load fails

- **WHEN** the operator switches "all summits" on and its data cannot be loaded
- **THEN** the switch is off, a warning shows, and the focus stays on the switch

### Requirement: Limits of "all summits"

The tool SHALL show the dots at each zoom level, if at most 10,000 summits that pass the filters are in the visible area. If more pass, it SHALL show none, and a note SHALL ask the operator to zoom in. (#402)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: dots at level 8, smaller; …").

#### Scenario: Zoom level 8

- **WHEN** the zoom level is 8 and 900 summits in the area pass the filters
- **THEN** the 900 dots are shown, without a note

#### Scenario: Too many

- **WHEN** 10,001 summits are in the area and pass the filters
- **THEN** there are no dots, and the note is "10001 summits in view — zoom in further to show them" / "10001 Gipfel im Ausschnitt — weiter hineinzoomen, um sie zu zeigen"

#### Scenario: Filter below the limit

- **WHEN** 10,001 summits are in the area and 40 of them pass the filters
- **THEN** the 40 dots are shown, without a note

### Requirement: No dot under a marker

A summit that has a marker SHALL NOT also have a dot. Each other summit that passes the filters SHALL have its dot, also a summit whose pin was removed and a summit whose alert is outside the date range or filtered out. (#402)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: the dot comes back after \"remove pin\" …"). "Pin a dot": no test.

#### Scenario: Pin a dot

- **WHEN** the operator pins a summit in the popup of its dot
- **THEN** the dot goes away, and the marker of the pin is there

#### Scenario: Remove a pin

- **WHEN** "all summits" is on and the operator presses "remove pin" / "Pin entfernen" of a pinned summit
- **THEN** its marker goes away, and its dot is there

#### Scenario: Alert filtered out

- **WHEN** "all summits" is on and the band filter hides the only alert of a summit
- **THEN** the summit has no marker, and its dot is there

### Requirement: Colours of the dots

The colour of a dot SHALL show the points of the summit, with the colours of sotl.as. The popup SHALL give the points as a number.

Tests: `tests/sota-alerts.test.mjs` ("points colours (sotl.as) and links").

#### Scenario: Points

- **WHEN** a summit has these points
- **THEN** its dot has this colour:

| Points | Colour |
| --- | --- |
| 1 | `#4d7a20` |
| 2 | `#6da536` |
| 4 | `#aea727` |
| 6 | `#efa818` |
| 8 | `#dc5d04` |
| 10 | `#c8101e` |
| other | `#000` |

### Requirement: Popup of a dot

A click on a dot SHALL open its popup. The popup SHALL have the name, reference, height, points with the bonus, and the number of activations with the date of the last one (`YYYY-MM-DD`). It SHALL also have the two links and the buttons for the pin and the reference. If the list has no data on activations, the popup SHALL NOT have the part about the activations.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: a filter switches …", "cards: the card of a dot …"). Others: no test.

#### Scenario: Compare a dot

- **WHEN** a reference is set and the popup of a dot is open
- **THEN** the popup has no distance and the map no line
- **AND** after "pin this summit" / "diesen Gipfel anheften" the marker has both

#### Scenario: Reference from a dot

- **WHEN** the operator presses "set as reference" / "als Bezug setzen" in the popup of a dot
- **THEN** the summit is the reference, is pinned and has a marker

#### Scenario: Activated summit

- **WHEN** a summit has 80 activations, the last one on 2026-08-26
- **THEN** its popup has "80 activations, last 2026-08-26" / "80 Aktivierungen, zuletzt 2026-08-26"

#### Scenario: Summit without an activation

- **WHEN** the list has data on activations, and none for this summit
- **THEN** its popup has "never activated" / "noch nie aktiviert"

### Requirement: The view is kept

The tool SHALL keep the centre and the zoom of the map after each move and SHALL start with them at the next visit. Alerts and the own location SHALL NOT change this view at the start. A shared link SHALL change it.

Tests: no test.

#### Scenario: Next visit

- **WHEN** the operator looked at Tyrol and opens the page again
- **THEN** the map shows Tyrol, also if there are no alerts

### Requirement: When the map frames the summits

The tool SHALL frame all markers only at a start without a kept view or with a shared link. If that load fails, the first successful load SHALL frame them, unless the operator moved the map or pressed "locate me" before. "refresh alerts", the date fields and "today" SHALL NOT move the map otherwise. It SHALL NOT zoom in beyond level 11. (#402)

Tests: `tests/e2e/sota-alerts.spec.mjs` (seven tests from "a successful refresh keeps …"). "No marker to frame": no test.

#### Scenario: Set a reference

- **WHEN** the operator sets a reference, selects a band, pins a summit or enters a callsign
- **THEN** the map does not move

#### Scenario: No marker to frame

- **WHEN** the map frames the markers, the date range has no alert and nothing is pinned
- **THEN** the map goes to the location of the operator, when it is known
- **AND** without a known location the map does not move

#### Scenario: Failed refresh

- **WHEN** "refresh alerts" fails
- **THEN** the map does not move

#### Scenario: Successful refresh keeps the view

- **WHEN** the operator pans and zooms the map, and "refresh alerts" then loads new alerts
- **THEN** the centre and the zoom stay the same

#### Scenario: First load without a kept view

- **WHEN** there is no kept view, no alerts were loaded in this visit, the operator has not moved the map, and a load of alerts succeeds (at the start, or the first refresh after a failed start)
- **THEN** the map frames the markers

#### Scenario: Moved after a failed start

- **WHEN** the load of alerts at the start fails, the operator pans or zooms the map or presses "locate me", and "refresh alerts" then loads alerts
- **THEN** the centre and the zoom stay the same

#### Scenario: Date range change

- **WHEN** the operator changes a date field or selects "today" / "heute"
- **THEN** the centre and the zoom stay the same

#### Scenario: Date change after a failed start

- **WHEN** the load of alerts at the start fails without a kept view, the operator changes a date field, and "refresh alerts" then loads alerts
- **THEN** the map frames the markers

#### Scenario: Shared link

- **WHEN** the operator opens a shared link
- **THEN** the map frames the markers, also when a kept view exists

### Requirement: No question about the location at the start

The tool SHALL NOT make the browser ask for the location when the page opens. The tool SHALL use the location at the start only if the operator allowed it before. Also then, it SHALL use the location only when there is no kept view, no shared link and no marker.

Tests: no test.

#### Scenario: First visit

- **WHEN** the operator opens the page for the first time
- **THEN** the browser does not ask for the location

#### Scenario: Allowed before, no alerts

- **WHEN** the location is allowed, no view is kept and the feed is empty
- **THEN** the map shows the area of the operator, at zoom level 9

### Requirement: Locate me

"locate me" / "eigener Standort" SHALL ask the browser for the location and SHALL centre the map on it, at zoom level 9. If there is no location after 6 s, or the operator refuses, a warning SHALL say so.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("\"locate me\" on the map: …", "after a failed start, \"locate me\" …"). The refusal: no test.

#### Scenario: Refused

- **WHEN** the operator refuses
- **THEN** the map does not move, and the warning is "could not determine your location (denied, unavailable, or timed out)." / "die Seite konnte den eigenen Standort nicht bestimmen (abgelehnt, nicht verfügbar oder zu langsam)."

### Requirement: Use of the location

The tool SHALL use the location only for the view of the map. It SHALL NOT put it into a request to the SOTA API or into a shared link.

Tests: `tests/sota-alerts.test.mjs` ("share link: round trip, and only what is set"; the link).

#### Scenario: Share after "locate me"

- **WHEN** the operator presses "locate me" and then "copy link to this view" / "Link zu dieser Ansicht kopieren"
- **THEN** the link has no position

### Requirement: Same area on sotl.as

"open this area on sotl.as ↗" / "diesen Ausschnitt auf sotl.as öffnen ↗" in the group "share" / "Teilen" SHALL open sotl.as in a new tab, with the centre and the zoom of this map. (Issue #372.)

Tests: `tests/sota-alerts.test.mjs` ("points colours (sotl.as) and links"; the address). The button: no test.

#### Scenario: Centre 48, 16 at zoom level 9

- **WHEN** the operator presses the button
- **THEN** the browser opens `https://sotl.as/map/coordinates/48.00000,16.00000/9`

### Requirement: Filter by points

The operator SHALL be able to set a minimum and a maximum of the points for "all summits". Each SHALL be one of 1, 2, 4, 6, 8 and 10, or without a limit. The bonus SHALL NOT count. If the minimum is above the maximum, the tool SHALL exchange them. A summit without known points SHALL NOT pass a set filter.

Tests: `tests/sota-alerts.test.mjs` (new).

#### Scenario: From 6 to 8

- **WHEN** the minimum is 6 and the maximum 8
- **THEN** summits with 6 and 8 points are shown, and summits with 4 and 10 are not

#### Scenario: Exchanged limits

- **WHEN** the operator selects the minimum 10 and the maximum 4
- **THEN** the filter is from 4 to 10, and the two fields show this

### Requirement: Filter by number of activations

The operator SHALL be able to enter a minimum and a maximum of the number of activations for "all summits". Each SHALL be a whole number from 0, or empty. "never" / "nie" SHALL set both to 0. If the minimum is above the maximum, the tool SHALL exchange them.

Tests: `tests/sota-alerts.test.mjs` (new; the limits); `tests/e2e/sota-alerts.spec.mjs` (new; "never", a new limit past the other one).

#### Scenario: Never

- **WHEN** the operator presses "never" / "nie"
- **THEN** only summits without an activation are shown

#### Scenario: At the limits

- **WHEN** the filter is from 1 to 3
- **THEN** summits with 1 and 3 activations are shown, and summits with 0 and 4 are not

#### Scenario: A new limit past the other one

- **WHEN** "never" is set, and the operator enters 5 in "from" and goes on to "to"
- **THEN** "from" still shows 5
- **AND** the filter changes only when the focus leaves the two fields or on Enter
- **AND** if the minimum is then still above the maximum, the tool exchanges the two

### Requirement: Wrong entry for the activations

An entry that is not a whole number from 0 SHALL NOT change the filter. A text at the field SHALL then say what is permitted (WCAG 2.2 SC 3.3.1, 3.3.3).

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Wrong entry

- **WHEN** the operator enters `-1` or `abc`
- **THEN** the dots do not change, and the text is "whole number from 0, or empty" / "ganze Zahl ab 0 oder leer"

### Requirement: Filter by activation this year

The operator SHALL be able to select "any" / "egal", "activated" / "aktiviert" or "not activated" / "nicht aktiviert" for "this year, by anyone" / "heuer, von irgendwem". The year SHALL be the current calendar year in UTC. "not activated" SHALL include summits without an activation.

Tests: `tests/sota-alerts.test.mjs` (new; the change of the year).

#### Scenario: Turn of the year

- **WHEN** it is 2027-01-01 00:00 UTC, and the last activation of a summit was on 2026-12-31
- **THEN** the summit passes "not activated" and does not pass "activated"

#### Scenario: First day of the year

- **WHEN** it is 2026-12-31 23:59 UTC, and the last activation of a summit was on 2026-01-01
- **THEN** the summit passes "activated"

### Requirement: A filter switches the dots on

When the operator sets a filter for "all summits", the tool SHALL also switch "all summits" on.

Tests: `tests/e2e/sota-alerts.spec.mjs` (new).

#### Scenario: Filter while the dots are off

- **WHEN** "all summits" is off and the operator sets the minimum of the points to 8
- **THEN** "all summits" is on, and only dots with 8 or 10 points are shown

### Requirement: The filters for the dots work together

A dot SHALL pass all filters that are set. These filters SHALL NOT change the markers and the list: summits with an alert, pinned summits and the reference SHALL stay.

Tests: `tests/sota-alerts.test.mjs` (new; together); `tests/e2e/sota-alerts.spec.mjs` (new; the markers).

#### Scenario: Many points and never activated

- **WHEN** the minimum of the points is 8 and the filter for the activations is "never"
- **THEN** a summit with 10 points and 2 activations has no dot

#### Scenario: Pin that does not pass

- **WHEN** a summit with 1 point is pinned and the minimum of the points is 8
- **THEN** its marker and its row stay

### Requirement: State of the filters for the dots

The filters SHALL be in the group "summits" / "Gipfel", on the line of "all summits" / "Alle Gipfel". The button "summits" / "Gipfel" SHALL show the number of these filters that are set, also with the group closed. "clear filter" / "Filter löschen" on this line SHALL remove all three. (Issue #372.)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("all summits: a filter switches the dots on …", "all summits: a kept filter loads nothing; …").

#### Scenario: Two filters

- **WHEN** the points and "this year" are set and the group is closed
- **THEN** the button says "summits (2)" / "Gipfel (2)"

### Requirement: Age of the data on activations

When the list is loaded, the panel SHALL show the newest date of an activation in it.

Tests: `tests/sota-alerts.test.mjs` (new).

#### Scenario: List of October

- **WHEN** the newest activation in the list is from 2026-10-28
- **THEN** the panel has "activations up to 2026-10-28" / "Aktivierungen bis 2026-10-28"

### Requirement: List without data on activations

If no summit of the loaded list has an activation, the filters for the number of activations and for this year SHALL be disabled. In this case these two filters SHALL NOT act, and a text SHALL say why. The filter for the points SHALL still work.

Tests: `tests/sota-alerts.test.mjs` (new).

#### Scenario: Old data file

- **WHEN** the filter "never" is kept, and the list is from a build before this function
- **THEN** all dots are shown, and the text is "this summit list has no activation data." / "diese Gipfelliste hat keine Daten zu Aktivierungen."

### Requirement: Logo of Maptoolkit

With the hiking map, the map SHALL show the logo of Maptoolkit, at least 24 px high, with a link to `https://www.maptoolkit.org/`. No control or panel of the tool SHALL cover the logo or the credits. With another layer the logo SHALL NOT be there.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map: chosen, drawn by the worker …", "hiking map at 320 px …"). A popup above the logo: by hand.

#### Scenario: Phone

- **WHEN** the window is 320 px wide and the layer is the hiking map
- **THEN** the logo and the credits are completely visible, and the link has a name for a screen reader (WCAG 2.2 SC 1.4.10, 4.1.2)

### Requirement: Hiking map not available

The tool SHALL show OpenTopoMap and SHALL warn if the hiking map is selected and one of these conditions is true:

- the browser has no WebGL 2
- the library cannot be loaded
- the style cannot be loaded

The kept choice SHALL stay the hiking map.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("hiking map without WebGL 2 …", "hiking map kept, the style answers 503 …").

#### Scenario: Style not available

- **WHEN** the hiking map is kept, and `styles.maptoolkit.org` answers with HTTP 503 at the start
- **THEN** the map shows OpenTopoMap with its credits, and the warning is "the hiking map is not available, so the map shows OpenTopoMap." / "die Wanderkarte ist nicht verfügbar, daher zeigt die Karte OpenTopoMap."

#### Scenario: Browser without WebGL 2

- **WHEN** the browser has only WebGL 1 and the operator selects the hiking map
- **THEN** the map shows OpenTopoMap with the same warning, and the browser does not load the library

#### Scenario: Next visit

- **WHEN** the operator opens the page again and the service works
- **THEN** the map shows the hiking map

### Requirement: Place of "locate me"

"locate me" SHALL be a button on the map below the zoom buttons, with this text as its name. It SHALL follow the zoom buttons in the Tab order and SHALL work with the keyboard. Its target SHALL be at least 24 × 24 px, and 44 × 44 px on a touch screen. (WCAG 2.2 SC 2.1.1, 2.5.8, 4.1.2; #372)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("\"locate me\" on the map: …").

#### Scenario: From the keyboard

- **WHEN** the focus is on "zoom out", the operator presses Tab and then Enter, and the browser gives the location
- **THEN** the focus was on "locate me", and the map shows the location at zoom level 9

### Requirement: Button for the path check in a popup

The popup of a summit and the popup of a dot SHALL have the button "path check" / "Funkstrecke prüfen" after the buttons for the reference and the pin, when a reference is set and this summit is not the reference. The button SHALL open the sheet of [sota-path-check](../sota-path-check/spec.md).

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "no reference: …"). The popup of a dot: no test.

#### Scenario: Popup of a summit

- **WHEN** a reference is set and the operator opens the popup of another summit
- **THEN** the popup has "path check" / "Funkstrecke prüfen" after the buttons for the reference and the pin

#### Scenario: Popup of a dot

- **WHEN** a reference is set and the operator opens the popup of a dot
- **THEN** the popup has the button "path check" / "Funkstrecke prüfen"

#### Scenario: Reference or no reference

- **WHEN** no reference is set, or the popup is the one of the reference
- **THEN** the popup has no such button

### Requirement: Size of the dots

A dot of "all summits" SHALL be smaller when the map is zoomed out or when many dots are shown, so that thousands of dots show the density of the summits. Its radius SHALL be 9 px from zoom level 9, 6 px from zoom level 9 with more than 800 dots, 4.5 px at zoom level 8 and 3 px below. (#402)

Tests: `tests/sota-alerts.test.mjs` ("dot size: by zoom level and count"); `tests/e2e/sota-alerts.spec.mjs` ("all summits: a filter switches the dots on …", "all summits: dots at level 8, smaller; …").

#### Scenario: Few at level 10

- **WHEN** the zoom level is 10 and 40 dots are shown
- **THEN** each dot has a radius of 9 px

#### Scenario: Many at level 10

- **WHEN** the zoom level is 10 and 900 dots are shown
- **THEN** each dot has a radius of 6 px

#### Scenario: Zoomed out

- **WHEN** the zoom level is 8 and 900 dots are shown
- **THEN** each dot has a radius of 4.5 px

### Requirement: Place of a popup

The popup of a marker or of a dot SHALL be completely inside the map, and SHALL NOT be under a control of the map: the zoom buttons, "locate me", the layers, the credits or the logo. It SHALL open above its marker, else below it, else beside it. To open it SHALL NOT move the map. (SC 1.4.10, 2.4.11; #403)

Tests: `tests/sota-alerts.test.mjs` ("card place: …"); `tests/e2e/sota-alerts.spec.mjs` ("cards: …").

#### Scenario: Marker at the top edge

- **WHEN** a marker is at the top edge of the map and the operator opens its popup
- **THEN** the popup is below the marker, and the map does not move

#### Scenario: Marker in a corner of a phone

- **WHEN** the map is 320 px wide, a marker is in a corner and the operator opens its popup
- **THEN** the popup is completely visible and not under a control

#### Scenario: Pointer at the edge

- **WHEN** the pointer goes on a marker at the edge of the map
- **THEN** the popup opens completely inside the map, and the map does not move

### Requirement: Height and tip of a popup

A popup that is higher than the free space of the map SHALL scroll inside. The tip of a popup SHALL show only when the popup is above its marker. (#403)

Tests: `tests/sota-alerts.test.mjs` ("card place: …"); `tests/e2e/sota-alerts.spec.mjs` ("cards: at the corners, …").

#### Scenario: Many alerts on a phone

- **WHEN** the map is 320 px wide and a summit has eight alerts
- **THEN** its popup is inside the map, and its alerts scroll inside the popup

#### Scenario: Below its marker

- **WHEN** the popup is below its marker
- **THEN** it has no tip

### Requirement: Buttons of a popup

A button of a popup SHALL NOT break inside its text. When the buttons do not fit on one line, each button SHALL go to the next line as a whole. (#403)

Tests: `tests/e2e/sota-i18n.spec.mjs` ("the card in German: …").

#### Scenario: German buttons

- **WHEN** the language is German and the map is 1400 px wide
- **THEN** "als Bezug setzen" and "diesen Gipfel anheften" are each one line of text

### Requirement: Links in the credits

The links in the credits of the map SHALL be underlined, for each layer and in each theme. Their colour alone does not set them apart from the text around them. (WCAG 2.2 SC 1.4.1; #403)

Tests: `tests/e2e/sota-alerts.spec.mjs` ("cards: axe-core WCAG 2.2 A/AA on the map with a card open and the credits, …").

#### Scenario: Dark theme

- **WHEN** the theme is dark and a card is open
- **THEN** each link in the credits is underlined, and axe-core finds no violation on the map with its credits
