# netlog-search Specification

## Purpose

This capability covers the search of Netlog. During a net the operator must find a station or a text again fast: a remark from an earlier net, a prepared reply, a task. The search reads only what is stored on this device, also without a network, and opens the exact place where the text can be edited. Back returns to where the search started, with the unfinished input.

Scope: Netlog. Which records are the same station is in [netlog-stations](../netlog-stations/spec.md). The Back command in general, drafts and the opening of a note are in [netlog-notes](../netlog-notes/spec.md). The keys `/` and `b` are in [netlog-keyboard](../netlog-keyboard/spec.md). The search makes no request, see [network-policy](../network-policy/spec.md). Deleted records are in [local-storage-recovery](../local-storage-recovery/spec.md). This point is open and is not a rule of this spec: the search has no visible button (conflict 3 of the change `244-baseline-netlog`). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: The search opens with a slash

In navigation mode, `/` SHALL open the dialog "Suche" / "Search" with the focus in its search field. Before the dialog opens, Netlog SHALL keep the unfinished input as a draft. Esc in the search field SHALL close the dialog at once. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: / (search)", "search: history and collapsed rounds, …").

#### Scenario: Search during a note

- **WHEN** the operator types half a note, presses Esc and then `/`
- **THEN** the search dialog opens with the focus in the search field, and the half note is kept as a draft

#### Scenario: Close

- **WHEN** the search field has the focus and the operator presses Esc
- **THEN** the dialog closes

### Requirement: Only local records

