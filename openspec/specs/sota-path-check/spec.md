# sota-path-check Specification

## Purpose

This spec describes the path check. The operator selects a summit and sees whether a contact with the reference summit is likely on 2 m, 70 cm and 23 cm. The sheet shows the estimate of two propagation models for each mode, the terrain profile of the path and the values behind the estimate.

Scope: SOTA Alerts. The request for terrain tiles is in [sota-requests](../sota-requests/spec.md), the button in the popups is in [sota-map](../sota-map/spec.md), the stored station values are in [sota-alerts](../sota-alerts/spec.md), and the permission for WebAssembly is in [network-policy](../network-policy/spec.md).

## Requirements

### Requirement: The sheet

The path check SHALL open in a sheet beside the map, and below the map on a phone. The sheet SHALL be a region with the name "path check" / "Funkstrecke prüfen", not a modal dialog. Its heading SHALL show both names and the distance, for example "Test Peak ↔ Test Two · 34.2 km". It SHALL have a button "close" / "schließen". A new path check SHALL replace the open one.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "phone: the sheet is below the map, …").

#### Scenario: Open

- **WHEN** the operator presses the button of [sota-map](../sota-map/spec.md) in a popup
- **THEN** the sheet opens with the heading, and the map, the list and the toolbar stay usable
- **AND** the sheet has no `aria-modal`

#### Scenario: Phone

- **WHEN** the screen is narrower than 768 px
- **THEN** the sheet is below the map, and the map keeps at least 200 px of height

### Requirement: Focus of the sheet

When the sheet opens, the focus SHALL go to its heading, so a screen reader reads both ends and the distance (SC 2.4.3). Esc and "close" / "schließen" SHALL close the sheet. If the focus was in the sheet, it SHALL go to "path check" / "Funkstrecke prüfen" in the popup. If the popup is gone, it SHALL go to the marker of the summit, and if the summit has no marker, to the map.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("Esc closes the sheet and …", "a reference and …").

#### Scenario: Esc

- **WHEN** the sheet is open and the operator presses Esc
- **THEN** the sheet closes, and the focus is on "path check" or on the marker of the summit

#### Scenario: Tab order

- **WHEN** the sheet has opened and the operator presses Tab
- **THEN** the focus goes to "close" / "schließen"

### Requirement: Map view of a path

The map SHALL show both summits of the path when the path check opens. The card of the summit SHALL close, and the dashed line between the summit and the reference SHALL stay while the path check is open. The tool SHALL treat this view as one that the operator selected: a later fit to the alerts SHALL NOT move the map.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and "path check": table, chart and facts of a free path")

#### Scenario: Both ends in view

- **WHEN** the map shows three pinned summits, one of them 600 km away, and the operator selects "path check" for a summit 34 km from the reference
- **THEN** the map shows the summit and the reference, and the summit far away is outside the map

#### Scenario: Card closed, line kept

- **WHEN** the operator selects "path check" in the card of a summit
- **THEN** the card closes, and the dashed line from the summit to the reference stays until the path check closes

### Requirement: Band switch

The sheet SHALL have a group of three buttons for the band: 2 m (144.3 MHz), 70 cm (432.2 MHz) and 23 cm (1296.2 MHz). 2 m SHALL be the first choice. The sheet SHALL NOT have a switch for the mode. A change of the band SHALL send no request.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a change of band: …").

#### Scenario: Change the band

- **WHEN** the operator changes the band from 2 m to 70 cm
- **THEN** the table shows new numbers, and the caption names 70 cm
- **AND** the browser sends no request

### Requirement: One row for each mode

The result table SHALL have one row for each of these modes, in this order: SSB, FM, CW, DV, FT8. Each row SHALL name the mode and its polarization. The polarization SHALL be horizontal for SSB, CW and FT8, and vertical for FM and DV. The estimate SHALL use the path loss of this polarization. The first three modes SHALL be in bold.

