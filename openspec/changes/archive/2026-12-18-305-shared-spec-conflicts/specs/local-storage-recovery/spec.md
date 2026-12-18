## MODIFIED Requirements

### Requirement: A deletion can be undone

"Löschen" ("delete") of a record in Confirm, Notfunk or Netlog, of a callsign list or of a place list SHALL only mark it as deleted, and the operator SHALL be able to restore it. "Endgültig löschen" ("erase") and "Alle Netlog-Daten endgültig löschen…" remove data for good and SHALL ask first (WCAG 2.2 SC 3.3.4).

Tests: `tests/callsign-store.test.mjs` ("soft delete hides …"); `tests/places.test.mjs` ("store: stable …"). Confirm and Notfunk: see their specs.

#### Scenario: Wrong message deleted

- **WHEN** the operator deletes a message in Notfunk by mistake
- **THEN** the message is in the "Papierkorb" ("bin") and can be restored
