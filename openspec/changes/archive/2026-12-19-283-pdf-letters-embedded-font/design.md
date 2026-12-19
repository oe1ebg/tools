## Context

Every PDF of Confirm, Notfunk and Netlog goes through the shared writer `tools/shared/js/pdf.js`. It used the built-in fonts Helvetica and Helvetica-Bold with the WinAnsi encoding, and no font file. Its table had only ten characters of the codes 0x80–0x9F, so `Š š Ž ž Œ œ Ÿ` printed as "?" although WinAnsi has them. Letters such as `č`, `ć`, `Ł` and `ő` are not in WinAnsi at all: a built-in font cannot print them. The widths came from an ASCII table, and other letters took the width of their base letter or 556.

The owner decided on 2026-12-19 (issue #283): embed a subset of a free OFL font, vendored with its licence; no transliteration.

## Decisions

### Helvetica for WinAnsi, an embedded font only for the other letters

Every WinAnsi character still prints in the built-in Helvetica, with the same text operator as before. Only the letters outside WinAnsi print in the embedded font. Text that printed correctly before looks the same, and a PDF without such letters has no font file and keeps its size (a few KB).

Alternative: print all text in the embedded font. Rejected: every PDF would contain the font (+100 to 200 KB), and the German text would change its look from Helvetica to the shapes of the new font.

### Arimo, not Noto Sans or DejaVu Sans

The font is Arimo (`googlefonts/Arimo`, commit `22e482e2ce0ebb2e6f88ba49d029d60f558d5d67`):

- SIL OFL 1.1 without a Reserved Font Name, so a subset may keep the name.
- Embedding is allowed (OS/2 fsType 0).
- Its widths are those of Helvetica (`S` 667, `s` 500, `č` 500 like `c`, `Ł` 556 like `L`), so a letter in Arimo fits its neighbours in Helvetica.

The owner's examples were Noto Sans and DejaVu Sans. DejaVu Sans is under the Bitstream Vera licence, not OFL. Noto Sans has other proportions than Helvetica, and a word with one Noto letter would look uneven. Liberation Sans has the same metrics but the Reserved Font Name "Liberation", so a subset would need another name.

### The subset

The subset has Latin Extended-A (U+0100–017F), Latin Extended-B (U+0180–024F), `ə` (U+0259), the combining marks (U+0300–036F), Latin Extended Additional (U+1E00–1EFF) and General Punctuation (U+2000–206F): 816 code points, about 54 KB per weight, no hinting and no layout tables. This covers the names of Central and Eastern Europe, Turkish, Romanian, Vietnamese and the Azerbaijani `ə`. Greek and Cyrillic would add about 16 KB per weight (measured during planning); they are not in the subset, because issue #283 asks for the Latin letters and each range costs size in every bundle. To add a range, change `RANGES` in `scripts/build_pdf_font.py` and run `just build-pdf-font`.

The font module `tools/shared/vendor/arimo/arimo-pdf.js` is generated once and committed, like the ADIF spec data. The build reads it and needs no network and no Python package. The script downloads the pinned commit, checks the sha256 of each file, and writes the licence `OFL.txt` unchanged beside the module.

### A code in the PDF for a character without a glyph

A character that neither font has prints as `[U+XXXX]` (four to six hexadecimal digits) at its place in the text. The reader of the paper sees exactly where a character is and which one; an operator who checks the PDF before printing sees it too.

Alternative: a notice on the page before the PDF opens. Rejected: the writer has seven call sites in three tools and no user interface, the notice would not tell which character or where, and the reader of the paper would not see it.

### One function decides the font and the width

`pdfRuns(text, bold)` normalises the text to NFC, decides for each character between a Helvetica code, an Arimo glyph id and the code in brackets, and gives the width of each run. `pdfTextWidth()` (and with it `pdfWrap()`) and the text operator of `pdfCanvas()` read the same runs, so the measured width is the printed width. The Helvetica widths are those of Adobe's Core14 AFM files for all WinAnsi codes (`ß` is 611, not 667 like `B`); `€` has no width in the AFM files and gets 556, as in the fonts that viewers use for it. The Arimo widths come from the font.

### How the font is written into the PDF

- A Type0 font with the encoding Identity-H (two bytes for each glyph id), a CIDFontType2 with the widths, and a ToUnicode map, so copying text out of the PDF gives the letters.
- The TrueType file is stored with ASCIIHexDecode. The PDF stays ASCII, and the writer can use the string length as the byte offset. The cost is twice the size of the font in the file.
- A PDF contains a weight only when a page uses it.
- The document title is UTF-16BE, so the viewer shows these letters in the title. Before, it was WinAnsi bytes, which PDFDocEncoding reads differently for "–".

## Consequences

- The single-file bundles `confirm-offline.html`, `notfunk-offline.html` and `netlog-offline.html` grow by the font module (about 167 KB) and the licence text (about 4 KB). `adif-editor.html` does not change. The served tools load the module once and keep it in their offline cache.
- A PDF with such letters grows by about 125 KB for each weight it uses (ASCIIHex). A PDF without them does not change in size.
- Greek, Cyrillic, CJK and emoji print as codes such as `[U+0416]`. Widening the subset is a change of `RANGES` and a new run of `just build-pdf-font`.
- There is no kerning, no ligature and no shaping. A combining mark that NFC cannot compose is drawn with the width 0 of its glyph, not positioned.
- The exact AFM widths change the width of some Latin-1 letters (`ß`, `Ø`, `Å` and others). A line break can move where a text has these letters.
- Netlog's mapping of screen symbols (`→`, `≈`, `✓`) to ASCII stays: the subset has no arrows and no mathematical symbols.
