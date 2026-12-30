## MODIFIED Requirements

### Requirement: The page says when it did not load

If a script of Confirm, Notfunk or Netlog does not load, or if the page did not start after 8 s, a banner SHALL say four things: the browser could not load the page completely, the connection can be the cause, the operator reloads the page, and then the page works offline. Confirm and Notfunk SHALL say it in German. Netlog SHALL say it with its name, in the language of the browser.

Tests: no test.

#### Scenario: One file is missing

- **WHEN** a script of the page does not arrive
- **THEN** the operator sees the banner, not a page that does not react

#### Scenario: The text of the banner

- **WHEN** Confirm or Notfunk shows the banner
- **THEN** it says "Der Browser konnte das Tool nicht vollständig laden (Verbindung?). Bitte die Seite neu laden. Danach ist das Tool offline verfügbar."
- **AND** Netlog says "Der Browser konnte Netlog nicht vollständig laden (Verbindung?). Bitte die Seite neu laden. Danach ist Netlog offline verfügbar." / "The browser could not load Netlog completely (connection?). Reload the page. Then Netlog works offline."
