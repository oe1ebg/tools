## MODIFIED Requirements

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
