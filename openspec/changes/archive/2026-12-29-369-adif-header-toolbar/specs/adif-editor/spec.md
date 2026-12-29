## ADDED Requirements

### Requirement: The toolbar in two groups

The toolbar SHALL have two named groups (`role="group"`): the log and the export. "tools" SHALL be in no group, after the export group. The groups SHALL have more room between them than inside. Every control SHALL stay visible. From 768 px an icon SHALL stand before the text of "add file(s)", the exports and "tools". The toolbar SHALL NOT need more rows than `design.md` records. (WCAG 1.3.1, 2.4.3; #369.)

Tests: `tests/e2e/adif.spec.mjs` ("toolbar: …").

#### Scenario: Two named groups

- **WHEN** the editor is open in English or in German
- **THEN** a screen reader finds the groups "log" / "Log" (add files, new, clear, column order, summary) and "export" / "Export" (file name and the four exports), and every control of the toolbar is visible

#### Scenario: Rows of the toolbar

- **WHEN** the window is 1728, 1440, 1024, 768, 390 or 320 px wide, with or without a log, in either language
- **THEN** the toolbar has no more rows than the table of accepted rows in `design.md`
