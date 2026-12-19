## MODIFIED Requirements

### Requirement: Characters in the PDFs

The PDFs SHALL write the symbols of the screen as words or ASCII (`→` as `->`, check marks and arrows left out). Letters SHALL print as on the printouts of [notfunk-print](../notfunk-print/spec.md) (the same writer). The stored text does not change. (Issue #283.)

Tests: `tests/netlog-netpdf.test.mjs` ("rosterPdf: …"); manual check: the roster PDF rendered (PR of #283).

#### Scenario: Polish name in the roster PDF

- **WHEN** OE0QXA has the name `Łukasz` and the operator makes the roster PDF
- **THEN** the PDF has `Łukasz`, and the station on the page still has `Łukasz`
