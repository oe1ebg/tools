# confirm-comments Specification

## Purpose

This capability covers the lines in the log that are not contacts. The operator writes such lines about the net. The tool writes such lines as markers when the operator, the frequency or the repeater changes. A reader can see later who was at the station, on which frequency, and why there was a break.

Scope: Confirm. The Betrieb is in [confirm-logs](../confirm-logs/spec.md), the form in [confirm-entry](../confirm-entry/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: A comment is not a contact

The operator SHALL be able to write a line that is not a contact, for example "Netz pausiert" (net is paused). A comment SHALL have a time, a text, a category or both, and the Betrieb of that moment. It SHALL NOT have a callsign or a number, and it SHALL NOT count as a station or a check-in. An old line without a type is a check-in.

Tests: `tests/confirm-comments.test.mjs` ("old entries without `kind` are check-ins", "comments do not affect …", "newComment: …").

#### Scenario: Comment between two check-ins

- **WHEN** the operator saves check-in number 5, a comment and one more check-in
- **THEN** the second check-in has number 6 and the header counts 6 check-ins

### Requirement: Start a comment with "!"

"!" as the first character in the callsign field SHALL change the form to a comment. The rest of the text SHALL be the text of the comment. The buttons "Check-in" and "Kommentar" (comment) SHALL do the same change. Backspace in an empty comment SHALL go back to the check-in.

Tests: `tests/e2e/confirm.spec.mjs` ("the form switches between …", ""!" in the callsign starts a comment …", "Backspace in an empty comment …"); `tests/commententry.test.mjs`.

#### Scenario: Comment in one go

- **WHEN** the operator types "!Netz pausiert" in the callsign field and presses Shift+Enter
- **THEN** the log has a comment with the text "Netz pausiert"

### Requirement: The change of form hides no input

If the form has input, the tool SHALL NOT change between check-in and comment. It SHALL say what to do (WCAG 2.2 SC 3.3.3). A saved line SHALL stay what it is. A change of form by the operator SHALL remove an earlier refusal and keep other messages (SC 3.3.1).

Tests: `tests/e2e/confirm.spec.mjs` ("the form switches between check-in and operator comment", ""!" with other input typed is refused and keeps the input", "Backspace clears a refusal, not other messages").

#### Scenario: Half a check-in

- **WHEN** the note has text and the operator chooses "Kommentar"
- **THEN** the form stays a check-in and says "Für einen Kommentar erst diese Zeile speichern oder verwerfen (Esc)." (for a comment, first save or discard this line)

#### Scenario: Backspace after a refusal

- **WHEN** the comment has text, the operator chooses "Check-in" (refused), empties the text and presses Backspace
- **THEN** the form is a check-in and the status line no longer says "Erst den Kommentar speichern oder verwerfen (Esc)." (first save or discard the comment)

### Requirement: Category of a comment

A comment SHALL have at most one category: "Frequenzwechsel" (change of frequency), "Schichtwechsel / Übergabe" (change of operator), "Unterbrechung" (break), "Technik" (equipment), "Sonstiges" (other). The digits 1 to 5 SHALL choose it. The tool SHALL NOT save a comment with neither text nor category.

Tests: no test.

#### Scenario: Category only

- **WHEN** the operator chooses "Unterbrechung" without text and saves
- **THEN** the log has a comment with that category

#### Scenario: Empty comment

- **WHEN** the operator saves a comment with no text and no category
- **THEN** nothing is saved and the form says "Kommentartext fehlt." (text of the comment is missing)

### Requirement: A comment in the log

The log SHALL show a comment as a band over the full width with time, category and text, in its place in time. It SHALL name the operator only if the operator is different from the Betrieb of now. Edit, delete, undo, draft and backup SHALL work as for a check-in.

Tests: `tests/e2e/confirm.spec.mjs` ("an edit made at an unchanged clock time still replaces the row (note and comment)"); `tests/confirm-comments.test.mjs` ("JSON backup round-trip keeps comments …").

#### Scenario: Comment without a category

- **WHEN** a comment has no category
- **THEN** its band has the word "Kommentar" in place of the category

### Requirement: Marker for a change of operator

When the operator in the Betrieb changes and the log has lines, the tool SHALL write a comment by itself. The comment SHALL have the category "Schichtwechsel / Übergabe" and the time of the change.

Tests: `tests/confirm-comments.test.mjs` ("headerChangeMarkers: operator change -> handover marker").

#### Scenario: Handover

- **WHEN** the operator changes from OE1ABC to OE1XYZ
- **THEN** the log has the comment "OE1XYZ übernimmt von OE1ABC" (OE1XYZ takes over from OE1ABC)

### Requirement: Marker for a change of frequency

The tool SHALL write a comment with the category "Frequenzwechsel" by itself when the log has lines and one of these changes occurs:

- the repeater in the Betrieb changes
- the operator switches the repeater on or off
- the direct frequency changes while the Betrieb uses no repeater

Tests: `tests/confirm-comments.test.mjs` ("headerChangeMarkers: repeater change, repeater off, direct frequency change").

#### Scenario: From the repeater to direct

- **WHEN** the Betrieb changes from OE1XUU to direct, and 145.500 MHz is set already
- **THEN** the log has the comment "OE1XUU (438.950 MHz) → direkt (145.500 MHz)"

#### Scenario: Frequency entered after the change

- **WHEN** the operator chooses "direkt" first and then enters 145.500 for the first time
- **THEN** the log has two comments: "OE1XUU (438.950 MHz) → direkt" and "direkt → direkt (145.500 MHz)"

### Requirement: Markers for finished changes only

The tool SHALL write a marker when a change is finished: the operator leaves the field, presses Enter, or chooses an entry. It SHALL also look for an open change before a save, before an export, and when the operator leaves the log. Half a change SHALL NOT write a marker. A log without lines SHALL NOT get markers. Station, locator, QTH and mode SHALL NOT write markers.

Tests: `tests/confirm-comments.test.mjs` ("headerChangeMarkers: both at once, half-typed states …"). The moments: no test.

#### Scenario: Typed letter by letter

- **WHEN** the operator types the six characters of a new callsign and goes to the next field
- **THEN** the log has one marker

#### Scenario: Repeater not named yet

- **WHEN** the operator chooses "über Relais" (over a repeater) and has not entered a repeater
- **THEN** there is no marker until the operator enters the repeater

### Requirement: Add text to a marker

A new marker SHALL open in the entry form only if the form is empty and the focus is still in the Betrieb. When the marker opens in the form, the focus SHALL stay in the Betrieb. If not, the form SHALL stay as it is, and the line of messages SHALL offer "Text ergänzen" (add text). Esc SHALL leave the marker as it is.

Tests: no test.

#### Scenario: Operator is logging

- **WHEN** a check-in is half typed and the tool writes a marker
- **THEN** the form keeps the check-in

### Requirement: Comments in exports

Comments SHALL NOT be in ADIF, in KML or on the map. The CSV SHALL have them only with the option "mit Operator-Kommentaren" (with comments of the operator), which is off at first and which the tool remembers. The summary, the printed log and the JSON backup SHALL always have them.

Tests: `tests/confirm-comments.test.mjs` ("ADIF excludes comments", "KML excludes comments", "map leaves comments out", "CSV leaves comments out by default (no typ column)", "summary includes comments …").

#### Scenario: CSV with comments

- **WHEN** the option is on and the log has 3 check-ins and 1 comment
- **THEN** the CSV has 4 rows in the order of time, with the columns `typ` (`checkin` or `kommentar`) and `kategorie` after the time
- **AND** the row of the comment has its text in `notiz` and no callsign

### Requirement: A refused "!" is in view

A refused "!" SHALL show a short form under the callsign field, and the tool SHALL bring it into view with the smallest scroll. The focus SHALL stay in the callsign field (WCAG 2.2 SC 3.3.1).

Tests: `tests/e2e/confirm.spec.mjs` (""!" with other input typed is refused and keeps the input").

#### Scenario: Refusal in view at the bottom edge

- **WHEN** the note has text, the callsign field is at the bottom edge of the window, and the operator types "!"
- **THEN** the callsign field keeps the focus and "Erst speichern/verwerfen" (first save or discard) is in view under it
