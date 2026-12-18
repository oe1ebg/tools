## ADDED Requirements

### Requirement: A restored draft follows the header

When a draft of a new message is restored, the frequency, the relay and the own post SHALL follow the current header, if they still have the default of the header that the draft was saved with. Typed values SHALL stay. A draft of an older version has no saved header: then no value SHALL follow. (Issue #299.)

Tests: `tests/notfunk-form.test.mjs` ("restored draft …"); `tests/e2e/notfunk.spec.mjs` ("restored draft: defaults follow …").

#### Scenario: Restore after another tab changed the header

- **WHEN** tab A has a draft with the default frequency `145,500`, the default post and a text, tab A is closed, tab B changes the frequency to `438,950` and "Für Stelle" to `S3`, and the operation is opened again in tab A
- **THEN** the form has `438,950`, "An" has `S3`, the text stays, no banner shows, and the saved message has `438.950`

#### Scenario: Restore without BroadcastChannel

- **WHEN** the browser has no `BroadcastChannel`, and the steps of "Restore after another tab changed the header" occur
- **THEN** the result is the same

### Requirement: A kept value is named after a restore

When a restored draft of a new message keeps a typed value, and the header changed for that field since the draft was saved, the banner "ENTWURF PRÜFEN" ("CHECK DRAFT") SHALL name the field, its value and the current header value. For an older draft, it SHALL name each value that differs from the header. (#299; SC 3.3.4.)

Tests: `tests/notfunk-form.test.mjs` ("restored draft …"); `tests/e2e/notfunk.spec.mjs` ("restored draft: a typed …", "… of an older …").

#### Scenario: Typed frequency kept after a restore

- **WHEN** the draft has the typed frequency `433,500` and a text, and the frequency of the operation changed to `438,950` while no tab showed the draft
- **THEN** after the restore the form keeps `433,500` and the text, and before any save the banner shows "ENTWURF PRÜFEN – Seit dieser Entwurf gesichert wurde, wurde der Einsatz geändert. Diese Angaben haben Sie selbst eingetragen; sie bleiben: Frequenz 433,500 (Einsatz: 438,950). Bitte vor dem Speichern prüfen." ("CHECK DRAFT – The operation changed after this draft was saved. You typed these values; they stay: frequency 433,500 (operation: 438,950). Check them before you save.")

#### Scenario: Older draft without a stored header

- **WHEN** a draft of an older version (no stored header) has the frequency `145,500`, and the operation has `438,950`
- **THEN** the form keeps `145,500` and the text, and the banner names "Frequenz 145,500 (Einsatz: 438,950)"
