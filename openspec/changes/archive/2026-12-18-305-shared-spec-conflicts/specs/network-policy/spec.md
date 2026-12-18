## MODIFIED Requirements

### Requirement: Which pages may ask other servers

Only SOTA Alerts and the Wavelog import SHALL ask another server. See [sota-requests](../sota-requests/spec.md) and [wavelog-import](../wavelog-import/spec.md). The other tools, the overview, the manuals and the HTML slides SHALL NOT send one.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts …", "the Wavelog …"); `tests/netlog-offline.test.mjs` ("the lookup links …"); `tests/confirm-offline.test.mjs` ("no external URLs …"); `tests/e2e/fixtures.mjs`; `tests/slides-downloads.test.mjs`.

#### Scenario: Work with a log

- **WHEN** the operator uses each function of Confirm, Notfunk, Netlog or the ADIF editor
- **THEN** the browser sends no request to another server

#### Scenario: The HTML slides

- **WHEN** somebody opens the slides `downloads/notfunk-einfuehrung/notfunk-einfuehrung.html` from the site, or a saved copy from `file://` with internet
- **THEN** the browser sends no request to another server, and the slides show a font of the device

#### Scenario: A change needs a new request

- **WHEN** somebody wants to add a request or a host to a tool
- **THEN** the change also changes the spec of the requests of this tool
