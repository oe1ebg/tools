# notfunk-operations: decisions

## Context

An operation ("Einsatz") is the log of one station for one event. The operator, the frequency and the post change while messages come in. The requirements are from #31 and, for exercises, #186.

## Decisions

### The header gives start values, and each message keeps its own copy

A message must say later who took it and on which frequency, so it keeps the values of its save. Alternative: look them up in the operation. Rejected: a change of shift would then change all messages before it.

### One station code for each device or station

The code is the first part of each number. With a code of its own, each station can number without a network, and the logs can be put together later without a clash. For this reason the code does not change after the first message. See [notfunk-numbering](../notfunk-numbering/design.md).

### An own post besides the callsign

The operator writes for a post, for example "Stab". This post is the addressee of almost all incoming messages and the sender of almost all outgoing ones. With "Für Stelle" it does not have to be typed each time. An own callsign of the station (a club station, for example) is a separate field, because it is not the operator.

### Exercise is a mark of the whole operation

An exercise is the whole operation, not one message, and a mark for each message could be forgotten. The mark can change at any time, because it is easy to forget it at the start. Alternative: write "ÜBUNG" into the text. Rejected: the text must stay verbatim (ÖVSV Notfunk-Konzept § 6.7), and what is said on the air before and after it is not part of the message. So the page only reminds the operator.

The words stand next to the mark, so it does not depend on colour. The reminder belongs to the description of the Inhalt and is no live region: a screen reader says it when the field gets the focus, and not while the operator types.

### The exercise mark needs no new format

An operation without the field reads as "no exercise". So there is no migration, the backup stays at version 1, and an older app restores a newer backup and ignores the field.

### Nothing is erased

Archive and trash are only marks. The records of emergency traffic are to be kept for at least 10 years (ÖVSV Notfunk-Konzept), so the tool has no action that destroys them.

## Consequences

- Who wants to free the storage must delete the data of the site in the browser.
- The operator must change the header at a change of shift; the tool cannot know it.
