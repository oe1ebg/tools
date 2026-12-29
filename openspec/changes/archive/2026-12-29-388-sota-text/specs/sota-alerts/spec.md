## MODIFIED Requirements

### Requirement: Damaged single alerts

An alert SHALL be valid if it has an association, a summit code and a readable date and time in the form `YYYY-MM-DDT…`. The tool SHALL leave out the other alerts and SHALL say how many.

Tests: `tests/sota-alerts.test.mjs` ("parseAlerts: the feed must be a list; malformed items skipped, all malformed = broken"); `tests/e2e/sota-alerts.spec.mjs` ("malformed alert responses are failed refreshes; the next valid one recovers").

#### Scenario: Two damaged entries

- **WHEN** the feed has two valid and two damaged alerts
- **THEN** the valid ones are shown, and the warning is "the page skipped 2 malformed alerts in SOTA's feed." / "die Seite hat 2 fehlerhafte Alerts im SOTA-Feed übersprungen."

### Requirement: First load fails

When no alerts were loaded before, a failed load SHALL leave the map without alerts. In this case the tool SHALL give a warning with the reason and the advice to press "refresh alerts". The tool SHALL show the pinned summits.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a hung alerts request runs into the deadline; refresh works afterwards"). Pinned summits: no test.

#### Scenario: HTTP 503 at the start

- **WHEN** the page opens and the SOTA API answers with 503
- **THEN** the warning starts with "could not load SOTA alerts (alerts request failed: HTTP 503)" / "die Seite konnte die SOTA-Alerts nicht laden (Abfrage der Alerts fehlgeschlagen: HTTP 503)"

### Requirement: Range without data

If the range starts before the first or ends after the last date of the feed, a note SHALL name the dates of the feed. If the range ends before today (UTC), a note SHALL say that the feed has only planned activations. This note SHALL also say that the links of a summit lead to its history.

Tests: no test.

#### Scenario: Range in the past

- **WHEN** the range is 2026-12-01 to 2026-12-02, today is 2026-12-17 and the feed starts today
- **THEN** both notes are there: "The date range is fully in the past…" / "Der Zeitraum liegt ganz in der Vergangenheit…" and "SOTA's public alerts feed currently only covers…" / "Der öffentliche Alert-Feed von SOTA umfasst derzeit nur…"

### Requirement: Storage full or blocked

If the tool cannot save the own callsigns, the pinned summits or the positions, it SHALL continue and SHALL warn. The warning SHALL say what is lost. For the other values it SHALL NOT warn.

Tests: no test.

#### Scenario: Pin with a full storage

- **WHEN** the storage is full and the operator pins a summit
- **THEN** the pin is on the map, and the warning is "could not save your pinned summits locally (storage full or blocked)." / "die Seite konnte die angehefteten Gipfel nicht lokal speichern (Speicher voll oder gesperrt)."