Tests: `tests/sota-pathcheck.test.mjs` ("FM and DV use the vertical loss, …"); `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …").

#### Scenario: Rows

- **WHEN** the result shows
- **THEN** the rows are SSB, FM, CW, DV, FT8 from top to bottom
- **AND** SSB, CW and FT8 say horizontal, FM and DV say vertical ("vertikal" in German)

### Requirement: Signal, needed signal and margin

The needed signal in dBm SHALL be −174 + 10·log10(2500) + the noise figure + the SNR, with the values below. The signal in dBm SHALL be 10·log10(P · 1000) + both antenna gains − the path loss, where P is the lower power in W. The margin SHALL be the signal minus the needed signal.

Tests: `tests/sota-pathcheck.test.mjs` ("worked example: …", "the lower power sets the margin", "FM and DV use the vertical loss, …").

#### Scenario: Noise figure and SNR

- **WHEN** the tool calculates the needed signal
- **THEN** it uses these values:

| Value | Setting |
| --- | --- |
| noise figure | 2 m 10 dB, 70 cm 7 dB, 23 cm 6 dB |
| SNR in 2500 Hz | SSB +6 dB, FM +15 dB, CW −10 dB, DV +15 dB, FT8 −21 dB |

#### Scenario: SSB on 2 m

- **WHEN** both ends have 5 W and 2 dBi, and the path loss is 130 dB
- **THEN** the signal is 36.99 + 4 − 130 = −89.0 dBm
- **AND** the needed signal is −174 + 33.98 + 10 + 6 = −124.0 dBm, and the margin is +35.0 dB

#### Scenario: Lower power

- **WHEN** one end has 5 W and the other has 50 W
- **THEN** the signal uses 5 W

### Requirement: Verdict

The verdict for each model SHALL be "likely" / "wahrscheinlich" for a margin of 10 dB or more, "unlikely" / "unwahrscheinlich" for a margin below −10 dB, and "marginal" / "grenzwertig" for the rest. The caption SHALL say it.

Tests: `tests/sota-pathcheck.test.mjs` ("verdict limits: …"); `tests/e2e/sota-pathcheck.spec.mjs` ("German and English; …").

#### Scenario: Caption

- **WHEN** the band is 2 m
- **THEN** the caption reads "Margin on 2 m, in the weaker direction. Likely from +10 dB, unlikely below −10 dB." / "Reserve auf 2 m, in der schwächeren Richtung. Wahrscheinlich ab +10 dB, unwahrscheinlich unter −10 dB."

#### Scenario: Limits

- **WHEN** the margin is exactly +10.0 dB, −10.0 dB and −10.1 dB
- **THEN** the verdicts are "likely", "marginal" and "unlikely"

### Requirement: Lamp of a model

Each model cell SHALL show a lamp, the word of the verdict, and the margin with one decimal and "dB". The lamp SHALL be a disc in the colour of the state with ✓ (likely), ~ (marginal) or ✕ (unlikely) inside, so colour is not alone (SC 1.4.1). Contrast SHALL be 3:1 for the lamp and 4.5:1 for text, in both themes and in forced colours (SC 1.4.3, 1.4.11).

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("axe-core WCAG 2.2 …"). Forced colours: manual check.

#### Scenario: Cell

- **WHEN** a margin is +12.3 dB
- **THEN** the cell shows the lamp with ✓, the word "likely", and "+12.3 dB"

#### Scenario: German number

- **WHEN** the page is in German and the margin is 12.3 dB
- **THEN** the cell shows "+12,3" with a decimal comma

### Requirement: P.1812 first, ITM second

The table SHALL have the columns "mode" / "Mode", "ITU-R P.1812", "ITM (Longley-Rice)", the scale, and "apart" / "Abstand", in this order. ITU-R P.1812 SHALL be the first model, and ITM the second opinion. The summary, the facts, the sources and the help SHALL name P.1812 first. If P.1812 gives no result, its cell SHALL say "no result" / "kein Ergebnis".

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …").

#### Scenario: Header

- **WHEN** the result shows on a screen of 1400 px or more
- **THEN** the second and third header cells read "ITU-R P.1812" and "ITM (Longley-Rice)"

### Requirement: One scale for both models

Each row SHALL have one scale from −30 to +30 dB with both models: the pin of P.1812 above the track (▼), the pin of ITM below it (▲), and a bar between them. A value outside the scale SHALL stay at the edge. The header SHALL have "▼ P.1812" above "▲ ITM". An axis under the last row SHALL show −30, −10, +10 and +30, without a unit. "apart" / "Abstand" SHALL show the difference of the margins in dB.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …").

#### Scenario: Both models

- **WHEN** P.1812 has a margin of +12.0 dB and ITM has +5.0 dB
- **THEN** the ▼ is at +12 and the ▲ at +5, with a bar between them, and "apart" shows 7.0 dB

#### Scenario: Far outside the scale

- **WHEN** a margin is −80 dB
- **THEN** its pin is at the left edge, and the cell still shows the number as text

### Requirement: Narrow sheet

Below 1400 px the sheet SHALL show only −30 and +30 on the axis. It SHALL hide the verdict word, "dB", the long model names and the column "apart" visually. The verdict word, "dB" and the long names SHALL stay for a screen reader (SC 1.3.1, 1.4.1).

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("phone: …", "axe-core WCAG 2.2 A/AA on the open sheet, …"). The look at 1399 px: manual check.

#### Scenario: Narrow

- **WHEN** the sheet is 26 rem wide
- **THEN** a cell shows the lamp and the number, and a screen reader says the word and "dB" too

### Requirement: Mark where the models disagree

A row SHALL have a mark at its left edge and a note row under it with "≠" when the verdicts differ, or when the two margins are more than 10 dB apart. The note SHALL say which case it is. The mark SHALL NOT be colour alone (SC 1.4.1). Above the table the sheet SHALL have one summary line.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a blocked path: …", "a reference and …").

#### Scenario: Different verdicts

- **WHEN** P.1812 says "unlikely" and ITM says "likely" for FM, 15.2 dB apart
- **THEN** the note reads "The models disagree: P.1812 says unlikely, ITM says likely. They are 15.2 dB apart." / "Die Modelle sind uneinig: P.1812 sagt unwahrscheinlich, ITM sagt wahrscheinlich. Abstand 15,2 dB."

#### Scenario: Same verdict, far apart

- **WHEN** both verdicts are the same and the margins are 12.0 dB apart
- **THEN** the note reads "Uncertain: the models are 12.0 dB apart. This is typical for a path with deep or several obstructions." / "Unsicher: Die Modelle liegen 12,0 dB auseinander. Das ist typisch für eine Strecke mit tiefen oder mehreren Hindernissen."

#### Scenario: Summary

- **WHEN** 3 of 5 rows have a mark
- **THEN** the summary reads "≠ The models differ on 3 of 5 modes: SSB, FM, CW. Treat these as uncertain." / "≠ Die Modelle weichen bei 3 von 5 Modes ab: SSB, FM, CW. Diese Ergebnisse sind unsicher."
- **AND** with no mark it reads "= Both models give the same result for all modes." / "= Beide Modelle geben für alle Modes dasselbe Ergebnis."

### Requirement: The models

The estimate SHALL use ITU-R P.1812 and ITM, both as WebAssembly from the unchanged upstream sources. P.1812: 50 % of time and locations, ΔN 45, N0 325, inland, no clutter. ITM: climate 5, N_0 301, ε 15, σ 0.005, mdvar 12, 50 % of time, location and confidence. The sheet SHALL NOT show the internal mode of ITM.

Tests: `tests/sota-propagation.test.mjs` ("ITM: every row …", "P.1812: every row …"). The parameters: no test.

#### Scenario: Fixtures

- **WHEN** the test runs the modules with the fixtures of NTIA (5 rows of `p2p.csv`) and ITU (9 rows of 3 profiles)
- **THEN** each result is within 0.1 dB of its fixture

#### Scenario: No internal mode

- **WHEN** the operator opens the facts
- **THEN** the sheet shows no "line of sight" label from ITM, only the result of the terrain profile

### Requirement: Terrain data

The terrain SHALL come from `https://tiles.mapterhorn.com/{z}/{x}/{y}.webp` (512 px, Terrarium: height = R·256 + G + B/256 − 32768 m). A pixel SHALL be at most half a step, with zoom 12 as the finest. The profile SHALL follow the great circle with bilinear interpolation, a point for each 30 m, and at most 2000 intervals. An end SHALL have the higher of the tile height and the known height of its summit.

