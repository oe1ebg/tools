# confirm-print: decisions

## Context

The log and the empty form must look the same on each computer, also without a network and without a program to install.

## Decisions

### A PDF in place of the print view of the browser

Each browser scales a page and breaks it in its own way. The PDF has its own size and breaks. The tool writes it itself, with lines and text in a font that each PDF reader has, so no library is necessary. Letters outside WinAnsi, such as č, Ł and ő, print in a font subset that the PDF then contains (issue #283).

### One page for the empty form

The operator prints the sheet in advance, for a net without a device or when one fails. Each grade and "ok" or "fehlt" is a cell of its own to tick, so nobody has to write a word. (This is worked out from the code.)

## Consequences

- The layout is in the code, not in CSS. A new field of a template needs a column in both PDFs.
