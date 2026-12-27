# print-colours Specification

## Purpose

This spec is about the colours of a page that the browser prints. Paper is white, so a print from the dark theme must be as readable as one from the light theme. The operator sees a fault only after printing.

Scope: all tools and the manuals. The PDFs that the tools write are in [confirm-print](../confirm-print/spec.md) and [notfunk-print](../notfunk-print/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Pages print in the light colours

A page SHALL print with the light colour set, whichever theme is on. This includes text, lines and the colours that only one tool has. (Issue #268.)

Tests: `tests/e2e/netlog.spec.mjs` ("report: prints the same readable colours …"); `tests/e2e/header-layout.spec.mjs` ("…; prints in the light colours", for Confirm, Notfunk, Netlog, the ADIF editor and SOTA Alerts). Wavelog import and the manuals: no test.

#### Scenario: Net report from the dark theme

- **WHEN** the operator prints the report of a session ("Bericht drucken…" / "Print report…") in the dark theme
- **THEN** its texts and table lines have the same colours as in a print from the light theme

#### Scenario: Page of a tool from the dark theme

- **WHEN** the operator prints a page of a tool with the menu of the browser in the dark theme
- **THEN** the page has the light colour set, and no colour of the dark set

### Requirement: The printed net report is readable

All text of the printed report of Netlog SHALL have a contrast of at least 4.5:1 against white paper, from the dark and from the light theme. (WCAG 2.2 SC 1.4.3; issue #268.)

Tests: `tests/e2e/netlog.spec.mjs` ("report: prints the same readable colours …").

#### Scenario: Report with notes

- **WHEN** the operator prints the report with notes
- **THEN** the session line, the station table, and the time and text of each note have at least 4.5:1

#### Scenario: Report without notes

- **WHEN** the operator prints the report without notes
- **THEN** the session line, the station table and the hint that the notes are left out have at least 4.5:1

### Requirement: Printing keeps the theme of the screen

A print SHALL NOT change the theme on the screen. (Issue #268.)

Tests: `tests/e2e/netlog.spec.mjs` ("report: prints the same readable colours …").

#### Scenario: After a print from the dark theme

- **WHEN** the operator prints the report in the dark theme and the print dialog closes
- **THEN** the screen is still in the dark theme
