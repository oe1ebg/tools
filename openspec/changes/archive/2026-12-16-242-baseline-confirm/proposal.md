## Why

Confirm has specifications only for its panels, its menus and its cards on a phone. All other rules are in a README of 1,100 lines, between data sources, build steps and code layout. A part of them is out of date, so a change of Confirm has no reliable text to build on or to review against. Issue #242.

## What Changes

- Nine new capabilities say what Confirm does today. Each requirement was compared with the code and the tests, not only with the README. **No behaviour changes**, and no file with code or tests changes.
- `location-lookup` describes the offline search for places. Confirm and Notfunk share it, so it has no tool in its name.
- `tools/confirm/README.md` keeps the introduction, the instructions, the data sources, the build, the stored data, the scores of the search, the code layout, and "How it is used offline" with "App identity". Each rule that is now in a spec is a link.
- The decisions with their reasons move from the README to a `design.md` for each capability.
- `tools/confirm/AGENTS.md` keeps the rules for people who change the code and links the specs for the others.

Fixes #242. Refs #240.

## Capabilities

### New Capabilities

- `confirm-logs`: the list of logs, new logs, templates, the Betrieb (operation data) with repeater search and signalling.
- `confirm-entry`: the check-in form, its keys, times, numbers, repeated check-ins, callsign lists, the repeater of a line, edit, delete and the log view.
- `confirm-comments`: comments of the operator and automatic markers.
- `confirm-persistence`: save, draft, copies, tabs, backup and restore with its limits (#15).
- `confirm-export`: CSV, ADIF 3.1.7, KML, summary.
- `confirm-print`: the printed log and the empty form.
- `location-lookup`: what a query for a place gives, and how certain it is.
- `confirm-location`: what Confirm does with the answer: field, PLZ, last place, origin.
- `confirm-map`: the offline map.

### Modified Capabilities

None.

## Impact

- Tools: Confirm (the page and `confirm-offline.html`). Notfunk for `location-lookup`, without a change of behaviour.
- Files: `openspec/`, `tools/confirm/README.md`, `tools/confirm/AGENTS.md`, two lines in `tools/shared/README.md`.

Out of scope: corrections of the conflicts below; the shared rules for storage, offline use, app identity and accessibility (#241); the place field of Notfunk (#243); #260 and #167; the manual `docs/confirm-anleitung.md` and the help in the page; comments in the code; new tests; the root `AGENTS.md` and `openspec/config.yaml`.

## Conflicts (not fixed here)

The specs say what the code does. In these places a document, a rule or another part of the code says something else. Conflicts 1, 2, 12, 13, 20 and 25 to 28 are probably faults of the code. The specs name them as open and do not make them a rule. Each one needs its own issue or a decision of the owner. Conflicts 25 to 28 were found in the review; they stand below with their capability. "README passage replaced" means: this change puts a link to the spec in place of the wrong passage, so nothing is left to do in the README. "Tried" means that the case was run, "read" means that it was only read in the code.

### confirm-entry

1. **The edit of an old line changes its repeater.** The repeater field of the form starts with the repeater of the Betrieb of now, not with the one of the line. A line over OE1XUU, opened after the Betrieb changed to *direct*, has an empty field. After a save of only a new note the line is stored as direct, so the log and the exports are wrong. After a change to *another repeater* the form shows the new one, but the save keeps OE1XUU: only the display is wrong. The README says "the line's own repeater is shown". Tried in the browser.
2. **Wrong frequency for an unknown repeater.** A repeater callsign that the list does not have is stored without output and shift. The export then uses the *direct* frequency of the Betrieb as the frequency of the repeater (for example 145.5 MHz), or none. The README and a comment in `js/linerepeater.js` say that the frequencies come from the header. Tried with `toCSV()` and `toADIF()`.
3. The README says that an empty repeater field means the repeater of the Betrieb. It means direct; the page, the help and the manual say so too. README passage replaced. Tried.
4. The README says that the time is the first column of the log. On the screen and on paper the number is first; in the CSV the time is first. README passage replaced.
5. The README says that each line that differs from the header has a frame. A line over the repeater of an *earlier* Betrieb has no frame, on the screen and on paper. README passage replaced. Tried.
6. The manual says that the RST is "erhalten / gegeben" and that the AT-Alert is "✓ erhalten". The log shows "gegeben / erhalten" and "✓ ok". It also says that Enter in the callsign field takes a suggestion that completes the text, and that suggestions come from this log and earlier ones. Enter never takes one there, and the suggestions come from the callsign lists.
7. The button says "Europe/Vienna (MESZ)" in summer. The README and the manual say "(UTC+2)". The summary still uses "UTC+2", so the tool itself has two forms. README passage replaced.

27. **Esc in the repeater field of a line.** While the field has the repeater of the Betrieb, Esc does nothing, however often the operator presses it, so it does not discard the line. When the field is empty (direct), one Esc discards the whole line. The README and the help say that Esc discards. Tried in the browser.

### confirm-logs

8. The README says that the ADIF mode is shown under the chips of the modes. It is only in the tooltip, so it is not available by touch. README passage replaced.
9. Not in the README: Esc in a field of the Betrieb, "Rückgängig" for the Betrieb, the buttons "Check-in" and "Kommentar", the reminder to export, the column `nr`. Now in the specs.

### confirm-comments

10. The README and the title of a test say "Operator-Kommentare einschließen"; the page says "mit Operator-Kommentaren". README passage replaced.
11. From a repeater to direct, with the direct frequency entered after that, gives two markers, and the second one says "direkt → direkt (145.500 MHz)". The README says one marker for each finished change; for the operator it is one change. Tried.

### location-lookup

12. **A PLZ outside Vienna with a street gives weak matches.** The README says that "2340 Hauptstraße" gives the area 2340 with a note. With the real data the list has only "Hackstraße" and "Hochstraße" in other municipalities, and 2340 is not in it. "2340 Quellenstraße 10" gives the area. The test uses small data without places around Vienna, so it does not see the problem. Tried.
13. The README says that "zwischen A und B" and a coarse UTMREF are never used automatically. With the setting "wahrscheinlich" (likely) they are. The default "hoch" (high) does not use them. Tried.
14. The README says "No map"; there is one. README passage replaced. The list of copy buttons and the list of zooms were not complete.

25. **An area found by its name is used automatically.** A PLZ, the number of a district or a locator alone is "wahrscheinlich" (likely) at most, because it is only an area. An area found by its name has no such limit: "Bezirk Liezen" is "hoch" (high) and "2340 Mödling" is "exakt" (exact), so the default setting uses the middle of the area: "✓ Bezirk Liezen, Stmk. · JN77bm (+11) (automatisch, hoch)". Tried.
26. **A house number that does not exist is used automatically.** "Quellenstraße 9999" gives "✓ Quellenstraße 219, 1100 · JN88ee (automatisch, hoch)". The note "Nr. 9999 nicht gefunden – nächste Nr. 219" is in the result, but not in this confirmation and not in the line of the log. The typed text stays. Tried.

### confirm-location

15. The README says that the log has a column "Quelle" for the origin. The origin is a word in the small line under the place. README passage replaced.
16. A PLZ with less than 4 characters gets no hint when the operator leaves the field. Tried.

28. **The last place overwrites a typed PLZ.** The operator types the PLZ 1180, then a callsign with an earlier place in 1100, and leaves the callsign field. The suggestion sets the PLZ to 1100. A place found from typed text leaves a typed PLZ as it is. Tried in the browser.

### confirm-persistence

17. The README says "Every 10 lines" for the automatic copies. Only check-ins count, not comments. The reminder to export also counts check-ins but says "Zeilen" (lines). README passage replaced.
18. The manual calls the button "Alle sichern (JSON)". The page says "Alles sichern (JSON)".

### confirm-export

19. The README has `Vorgaben` as a value of `relais_quelle`, `APP_OE1EBG_EVENT`, and "Rufzeichenliste" as a value of `standort_quelle`. The export writes `Kopfdaten`, `APP_OE1EBG_LOG` and "Rufzeichenliste, Lizenzadresse". README passages replaced.
20. **German dates.** The spec `date-time-format` and the root `AGENTS.md` demand `YYYY-MM-DD`. Confirm writes DD.MM.YYYY in the warning for a callsign and in the heading of the callsign suggestions ("Stand 10.09.2026"), in "zuletzt 27.09.2026" for the last place, and in the origin "früheres Log 27.09.2026" in CSV, ADIF and KML. Tried.

### Documents

21. The README has old paths (`oe1ebg/location-pois.json`, `oe1ebg/tests/`; the files are in `data-src/` and `tests/` now) and the recipe `just preview`, which does not exist. These passages stay as they are.
22. `tools/shared/README.md` said that the formats of the data are in `../confirm/AGENTS.md`. They are in the README of Confirm. Corrected.
23. After the summary dialog closes, the focus is not on a visible control (#260). The specs do not say where the focus goes.
24. The README and comments in the code name the issues #32 (comments) and #55 (UTMREF). In this repository #32 is another pull request and #55 does not exist; the numbers are probably from an earlier repository. The headings of the README keep them, and the specs do not cite them.

### Requirements without a test

The largest gaps, as the `Tests:` lines say: archive, bin and restore of a log; the Betrieb with its keys and its undo; the repeater field of a line; discard and undo; the second tab; the automatic copies; the message of a failed save; the location field with the last place and how it fills the PLZ; the pins and cards of the map; the reminder to export.
