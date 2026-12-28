# notfunk-book Specification

## Purpose

This capability covers the list of the messages of an operation ("Meldebuch"). It covers what a row says, how the operator finds a message, and what is still open. It also covers the map of the messages, and the table for the staff (Geschäftsbuch CSV). During an exercise the operator looks at the list for a second between two messages, so the open work must be visible at once.

Scope: Notfunk, also as the single file `notfunk-offline.html`. The status steps are in [notfunk-messages](../notfunk-messages/spec.md), the printed book in [notfunk-print](../notfunk-print/spec.md). The rules for CSV cells are in [csv-export](../csv-export/spec.md). The offline map is shared, see `tools/shared/README.md`. The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Order of the book

The book SHALL list the messages of the operation by their time, the newest first. Deleted messages SHALL NOT be in the list. A message that is entered late stands at its own time.

Tests: `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV"); `tests/notfunk-model.test.mjs` ("filters, replies, deleted messages hidden").

#### Scenario: Late entry

- **WHEN** W1-003 has the time 13:00, and W1-001 and W1-002 have 13:30 and 14:00
- **THEN** the order is W1-002, W1-001, W1-003

### Requirement: Content of a row

A row SHALL have the number, the time, the reference of the Meldesammelstelle, the Bezug, the other party with its direction, and the type. It SHALL have the priority if it is not Routine, the subject, two lines of the text, and the status with its time and operator. The own side SHALL be shown only if it differs from the usual one. Type, priority and status are words. (SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("Einsatz header: …", "handover: …", "book step dialog: …", "Bezug: …").

#### Scenario: Answer before the handover

- **WHEN** a message was answered at 14:10, and its handover is recorded after that with the time 14:20
- **THEN** the row says "beantwortet" with 14:20 and the operator of the handover. This is because the row shows the time and the operator of the step that was recorded last

#### Scenario: Direction for a screen reader

- **WHEN** a screen reader reads the row of an incoming message from `LI 1`
- **THEN** it reads "von LI 1" ("from"), and not only the arrow on the screen

### Requirement: The date of another day

A time in the book SHALL have its date in the cell if it is on another day than the newest message in the list. The full date and time SHALL be in the tooltip of each time.

Tests: `tests/e2e/notfunk.spec.mjs` ("book times: …").

#### Scenario: Operation over two days

- **WHEN** the newest message is from today, and another one is from 2026-07-18
- **THEN** the row of the other one shows `2026-07-18` and the time, and the newest one only the time

### Requirement: Filter and search

The book SHALL have the six filters below. The search SHALL find its text in the number, reference, Funkstelle, subject, text, Von and An, in capital or small letters. Filter and search SHALL apply together. (Issue #201 for "noch weiterzugeben".)

Tests: `tests/notfunk-model.test.mjs` ("filters, replies, deleted messages hidden", "still to be passed on: …"); `tests/e2e/notfunk.spec.mjs` ("search, filter and a status step …", "forward from the status line and the row: …", "320 px: …").

#### Scenario: Filters

- **WHEN** the operator selects a filter
- **THEN** the book shows the messages of this filter:

| Filter | Messages |
| --- | --- |
| "alle" ("all") | all messages |
| "offen" ("open") | those without a confirmed takeover or receipt, also if they are answered |
| "↓ Eingang" and "↑ Ausgang" | one direction |
| "Notfall + Dringend" ("emergency and urgent") | both priorities |
| "noch weiterzugeben" ("still to pass on") | the incoming messages with no handover and no takeover recorded |

#### Scenario: Search

- **WHEN** the operator types `strom` and one message has the subject `Strom`
- **THEN** the book shows only this message

#### Scenario: No match

- **WHEN** no message matches
- **THEN** the book says "Keine Meldung passt zum Filter." ("no message matches the filter")

### Requirement: The next step in the row

A row SHALL have a button with the next step of the message. The button SHALL open a dialog with the inputs of this step. Enter SHALL record the step. "Abbrechen" ("cancel") and Esc SHALL leave without a change. Then the row SHALL have the focus, on its next button, if it is still in the list. (SC 2.4.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("book step dialog: …").

#### Scenario: Hand over from the book

- **WHEN** the operator activates "übergeben" in the row of S1-002 and presses Enter in the dialog
- **THEN** S1-002 is "übergeben", the dialog is closed, and the focus is on "Übernahme bestätigt" in the same row

#### Scenario: Row that leaves the filter

- **WHEN** the filter is "offen", and the operator records the takeover of W1-001 in the dialog
- **THEN** W1-001 is not in the list any more, and no control has the focus: it is on the page itself

#### Scenario: Esc with a list open

- **WHEN** the dialog is open and the operator presses Esc
- **THEN** an open time grid closes first and the dialog stays
- **AND** with an open list of names the whole dialog closes

### Requirement: Open a message from its row

The number in a row SHALL be a link that opens the message. A click on another place of the row SHALL open it too, but not a click on a button and not while text is selected. (SC 2.1.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV", "search, filter and a status step …").

#### Scenario: Keyboard

- **WHEN** the link on W1-001 has the focus and the operator presses Enter
- **THEN** the view of W1-001 opens

### Requirement: The row of the edited message is marked

While a message is open for an edit, its row SHALL be marked with a frame and "✎". The mark SHALL go when the edit is saved or discarded, and SHALL move when the operator edits another message. (SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("the book row being edited is marked …").

#### Scenario: Edit M1-001, then M1-002

- **WHEN** the operator saves the edit of M1-001 and opens M1-002 for an edit
- **THEN** only the row of M1-002 is marked

### Requirement: Summary above the book

The summary SHALL give, in words and numbers, the emergencies that are open, the messages without a confirmed takeover or receipt, and all messages. The summary SHALL also give, in words and numbers, the first and the last number of each code, and the gaps. The summary SHALL count the whole operation, not the filtered list. Deleted messages count only for the range and the gaps.

Tests: `tests/notfunk-form.test.mjs` ("summary: …").

#### Scenario: One emergency open

- **WHEN** an operation has W1-001 to W1-003, all without a takeover, and one is a Notfall
- **THEN** the summary says "1 Notfall offen" ("emergency open"), "3 noch nicht bestätigt" ("not confirmed yet") and "3 Meldungen · W1-001 bis W1-003, lückenlos"

### Requirement: The book on small and wide screens

Up to 640 px the book SHALL show each message as a card with all its values and buttons. From 1200 px the table SHALL fit the page, and its column names SHALL stay in view below the page header. Between them the table scrolls sideways. A screen reader SHALL find a table in each case. (SC 1.4.10, 1.3.1.)

Tests: `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: each message …", "Notfunk on a wide screen: …").

