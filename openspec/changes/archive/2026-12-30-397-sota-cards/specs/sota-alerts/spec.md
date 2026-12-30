## MODIFIED Requirements

### Requirement: Form of the times

The list, the pinned summits and the search results SHALL show the date and the time of an alert. The popup SHALL show the date and the time of each alert in the selected zone. Below it, the popup SHALL show the other zone, with its date only when that is another day. A time in UTC SHALL have `Z`. (#403)

Tests: `tests/sota-alerts.test.mjs` ("time display: …", "card time: …"); `tests/e2e/sota-alerts.spec.mjs` ("cards in Vienna › …"); `tests/e2e/sota-i18n.spec.mjs` ("the card in German: …").

#### Scenario: The same alert in the two places

- **WHEN** the device is in Vienna, UTC is selected and an alert is at 2026-12-17 14:05 UTC
- **THEN** the list has `2026-12-17 14:05Z`, and the popup has `2026-12-17 14:05Z` with "local 15:05" / "lokal 15:05" below it

#### Scenario: Another day in the other zone

- **WHEN** the device is in Vienna, UTC is selected and an alert is at 2026-12-17 23:30 UTC
- **THEN** the popup has `2026-12-17 23:30Z` with "local 2026-12-18 00:30" / "lokal 2026-12-18 00:30" below it

#### Scenario: Local time selected

- **WHEN** the device is in Vienna, local time is selected and an alert is at 2026-12-17 14:05 UTC
- **THEN** the popup has `2026-12-17 15:05` with "UTC 14:05Z" below it
