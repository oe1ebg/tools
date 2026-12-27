# notfunk-numbering Specification

## Purpose

This capability covers the numbers of the messages in the Notfunk-Meldebuch, for example `W1-007`. The operator and the staff find a message by its number, on paper and on the air. So a number must mean one message for ever, also with several stations, two tabs, a failed save or a restored backup.

Scope: Notfunk. The number that the Meldesammelstelle gives to a message is a separate field, see [notfunk-messages](../notfunk-messages/spec.md). The rules for the storage are in [local-storage-recovery](../local-storage-recovery/spec.md). The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Format of a number

A message number SHALL be the station code, a hyphen and the running number with at least three digits. The running number SHALL count for each operation and station code on its own, and SHALL start at 1. (Issue #31.)

Tests: `tests/notfunk-numbering.test.mjs` ("format, parse, normalize", "numbers are sequential per prefix …").

#### Scenario: Numbers of one station

- **WHEN** a new operation with the code `W1` gets two messages
- **THEN** they are `W1-001` and `W1-002`

#### Scenario: More than 999 messages

- **WHEN** message 1000 of the code `W1` is saved
- **THEN** its number is `W1-1000`

### Requirement: A number is taken only by a save

A number SHALL be taken only when the message is stored. The message and the counter SHALL be stored together or not at all. A save that fails SHALL take no number.

Tests: `tests/notfunk-numbering.test.mjs` ("a failed save consumes no number").

#### Scenario: Save fails

- **WHEN** the storage refuses the save of the message that would be W1-002, and the operator saves again later
- **THEN** the message gets W1-002

### Requirement: The form shows the next number

The form of a new message SHALL show the next number as a preview, in "→ W1-008" and in "Speichern als W1-008" ("save as"). The preview SHALL NOT reserve the number. If another tab saves first, the message gets the number after that one.

Tests: `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV"). With two tabs: no test.

#### Scenario: Preview after a save

- **WHEN** W1-001 is the only message
- **THEN** the form shows "→ W1-002"

### Requirement: A number is never used again

The next number SHALL be the highest of the stored counter and the stored numbers of this code, plus 1. Deleted messages count. An edit SHALL keep the number. A counter that is lost SHALL NOT bring a number back. (Issue #31.)

Tests: `tests/notfunk-numbering.test.mjs` ("deleted (soft) and edited messages keep their numbers; …", "a lost counter …"); `tests/e2e/notfunk.spec.mjs` ("numbers, status, reply, edit, delete and CSV").

#### Scenario: The last message is deleted

- **WHEN** W1-003 is the last message and is deleted, and a new message is saved
- **THEN** the new message is W1-004

### Requirement: A retry does not number a message twice

When the operator saves the unchanged form again because the result of the first save was lost, the tool SHALL return the stored message. In this case the tool SHALL NOT take a second number. A second save that starts while the first one runs SHALL do nothing. (Issue #11.)

Tests: `tests/notfunk-integrity.test.mjs` ("a retry after a partial success …", "an id of another operation …"). A second save at the same time: no test.

#### Scenario: Save was stored, but the page reported an error

- **WHEN** W1-005 is stored, the page did not get the answer, and the operator saves again without a change
- **THEN** the operation still has one message with this content, W1-005

### Requirement: Two tabs never take the same number

Two tabs or windows that save at the same time SHALL get different numbers. This also holds for the fallback storage (localStorage), if the browser has Web Locks. Without Web Locks (a page on plain `http://`) two tabs in the fallback storage can take the same number. This limit is known.

Tests: `tests/storage.test.mjs` ("two instances on one storage (two tabs) …", "without a shared lock …"); `tests/notfunk-numbering.test.mjs` ("concurrent saves in one tab …").

#### Scenario: Save in two tabs

- **WHEN** W1-004 is the last number, and two tabs each save a new message
- **THEN** the two messages are W1-005 and W1-006

### Requirement: A restore never lowers a counter

After a restore the counter SHALL be at least the highest of these values:

- the stored counter
- the counter in the backup
- the stored numbers
- the numbers of the messages in the backup, also of those left out because they are damaged or their Bezug is missing

The restore itself is in [notfunk-backup](../notfunk-backup/spec.md).

Tests: `tests/notfunk-numbering.test.mjs` ("restore: counters never go down"); `tests/notfunk-integrity.test.mjs` ("applyBackup: …", "parseBackup leaves out …").

#### Scenario: Old backup

- **WHEN** the last message is W1-009, and the operator restores a backup that ends at W1-005
- **THEN** the next message is W1-010

#### Scenario: Message of the backup left out

- **WHEN** the operator restores a backup with W1-001 to W1-003 on a new device, and W1-003 is damaged and left out
- **THEN** the next message is W1-004

### Requirement: Gaps are shown

The summary of the book SHALL name each missing number below the highest one ("Lücke: W1-002", "gap"). It SHALL say "lückenlos" ("no gaps") only when no number is missing. Deleted messages are no gap. A save never makes a gap, but a restore that leaves out a message can.

Tests: `tests/notfunk-numbering.test.mjs` ("numberGaps"); `tests/notfunk-form.test.mjs` ("summary: …").

#### Scenario: Deleted message

- **WHEN** the operation has W1-001 to W1-003, and W1-002 is deleted
- **THEN** the summary says "lückenlos"

#### Scenario: Left out in a restore

- **WHEN** a backup with W1-001 to W1-003 is restored on a new device, and W1-002 is left out because it is damaged
- **THEN** the summary says "Lücke: W1-002"

### Requirement: The move from the fallback storage never renumbers

When records move from the fallback storage to IndexedDB, a message whose number is taken by another message SHALL stay in the fallback storage. Such a message SHALL be reported. The records that belong to it SHALL stay and be reported too. No message SHALL get a new number. The counter SHALL be at least the highest number that moved.

Tests: `tests/e2e/storage.spec.mjs` ("Notfunk migration: …"); `tests/storage.test.mjs` ("migration plan: a taken number stays …").

#### Scenario: Number taken on both sides

- **WHEN** IndexedDB has W1-001, and the fallback storage has another message W1-001 and a message W1-002
- **THEN** W1-002 moves, the other W1-001 stays in the fallback storage and is reported, and the next number is W1-003

### Requirement: A comment takes no number

An operator comment SHALL NOT take a number, SHALL NOT leave a gap and SHALL NOT change the next number that the form shows. The station code SHALL stay changeable while the operation has comments and no message. (Issue #352.)

Tests: `tests/notfunk-comments.test.mjs`; `tests/e2e/notfunk.spec.mjs` ("comment: "!" in Von …").

#### Scenario: Comment between two messages

- **WHEN** W1-001 is saved, then a comment, then a message
- **THEN** the form shows "→ W1-002" before and after the comment, the message gets W1-002, and the summary says "2 Meldungen" with no gap

#### Scenario: The form of a comment

- **WHEN** the form is a comment
- **THEN** it shows "ohne Nummer" ("without a number") and the save button says "Kommentar speichern" ("save comment")