The search SHALL read only the records that are stored on this device. It SHALL work without a network and SHALL NOT send a request or start a lookup on another site. The hint of the dialog SHALL say this: "Offline: nur, was auf diesem Gerät gespeichert ist." / "Offline: only what is stored on this device." (Issue #68.)

Tests: `tests/netlog-offline.test.mjs` ("the lookup links are only link targets, …"); `tests/e2e/netlog.spec.mjs` ("offline after the install: reload, notes, search, …").

#### Scenario: Without a network

- **WHEN** the device has no network after the installation and the operator searches "offline"
- **THEN** the dialog shows the stored notes with that word

### Requirement: This session or all sessions

The select "In" SHALL offer "dieser Sitzung" / "this session" (first) and "allen Sitzungen" / "all sessions". The dialog SHALL keep the last choice while the page is open. When no session is open, the search SHALL be in all sessions. (Issue #68.)

Tests: `tests/netlog-search.test.mjs` ("replies, points, tasks; unflagged …"); `tests/e2e/netlog.spec.mjs` ("search: history and collapsed rounds, …").

#### Scenario: A text of an earlier net

- **WHEN** "Kahlenberg" is only in a note of an earlier session, and the operator searches "kahlenberg" in "this session"
- **THEN** there is no result
- **AND** with "all sessions" the note of the earlier session is found

### Requirement: Field filter

The select "Feld" / "Field" SHALL limit the search to one kind of text, or search all kinds. A talking point is a personal talking point of My Turn, and a task is an after-net task. (Issue #68; issue #90 for round topics.)

Tests: `tests/netlog-search.test.mjs` ("replies, points, tasks; …", "search filters: …").

#### Scenario: The choices

- **WHEN** the operator opens "Field"
- **THEN** it has these choices, in this order:

| German | English | Searches |
| --- | --- | --- |
| alles | everything | all kinds below |
| Rufzeichen | callsigns | the callsigns of the stations |
| Namen | names | the names of the stations |
| QTH und Locator | QTH and locator | the QTH and the locator of the stations |
| Notizen | notes | the notes |
| Operator-Kommentare | operator comments | the operator comments on the net (issue #351) |
| vorbereitete Antworten | prepared replies | the prepared replies of on-air responses |
| eigene Themen | talking points | the personal talking points |
| Aufgaben danach | after-net tasks | the after-net tasks, and a task without its own text by the text of its note |
| Rundenthemen | round topics | the topics of the rounds |

#### Scenario: A name is no callsign

- **WHEN** the operator searches "jonas" with "callsigns"
- **THEN** there is no result, also when a station has the name Jonas

### Requirement: Callsigns also partial

A callsign SHALL match when the query, in capital letters and without spaces, is a part of it. A callsign that is equal to the query, or whose base is equal to it, SHALL come before the other callsign results of that session. (Issue #68.)

Tests: `tests/netlog-search.test.mjs` ("all fields and sessions; …").

#### Scenario: Part of a callsign

- **WHEN** the operator searches "qxb" in all sessions
- **THEN** `OE0QXB` and `OE0QXB/P` are found

#### Scenario: An unresolved callsign

- **WHEN** the operator searches "QX?"
- **THEN** the station with the provisional callsign `OE0QX?` is found

### Requirement: Case and accents do not count

For all texts except callsigns, the search SHALL ignore the difference between capital and small letters and SHALL ignore accents and umlauts. The result SHALL mark the matched part of the original text. (Issue #68.)

Tests: `tests/netlog-search.test.mjs` ("folding ignores case and accents; …").

#### Scenario: Umlaut

- **WHEN** a note has "Ölförderung" and the operator searches "olforderung"
- **THEN** the note is found, and "Ölförderung" is marked

### Requirement: Series filter

The select "Serie" / "Series" SHALL offer "alle" / "all", each series that is not deleted by its name, and "ohne Serie (ad hoc)" / "without a series (ad hoc)". A choice SHALL limit the results to the sessions of that series, or to the sessions without a series. (Issue #90.)

Tests: `tests/netlog-search.test.mjs` ("search filters: …"); `tests/e2e/netlog.spec.mjs` ("search across nets: …").

#### Scenario: Ad-hoc nets

- **WHEN** "antenna" is in a session of the series "Wiener Runde" and in a session without a series, and the operator chooses "without a series (ad hoc)"
- **THEN** only the result of the session without a series is shown

### Requirement: Only the selected station

When a station is selected in the open session, the dialog SHALL show the check box "nur OE0QXA (auch frühere Sitzungen)" / "only OE0QXA (also earlier sessions)". When it is ticked, the results SHALL be only the records of that station in all sessions, matched like its station history. Talking points and round topics have no station and SHALL then be left out. (Issue #90.)

Tests: `tests/netlog-search.test.mjs` ("search filters: …"); `tests/e2e/netlog.spec.mjs` ("search across nets: …").

#### Scenario: A partial callsign of the same station

- **WHEN** OE0QXA is selected, an earlier session has a note of `OE0QX?` that "Same station" linked to OE0QXA, and the operator ticks "only OE0QXA"
- **THEN** the note of `OE0QX?` is found, and the notes of OE0QXB are not

### Requirement: What the search leaves out

The search SHALL leave out deleted sessions, stations, notes, replies, talking points, tasks and rounds. It SHALL also leave out a reply, talking point or task that is not active. An example is the reply of a note whose flag was removed. It SHALL also leave out each reply or task of a deleted note. (Issue #68.)

Tests: `tests/netlog-search.test.mjs` ("all fields and sessions; …", "replies, points, tasks; unflagged replies out; …").

#### Scenario: Unflagged reply

- **WHEN** the operator removed the on-air flag of a note with the prepared reply "Ask about the antenna", and searches "ask about"
- **THEN** there is no result

### Requirement: Order of the results

The results SHALL come in this order: first the open session, then the other sessions from the newest date. In a session, the order SHALL be: callsigns that are equal, then other callsigns, then names, QTH and locators, then the texts. Texts of later notes SHALL come first. The dialog SHALL show at most 200 results. (Issue #68.)

Tests: `tests/netlog-search.test.mjs` ("all fields and sessions; the current session first, …").

#### Scenario: The current session first

- **WHEN** session S2 is open, an earlier session S1 has the station `OE0QXB/P`, and the operator searches "qxb" in all sessions
- **THEN** `OE0QXB` of S2 comes first and `OE0QXB/P` of S1 second

### Requirement: Each result says where it is

Each result SHALL show its text with the match marked. Below the text it SHALL show the session title, its date, the round, the station and the kind of field, joined by " · ". The dialog SHALL shorten a text longer than 160 characters around the match with "…". The dialog SHALL show the number, for example "3 Treffer" / "3 matches". (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("search: history and collapsed rounds, …").

#### Scenario: A note in round 1

- **WHEN** the operator searches "beam" and the note "Interference with the beam antenna." of OE0QXB in round 1 matches
- **THEN** the result shows "… · Round 1 · OE0QXB · note"

### Requirement: Keys in the dialog

In the search field, ↓ SHALL move the focus to the first result and Enter SHALL open the first result. In the list, ↓ or `j` and ↑ or `k` SHALL move between the results, and ↑ on the first result SHALL return to the search field. Enter or a click on a result SHALL open it. An Enter that confirms an IME composition SHALL NOT open a result. (WCAG 2.2 SC 2.1.1; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("search: history and collapsed rounds, …"). `j`, `k` and ↑ to the field: no test.

#### Scenario: Open with the keyboard

- **WHEN** the operator types "beam", presses ↓ and then Enter
- **THEN** the note with "beam" opens

### Requirement: A result opens the exact match

A result SHALL open the place where its text can be edited, and SHALL highlight it for a short time. A result of another session SHALL open that session first. A collapsed round SHALL be expanded. Opening SHALL NOT change a record. The places are in the scenario. (Issue #68; issue #90 for round topics.)

Tests: `tests/e2e/netlog.spec.mjs` ("search: history and collapsed rounds, …", "search across nets: … round topics open in Net Control"). Callsigns, names, QTH, talking points, tasks: no test.

#### Scenario: Where each kind opens

- **WHEN** the operator opens a result
- **THEN** it opens here:

| Result | Opens |
| --- | --- |
| note | the station in "Notizen" / "Notes", its round expanded, the text of the note focused |
| prepared reply | the same, the field of the reply focused |
| after-net task of a note | the same, the text of the note focused |
| callsign or name | the station in "Notizen" / "Notes", the field for a new note focused, the callsign highlighted |
| QTH or locator | the station with its edit panel open, the field QTH or locator focused |
| talking point | My Turn, the field of the talking point focused |
| after-net task without a note | "Rundenleitung" / "Net Control", the field of the task focused |
| round topic | "Fortlaufendes Log" / "Continuous Log", the round expanded, its heading button focused |
| operator comment (issue #351) | "Fortlaufendes Log" / "Continuous Log", the round expanded, the row of the comment focused |

#### Scenario: A note in a collapsed round

- **WHEN** round 1 is collapsed and the operator opens a result of a note in round 1
- **THEN** round 1 is expanded, the note is highlighted, and its text field has the focus

### Requirement: Back from a result

`b` after an opened result SHALL return to where the search started, with the unfinished input as it was. It SHALL also do this when the result was in another session. When the dialog closes without an opened result, there SHALL be nothing to return to from the search. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("search: history and collapsed rounds, … b returns with the draft").

#### Scenario: Back from an earlier net

- **WHEN** the new-note field of OE0QXB has a draft, and the operator opens a result in an earlier session, presses Esc and then `b`
- **THEN** the session of OE0QXB opens again at OE0QXB, and the new-note field has the draft as it was

### Requirement: Operator comments in the search

The search SHALL find operator comments. The field "Operator-Kommentare" ("operator comments") SHALL find only them. "Notizen" ("notes") and "Nur diese Station" ("only this station") SHALL NOT find them. A result SHALL show no station and the kind "Operator-Kommentar" ("operator comment"), and opens as "Jump to a comment" says. (Issue #351.)

Tests: `tests/netlog-search.test.mjs` ("operator comments (issue #351): …"); `tests/e2e/netlog.spec.mjs` ("operator comment: the search finds it …").

#### Scenario: A comment is no note

- **WHEN** the operator searches "relais" and only the comment "Relais ausgefallen" in round 1 has it
- **THEN** "Notizen" gives no result, and "Operator-Kommentare" gives one result with "Runde 1 · Operator-Kommentar" ("Round 1 · operator comment")