Tests: `tests/sota-pathcheck.test.mjs` ("Terrarium decoding", "tile plan: …", "bilinear …").

#### Scenario: Zoom

- **WHEN** the paths are 99 km, 192 km, 300 km, 600 km and 990 km long at 47° north
- **THEN** they use the zooms 12, 11, 10, 9 and 8, and each needs at most 20 tiles

#### Scenario: Summit higher than its tile

- **WHEN** the known height of a summit is 2051 m and its tile says 2040 m
- **THEN** the profile starts at 2051 m

#### Scenario: Step

- **WHEN** a path is 90 km long
- **THEN** the step is 45 m, because 90 km at 30 m would be 3000 intervals

### Requirement: Limits on requests

The tool SHALL load terrain tiles only after the operator opens a path check. One path check SHALL load at most 80 tiles, 6 at the same time, with 15 s for each tile. A new path check SHALL cancel the one before. The same tile SHALL load once in a visit. A change of the band, of a station value or of the language SHALL send no request.

Tests: `tests/sota-pathcheck.test.mjs` ("loadTerrainTiles: …"); `tests/e2e/sota-pathcheck.spec.mjs` ("a change of band: …", "no reference: …").

#### Scenario: No check, no request

- **WHEN** the operator uses the tool and opens no path check
- **THEN** the browser sends no request to `tiles.mapterhorn.com` for terrain

