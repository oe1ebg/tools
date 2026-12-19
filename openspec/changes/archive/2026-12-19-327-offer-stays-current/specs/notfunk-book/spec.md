## ADDED Requirements

### Requirement: The offer follows the stored message

Before "Jetzt weiterleiten" opens the forwarding, it SHALL read the message again from the store, because another tab or window can forward it meanwhile. When a handover or a takeover is recorded, the offer SHALL go, open nothing, and the status line SHALL name what is recorded: a forwarding, a handover alone, or a takeover. A change loaded from another tab SHALL do the same. (Issue #327; SC 3.3.4, 4.1.3.)

Tests: `tests/e2e/notfunk.spec.mjs` ("two tabs: \"Jetzt weiterleiten\" …").

#### Scenario: Forwarded in another tab

- **WHEN** the operator saves the Eingang V1-001, another tab forwards V1-001 and this tab is not told, and the operator then activates "Jetzt weiterleiten" or presses Alt+W
- **THEN** no forwarding opens (the form stays an empty Eingang), the book has one forwarding of V1-001, and the status line says "V1-001 ist schon weitergeleitet." with no "Jetzt weiterleiten"

#### Scenario: The other tab tells

- **WHEN** another tab forwards V1-001 while the offer shows, and this tab is told of the change
- **THEN** the offer goes without a click, and the status line says "V1-001 ist schon weitergeleitet."

#### Scenario: Handed over in another tab

- **WHEN** another tab records the handover of V1-001 with its "übergeben" button while the offer shows
- **THEN** the offer goes, and the status line says "V1-001 ist schon übergeben."
