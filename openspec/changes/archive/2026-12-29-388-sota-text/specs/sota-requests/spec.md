## MODIFIED Requirements

### Requirement: Time limit for the alerts

The tool SHALL cancel the request for the alerts 20 s after its start, also when the answer began but did not end. After that, "refresh alerts" SHALL work again.

Tests: `tests/e2e/sota-alerts.spec.mjs` ("a hung alerts request runs into the deadline; refresh works afterwards"); `tests/sota-alerts.test.mjs` ("withDeadline: result, timeout …").

#### Scenario: Server does not answer

- **WHEN** the SOTA API does not answer for 20 s at the start
- **THEN** the page says "could not load SOTA alerts (timed out after 20 s)…" / "die Seite konnte die SOTA-Alerts nicht laden (nach 20 s abgebrochen)…" and the two refresh buttons are available

### Requirement: Bundled list not available

While the bundled list cannot be loaded, the tool SHALL warn and SHALL ask the SOTA API for at most 20 summits in one visit. Alerts and a shared link SHALL use this number together. "reload summit data" is not part of it.

Tests: `tests/sota-alerts.test.mjs` ("summit lookup: without the static list, live lookups are capped for the session"); `tests/e2e/sota-alerts.spec.mjs` ("the built-in summit list fails: live lookups capped, a warning, retried on refresh").

#### Scenario: 25 summits without the list

- **WHEN** the list cannot be loaded and the alerts name 25 summits that are not stored
- **THEN** 20 summits are on the map, and a warning says "could not load the built-in summit list … at most 20 per visit" / "die Seite konnte die eingebaute Gipfelliste nicht laden … höchstens 20 pro Besuch"
