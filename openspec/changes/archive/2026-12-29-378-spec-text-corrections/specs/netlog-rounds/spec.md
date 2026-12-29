## MODIFIED Requirements

### Requirement: My state in the round

The bar of the tabs SHALL always have one line about the operator. The line SHALL have the texts in the scenarios, or else the progress "{done} von {all} waren dran" / "{done} of {all} have spoken". When it is my turn or I am next, the tab of the notes SHALL be marked too. The line and the panel SHALL keep their size while the net runs. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("running a round: NCS first, …", ""." moves the net on; …").

#### Scenario: I am next

- **WHEN** the own station OE0QXA is the next speaker
- **THEN** the line shows "▶ Du bist als Nächstes dran" / "▶ You are next"

#### Scenario: My turn

- **WHEN** OE0QXA, the own station, is on air
- **THEN** the line shows "🎙 Du bist jetzt dran" / "🎙 Your turn now"

#### Scenario: After the net control

- **WHEN** in central control OE0QXB is on air, the net control is next, and OE0QXA, the own station, comes after it
- **THEN** the line shows "Du kommst nach der Rundenleitung" / "You come after the NCS"