#### Scenario: Phone

- **WHEN** the operator opens an operation on a phone
- **THEN** each message is a card with number and status in the first line and the subject below

### Requirement: Map of the list

"Karte" ("map") SHALL show the messages of the current list on the offline map of Vienna, and SHALL follow the filter and the search. A stored place is used as it is. A place that is only text is shown only if it has a sure match now. Messages without a place on the map SHALL be named or counted below it.

Tests: `tests/notfunk-map.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("map: …", "Ort: an unresolved place …").

#### Scenario: Text that has no match

- **WHEN** T1-001 has the place `Hinterhof beim Zirkuszelt` and the operator opens the map
- **THEN** the page says "1 Meldung mit nicht zugeordnetem Ort: T1-001" ("1 message with a place without a match")

### Requirement: Pins of the map

One pin SHALL stand for each place, with the number of messages if there are more than one. The pin SHALL have the colour of the highest priority among them. Its card SHALL name the messages and link to them. More than four messages are counted. The own station SHALL be a star, if its location has a match.

Tests: `tests/notfunk-map.test.mjs` ("messages at one place share a pin, …"); `tests/e2e/notfunk.spec.mjs` ("map: …", "message detail: …", "named places: …").

#### Scenario: Two messages at one place

- **WHEN** a Routine and a Notfall message have the same place
- **THEN** the map has one pin with "2" in the colour of Notfall

### Requirement: Geschäftsbuch as CSV

"Geschäftsbuch (CSV)" SHALL download one row for each message of the whole operation, the oldest first, without deleted messages and without regard to the filter. The file SHALL be UTF-8 with a BOM, with `;` between the cells. A new column SHALL be added only at the end. (E-31; issues #31, #186.)

Tests: `tests/notfunk-model.test.mjs` ("Geschäftsbuch CSV", "Geschäftsbuch CSV: …"); `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV").

