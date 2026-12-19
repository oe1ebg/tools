## ADDED Requirements

### Requirement: A refused forwarding is shown above the list

A refused forwarding SHALL also be said in the status line above the list, added to it: an offer "Jetzt weiterleiten" there stays. When the form status line is out of the screen, that line SHALL scroll into view, without a focus move. Both texts SHALL go when the form is empty and no edit is open. (Issue #328; SC 3.3.1, 4.1.3.)

Tests: `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: a refused forwarding is shown above the cards"); `tests/e2e/notfunk.spec.mjs` ("forward from the status line …").

#### Scenario: Refusal on a phone

- **WHEN** the form has input on a phone, and the operator taps "Weiterleiten" on a card of the book or in the opened message
- **THEN** the status line above the list says "<number> nicht weitergeleitet: …" inside the screen, and the input stays

#### Scenario: Refusal goes with the input

- **WHEN** a forwarding was refused, and the operator then clears the form, saves or discards
- **THEN** neither status line says "nicht weitergeleitet"

#### Scenario: Offer stays

- **WHEN** the status line offers "Jetzt weiterleiten" for V1-004, and a forwarding of V1-003 is refused
- **THEN** the offer is still there, and Alt+W still applies to V1-004
