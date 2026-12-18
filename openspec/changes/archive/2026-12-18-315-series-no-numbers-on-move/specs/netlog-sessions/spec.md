## MODIFIED Requirements

### Requirement: An ad-hoc session joins a series later

The series select of a session row SHALL move a session into a series. The session SHALL keep its identity, rounds, participants, notes and history. A screen reader SHALL hear "{name}: Serie geändert" ("{name}: series changed"). It SHALL be one undo step of the session. (Issue #68.)

Tests: `tests/netlog-ops.test.mjs` ("series: number suggested, …"); `tests/e2e/netlog.spec.mjs` ("ad-hoc session mid-net …").

#### Scenario: Ad-hoc session into a new series

- **WHEN** an ad-hoc session with the stations OE0QXB and OE0QXC is moved into the new series "Fictional evening net"
- **THEN** it is "Fictional evening net #1", and it opens with the same two stations and notes

## ADDED Requirements

### Requirement: A session moved into a series gets the number of a new session

A session moved into another series SHALL get the number that a new session of that series gets, also when it had a number before: the next number, or none for a series with "no numbers". A number given in the same step SHALL be kept. (Issue #315.)

Tests: `tests/netlog-ops.test.mjs` ("series: a session moved into a series with no numbers gets none; …"); `tests/netlog-model.test.mjs` ("session numbers in a series: …").

#### Scenario: Into a series with no numbers

- **WHEN** an ad-hoc session is moved into the series "Irregular net" with "no numbers"
- **THEN** it has no number, and it is shown as "Irregular net" without "#"
