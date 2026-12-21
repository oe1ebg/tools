## Context

The owner decided on 2026-12-21 (#326): the default Leitstelle is an optional field of its own on the operation, besides "Für Stelle"; it is part of backup, migration and merge; the last forwarding ranks above it.

## Decisions

### Four flat, optional fields

The operation gets `fwdTo`, `fwdPeer`, `fwdFreq` and `fwdVia`. Missing means never set, `''` means cleared. Alternative: one object. Rejected: the panel, "Rückgängig" and the merge of two tabs work for each field, and two tabs that change different parts would overwrite each other.

### Order of the start values

An: the addressee of the Eingang if it is not the own post, else the last forwarding, else the default. The way: the last forwarding, else the default, else that of a new message. The addressee of the Eingang already ranks above the last forwarding, which ranks above the default, so it ranks above the default too. The last forwarding and the default are never mixed.

### Frequency and relay are a pair

If the default has one of them, both come from it. Alternative: fill each field by itself. Rejected: a direct frequency would get the relay of the operation, a way that does not exist.

### A restore fills only what was never set

The header of a stored operation stays, except for a default Leitstelle that the device never had. Then all four fields come from the backup. Alternatives: never take it (against the decision of the owner), or fill each empty field (an old backup would bring a cleared value back, or mix two Leitstellen). The operation gets a later `updated`, so open tabs and the next save take it over.

### No new database or backup version

A missing field reads as "no default", so there is nothing to migrate. This is the same as for the exercise mark. An older app ignores the fields.

### The default is an entry aid

It is read when "Weiterleiten" is activated. A later change does not touch an open form or a draft. It is not on printouts, in the CSV or in the summary of the operation, because each forwarding has its own An and way.

## Consequences

- The form for a new operation and the panel have four more fields.
- A default that was typed and taken back with "Rückgängig" is stored as empty, so a restore treats it as cleared.
