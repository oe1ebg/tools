## Why

The Notfunk-Meldebuch has no specification, except for its panels (`notfunk-panels`, `location-search-panel`). Its rules are in a README, in one table whose cells are up to 3,000 characters long, between research, history and code layout. A part of them is out of date. In an emergency exercise a wrong entry has consequences, so a change of this tool needs a reliable text to build on and to review against. Issue #243.

## What Changes

- Seven new capabilities say what the tool does today. Each requirement was compared with the code and the tests, not only with the README. **No behaviour changes**, and no file with code or tests changes.
- The message format stays **provisional**. It has a capability of its own, which says so. This change does not decide any of the open questions.
- `tools/notfunk/README.md` keeps the research, the open questions, the data formats and the code layout. Each rule that is now in a spec is one line with a link.
- The decisions with their reasons move from the README to a `design.md` for each capability.
- `tools/notfunk/AGENTS.md` links the specs. Its rules for functions and modules stay.

Fixes #243. Refs #240.

## Capabilities

### New Capabilities

- `notfunk-operations`: operations: header, station code, archive and trash, exercise mark.
- `notfunk-form`: the form of a message and its times, **provisional**: fields, checks, keyboard.
- `notfunk-messages`: what happens to a saved message: status, reply, forwarding, edit, delete, conflicts of two tabs, drafts.
- `notfunk-numbering`: the numbers of the messages.
- `notfunk-book`: the list, filters, summary, map, and the Geschäftsbuch as CSV.
- `notfunk-print`: the PDFs: filled form, empty form, book.
- `notfunk-backup`: backup and restore as JSON, limits, parts.

### Modified Capabilities

None.

## Impact

- Tools: Notfunk (the page and `notfunk-offline.html`).
- Files: `openspec/`, `tools/notfunk/README.md`, `tools/notfunk/AGENTS.md`.