#### Scenario: Columns

- **WHEN** the operator downloads the CSV
- **THEN** it has these columns in this order:

| Nr. | Column | Content |
| --- | --- | --- |
| 1 | Notfunk-Nr. | number |
| 2 | Referenz Meldesammelstelle | its reference |
| 3–5 | Datum, Uhrzeit, Zeitstempel (ISO 8601) | date, time with offset, both together |
| 6 | Ein/Aus | Eingang or Ausgang |
| 7 | eingegangen von / weitergeleitet an | the other party |
| 8–9 | Betreff, Inhalt | subject, whole text |
| 10–12 | Art, Dringlichkeit, Übermittlung | type, priority, channel |
| 13–14 | Funkstelle, Frequenz/Relais | station; frequency and relay, also for a message that did not come by radio |
| 15–17 | Absender, Adressat, Verteiler | sender, addressee, distribution |
| 18–19 | Rücklesen bestätigt, Status | `ja` or empty; status in the words of the direction |
| 20–22 | Übergeben / übertragen an, Übergeben / übertragen um, Übernommen / Empfang bestätigt durch | to whom, when; by whom and when |
| 23–24 | Bezug, Ort | kind and number; place or its text |
| 25–27 | Aufgenommen von, Stationsrufzeichen, Erfasst | operator, station callsign, time of the save |
| 28–29 | Anmerkungen, Übung | remarks; `ja` or `nein` for the operation |

#### Scenario: Times in the CSV

- **WHEN** a message has the stored time `2026-10-05T12:07:00Z`
- **THEN** Datum is `2026-10-05`, Uhrzeit is `14:07:00+02:00`, and Zeitstempel is `2026-10-05T14:07:00+02:00`

### Requirement: The CSV is safe in a spreadsheet

