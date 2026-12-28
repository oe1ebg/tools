# confirm-log-cards Specification

## Purpose

This capability covers the log of Confirm on a phone. Operators log in the field on small screens. So a row must be readable without sideways scrolling, with its row actions beside the callsign, and must stay a table for screen readers. Scope: Confirm.

## Requirements

### Requirement: Log rows as cards on a phone

Below 641 CSS px, Confirm SHALL show each row of the log as a card. The first line of the card SHALL have the time, the number, the callsign and the two row actions ("Bearbeiten", ✕). The other columns SHALL be below with their names, and the card SHALL leave out empty columns. The page and the table SHALL NOT scroll sideways at 360 px. (WCAG 1.4.10; issue #108 B1, #252.)

Tests: `tests/e2e/cards.spec.mjs` ("Confirm on a phone: …").

#### Scenario: A check-in on a 360 px phone

- **WHEN** a log with check-ins is open on a 360 px wide screen
- **THEN** the callsign and both row actions of a check-in are on one line inside the screen, and "Notiz" shows its name

### Requirement: Phone cards stay a table

The log SHALL stay a table for assistive technology on a phone, with its column headers. (WCAG 1.3.1; issue #108 B1.)

Tests: `tests/e2e/cards.spec.mjs` ("Confirm on a phone: …").

#### Scenario: Table for screen readers

- **WHEN** a screen reader reads the log on a phone
- **THEN** it finds a table with the column header "Rufzeichen" and one row per log line plus the header row
