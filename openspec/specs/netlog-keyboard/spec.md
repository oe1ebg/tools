# netlog-keyboard Specification

## Purpose

The keyboard model of Netlog. The operator often has one hand on the microphone and the eyes on the notes, so the frequent actions of a net are single keys. A single key must never act while the operator types a note. So Netlog has two modes: navigation mode, where single keys are commands, and editing mode, where all keys type. Each command also has a control that Tab reaches.

Scope: Netlog. What a command does is in the spec of its area. Notes and Back are in [netlog-notes](../netlog-notes/spec.md), handing over is in [netlog-rounds](../netlog-rounds/spec.md), status is in [netlog-roster](../netlog-roster/spec.md), and My Turn is in [netlog-my-turn](../netlog-my-turn/spec.md). Search is in [netlog-search](../netlog-search/spec.md), the rules of undo are in [netlog-saving](../netlog-saving/spec.md), and the help dialog is in [netlog-app](../netlog-app/spec.md). `?` for the help, the focus ring and the comboboxes are in [accessible-ui](../accessible-ui/spec.md). Open, not a rule of this spec: conflicts 3, 4, 18 and 19 of the change `244-baseline-netlog` (search and Back without a visible control, the check of key combinations). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Navigation mode and editing mode

Netlog SHALL be in editing mode when the focus is in a text field, a text area, a select or an editable text. Netlog SHALL be in navigation mode at all other places, also on a check box, a radio button or a button. The header SHALL show the mode in a chip: "Navigation" / "Navigation" or "Bearbeiten" / "Editing". (WCAG 2.2 SC 2.1.4, 4.1.2; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard only: check in, …", "keyboard: Escape (escape)"). The text "Editing": no test.

#### Scenario: Leave a field

- **WHEN** the focus is in the callsign field and the operator presses Esc
- **THEN** the chip says "Navigation"

#### Scenario: Enter a field

- **WHEN** the operator presses `i` at a selected station
- **THEN** the new-note field has the focus, and the chip says "Bearbeiten" in German

### Requirement: Single keys never act while typing

A single-key command SHALL act only in navigation mode. It SHALL NOT act when the focus is in a field or during an IME composition. It SHALL NOT act with Ctrl, ⌘ or Alt/Option held, or while a dialog is open. In a field, these keys SHALL type their characters. (WCAG 2.2 SC 2.1.4; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("notes: Enter saves and goes on, …", "keyboard only: check in, …").

#### Scenario: Letters in a note

- **WHEN** the operator types `jkmrnpxb?` in the new-note field
- **THEN** the field has `jkmrnpxb?`, and the view stays the same

#### Scenario: Letters in a detail field

- **WHEN** the operator types `jk` in the field QTH
- **THEN** the field has `jk`, and the selected station stays the same

### Requirement: Keys of navigation mode

Navigation mode SHALL have exactly the keys of the scenario, in this order. The help SHALL show them in the same order with these descriptions. A key without a station, a note or an item to act on SHALL do nothing. (WCAG 2.2 SC 2.1.1; issue #68 for `j`, `k`, Enter, `n`, `r`, `m`, `x`, `b`, `/`, `?`, Esc.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: ${k} (${cmd})", one test for each key; "keyboard: ? (help)" for the order in the help).

#### Scenario: The key table

- **WHEN** the operator opens the help
- **THEN** its first table "Navigation (Fokus außerhalb von Textfeldern)" / "Navigation (focus outside text fields)" has these rows:

| Key | German | English |
| --- | --- | --- |
| `j` / ↓ | nächste Station oder nächster Eintrag | next station or item |
| `k` / ↑ | vorige Station oder voriger Eintrag | previous station or item |
| Enter | gewählte Station oder Treffer öffnen | open the selected station or result |
| `n` | neue Notiz für die gewählte Station | new note for the selected station |
| `i` | in das Notizfeld der gewählten Station (Esc verlässt es) | into the note field of the selected station (Esc leaves it) |
| `r` | gewählte Notiz für eine Antwort auf Sendung markieren/entmarkieren | flag/unflag the selected note for an on-air response |
| `m` | Ich bin dran | My Turn |
| `.` | eine Station vor in der Rundenfolge; bei der Station, die gerade spricht: an die nächste weitergeben (wie die ▶-Schaltfläche) | one station forward in the net order; on the station that is on air: hand over to the next (like the ▶ button) |
| `,` | eine Station zurück in der Rundenfolge | one station back in the net order |
| `a` | gewählte Station: wieder aktiv (eingecheckt) | selected station: active (checked in) again |
| `p` | gewählte Station: Pause (nochmal: aktiv) | selected station: pause (again: active) |
| `l` | gewählte Station: hört nur mit (nochmal: aktiv) | selected station: monitoring (again: active) |
| `x` | Ich bin dran: gewählten Eintrag erledigen / wieder öffnen | My Turn: complete / reopen the selected item |
| `b` | zurück, woher du gekommen bist | back to where you came from |
| `/` | Suche (alle Sitzungen, offline) | search (all sessions, offline) |
| `?` | diese Hilfe | this help |
| Esc | Popup schließen; im Feld: Bearbeiten verlassen (der Text bleibt) | close a popup; in a field: leave editing (the text stays) |

#### Scenario: No summary toggle

- **WHEN** My Turn is open and the operator presses `p`
- **THEN** the round notes and the list of open responses stay as they are

### Requirement: The same keys in both languages

The keys of navigation mode and the default keys of editing mode SHALL be the same in German and in English. Only their descriptions SHALL change with the language. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: ? (help)", in English). German: no test.

#### Scenario: Help in German

- **WHEN** the operator switches to German and opens the help
- **THEN** the first table has the same keys in the same order as in English

### Requirement: Up and down wrap around

`j` or ↓ and `k` or ↑ SHALL move the focus in the list that has the focus. That list is My Turn, the Continuous Log or the notes of the station, else the list of participants with every station. Past the last row the focus SHALL go to the first one, and back. In a group of radio buttons, the arrows SHALL stay with it. (WCAG 2.2 SC 2.1.1; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("j/k and the arrow keys wrap around at the ends of the roster", "keyboard: j (next)", "keyboard: k (prev)").

#### Scenario: Past the last station

- **WHEN** OE0QXC is the last of OE0QXA, OE0QXB, OE0QXC, its row has the focus, and the operator presses `j`
- **THEN** the row of OE0QXA has the focus

#### Scenario: Before the first station

- **WHEN** the row of OE0QXA has the focus and the operator presses ↑
- **THEN** the row of OE0QXC has the focus

### Requirement: Enter on a row

Enter on a note row SHALL move the focus into the text of the note. Enter on an item of My Turn SHALL open the source note of the item. For a talking point, Enter SHALL move the focus into its field instead. Enter on a round note of My Turn SHALL open its source note. Enter on a button or a link SHALL do what the browser does for it. (WCAG 2.2 SC 2.1.1; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Enter (open)", "My Turn: Enter opens the source, b comes back …").

#### Scenario: Edit a note

- **WHEN** a note row has the focus and the operator presses Enter
- **THEN** the text of the note has the focus, in editing mode

### Requirement: Esc closes first, then leaves editing

Esc SHALL first close an open popup: a dialog, the status panel, the edit panel of a station or a list of suggestions. In a field without an open popup, Esc SHALL leave editing mode, and the typed text SHALL stay as it is. In a session the focus SHALL then go to the row of the selected station. Esc SHALL NOT discard input. (WCAG 2.2 SC 2.1.2; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Escape (escape)", "keyboard: ? (help)", "header: one status chip …; Esc closes it").

#### Scenario: Half a note

- **WHEN** the operator types "half" in the new-note field and presses Esc
- **THEN** the chip says "Navigation", and the new-note field still has "half"

#### Scenario: The help is open

- **WHEN** the help is open and the operator presses Esc
- **THEN** the help closes, and the focus returns to where it was before

### Requirement: Ctrl or Command and Enter hands over

Outside a text field, Ctrl+Enter or ⌘+Enter in the notes SHALL hand over to the next station, like the button "▶ Weiter: …" / "▶ Next: …". Outside a text field in My Turn, it SHALL end the turn and hand over. In a tab that is read-only, it SHALL do nothing. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Ctrl+Enter outside a text field hands over, in the notes and in My Turn").

#### Scenario: In the notes

- **WHEN** OE0QXB is on air in a star net with the net control OE0QXA, and the focus is on a row of the list
- **AND** the operator presses Ctrl+Enter
- **THEN** OE0QXA is on air

### Requirement: Undo and redo keys

Outside a text field, Ctrl+Z or ⌘+Z SHALL undo the last step of the session, like the button ↺ in the header. Outside a text field, Ctrl+Shift+Z, ⌘+Shift+Z or Ctrl+Y SHALL redo it, like the button ↻ in the header. In a text field, these keys SHALL be the text undo of the browser. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: Ctrl+Z undoes, Ctrl+Shift+Z and Ctrl+Y redo outside text fields"). In a text field: no test.

#### Scenario: Undo a note

- **WHEN** a note was saved, the focus is on a row, and the operator presses Ctrl+Z
- **THEN** the note is gone
- **AND** Ctrl+Y brings it back

### Requirement: Keys of editing mode in the help

The help SHALL have a second table "Beim Tippen in einem Feld" / "While typing in a field". The table SHALL have Esc, Enter, Shift+Enter, Ctrl/⌘+Enter, Ctrl/⌘+Shift+Enter and the editing commands that can be changed. Below it the help SHALL say: "Einzelbuchstaben-Befehle wirken nur außerhalb von Textfeldern; …" / "Single-letter commands only work outside text fields; …". (Issue #68.)

Tests: no test.

#### Scenario: The flag command

- **WHEN** the operator opens the help
- **THEN** the second table has the row Ctrl+Shift+Enter "in einer Notiz: für eine Antwort auf Sendung markieren/entmarkieren; …" / "in a note: flag/unflag it for an on-air response; …" with the button "Ändern…" / "Change…"

### Requirement: Change an editing command

"Ändern…" / "Change…" SHALL ask "Neue Kombination drücken (Esc bricht ab)…" / "Press the new combination (Esc cancels)…" and SHALL take the next key with its modifiers. Netlog SHALL use a good combination at once, with "Jetzt Ctrl+B." / "Now Ctrl+B.", and SHALL keep it on this device (`oe1ebg-netlog-keys`). Esc SHALL cancel. ⌘ SHALL be shown as "⌘". (Issue #68.)

Tests: no test.

#### Scenario: A new combination

- **WHEN** the operator activates "Change…" for the flag command and presses Ctrl+B
- **THEN** the help says "Now Ctrl+B.", and Ctrl+B in a note flags it, also after a reload

### Requirement: Combinations that are refused

Netlog SHALL refuse a combination, with the message in the scenario and without a change, when one of these is true:

- it has Alt or Option
- it is a function key
- it has neither Ctrl nor ⌘
- it is Ctrl or ⌘ without Shift and one of R, W, T, N, L, Q, F, P, S, O, H, M, Z, Y, A, C, V, X, Tab, a digit, = or -
- another editing command that can be changed uses it

Netlog SHALL ignore a stored combination that is refused. (Issue #68.)

Tests: no test.

#### Scenario: The messages

- **WHEN** the operator presses a combination that is refused
- **THEN** the help says, for the reason:

| Reason | German | English |
| --- | --- | --- |
| Alt or Option | Kombinationen mit Option/Alt erzeugen Zeichen (macOS) und sind nicht erlaubt. | Option/Alt combinations type characters (macOS) and are not allowed. |
| function key | Funktionstasten werden nicht verwendet. | Function keys are not used. |
| no Ctrl or ⌘ | Bitte Strg oder ⌘ mit einer Taste verwenden, damit das Tippen nicht gestört wird. | Use Ctrl or ⌘ with a key, so typing is not affected. |
| browser or system | {keys} verwendet der Browser oder das System. | {keys} is used by the browser or the system. |
| another command | {keys} ist schon einem anderen Befehl zugeordnet. | {keys} is already used by another command. |
| not a combination | Diese Tastenkombination ist nicht verwendbar. | That key combination cannot be used. |

#### Scenario: Reload of a page

- **WHEN** the operator presses ⌘+R after "Change…"
- **THEN** the help says "⌘+R is used by the browser or the system.", and the old combination stays

### Requirement: Each command also with Tab and a control

Tab and Shift+Tab SHALL reach a control for each command of the scenario. (WCAG 2.2 SC 2.1.1; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: the Tab order of Live Notes, …").

#### Scenario: Controls for the keys

- **WHEN** the operator uses Tab and the controls only
- **THEN** these controls do what the keys do:

| Key | Control |
| --- | --- |
| `j`, `k`, Enter | the rows of the list of participants |
| `n`, `i` | the new-note field |
| `r` | the flag button of a note |
| `m` | the row of my own station, when it is checked in |
| `.`, Ctrl/⌘+Enter | "▶ Weiter: …" / "▶ Next: …" |
| `a`, `p`, `l` | the status select of the station |
| `x` | the check box of an item in My Turn |
| `b` | "Zurück zu Live-Notizen" / "Back to Live Notes", in My Turn only |
| `?` | "Hilfe" / "Help" |
| Ctrl/⌘+Z, redo | ↺ and ↻ |

#### Scenario: Flag without the key

- **WHEN** the operator tabs to the flag button of a note and presses Space
- **THEN** the note is flagged for an on-air response

### Requirement: Focus model of the list of participants

Each row of the list of participants SHALL be one button that opens the station. The selected one SHALL have `aria-current="true"` and SHALL be the only row in the Tab order. Keyboard focus on a row SHALL select it at once, and a pointer SHALL select it on its click. (WAI-ARIA APG; WCAG 2.2 SC 2.4.3, 4.1.2; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: the Tab order of …", "a pointer released outside the list …", "keyboard: j (next)").

#### Scenario: One Tab stop for the list

- **WHEN** the operator tabs through the list of participants with three stations
- **THEN** only the row of the selected station gets the focus

#### Scenario: j selects

- **WHEN** the row of OE0QXA has the focus and the operator presses `j`
- **THEN** OE0QXB is selected, and its row has `aria-current="true"`

### Requirement: Focus model of notes and items

Note rows, the items of My Turn and its round notes SHALL be rows with `tabindex="-1"` that `j` and `k` reach. Their fields, check boxes and buttons SHALL act on their own and SHALL NOT navigate. (WCAG 2.2 SC 2.4.3, 4.1.2; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("My Turn: Enter opens the source, …", "keyboard: Enter (open)").

#### Scenario: A check box does not navigate

- **WHEN** the operator ticks the check box of an item in My Turn
- **THEN** the item is answered, and My Turn stays open

### Requirement: Tab order

Tab SHALL move in the order of the page, and the header SHALL come first. Then in a session SHALL come the list of participants ("← Sitzungen" / "← Sessions", the speaking order, the selected station, the order buttons, the check-in), the tabs, and then the open view from top to bottom. (WCAG 2.2 SC 2.4.3; issues #68, #237.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: the Tab order of Live Notes, Net Control and Sessions & series").

#### Scenario: Notes of a station

- **WHEN** the operator tabs from "← All tools" in the notes of a station with a flagged note
- **THEN** the focus goes through these parts, in this order:
  1. the header
  2. the list of participants
  3. the tabs
  4. the head of the station
  5. the round
  6. the note with its buttons
  7. the reply
  8. the new-note field
  9. "Next"

### Requirement: Focus after the help and Back

When the help closes, the focus SHALL return to where it was. After Back, the focus SHALL return to the control it was on, see [netlog-notes](../netlog-notes/spec.md). (WCAG 2.2 SC 2.4.3; issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("keyboard: ? (help)", "Back returns the focus to the button of the note it was on").

#### Scenario: Help from the list

- **WHEN** the row of OE0QXB has the focus, and the operator presses `?` and then Esc
- **THEN** the row of OE0QXB has the focus again

### Requirement: The keys of the view in one line

Below the workspace, a line SHALL name the main keys of the open view: of the notes, of My Turn or of the Continuous Log. In the other views, the line SHALL say "? Hilfe · Esc verlässt ein Feld (der Text bleibt)" / "? help · Esc leave a field (the text stays)". (Issue #68.)

Tests: no test.

#### Scenario: My Turn

- **WHEN** My Turn is open in English
- **THEN** the line says "j/k items · x done/reopen · Enter open · b back · ? help"
