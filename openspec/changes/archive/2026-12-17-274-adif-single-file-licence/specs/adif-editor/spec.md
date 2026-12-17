## ADDED Requirements

### Requirement: Licence texts in the single file

`adif-editor.html` SHALL contain the full licence text of the third-party code in it, at the end of the help. The text SHALL open with the keyboard. The page on the web server SHALL NOT show it. (WCAG 2.1.1; issue #274.)

Tests: `tests/adif.test.mjs` ("editor single-file bundle …"); `tests/e2e/offline.spec.mjs` ("… the licence text opens …"); `tests/e2e/deploy.spec.mjs` ("adif-editor.html can be embedded …").

#### Scenario: Open the licence text with the keyboard

- **WHEN** the operator opens the saved `adif-editor.html` from a disk without a network, opens the help with "?", goes to the licence text with Tab and presses Enter
- **THEN** the full licence text of Bootstrap is visible

#### Scenario: Editor in a frame

- **WHEN** another page shows `adif-editor.html` in a frame, and the operator opens the licence text in the help
- **THEN** the text is visible in the frame, and the editor works as before after the help closes

#### Scenario: Page on the web server

- **WHEN** the operator opens the help of the page on the web server
- **THEN** the help has no licence text

### Requirement: Language of the licence texts

The label of a licence text SHALL be "Lizenztext bootstrap" / "Licence text bootstrap". The text itself SHALL stay in English and SHALL be marked as English. (WCAG 3.1.2; issue #274.)

Tests: `tests/adif.test.mjs` ("editor single-file bundle …"); `tests/e2e/offline.spec.mjs` ("… the licence text opens …").

#### Scenario: Language of the label

- **WHEN** the operator opens the help in German or in English
- **THEN** the label is "Lizenztext bootstrap" in German and "Licence text bootstrap" in English, and the licence text is the same English text
