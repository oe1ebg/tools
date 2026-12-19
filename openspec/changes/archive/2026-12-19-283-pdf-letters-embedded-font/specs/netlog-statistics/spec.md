## MODIFIED Requirements

### Requirement: Marks in the statistics PDF

The PDF SHALL write the marks as ASCII, which its fonts have: "≈" as "~", "≥" as ">=", "✓" as "+", "–" as a dash. The legend and the estimate note SHALL use the same marks. Letters print as in [notfunk-print](../notfunk-print/spec.md). (Issues #83, #283.)

Tests: `tests/netlog-statspdf.test.mjs` ("model: German, …", "model: matrix cells …", "ASCII marks …", "PDF: names with letters …").

#### Scenario: Estimated time present

- **WHEN** a time present is "≈ 01:23" on the screen
- **THEN** the PDF has "~ 01:23"
