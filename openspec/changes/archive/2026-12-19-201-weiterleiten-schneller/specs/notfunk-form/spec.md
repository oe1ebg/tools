## MODIFIED Requirements

### Requirement: The form works with the keyboard

Each action of the form SHALL have the key in the table below. Digits choose an option only in a group of options, and "?" opens the help only outside text fields. (SC 2.1.1, 2.1.4.)

Tests: `tests/e2e/notfunk.spec.mjs` ("keyboard: Shift+Enter saves, …", "help: F1 opens it, …", "forward from the status line and the row: …"). Digits: no test.

#### Scenario: Keys

- **WHEN** the focus is in the form
- **THEN** the keys do this:

| Key | Effect |
| --- | --- |
| Tab, Enter | next field; Enter in the Inhalt is a new line |
| 1–9 | in Richtung, Übermittlung, Dringlichkeit: choose the option with this number |
| ↓, Enter | in a field with suggestions: go into the list, take a suggestion |
| Shift+Enter, Ctrl+Enter, ⌘+Enter | save from each field; with a warning on screen: save anyway |
| Esc | see "Esc closes one thing at a time" |
| Alt+W (⌥W on a Mac) | after the save of an Eingang, while the status line offers it: "Jetzt weiterleiten" ("forward now") |
| F1 | open the help, also from a text field |
| ? | open the help, outside text fields |

#### Scenario: Help closed

- **WHEN** the operator opens the help with F1 from "An" and closes it with Esc
- **THEN** "An" has the focus, and the input is unchanged

## ADDED Requirements

### Requirement: After a forwarding, the receiving side

After the save of a forwarding, the form for the next message SHALL be an Eingang with the channel, the frequency and the relay of the forwarded Eingang, and the own post in "An". A Verbindungsstation then takes the next message without a switch. (Issue #201; SC 3.3.7.)

Tests: `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Back to Eingang

- **WHEN** the operator forwards the Eingang V1-001, heard on `145,500`, to the Leitstelle on `438,950` and saves
- **THEN** the form for the next message is an Eingang on `145,500`, with the own post in "An"
