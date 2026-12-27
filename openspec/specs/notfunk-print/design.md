# notfunk-print: decisions

The layout follows the message format and is **provisional**, see [notfunk-form](../notfunk-form/design.md).

## Context

The staff works with paper. The printouts must look the same on each device, also without a network, on iOS, and from the single file.

## Decisions

### The tool writes the PDF itself

The alternative is the print function of the browser. It was rejected, because each engine scales, breaks and pads in another way (WebKit prints 1 CSS px as 0.8 pt). Also, the operator would have to set margins, scale and header lines. A PDF has its own size everywhere. No library is needed: the writer is the shared `pdf.js`, as for the Leerformular of Confirm.

### One drawing function for the filled and the empty form

Both must have the same fields in the same places, so that a form filled in by hand can be typed in later. The fields follow the order of E-31.

### White, thin lines, no filled areas

This saves toner, works on a black-and-white printer, and does not depend on the setting for printed backgrounds. The chosen option is a filled circle and a bold word. The direction has a thick frame and a cross. A circle is for one choice, a square for an additional mark, as on usual paper forms. The layout was checked as a mockup (October 2026).

In the book a Notfall has a red label and a tinted row, and a Dringend an amber label, as on the page. The frames, thick and medium, show them without colour.

### A block for the Meldesammelstelle

The staff writes its reference and the Auszeichnung (leading, contributing, for information) on the form (SKKM 4.9). A dashed row says who fills it in.

### Shrink, then shorten and repeat, never cross the cell

A text that runs into the next field can be misread. So a short value becomes smaller, and then it is shortened with "…" and given in full on the last page. The Inhalt is never shortened: it goes on to further pages, with the number and the subject on each, because pages get separated.

### The empty form has only the operation and the date

It is often printed before the operation, when the rest of the header is not known yet. Its lines for the Inhalt are at least 10 mm apart, for writing by hand. Each option is a box with its word, to cross or circle, as on the Leerformular of Confirm.

### "Fassung n" on the form

After an edit two different printouts of one message are on the table. The number of the Fassung matches the history in the tool and says which one is newer.

### The book has a time range

A shift hands over its part of the log. The tool always prints the range from–to with date and time, so a page says what it can contain.

### "ÜBUNG" on each page

A single page of an exercise must not be taken for a real message (#186). So the mark is in the head and in the footer of each page.

## Consequences

- The shared writer prints all WinAnsi characters in Helvetica. It prints the letters of Latin Extended-A, Latin Extended-B and Latin Extended Additional (`č`, `ć`, `Ł`, `ő` …) in an embedded subset of Arimo, which has the widths of Helvetica (issue #283, change `283-pdf-letters-embedded-font`). A PDF with such letters grows by about 125 KB for each weight it uses. A PDF without them has no font file.
- A character in neither font (Greek, Cyrillic, CJK, emoji) prints as its code, for example `[U+65E5]`: the reader of the paper sees where and which character is missing. To print a script, add its range to `scripts/build_pdf_font.py` and run `just build-pdf-font`. Each range makes every bundle larger.
- A new field must be added to the one drawing function and fits both forms, or none.
