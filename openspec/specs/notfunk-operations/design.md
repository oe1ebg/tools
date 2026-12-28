# notfunk-operations: decisions

## Context

An operation ("Einsatz") is the log of one station for one event. The operator, the frequency and the post change while messages come in. The requirements are from #31 and, for exercises, #186.

## Decisions

### The header gives start values, and each message keeps its own copy

A message must say later who took it and on which frequency, so it keeps the values of its save. The alternative is to look them up in the operation. It was rejected, because a change of shift would then change all messages before it.

### One station code for each device or station

The code is the first part of each number. With a code of its own, each station can number without a network, and the logs can be put together later without a clash. For this reason the code does not change after the first message. See [notfunk-numbering](../notfunk-numbering/design.md).

### An own post besides the callsign

The operator writes for a post, for example "Stab". This post is the addressee of almost all incoming messages and the sender of almost all outgoing ones. With "Für Stelle" it does not have to be typed each time. An own callsign of the station (a club station, for example) is a separate field, because it is not the operator.

### A new message is saved only with the header as stored

The number, the operator and the defaults of a message come from the header, and another tab can change it at any time. So the save checks in its own transaction that the operation still has the `updated` that the tab has read. If not, the save writes nothing. The tab takes the stored header over and saves again, without a question: the untouched fields follow, and typed text stays. A broadcast only makes the display current earlier. (#282.)

One alternative is to read the operation again before each save. It was rejected, because another tab can write between the read and the save. Another alternative is that only one tab can write, as in Confirm. It was rejected, because two tabs that both save messages are in use here, and each number is safe already.

### The panel and "Rückgängig" write only what this tab changed

A tab cannot know if the operator wants the other values that it shows, so it stores only the fields that were changed in it. "Rückgängig" puts a field back only while it still has the value that this tab stored. The alternative is a copy of all fields from the opening of the panel. It was rejected, because it takes back the changes of another tab. If two tabs change the same field, the later change wins, because both are deliberate.

### Exercise is a mark of the whole operation

An exercise is the whole operation, not one message, and a mark for each message could be forgotten. The mark can change at any time, because it is easy to forget it at the start. The alternative is to write "ÜBUNG" into the text. It was rejected, because the text must stay verbatim (ÖVSV Notfunk-Konzept § 6.7). Also, what is said on the air before and after the text is not part of the message. So the page only reminds the operator.

The words stand next to the mark, so it does not depend on colour. The reminder belongs to the description of the Inhalt and is no live region. A screen reader says it when the field gets the focus, and not while the operator types.

### The exercise mark needs no new format

An operation without the field reads as "no exercise". So there is no migration, the backup stays at version 1, and an older app restores a newer backup and ignores the field.

### A default Leitstelle besides "Für Stelle"

"Für Stelle" is the addressee of the Eingänge. The Leitstelle is who a Verbindungsstation passes them on to. The owner decided that the two are separate, and that the default Leitstelle is optional (#326). It has four flat fields (An, Funkstelle, frequency, relay). The alternative is one field with an object. It was rejected, because the panel, "Rückgängig" and the merge of two tabs work for each field. Two tabs that change different parts would overwrite each other.

An operation without the fields has no default, so there is no migration and the backup stays at version 1, as for the exercise mark. A field that was never set is missing, and a field that the operator cleared is empty: a restore needs this difference ([notfunk-backup](../notfunk-backup/design.md)). The default only fills in the form, so it is not on printouts or in the CSV: each forwarding has its own An and way.

### Nothing is erased

Archive and trash are only marks. The records of emergency traffic are to be kept for at least 10 years (ÖVSV Notfunk-Konzept), so the tool has no action that destroys them.

## Consequences

- A person who wants to free the storage must delete the data of the site in the browser.
- The operator must change the header at a change of shift. The tool cannot know it.
- Without BroadcastChannel a tab can show an old header until its next save or change of the header.
