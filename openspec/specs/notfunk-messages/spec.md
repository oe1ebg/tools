# notfunk-messages Specification

## Purpose

This capability covers what happens to a message in the Notfunk-Meldebuch from the save to the confirmation. It covers status, reply, forwarding, edit, delete, and what the tool does when two tabs or an old draft disagree. The log must be complete (ÖVSV Notfunk-Konzept § 6.7), so no version is lost and the page never says that something is stored when it is not.

Scope: Notfunk, also as the single file `notfunk-offline.html`. The form is in [notfunk-form](../notfunk-form/spec.md), the number in [notfunk-numbering](../notfunk-numbering/spec.md), the list of messages in [notfunk-book](../notfunk-book/spec.md). The rules for the storage are in [local-storage-recovery](../local-storage-recovery/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: "Gespeichert" means stored

The page SHALL say "gespeichert" ("saved") only after the storage has the message. If the save fails, the page SHALL say "SPEICHERN FEHLGESCHLAGEN" ("save failed") and the form SHALL keep the input. A problem after the save SHALL be a warning that says that the message is saved. (SC 4.1.3; issue #11.)

Tests: `tests/e2e/notfunk.spec.mjs` ("save: a failing station write …"). The failed save: no test.

#### Scenario: Problem after the save

- **WHEN** F1-001 is stored, but the tool cannot store its radio station for the suggestions
- **THEN** the page says "F1-001 ist gespeichert." ("is saved") with a warning, the form is empty, and the book has the message once

### Requirement: Status in the words of the direction

A message SHALL have the status of the last step of the order below that is recorded, in the words of its direction. No step means that an order in the text was carried out. The page SHALL say so for an incoming message. (Issue #31.)

Tests: `tests/notfunk-model.test.mjs` ("status steps keep who and when; …"); `tests/notfunk-form.test.mjs` ("next step and status steps").

#### Scenario: Steps and words

- **WHEN** the steps of a message are recorded
- **THEN** its status is:

| Step | Eingang (incoming) | Ausgang (outgoing) |
| --- | --- | --- |
| saved | erfasst (recorded) | zur Übertragung (to be sent) |
| handed over / sent | übergeben (handed over) | übertragen (sent) |
| taken over / receipt confirmed | übernommen (taken over) | Empfang bestätigt (receipt confirmed) |
| answered | beantwortet | beantwortet |

### Requirement: A step is recorded once and stays

Each step SHALL be recorded once and SHALL NOT be removed. After the takeover or the confirmed receipt the handover SHALL NOT be recorded any more. "Beantwortet" is a separate fact: it can come before the handover, and the handover can still be recorded after it.

Tests: `tests/notfunk-model.test.mjs` ("status: each step once, …").

#### Scenario: Answer before the handover

- **WHEN** a message is "beantwortet" and was not handed over
- **THEN** the book still offers "übergeben", and the status stays "beantwortet" after it

### Requirement: The page offers the next step only

The page SHALL offer only the next step that is not recorded: first "übergeben" / "übertragen", then "Übernahme bestätigt" ("takeover confirmed") / "Empfang bestätigt". A step SHALL keep who recorded it, when it happened, and when it was recorded. A deleted message SHALL offer no step.

Tests: `tests/e2e/notfunk.spec.mjs` ("handover: steps with who and when, …", "book step dialog: …"); `tests/notfunk-form.test.mjs` ("next step and status steps").

#### Scenario: Data of a step

- **WHEN** the operator opens a step
- **THEN** the page asks for:

| Step | Asks for | Start value |
| --- | --- | --- |
| übergeben | Übergeben an (to whom), time | the last one that an incoming message was handed to |
| übernommen | Übernommen durch (by whom), time, Referenz der Meldesammelstelle (optional) | the stored reference |
| übertragen | Übertragen an (to which station), time, read-back | the Funkstelle |
| Empfang bestätigt | Empfang bestätigt durch (by whom), time | the Funkstelle |

### Requirement: Time and names of a step

The time of a step SHALL run with the clock until the operator types one. An empty time means now. A typed time SHALL be the last such time that is at most 5 minutes after now, so it can be on the day before. The name fields SHALL suggest names used in this operation. Enter SHALL record the step as typed. (SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("book step dialog: …"); `tests/notfunk-form.test.mjs` ("time of day …").

#### Scenario: Handover entered after midnight

- **WHEN** it is 00:20 and the operator types 23:50 as the time of the handover
- **THEN** the step has 23:50 of the day before

### Requirement: Failed attempts are logged

For an outgoing message without a confirmed receipt the page SHALL offer "Fehlversuch / Rückfrage eintragen" ("record a failed attempt or a query"), with a text and a time. The attempt SHALL be shown in the steps of the message. The status SHALL NOT change.

Tests: `tests/notfunk-model.test.mjs` ("failed attempts are logged, …").

#### Scenario: No answer

- **WHEN** the operator records the attempt `keine Antwort` for a message "zur Übertragung"
- **THEN** the message shows the attempt with its time and operator, and is still "zur Übertragung"

### Requirement: A reply marks its message

"Antwort erfassen" ("enter a reply") SHALL fill the form with the other direction, Von and An swapped, the same way and "Antwort auf" ("answer to"). The save of a new message with this reference SHALL mark the other one "beantwortet": both are stored or none.

Tests: `tests/notfunk-form.test.mjs` ("reply: …"); `tests/notfunk-integrity.test.mjs` ("a reply and the "answered" status …"); `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, …").

#### Scenario: Reply to an incoming message

- **WHEN** the operator opens W1-001 from `Lichtinsel 3`, activates "Antwort erfassen", types the text and saves
- **THEN** the reply is an Ausgang to `Lichtinsel 3`, and W1-001 is "beantwortet" with the number of the reply

#### Scenario: Other references

- **WHEN** the operator saves a message with "Korrektur zu W1-001" or "Ergänzung zu W1-001"
- **THEN** the status of W1-001 does not change

### Requirement: An incoming message can be forwarded

"Weiterleiten" ("forward") SHALL be offered for incoming messages only, in their view, book row and the status line. It SHALL fill the form with a new Ausgang that has the same Von, Betreff, verbatim Inhalt, type, priority, Ort and Verteiler, and the reference "Weiterleitung von". An SHALL be the old addressee, unless that was the own post. (Issues #185, #201.)

Tests: `tests/notfunk-form.test.mjs` ("forward: …"); `tests/e2e/notfunk.spec.mjs` ("forward: …", "forward from the status line …").

#### Scenario: Origin of a forwarded message

- **WHEN** the operator forwards a message without an origin, heard from OE1ABC at 14:07
- **THEN** the form has Ursprungsstation `OE1ABC` and Aufgabezeit `14:07`
- **AND** a message with an origin keeps it

### Requirement: Forwarding records the handover

The save of a forwarded message SHALL record the step "übergeben" of the incoming message in the same transaction. The step SHALL have the new addressee, the time, the new number and the way. If a handover is recorded already, it SHALL stay as it is. (Issue #185.)

Tests: `tests/notfunk-model.test.mjs` ("forwarding: …"); `tests/notfunk-integrity.test.mjs` ("a forwarding and the handover …"); `tests/e2e/notfunk.spec.mjs` ("forward: …").

#### Scenario: Forward with a runner

- **WHEN** the operator forwards V1-001 to `Meldesammelstelle` with the channel Melder, and the new message is V1-002
- **THEN** V1-001 is "übergeben" an `Meldesammelstelle` with the note "weitergeleitet als V1-002 · Melder" ("forwarded as …")

### Requirement: The reference of the Meldesammelstelle is separate

The number that the Meldesammelstelle (the registry of the staff) gives to a message SHALL be a field of its own, "Referenz der Meldesammelstelle". It SHALL NOT change the number of the message, and the tool SHALL NOT call it "Nr." or "GZ". A change SHALL keep the old version as a Fassung. (E-31.)

Tests: `tests/notfunk-model.test.mjs` ("the staff reference is kept apart …"); `tests/e2e/notfunk.spec.mjs` ("handover: steps with who and when, …").

#### Scenario: Reference reported back

- **WHEN** the operator enters `GZ 0412` for U1-001
- **THEN** the message is still U1-001, and the book shows `GZ 0412` below the number

### Requirement: An edit keeps the version before it

Each saved edit of a message SHALL keep the whole version that it replaces as a "Fassung" ("version") with time and operator. The number SHALL stay. The view of the message SHALL list the Fassungen. (Issue #31.)

Tests: `tests/notfunk-model.test.mjs` ("edit keeps the number …"); `tests/notfunk-integrity.test.mjs` ("an edit stores the record it actually replaced …"); `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, …").

#### Scenario: Corrected subject

- **WHEN** the operator changes the subject of W1-003 from `Diesel` to `Diesel 60 Liter`
- **THEN** W1-003 has the new subject, and "Fassungen" shows the old one with "geändert; vorher:" ("changed; before:")

#### Scenario: What the list shows

- **WHEN** the operator corrects "Von" or the time of a message
- **THEN** the list has a new entry with the subject, the text and the reference of the old version
- **AND** the old "Von" or time is stored, but only a backup shows it

#### Scenario: Nothing changed

- **WHEN** the operator opens an edit and saves it without a change
- **THEN** the list has a new entry too

### Requirement: Steps and attempts make no version

A step, an attempt, a delete and a restore of a message SHALL NOT make a Fassung. Each of them is recorded in the message itself. A read-back that is recorded with the step "übertragen" SHALL also set the mark for the read-back of the message.

Tests: `tests/notfunk-integrity.test.mjs` ("status, attempt, delete and restore are all compare-and-set"); `tests/notfunk-model.test.mjs` ("status steps keep who and when; …").

#### Scenario: Sent with a read-back

- **WHEN** the operator records "übertragen" for a message with the box for the read-back set
- **THEN** the message shows the read-back as confirmed, and "Fassungen" has no new entry

### Requirement: A deleted message stays

"Löschen" ("delete") SHALL ask first. The message SHALL move to "Gelöschte Meldungen" ("deleted messages") below the book, with its number, time and operator of the delete. "Wiederherstellen" ("restore") SHALL bring it back as it was. The number stays taken. (SC 3.3.4; issue #31.)

Tests: `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV"); `tests/notfunk-integrity.test.mjs` ("status, attempt, delete and restore …"). The list: no test.

#### Scenario: Delete and restore

- **WHEN** the operator deletes W1-002 and then restores it
- **THEN** W1-002 is out of the book after the delete, and in the book with the same status after the restore

### Requirement: A change of another tab is not overwritten

If a message changed after this tab read it, an edit, step, attempt, delete or restore SHALL write nothing. The page SHALL say "NICHT GESPEICHERT" ("not saved"), load the current version and keep the input of the form. A second save of an edit SHALL write only the fields that the operator changed.

Tests: `tests/notfunk-integrity.test.mjs` ("two tabs: a stale edit …", "after a conflict only the fields …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: a stale edit is refused, …").

#### Scenario: Handover in one tab, edit in the other

- **WHEN** tab A edits the subject of T1-001, tab B records its handover, and tab A saves
- **THEN** tab A says "NICHT GESPEICHERT" and keeps the subject in the form
- **AND** the next save stores the subject, and the handover stays

#### Scenario: Other tabs

- **WHEN** tab B stores a change in an operation that is also open in tab A
- **THEN** the book in tab A shows the change without a reload, if the browser has BroadcastChannel

### Requirement: The input is kept as a draft

The page SHALL store the form as a draft 0.6 s after the last change and when the page is hidden or left. The page says "✓ Entwurf gesichert" ("draft saved") with the time. After a reload the form SHALL have the draft again, also an edit. A draft is no message: it has no number and is not in the book, the exports or the backup. A save SHALL remove it.

Tests: `tests/e2e/notfunk.spec.mjs` ("save while the draft debounce is pending: …", "draft restore keeps …", "edit draft restore: …").

#### Scenario: Only the own post

- **WHEN** an operator saves an Ausgang, and the form for the next one has only the own post in "Von"
- **THEN** the page stores this form as a draft too

#### Scenario: Reload with a message half typed

- **WHEN** the page says "✓ Entwurf gesichert 14:07" and the operator reloads it
- **THEN** the form has the typed text

#### Scenario: Draft cannot be stored

- **WHEN** the storage refuses the draft
- **THEN** the form says "Entwurf nicht gesichert!" ("draft not saved") and keeps the input

### Requirement: Two drafts of one operation

If another tab stored another draft for the same operation, the page SHALL overwrite nothing and SHALL say "ENTWURF NICHT GESICHERT" ("draft not saved"). It SHALL offer to keep the own input, which replaces the other draft, or to load the other draft, which replaces the own input. The same input is no other draft.

Tests: `tests/notfunk-integrity.test.mjs` ("drafts: …"); `tests/e2e/notfunk.spec.mjs` ("two tabs: a second draft …", "two tabs: defaults …"); `offline-update.spec.mjs` ("notfunk: …").

#### Scenario: Load the other draft

- **WHEN** tab A has the draft `Tab A`, the operator types `Tab B` in tab B, and then chooses "Den anderen Entwurf laden" ("load the other draft")
- **THEN** tab B shows `Tab A`, and the stored draft is unchanged

#### Scenario: Both tabs have the same draft

- **WHEN** two tabs show the same draft, and the frequency of the operation changes, so that both store it again
- **THEN** no tab says "ENTWURF NICHT GESICHERT", and the operator can type on in one of them

### Requirement: An old edit draft is checked first

A draft of an edit from an old version of the tool does not say which version of the message it changes. If it differs from the stored message, the page SHALL say "ENTWURF PRÜFEN" ("check the draft") and name the different fields. It SHALL store nothing until the operator applies the draft or discards it.

Tests: `tests/notfunk-integrity.test.mjs` ("draftEditState: …"); `tests/e2e/notfunk.spec.mjs` ("legacy edit draft (no base), …").

#### Scenario: Save before the choice

- **WHEN** the page says "ENTWURF PRÜFEN" and the operator activates "Änderung speichern" ("save the change")
- **THEN** nothing is stored, and the notice is shown again

### Requirement: Draft of a message that is gone

If a draft changes a message that is not in the operation any more, the page SHALL show the draft as a new message. The page SHALL then say with "ENTWURF" ("draft") that the draft would be saved as a new message.

Tests: `tests/notfunk-integrity.test.mjs` ("draftEditState: …"). The notice: no test.

#### Scenario: Message not there

- **WHEN** the stored draft is an edit of a message that is not in the storage
- **THEN** the form has the text of the draft, and the next save would take a new number

### Requirement: An update waits for the draft

An update of the tool SHALL NOT reload the page while the draft cannot be stored. The banner of the update SHALL offer the choices of the notice: for two drafts, and for an old edit draft that the operator changed. (The update itself: [offline-bundle](../offline-bundle/spec.md).)

Tests: `tests/e2e/offline-update.spec.mjs` ("notfunk: a held-back older draft …", "notfunk: the held-back draft choices …", "notfunk: draft conflict, update from this tab: …").

#### Scenario: Two drafts and an update

- **WHEN** the page says "ENTWURF NICHT GESICHERT" and the operator starts an update
- **THEN** the page does not reload, and the banner of the update offers both drafts
- **AND** after a choice the update goes on

### Requirement: View of one message

A message SHALL open in a view of its own. The view SHALL have the status, direction, time, subject, reference, Von and An, the verbatim text, and the other fields that have a value. The view SHALL also have the steps, the replies, the forwarded messages and the Fassungen. A message with a place SHALL have a small map. Labels say in words what an arrow or a colour shows. (SC 1.4.1.)

Tests: `tests/e2e/notfunk.spec.mjs` ("handover: steps with who and when, …", "message detail: …").

#### Scenario: Deleted message

- **WHEN** the operator opens a deleted message
- **THEN** the view says "gelöscht" ("deleted") and offers only the printout and "Wiederherstellen"

### Requirement: A forwarding starts from the last one

When the An of a forwarding is empty, it SHALL be the An of the last forwarding of the operation. The Übermittlung (channel, frequency, relay, Funkstelle) SHALL be that of the last forwarding, else of the default Leitstelle, else of a new message. All values stay editable. (Issue #201; SC 3.3.7.)

Tests: `tests/notfunk-form.test.mjs` ("forward: An and the way on …", "default Leitstelle: …"); `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Second forwarding is prefilled

- **WHEN** the operator forwarded V1-001 to `Leitstelle` by Funk on `438,950` to the Funkstelle `OE1ELS`, and now forwards V1-003, which is for the own post
- **THEN** the form has An `Leitstelle`, Funk, `438,950` and `OE1ELS`

#### Scenario: Addressee of the Eingang

- **WHEN** the last forwarding went to `Leitstelle`, and the operator forwards an Eingang for `K-Vorsorge Floridsdorf`
- **THEN** An is `K-Vorsorge Floridsdorf`, and the Übermittlung is that of the last forwarding

#### Scenario: The last forwarding ranks above the default

- **WHEN** the operation has the default Leitstelle `Leitstelle`, and its last forwarding went to `Meldesammelstelle` by Melder
- **THEN** the next forwarding has An `Meldesammelstelle` and Melder, and no Funkstelle

### Requirement: A forwarding does not replace typed input

When the form has input or an edit is open, a forwarding SHALL NOT change the form. The form status line SHALL say "<number> nicht weitergeleitet: Im Formular steht eine Eingabe. Erst speichern oder verwerfen, dann weiterleiten." ("<number> not forwarded: the form has input. Save or discard it first, then forward."). This applies to the row, the status line, Alt+W and the view of the message. (Issue #201; SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Typed input stays

- **WHEN** the form has the subject `halb getippt`, and the operator activates "Weiterleiten" in the row of V1-003 or presses Alt+W
- **THEN** the subject is still `halb getippt`, the form is no forwarding, and the form status line says "V1-003 nicht weitergeleitet: …"

### Requirement: A refused forwarding is shown above the list

A refused forwarding SHALL also be said in the status line above the list, added to it: an offer "Jetzt weiterleiten" there stays. When the form status line is out of the screen, that line SHALL scroll into view, without a focus move. Both texts SHALL go when the form is empty and no edit is open. (Issue #328; SC 3.3.1, 4.1.3.)

Tests: `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: a refused forwarding is shown above the cards"); `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Refusal on a phone

- **WHEN** the form has input on a phone, and the operator taps "Weiterleiten" on a card of the book or in the opened message
- **THEN** the status line above the list says "<number> nicht weitergeleitet: …" inside the screen, and the input stays

#### Scenario: Refusal goes with the input

- **WHEN** a forwarding was refused, and the operator then clears the form, saves or discards
- **THEN** neither status line says "nicht weitergeleitet"

#### Scenario: Offer stays

- **WHEN** the status line offers "Jetzt weiterleiten" for V1-004, and a forwarding of V1-003 is refused
- **THEN** the offer is still there, and Alt+W still applies to V1-004

### Requirement: The form shows with its draft in it

The form of an operation SHALL show only when its draft is in it. The read of the draft SHALL NOT replace text typed after that. If the draft cannot be read, the form SHALL open without it and say "Entwurf nicht gelesen!" ("draft not read"). The stored draft SHALL stay until the operator chooses. (Issue #335.)

Tests: `tests/e2e/notfunk.spec.mjs` ("slow draft read: …", "refused draft read: …").

#### Scenario: Typing as soon as the form shows

- **WHEN** the read of the draft is slow and the operator types in "Von" as soon as the form is shown
- **THEN** the text stays

#### Scenario: Draft cannot be read

- **WHEN** the storage refuses the read of the draft
- **THEN** the form opens and says "Entwurf nicht gelesen!", and the stored draft is not overwritten

### Requirement: The first forwarding starts from the default Leitstelle

Without a last forwarding, an empty An and the Übermittlung SHALL come from the default Leitstelle of the operation. Its frequency and relay SHALL go together: if neither is set, both SHALL be those of a new message. (Issue #326; SC 3.3.7.)

Tests: `tests/notfunk-form.test.mjs` ("default Leitstelle: …"); `tests/e2e/notfunk.spec.mjs` ("Standard-Leitstelle: …").

#### Scenario: First forwarding with a default Leitstelle

- **WHEN** the operation has the default Leitstelle `Leitstelle`, Funkstelle `OE1ELS`, `438,950` and no forwarding, and the operator forwards an Eingang for the own post
- **THEN** the form has An `Leitstelle`, Funk, `438,950` and `OE1ELS`

#### Scenario: Other addressee on the first forwarding

- **WHEN** the operation has a default Leitstelle and no forwarding, and the operator forwards an Eingang for `K-Vorsorge Floridsdorf`
- **THEN** An is `K-Vorsorge Floridsdorf`, and the Übermittlung is that of the default Leitstelle

#### Scenario: Default frequency without a relay

- **WHEN** the own station uses the relay `OE1XUU`, and the default Leitstelle has the frequency `145,500` and no relay
- **THEN** the first forwarding has `145,500` and no relay

### Requirement: Operator comment

An operator comment SHALL be a line about the operation itself, for example "Pause" or "Notstrom läuft" ("emergency power runs"). It SHALL have a time, a text, a category or both, and the operator of the header when it was saved. It SHALL NOT have a number, a direction, a status or a Bezug. It SHALL NOT be in the summary, on the map, in the Bezug list or in a forwarding. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …").

#### Scenario: A comment during an exercise

- **WHEN** the operator saves the comment "Notstrom läuft" with the category "Technik" at 14:30
- **THEN** the comment has the time 14:30, the category, the text and the operator, and no number

### Requirement: A comment save is safe to retry

A new comment SHALL be saved in one step. A retry after a save whose result was lost SHALL NOT save it twice. A comment SHALL NOT be saved with a header that another tab has changed. The page SHALL take the stored header and save again. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs` ("a retried comment save stores one record; …").

#### Scenario: Header changed in another tab

- **WHEN** another tab changed the operator of the header, and this tab saves a comment
- **THEN** the comment is not saved with the old operator

### Requirement: Edit, delete and restore a comment

A comment SHALL be edited, deleted and restored as a message. An edit SHALL keep the version before it as a Fassung. A delete SHALL put the comment in "Gelöschte Meldungen" ("deleted messages"), from where it can be restored. A change that another tab made since the comment was opened SHALL NOT be overwritten ("NICHT GESPEICHERT"). (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: edit …", "two tabs: a comment …").

#### Scenario: Correct a comment

- **WHEN** the operator changes the comment "Pause" to "Pause bis 15:00"
- **THEN** the book shows "Pause bis 15:00", and the view of the comment has the Fassung with "Pause"

#### Scenario: Comment changed in another tab

- **WHEN** the operator edits a comment in this tab, and another tab saves a change of the same comment first
- **THEN** this tab says "NICHT GESPEICHERT", the text of the operator stays in the form, and the comment keeps the change of the other tab

### Requirement: A saved entry keeps its kind

A saved comment SHALL stay a comment, and a saved message SHALL stay a message. While a saved entry is edited, the form SHALL refuse the change with "Ein gespeicherter Eintrag bleibt, was er ist (Meldung oder Kommentar)." ("a saved entry stays what it is, message or comment"). (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: edit keeps a version, …").

#### Scenario: A comment cannot become a message

- **WHEN** the operator edits a saved comment and activates "Meldung"
- **THEN** the form stays a comment and shows the refusal next to the switch

### Requirement: View of a comment

A comment SHALL open from its row in a view of its own. The view SHALL have the time, the category, the text, who saved the comment and when, the Fassungen, and the buttons "Bearbeiten" ("edit"), "Löschen" ("delete") or "Wiederherstellen" ("restore"). The view SHALL NOT offer a reply, a forwarding, a handover or a printout. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: edit keeps a version, …").

#### Scenario: Open a comment

- **WHEN** the operator activates the time of a comment in the book
- **THEN** the view "Kommentar" opens with "ohne Nummer" ("without a number") and without "Antwort erfassen" ("enter a reply")

### Requirement: A comment draft

A comment that is typed and not saved SHALL be kept as the draft of the operation, as a message is. Such a comment SHALL come back as a comment after a reload. A draft from an older version SHALL come back as a message. (Issue #352.)

Tests: `tests/e2e/notfunk.spec.mjs` ("comment: edit keeps a version, …"); `tests/notfunk-comments.test.mjs` ("the comment form: …").

#### Scenario: Reload during a comment

- **WHEN** the operator types the comment "Funkstille" and the page reloads
- **THEN** the form is a comment again with "Funkstille" and "ohne Nummer"
