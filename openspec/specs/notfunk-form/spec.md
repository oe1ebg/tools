# notfunk-form Specification

## Purpose

This capability covers the form for a message ("Meldung") of the Notfunk-Meldebuch. It covers the fields of the form, its times, and how the operator fills it in with the keyboard while a station speaks. The fields follow the Austrian staff form "Meldeaufnahmeformular" (SKKM-Richtlinie 4.10.1, ÖBFV Info E-31).

**This format is provisional.** The Notfunkreferat Wien has not confirmed it. Fields, words and choices can change. The open questions are in `tools/notfunk/README.md`. This spec says what the form is today and does not decide that it is right.

Scope: Notfunk, also as the single file `notfunk-offline.html`. The page is only in German. This spec gives the English meaning of its words. What happens to a message after the save is in [notfunk-messages](../notfunk-messages/spec.md), its number in [notfunk-numbering](../notfunk-numbering/spec.md), the paper form in [notfunk-print](../notfunk-print/spec.md). The reasons for the design are in `design.md` of this capability.

Times: [date-time-format](../date-time-format/spec.md) says that message times are in UTC with their zone, and that short dates are completed. Notfunk shows and accepts Austrian local time and refuses short dates. This spec follows the tool. Which of the two is right is open.

## Requirements

### Requirement: The page says that it is a draft

The page SHALL show the banner "Entwurf." ("draft") on each load. The banner says that the format is not agreed with the Notfunkreferat Wien and the Krisenstab. It also says that fields can change, and that the tool is meant for exercises. "✕" SHALL hide the banner only until the next load of the page.

Tests: `tests/e2e/notfunk.spec.mjs` ("loads and shows the operations"). "✕": no test.

#### Scenario: Hide the banner

- **WHEN** the operator activates "✕" and later loads the page again
- **THEN** the banner is hidden until the load, and visible after it

### Requirement: Fields of a message (provisional)

The form SHALL have the fields in the table below. "Funkstelle", "Frequenz MHz" and "Relais" SHALL be visible only for the channel "Funk". "Stichzeit" SHALL be visible only for the type "Lagemeldung". (SKKM 4.10.1; E-31; ÖVSV Notfunk-Konzept § 6.7.)

Tests: `tests/notfunk-form.test.mjs` ("message -> form -> message round trip", "form -> message: …"); `tests/notfunk-model.test.mjs` ("newMessage: …").

#### Scenario: All fields

- **WHEN** the operator opens the form and "Weitere Felder" ("more fields")
- **THEN** the form has these fields:

| Field | Meaning | Values |
| --- | --- | --- |
| Richtung | direction | ↓ Eingang (incoming), ↑ Ausgang (outgoing) |
| Empfangen am / Gesendet am * | received on / sent on | date and time |
| Übermittlung | channel | Funk (radio), Telefon, mündlich (oral), Melder (runner), E-Mail, Fax, anders (other) |
| Funkstelle | radio station heard or sent to | callsign or text |
| Frequenz MHz, Relais | frequency, repeater | |
| Von (Absender) *, An (Adressat) * | sender, addressee | text, see "Sender and addressee" |
| Meldungsart | type | Meldung (message), Auftrag (order), Frage (question), Anforderung (request), Lagemeldung (situation report) |
| Dringlichkeit | priority | Routine, Dringend (urgent), Notfall (emergency) |
| Stichzeit | time that the situation report refers to | time of day |
| Betreff * | subject | one line |
| Ort | place of the event | place or text |
| Inhalt – wörtlich * | text, verbatim | several lines |
| Rücklesen | read back and confirmed as correct | box |
| Bezug | reference to a message | kind and number |
| Verteiler | distribution | list with `,` or `;` |
| Ursprungsstation, Ursprungsort, Aufgabezeit | station, place and time of origin | callsign, place, time of day |
| Anmerkungen / weitere Veranlassung | remarks, further action | one line |

\* necessary for a save

#### Scenario: Start of a new message

- **WHEN** the operator opens an operation without a draft
- **THEN** the form has Eingang, Funk, Meldung and Routine, the own post in "An", and the frequency and relay of the operation

### Requirement: Necessary fields block the save

