## MODIFIED Requirements

### Requirement: Scopes of the token

After the logbooks the page SHALL read the scopes of the token. It SHALL name a missing `logbook:read` or `qso:read`, and scopes to write or delete as not necessary. If the page cannot read the scopes, it SHALL continue without a message.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("the token must be a v2 token …"); `tests/wavelog-import.test.mjs` ("logbooks and token scopes"). A missing `qso:read`: no test.

#### Scenario: Too many scopes

- **WHEN** the token also has `qso:write`
- **THEN** the page shows the logbooks and says "Note: the token also allows qso:write. The import does not need this…" / "Hinweis: Das Token erlaubt auch qso:write. Der Import braucht das nicht…"

#### Scenario: Missing scope

- **WHEN** the token has only `logbook:read`
- **THEN** the page says "Logbooks loaded, but the token lacks qso:read." / "Logbücher geladen, aber dem Token fehlt qso:read."

### Requirement: What arrived stays

The page SHALL store each page of QSOs when it arrives. After a cancelled or failed import these QSOs SHALL stay, and the summary of the callsigns SHALL include them. The page SHALL say how many were stored and that a new import completes it.

Tests: no test.

#### Scenario: Second page fails

- **WHEN** the first page with 1,000 QSOs is stored and the second one fails
- **THEN** the 1,000 QSOs can be used, and the message ends with "1000 QSOs are stored. Run the import again to complete it." / "1000 QSOs sind gespeichert. Den Import noch einmal starten, um ihn zu vervollständigen."

### Requirement: Errors say what to do

An error SHALL be in text and SHALL say what is wrong and, if the page knows it, what to do (WCAG 2.2 SC 3.3.1, 3.3.3, 4.1.3). At "Load logbooks" an error of the token or the address SHALL be next to its field, others in the status. During an import all errors SHALL be in the status.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("errors stay next to their field and nothing is imported", "a token without the needed scope is named in the message").

#### Scenario: Errors

- **WHEN** one of these events occurs at "Load logbooks"
- **THEN** the text is at this place:

| Event | Text | Place |
| --- | --- | --- |
| HTTP 401 | "Wavelog refused the token…" / "Wavelog hat das Token abgelehnt…" | token |
| scope missing (HTTP 403) | "The token lacks the scope logbook:read…" / "Dem Token fehlt das Recht logbook:read…" | token |
| HTTP 404 | "No Wavelog API found at this address…" / "Unter dieser Adresse gibt es keine Wavelog-API…" | address |
| no connection | "No connection to Wavelog. Check the address and your internet connection…" / "Keine Verbindung zu Wavelog. Adresse und Internet prüfen…" | status |
| answer is not JSON | "That answer is not from the Wavelog API." / "Diese Antwort stammt nicht von der Wavelog-API." | status |
