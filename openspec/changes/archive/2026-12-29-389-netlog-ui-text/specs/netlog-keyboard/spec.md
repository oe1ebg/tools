## MODIFIED Requirements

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
| `.` | eine Station vor in der Rundenfolge. Bei der Station, die gerade spricht: an die nächste weitergeben (wie die ▶-Schaltfläche) | one station forward in the net order. On the station that is on air: hand over to the next (like the ▶ button) |
| `,` | eine Station zurück in der Rundenfolge | one station back in the net order |
| `a` | gewählte Station: wieder aktiv (eingecheckt) | selected station: active (checked in) again |
| `p` | gewählte Station: Pause (nochmal: aktiv) | selected station: pause (again: active) |
| `l` | gewählte Station: hört nur mit (nochmal: aktiv) | selected station: monitoring (again: active) |
| `x` | Ich bin dran: gewählten Eintrag erledigen / wieder öffnen | My Turn: complete / reopen the selected item |
| `b` | zurück, woher du gekommen bist | back to where you came from |
| `/` | Suche (alle Sitzungen, offline) | search (all sessions, offline) |
| `?` | diese Hilfe | this help |
| Esc | Popup schließen. Im Feld: Bearbeiten verlassen (der Text bleibt) | close a popup. In a field: leave editing (the text stays) |

#### Scenario: No summary toggle

- **WHEN** My Turn is open and the operator presses `p`
- **THEN** the round notes and the list of open responses stay as they are

### Requirement: Keys of editing mode in the help

The help SHALL have a second table "Beim Tippen in einem Feld" / "While typing in a field". The table SHALL have Esc, Enter, Shift+Enter, Ctrl/⌘+Enter, Ctrl/⌘+Shift+Enter and the editing commands that can be changed. Below it the help SHALL say: "Einzelbuchstaben-Befehle wirken nur außerhalb von Textfeldern. …" / "Single-letter commands only work outside text fields. …". (Issue #68.)

Tests: no test.

#### Scenario: The flag command

- **WHEN** the operator opens the help
- **THEN** the second table has the row Ctrl+Shift+Enter "in einer Notiz: für eine Antwort auf Sendung markieren/entmarkieren. …" / "in a note: flag/unflag it for an on-air response. …" with the button "Ändern…" / "Change…"
