## ADDED Requirements

### Requirement: Operator comments in the search

The search SHALL find operator comments. The field "Operator-Kommentare" ("operator comments") SHALL find only them; "Notizen" ("notes") and "Nur diese Station" ("only this station") SHALL NOT find them. A result SHALL show no station and the kind "Operator-Kommentar" ("operator comment"), and opens as "Jump to a comment" says. (Issue #351.)

Tests: `tests/netlog-search.test.mjs` ("operator comments (issue #351): …"); `tests/e2e/netlog.spec.mjs` ("operator comment: the search finds it …").

#### Scenario: A comment is no note

- **WHEN** the operator searches "relais" and only the comment "Relais ausgefallen" in round 1 has it
- **THEN** "Notizen" gives no result, and "Operator-Kommentare" gives one result with "Runde 1 · Operator-Kommentar" ("Round 1 · operator comment")

## MODIFIED Requirements

### Requirement: Field filter

The select "Feld" / "Field" SHALL limit the search to one kind of text, or search all kinds. A talking point is a personal talking point of My Turn; a task is an after-net task. (Issue #68; issue #90 for round topics.)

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
| Aufgaben danach | after-net tasks | the after-net tasks; a task without its own text by the text of its note |
| Rundenthemen | round topics | the topics of the rounds |

#### Scenario: A name is no callsign

- **WHEN** the operator searches "jonas" with "callsigns"
- **THEN** there is no result, also when a station has the name Jonas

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
