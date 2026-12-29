## MODIFIED Requirements

### Requirement: Open a link: only valid references

From a link the tool SHALL use only references with the form of a SOTA reference, such as `OE/WI-001` or `W7A/AW-001`. Small letters SHALL be valid too. The tool SHALL leave out other and repeated pins and SHALL warn with their number. It SHALL warn about a wrong reference.

Tests: `tests/sota-alerts.test.mjs` ("share link: pins and reference validated, deduplicated and capped"); `tests/e2e/sota-alerts.spec.mjs` ("a shared link: malformed and repeated pins skipped, live lookups capped").

#### Scenario: Two wrong pins and a repeated one

- **WHEN** a link has `ZZ/TE-100`, `zz/te-100`, `../../etc` and `nope`
- **THEN** one summit is pinned, and the warning starts with "the page skipped 3 pins from the shared link" / "die Seite hat 3 Pins aus dem geteilten Link übersprungen"

### Requirement: Open a link: summit not found

The tool SHALL leave out a summit of a link that has no position, with a warning. For the reference the warning SHALL name it.

Tests: no test.

#### Scenario: Reference without a position

- **WHEN** nobody knows the reference ZZ/TE-999 of a link
- **THEN** a warning is "the page could not find the reference summit of the shared link (ZZ/TE-999)." / "die Seite hat den Bezugsgipfel des geteilten Links (ZZ/TE-999) nicht gefunden."
