# confirm-comments: decisions

## Context

Operators want to write "Wechsel auf 145.500" or "OE1XYZ übernimmt" into the log. Such a line has no callsign, so it is not a contact.

## Decisions

### Comments are in the same store, without a change of the schema

A comment is an entry with `kind: 'comment'`. An entry without `kind` is a check-in. So all existing logs and backups stay valid without a migration, and edit, versions, delete, draft and backup work for comments also. Alternative: an own store. Rejected: a new version of the schema, and a second way for each of these functions. (The alternative is worked out from the code.)

### Markers for finished changes only

The tool writes a marker when the operator leaves the field, at Enter, or when the operator chooses an entry. Alternative: at each change of the value. Rejected: a callsign typed letter by letter gives six markers. Half a change (no operator, a repeater without a callsign) waits.

### No marker for an empty log

The operator fills in the Betrieb of a new log. This is not a change that a reader wants to see.

### A marker never takes the form from an operator who logs

The marker opens for more text only when the form is empty and the focus is in the Betrieb. In all other cases a line of messages offers it.

### The CSV is without comments at first

One row for each check-in keeps sums and filters of a spreadsheet correct. The option is for a full report.

## Consequences

- Each function that counts stations or contacts must use the list of check-ins and not the list of entries.