#### Scenario: Same tile again

- **WHEN** the operator closes the sheet and opens the same path check again
- **THEN** the browser does not load a tile again

#### Scenario: New check cancels the old one

- **WHEN** the operator opens another path check while tiles are loading
- **THEN** the tool cancels the loads of the first check

### Requirement: Note for a long path

For a path above 300 km the sheet SHALL say under the table that the estimate describes normal conditions, and that a contact over such a path usually needs a tropospheric opening, which the path check does not include. The text SHALL be in English and German.

Tests: no test.

#### Scenario: 600 km

- **WHEN** the path is 600 km long
- **THEN** the sheet shows the table and the note under it

### Requirement: Path longer than 1000 km

If the distance is more than 1000 km, the tool SHALL send no request and SHALL show the text "The path is longer than 1000 km." / "Die Funkstrecke ist länger als 1000 km." It SHALL show no estimate. The text SHALL be a note, not an error, without "try again". If the path needs more than 80 tiles, the tool SHALL send no request and SHALL say so.

Tests: `tests/sota-pathcheck.test.mjs` ("too-long above 1000 km and …"); `tests/e2e/sota-pathcheck.spec.mjs` ("a path above 1000 km: …").

#### Scenario: 1001 km

- **WHEN** the operator opens a path check for a path of 1001 km
- **THEN** the sheet shows the text and the browser sends no terrain request

#### Scenario: 1000 km

- **WHEN** the path is 1000 km
- **THEN** the tool loads the tiles and shows the estimate

#### Scenario: Too many tiles

- **WHEN** a path needs 81 tiles
- **THEN** the sheet says "The path needs more than 80 terrain tiles. The path check works only for shorter paths." / "Die Funkstrecke braucht mehr als 80 Geländekacheln. Die Prüfung geht nur für kürzere Strecken."

### Requirement: Errors without an estimate

If a tile fails or times out, the canvas returns noise, or ITM gives no result, the sheet SHALL say what is wrong and what to do (SC 3.3.1, 3.3.3), with no estimate and no chart. The text SHALL be in a live region and SHALL NOT move the focus (SC 4.1.3). "try again" / "erneut versuchen" SHALL load again. While loading, it SHALL say "loading terrain…" / "Gelände wird geladen …".

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a failing tile: …", "a tile that …"). Others: no test.

#### Scenario: A tile fails

- **WHEN** one tile answers with HTTP 503
- **THEN** the sheet says: "The terrain tile 12/2201/1457 did not load. Check the network connection, then select "try again"." / "Die Geländekachel 12/2201/1457 wurde nicht geladen. Die Netzverbindung prüfen, dann „erneut versuchen“ wählen."
- **AND** the sheet shows no table and no chart, and "try again" loads the tiles again