Out of scope: corrections of the conflicts below; the message format and the banner "Entwurf"; the shared rules for storage, offline use and accessibility (#241); the contract of backups in parts, which Confirm and Notfunk share (root `AGENTS.md`); new tests; the spec `date-time-format`; the manual.

Issue #31, which the README and the specs name as the source of many rules, is not in this repository any more. Its text could not be read. The specs cite it where the README does.

## Conflicts (not fixed here)

The specs say what the code does. In these places a document, a rule or another part of the code says something else. "(ran)" means that the case was tried with the modules or in a browser. Conflicts marked **open** need an issue or a decision of the owner. "README passage replaced" means: this change puts a link to the spec in place of the wrong passage.

### Against a rule for all tools

1. **open: zone of the message times.** `date-time-format` says that message times are in UTC and that the zone stands next to the time. Notfunk shows Austrian local time (#153), and the form and the rows of the book show no zone. One of the two must change.
2. **open: short dates.** `date-time-format` says that a tool completes `2026-9-1`, `2026.9.1` and `2026/9/1`. Notfunk refuses them. (ran)
3. **open: language.** Root `AGENTS.md` wants German and English text. The page is only in German.
4. **open: the calendar and the time grid do not open with the keyboard.** Their buttons are no Tab stops, and ↓ works only in an open one. The operator can type the value, so the function itself is available (SC 2.1.1).
5. **open: the error for a too long Inhalt is only in the status line**, not at the field, and the field does not get the focus (SC 3.3.1). (ran)
6. The heading of the callsign suggestions shows the date of the list as `TT.MM.JJJJ`, not in ISO. It comes from the shared `callsearch.js`.
7. **open: empty name or station code of a new operation.** The browser shows its own message in its own language. The German text of the tool appears only for other wrong values. (ran)

### notfunk-form

8. **open: an edit of a reply whose message is deleted loses the link** to this message. The text "Antwort auf W1-001" stays. (ran)
9. A wrong date puts the focus on the time field, not on the date. (ran)
10. After the save of an Ausgang the form has only the own post in "Von". The tool takes this form as filled: Esc asks "Eingabe verwerfen?", and a draft is stored. With the own post in "An" it does not. (ran)

### notfunk-messages

11. A read-back that is recorded with the step "übertragen" changes the mark of the message without a Fassung. The README said that each edit keeps the version before it; the read-back goes with a step, not with an edit.
12. "Fassungen" shows only the subject, the text and the reference of an old version. Other old values, for example "Von" or the time, are only in a backup.
13. Comments in `model.js` and `app.js` say that steps can be skipped. The page offers only the next one.

### notfunk-numbering

14. **Numbers can have a gap after a restore.** The README said "gapless". A save makes no gap, but a restore that leaves out a message does, and the book names it. (README passage replaced.) (ran)

### notfunk-book

15. **open: the time and the operator next to the status** are those of the step that was recorded last, not of the status in the row. After "beantwortet" and a later handover the row says "beantwortet" with the time of the handover. The printed book does the same. (ran)
16. The CSV has the frequency and the relay also for a message that came by telephone. (ran)
17. Esc in the dialog for a step closes the whole dialog when the list of names is open. In the form of a message it closes the list first. (ran)
18. The README called the button in the row "Ausdruck". It says "PDF". (README passage replaced.)

### notfunk-print

19. **open: "nothing is truncated".** `tools/notfunk/AGENTS.md` said so; it now links the spec. But the name of the operation is shortened on the form without a repeat, a very long location runs over the edge of the form, and the book leaves out a field of the header that does not fit. None of these is reported. (ran)
20. **open: letters outside Latin-1 are printed as "?"**, for example `Š`, `č`, `Ł`. Names with such letters are usual in Vienna, and the PDF does not say that the text was changed. `Š`, `š`, `Ž`, `ž`, `Œ`, `œ` and `Ÿ` are missing only in the table of the writer (`PDF_WIN_ANSI`), not because of the font; `č`, `ć`, `Ł` and `ő` need another encoding or an embedded font. `tools/shared/README.md` says "WinAnsi text", which is more than the writer has. Several blanks become one. The README and `AGENTS.md` promise a verbatim text, which is true for the stored one only. The writer is the shared `pdf.js`, so Confirm is affected too. (ran)
21. **open: the form has the header of the operation at the time of the print**, not of the message. After a change of shift the head has the new operator, and the frequency and the relay that the message was saved with are not on the form. (ran)
22. The form has no option for the channel Fax. It prints "anders: Fax". (ran)
23. "Bis 14:07" for the printed book leaves out a message that was saved at 14:07:30 with empty time fields. (ran)
24. The README said that no zone is named anywhere. Both PDFs say "Zeiten in Ortszeit Wien", and the column head of the book has it in its tooltip. (README passage replaced.)
25. The names of the downloads have the date in UTC. Shortly after midnight in Austria this is the day before.
26. The README said that writing lines are at least 10 mm apart. This holds for the Inhalt only; a comment in `paperpdf.js` says 9 mm. The README also said "circle = choose one", but the direction uses squares. (README passages replaced.)

### notfunk-backup

27. **open: a restore into an operation that is in the trash or the archive** leaves it there, and the page does not say where the messages are. (ran)
28. A restore that replaces a stored message with a newer version keeps no Fassung of the replaced one, if the backup has none.
29. The message to the operator and some comments say 50 MB; the limit is 50 MiB. The same holds for the 40 MB and 480 MB of the parts in the README.

### Documents and comments only

30. The README, "Code", and a comment in `app.js` name an "announcement" that does not exist any more.
31. The README, "Next steps" no. 3, plans a map view that exists already. Only the KMZ export is missing.
32. Comments in `model.js` and `form.js` name a path that does not exist (`oe1ebg/tests/…`).
33. A sentence in the README, "Resource limits", had lost its middle part. (README passage replaced.)

Numbers 30 and 31 are still in the README, because they are in sections that this change does not touch.

### Found in the review of the pull request

34. **open: a change in the panel "Einsatz" takes back the header changes of another tab** (`notfunk-operations`). The panel writes all its fields as this tab shows them, and a tab does not read the header again when another one changed it. New messages of this tab get the old header too. Comments in `app.js` and `ops.js` say that the change of another tab to other fields stays; this holds for archive, trash and the backup time. (ran)
35. **open: the focus is lost after a step in the filter "offen"** (`notfunk-book`). The recorded takeover or receipt takes the row out of the list, and the focus goes to the page body (SC 2.4.3). The keyboard starts again at the top of the page. (ran)
36. **open: the manual of Notfunk has no warning about older versions** (`notfunk-backup`). An older version can restore a single part of a backup as if it were the whole one, and ignores long texts that were cut into chunks. Root `AGENTS.md`, "Confirm/Notfunk backup parts", wants this warning in the manuals. The manual of Confirm has it, `docs/notfunk-anleitung/manual/backup.de.md` does not.

### Requirements without a test

The line `Tests:` of each requirement says what has no test. The largest gaps: archive and trash of operations; a failed save as the page shows it; the values offered again for a new operation; a form that follows a changed header; the form after a save; a backup when the storage cannot be read; digits as keys; the undo of a discarded edit; the zone text on the PDFs.
