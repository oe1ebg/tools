# notfunk-messages: decisions

## Context

The log must be complete and verbatim, and the authorities can ask for it (ÖVSV Notfunk-Konzept § 6.7). The requirements are from #31. The steps are from a note about the handover of messages (October 2026).

## Decisions

### Status in the words of the direction

An incoming message goes from the radio to the staff, an outgoing one from the staff to a station. "Übergeben" and "übertragen" are different acts, so they have different words. The stored keys are the same for both (`forwarded`, `acknowledged`), so older data can still be read.

### No step means that an order was carried out

The radio station knows only that a message arrived. The page says so, because "erledigt" ("done") could be misread by the staff.

### Steps do not go back

A step is something that happened at a time. The alternative is to let the operator remove one. It was rejected, because then the log would say less than it did before. "Beantwortet" is apart from the order, because a reply often goes out before somebody writes down the handover.

### The page offers only the next step

One button in the row is fast and leaves no choice to think about during an operation.

### Failed attempts are no status

"No answer" does not bring the message further, but it must be in the log.

### Edit with history, delete without erasing

The complete records of § 6.7 need the old text. So an edit keeps the version before it, and a delete is only a mark. A deleted message keeps its number, see [notfunk-numbering](../notfunk-numbering/design.md).

### Reply and forwarding are stored with their effect

The reply and "beantwortet" of the other message, or the forwarded message and "übergeben", are one transaction. Otherwise a failure between them would leave a log that contradicts itself. Forwarding is the work of a Verbindungsstation (#185): the text, the sender and the origin stay, and only the way is new.

### The reference of the staff is not a number

E-31 has separate numbers for the Geschäftsbuch and the Einsatztagebuch. The reference of the Meldesammelstelle serves only to match the two lists. The alternative is to take it as the number of the message. It was rejected, because the reference comes later, or never.

### Two tabs: compare and refuse

The tool writes each change only on the version that the tab has read (`updated`). The alternative is that the last one wins. It was rejected, because a handover recorded in one tab would disappear with an edit in the other one. After a conflict the tab sends only the changed fields, so both changes stay.

### A draft is not a message

It has no number and is not in the book, because a half sentence is no traffic. Two tabs with two drafts for one operation must ask, because the tool cannot know which one is right. The same input in both tabs is one draft: both store it again when the header changes, and there is nothing to choose. An edit draft from an old version does not say on which version it was based, so the operator checks it first.

The form shows only when the draft of its operation is in it (#335). The alternative is to show the form at once and fill in the draft only when nothing is typed yet. It was rejected, because the stored draft does not show when the operator types first. The stored draft comes back later as a conflict with another tab that does not exist. A draft that cannot be read does not keep the form closed. The tool protects it like the draft of another tab.

### An update waits

A reload while the draft cannot be stored would lose the input. So the update waits for the choice of the operator.

### A forwarding starts from the last one

A Verbindungsstation nearly always passes on to the same Leitstelle. So a forwarding takes An (when the Eingang was for the own post) and the way on from the last forwarding of the operation (#201). The first forwarding of an operation has no last one, so it takes both from the default Leitstelle of the operation, if there is one (#326). The last forwarding ranks above the default, because it is what the operator did last. The two are never mixed. The addressee of the Eingang ranks above both. The frequency and the relay of the default are one way. A frequency without a relay is direct, and does not get the relay of the operation. The tool reads the default when the forwarding starts, so a later change does not touch a form that is open.

A forwarding never replaces typed input. It does nothing and says to save or discard first, because an undo that the save of the forwarding clears loses the typed message. After a forwarding is saved, the next form is on the receiving side again (the direction and the way of the forwarded Eingang).

### An operator comment is a record of the messages store

A comment (`kind: 'comment'`) is stored with the messages, so it has their transactions, revisions, drafts, trash and backup with no schema change. It has no prefix, seq or number, so it never takes or blocks a number. The cost: each reader of the store must split the kinds. `splitEntries()` in `js/model.js` is the one place. The page keeps `state.msgs` and `state.comments` apart (#352).

## Consequences

- A wrong step stays in the log. The operator can correct it only with a remark.
- The view lists only a part of each Fassung. The backup has all of it.