#### Scenario: Timeout

- **WHEN** a tile does not answer in 15 s
- **THEN** the sheet says that the tile did not arrive within 15 s / "kam nicht innerhalb von 15 s"

#### Scenario: Canvas noise

- **WHEN** the browser changes the pixels of images
- **THEN** the sheet says: "This browser changes the pixels of images (a privacy setting or a private window). The terrain heights would be wrong. Allow canvas access for this page, or use another browser." / "Dieser Browser verändert die Pixel von Bildern (eine Datenschutz-Einstellung oder ein privates Fenster). Die Geländehöhen wären falsch. Den Canvas-Zugriff für diese Seite erlauben oder einen anderen Browser verwenden."

#### Scenario: ITM without a result

- **WHEN** ITM gives no result, for example for an antenna height it refuses
- **THEN** the sheet says: "The ITM model gave no result (code 4). Change the antenna heights in "station values"." / "Das ITM-Modell hat kein Ergebnis (Code 4). Die Antennenhöhen unter „Stationswerte“ ändern."

### Requirement: WebAssembly not available

If the browser lacks WebAssembly or blocks it, the sheet SHALL say: "The path check needs WebAssembly and a current browser. This browser blocks WebAssembly or cannot load the models. The rest of the map works." / "Die Prüfung braucht WebAssembly und einen aktuellen Browser. Dieser Browser sperrt WebAssembly oder kann die Modelle nicht laden. Der Rest der Karte funktioniert." All other functions of the tool SHALL work as before.

Tests: no test (the browser tests run with WebAssembly).

#### Scenario: Safari 15

- **WHEN** the browser has no WebAssembly with the policy and the operator opens a path check
- **THEN** the sheet shows the text above and no estimate
- **AND** the map, the list and the search work

### Requirement: Only P.1812 fails

If P.1812 fails and ITM works, the sheet SHALL show the ITM results. Each P.1812 cell SHALL say "no result" / "kein Ergebnis", the scale SHALL have no pin ▼, the sheet SHALL mark no row, and the summary SHALL say "P.1812 did not load or gave an error. Only ITM gave a result." / "P.1812 wurde nicht geladen oder hat einen Fehler gemeldet. Nur ITM hat ein Ergebnis."

Tests: no test.

#### Scenario: P.1812 does not load

- **WHEN** the module of P.1812 does not load, and ITM does
- **THEN** the ITM column has results, and each P.1812 cell says "no result" / "kein Ergebnis"

### Requirement: Terrain profile

The sheet SHALL show a chart of the terrain with the earth bulge (4/3 radius), the line of sight, and the lower edge of 60 % of the first Fresnel zone. Blocking terrain SHALL have a hatch and a thicker outline (SC 1.4.1). The axes SHALL be in km and m. The chart SHALL have `role="img"` and a label with the facts (SC 1.1.1).

Tests: `tests/sota-pathcheck.test.mjs` ("earth bulge …", "first Fresnel …", "a flat 10 km …", "ground within …"); `tests/e2e/sota-pathcheck.spec.mjs` ("a blocked path: …").

#### Scenario: Blocked path

- **WHEN** a hill is above the line of sight
- **THEN** the hill has the hatch and the thicker outline
- **AND** the label says "Terrain profile, 34.2 km. The line of sight is blocked. Highest obstacle: 3000 m at 17.1 km from Test Peak." / "Geländeprofil, 34,2 km. Die Sichtlinie ist verdeckt. Höchstes Hindernis: 3000 m bei 17,1 km von Test Peak."

#### Scenario: Ground near the ends

- **WHEN** the ground within 500 m of an end is above the line
- **THEN** it does not count for the state of the line of sight and for the highest obstacle

### Requirement: Facts

The sheet SHALL have a fold "details" / "Details", closed at the start, with `aria-expanded`. It SHALL show the line of sight (✓ free / ✕ blocked), the smallest clearance or the highest obstacle with its distance, the path loss of each model (horizontal and vertical), the free-space loss, and the terrain cost of each model.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("a reference and …", "a blocked path: …"); `tests/sota-pathcheck.test.mjs` ("free-space loss").

