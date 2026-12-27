# notfunk-backup: decisions

## Context

The data is only in this browser. A backup keeps it, moves it to another device, and brings the logs of several stations together. The limits are from #15.

## Decisions

### The backup is read from the storage

The tab can be older than the storage, if another tab has changed it. Only if the storage cannot be read, the state of the tab is better than nothing, and the page says so.

### "Started", not "saved"

The browser does not tell the page if a download arrived. So the page says only that it started, and the state in the header is never green or "ok".

### Refuse a file with a wrong identity, leave out a damaged record

If the IDs or numbers of a file contradict each other, no part of it can be trusted, so nothing is written. If one message has a damaged field, the others are still worth more than nothing. The page lists what was left out, because a silent loss would be worse than a refusal.

### The newer version wins, in one transaction

A backup is often older than the log. An edit or a delete after the backup must not go back. The decision is made on the data at the moment of the write, so a save in another tab is not lost.

### The header of a stored operation stays

A restore brings messages. The name, the exercise mark and the other fields on the device belong to the operator who works there now.

The default Leitstelle is the one exception (#326): the owner decided that it is part of the merge. It is taken only if the stored operation never had one, because then nobody on the device has decided about it. All four fields come together, so two Leitstellen are never mixed. If one was set or cleared on the device, the backup does not change it. A default that was typed and taken back with "Rückgängig" counts as cleared.

### Limits with a way out

The limit of 50 MiB is about ten times an operation with 5,000 messages and their Fassungen. It stops a wrong file before the browser reads it. There is no limit for the length of a text in a file, because a backup that the tool wrote must be restored again.

What the tool writes must be restorable, so a larger backup is written in parts, and the parts are restored only together. A backup that does not fit in a set is refused before the first download, never written in part. The contract is shared with Confirm: [backup-parts](../backup-parts/spec.md). The format is in `tools/notfunk/README.md`, "Resource limits".

### No backup time for parts

The browser can block several downloads, so the page cannot know if the set is complete. It asks the operator to check, and the button in the header still counts the messages as not saved.

### Version 2 only with an operator comment

An older version reads every record of `messages` as a message. A comment would break its book, its counts and its numbering. The version check that it has already refuses a newer file as a whole. So a backup with a comment is version 2, in every part of a set. A backup without a comment stays version 1, so files without comments still work on older devices. The cost: a device with an older version cannot take a backup with comments. The manual says to update all devices before an exercise (#352).

## Consequences

- An older app version can restore a single part as if it were a whole backup, and ignores long texts that were cut into chunks. The manual of Confirm warns of this. The manual of Notfunk does not warn of this yet.
- A very long single record without one long text cannot be split and is refused.
