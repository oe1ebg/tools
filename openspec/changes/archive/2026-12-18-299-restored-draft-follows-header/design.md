## Context

`followHeader()` already decides which fields of a new message follow a header change: a field follows while it still has the default of the old header. An open tab applies it when the header changes (`adoptOp()`). A restored draft did not, because the draft did not keep the header that its defaults came from. Without that header, a stale default cannot be told from a typed value.

## Decision

- The draft keeps `header: { freq, via, home }`, the header of the operation when the draft was written. An open tab rewrites the draft when the header changes, so the stored header stays current.
- On restore of a draft of a new message, `restoreHeader()` applies `followHeader()` from the stored header to the header of now. It also returns the typed values that differ from the header of now, where the header changed for that field. The page shows them in the banner "ENTWURF PRÜFEN".
- A draft without `header` (older version): nothing follows, because a stale default looks like a typed value. Every value that differs from the header is named. The draft is then stored with the header of now, so the notice shows once.

## Alternatives

- Only a notice on restore, without a stored header: the operator must correct every stale default by hand, and every typed "An" that differs from the post gets a notice.
- A save-time warning (`#warn-bar`) instead of the banner: the validation would need state from the restore. The banner is a `role=alert` and shows before any save.

## Consequences

- The identity of a draft in `writeDraft()` includes the header. Two tabs that adopt the same header still write the same draft, so there is no conflict.
- One extra draft write per header change while a draft is open.
