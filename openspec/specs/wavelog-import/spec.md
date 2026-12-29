# wavelog-import Specification

## Purpose

The page brings the QSOs of one Wavelog logbook into this browser, so that Netlog can offer name, QTH, grid and "already worked" without a network. The operator starts each request. Nothing in Wavelog changes.

Scope: the page `tools/wavelog-import/`, which needs a network. The callsign lists and their dialog are in [callsign-store](../callsign-store/spec.md). The fields of the Wavelog API are in `tools/wavelog-import/README.md`. The reasons for the design are in `design.md` of this capability.

Open, not a rule of this spec (conflicts 30 to 32 of the change `246-baseline-sota-wavelog`):

- "Cancel" or the time limit, while an answer arrives, gives the message of a wrong answer
- "Cancel" during a wait after HTTP 429 works only after the wait
- "Import" does not check the token again, so after a complete import it sends a request without a token

## Requirements

### Requirement: Requests only after a click

The page SHALL send requests to a Wavelog instance only after a press of "Load logbooks" / "Logbücher laden" (or Enter in its form) or "Import" / "Importieren". It SHALL send only to the address that the operator entered, and only to read. It SHALL NOT change anything in Wavelog. A new request SHALL need a change of this spec.

Tests: `tests/deploy-headers.test.mjs` ("the Wavelog import page may reach any https host …"); `tests/e2e/wavelog-import.spec.mjs` ("the token must be a v2 token …").

#### Scenario: Open the page

- **WHEN** the address is kept from the visit before and the operator opens the page
- **THEN** the page sends nothing to the instance

#### Scenario: All requests

- **WHEN** the operator uses each function of the page
- **THEN** it sends only these requests to the instance, all with `GET`:

| Request | Scope of the token | Started by |
| --- | --- | --- |
| `api/v2/logbook` | `logbook:read` | "Load logbooks" |
| `api/v2/token` | — | "Load logbooks", after the logbooks |
| `api/v2/qso`, page by page | `qso:read` | "Import" |

### Requirement: Address of the instance

The page SHALL accept an address with `https://`, and with `http://` only for `localhost`, `127.0.0.1` and `[::1]`. It SHALL refuse an address with a user name or a password. It SHALL remove `/api` or `/api/v2` at the end, a query and a fragment. The error SHALL be next to the field (WCAG 2.2 SC 3.3.1).

Tests: `tests/wavelog-import.test.mjs` ("wavelogBase: https, localhost http, …"); `tests/e2e/wavelog-import.spec.mjs` ("errors stay next to their field and nothing is imported").

#### Scenario: Addresses

- **WHEN** the operator enters one of these
- **THEN** the page uses the address in the second column:

| Entered | Used |
| --- | --- |
| `https://wl.example.org/wavelog/api/v2` | `https://wl.example.org/wavelog/` |
| `http://localhost:8080` | `http://localhost:8080/` |
| `http://wl.example.org` | none: "That is no usable address…" / "Das ist keine brauchbare Adresse…" |
| `https://user:pw@wl.example.org` | none, the same error |
| nothing | none: the browser shows its own message for a required field |

### Requirement: The address is kept

The page SHALL keep a valid address in this browser when the operator leaves the field. It SHALL be the address that Netlog opens with its "Wavelog" link at a station (stored as `oe1ebg-netlog-wavelog`). An empty field SHALL remove it.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("the address is saved on this page …"). To remove it: no test.

#### Scenario: Address for Netlog

- **WHEN** the operator enters `https://wl.example.org` and leaves the field
- **THEN** a station in Netlog has the link "Wavelog ↗" to `https://wl.example.org/`

### Requirement: Only a v2 token

"Load logbooks" SHALL send nothing if the token field is empty or the token does not start with `wl2_`. For a token without `wl2_` the error next to the field SHALL say where the operator gets a v2 token (WCAG 2.2 SC 3.3.3).

Tests: `tests/e2e/wavelog-import.spec.mjs` ("the token must be a v2 token (wl2_…): refused before any request; extra scopes are pointed out"). The empty field, and one with only blanks: no test.

#### Scenario: Old key

- **WHEN** the operator enters a v1 key and presses "Load logbooks"
- **THEN** the page sends nothing, and the error is "That is not an API v2 token: v2 tokens start with wl2_…" / "Das ist kein API-v2-Token: v2-Token beginnen mit wl2_…"

#### Scenario: No token

- **WHEN** the token field is empty and the operator presses "Load logbooks"
- **THEN** the page sends nothing, and the browser shows its own message for a required field, in its own language
- **AND** the page adds no text

#### Scenario: Only blanks

- **WHEN** the token field has only blanks
- **THEN** the page sends nothing, and the error is "Enter the API v2 token." / "Das API-v2-Token eintragen."

### Requirement: The token is not stored

