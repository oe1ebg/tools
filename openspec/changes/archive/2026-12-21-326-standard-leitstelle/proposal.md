## Why

Since #201 a forwarding starts with An and the way (Übermittlung) of the last forwarding of the operation. The first forwarding has no last one, so the operator of a Verbindungsstation still types the Leitstelle, its frequency and its Funkstelle, while the net is busy. Issue #326.

## What Changes

- **Operation:** an optional default Leitstelle ("Standard-Leitstelle") with Leitstelle, Funkstelle, frequency and relay, in the form for a new operation and in the panel "Einsatz". It is separate from "Für Stelle", which stays the addressee of the Eingänge.
- **Forwarding:** the first forwarding of an operation starts with the default. After that, the last forwarding is used.
- **Backup:** the default is part of the backup, and is checked. A restore fills it into a stored operation that never had one, and says so.
- Help and manual describe the default.

Fixes #326.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notfunk-operations`: new "An operation can have a default Leitstelle" and "The default Leitstelle changes only forwardings"; "The last values are offered again".
- `notfunk-messages`: new "The first forwarding starts from the default Leitstelle"; "A forwarding starts from the last one".
- `notfunk-backup`: new "A missing default Leitstelle is filled in"; "The whole file is checked first", "The header of a stored operation stays", "Older backups can be restored".

## Impact

- Tool: Notfunk-Meldebuch (also `notfunk-offline.html`). No shared code changes.
- Stored operations and backups get four optional fields. The database and backup versions stay; an older app ignores the fields.

Out of scope: more than one Leitstelle, a default channel other than Funk, the default on printouts or in the CSV, a merge of other header fields on a restore.
