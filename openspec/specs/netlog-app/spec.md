# netlog-app Specification

## Purpose

The frame of Netlog: its two languages, the words it uses, how it shows times, the parts of the page and the help. Operators in Austria use Netlog mostly in German, and guests use it in English. Radio data is in UTC, but operators run a net in local time. The operator must see at one place in which mode the keys are and whether the work is saved. The operator must also find each workflow on a phone.

Scope: Netlog. The forms and the status panel are in [netlog-panels](../netlog-panels/spec.md). The texts of the save chip are in [netlog-saving](../netlog-saving/spec.md). The keys and the mode chip are in [netlog-keyboard](../netlog-keyboard/spec.md). The formats of dates and times are in [date-time-format](../date-time-format/spec.md). The offline chip, the update and the offline file are in [offline-bundle](../offline-bundle/spec.md). The header, `?`, the first language, 320 px reflow and touch sizes of all tools are in [accessible-ui](../accessible-ui/spec.md). Open, not a rule of this spec: conflicts 2, 3, 8 and 9 of the change `244-baseline-netlog`. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Two languages with the same content

Each text of the interface SHALL be in German and in English, with the same keys and the same placeholders. This SHALL include the accessible names, messages, empty states and the help. A key that the code or the page uses SHALL exist in both. (Issue #68.)

Tests: `tests/netlog-i18n.test.mjs` ("German and English have the same keys and placeholders", "every literal key in the code and the page exists", "t(): placeholders, …").

#### Scenario: Plural

- **WHEN** a session has 3 stations, 2 of them active, and the language is German
- **THEN** the list says "3 Stationen · 2 aktiv"

### Requirement: The first language

The saved choice SHALL be the language. Without a saved choice, Netlog SHALL start in German when the first language of the browser is `de` or starts with `de-`. Without a saved choice, Netlog SHALL start in English for all other first languages. (Issue #68.)

Tests: `tests/netlog-i18n.test.mjs` ("first use: German browser -> German, anything else -> English; a saved choice wins"); `tests/e2e/netlog.spec.mjs` ("starts in German, …").

#### Scenario: English first, German second

- **WHEN** the browser has the languages `en-GB` and `de`, and nothing is saved
- **THEN** Netlog starts in English

#### Scenario: A saved choice

- **WHEN** the operator chose German before, and the browser has `en-US`
- **THEN** Netlog starts in German

### Requirement: The language switch keeps the work

The switch "DE" / "EN" in the header SHALL change every text at once, also the offline and update texts, without a reload. It SHALL keep the typed input, the data and the focus on the switch. It SHALL mark the language with `aria-pressed` and keep the choice on this device (`oe1ebg-netlog-lang`). (WCAG 2.2 SC 3.1.1, 4.1.3; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("starts in German, switches to English and back, keeping the input").

#### Scenario: Switch while typing

- **WHEN** the check-in field has `OE0QX` and the operator activates "EN"
- **THEN** the tab says "Notes", the field still has `OE0QX`, and the offline chip says "offline ready ✓"
- **AND** after a reload the page is still in English

#### Scenario: Screen reader

- **WHEN** the operator activates "DE"
- **THEN** a screen reader hears "Sprache: Deutsch"

### Requirement: Text of the users stays as typed

Netlog SHALL NOT translate or change the text that users typed: notes, replies, talking points, tasks, callsigns, names, places and round topics. (Issue #68.)

Tests: no test.

#### Scenario: A German note

- **WHEN** the operator switches to English
- **THEN** the note "Antenne getauscht" stays "Antenne getauscht"

### Requirement: The same words

Netlog SHALL use the terms of the scenario in each text of the interface, in both languages. (WCAG 2.2 SC 3.2.4; issue #68.)

Tests: `tests/netlog-i18n.test.mjs` ("terminology from the specification", for "Live Notes" only). The other terms: no test.

#### Scenario: Terms

- **WHEN** a text names one of these things
- **THEN** it uses this term:

| English | German | Meaning |
| --- | --- | --- |
| Live Notes | Live-Notizen | the notes of a station, in the tab "Notes" / "Notizen" |
| My Turn | Ich bin dran | the view for my own turn |
| Open Responses | Offene Antworten | the list of open on-air responses in My Turn |
| Round Notes | Rundennotizen | the notes of the rounds in My Turn |
| Net Control | Rundenleitung | the net control station and its tab |
| Continuous Log | Fortlaufendes Log | all notes of a session in recorded order |
| session | Sitzung | one net on one day |
| series | Serie | the nets that belong together |
| round | Runde | one round of the net |

### Requirement: UTC or local time

A switch next to the clock SHALL show times in "UTC" (the default) or in local time ("Ortszeit" / "local"), and SHALL keep the choice on this device (`oe1ebg-netlog-time`). The local choice SHALL name the device zone and its short name in the interface language, or the offset where the zone has no name. (Issue #68.)

Tests: `tests/netlog-clock.test.mjs` ("UTC by default, with its zone", "local zone short names …"); `tests/e2e/netlog.spec.mjs` ("times in UTC or local time, …").

#### Scenario: Switch to local time in Vienna

- **WHEN** the device is in Europe/Vienna in summer and the operator activates the local choice in German
- **THEN** the clock shows the local time with "MESZ", the choice says "Europe/Vienna (MESZ)" and has `aria-pressed="true"`
- **AND** in English the clock shows "CEST" and the choice "Europe/Vienna (CEST)"

#### Scenario: A zone without a short name

- **WHEN** the zone of the device has no short name and is 3 hours ahead of UTC
- **THEN** the times in local time show "UTC+3"

### Requirement: The zone of each instant

In local time, each time SHALL have the zone name of its own instant. Thus a time from before a clock change keeps its name. The clock, the chips and the times in My Turn and in a station head SHALL show their zone. A note SHALL start with its time and "UTC" in UTC mode, and with no zone name in local time. (Issue #68.)

Tests: `tests/netlog-clock.test.mjs` ("local zone short names per language and per instant (Europe/Vienna)"); `tests/e2e/netlog.spec.mjs` ("times in UTC or local time, …").

#### Scenario: Winter and summer

- **WHEN** local time is shown in English, and one time is from January and one from July
- **THEN** the January time has "CET" and the July time "CEST"

#### Scenario: A note in local time

- **WHEN** local time is shown
- **THEN** a note starts with its time as `HH:MM`, without a zone name

### Requirement: Stored always in UTC

Netlog SHALL store each time in UTC, in both modes. A handover time SHALL be typed in the shown zone, and its field SHALL name that zone, for example "Zeit (MESZ)" / "Time (CEST)". Netlog SHALL mark a typed text that is not a time as invalid and SHALL NOT store it. (Issue #68.)

Tests: `tests/netlog-clock.test.mjs` ("local time: the device zone, labelled; typed times in that zone"); `tests/e2e/netlog.spec.mjs` ("times in UTC or local time, … a handover typed in local time is stored in UTC").

#### Scenario: A handover typed in local time

- **WHEN** local time is shown in Vienna in summer and the operator types `21:05` as the time of a handover
- **THEN** the stored time is 19:05 UTC, and in UTC mode the field shows `19:05`

#### Scenario: Not a time

- **WHEN** the operator types `25:00` as the time of a handover in local time
- **THEN** nothing is stored, and a screen reader hears "Bitte die Zeit als HH:MM (MESZ) eingeben." / "Please enter the time as HH:MM (CEST)."

### Requirement: The parts of a session

In a session, the list of participants SHALL be the left column of each view, and above the view on a narrow screen. On top of the view SHALL be the tabs "Notizen" / "Notes", "Fortlaufendes Log" / "Continuous Log" and "Rundenleitung" / "Net Control". The active tab SHALL have `aria-current="page"`. Then SHALL come the round and who is on air or next for me. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: …", '"." moves the net on; … the panel and tabs keep their size').

#### Scenario: I am next

- **WHEN** my own station comes next in round 2
- **THEN** the tab row shows "Runde 2" and "▶ Du bist als Nächstes dran" / "Round 2" and "▶ You are next"

#### Scenario: I am on air

- **WHEN** my own station is on air
- **THEN** the tab row shows "🎙 Du bist jetzt dran" / "🎙 Your turn now"

### Requirement: Notes or My Turn in one tab

The tab "Notizen" / "Notes" SHALL show My Turn when my own station is selected. For each other station, the tab SHALL show the notes of the selected station. Both rules SHALL apply for a click and for `j` and `k` alike. The number of open responses SHALL follow the name of the tab, for example "Notes · 2". (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("my own station shows My Turn for a click and for j/k alike; …", "My Turn: Enter opens the source, …").

#### Scenario: Select my own station

- **WHEN** the operator selects the row of my own station
- **THEN** the tab "Notes" shows My Turn

### Requirement: Sessions and series without tabs

"← Sitzungen" / "← Sessions" at the top of the list of participants SHALL open "Sitzungen & Serien" / "Sessions & series". That screen SHALL have no tabs, no round and no list of participants, and its session rows SHALL open a session again. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("starts in German, …", "keyboard: the Tab order of …").

#### Scenario: Leave the session

- **WHEN** the operator activates "← Sessions"
- **THEN** the sessions and series are shown without the tabs

### Requirement: The header

The header SHALL have the parts of the scenario in that order. The mode chip and the save chip SHALL say mode and saving in words. On a narrow screen the header SHALL scroll with the page. (WCAG 2.2 SC 1.4.1, 3.2.3; issues #68, #108.)

Tests: `tests/e2e/header-layout.spec.mjs` ("back link first, help last …"); `tests/e2e/netlog.spec.mjs` ("header: one status chip …", "keyboard: the Tab order of …").

#### Scenario: The parts

- **WHEN** a session is open
- **THEN** the header has these parts, in this order:
  1. "← Alle Tools" / "← All tools"
  2. ↺ and ↻
  3. the mode chip
  4. the save chip
  5. one status chip
  6. "Neue Version verwenden" / "Use the new version" when an update waits
  7. the clock with the switch UTC / local
  8. the switch DE / EN
  9. the colour scheme
  10. "Hilfe" / "Help"

#### Scenario: A desktop window

- **WHEN** a session is open on a desktop screen
- **THEN** the header is one line from "← All tools" to "Help", with "Navigation", the save state and "✓ OK" in it

### Requirement: The help dialog

`?` or "Hilfe" / "Help" SHALL open the help dialog with the focus on its title. It SHALL have the parts of the scenario. Esc or "Schließen" / "Close" SHALL close it. Next to "Schließen" / "Close", the help SHALL link the manual in a new tab. (WCAG 2.2 SC 3.2.6; issues #68 and #88.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: ? (help)"); `tests/e2e/header-layout.spec.mjs` ("… ? opens the help, Esc closes it; …"); `tests/e2e/offline.spec.mjs` ("netlog-offline.html runs from file://: …").

#### Scenario: The parts of the help

- **WHEN** the operator opens the help
- **THEN** it has these parts, in this order:
  1. what Netlog does
  2. the table of navigation keys
  3. the table of editing keys
  4. the speaking orders
  5. the history of a station
  6. the statistics of a series
  7. how data is kept
  8. one writing tab
  9. the time display
  10. that example callsigns are made up

#### Scenario: Times in the help

- **WHEN** the operator opens the help in English
- **THEN** it says "Dates are YYYY-MM-DD, times 24-hour HH:MM, always with their zone: UTC (the default for radio data) or local time (switch in the header). Storage is always UTC."

#### Scenario: The link to the manual

- **WHEN** the operator opens the help of the served tool
- **THEN** the link "Ausführliche Anleitung mit Bildern (online)" / "Detailed manual with pictures, in German (online)" to `../netlog-anleitung/` is next to "Schließen" / "Close"
- **AND WHEN** the tool runs as `netlog-offline.html` from `file://`
- **THEN** the help has no visible link to the manual

### Requirement: Every workflow on a narrow screen

On a phone, every workflow of the desktop SHALL stay available, with the same controls, and every view and panel SHALL fit 320 px. (WCAG 2.2 SC 1.4.10; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("reflow: every view and panel fits 320 px"; each test also runs in the projects `mobile-chromium` and `mobile-webkit`).

#### Scenario: A phone

- **WHEN** the operator opens a session on a phone
- **THEN** the list of participants is above the view, and the tabs, the notes, My Turn and Net Control can be used

### Requirement: A compact station heading

On a desktop screen, the status controls of the selected station and the net-control button SHALL be on the line of its callsign. On a desktop screen, the details and lookup links of the station SHALL be on one line below. On a desktop screen, the notes of the station SHALL start within 90 px below the callsign. A phone MAY wrap these lines. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("the station heading stays compact: …").

#### Scenario: Heading of OE0QXA

- **WHEN** the operator opens OE0QXA "Anna" on a desktop screen
- **THEN** the callsign, the status and the net-control button are on one line, and the first round is close below