The token SHALL be only in its input field. The page SHALL NOT write it to a storage of the browser, an address, a message or a backup. After the page is loaded again, the field SHALL be empty.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; token not kept; …"; localStorage). Other places: no test.

#### Scenario: After an import

- **WHEN** an import is complete
- **THEN** the token is in no storage of the browser

### Requirement: The token is cleared after a complete import

After a complete import the page SHALL clear the token field and SHALL say so. After a cancelled or failed import it SHALL keep the token in the field, so that the operator can start again (WCAG 2.2 SC 3.3.7).

Tests: `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; token not kept; …"). After a failure: no test.

#### Scenario: Line breaks during the import

- **WHEN** the second page of QSOs does not arrive
- **THEN** the token is still in the field

### Requirement: Scopes of the token

After the logbooks the page SHALL read the scopes of the token. It SHALL name a missing `logbook:read` or `qso:read`, and scopes to write or delete as not necessary. If the page cannot read the scopes, it SHALL continue without a message.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("the token must be a v2 token …"); `tests/wavelog-import.test.mjs` ("logbooks and token scopes"). A missing `qso:read`: no test.

#### Scenario: Too many scopes

- **WHEN** the token also has `qso:write`
- **THEN** the page shows the logbooks and says "Note: the token also allows qso:write. The import does not need this…" / "Hinweis: Das Token erlaubt auch qso:write. Der Import braucht das nicht…"

#### Scenario: Missing scope

- **WHEN** the token has only `logbook:read`
- **THEN** the page says "Logbooks loaded, but the token lacks qso:read." / "Logbücher geladen, aber dem Token fehlt qso:read."

### Requirement: One logbook with all its stations

An import SHALL read one logbook that the operator selects, with the QSOs of all its station locations. The page SHALL show how many locations the logbook has. For a logbook without a location it SHALL send nothing and SHALL say why.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; …"). No location: no test.

#### Scenario: Logbook with two locations

- **WHEN** the logbook "Contest" has two station locations
- **THEN** the choice is "Contest (2 station locations)" / "Contest (2 Stationsstandorte)", and the import asks for both

### Requirement: Properties of each request

Each request SHALL have the token as a bearer token in the header. It SHALL NOT send cookies or a referrer. It SHALL stop after 30 s.

Tests: `tests/wavelog-import.test.mjs` ("request: bearer token, no cookies/referrer, query built, JSON returned", "errors: API code and scope, HTTP status, network, timeout, abort, not JSON").

#### Scenario: Instance does not answer

- **WHEN** the instance does not start to answer for 30 s
- **THEN** the message has "Wavelog did not answer in time." / "Wavelog hat nicht rechtzeitig geantwortet."

### Requirement: Wavelog limits the requests

After HTTP 429 the page SHALL wait for the seconds in `Retry-After`, from 1 to 60 s, and SHALL then send the request again. It SHALL wait 5 s if the header is missing, 0 or not a number. It SHALL do this at most 3 times for one request. During an import it SHALL say how long it waits.

Tests: `tests/wavelog-import.test.mjs` ("429: waits Retry-After (capped), then succeeds; gives up after three retries"). The 5 s and the message: no test.

#### Scenario: Wait

- **WHEN** Wavelog answers a page of an import with 429 and `Retry-After: 20`
- **THEN** the page says "Wavelog asks to wait 20 s…" / "Wavelog bittet um 20 s Wartezeit…" and continues after 20 s

#### Scenario: Fourth refusal

- **WHEN** the same request gets 429 four times
- **THEN** the import stops with "Wavelog limits the requests. Wait a moment and try again." / "Wavelog begrenzt die Abfragen. Kurz warten und noch einmal versuchen."

### Requirement: Pages of an import

An import SHALL read the complete logbook in pages of 1,000 QSOs until Wavelog says that there are no more. It SHALL stop with an error after 2,000 pages, if there are more.

Tests: `tests/wavelog-import.test.mjs` ("qsos: pages until has_more is false, stations joined, per_page clamped"); `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; …").

#### Scenario: More than 2 million QSOs

- **WHEN** Wavelog still has more after 2,000 pages
- **THEN** the message has "Too many QSOs for one import (limit 2 million)." / "Zu viele QSOs für einen Import (höchstens 2 Millionen).", and the QSOs that arrived stay

### Requirement: Progress and cancel

During an import the page SHALL show a bar and the number of stored QSOs of the total. "Cancel" / "Abbrechen" SHALL stop the import. While it runs, the logbook, "Load logbooks" and "Import" SHALL be disabled.

Tests: `tests/wavelog-import.test.mjs` ("errors: API code and scope, HTTP status, network, timeout, abort, not JSON"; the client). The page: no test.

#### Scenario: Second page stored

- **WHEN** 2,000 of 4,500 QSOs are stored
- **THEN** the status is "2000 of 4500 QSOs stored…" / "2000 von 4500 QSOs gespeichert…"

