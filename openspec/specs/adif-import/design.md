# adif-import: decisions

## Context

Logs come from many programs, with wrong lengths, old encodings and missing tags. They can have tens of thousands of QSOs. The editor runs in one page without a server, also as a single file from `file://`.

## Decisions

### Load in short steps on the main thread, no Web Worker (#15)

The code that reads and checks a file runs in steps of some milliseconds. Between two steps the page reacts to input. The result is the same as without the steps, and a test compares them. Alternative: a Web Worker. Rejected:

- The single file must run from `file://`, where module workers do not load. The worker would be a second bundle, started from a Blob URL: two ways to start, to test in five browsers.
- The CSP examples in `deploy/` would need `worker-src blob:`.
- The QSOs must be copied back to the page. This takes about as long as to read them, and for a moment twice the memory.
- To cancel and to let the newest change win would need messages instead of a flag.

If the check grows, a worker only for the check, with the text sent to it and a short result back, is the next step.

### Refuse a file, do not cut a value

A value above the limit refuses the file. Alternative: cut the value or leave out the QSO. Rejected: to drop data from a log silently is worse than to refuse the file.

### The limits follow from the memory of a load

A load takes about 20 MB of memory for each MB of an ADI file. 500,000 QSOs take about 1.4 GB, which is about the most that a tab on a desktop computer survives. Real logs are far below. On a phone the limits are a ceiling, not a promise. ADX also has the XML tree in memory for a while, so the numbers for ADI do not hold for it. The measurements are in `tools/adif/README.md`, "Import, re-check and limits".

### Add everything in one step

The editor reads and checks the files completely before the first QSO goes into the log. Alternative: show the QSOs while they load. Rejected: after a cancel or an error the operator would have a part of a log, and would not know which part.

### The whole file decides how lengths count

The editor compares the two readings of a length (characters or UTF-8 bytes) for the whole file, and the one with fewer bad ends of values wins. Alternative: decide for each field. Rejected: one wrong field would then move the boundaries of the next ones.

### The first definition of a field wins

When two files declare a field with different types, the log keeps the first one and says so. The operator decides at the export. Alternative: ask during the load. Rejected: a load would stop for a question that matters only for an ADI or ADX export.

## Consequences

- The parse of an XML file is one step of the browser. It cannot be cancelled and can stop the page for a moment.
- The operator must split a file that is just above a limit.
