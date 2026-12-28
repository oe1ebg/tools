# notfunk-numbering: decisions

## Context

Several stations write logs without a connection, and the staff puts them together later. The number is what both sides say and write. The requirement is from #31: no gaps, no reuse, and no doubt with several stations.

## Decisions

### Station code and running number

`W1-007` is short enough to say on the air, and says which station has the message. The code makes the numbers of several devices different without a network. The alternative is one running number for the operation. It was rejected, because two devices without a connection would give the same number. The format of the code is open question 5 in `tools/notfunk/README.md`.

### Not the number of the staff

The staff has its own Geschäftszahl, and E-31 keeps the numbers of the Geschäftsbuch and of the Einsatztagebuch apart too. So the tool never calls the reference of the staff "Nr." or "GZ".

### The number is taken in the transaction of the save

Message, counter and effects on other messages are one transaction (`atomic()` in `tools/shared/js/storage.js`). So a failed save takes no number, and two tabs cannot take the same one. The alternative is to reserve the number when the form opens. It was rejected, because each discarded form would leave a gap, and a gap looks like a lost message. Thus the number in the form is only a preview.

### Counter and stored numbers, the higher one plus 1

The counter alone can be lost or be old after a restore. The stored messages alone do not know of a message that a restore left out. With both, no number comes back.

### The ID of the message makes a retry safe

If the answer of a save is lost, the same form is saved again with the same ID, and the tool finds the stored message. The alternative is to compare the content. It was rejected, because two messages with the same text are possible.

### A clash is reported and never corrected

A number that is on paper or was said on the air cannot change. So a message with a taken number is not written and is reported, both in a restore and in the move from the fallback storage.

## Consequences

- Two devices with the same code in one operation cannot be put together completely. The operator must give each device its own code.
- In the fallback storage without Web Locks (plain `http://`) two tabs can take the same number. This is a documented limit.