### Requirement: What arrived stays

The page SHALL store each page of QSOs when it arrives. After a cancelled or failed import these QSOs SHALL stay, and the summary of the callsigns SHALL include them. The page SHALL say how many were stored and that a new import completes it.

Tests: no test.

#### Scenario: Second page fails

- **WHEN** the first page with 1,000 QSOs is stored and the second one fails
- **THEN** the 1,000 QSOs can be used, and the message ends with "1000 QSOs are stored. Run the import again to complete it." / "1000 QSOs sind gespeichert. Den Import noch einmal starten, um ihn zu vervollständigen."

### Requirement: Import again

A new import of the same logbook SHALL replace a QSO that is stored already and SHALL NOT add it a second time. A QSO that was deleted in Wavelog SHALL stay in this browser until the operator erases the logbook.

Tests: `tests/wavelog-import.test.mjs` ("store: re-import upserts by Wavelog id, summary is a source of its own, erase removes QSOs too"). Deleted QSOs: no test.

#### Scenario: Name corrected in Wavelog

- **WHEN** the operator changes the name of a QSO in Wavelog and imports again
- **THEN** the QSO is there one time, with the new name

### Requirement: Stored data of a QSO

For each QSO the page SHALL store the callsign, the date and time in UTC, the band, the mode, the name, the QTH and the grid. The mode SHALL be the submode if there is one. The page SHALL leave out a QSO without an ID or a callsign.

Tests: `tests/wavelog-import.test.mjs` ("QSO mapping: id, call, date/time, submode wins, grid upper case, unusable ones refused").

#### Scenario: SSB with a submode

- **WHEN** a QSO has the mode SSB and the submode USB
- **THEN** the page stores USB

### Requirement: Summary for each callsign

Each callsign, without additions such as `/P`, SHALL have one entry in the callsign lists. The entry has the newest name, QTH and grid that are not empty. The entry also has a note with the number of QSOs and the date of the last one. Netlog SHALL show it without a network.

Tests: `tests/wavelog-import.test.mjs` ("summary: count, last date, latest non-empty name/QTH/grid"); `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; …").

#### Scenario: Newest QSO without a QTH

- **WHEN** OE0QXA has a QSO with the QTH Wien on 2026-01-01, and OE0QXA/P has one without a QTH on 2026-03-01
- **THEN** the entry of OE0QXA has the QTH Wien and the note "2 QSO, 2026-03-01"

### Requirement: Not in a backup

The imported QSOs and their summary SHALL NOT be in a backup of a tool. The page SHALL say so.

Tests: no test.

#### Scenario: New device

- **WHEN** the operator restores a Netlog backup on another device
- **THEN** the imported logbook is not there, and the operator can import it again

### Requirement: Imported logbooks on the page

The page SHALL list the imported logbooks with the instance, the name, the number of callsigns and the date of the import. "Manage callsign lists…" / "Rufzeichenlisten verwalten…" SHALL open the dialog that all tools share.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; token not kept; Netlog reads the result; erase").

#### Scenario: One logbook

- **WHEN** "Contest" of wl.example.org with 3 callsigns was imported on 2026-12-17
- **THEN** the list has "Wavelog wl.example.org – Contest" and "3 callsigns · 2026-12-17" / "3 Rufzeichen · 2026-12-17"

### Requirement: Erase a logbook

"Erase permanently" / "Endgültig löschen" SHALL ask first, and the question SHALL say that this cannot be undone and that Wavelog does not change (WCAG 2.2 SC 3.3.4). Then it SHALL erase all QSOs and the summary of this logbook from this browser.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; …"); `tests/wavelog-import.test.mjs` ("store: re-import upserts by Wavelog id, …"). The answer "no": no test.

#### Scenario: Operator refuses

- **WHEN** the operator refuses the question
- **THEN** the logbook stays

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

### Requirement: Browser without IndexedDB

Without IndexedDB the page SHALL say that this browser cannot store the QSOs, and "Import" SHALL send nothing.

Tests: no test.

#### Scenario: Storage not available

- **WHEN** the browser has no IndexedDB
- **THEN** the list says "The callsign store needs IndexedDB, which this browser does not offer." / "Der Rufzeichen-Speicher braucht IndexedDB, das dieser Browser nicht bietet."

### Requirement: German and English

The page SHALL start in the kept language, otherwise in German for a German browser and in English for all others. DE/EN SHALL change the page. A message in the status SHALL stay in its language.

Tests: `tests/e2e/wavelog-import.spec.mjs` ("import a logbook page by page; …"; the choice of logbooks). The kept language: no test.

#### Scenario: Switch to English

- **WHEN** the logbooks are loaded and the operator presses EN
- **THEN** the choice says "2 station locations" in place of "2 Stationsstandorte"
