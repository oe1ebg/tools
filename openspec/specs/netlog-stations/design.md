# netlog-stations: decisions

## Context

On the air a callsign is often heard only partly: "Oscar Echo Zero Quebec X-ray … something". The operator must log the station at once and correct it later, without losing what was noted. The same stations come back week after week, so Netlog can suggest them, but two stations with similar callsigns are different people. Issue #68 sets the rules for identities, profiles, privacy and deletion; issue #90 adds the history of a station across sessions; issue #202 fixes how the name field is filled at check-in. The README of Netlog, "Check-in", "Station profiles", "Station history", "Privacy and deletion" and "Station lookup links", gives the details.

## Decisions

### Records refer to a station by id

Notes, turns, events and items refer to the participant's id, never to its callsign or its position in a list (issue #68; `tools/netlog/AGENTS.md`, "Identity and order"). A correction of the callsign therefore changes one field and keeps everything that was recorded. Alternative: key records by callsign. Rejected: every correction of a partial callsign would have to rewrite all notes of the station.

### The callsign as typed and a base for matching

Netlog keeps what was typed (`OE/DL0QXA/P`) and a base (`DL0QXA`) for matching. Issue #68: "Preserve entered spelling/suffixes separately from a normalized base identity used for matching." The base keeps `?` and `*`, so a partial callsign stays unresolved. The README says that this `callBase()` differs from the shared `baseCall()` of the callsign lists on purpose; the names must stay apart.

### Suggest, never merge by itself

Candidates from profiles, earlier sessions and the callsign lists are only suggestions; nothing is joined without an action of the operator. Issue #68: "never merge ambiguous identities automatically. If explicit merging is provided, preview affected records, preserve references/history and support undo." This is why a correction into a station that is already checked in asks first, with a preview, and why "Keep separate" exists: two operators can share a callsign base (a club station, a family).

### The merged station is soft-deleted

A merge moves the notes, turns, events and presence intervals to the other station and marks the first one as deleted with `mergedInto`. One undo step separates them again. A merged station is not in "Removed stations", because its records now belong to another station; it comes back only by undo.

### The name field: shown is stored

The name field shows the known name before the check-in: profile, else the newest earlier session, else the callsign list. A typed name is never replaced, and the stored name is the one that the field shows (issue #202, commits d8df9a01, b4b7e303, b9ecc766). Alternative: fill an empty name at the save. Rejected after a fault: a name that the operator had deleted on purpose came back. A filled-in name is selected when the field gets the focus, because a walk-through found "Erika MusterMax" when the operator typed a name after the filled one.

### Snapshots and profiles are separate

A session keeps its own copy of each station. A profile is created or updated only by "Save as station profile", or by "Same station" in the history. Editing a profile never changes a session. Issue #68: "Historical session identity snapshots must not silently change when a station profile is edited", and "Keep session data separate from reusable station profiles."

### The same station across sessions

Automatically only by the same profile or the same complete base callsign (issue #90). A partial callsign or a different callsign is only offered as "possibly the same station", and the operator decides. "Same station" links both participants by a profile and leaves both snapshots as recorded; "Not the same" is stored on the participant (`notSame`) so the offer does not come back. Alternative: match by name too. Rejected: names are not unique and are often only first names.

### Follow-ups from earlier sessions enter My Turn only by a click

Issue #68 says that My Turn must "not include another session's unresolved items implicitly", and issue #90 asks for "an explicit way to resolve or carry them forward" that keeps the provenance. So an open reply of an earlier session is done in place (its own My Turn cycle is not touched), or carried forward as a new item with its source; the original is closed with a link to the copy. Replies and after-net tasks stay distinct kinds.

### Delete is reversible, erase is explicit

Removing a station, deleting a note or a session is a soft delete with restore and undo. Erasing is a separate action with a confirmation that says what goes, and it also removes the revisions, drafts and undo steps that could hold copies (issue #68: "an explicit permanent-erasure action must explain and remove associated local revisions/drafts as well"; `tools/netlog/AGENTS.md`, "Backup and erasure"). Only a removed station and a deleted session can be erased, so an erasure always follows a reversible step. Erasing a station clears the whole undo history of its session, because its steps may hold copies of the erased records; the README calls this a boundary of undo.

### "Erase all" also removes the settings, not the Wavelog address

"Erase all Netlog data" clears a device, for example a borrowed one after an exercise, so it also removes Netlog's settings and the own callsign (owner ruling 2026-12-18, issue #320). It keeps the Wavelog address, because the Wavelog import page reads and writes the same key. `tools/netlog/js/settings.js` is the one place that names the settings and the list that the erase removes. The settings go only after the records are erased, so a failed erase changes nothing. An open tab resets the keyboard shortcuts it holds, because it writes them as a whole; it keeps its language and time display until the next start, so the page does not change language under the operator (change `320-netlog-erase-settings`).

### A backup is plaintext

Netlog does not encrypt backups, and it says so where the operator backs up and erases: deleting here cannot reach a file that was exported before (issue #68).

### Look-up links are links only

The links to QRZ.com, HamQTH, QRZCQ, APRS.fi and the own Wavelog are user-opened links in a new tab; Netlog never fetches from them and never overwrites a station with what they show (issue #68; [network-policy](../network-policy/spec.md)). Only verified URL forms are used (checked 2026-10, `tools/netlog/js/links.js`). An unresolved callsign gets no look-up link, because a guess must not be sent to another site. The Wavelog link is the address of the instance only, with no deep link and no credentials; it is saved on the Wavelog import page under the key `oe1ebg-netlog-wavelog`, so Netlog needs no form of its own. The links are hidden while offline, because they would only open an error page.

## Consequences

- Two participants of one session can have the same base callsign after "Keep separate". The look-up, the history and the statistics then treat them as one station across sessions.
- A follow-up can be done or reopened in an earlier session from the current one. The step is in the undo history of the current session.
- Erasing a station empties the undo history of its session; the operator cannot undo earlier steps of that session afterwards.
- Some copies of erased data stay in an undo history in this version: see the conflicts of the change 244 (profile data and follow-ups of another session).
