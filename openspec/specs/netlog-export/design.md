# netlog-export: decisions

## Context

Issue #68 kept exports out of the Netlog MVP and asked for a data model that can take them later. Issue #84 added them: CSV, ADIF and a printed view of a session. It asked to decide what an ADIF record is (a check-in or a turn), and to follow ADIF 3.1.7 and the cross-check rule of the root `AGENTS.md`. It asked to use only `APP_OE1EBG_*` for own fields, and to use ISO dates and 24-hour UTC times. It asked to treat exports as plaintext like backups, with private notes only by choice. The PDFs came later with the roster card and the Continuous Log.

## Decisions

### An ADIF record is a check-in

ADIF has one record for each checked-in station, at its first check-in time. Alternative: one record for each turn (contribution). The README gives no reason. A worked-out reason: a log program and an award count one contact for each station and net. One record for each turn would give the same station many times. A turn also has no time of its own when the operator records it late.

### My own station, partial callsigns and stations without a time stay out of ADIF

A QSO with myself is no contact. A partial callsign (`OE0QX?`) is no callsign that a log program can take. A station without a check-in time would need a time that the tool invents. The card lists these stations before the export, so the operator can correct them first. The export is not blocked: a file without a mode is still valid ADI, and the operator decides. The card does not list my own station. The README gives no reason.

### Notes never go into ADIF

A note is private (issue #84) and a log file goes to other programs and often to other people. So ADIF has no note text, also not in `COMMENT`. The notes go into the notes CSV and into the report only when the operator asks for them.

### The report has notes only when ticked

"mit Notizen und Antworten" ("with notes and replies") is unticked by default: "notes are private until you choose to include them" (README). A report is often printed for the club or the staff, and the stations list is what they need.

### Through a repeater I transmit on its input

`FREQ` is the frequency on which the own station transmits (ADIF 3.1.7, "QSO Fields"), and through a repeater that is its input. So the offline repeater list gives the input as `FREQ` and the output as `FREQ_RX`. Without the list, the typed frequency is the only one and goes into `FREQ`. A typed band without a frequency ("2m" for a direct SSB net) gives `BAND` alone: the tool does not invent a frequency.

### The mode from the repeater list only when it is clear

A repeater in the list with exactly one usable mode gives that mode, and the card says so. With two or more (for example DMR and FM), the tool does not choose: the card says that the mode is missing. A mode set for the session always wins.

### Estimated times stay estimated

Times in Netlog are `{ iso, quality }`, and the tool never invents precision (`tools/netlog/AGENTS.md`). So each export marks an estimated time. The CSVs have a quality column, the ADIF `COMMENT` has "check-in time estimated", and the report and the log PDF show "~". ADIF has no field for the quality of a time, so the comment carries it.

### ADIF in ASCII

ADI values of the String type are ASCII (ADIF 3.1.7, "Data Types"). The export transliterates German letters (ä to ae, ß to ss), drops accents, and writes "?" for other letters. Confirm does the same (see [confirm-export](../confirm-export/spec.md)). The `_INTL` fields are only for ADX, which Netlog does not write.

### The ADIF file as `application/octet-stream`

ADIF has no registered MIME type. With `text/plain`, Safari saves the file as `.adi.txt` (comment in `tools/netlog/js/export.js`).

### PDFs with the shared writer, symbols as text

The PDFs use the shared PDF writer, so they work offline. It prints WinAnsi in Helvetica and letters such as Ł, č and ő in an embedded font subset (issue #283). The symbols of the screen (arrows, check marks) are in neither font: the PDFs write them as words or ASCII.

### The roster PDF and the roster card use the same data

The roster card in Net Control and the roster PDF come from the same data, so they show the same numbers (README, "Roster and presence over time"). A duration over 24 hours shows as "-": "a net does not run that long: the data is then not a continuous session" (comment in `tools/netlog/js/rosterdata.js`).

### The timeline reads in black and white

Each status has its own hatching and an outline, not only a colour, and a gap shows a checked-out station. The net control strip is magenta: red was lost next to green for red-green colour blindness, and dark read as black (comment in `tools/netlog/js/netpdf.js`). This follows WCAG 2.2 SC 1.4.1 for paper.

## Consequences

- A station that checked in twice has one ADIF record at its first check-in. Its later presence is in the stations CSV and the roster PDF.
- A log program shows no notes of the net. An operator who needs them uses the notes CSV.
- The printed report has the note texts but not their replies, although the box says "with notes and replies". This is open (see the conflicts of change `244-baseline-netlog`).
- Names with letters such as Ł, č or ő are "?" in ADIF (ASCII), but the PDFs and the CSV files keep them.
