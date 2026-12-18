# netlog-sessions: decisions

## Context

Netlog logs nets that come again: a weekly club net on a repeater, an emergency exercise net, and also nets that happen only once. The operator often opens Netlog when the net is already running, on a phone, without a network. Issue #68 asks that a session can start at once, that a series keeps the usual facts of a net, and that later changes never rewrite the history of earlier nets. The README of Netlog, "Sessions & series" and "Series cards", gives the details of today's behaviour.

## Decisions

### A session needs no series

A session starts with only a date and a starting round. A series is optional and can be given later. Alternative: every session belongs to a series. Rejected: issue #68 says that a session must start "immediately without creating a series or reconstructing earlier activity"; an operator who joins a net that he does not know must not first fill in a series.

### Joining late invents nothing

A session that joins a running net in round 4 has only round 4, and its start time is unknown (`{ iso: null, quality: 'unknown' }`). Alternative: make rounds 1 to 3 and use the time of the click as the start. Rejected: issue #68 and `tools/netlog/AGENTS.md` say "never invent precision"; rounds or times that were made up would go into the statistics, the PDF and the ADIF export as if they were facts.

### The number is only a suggestion

The next number is one above the highest number of the live sessions of the series. Missed dates are not counted, and the operator can change the number. Alternative: count the scheduled dates since the first session. Rejected: issue #68 says that numbering "must not count missed scheduled dates as completed nets"; a net that did not happen has no number. Deleted sessions are not counted either (`tests/netlog-model.test.mjs`); the README gives no reason. A probable reason: a session made by mistake and deleted at once does not take a number. The consequence is below.

### Defaults are copied, not linked

A new session gets a copy of the series' repeater, frequency, mode, usual net control and speaking order. Alternative: the session reads the values of its series when it shows them. Rejected: issue #68 says "Copy defaults into each session so later series edits do not rewrite historical session facts". A net of last year must show the repeater that it used then.

### The usual net control is a suggestion

The usual net control of a series is stored as a callsign in the session (`suggestedNcs`), not as a net control. Issue #68: "Default NCS from a series is a suggestion, not a historical assignment." When that station checks in, it becomes net control by an ordinary, undoable handover (see netlog-rounds).

### Moving a session keeps its identity

A session that moves into or out of a series keeps its id, its rounds, participants and notes; only `seriesId`, the number and, for an unnamed session that leaves its series, the name change. Issue #68: ad-hoc sessions "may be assigned to a series later without changing their identities, notes or history". The name rule came after the MVP (commit 652027a8): without it, an unnamed session out of its series would show only "Session".

### Repeater, frequency and mode are separate fields

The repeater field once held the repeater and the frequency. Since commit 27eae3f0 the frequency (MHz or an ADIF band such as `2m`) and the mode have their own fields, and the repeater is optional, because a direct net has no repeater. Older sessions with the frequency in the repeater field are still read. A picked repeater sets the mode only when the list gives exactly one usable mode, and clears it with a hint when the current mode does not fit (commit 0d246543): a wrong mode in the ADIF export is worse than an empty one that the export reports. Each field is saved on its own and merged in the transaction, so a later save cannot bring back an older repeater (`tests/netlog-ops.test.mjs`).

### The state of a series card is per device

Which cards are open is a setting of this device (`oe1ebg-netlog-series-open`), not a record. It is no part of the data, of a backup or of the undo history. By default the card with the open session and the ad-hoc card are open: these are the sessions that the operator most probably needs. The README gives no reason for the per-device storage; a probable reason is that the layout of a screen belongs to the device, like the language.

### The summary line uses a simple rule

The summary of a series card counts a station by its profile, else by its complete base callsign. The statistics of a series join stations with a stricter rule (netlog-statistics). The README calls the summary "a simpler rule than the statistics'"; the summary must be cheap, because it shows on every card when the screen opens.

## Consequences

- A session that was deleted gives its number free. If it is restored after a new session took the number, two sessions have the same number. Netlog does not prevent this.
- After the creation, the number and the date of a session cannot be changed in the user interface. The number of a session that is moved into a series is the suggestion; the operator cannot change it there.
- A session that is moved into another series gets the number by the rule of that series, also when it had a number before: the next number, or none in a series with "no numbers" (change 315). Sessions that got a number from an earlier move into a series with "no numbers" keep it.
- A series has no delete action.