A save SHALL be refused while the time, Von, An, Betreff or Inhalt is missing, or a time cannot be read. The error SHALL stand at the field and in the status line, and the first wrong field SHALL get the focus. The form SHALL keep the input. (SC 3.3.1, 3.3.3.)

Tests: `tests/notfunk-form.test.mjs` ("form errors at the fields: …"); `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …").

#### Scenario: Text is missing

- **WHEN** the operator saves a message without Inhalt
- **THEN** nothing is saved, "Inhalt fehlt" ("text is missing") stands at the field, and the Inhalt has the focus

#### Scenario: Date is wrong

- **WHEN** the date cannot be read and the time is correct
- **THEN** the error about the date stands below the two fields, and the time field has the focus

#### Scenario: Error corrected

- **WHEN** an error stands at "Betreff" and the operator types a subject
- **THEN** the error disappears while the operator types

### Requirement: Warnings ask once

A missing Funkstelle for the channel "Funk" SHALL be a warning at the field and in "Vor dem Speichern prüfen" ("check before saving"). The same SHALL apply to a time over 5 minutes in the future or over 60 minutes in the past. A second save without a change SHALL save. A change of the form SHALL close the question. An edit has no warning for the time.

Tests: `tests/notfunk-form.test.mjs` ("warnings ask, they do not block: …"); `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …").

#### Scenario: Unknown station

- **WHEN** the operator saves a message without a Funkstelle
- **THEN** the form shows "Funkstelle fehlt" ("radio station is missing"), and Shift+Enter or "Trotzdem speichern" ("save anyway") saves it

#### Scenario: Limits of the time

- **WHEN** the clock is 14:07:00
- **THEN** 14:12 and 13:07 give no warning, 14:13 gives "Zeit liegt in der Zukunft" ("time is in the future"), and 13:06 gives "Zeit liegt 61 min zurück (Nachtrag?)" ("… ago, late entry?")

### Requirement: The read-back is optional

The form SHALL offer the read-back as a box in the words of the direction, and SHALL NOT ask for it. A message without it can be saved without a warning.

Tests: `tests/notfunk-form.test.mjs` ("warnings ask, they do not block: …").

#### Scenario: Words of the direction

- **WHEN** the operator changes from Eingang to Ausgang
- **THEN** the box changes from "Rücklesen erfolgt und vom Absender als richtig bestätigt" ("read back and confirmed as correct by the sender") to "Von der Funkstelle rückgelesen und als richtig bestätigt" ("read back by the radio station …")

### Requirement: The Inhalt stays verbatim

The stored Inhalt SHALL be the typed text with its blanks and line breaks. Only blanks and line breaks at the start and the end are removed, and all line breaks are stored as LF. The tool SHALL NOT add, correct or shorten a text. (ÖVSV Notfunk-Konzept § 6.7.)

Tests: `tests/notfunk-model.test.mjs` ("newMessage: …"); `tests/notfunk-form.test.mjs` ("form -> message: verbatim text, …").

#### Scenario: Blanks inside the text

- **WHEN** the operator types ` Diesel  60 l`, a line break and `dringend `
- **THEN** the stored text is `Diesel  60 l`, a line break and `dringend`

### Requirement: Limit of the Inhalt