A cell that a spreadsheet would read as a formula SHALL get a leading `'`. The page SHALL say how many cells got one. The JSON backup SHALL NOT change. (Issue #12; the rule for cells: [csv-export](../csv-export/spec.md).)

Tests: `tests/csv-export.test.mjs` ("Geschäftsbuch CSV: …"). The text on the page: no test.

#### Scenario: Subject that starts with "="

- **WHEN** one message has the subject `=1+1`
- **THEN** the cell is `'=1+1`, and the status line says "1 Wert mit vorangestelltem '" ("1 value with a leading '")

### Requirement: Weiterleiten in the row

The row of each incoming message with no handover and no takeover recorded SHALL have a button "Weiterleiten" ("forward") next to its next step. The card on a phone SHALL have it too. The button SHALL open the forwarding of the message in the form, with the focus on An (see notfunk-messages). It SHALL go when the handover is recorded. (Issue #201; SC 2.4.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line and the row: …"); `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: …").

#### Scenario: Forward from the row

- **WHEN** V1-003 is an Eingang that is not handed over, and the operator activates "Weiterleiten" in its row
- **THEN** the form is an Ausgang with "Weiterleitung von V1-003", and An has the focus
- **AND** a screen reader names the button "V1-003 weiterleiten"

#### Scenario: Handed over

- **WHEN** the forwarding of V1-001 is saved
- **THEN** the row of V1-001 has no "Weiterleiten" button

#### Scenario: Phone card

- **WHEN** the operator opens the book on a phone, and an Eingang is not handed over
- **THEN** its card shows "Weiterleiten", the next step and "PDF" inside the screen

### Requirement: Pass on after saving

After the save of a new incoming message with no handover recorded, the status line SHALL offer "Jetzt weiterleiten" ("forward now"), also with Alt+W (⌥W on a Mac) from any field. It SHALL open the forwarding of this message, with the focus on An. The offer SHALL go with the next message of the status line or when the operator leaves the Einsatz, and SHALL NOT move the focus. (Issue #201; SC 2.1.4, 4.1.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Save, then Alt+W

- **WHEN** the operator saves the Eingang V1-001 and presses Alt+W in "Von"
- **THEN** the form is an Ausgang with "Weiterleitung von V1-001", and An has the focus

#### Scenario: No offer for an Ausgang

- **WHEN** the operator saves an Ausgang
- **THEN** the status line has no "Jetzt weiterleiten"

#### Scenario: Another Einsatz

- **WHEN** the operator saves an Eingang, goes to "Einsätze" and opens another Einsatz
- **THEN** the status line has no "Jetzt weiterleiten", and Alt+W does nothing

### Requirement: The offer follows the stored message

Before "Jetzt weiterleiten" opens the forwarding, it SHALL read the message again from the store, because another tab or window can forward it meanwhile. When a handover or a takeover is recorded, the offer SHALL go and open nothing. The status line SHALL then name what is recorded: a forwarding, a handover alone, or a takeover. A change loaded from another tab SHALL do the same. (Issue #327; SC 3.3.4, 4.1.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("two tabs: \"Jetzt weiterleiten\" …").

#### Scenario: Forwarded in another tab

- **WHEN** the operator saves the Eingang V1-001, another tab forwards V1-001 and this tab is not told
- **AND** the operator then activates "Jetzt weiterleiten" or presses Alt+W
- **THEN** no forwarding opens (the form stays an empty Eingang), the book has one forwarding of V1-001, and the status line says "V1-001 ist schon weitergeleitet." with no "Jetzt weiterleiten"

#### Scenario: The other tab tells

- **WHEN** another tab forwards V1-001 while the offer shows, and this tab is told of the change
- **THEN** the offer goes without a click, and the status line says "V1-001 ist schon weitergeleitet."

#### Scenario: Handed over in another tab

- **WHEN** another tab records the handover of V1-001 with its "übergeben" button while the offer shows
- **THEN** the offer goes, and the status line says "V1-001 ist schon übergeben."

### Requirement: A comment in the book

The book SHALL show an operator comment at its time as a band over the full row. The band SHALL have the word "Kommentar" ("comment") in text, the category, the whole text, and the operator if not the one of the header. Its time SHALL open it. The word and dashed lines SHALL mark the band, not colour alone. Deleted comments SHALL NOT be shown. Comments SHALL NOT be in the summary or on the map. (Issue #352; SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs`; `tests/notfunk-comments.test.mjs`.

#### Scenario: Band between two messages

- **WHEN** W1-001 has 14:07, the comment "Notstrom läuft" 14:30 and W1-002 15:00
- **THEN** the book shows W1-002, the band "Kommentar … Notstrom läuft", and W1-001, in this order, and the summary says "2 Meldungen"

### Requirement: Filter and search with comments

Comments SHALL be in the book with the filter "alle" ("all") only. The search SHALL find them in the text, the category, the operator and the word "Kommentar". (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …").

#### Scenario: Another filter

- **WHEN** the operator selects "offen" ("open")
- **THEN** the band is not in the book

#### Scenario: Search

- **WHEN** the operator types `notstrom`
- **THEN** the book shows the band and no message

### Requirement: Comments in the CSV

"Geschäftsbuch (CSV)" SHALL have operator comments only when the box "mit Operator-Kommentaren" next to the button is set. The box is off after each load. Then the file SHALL have a row for each comment that is not deleted: "Kommentar" in "Art", the category in "Betreff", the text in "Inhalt", the date and times, "Aufgenommen von", "Erfasst" and "Übung". The other cells SHALL be empty. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: CSV only …").

#### Scenario: Comments only on request

- **WHEN** the operation has the comment "Notstrom läuft" with the category "Technik", and the operator downloads the CSV first without the box and then with it
- **THEN** the first file has no comment row
- **AND** the second one has the row with "Technik", "Notstrom läuft" and "Kommentar" between the messages before and after it