#### Scenario: Blocked

- **WHEN** the line of sight is blocked
- **THEN** the fold has "✕ blocked" and "3000 m, 17.1 km from Test Peak, 120 m above the line of sight" / "3000 m, 17,1 km von Test Peak, 120 m über der Sichtlinie"

#### Scenario: Free-space loss

- **WHEN** the path is 100 km on 144.3 MHz
- **THEN** the free-space loss is 32.44 + 20·log10(100) + 20·log10(144.3) = 115.6 dB

#### Scenario: Terrain cost

- **WHEN** the lower path loss of a model is 128.0 dB and the free-space loss is 115.6 dB
- **THEN** the terrain cost of this model is 12.4 dB

### Requirement: Station values

A fold "station values" / "Stationswerte" SHALL have, for "this summit" / "dieser Gipfel" and "reference" / "Bezug", the power in W, the gain in dBi and the height above ground in m. The first values SHALL be 5 W, 2 dBi and 2 m. The ranges SHALL be above 0 up to 1500 W, −20 to 40 dBi and 0 to 100 m. The tool SHALL keep changes under `sota-alerts-path-station`.

Tests: `tests/sota-pathcheck.test.mjs` ("path station: …"); `tests/e2e/sota-pathcheck.spec.mjs` ("station values stay …").

#### Scenario: Kept

- **WHEN** the operator sets 2.5 W for the summit, reloads the page and opens a path check again
- **THEN** the field shows 2.5

#### Scenario: Reset

- **WHEN** the operator presses "reset" / "zurücksetzen"
- **THEN** the fields show 5, 2 and 2, and `sota-alerts-path-station` is gone

#### Scenario: Invalid value

- **WHEN** the operator enters "x" for a height and presses Enter
- **THEN** the field is marked invalid, the sheet says "Power above 0 up to 1500 W, gain −20 to 40 dBi, height 0 to 100 m." / "Leistung über 0 bis 1500 W, Gewinn −20 bis 40 dBi, Höhe 0 bis 100 m.", and the tool keeps no value (SC 3.3.1)

#### Scenario: Damaged storage

- **WHEN** the stored value is not valid
- **THEN** the sheet uses the first values and shows no error

#### Scenario: Storage blocked

- **WHEN** the browser refuses to keep the values
- **THEN** the summary adds "The page could not keep the station values in this browser." / "Die Seite konnte die Stationswerte nicht in diesem Browser speichern."

### Requirement: Notice, models and sources

The sheet SHALL show, always and not folded, the notice of the limits and the list "Model and sources" / "Modell und Quellen". The list SHALL have links, which open in a new tab, to: ITU-R P.1812 and crc-covlib, the Irregular Terrain Model of NTIA/ITS and its source code, ITU-R P.525, P.526, P.453 and P.372, and Mapterhorn. The tool SHALL send no request to these sites.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("axe-core WCAG 2.2 A/AA on the open sheet, …"). The links: no test.

#### Scenario: Sources

- **WHEN** the sheet is open
- **THEN** the list names, in this order: P.1812 (50 % of time and locations, inland, no clutter, ΔN 45 and N0 325), ITM (continental temperate climate, average ground), free-space loss, Fresnel zone and earth curvature 4/3 with their recommendations, the noise figures 10, 7 and 6 dB as assumptions of the tool, and the terrain from Mapterhorn

### Requirement: Limits of the estimate named on the sheet

The notice SHALL say that the estimate can be wrong by 10 dB or more on an obstructed path, that P.1812 often shows about 7 dB more loss than ITM on 2 m on a free path, and why. It SHALL say that the terrain grid cannot show if the summit is flat or pointed, and what the estimate leaves out. The help SHALL say the same.

Tests: no test.

#### Scenario: English

- **WHEN** the page is in English
- **THEN** the notice reads: "This is an estimate. On an obstructed path, it can be wrong by 10 dB or more. On a free path, P.1812 often shows about 7 dB more loss on 2 m than ITM. P.1812 counts flat ground next to a low antenna as an obstacle, and ITM does not. The terrain grid cannot show whether the summit is flat or pointed. It does not include sporadic E, ducts, aircraft scatter, trees and buildings."