A new or changed Inhalt with more than 50,000 characters SHALL be refused with its length in the status line. A stored text that is longer, for example from a backup, SHALL NOT block an edit of other fields while the text itself is unchanged. (Issue #15.)

Tests: `tests/resource-limits.test.mjs` ("notfunk: the form refuses …", "notfunk: a restored long Inhalt …", "notfunk: an unnormalised stored long Inhalt …").

#### Scenario: Pasted file

- **WHEN** the operator pastes 60,000 characters and saves
- **THEN** the form says "Inhalt ist zu lang (höchstens 50000 Zeichen, jetzt 60000)" ("text is too long, at most …, now …"), and nothing is saved

### Requirement: Times are Austrian local time

The page SHALL show and accept all times in Austrian local time (`Europe/Vienna`), also on a device with another time zone, as `YYYY-MM-DD` and 24-hour `HH:MM`. A stored time SHALL be an instant in UTC. The form and the rows of the book show no zone. The column head of the book says "Ortszeit Wien" in its tooltip. (Issue #153; SC 3.3.2.)

Tests: `tests/notfunk-times.test.mjs`; `tests/notfunk-model.test.mjs` ("time formats: …"); `tests/e2e/notfunk.spec.mjs` ("time: …").

#### Scenario: Device in another zone

- **WHEN** the device is set to New York, and a message has the stored time `2026-10-05T12:07:00Z`
- **THEN** the page shows `2026-10-05 14:07`

### Requirement: Typed dates and times

A date SHALL be read as `YYYY-MM-DD` or `YYYYMMDD`, a time as `HH:MM`, `HHMM` or `HH.MM`, with one or two digits for the hour. When the operator leaves the field, the field SHALL show `YYYY-MM-DD` or `HH:MM`. Other text SHALL stay as typed and SHALL block the save with an example of the correct form.

Tests: `tests/notfunk-form.test.mjs` ("dates and times are typed in one fixed format: …"); `tests/e2e/notfunk.spec.mjs` ("draft restore keeps a Stichzeit typed as 1405").

#### Scenario: Short forms

- **WHEN** the operator types `20261008` as the date and `1405` or `14.05` as the time
- **THEN** the fields show `2026-10-08` and `14:05`

#### Scenario: Date without zeros

- **WHEN** the operator types `2026-9-1` and saves
- **THEN** nothing is saved, and the field says "Datum als JJJJ-MM-TT, zum Beispiel 2026-10-08" ("date as …, for example …")

#### Scenario: Parts left empty

- **WHEN** the operator saves with an empty date and the time 14:05
- **THEN** the date is today
- **AND** with both fields empty the time is the time of the save
- **AND** with a date but no time the save is refused with "Uhrzeit fehlt" ("time is missing")

### Requirement: The time runs until the message is begun

The date and the time of a new message SHALL show the current time. They SHALL run with the clock until the operator types in another field. Then both SHALL stay at that moment. A value typed or picked in one of the two fields SHALL stop both. The operator can correct them at any time.

Tests: `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …"); `tests/notfunk-form.test.mjs` ("time prefill: …").

#### Scenario: Long message over midnight

- **WHEN** the operator begins a message on 2026-10-07 at 23:58 and saves it at 00:03
- **THEN** the message has 2026-10-07 23:58

### Requirement: The repeated hour in October

A typed time between 02:00 and 02:59 on the day when summer time ends SHALL be accepted without a question. If the current time is in the repeated hour, the typed time SHALL be the occurrence nearest to the current time. Otherwise it SHALL be the first one (summer time). This rule is provisional. (Issue #153.)

Tests: `tests/notfunk-times.test.mjs` ("October: …"); `tests/notfunk-form.test.mjs` ("time: the hour that repeats …"); `tests/e2e/notfunk.spec.mjs` ("time: …").

#### Scenario: Message in the second run of the hour

- **WHEN** it is 02:10 winter time on 2026-10-25 and the operator types 02:05
- **THEN** the message has 02:05 winter time, with no question and no warning

#### Scenario: Late entry in the morning

- **WHEN** it is 08:00 on 2026-10-25 and the operator types 02:30
- **THEN** the message has 02:30 summer time

### Requirement: The hour that does not exist in March

A typed time between 02:00 and 02:59 on the day when summer time starts SHALL be refused. The refusal SHALL have a text that says why and which times are possible. (SC 3.3.3; issue #153.)

Tests: `tests/notfunk-times.test.mjs` ("March: …"); `tests/e2e/notfunk.spec.mjs` ("time: …").

#### Scenario: 02:30 on the day of the change

- **WHEN** the operator types 2026-03-29 and 02:30 and saves
- **THEN** nothing is saved
- **AND** the field says that this time does not exist, and that the clock goes from 02:00 to 03:00
- **AND** the field asks for 03:00 or later, or 01:59 or earlier

### Requirement: Times of day without a date

"Stichzeit" and "Aufgabezeit" SHALL be times of day. Each SHALL mean the last such time that is at most 5 minutes after the time of the message. Thus a time after midnight can be on the day before.

Tests: `tests/notfunk-form.test.mjs` ("time of day …"); `tests/notfunk-times.test.mjs` ("Stichzeit/Aufgabezeit around the changes of time and midnight …").

#### Scenario: Situation report after midnight

- **WHEN** the message has 2026-10-08 00:10 and the operator types the Stichzeit 23:50
- **THEN** the Stichzeit is 2026-10-07 23:50

### Requirement: An edit keeps the stored times

An edit SHALL keep the stored time of the message, with its seconds, while the fields still show the same date and minute. Stichzeit and Aufgabezeit SHALL be kept in the same way, but only while the time of the message is unchanged. After a change of the message time they SHALL be read again for the new time.

Tests: `tests/notfunk-form.test.mjs` ("edit keeps the stored time to the second …"); `tests/notfunk-times.test.mjs` ("a moved message does not keep …").

#### Scenario: Only the subject changes

- **WHEN** a message was stored at 14:07:30 and the operator changes only its subject
- **THEN** its stored time is still 14:07:30

### Requirement: Calendar and time grid

A click in a date or time field or on its button SHALL open a calendar (week from Monday) or a time grid. It has hours 00–23 and minutes in steps of 5. They SHALL write `YYYY-MM-DD` and `HH:MM` in each browser and SHALL offer "Heute" ("today") and "Jetzt" ("now"). ↓ goes into an open one, Esc closes it. The buttons are no Tab stops. The keyboard way is to type.

Tests: `tests/e2e/notfunk.spec.mjs` ("pickers: …"); `tests/notfunk-form.test.mjs` ("date picker: …"). ↓ and the arrow keys: no test.

#### Scenario: Pick a day

- **WHEN** the operator opens the calendar and picks 30 September 2026
- **THEN** the field has `2026-09-30`, the calendar is closed, and the time field has the focus

### Requirement: Sender and addressee

"Von" and "An" SHALL be free text without suggestions. A text that is only a callsign SHALL be stored as a callsign. `name / CALLSIGN` SHALL be stored as a name and a callsign. All other text SHALL be stored as a name.

Tests: `tests/notfunk-form.test.mjs` ("parties: …").

#### Scenario: Three ways

- **WHEN** the operator types `Stab S4 / oe1abc`, `oe1abc` or `Lichtinsel 12`
- **THEN** the message has the name `Stab S4` with the callsign `OE1ABC`, only the callsign `OE1ABC`, or only the name `Lichtinsel 12`

### Requirement: The own post changes its side

The own post ("Für Stelle") SHALL be the addressee of a new incoming message. When the operator changes the direction, the own post SHALL move to the other side if two conditions are true. The own post is still where the default put it, and the other side is empty. Otherwise Von and An SHALL stay.

Tests: `tests/notfunk-form.test.mjs` ("empty form: …", "direction switch …").

#### Scenario: Change to outgoing

- **WHEN** the form has "Stab" in An and nothing in Von, and the operator selects Ausgang
- **THEN** Von has "Stab" and An is empty

#### Scenario: Sender typed already

- **WHEN** Von has `Lichtinsel 3`, and the operator selects Ausgang
- **THEN** Von has `Lichtinsel 3` and An has "Stab" as before

### Requirement: Suggestions for the radio station

"Funkstelle" and "Ursprungsstation" SHALL offer the stations heard in this operation first, then the callsign lists. Enter SHALL take a suggestion only if it completes the typed callsign. When the field has exactly the own post, the lists SHALL NOT offer anything. A text that no list has is accepted. (Issue #81; [callsign-store](../callsign-store/spec.md).)

Tests: `tests/e2e/notfunk.spec.mjs` ("callsign lists: completion names the list; …", "callsign lists: no guesses …").

#### Scenario: Own list

- **WHEN** an own list "meine" has OE0QXB, and the operator types `OE0QX`
- **THEN** the suggestions have OE0QXB with the text "aus „meine“" ("from …")

#### Scenario: Relay from the list

- **WHEN** the operator picks a relay in "Relais", which offers the ÖVSV list
- **THEN** "Frequenz MHz" gets the frequency of this relay

### Requirement: Reference to another message

"Bezug" SHALL offer the messages of this operation, the newest first, at most 50, without deleted ones and without the message that is edited. Typed text filters like the search of the book. The message with the typed number is first. A number of this operation links the message. Other text SHALL stay as text. (Issue #184; SC 4.1.2.)

Tests: `tests/notfunk-form.test.mjs` ("Bezug: …", "Bezug list: …"); `tests/e2e/notfunk.spec.mjs` ("Bezug: search by number …").

#### Scenario: Kinds of reference

- **WHEN** the operator opens the list of kinds
- **THEN** it has "Antwort auf" ("answer to"), "Korrektur zu" ("correction of"), "Ergänzung zu" ("addition to") and "Weiterleitung von" ("forwarding of")

#### Scenario: Number typed short

- **WHEN** the operator types `3` or `w1-3` and the operation has W1-003
- **THEN** W1-003 is first in the list

#### Scenario: Edit of a reply to a deleted message

- **WHEN** W1-002 is a reply to W1-001, W1-001 is deleted, and the operator saves an edit of the subject of W1-002
- **THEN** W1-002 keeps the text "Antwort auf W1-001", but its link to W1-001 is gone, also if W1-001 is restored later

#### Scenario: Number of another station

- **WHEN** the operator types `K2-010`, which is not in this operation
- **THEN** the form says "nicht in diesem Einsatz – wird als Text gespeichert" ("not in this operation, saved as text"), and the message keeps `K2-010`

### Requirement: The place is a match or the text

"Ort" SHALL be looked up in the offline places and in the own place lists. With a match the message SHALL keep the place with its position and the typed text. Without a match it SHALL keep the text, and the field says so. The lookup SHALL NOT change the Inhalt. (Issue #181; [named-places](../named-places/spec.md).)

Tests: `tests/notfunk-form.test.mjs` ("Ort: …"); `tests/e2e/notfunk.spec.mjs` ("Ort: an unresolved place …", "named places: …").

#### Scenario: Place of origin

- **WHEN** the operator types in "Ursprungsort"
- **THEN** the field offers the same places as "Ort", and keeps a text without a match

#### Scenario: Unknown place

- **WHEN** the operator types `Hinterhof beim Zirkuszelt` and saves
- **THEN** the field says "nicht zugeordnet – wird als Text gespeichert" ("no match, saved as text"), and the message shows the text with "(nicht zugeordnet)"

### Requirement: One way to write a frequency

A frequency SHALL be accepted with a comma or a point and with "MHz". It SHALL be shown with a comma and at least three digits after it. A text that is no number SHALL stay as typed.

Tests: `tests/notfunk-form.test.mjs` ("frequency: …").

#### Scenario: Short frequency

- **WHEN** the operator types `145.5` or `145,5 MHz`
- **THEN** the message shows `145,500`

### Requirement: The form works with the keyboard

Each action of the form SHALL have the key in the table below. Digits choose an option only in a group of options, and "?" opens the help only outside text fields. (SC 2.1.1, 2.1.4.)

Tests: `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …", "help: F1 opens it, …", "forward from the status line and the row: …"). Digits: no test.

#### Scenario: Keys

- **WHEN** the focus is in the form
- **THEN** the keys do this:

| Key | Effect |
| --- | --- |
| Tab, Enter | next field, but Enter in the Inhalt is a new line |
| 1–9 | in Richtung, Übermittlung, Dringlichkeit: choose the option with this number |
| ↓, Enter | in a field with suggestions: go into the list, take a suggestion |
| Shift+Enter, Ctrl+Enter, ⌘+Enter | save from each field, and with a warning on screen: save anyway |
| Esc | see "Esc closes one thing at a time" |
| Alt+W (⌥W on a Mac) | after the save of an Eingang, while the status line offers it: "Jetzt weiterleiten" ("forward now") |
| F1 | open the help, also from a text field |
| ? | open the help, outside text fields |

#### Scenario: Help closed

- **WHEN** the operator opens the help with F1 from "An" and closes it with Esc
- **THEN** "An" has the focus, and the input is unchanged

### Requirement: Esc closes one thing at a time

Esc SHALL act in this order:

1. Close an open list, calendar or time grid.
2. Close the question about warnings.
3. Ask "Eingabe verwerfen?" ("discard the input?").

Esc on that question SHALL keep the input and return the focus to the field. In an empty form for a new message Esc SHALL do nothing. (SC 3.3.4.)

Tests: `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …", "Bezug: search by number …"). Esc on the question about warnings: no test.

#### Scenario: Esc twice

- **WHEN** the operator presses Esc in a filled form with no list open, and then Esc again
- **THEN** the question appears and closes, the input is unchanged, and the same field has the focus

#### Scenario: Outgoing form with only the own post

- **WHEN** the form for a new Ausgang has only the own post in "Von", as after the save of an Ausgang
- **AND** the operator presses Esc
- **THEN** the question appears, because only an own post in "An" counts as empty

### Requirement: Discarded input can come back

"Verwerfen" ("discard") in the question SHALL clear the form or end the edit. Then "Rückgängig" ("undo") in the status line SHALL bring the input back, and an edit with it. (SC 3.3.4.)

Tests: `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …"). With an edit: no test.

#### Scenario: Undo

- **WHEN** the operator discards a form with the subject `halb` and activates "Rückgängig"
- **THEN** the subject is `halb` again

### Requirement: The next message keeps the way

After a save or a discard the form SHALL keep the direction, the channel, the frequency and the relay for the next message. After an edit the frequency and the relay SHALL be those of the operation. All other fields SHALL go back to their defaults. After a save, "Von" SHALL have the focus. (SC 3.3.7; issue #282.)

Tests: `tests/e2e/notfunk.spec.mjs` ("two tabs: typed text …", "after an edit, …"). The others: no test.

#### Scenario: Two messages by telephone

- **WHEN** the operator saves an outgoing message with the channel Telefon
- **THEN** the form has Ausgang and Telefon, and the subject and the text are empty

#### Scenario: Next message after an edit

- **WHEN** the operation has the frequency `438,950`, and the operator edits W1-001, which has `145,500`, and saves or discards the edit
- **THEN** the form for the next message has `438,950`, and W1-001 still has `145.500`

### Requirement: After a forwarding, the receiving side

After the save of a forwarding, the form for the next message SHALL be an Eingang. This Eingang SHALL have the channel, the frequency and the relay of the forwarded Eingang, and the own post in "An". A Verbindungsstation then takes the next message without a switch. (Issue #201; SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Back to Eingang

- **WHEN** the operator forwards the Eingang V1-001, heard on `145,500`, to the Leitstelle on `438,950` and saves
- **THEN** the form for the next message is an Eingang on `145,500`, with the own post in "An"

### Requirement: The form fits a small screen

The form, the filters of the book and the view of one message SHALL fit a width of 320 CSS px without sideways scrolling. On a phone the row with "Speichern" ("save") SHALL stay above an open list of suggestions. (SC 1.4.10, 2.4.11.)

Tests: `tests/e2e/notfunk.spec.mjs` ("320 px: …"); `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: Save stays …").

#### Scenario: Narrow phone

- **WHEN** the page is 320 px wide and all fields of the form are open
- **THEN** the page does not scroll sideways

### Requirement: The form changes to a comment

"!" as the first character in "Von" ("from") or "Funkstelle" ("radio station") of a new message SHALL change the form to an operator comment. The form SHALL keep the text after the "!" as the comment text. The switch "Meldung | Kommentar" above the form SHALL do the same and show which one is on. The focus SHALL go to the comment text. After a save the form SHALL be a message again. (Issue #352; SC 4.1.2.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …", "comment: on an Ausgang …").

#### Scenario: "!" in Von

- **WHEN** the form is empty and the operator types `!Notstrom läuft` in "Von"
- **THEN** the form is "Neuer Kommentar" ("new comment") with the text "Notstrom läuft", and the focus is in the text

#### Scenario: "!" in Funkstelle

- **WHEN** the form is empty and the operator types `!` in "Funkstelle"
- **THEN** the form is a comment with an empty text

#### Scenario: Ausgang with the own post

- **WHEN** the form is a new Ausgang with only the own post "Stab" in "Von"
- **AND** the operator activates "Kommentar", types `!x` in "Funkstelle", or types `!` over "Stab"
- **THEN** the form is a comment each time, and "Stab" is not in the comment text

### Requirement: A comment keeps the choices for the next message

The choices made for the message before the comment (direction, transmission, type, priority, read-back, kind of reference) and the own post SHALL stay for the next message. They SHALL stay after the comment is saved and after a change back. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: the priority and the other choices …").

#### Scenario: Priority chosen before a comment

- **WHEN** the operator selects "Notfall" ("emergency"), types `!Strom` in "Von" and saves the comment, or goes back without a save
- **THEN** the form is a message with "Notfall" selected
- **AND** after the next message is saved, the priority is "Routine"

### Requirement: The fields of a comment form

A comment form SHALL show the time, the comment text and the categories, and SHALL hide the fields of a message. Its border SHALL be dashed. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …").

#### Scenario: Comment form

- **WHEN** the form is a comment
- **THEN** "Von", "An", "Betreff" and "Inhalt" are not shown, and "Zeit", "Kommentar" and "Kategorie" are shown

### Requirement: A change of the form never hides input

A change between message and comment SHALL be refused while the form has input of the other kind. The refusal SHALL say why next to the field where "!" was typed, or next to the switch. The page SHALL bring the refusal into view, and the focus SHALL stay. A refused "!" SHALL be removed and the text after it SHALL stay. (Issue #352; SC 3.3.1, 4.1.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …").

#### Scenario: A subject is typed

- **WHEN** the subject is "Diesel" and the operator types `!` in "Von"
- **THEN** the form stays a message, "Von" is empty, and the subject is "Diesel"
- **AND** the refusal is under "Von" and in view, and the focus is in "Von"

#### Scenario: Funkstelle with its list of stations

- **WHEN** a station was used before, the subject is "Diesel", and the operator types `!` in "Funkstelle"
- **THEN** the list of stations used before closes, and the refusal under "Funkstelle" is not covered

#### Scenario: Field at the edge of the screen

- **WHEN** the subject is "Diesel"
- **AND** the field is just above the save row that stays at the bottom of a phone screen, or partly under the page header
- **AND** the operator types `!` in the field
- **THEN** the page scrolls until the save row and the page header do not cover the refusal, and the focus stays in the field

#### Scenario: Texts of the refusal

- **WHEN** a change is refused
- **THEN** the text is one of these:

| Case | German | English |
| --- | --- | --- |
| message input, "!" or "Kommentar" | "Für einen Kommentar erst diese Meldung speichern oder verwerfen (Esc)." | "For a comment, first save or discard this message (Esc)." |
| comment input, "Meldung" | "Erst den Kommentar speichern oder verwerfen (Esc)." | "First save or discard the comment (Esc)." |

### Requirement: Back from an empty comment

Backspace in the empty comment text with no category SHALL change the form back to a message with the focus in "Von". Esc in an empty comment SHALL do the same. Esc SHALL NOT ask then, also when the message has a direction, a priority or an own post. A comment with input SHALL be discarded as a message is: Esc asks first. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …", "comment: Esc in an empty comment …").

#### Scenario: Backspace back

- **WHEN** the operator typed `!` in "Funkstelle" and then presses Backspace
- **THEN** the form is a message again, and the focus is in "Von"

#### Scenario: Esc back on an Ausgang

- **WHEN** the form is a new Ausgang with the own post "Stab" in "Von", and the operator activates "Kommentar" and presses Esc
- **THEN** the form is a message again without a question, still an Ausgang with "Stab" in "Von"

### Requirement: Category of a comment

A comment SHALL have one of these categories or none: "Frequenzwechsel", "Schichtwechsel / Übergabe", "Unterbrechung", "Technik", "Sonstiges", the same as in Confirm. In the category group the digits 1 to 5 SHALL select a category, and Backspace or Delete SHALL clear it. (Issue #352; SC 2.1.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von and Funkstelle, …").

#### Scenario: Category by its digit

- **WHEN** the focus is in the category group and the operator presses `4`
- **THEN** "Technik" is selected

### Requirement: A comment needs a text or a category

A comment without a text and without a category SHALL NOT be saved. The form SHALL then say "Kommentartext oder Kategorie fehlt" ("comment text or category is missing") at the comment text. A time that cannot be read SHALL be refused as for a message. The text SHALL be kept verbatim, as the Inhalt of a message, with the same length limit. (Issue #352; SC 3.3.1.)

Tests: `tests/notfunk-comments.test.mjs` ("a comment: …", "the comment form: …").

#### Scenario: Only a category

- **WHEN** the operator selects "Unterbrechung" and types no text
- **THEN** the comment is saved