#### Scenario: German

- **WHEN** the page is in German
- **THEN** the notice reads: "Das ist eine Schätzung. Auf einer verdeckten Strecke kann sie um 10 dB oder mehr falsch sein. Auf einer freien Strecke zeigt P.1812 auf 2 m oft etwa 7 dB mehr Dämpfung als ITM. P.1812 zählt flachen Boden neben einer niedrigen Antenne als Hindernis, ITM nicht. Das Geländeraster zeigt nicht, ob der Gipfel flach oder spitz ist. Sporadic E, Ducts, Aircraft Scatter, Bäume und Gebäude fehlen."

### Requirement: Help of the path check

The help of SOTA Alerts SHALL have a section "Path check" / "Funkstrecke prüfen" with a link in its contents. It SHALL say what the sheet shows, what the mark ≠ means, the limits above, that the page loads terrain tiles from Mapterhorn only when a path check is open and that these requests show Mapterhorn the area of the path, that the station values stay in this browser, that the path check is not in a shared link, and that it needs WebAssembly.

Tests: no test.

#### Scenario: Help

- **WHEN** the operator opens the help
- **THEN** the section exists in German and English with the same content

### Requirement: The reference changes

If the reference changes while the sheet is open, the sheet SHALL show the path to the new reference. If the reference is cleared, or the summit of the sheet is the new reference, the sheet SHALL close. The sheet SHALL hold the summit by its key, so a new list and new markers do not close it.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("Esc closes the sheet and …": a cleared reference). A new reference: no test.

#### Scenario: New reference

- **WHEN** the sheet is open and the operator sets another summit as the reference
- **THEN** the sheet shows the path to the new reference and loads the tiles it needs

#### Scenario: Reference cleared

- **WHEN** the sheet is open and the operator clears the reference
- **THEN** the sheet closes

### Requirement: Language

All texts of the sheet SHALL exist in German and English with the same content. A change of the language SHALL render the sheet again, with the same band, the same folds and the same values, and SHALL send no request. German numbers SHALL have a decimal comma.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("German and English; …").

#### Scenario: Switch

- **WHEN** the sheet is open and the operator switches from German to English
- **THEN** the name of the sheet is "path check", "close" and "Margin on 2 m" are English, and the numbers have a decimal point

### Requirement: Not in a link, not kept

The path check SHALL NOT be part of a shared link. The tool SHALL NOT keep the open sheet, the band, the terrain or the result. Only the station values are kept.

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("the share link has neither …").

#### Scenario: Copy the link

- **WHEN** the sheet is open and the operator copies the link to the view
- **THEN** the link has no part for the path check and no station value

### Requirement: Use on a phone and with zoom

The sheet SHALL work at 320 CSS px and at 200 % zoom without two-way scrolling (SC 1.4.4, 1.4.10). Controls SHALL be 24 × 24 CSS px or more, and 44 px for a coarse pointer (SC 2.5.8). Text SHALL be 12 px or more. "close" SHALL stay at the top while the sheet scrolls. Every control SHALL work with the keyboard and have a name (SC 2.1.1, 4.1.2).

Tests: `tests/e2e/sota-pathcheck.spec.mjs` ("phone: …", "axe-core WCAG 2.2 …"). Zoom, screen reader: manual check.

#### Scenario: 320 px

- **WHEN** the screen is 320 px wide and the sheet is open
- **THEN** the sheet needs no sideways scroll, and "close" is within 24 px of the top of the sheet after a scroll to the end

### Requirement: What the path check does not include

The path check SHALL NOT include: a station that is not a summit, a coverage map, HF, 6 m and 4 m, antenna patterns and headings, ΔN and N0 from the digital maps of ITU, clutter in P.1812, finer terrain near the ends, and the path check in a shared link.

Tests: no test.

#### Scenario: Bands

- **WHEN** the operator looks at the band switch
- **THEN** it has 2 m, 70 cm and 23 cm and no other band
